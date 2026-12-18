from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
from typing import Any
from unittest.mock import MagicMock, patch

# Ensure module-level DATABASE_URL check passes during import
os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test_db")

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.routers import stripe_billing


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


def _build_entitlement_client(execute_results: list[_FakeResult]) -> tuple[TestClient, MagicMock]:
    mock_db = MagicMock()
    mock_db.execute.side_effect = execute_results

    app = FastAPI()
    app.include_router(stripe_billing.router)
    app.dependency_overrides[stripe_billing.get_db] = lambda: mock_db
    return TestClient(app), mock_db


# ---------------------------------------------------------------------------
# 1. Missing Organization Defaults
# ---------------------------------------------------------------------------
def test_get_billing_entitlement_missing_org_returns_defaults():
    client, _ = _build_entitlement_client([_FakeResult(first_row=None)])
    expected_period = datetime.now(timezone.utc).strftime("%Y-%m")

    resp = client.get("/api/v1/billing/entitlement", headers={"X-Org-Id": "org_unknown"})

    assert resp.status_code == 200
    assert resp.json() == {
        "org_id": "org_unknown",
        "has_entitlement": False,
        "plan_tier": "none",
        "subscription_status": "inactive",
        "stripe_customer_id": None,
        "current_period_end": None,
        "period_key": expected_period,
        "monitored_jurisdictions": {
            "used": 0,
            "limit": 5,
            "remaining": 5,
        },
        "monthly_rule_checks": {
            "used": 0,
            "limit": 1000,
            "remaining": 1000,
        },
    }


# ---------------------------------------------------------------------------
# 2. Active Entitlement & Quota Usage Calculation
# ---------------------------------------------------------------------------
def test_get_billing_entitlement_active_returns_usage_and_remaining():
    period_end = datetime.now(timezone.utc) + timedelta(days=20)
    expected_period = datetime.now(timezone.utc).strftime("%Y-%m")

    entitlement_row = {
        "org_id": "org_growth",
        "plan_tier": "growth",
        "subscription_status": "active",
        "stripe_customer_id": "cus_growth_001",
        "current_period_end": period_end,
        "max_monitored_jurisdictions": 25,
        "monthly_rule_checks": 10000,
    }

    client, _ = _build_entitlement_client([
        _FakeResult(first_row=entitlement_row),
        _FakeResult(scalar=9),
        _FakeResult(scalar_or_none=2450),
    ])

    resp = client.get("/api/v1/billing/entitlement", headers={"X-Org-Id": "org_growth"})

    assert resp.status_code == 200
    body = resp.json()
    assert body["org_id"] == "org_growth"
    assert body["has_entitlement"] is True
    assert body["plan_tier"] == "growth"
    assert body["subscription_status"] == "active"
    assert body["stripe_customer_id"] == "cus_growth_001"
    assert body["current_period_end"] is not None
    assert body["period_key"] == expected_period
    assert body["monitored_jurisdictions"] == {
        "used": 9,
        "limit": 25,
        "remaining": 16,
    }
    assert body["monthly_rule_checks"] == {
        "used": 2450,
        "limit": 10000,
        "remaining": 7550,
    }


def test_get_billing_entitlement_clamps_remaining_at_zero_when_over_limit():
    entitlement_row = {
        "org_id": "org_clamped",
        "plan_tier": "starter",
        "subscription_status": "active",
        "stripe_customer_id": "cus_clamped_001",
        "current_period_end": None,
        "max_monitored_jurisdictions": 5,
        "monthly_rule_checks": 1000,
    }

    client, _ = _build_entitlement_client([
        _FakeResult(first_row=entitlement_row),
        _FakeResult(scalar=7),
        _FakeResult(scalar_or_none=1500),
    ])

    resp = client.get("/api/v1/billing/entitlement", headers={"X-Org-Id": "org_clamped"})

    assert resp.status_code == 200
    body = resp.json()
    assert body["monitored_jurisdictions"] == {
        "used": 7,
        "limit": 5,
        "remaining": 0,
    }
    assert body["monthly_rule_checks"] == {
        "used": 1500,
        "limit": 1000,
        "remaining": 0,
    }
