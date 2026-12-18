from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
from typing import Any
from unittest.mock import MagicMock, patch

# Ensure module-level DATABASE_URL check passes during import
os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test_db")

import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.dependencies import stripe_entitlements
from app.dependencies.stripe_entitlements import EntitlementContext, require_stripe_entitlement


class _FakeResult:
    def __init__(
        self,
        *,
        first_row: dict[str, Any] | None = None,
        scalar: Any = None,
        scalar_or_none: Any = None,
    ):
        self._first_row = first_row
        self._scalar = scalar
        self._scalar_or_none = scalar_or_none

    def mappings(self) -> "_FakeResult":
        return self

    def first(self) -> dict[str, Any] | None:
        return self._first_row

    def scalar_one(self) -> Any:
        return self._scalar

    def scalar_one_or_none(self) -> Any:
        return self._scalar_or_none


def _build_test_client(
    *,
    execute_results: list[_FakeResult],
    feature: str = "api_export",
    quota_metric: str = "monthly_rule_checks",
    increment_by: int = 1,
) -> tuple[TestClient, MagicMock]:
    mock_db = MagicMock()
    mock_db.execute.side_effect = execute_results

    app = FastAPI()
    dep = require_stripe_entitlement(
        feature=feature,
        quota_metric=quota_metric,
        increment_by=increment_by,
    )

    @app.post("/gated")
    def _gated_endpoint(ctx: EntitlementContext = Depends(dep)):
        return {
            "org_id": ctx.org_id,
            "plan_tier": ctx.plan_tier,
            "subscription_status": ctx.subscription_status,
            "quota_metric": ctx.quota_metric,
            "used_count": ctx.used_count,
            "limit_count": ctx.limit_count,
        }

    app.dependency_overrides[stripe_entitlements.get_db] = lambda: mock_db
    return TestClient(app), mock_db


def _active_entitlement_row(
    *,
    plan_tier: str = "growth",
    subscription_status: str = "active",
    period_end_offset_days: int = 15,
    max_monitored_jurisdictions: int | None = 25,
    monthly_rule_checks: int | None = 10000,
) -> dict[str, Any]:
    return {
        "org_id": "org_123",
        "plan_tier": plan_tier,
        "subscription_status": subscription_status,
        "stripe_customer_id": "cus_test_123",
        "current_period_end": datetime.now(timezone.utc) + timedelta(days=period_end_offset_days),
        "max_monitored_jurisdictions": max_monitored_jurisdictions,
        "monthly_rule_checks": monthly_rule_checks,
    }


# ---------------------------------------------------------------------------
# 1. 402 Payment Required — Missing, Inactive, or Expired Subscriptions
# ---------------------------------------------------------------------------
def test_entitlement_missing_row_returns_402():
    client, _ = _build_test_client(execute_results=[_FakeResult(first_row=None)])

    resp = client.post("/gated", headers={"X-Org-Id": "org_missing"})

    assert resp.status_code == 402
    assert resp.json()["detail"]["code"] == "subscription_required"


@pytest.mark.parametrize("sub_status", ["past_due", "canceled", "unpaid", "incomplete_expired"])
def test_entitlement_inactive_subscription_returns_402(sub_status: str):
    row = _active_entitlement_row(subscription_status=sub_status)
    client, _ = _build_test_client(execute_results=[_FakeResult(first_row=row)])

    resp = client.post("/gated", headers={"X-Org-Id": "org_123"})

    assert resp.status_code == 402
    assert resp.json()["detail"]["code"] == "payment_required"
    assert resp.json()["detail"]["subscription_status"] == sub_status


def test_entitlement_expired_period_returns_402():
    row = _active_entitlement_row(subscription_status="active", period_end_offset_days=-2)
    client, _ = _build_test_client(execute_results=[_FakeResult(first_row=row)])

    resp = client.post("/gated", headers={"X-Org-Id": "org_123"})

    assert resp.status_code == 402
    assert resp.json()["detail"]["code"] == "payment_required"


# ---------------------------------------------------------------------------
# 2. 403 Forbidden — Feature Not Included in Plan Tier
# ---------------------------------------------------------------------------
def test_entitlement_locked_plan_feature_returns_403():
    starter_row = _active_entitlement_row(plan_tier="starter", subscription_status="active")
    client, _ = _build_test_client(
        execute_results=[_FakeResult(first_row=starter_row)],
        feature="api_export",
        quota_metric="monthly_rule_checks",
    )

    resp = client.post("/gated", headers={"X-Org-Id": "org_123"})

    assert resp.status_code == 403
    detail = resp.json()["detail"]
    assert detail["code"] == "plan_feature_forbidden"
    assert detail["plan_tier"] == "starter"
    assert detail["required_feature"] == "api_export"



# ---------------------------------------------------------------------------
# 3. 402 Payment Required — Quota Exhaustion
# ---------------------------------------------------------------------------
def test_entitlement_monthly_rule_checks_quota_exhausted_returns_402():
    row = _active_entitlement_row(plan_tier="growth", monthly_rule_checks=100)
    # 1) SELECT entitlement -> row
    # 2) Atomic upsert RETURNING used_count -> None (would exceed 100)
    # 3) SELECT existing_used -> 100
    client, mock_db = _build_test_client(
        execute_results=[
            _FakeResult(first_row=row),
            _FakeResult(first_row=None),
            _FakeResult(scalar_or_none=100),
        ],
        feature="api_export",
        quota_metric="monthly_rule_checks",
        increment_by=1,
    )

    resp = client.post("/gated", headers={"X-Org-Id": "org_123"})

    assert resp.status_code == 402
    detail = resp.json()["detail"]
    assert detail["code"] == "quota_exceeded"
    assert detail["quota_metric"] == "monthly_rule_checks"
    assert detail["used"] == 100
    assert detail["limit"] == 100
    mock_db.commit.assert_not_called()


