from __future__ import annotations

from datetime import datetime, timezone
import os
from typing import Any, Literal

from dotenv import load_dotenv
import stripe
from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.dependencies.stripe_entitlements import PLAN_CONFIG

load_dotenv()

DATABASE_URL = os.environ.get("DATABASE_URL", "")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is required")

STRIPE_SECRET_KEY = os.environ.get("STRIPE_SECRET_KEY", "")
if STRIPE_SECRET_KEY:
    stripe.api_key = STRIPE_SECRET_KEY

SITE_URL = (
    os.environ.get("NEXT_PUBLIC_SITE_URL") or "https://compliance.example.com"
).rstrip("/")

engine = create_engine(DATABASE_URL, pool_pre_ping=True, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


router = APIRouter(prefix="/api/v1/billing", tags=["stripe-billing"])

PlanTier = Literal["starter", "growth", "agency"]

PLAN_PRICE_ENV_VARS: dict[PlanTier, str] = {
    "starter": "STRIPE_PRICE_STARTER",
    "growth": "STRIPE_PRICE_GROWTH",
    "agency": "STRIPE_PRICE_AGENCY",
}


class CheckoutSessionRequest(BaseModel):
    plan_tier: PlanTier
    customer_email: str | None = Field(default=None, max_length=320)
    success_url: str | None = Field(default=None, max_length=2048)
    cancel_url: str | None = Field(default=None, max_length=2048)
    trial_period_days: int | None = Field(default=None, ge=1, le=90)


class CheckoutSessionResponse(BaseModel):
    session_id: str
    url: str
    org_id: str
    plan_tier: PlanTier


class PortalSessionRequest(BaseModel):
    return_url: str | None = Field(default=None, max_length=2048)


class PortalSessionResponse(BaseModel):
    session_id: str
    url: str
    org_id: str


class QuotaUsageSummary(BaseModel):
    used: int
    limit: int
    remaining: int


class EntitlementSummaryResponse(BaseModel):
    org_id: str
    has_entitlement: bool
    plan_tier: str
    subscription_status: str
    stripe_customer_id: str | None
    current_period_end: datetime | None
    period_key: str
    monitored_jurisdictions: QuotaUsageSummary
    monthly_rule_checks: QuotaUsageSummary


def _resolve_price_id(plan_tier: PlanTier) -> str:
    env_var = PLAN_PRICE_ENV_VARS[plan_tier]
    price_id = (os.environ.get(env_var) or "").strip()
    if not price_id:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"{env_var} is not configured for plan tier '{plan_tier}'.",
        )
    return price_id


def _get_existing_customer_id(db: Session, org_id: str) -> str | None:
    row = (
        db.execute(
            text(
                """
                SELECT stripe_customer_id
                FROM org_entitlements
                WHERE org_id = :org_id
                  AND stripe_customer_id IS NOT NULL
                LIMIT 1
                """
            ),
            {"org_id": org_id},
        )
        .mappings()
        .first()
    )
    if row and row.get("stripe_customer_id"):
        return str(row["stripe_customer_id"])

    org_row = (
        db.execute(
            text(
                """
                SELECT stripe_customer_id
                FROM organizations
                WHERE id = :org_id
                  AND stripe_customer_id IS NOT NULL
                LIMIT 1
                """
            ),
            {"org_id": org_id},
        )
        .mappings()
        .first()
    )
    if org_row and org_row.get("stripe_customer_id"):
        return str(org_row["stripe_customer_id"])
    return None


def _require_stripe_api_key() -> None:
    if not STRIPE_SECRET_KEY and not stripe.api_key:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="STRIPE_SECRET_KEY is not configured.",
        )



@router.post("/checkout-session", response_model=CheckoutSessionResponse)
def create_checkout_session(
    payload: CheckoutSessionRequest,
    x_org_id: str = Header(..., min_length=1, max_length=128, alias="X-Org-Id"),
    db: Session = Depends(get_db),
) -> CheckoutSessionResponse:
    """Create a Stripe Checkout subscription session carrying org_id and plan_tier metadata."""
    _require_stripe_api_key()
    org_id = x_org_id.strip()
    price_id = _resolve_price_id(payload.plan_tier)

    existing_customer_id = _get_existing_customer_id(db, org_id)
    success_url = payload.success_url or f"{SITE_URL}/settings/billing?checkout=success"
    cancel_url = payload.cancel_url or f"{SITE_URL}/settings/billing?checkout=canceled"

    metadata = {
        "org_id": org_id,
        "plan_tier": payload.plan_tier,
    }

    subscription_data: dict[str, Any] = {
        "metadata": metadata,
    }
    if payload.trial_period_days is not None:
        subscription_data["trial_period_days"] = payload.trial_period_days

    params: dict[str, Any] = {
        "mode": "subscription",
        "line_items": [{"price": price_id, "quantity": 1}],
        "success_url": success_url,
        "cancel_url": cancel_url,
        "client_reference_id": org_id,
        "metadata": metadata,
        "subscription_data": subscription_data,
        "allow_promotion_codes": True,
    }

    if existing_customer_id:
        params["customer"] = existing_customer_id
    elif payload.customer_email:
        params["customer_email"] = payload.customer_email.strip()

    try:
        session = stripe.checkout.Session.create(**params)
    except stripe.error.StripeError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Stripe Checkout session creation failed: {exc.user_message or str(exc)}",
        ) from exc

    return CheckoutSessionResponse(
        session_id=str(session["id"]),
        url=str(session["url"]),
        org_id=org_id,
        plan_tier=payload.plan_tier,
    )


