from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Generator

from fastapi import APIRouter, FastAPI, Header, HTTPException, Request
from fastapi.testclient import TestClient
import pytest

from app.services import stripe_webhook_ledger as ledger


@dataclass
class _FakeSession:
    commits: int = 0
    rollbacks: int = 0
    closed: bool = False

    def commit(self) -> None:
        self.commits += 1

    def rollback(self) -> None:
        self.rollbacks += 1

    def close(self) -> None:
        self.closed = True


def _build_test_app(session: _FakeSession) -> FastAPI:
    router = APIRouter()

    def get_db() -> Generator[_FakeSession, None, None]:
        try:
            yield session
        finally:
            session.close()

    @router.post("/webhooks/stripe")
    async def stripe_webhook(
        request: Request,
        stripe_signature: str | None = Header(default=None, alias="Stripe-Signature"),
    ) -> dict[str, Any]:
        if not stripe_signature:
            raise HTTPException(status_code=400, detail="missing_signature")

        event = await request.json()
        event_id = event["id"]
        event_type = event["type"]
        event_created = int(event["created"])
        data_obj = event.get("data", {}).get("object", {})
        org_id = data_obj.get("metadata", {}).get("org_id")
        obj_id = data_obj.get("id")

        db = next(get_db())
        try:
            claim = ledger.claim_webhook_event(
                db,
                event_id=event_id,
                event_type=event_type,
                event_created=event_created,
                org_id=org_id,
                stripe_object_id=obj_id,
                livemode=bool(event.get("livemode", False)),
            )
            if not claim.claimed:
                db.commit()
                return {"status": "duplicate", "event_id": event_id}

            try:
                applied = ledger.apply_entitlement_if_newer(
                    db,
                    org_id=org_id,
                    event_id=event_id,
                    event_created=event_created,
                    values={
                        "plan_tier": data_obj.get("plan_tier", "pro"),
                        "subscription_status": data_obj.get("status", "active"),
                        "stripe_subscription_id": obj_id,
                    },
                )
                if not applied:
                    ledger.mark_webhook_event_stale(
                        db,
                        event_id=event_id,
                        reason="stale_subscription_event",
                    )
                    db.commit()
                    return {"status": "ignored_stale", "event_id": event_id}

                db.commit()
                return {"status": "processed", "event_id": event_id}
            except Exception as exc:
                db.rollback()
                ledger.mark_webhook_event_failed(
                    db,
                    event_id=event_id,
                    error_detail=str(exc),
                )
                db.commit()
                raise HTTPException(status_code=500, detail="webhook_processing_failed") from exc
        finally:
            db.close()

    app = FastAPI()
    app.include_router(router)
    return app


def _sample_event(event_id: str = "evt_100", created: int = 1734567890) -> dict[str, Any]:
    return {
        "id": event_id,
        "type": "customer.subscription.updated",
        "created": created,
        "livemode": False,
        "data": {
            "object": {
                "id": "sub_100",
                "status": "active",
                "plan_tier": "pro",
                "metadata": {"org_id": "org_acme"},
            }
        },
    }


def test_webhook_rejects_missing_signature():
    session = _FakeSession()
    client = TestClient(_build_test_app(session))

    resp = client.post("/webhooks/stripe", json=_sample_event())

    assert resp.status_code == 400
    assert resp.json()["detail"] == "missing_signature"


def test_webhook_processes_newer_event(monkeypatch: pytest.MonkeyPatch):
    session = _FakeSession()
    calls: list[tuple[str, dict[str, Any]]] = []

    monkeypatch.setattr(
        ledger,
        "claim_webhook_event",
        lambda db, **kw: calls.append(("claim", kw)) or ledger.ClaimResult(True, kw["event_id"]),
    )
    monkeypatch.setattr(
        ledger,
        "apply_entitlement_if_newer",
        lambda db, **kw: calls.append(("apply", kw)) or True,
    )

    client = TestClient(_build_test_app(session))
    resp = client.post(
        "/webhooks/stripe",
        json=_sample_event("evt_new", created=2000),
        headers={"Stripe-Signature": "t=1,v1=valid"},
    )

    assert resp.status_code == 200
    assert resp.json() == {"status": "processed", "event_id": "evt_new"}
    assert session.commits == 1
    assert session.rollbacks == 0
    assert [name for name, _ in calls] == ["claim", "apply"]


def test_webhook_deduplicates_claimed_event(monkeypatch: pytest.MonkeyPatch):
    session = _FakeSession()
    apply_called = False

    monkeypatch.setattr(
        ledger,
        "claim_webhook_event",
        lambda db, **kw: ledger.ClaimResult(False, kw["event_id"]),
    )

    def _fail_if_applied(*args: Any, **kwargs: Any) -> bool:
        nonlocal apply_called
        apply_called = True
        return True

    monkeypatch.setattr(ledger, "apply_entitlement_if_newer", _fail_if_applied)

    client = TestClient(_build_test_app(session))
    resp = client.post(
        "/webhooks/stripe",
        json=_sample_event("evt_dup", created=2000),
        headers={"Stripe-Signature": "t=1,v1=valid"},
    )

    assert resp.status_code == 200
    assert resp.json() == {"status": "duplicate", "event_id": "evt_dup"}
    assert apply_called is False
    assert session.commits == 1


def test_webhook_marks_stale_event_when_guard_rejects(monkeypatch: pytest.MonkeyPatch):
    session = _FakeSession()
    stale_calls: list[dict[str, Any]] = []

    monkeypatch.setattr(
        ledger,
        "claim_webhook_event",
        lambda db, **kw: ledger.ClaimResult(True, kw["event_id"]),
    )
    monkeypatch.setattr(
        ledger,
        "apply_entitlement_if_newer",
        lambda db, **kw: False,
    )
    monkeypatch.setattr(
        ledger,
        "mark_webhook_event_stale",
        lambda db, **kw: stale_calls.append(kw) or True,
    )

    client = TestClient(_build_test_app(session))
    resp = client.post(
        "/webhooks/stripe",
        json=_sample_event("evt_stale", created=1000),
        headers={"Stripe-Signature": "t=1,v1=valid"},
    )

    assert resp.status_code == 200
    assert resp.json() == {"status": "ignored_stale", "event_id": "evt_stale"}
    assert stale_calls == [
        {"event_id": "evt_stale", "reason": "stale_subscription_event"}
    ]
    assert session.commits == 1


def test_webhook_rolls_back_and_marks_failed_on_exception(monkeypatch: pytest.MonkeyPatch):
    session = _FakeSession()
    failed_calls: list[dict[str, Any]] = []

    monkeypatch.setattr(
        ledger,
        "claim_webhook_event",
        lambda db, **kw: ledger.ClaimResult(True, kw["event_id"]),
    )

    def _boom(*args: Any, **kwargs: Any) -> bool:
        raise RuntimeError("deadlock detected")

    monkeypatch.setattr(ledger, "apply_entitlement_if_newer", _boom)
    monkeypatch.setattr(
        ledger,
        "mark_webhook_event_failed",
        lambda db, **kw: failed_calls.append(kw) or True,
    )

    client = TestClient(_build_test_app(session))
    resp = client.post(
        "/webhooks/stripe",
        json=_sample_event("evt_err", created=2000),
        headers={"Stripe-Signature": "t=1,v1=valid"},
    )

    assert resp.status_code == 500
    assert resp.json()["detail"] == "webhook_processing_failed"
    assert session.rollbacks == 1
    assert session.commits == 1
    assert failed_calls == [
        {"event_id": "evt_err", "error_detail": "deadlock detected"}
    ]