def test_entitlement_monitored_jurisdictions_quota_exhausted_returns_402():
    row = _active_entitlement_row(plan_tier="starter", max_monitored_jurisdictions=5)
    # 1) SELECT entitlement -> row
    # 2) SELECT COUNT(*) FROM entity_jurisdiction_monitors -> 5
    client, _ = _build_test_client(
        execute_results=[
            _FakeResult(first_row=row),
            _FakeResult(scalar=5),
        ],
        feature="state_monitor",
        quota_metric="monitored_jurisdictions",
        increment_by=1,
    )

    resp = client.post("/gated", headers={"X-Org-Id": "org_123"})

    assert resp.status_code == 402
    detail = resp.json()["detail"]
    assert detail["code"] == "quota_exceeded"
    assert detail["quota_metric"] == "monitored_jurisdictions"
    assert detail["used"] == 5
    assert detail["limit"] == 5


# ---------------------------------------------------------------------------
# 4. 200 OK — Allowed Requests
# ---------------------------------------------------------------------------
def test_entitlement_allowed_rule_check_increments_and_returns_200():
    row = _active_entitlement_row(plan_tier="growth", monthly_rule_checks=500)
    # 1) SELECT entitlement -> row
    # 2) Atomic upsert RETURNING used_count -> 12
    client, mock_db = _build_test_client(
        execute_results=[
            _FakeResult(first_row=row),
            _FakeResult(first_row={"used_count": 12}),
        ],
        feature="api_export",
        quota_metric="monthly_rule_checks",
        increment_by=3,
    )

    resp = client.post("/gated", headers={"X-Org-Id": "org_123"})

    assert resp.status_code == 200
    body = resp.json()
    assert body == {
        "org_id": "org_123",
        "plan_tier": "growth",
        "subscription_status": "active",
        "quota_metric": "monthly_rule_checks",
        "used_count": 12,
        "limit_count": 500,
    }
    mock_db.commit.assert_called_once()


def test_entitlement_allowed_jurisdiction_monitor_returns_200():
    row = _active_entitlement_row(plan_tier="starter", max_monitored_jurisdictions=5)
    client, _ = _build_test_client(
        execute_results=[
            _FakeResult(first_row=row),
            _FakeResult(scalar=2),
        ],
        feature="state_monitor",
        quota_metric="monitored_jurisdictions",
        increment_by=1,
    )

    resp = client.post("/gated", headers={"X-Org-Id": "org_123"})

    assert resp.status_code == 200
    body = resp.json()
    assert body["used_count"] == 3
    assert body["limit_count"] == 5




# ---------------------------------------------------------------------------
# 5. Period Isolation (YYYY-MM)
# ---------------------------------------------------------------------------
def _active_row_for_period(limit_checks: int = 100) -> dict[str, Any]:
    return {
        "org_id": "org_acme",
        "plan_tier": "growth",
        "subscription_status": "active",
        "stripe_customer_id": "cus_acme",
        "current_period_end": datetime(2027, 1, 15, tzinfo=timezone.utc),
        "max_monitored_jurisdictions": 25,
        "monthly_rule_checks": limit_checks,
    }


def test_monthly_rule_checks_isolated_across_yyyy_mm_periods():
    nov_dt = datetime(2026, 11, 30, 23, 55, tzinfo=timezone.utc)
    dec_dt = datetime(2026, 12, 1, 0, 5, tzinfo=timezone.utc)

    # Request 1 (2026-11): entitlement row, upsert returns None (exhausted), existing_used=100 -> 402
    # Request 2 (2026-12): entitlement row, upsert returns {"used_count": 1} -> 200
    mock_db = MagicMock()
    mock_db.execute.side_effect = [
        _FakeResult(first_row=_active_row_for_period(limit_checks=100)),
        _FakeResult(first_row=None),
        _FakeResult(scalar_or_none=100),
        _FakeResult(first_row=_active_row_for_period(limit_checks=100)),
        _FakeResult(first_row={"used_count": 1}),
    ]

    app = FastAPI()
    dep = require_stripe_entitlement(
        feature="api_export",
        quota_metric="monthly_rule_checks",
        increment_by=1,
    )

    @app.post("/exports/csv")
    def _export(ctx: EntitlementContext = Depends(dep)):
        return {
            "org_id": ctx.org_id,
            "quota_metric": ctx.quota_metric,
            "used_count": ctx.used_count,
            "limit_count": ctx.limit_count,
        }

    app.dependency_overrides[stripe_entitlements.get_db] = lambda: mock_db
    client = TestClient(app)

    with patch.object(stripe_entitlements, "datetime") as mock_datetime:
        mock_datetime.now.return_value = nov_dt
        resp_nov = client.post("/exports/csv", headers={"X-Org-Id": "org_acme"})

        mock_datetime.now.return_value = dec_dt
        resp_dec = client.post("/exports/csv", headers={"X-Org-Id": "org_acme"})

    assert resp_nov.status_code == 402
    assert resp_nov.json()["detail"]["code"] == "quota_exceeded"
    assert resp_nov.json()["detail"]["used"] == 100

    assert resp_dec.status_code == 200
    assert resp_dec.json() == {
        "org_id": "org_acme",
        "quota_metric": "monthly_rule_checks",
        "used_count": 1,
        "limit_count": 100,
    }

    upsert_calls = [
        call.args[1]
        for call in mock_db.execute.call_args_list
        if "INSERT INTO org_usage_counters" in str(call.args[0])
    ]
    assert len(upsert_calls) == 2
    assert upsert_calls[0]["period_key"] == "2026-11"
    assert upsert_calls[1]["period_key"] == "2026-12"