@router.post("/portal-session", response_model=PortalSessionResponse)
def create_portal_session(
    payload: PortalSessionRequest,
    x_org_id: str = Header(..., min_length=1, max_length=128, alias="X-Org-Id"),
    db: Session = Depends(get_db),
) -> PortalSessionResponse:
    """Create a Stripe Billing Portal session for an organization's existing customer ID."""
    _require_stripe_api_key()
    org_id = x_org_id.strip()

    customer_id = _get_existing_customer_id(db, org_id)
    if not customer_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No Stripe customer found for this organization. Start a checkout session first.",
        )

    return_url = payload.return_url or f"{SITE_URL}/settings/billing"

    try:
        portal_session = stripe.billing_portal.Session.create(
            customer=customer_id,
            return_url=return_url,
        )
    except stripe.error.StripeError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Stripe Billing Portal session creation failed: {exc.user_message or str(exc)}",
        ) from exc

    return PortalSessionResponse(
        session_id=str(portal_session["id"]),
        url=str(portal_session["url"]),
        org_id=org_id,
    )




@router.get("/entitlement", response_model=EntitlementSummaryResponse)
def get_billing_entitlement(
    x_org_id: str = Header(..., min_length=1, max_length=128, alias="X-Org-Id"),
    db: Session = Depends(get_db),
) -> EntitlementSummaryResponse:
    """Return plan tier, subscription status, and current usage for monitored_jurisdictions and monthly_rule_checks."""
    org_id = x_org_id.strip()
    now_utc = datetime.now(timezone.utc)
    period_key = now_utc.strftime("%Y-%m")

    row = (
        db.execute(
            text(
                """
                SELECT
                    oe.org_id,
                    oe.plan_tier,
                    oe.subscription_status,
                    oe.stripe_customer_id,
                    oe.current_period_end,
                    oe.max_monitored_jurisdictions,
                    oe.monthly_rule_checks
                FROM org_entitlements oe
                WHERE oe.org_id = :org_id
                LIMIT 1
                """
            ),
            {"org_id": org_id},
        )
        .mappings()
        .first()
    )

    if row is None:
        starter_cfg = PLAN_CONFIG["starter"]
        return EntitlementSummaryResponse(
            org_id=org_id,
            has_entitlement=False,
            plan_tier="none",
            subscription_status="inactive",
            stripe_customer_id=None,
            current_period_end=None,
            period_key=period_key,
            monitored_jurisdictions=QuotaUsageSummary(
                used=0,
                limit=starter_cfg["max_monitored_jurisdictions"],
                remaining=starter_cfg["max_monitored_jurisdictions"],
            ),
            monthly_rule_checks=QuotaUsageSummary(
                used=0,
                limit=starter_cfg["monthly_rule_checks"],
                remaining=starter_cfg["monthly_rule_checks"],
            ),
        )

    plan_tier = str(row.get("plan_tier") or "starter").strip().lower()
    plan_cfg = PLAN_CONFIG.get(plan_tier, PLAN_CONFIG["starter"])
    sub_status = str(row.get("subscription_status") or "inactive").strip().lower()

    jurisdiction_limit = int(
        row.get("max_monitored_jurisdictions")
        if row.get("max_monitored_jurisdictions") is not None
        else plan_cfg["max_monitored_jurisdictions"]
    )
    rule_checks_limit = int(
        row.get("monthly_rule_checks")
        if row.get("monthly_rule_checks") is not None
        else plan_cfg["monthly_rule_checks"]
    )

    count_res = db.execute(
        text(
            """
            SELECT COUNT(*)
            FROM entity_jurisdiction_monitors
            WHERE org_id = :org_id
            """
        ),
        {"org_id": org_id},
    )
    monitored_used = int(
        count_res.scalar_one()
        if hasattr(count_res, "scalar_one")
        else (count_res.scalar() or 0)
    )

    usage_res = db.execute(
        text(
            """
            SELECT COALESCE(used_count, 0)
            FROM org_usage_counters
            WHERE org_id = :org_id
              AND period_key = :period_key
              AND metric = 'monthly_rule_checks'
            LIMIT 1
            """
        ),
        {"org_id": org_id, "period_key": period_key},
    )
    rule_checks_used = int(
        (
            usage_res.scalar_one_or_none()
            if hasattr(usage_res, "scalar_one_or_none")
            else (usage_res.scalar() or 0)
        )
        or 0
    )

    return EntitlementSummaryResponse(
        org_id=org_id,
        has_entitlement=True,
        plan_tier=plan_tier,
        subscription_status=sub_status,
        stripe_customer_id=(
            str(row["stripe_customer_id"]) if row.get("stripe_customer_id") else None
        ),
        current_period_end=row.get("current_period_end"),
        period_key=period_key,
        monitored_jurisdictions=QuotaUsageSummary(
            used=monitored_used,
            limit=jurisdiction_limit,
            remaining=max(0, jurisdiction_limit - monitored_used),
        ),
        monthly_rule_checks=QuotaUsageSummary(
            used=rule_checks_used,
            limit=rule_checks_limit,
            remaining=max(0, rule_checks_limit - rule_checks_used),
        ),
    )

