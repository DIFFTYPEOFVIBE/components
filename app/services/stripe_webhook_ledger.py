from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Optional

from sqlalchemy import func, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.models.stripe_billing import OrgEntitlement, StripeWebhookEvent


@dataclass(frozen=True)
class ClaimResult:
    claimed: bool
    event_id: str


def claim_webhook_event(
    db: Session,
    *,
    event_id: str,
    event_type: str,
    event_created: int,
    org_id: Optional[str] = None,
    stripe_object_id: Optional[str] = None,
    livemode: bool = False,
) -> ClaimResult:
    """Atomically claim a Stripe event ID in stripe_webhook_events.

    Returns ClaimResult(claimed=True, ...) on first delivery, or
    ClaimResult(claimed=False, ...) if the event_id already exists.
    """
    now = datetime.now(timezone.utc)
    stmt = (
        insert(StripeWebhookEvent)
        .values(
            event_id=event_id,
            event_type=event_type,
            event_created=event_created,
            org_id=org_id,
            stripe_object_id=stripe_object_id,
            livemode=livemode,
            status="processed",
            error_detail=None,
            received_at=now,
            created_at=now,
            processed_at=now,
        )
        .on_conflict_do_nothing(index_elements=[StripeWebhookEvent.event_id])
        .returning(StripeWebhookEvent.event_id)
    )
    claimed_id = db.execute(stmt).scalar_one_or_none()
    return ClaimResult(claimed=claimed_id is not None, event_id=event_id)


def mark_webhook_event_stale(
    db: Session,
    *,
    event_id: str,
    reason: str = "ignored_stale_event",
) -> bool:
    """Mark a claimed event as ignored_stale without regressing active state."""
    stmt = (
        update(StripeWebhookEvent)
        .where(StripeWebhookEvent.event_id == event_id)
        .values(
            status="ignored_stale",
            error_detail=reason,
            processed_at=func.now(),
        )
    )
    result = db.execute(stmt)
    return (result.rowcount or 0) > 0


def mark_webhook_event_failed(
    db: Session,
    *,
    event_id: str,
    error_detail: str,
) -> bool:
    """Record a processing failure so operators or retries can triage the ledger row."""
    stmt = (
        update(StripeWebhookEvent)
        .where(StripeWebhookEvent.event_id == event_id)
        .values(
            status="failed",
            error_detail=error_detail[:2000],
            processed_at=func.now(),
        )
    )
    result = db.execute(stmt)
    return (result.rowcount or 0) > 0


def apply_entitlement_if_newer(
    db: Session,
    *,
    org_id: str,
    event_id: str,
    event_created: int,
    values: dict[str, Any],
) -> bool:
    """Atomically apply entitlement changes only when event_created is strictly newer.

    Returns True if org_entitlements was updated, False if rejected as stale or missing.
    """
    update_values = {
        **values,
        "last_event_created": event_created,
        "last_event_id": event_id,
        "updated_at": func.now(),
    }
    stmt = (
        update(OrgEntitlement)
        .where(
            OrgEntitlement.org_id == org_id,
            OrgEntitlement.last_event_created < event_created,
        )
        .values(**update_values)
        .returning(OrgEntitlement.org_id)
    )
    updated_org_id = db.execute(stmt).scalar_one_or_none()
    return updated_org_id is not None


def process_webhook_event_lifecycle(
    db: Session,
    *,
    event: dict[str, Any],
    org_id: str,
    obj_id: Optional[str] = None,
    plan_tier: str,
    subscription_status: str,
    current_period_end: Optional[datetime] = None,
) -> dict[str, Any]:
    """Canonical lifecycle handler to atomically claim, apply, demote, or record webhook events."""
    claim = claim_webhook_event(
        db,
        event_id=event["id"],
        event_type=event["type"],
        event_created=int(event["created"]),
        org_id=org_id,
        stripe_object_id=obj_id,
        livemode=bool(event.get("livemode", False)),
    )
    if not claim.claimed:
        return {"status": "duplicate", "event_id": event["id"]}
    db.commit()

    try:
        applied = apply_entitlement_if_newer(
            db,
            org_id=org_id,
            event_id=event["id"],
            event_created=int(event["created"]),
            values={
                "plan_tier": plan_tier,
                "subscription_status": subscription_status,
                "current_period_end": current_period_end,
            },
        )
        if not applied:
            mark_webhook_event_stale(db, event_id=event["id"])
            db.commit()
            return {"status": "ignored_stale", "event_id": event["id"]}
        db.commit()
        return {"status": "processed", "event_id": event["id"]}
    except Exception as exc:
        db.rollback()
        mark_webhook_event_failed(db, event_id=event["id"], error_detail=str(exc))
        db.commit()
        raise

