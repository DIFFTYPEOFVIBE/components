from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
from typing import Any
from unittest.mock import MagicMock

# Ensure module-level DATABASE_URL check passes during import
os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test_db")

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.dependencies import stripe_entitlements
from app.dependencies.stripe_entitlements import EntitlementContext, require_stripe_entitlement


class _FakeResult:
    def __init__(
        self,
        *,
        first_row: dict[str, Any] | None = None,
        scalar_or_none: Any = None,
    ):
        self._first_row = first_row
        self._scalar_or_none = scalar_or_none

    def mappings(self) -> "_FakeResult":
        return self

    def first(self) -> dict[str, Any] | None:
        return self._first_row

    def scalar_one_or_none(self) -> Any:
        return self._scalar_or_none


def _build_client(execute_results: list[_FakeResult]) -> TestClient:
    mock_db = MagicMock()
    mock_db.execute.side_effect = execute_results

    app = FastAPI()
    dep = require_stripe_entitlement(
        feature="api_export",
        quota_metric="monthly_rule_checks",
        increment_by=1,
    )

    @app.post("/exports/csv")
    def _export(ctx: EntitlementContext = Depends(dep)):
        return {"org_id": ctx.org_id, "used_count": ctx.used_count}

    app.dependency_overrides[stripe_entitlements.get_db] = lambda: mock_db
    return TestClient(app)


def test_402_quota_exceeded_payload_matches_parse_entitlement_gate_response():
    entitlement_row = {
        "org_id": "org_acme",
        "plan_tier": "growth",
        "subscription_status": "active",
        "stripe_customer_id": "cus_acme",
        "current_period_end": datetime.now(timezone.utc) + timedelta(days=15),
        "max_monitored_jurisdictions": 10,
        "monthly_rule_checks": 100,
    }
    client = _build_client(
        [
            _FakeResult(first_row=entitlement_row),
            _FakeResult(first_row=None),  # atomic ON CONFLICT cap guard rejected
            _FakeResult(scalar_or_none=100),
        ]
    )

    resp = client.post("/exports/csv", headers={"X-Org-Id": "org_acme"})

    assert resp.status_code == 402
    detail = resp.json()["detail"]

    assert detail["code"] == "quota_exceeded"
    assert detail["quota_metric"] == "monthly_rule_checks"
    assert detail["used"] == 100
    assert detail["limit"] == 100
    assert isinstance(detail.get("message"), str) and len(detail["message"]) > 0
    assert set(detail.keys()) >= {"code", "quota_metric", "used", "limit", "message"}


def test_403_entitlement_required_payload_matches_parse_entitlement_gate_response():
    inactive_row = {
        "org_id": "org_acme",
        "plan_tier": "free",
        "subscription_status": "canceled",
        "stripe_customer_id": "cus_acme",
        "current_period_end": datetime.now(timezone.utc) - timedelta(days=1),
        "max_monitored_jurisdictions": 1,
        "monthly_rule_checks": 0,
    }
    client = _build_client([_FakeResult(first_row=inactive_row)])

    resp = client.post("/exports/csv", headers={"X-Org-Id": "org_acme"})

    assert resp.status_code == 403
    detail = resp.json()["detail"]

    assert detail["code"] == "entitlement_required"
    assert detail["feature"] == "api_export"
    assert detail["plan_tier"] == "free"
    assert detail["subscription_status"] == "canceled"
    assert isinstance(detail.get("message"), str) and len(detail["message"]) > 0
    assert set(detail.keys()) >= {
        "code",
        "feature",
        "plan_tier",
        "subscription_status",
        "message",
    }
