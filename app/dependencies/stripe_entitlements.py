from __future__ import annotations

import logging
import os
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Callable

from dotenv import load_dotenv
from fastapi import Depends, Header, HTTPException, status
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

load_dotenv()

logger = logging.getLogger(__name__)

DATABASE_URL = os.environ.get("DATABASE_URL", "")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is required")

engine = create_engine(DATABASE_URL, pool_pre_ping=True, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


PLAN_CONFIG: dict[str, dict[str, Any]] = {
    "starter": {
        "max_monitored_jurisdictions": 5,
        "monthly_rule_checks": 1000,
        "allowed_features": {"nexus_calculator", "state_monitor"},
    },
    "growth": {
        "max_monitored_jurisdictions": 25,
        "monthly_rule_checks": 10000,
        "allowed_features": {
            "nexus_calculator",
            "state_monitor",
            "diff_alerts",
            "api_export",
        },
    },
    "agency": {
        "max_monitored_jurisdictions": 50,
        "monthly_rule_checks": 100000,
        "allowed_features": {
            "nexus_calculator",
            "state_monitor",
            "diff_alerts",
            "api_export",
            "multi_entity",
        },
    },
}

ACTIVE_SUBSCRIPTION_STATUSES = {"active", "trialing"}


@dataclass(frozen=True)
class EntitlementContext:
    org_id: str
    plan_tier: str
    subscription_status: str
    stripe_customer_id: str | None
    quota_metric: str
    used_count: int
    limit_count: int
    current_period_end: datetime | None


def _current_billing_period_key(now_utc: datetime) -> str:
    return now_utc.strftime("%Y-%m")


def require_stripe_entitlement(
    *,
    feature: str,
    quota_metric: str = "monthly_rule_checks",
    increment_by: int = 1,
) -> Callable[..., EntitlementContext]:
    """
    FastAPI dependency enforcing:
      1. Active/trialing Stripe subscription entitlement -> else 402 Payment Required
      2. Plan tier feature permission -> else 403 Forbidden
      3. Period usage quota enforcement (atomic increment when quota_metric is tracked) -> else 402 Payment Required
    """

    def _dependency(
        x_org_id: str = Header(..., min_length=1, max_length=128, alias="X-Org-Id"),
        db: Session = Depends(get_db),
    ) -> EntitlementContext:
        org_id = x_org_id.strip()
        now_utc = datetime.now(timezone.utc)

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
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail={
                    "code": "subscription_required",
                    "message": "An active subscription is required to access this resource.",
                    "org_id": org_id,
                },
            )

        plan_tier = str(row["plan_tier"] or "").lower()
        sub_status = str(row["subscription_status"] or "").lower()
        period_end = row.get("current_period_end")

        if plan_tier == "free":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "entitlement_required",
                    "feature": feature,
                    "required_feature": feature,
                    "plan_tier": "free",
                    "subscription_status": sub_status,
                    "message": f"Feature '{feature}' requires an active plan entitlement.",
                    "org_id": org_id,
                },
            )

        if sub_status not in ACTIVE_SUBSCRIPTION_STATUSES:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail={
                    "code": "payment_required",
                    "message": f"Subscription status is '{sub_status}'. An active or trialing subscription is required.",
                    "org_id": org_id,
                    "subscription_status": sub_status,
                },
            )

        if period_end is not None and period_end < now_utc:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail={
                    "code": "payment_required",
                    "message": "Subscription period has expired. Please renew your subscription.",
                    "org_id": org_id,
                    "current_period_end": period_end.isoformat(),
                },
            )

        plan_cfg = PLAN_CONFIG.get(plan_tier)
        if plan_cfg is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "unknown_plan_tier",
                    "message": f"Unrecognized plan tier '{plan_tier}'.",
                    "org_id": org_id,
                    "plan_tier": plan_tier,
                },
            )

        if feature not in plan_cfg["allowed_features"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "plan_feature_forbidden",
                    "message": f"Feature '{feature}' is not included in your '{plan_tier}' plan.",
                    "org_id": org_id,
                    "plan_tier": plan_tier,
                    "required_feature": feature,
                },
            )


        if quota_metric in ("monitored_jurisdictions", "max_monitored_jurisdictions"):
            limit_count = int(
                row.get("max_monitored_jurisdictions")
                if row.get("max_monitored_jurisdictions") is not None
                else plan_cfg["max_monitored_jurisdictions"]
            )
            count_res = db.execute(
                text(
                    """
                    SELECT COUNT(1)
                    FROM entity_jurisdiction_monitors
                    WHERE org_id = :org_id
                    """
                ),
                {"org_id": org_id},
            )
            count_val = (
                count_res.scalar_one()
                if hasattr(count_res, "scalar_one")
                else (count_res.scalar() or 0)
            )
            current_count = int(count_val or 0)
            projected_count = current_count + increment_by
            if projected_count > limit_count:
                raise HTTPException(
                    status_code=status.HTTP_402_PAYMENT_REQUIRED,
                    detail={
                        "code": "quota_exceeded",
                        "message": f"Monitored jurisdiction quota exceeded ({current_count}/{limit_count} used).",
                        "org_id": org_id,
                        "quota_metric": quota_metric,
                        "used": current_count,
                        "limit": limit_count,
                    },
                )
            used_count = projected_count

        else:
            limit_count = int(
                row.get("monthly_rule_checks")
                if row.get("monthly_rule_checks") is not None
                else plan_cfg["monthly_rule_checks"]
            )
            period_key = _current_billing_period_key(now_utc)
            inc = max(1, increment_by)

            usage_row = (
                db.execute(
                    text(
                        """
                        INSERT INTO org_usage_counters (org_id, period_key, metric, used_count, updated_at)
                        VALUES (:org_id, :period_key, :metric, :inc, :now_utc)
                        ON CONFLICT (org_id, period_key, metric)
                        DO UPDATE SET
                            used_count = org_usage_counters.used_count + EXCLUDED.used_count,
                            updated_at = EXCLUDED.updated_at
                        WHERE org_usage_counters.used_count + EXCLUDED.used_count <= :limit_count
                        RETURNING used_count
                        """
                    ),
                    {
                        "org_id": org_id,
                        "period_key": period_key,
                        "metric": quota_metric,
                        "inc": inc,
                        "now_utc": now_utc,
                        "limit_count": limit_count,
                    },
                )
                .mappings()
                .first()
            )

            if usage_row is None:
                existing_used = int(
                    db.execute(
                        text(
                            """
                            SELECT COALESCE(used_count, 0)
                            FROM org_usage_counters
                            WHERE org_id = :org_id
                              AND period_key = :period_key
                              AND metric = :metric
                            """
                        ),
                        {
                            "org_id": org_id,
                            "period_key": period_key,
                            "metric": quota_metric,
                        },
                    ).scalar_one_or_none()
                    or 0
                )
                raise HTTPException(
                    status_code=status.HTTP_402_PAYMENT_REQUIRED,
                    detail={
                        "code": "quota_exceeded",
                        "message": f"Monthly '{quota_metric}' quota exceeded ({existing_used}/{limit_count} used).",
                        "org_id": org_id,
                        "quota_metric": quota_metric,
                        "used": existing_used,
                        "limit": limit_count,
                    },
                )

            db.commit()
            used_count = int(usage_row["used_count"])

        return EntitlementContext(
            org_id=org_id,
            plan_tier=plan_tier,
            subscription_status=sub_status,
            stripe_customer_id=(
                str(row["stripe_customer_id"]) if row.get("stripe_customer_id") else None
            ),
            quota_metric=quota_metric,
            used_count=used_count,
            limit_count=limit_count,
            current_period_end=period_end,
        )

    return _dependency

