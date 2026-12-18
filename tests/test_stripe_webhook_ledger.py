from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from sqlalchemy.dialects import postgresql

from app.services.stripe_webhook_ledger import (
    ClaimResult,
    apply_entitlement_if_newer,
    claim_webhook_event,
    mark_webhook_event_failed,
    mark_webhook_event_stale,
    process_webhook_event_lifecycle,
)


@dataclass
class _FakeResult:
    scalar_value: Any = None
    rowcount: int = 0

    def scalar_one_or_none(self) -> Any:
        return self.scalar_value


class _RecordingSession:
    def __init__(self, responses: list[_FakeResult]) -> None:
        self._responses = list(responses)
        self.statements: list[Any] = []
        self.committed: int = 0
        self.rolled_back: int = 0

    def execute(self, stmt: Any) -> _FakeResult:
        self.statements.append(stmt)
        if not self._responses:
            raise AssertionError("Unexpected db.execute() call with no stubbed response")
        return self._responses.pop(0)

    def commit(self) -> None:
        self.committed += 1

    def rollback(self) -> None:
        self.rolled_back += 1


def _compile_pg(stmt: Any) -> str:
    compiled = stmt.compile(dialect=postgresql.dialect())
    return str(compiled)


def test_claim_webhook_event_first_delivery_returns_claimed_true():
    db = _RecordingSession([_FakeResult(scalar_value="evt_123")])

    result = claim_webhook_event(
        db,
        event_id="evt_123",
        event_type="customer.subscription.updated",
        event_created=1734567890,
        org_id="org_acme",
        stripe_object_id="sub_123",
        livemode=True,
    )

    assert result == ClaimResult(claimed=True, event_id="evt_123")
    sql = _compile_pg(db.statements[0]).upper()
    assert "INSERT INTO STRIPE_WEBHOOK_EVENTS" in sql
    assert "ON CONFLICT (EVENT_ID) DO NOTHING" in sql
    assert "RETURNING STRIPE_WEBHOOK_EVENTS.EVENT_ID" in sql


def test_claim_webhook_event_duplicate_returns_claimed_false():
    db = _RecordingSession([_FakeResult(scalar_value=None)])

    result = claim_webhook_event(
        db,
        event_id="evt_123",
        event_type="customer.subscription.updated",
        event_created=1734567890,
    )

    assert result == ClaimResult(claimed=False, event_id="evt_123")


def test_mark_webhook_event_stale_updates_row_and_returns_bool():
    db = _RecordingSession([_FakeResult(rowcount=1), _FakeResult(rowcount=0)])

    assert mark_webhook_event_stale(db, event_id="evt_old", reason="older_than_guard") is True
    assert mark_webhook_event_stale(db, event_id="evt_missing") is False

    sql = _compile_pg(db.statements[0]).upper()
    assert "UPDATE STRIPE_WEBHOOK_EVENTS" in sql
    assert "STATUS=" in sql.replace(" ", "")
    assert "PROCESSED_AT=" in sql.replace(" ", "")
    assert "NOW()" in sql


def test_mark_webhook_event_failed_truncates_error_detail():
    db = _RecordingSession([_FakeResult(rowcount=1)])
    long_error = "x" * 5000

    updated = mark_webhook_event_failed(db, event_id="evt_err", error_detail=long_error)

    assert updated is True
    compiled = db.statements[0].compile(dialect=postgresql.dialect())
    assert any(
        isinstance(v, str) and v.startswith("xxx") and len(v) == 2000
        for v in compiled.params.values()
    )


def test_apply_entitlement_if_newer_enforces_monotonic_guard():
    db = _RecordingSession(
        [
            _FakeResult(scalar_value="org_acme"),
            _FakeResult(scalar_value=None),
        ]
    )

    applied = apply_entitlement_if_newer(
        db,
        org_id="org_acme",
        event_id="evt_new",
        event_created=2000,
        values={"plan_tier": "pro", "subscription_status": "active"},
    )
    rejected = apply_entitlement_if_newer(
        db,
        org_id="org_acme",
        event_id="evt_stale",
        event_created=1500,
        values={"plan_tier": "free", "subscription_status": "canceled"},
    )

    assert applied is True
    assert rejected is False

    sql = _compile_pg(db.statements[0]).upper()
    assert "UPDATE ORG_ENTITLEMENTS" in sql
    assert "ORG_ENTITLEMENTS.LAST_EVENT_CREATED < " in sql
    assert "RETURNING ORG_ENTITLEMENTS.ORG_ID" in sql
def test_process_webhook_event_lifecycle_duplicate():
    db = _RecordingSession([_FakeResult(scalar_value=None)])
    event = {"id": "evt_dup", "type": "customer.subscription.updated", "created": 1000}

    res = process_webhook_event_lifecycle(
        db,
        event=event,
        org_id="org_acme",
        plan_tier="growth",
        subscription_status="active",
    )
    assert res == {"status": "duplicate", "event_id": "evt_dup"}
    assert db.committed == 0


def test_process_webhook_event_lifecycle_applied():
    db = _RecordingSession([
        _FakeResult(scalar_value="evt_new"),      # claim_webhook_event
        _FakeResult(scalar_value="org_acme"),    # apply_entitlement_if_newer
    ])
    event = {"id": "evt_new", "type": "customer.subscription.updated", "created": 2000}

    res = process_webhook_event_lifecycle(
        db,
        event=event,
        org_id="org_acme",
        plan_tier="growth",
        subscription_status="active",
    )
    assert res == {"status": "processed", "event_id": "evt_new"}
    assert db.committed == 2


def test_process_webhook_event_lifecycle_stale():
    db = _RecordingSession([
        _FakeResult(scalar_value="evt_old"),   # claim_webhook_event
        _FakeResult(scalar_value=None),        # apply_entitlement_if_newer (rejected)
        _FakeResult(rowcount=1),               # mark_webhook_event_stale
    ])
    event = {"id": "evt_old", "type": "customer.subscription.updated", "created": 1500}

    res = process_webhook_event_lifecycle(
        db,
        event=event,
        org_id="org_acme",
        plan_tier="starter",
        subscription_status="active",
    )
    assert res == {"status": "ignored_stale", "event_id": "evt_old"}
    assert db.committed == 2


def test_process_webhook_event_lifecycle_failed_rollback():
    import pytest
    from unittest.mock import patch

    db = _RecordingSession([
        _FakeResult(scalar_value="evt_err"),  # claim_webhook_event
        _FakeResult(rowcount=1),              # mark_webhook_event_failed
    ])
    event = {"id": "evt_err", "type": "customer.subscription.updated", "created": 3000}

    with patch("app.services.stripe_webhook_ledger.apply_entitlement_if_newer", side_effect=RuntimeError("Deadlock")):
        with pytest.raises(RuntimeError, match="Deadlock"):
            process_webhook_event_lifecycle(
                db,
                event=event,
                org_id="org_acme",
                plan_tier="enterprise",
                subscription_status="active",
            )

    assert db.rolled_back == 1
    assert db.committed == 2

