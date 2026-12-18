from __future__ import annotations

import logging
import os
from datetime import datetime, timezone
from typing import Any

from dotenv import load_dotenv
import stripe
from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

load_dotenv()

logger = logging.getLogger(__name__)

DATABASE_URL = os.environ.get("DATABASE_URL", "")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is required")

STRIPE_SECRET_KEY = os.environ.get("STRIPE_SECRET_KEY", "")
STRIPE_WEBHOOK_SECRET = os.environ.get("STRIPE_WEBHOOK_SECRET", "")

if STRIPE_SECRET_KEY:
    stripe.api_key = STRIPE_SECRET_KEY

engine = create_engine(DATABASE_URL, pool_pre_ping=True, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


router = APIRouter(prefix="/api/v1/webhooks", tags=["stripe-webhooks"])

HANDLED_SUBSCRIPTION_EVENTS = {
    "customer.subscription.created",
    "customer.subscription.updated",
    "customer.subscription.deleted",
}

PLAN_QUOTA_DEFAULTS: dict[str, dict[str, int]] = {
    "starter": {
        "max_monitored_jurisdictions": 5,
        "monthly_rule_checks": 1000,
    },
    "growth": {
        "max_monitored_jurisdictions": 25,
        "monthly_rule_checks": 10000,
    },
    "agency": {
        "max_monitored_jurisdictions": 50,
        "monthly_rule_checks": 100000,
    },
}

_TRUTHY_VALUES = {"1", "true", "yes", "on"}


def stripe_webhooks_paused() -> bool:
    """Check whether Stripe webhook ingestion is temporarily paused via STRIPE_WEBHOOKS_PAUSED."""
    return os.getenv("STRIPE_WEBHOOKS_PAUSED", "").strip().lower() in _TRUTHY_VALUES




def _price_id_to_plan_map() -> dict[str, str]:
    """Read optional Stripe Price ID -> plan_tier mappings from environment variables."""
    mapping: dict[str, str] = {}
    for tier, env_var in (
        ("starter", "STRIPE_PRICE_STARTER"),
        ("growth", "STRIPE_PRICE_GROWTH"),
        ("agency", "STRIPE_PRICE_AGENCY"),
    ):
        price_id = (os.environ.get(env_var) or "").strip()
        if price_id:
            mapping[price_id] = tier
    return mapping


def _resolve_plan_tier(sub_obj: dict[str, Any]) -> str:
    metadata = sub_obj.get("metadata") or {}
    if isinstance(metadata, dict):
        meta_tier = str(metadata.get("plan_tier") or "").strip().lower()
        if meta_tier in PLAN_QUOTA_DEFAULTS:
            return meta_tier

    price_map = _price_id_to_plan_map()
    items = (sub_obj.get("items") or {}).get("data") or []
    for item in items:
        if not isinstance(item, dict):
            continue
        price = item.get("price") or {}
        if isinstance(price, dict):
            price_id = str(price.get("id") or "").strip()
            lookup_key = str(price.get("lookup_key") or "").strip().lower()
            nickname = str(price.get("nickname") or "").strip().lower()
            if price_id in price_map:
                return price_map[price_id]
            for candidate in (lookup_key, nickname):
                if candidate in PLAN_QUOTA_DEFAULTS:
                    return candidate

    return "starter"


def _ts_to_utc_datetime(ts: Any) -> datetime | None:
    if ts is None:
        return None
    try:
        return datetime.fromtimestamp(int(ts), tz=timezone.utc)
    except (TypeError, ValueError):
        return None


def _resolve_org_id(db: Session, customer_id: str | None, sub_obj: dict[str, Any]) -> str | None:
    metadata = sub_obj.get("metadata") or {}
    if isinstance(metadata, dict):
        meta_org = str(metadata.get("org_id") or "").strip()
        if meta_org:
            return meta_org

    if not customer_id:
        return None

    row = (
        db.execute(
            text(
                """
                SELECT org_id
                FROM org_entitlements
                WHERE stripe_customer_id = :customer_id
                LIMIT 1
                """
            ),
            {"customer_id": customer_id},
        )
        .mappings()
        .first()
    )
    if row and row.get("org_id"):
        return str(row["org_id"])

    org_row = (
        db.execute(
            text(
                """
                SELECT id
                FROM organizations
                WHERE stripe_customer_id = :customer_id
                LIMIT 1
                """
            ),
            {"customer_id": customer_id},
        )
        .mappings()
        .first()
    )
    return str(org_row["id"]) if org_row and org_row.get("id") else None



def sync_subscription_event_to_entitlements(
    db: Session,
    *,
    event_type: str,
    event_created_ts: int,
    sub_obj: dict[str, Any],
    event_id: str | None = None,
) -> dict[str, Any]:
    """Upsert or cancel org_entitlements for a Stripe subscription lifecycle event."""
    subscription_id = str(sub_obj.get("id") or "").strip()
    raw_customer = sub_obj.get("customer")
    customer_id = (
        str(raw_customer.get("id") if isinstance(raw_customer, dict) else raw_customer or "").strip()
        or None
    )

    org_id = _resolve_org_id(db, customer_id, sub_obj)
    if not org_id:
        logger.warning(
            "Skipping Stripe event %s for subscription=%s customer=%s: no matching org_id",
            event_type,
            subscription_id,
            customer_id,
        )
        return {"synced": False, "reason": "org_not_found", "subscription_id": subscription_id}

    event_created_at = datetime.fromtimestamp(int(event_created_ts), tz=timezone.utc)
    period_end_dt = _ts_to_utc_datetime(sub_obj.get("current_period_end"))
    plan_tier = _resolve_plan_tier(sub_obj)
    quotas = PLAN_QUOTA_DEFAULTS.get(plan_tier, PLAN_QUOTA_DEFAULTS["starter"])

    if event_type == "customer.subscription.deleted":
        sub_status = "canceled"
    else:
        sub_status = str(sub_obj.get("status") or "active").strip().lower()

    db.execute(
        text(
            """
            INSERT INTO org_entitlements (
                org_id,
                stripe_customer_id,
                stripe_subscription_id,
                plan_tier,
                subscription_status,
                max_monitored_jurisdictions,
                monthly_rule_checks,
                current_period_end,
                last_stripe_event_at,
                last_event_created,
                last_event_id,
                updated_at
            )
            VALUES (
                :org_id,
                :stripe_customer_id,
                :stripe_subscription_id,
                :plan_tier,
                :subscription_status,
                :max_monitored_jurisdictions,
                :monthly_rule_checks,
                :current_period_end,
                :last_stripe_event_at,
                :last_event_created,
                :last_event_id,
                :updated_at
            )
            ON CONFLICT (org_id)
            DO UPDATE SET
                stripe_customer_id = COALESCE(EXCLUDED.stripe_customer_id, org_entitlements.stripe_customer_id),
                stripe_subscription_id = EXCLUDED.stripe_subscription_id,
                plan_tier = EXCLUDED.plan_tier,
                subscription_status = EXCLUDED.subscription_status,
                max_monitored_jurisdictions = EXCLUDED.max_monitored_jurisdictions,
                monthly_rule_checks = EXCLUDED.monthly_rule_checks,
                current_period_end = EXCLUDED.current_period_end,
                last_stripe_event_at = EXCLUDED.last_stripe_event_at,
                last_event_created = EXCLUDED.last_event_created,
                last_event_id = EXCLUDED.last_event_id,
                updated_at = EXCLUDED.updated_at
            WHERE org_entitlements.last_event_created < EXCLUDED.last_event_created
               OR org_entitlements.last_stripe_event_at IS NULL
               OR org_entitlements.last_stripe_event_at <= EXCLUDED.last_stripe_event_at
            RETURNING org_id, last_event_created
            """
        ),
        {
            "org_id": org_id,
            "stripe_customer_id": customer_id,
            "stripe_subscription_id": subscription_id or None,
            "plan_tier": plan_tier,
            "subscription_status": sub_status,
            "max_monitored_jurisdictions": quotas["max_monitored_jurisdictions"],
            "monthly_rule_checks": quotas["monthly_rule_checks"],
            "current_period_end": period_end_dt,
            "last_stripe_event_at": event_created_at,
            "last_event_created": int(event_created_ts),
            "last_event_id": event_id,
            "updated_at": datetime.now(timezone.utc),
        },
    )
    db.commit()

    return {
        "synced": True,
        "org_id": org_id,
        "plan_tier": plan_tier,
        "subscription_status": sub_status,
    }


def record_webhook_event_ledger(
    db: Session,
    *,
    event_id: str,
    event_type: str,
    event_created_ts: int,
    org_id: str | None = None,
    stripe_object_id: str | None = None,
    livemode: bool = False,
) -> bool:
    """Atomic insert into stripe_webhook_events idempotency ledger; returns True if newly inserted."""
    row = (
        db.execute(
            text(
                """
                INSERT INTO stripe_webhook_events (
                    event_id, event_type, event_created, org_id, stripe_object_id, livemode, status
                )
                VALUES (
                    :event_id, :event_type, :event_created, :org_id, :stripe_object_id, :livemode, 'processed'
                )
                ON CONFLICT (event_id) DO NOTHING
                RETURNING event_id
                """
            ),
            {
                "event_id": event_id,
                "event_type": event_type,
                "event_created": event_created_ts,
                "org_id": org_id,
                "stripe_object_id": stripe_object_id,
                "livemode": livemode,
            },
        )
        .mappings()
        .first()
    )
    return row is not None and bool(row.get("event_id"))


@router.post("/stripe", status_code=status.HTTP_200_OK)
async def handle_stripe_webhook(
    request: Request,
    stripe_signature: str | None = Header(default=None, alias="Stripe-Signature"),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Verify Stripe webhook signature and sync subscription lifecycle events into org_entitlements."""
    if stripe_webhooks_paused():
        logger.warning("Stripe webhooks are paused via STRIPE_WEBHOOKS_PAUSED; responding with 503.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "webhooks_paused",
                "message": "Stripe webhook processing is temporarily paused.",
            },
            headers={"Retry-After": "60"},
        )


    if not STRIPE_WEBHOOK_SECRET:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="STRIPE_WEBHOOK_SECRET is not configured.",
        )

    if not stripe_signature:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing Stripe-Signature header.",
        )

    raw_payload = await request.body()

    try:
        event = stripe.Webhook.construct_event(
            payload=raw_payload,
            sig_header=stripe_signature,
            secret=STRIPE_WEBHOOK_SECRET,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid webhook payload: {exc}",
        ) from exc
    except stripe.error.SignatureVerificationError as exc:
        status_code = (
            status.HTTP_400_BAD_REQUEST
            if "No signatures found" in str(exc)
            else status.HTTP_401_UNAUTHORIZED
        )
        raise HTTPException(
            status_code=status_code,
            detail="Invalid Stripe webhook signature.",
        ) from exc
    if hasattr(event, "to_dict"):
        event = event.to_dict()
    elif not isinstance(event, dict):
        try:
            event = json.loads(raw_payload.decode("utf-8"))
        except Exception:
            pass



    event_type = str(event.get("type") or "")
    event_id = str(event.get("id") or "")
    event_created_ts = int(event.get("created") or 0)

    if event_type not in HANDLED_SUBSCRIPTION_EVENTS:
        return {"status": "ok", "received": True, "event_id": event_id, "ignored": True, "type": event_type}

    data_obj = ((event.get("data") or {}).get("object") or {})
    if not isinstance(data_obj, dict):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Malformed subscription object in webhook payload.",
        )

    if event_id:
        claimed = record_webhook_event_ledger(
            db,
            event_id=event_id,
            event_type=event_type,
            event_created_ts=event_created_ts,
            org_id=str(data_obj.get("metadata", {}).get("org_id") or "") or None if isinstance(data_obj, dict) else None,
            stripe_object_id=str(data_obj.get("id") or "") or None if isinstance(data_obj, dict) else None,
            livemode=bool(event.get("livemode")),
        )
        if not claimed:
            return {
                "status": "already_processed",
                "received": True,
                "event_id": event_id,
                "type": event_type,
                "duplicate": True,
            }

    sync_result = sync_subscription_event_to_entitlements(
        db,
        event_type=event_type,
        event_created_ts=event_created_ts,
        sub_obj=data_obj,
        event_id=event_id,
    )

    return {
        "status": "ok",
        "received": True,
        "event_id": event_id,
        "type": event_type,
        "sync": sync_result,
    }

