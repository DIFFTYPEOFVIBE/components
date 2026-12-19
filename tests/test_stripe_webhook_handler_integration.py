from __future__ import annotations

import json
import os
import time
from typing import Any
from unittest.mock import MagicMock, patch

os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test_db")
os.environ.setdefault("STRIPE_WEBHOOK_SECRET", "whsec_test_secret_12345")

import pytest
import stripe
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.routers import stripe_webhooks


class _FakeResult:
    def __init__(self, first_row: dict[str, Any] | None = None, rowcount: int = 0):
        self._first_row = first_row
        self.rowcount = rowcount

    def mappings(self) -> "_FakeResult":
        return self

    def first(self) -> dict[str, Any] | None:
        return self._first_row


@pytest.fixture
def mock_db():
    db = MagicMock()
    return db


@pytest.fixture
def test_client(mock_db: MagicMock):
    app = FastAPI()
    app.include_router(stripe_webhooks.router)
    app.dependency_overrides[stripe_webhooks.get_db] = lambda: mock_db
    return TestClient(app)


def _generate_stripe_event(
    event_id: str = "evt_integ_001",
    event_type: str = "customer.subscription.updated",
    created: int | None = None,
    org_id: str = "org_acme",
    plan_tier: str = "growth",
    status: str = "active",
) -> dict[str, Any]:
    return {
        "id": event_id,
        "object": "event",
        "type": event_type,
        "created": created or int(time.time()),
        "livemode": False,
        "data": {
            "object": {
                "id": "sub_test_123",
                "customer": "cus_test_123",
                "status": status,
                "current_period_end": 1800000000,
                "metadata": {"org_id": org_id, "plan_tier": plan_tier},
            }
        },
    }


def test_webhook_handler_missing_signature(test_client: TestClient):
    resp = test_client.post("/api/v1/webhooks/stripe", json={"some": "payload"})
    assert resp.status_code == 400
    assert "Missing Stripe-Signature header" in resp.json()["detail"]


def test_webhook_handler_invalid_signature(test_client: TestClient):
    with patch("stripe.Webhook.construct_event", side_effect=stripe.error.SignatureVerificationError("Invalid sig", "sig")):
        resp = test_client.post(
            "/api/v1/webhooks/stripe",
            json={"some": "payload"},
            headers={"Stripe-Signature": "t=1,v1=invalid"},
        )
        assert resp.status_code == 401
        assert "Invalid Stripe webhook signature" in resp.json()["detail"]


def test_webhook_handler_unhandled_event(test_client: TestClient):
    unhandled_event = {
        "id": "evt_unhandled_001",
        "type": "charge.succeeded",
        "created": 1734567890,
        "data": {"object": {"id": "ch_123"}},
    }
    with patch("stripe.Webhook.construct_event", return_value=unhandled_event):
        resp = test_client.post(
            "/api/v1/webhooks/stripe",
            json=unhandled_event,
            headers={"Stripe-Signature": "t=1,v1=valid"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "ok"
        assert data["ignored"] is True
        assert data["type"] == "charge.succeeded"


def test_webhook_handler_duplicate_event_interception(test_client: TestClient, mock_db: MagicMock):
    event = _generate_stripe_event(event_id="evt_duplicate_999")
    # Atomic ledger returns None when ON CONFLICT DO NOTHING triggers (duplicate)
    mock_db.execute.return_value = _FakeResult(first_row=None)

    with patch("stripe.Webhook.construct_event", return_value=event):
        resp = test_client.post(
            "/api/v1/webhooks/stripe",
            json=event,
            headers={"Stripe-Signature": "t=1,v1=valid"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "already_processed"
        assert data["duplicate"] is True
        assert data["event_id"] == "evt_duplicate_999"


def test_webhook_handler_subscription_sync_success(test_client: TestClient, mock_db: MagicMock):
    event = _generate_stripe_event(
        event_id="evt_success_101",
        event_type="customer.subscription.updated",
        created=2000,
        org_id="org_acme",
        plan_tier="growth",
    )

    # 1. Atomic ledger insert -> returns event_id (new event)
    # 2. Entitlement upsert returning -> returns org_id, last_event_created
    mock_db.execute.side_effect = [
        _FakeResult(first_row={"event_id": "evt_success_101"}),
        _FakeResult(first_row={"org_id": "org_acme", "last_event_created": 2000}),
    ]

    with patch("stripe.Webhook.construct_event", return_value=event):
        resp = test_client.post(
            "/api/v1/webhooks/stripe",
            json=event,
            headers={"Stripe-Signature": "t=1,v1=valid"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "ok"
        assert data["received"] is True
        assert data["event_id"] == "evt_success_101"
        assert data["sync"]["synced"] is True
        assert data["sync"]["plan_tier"] == "growth"


def test_webhook_handler_paused_kill_switch(test_client: TestClient):
    with patch.dict(os.environ, {"STRIPE_WEBHOOKS_PAUSED": "true"}):
        resp = test_client.post(
            "/api/v1/webhooks/stripe",
            json={"dummy": "payload"},
            headers={"Stripe-Signature": "t=1,v1=valid"},
        )
        assert resp.status_code == 503
        assert resp.headers.get("retry-after") == "60"
        detail = resp.json()["detail"]
        assert detail["code"] == "webhooks_paused"
        assert "temporarily paused" in detail["message"]
