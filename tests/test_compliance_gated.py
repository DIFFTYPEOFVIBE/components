from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any
from unittest.mock import MagicMock, patch

os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test_db")

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.routers.compliance_gated import router
from app.dependencies.stripe_entitlements import get_db

app = FastAPI()
app.include_router(router)
client = TestClient(app)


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


# ---------------------------------------------------------------------------
# 1. Monitored Jurisdictions Tests
# ---------------------------------------------------------------------------
def test_add_monitor_success():
    mock_db = MagicMock()
    entitlement_row = {
        "org_id": "org_starter_1",
        "plan_tier": "starter",
        "subscription_status": "active",
        "stripe_customer_id": "cus_123",
        "current_period_end": None,
        "max_monitored_jurisdictions": 5,
        "monthly_rule_checks": 1000,
    }

    mock_db.execute.side_effect = [
        _FakeResult(first_row=entitlement_row),
        _FakeResult(scalar=2),
    ]

    app.dependency_overrides[get_db] = lambda: mock_db
    try:
        resp = client.post(
            "/api/v1/compliance/monitors",
            headers={"X-Org-Id": "org_starter_1"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["org_id"] == "org_starter_1"
        assert data["plan_tier"] == "starter"
        assert data["monitored_used"] == 3  # 2 existing + 1 increment
        assert data["monitored_limit"] == 5
    finally:
        app.dependency_overrides.clear()


def test_add_monitor_quota_exceeded_returns_402():
    mock_db = MagicMock()
    entitlement_row = {
        "org_id": "org_starter_max",
        "plan_tier": "starter",
        "subscription_status": "active",
        "stripe_customer_id": "cus_123",
        "current_period_end": None,
        "max_monitored_jurisdictions": 5,
        "monthly_rule_checks": 1000,
    }

    mock_db.execute.side_effect = [
        _FakeResult(first_row=entitlement_row),
        _FakeResult(scalar=5),
    ]

    app.dependency_overrides[get_db] = lambda: mock_db
    try:
        resp = client.post(
            "/api/v1/compliance/monitors",
            headers={"X-Org-Id": "org_starter_max"},
        )
        assert resp.status_code == 402
        assert resp.json()["detail"]["code"] == "quota_exceeded"
    finally:
        app.dependency_overrides.clear()



# ---------------------------------------------------------------------------
# 2. Feature Gating & Quota Tests for CSV Export
# ---------------------------------------------------------------------------
def test_export_csv_feature_not_allowed_on_starter():
    mock_db = MagicMock()
    entitlement_row = {
        "org_id": "org_starter_export",
        "plan_tier": "starter",
        "subscription_status": "active",
        "stripe_customer_id": "cus_123",
        "current_period_end": None,
        "max_monitored_jurisdictions": 5,
        "monthly_rule_checks": 1000,
    }
    mock_db.execute.return_value = _FakeResult(first_row=entitlement_row)

    app.dependency_overrides[get_db] = lambda: mock_db
    try:
        resp = client.post(
            "/api/v1/compliance/exports/csv",
            headers={"X-Org-Id": "org_starter_export"},
        )
        assert resp.status_code == 403
        assert resp.json()["detail"]["code"] == "plan_feature_forbidden"
    finally:
        app.dependency_overrides.clear()


def test_export_csv_growth_plan_success():
    mock_db = MagicMock()
    entitlement_row = {
        "org_id": "org_growth_export",
        "plan_tier": "growth",
        "subscription_status": "active",
        "stripe_customer_id": "cus_456",
        "current_period_end": None,
        "max_monitored_jurisdictions": 25,
        "monthly_rule_checks": 10000,
    }
    usage_row = {"used_count": 55}

    mock_db.execute.side_effect = [
        _FakeResult(first_row=entitlement_row),
        _FakeResult(first_row=usage_row),
    ]

    app.dependency_overrides[get_db] = lambda: mock_db
    try:
        resp = client.post(
            "/api/v1/compliance/exports/csv",
            headers={"X-Org-Id": "org_growth_export"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["org_id"] == "org_growth_export"
        assert data["checks_used"] == 55
        assert data["checks_limit"] == 10000
    finally:
        app.dependency_overrides.clear()


def test_export_csv_missing_subscription_returns_402():
    mock_db = MagicMock()
    mock_db.execute.return_value = _FakeResult(first_row=None)

    app.dependency_overrides[get_db] = lambda: mock_db
    try:
        resp = client.post(
            "/api/v1/compliance/exports/csv",
            headers={"X-Org-Id": "org_unregistered"},
        )
        assert resp.status_code == 402
        assert resp.json()["detail"]["code"] == "subscription_required"
    finally:
        app.dependency_overrides.clear()

