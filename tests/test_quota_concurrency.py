from __future__ import annotations

import os
import threading
from concurrent.futures import ThreadPoolExecutor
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


class _AtomicUsageCounterStore:
    """Thread-safe in-memory stand-in for Postgres ON CONFLICT ... WHERE ... RETURNING."""

    def __init__(self, initial_used: int, limit_count: int):
        self._lock = threading.Lock()
        self.used_count = initial_used
        self.limit_count = limit_count

    def try_increment(self, increment_by: int) -> dict[str, int] | None:
        with self._lock:
            if self.used_count + increment_by <= self.limit_count:
                self.used_count += increment_by
                return {"used_count": self.used_count}
            return None

    def read_used(self) -> int:
        with self._lock:
            return self.used_count


def test_concurrent_requests_enforce_monthly_rule_checks_limit_atomically():
    plan_limit = 100
    initial_used = 98
    increment_by = 1
    workers = 10

    store = _AtomicUsageCounterStore(initial_used=initial_used, limit_count=plan_limit)
    commits = {"count": 0}
    commits_lock = threading.Lock()

    entitlement_row = {
        "org_id": "org_concurrent",
        "plan_tier": "growth",
        "subscription_status": "active",
        "stripe_customer_id": "cus_concurrent",
        "current_period_end": datetime.now(timezone.utc) + timedelta(days=14),
        "max_monitored_jurisdictions": 25,
        "monthly_rule_checks": plan_limit,
    }

    def _make_session() -> MagicMock:
        mock_db = MagicMock()

        def _execute(stmt: Any, params: dict[str, Any] | None = None) -> _FakeResult:
            sql = str(stmt)
            if "FROM org_entitlements" in sql:
                return _FakeResult(first_row=entitlement_row)
            if "INSERT INTO org_usage_counters" in sql:
                # In require_stripe_entitlement, parameter is named :inc
                inc = int((params or {}).get("inc", (params or {}).get("increment_by", increment_by)))
                updated = store.try_increment(inc)
                return _FakeResult(first_row=updated)
            if "SELECT COALESCE(used_count, 0)" in sql or "SELECT used_count" in sql:
                return _FakeResult(scalar_or_none=store.read_used())
            return _FakeResult()

        def _commit() -> None:
            with commits_lock:
                commits["count"] += 1

        mock_db.execute.side_effect = _execute
        mock_db.commit.side_effect = _commit
        return mock_db

    app = FastAPI()
    dep = require_stripe_entitlement(
        feature="api_export",
        quota_metric="monthly_rule_checks",
        increment_by=increment_by,
    )

    @app.post("/exports/csv")
    def _export(ctx: EntitlementContext = Depends(dep)):
        return {
            "org_id": ctx.org_id,
            "used_count": ctx.used_count,
            "limit_count": ctx.limit_count,
        }

    app.dependency_overrides[stripe_entitlements.get_db] = _make_session

    fixed_now = datetime(2026, 12, 17, 23, 0, tzinfo=timezone.utc)
    with (
        TestClient(app) as client,
        patch.object(stripe_entitlements, "datetime") as mock_datetime,
    ):
        mock_datetime.now.return_value = fixed_now

        def _fire_request(_: int):
            return client.post("/exports/csv", headers={"X-Org-Id": "org_concurrent"})

        with ThreadPoolExecutor(max_workers=workers) as pool:
            responses = list(pool.map(_fire_request, range(workers)))

    ok_responses = [r for r in responses if r.status_code == 200]
    denied_responses = [r for r in responses if r.status_code == 402]

    assert len(ok_responses) == 2
    assert len(denied_responses) == 8

    granted_counts = sorted(r.json()["used_count"] for r in ok_responses)
    assert granted_counts == [99, 100]
    assert store.read_used() == 100
    assert commits["count"] == 2

    for denied in denied_responses:
        detail = denied.json()["detail"]
        assert detail["code"] == "quota_exceeded"
        assert detail["quota_metric"] == "monthly_rule_checks"
        assert detail["used"] == 100
        assert detail["limit"] == 100
