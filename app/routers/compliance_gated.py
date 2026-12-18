from __future__ import annotations

from fastapi import APIRouter, Depends
from app.dependencies.stripe_entitlements import EntitlementContext, require_stripe_entitlement

router = APIRouter(prefix="/api/v1/compliance", tags=["compliance-gated"])


@router.post("/monitors")
def add_jurisdiction_monitor(
    entitlement: EntitlementContext = Depends(
        require_stripe_entitlement(
            feature="state_monitor",
            quota_metric="monitored_jurisdictions",
            increment_by=1,
        )
    ),
):
    return {
        "org_id": entitlement.org_id,
        "plan_tier": entitlement.plan_tier,
        "monitored_used": entitlement.used_count,
        "monitored_limit": entitlement.limit_count,
    }


@router.post("/exports/csv")
def export_compliance_csv(
    entitlement: EntitlementContext = Depends(
        require_stripe_entitlement(
            feature="api_export",
            quota_metric="monthly_rule_checks",
            increment_by=5,
        )
    ),
):
    return {
        "org_id": entitlement.org_id,
        "checks_used": entitlement.used_count,
        "checks_limit": entitlement.limit_count,
    }
