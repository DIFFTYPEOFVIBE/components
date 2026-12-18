from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
from typing import Any
from unittest.mock import MagicMock, patch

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


def _build_client(execute_results: list[_FakeResult]) -> tuple[TestClient, MagicMock]:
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
        return {
            "org_id": ctx.org_id,
            "quota_metric": ctx.quota_metric,
            "used_count": ctx.used_count,
            "limit_count": ctx.limit_count,
        }

    app.dependency_overrides[stripe_entitlements.get_db] = lambda: mock_db
    return TestClient(app), mock_db


def _active_row(limit_checks: int = 100) -> dict[str, Any]:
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
    client, mock_db = _build_client(
        [
            _FakeResult(first_row=_active_row(limit_checks=100)),
            _FakeResult(first_row=None),
            _FakeResult(scalar_or_none=100),
            _FakeResult(first_row=_active_row(limit_checks=100)),
            _FakeResult(first_row={"used_count": 1}),
        ]
    )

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
