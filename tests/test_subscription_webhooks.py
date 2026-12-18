from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any
from unittest.mock import MagicMock, patch

os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test_db")

import pytest
import stripe
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.routers import subscription_webhooks
from app.routers.subscription_webhooks import (
    get_db,
    router,
    sync_subscription_event_to_entitlements,
)

app = FastAPI()
app.include_router(router)
client = TestClient(app)


class _FakeMappingResult:
    def __init__(self, row: dict[str, Any] | None):
        self._row = row

    def mappings(self):
        return self

    def first(self):
        return self._row


def test_webhook_missing_secret_returns_500():
    with patch.object(subscription_webhooks, "STRIPE_WEBHOOK_SECRET", ""):
        resp = client.post(
            "/api/v1/webhooks/stripe",
            content=b"{}",
            headers={"Stripe-Signature": "sig_123"},
        )
        assert resp.status_code == 500
        assert "STRIPE_WEBHOOK_SECRET is not configured" in resp.json()["detail"]


def test_webhook_missing_signature_returns_400():
    with patch.object(subscription_webhooks, "STRIPE_WEBHOOK_SECRET", "whsec_test"):
        resp = client.post(
            "/api/v1/webhooks/stripe",
            content=b"{}",
        )
        assert resp.status_code == 400
        assert "Missing Stripe-Signature" in resp.json()["detail"]


def test_webhook_invalid_signature_returns_401():
    with patch.object(subscription_webhooks, "STRIPE_WEBHOOK_SECRET", "whsec_test"), \
         patch.object(stripe.Webhook, "construct_event", side_effect=stripe.error.SignatureVerificationError("bad sig", "sig")):
        resp = client.post(
            "/api/v1/webhooks/stripe",
            content=b"{}",
            headers={"Stripe-Signature": "invalid_sig"},
        )
        assert resp.status_code == 401
        assert "Invalid Stripe webhook signature" in resp.json()["detail"]


def test_webhook_unhandled_event_type_ignored():
    fake_event = {
        "id": "evt_charge_123",
        "type": "charge.succeeded",
        "created": 1700000000,
        "data": {"object": {}},
    }
    with patch.object(subscription_webhooks, "STRIPE_WEBHOOK_SECRET", "whsec_test"), \
         patch.object(stripe.Webhook, "construct_event", return_value=fake_event):
        resp = client.post(
            "/api/v1/webhooks/stripe",
            content=b"{}",
            headers={"Stripe-Signature": "valid_sig"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["ignored"] is True
        assert data["type"] == "charge.succeeded"


def test_sync_subscription_created_with_metadata_org():
    mock_db = MagicMock()
    sub_obj = {
        "id": "sub_12345",
        "customer": "cus_999",
        "status": "active",
        "current_period_end": 1750000000,
        "metadata": {
            "org_id": "org_growth_acme",
            "plan_tier": "growth",
        },
    }

    res = sync_subscription_event_to_entitlements(
        mock_db,
        event_type="customer.subscription.created",
        event_created_ts=1700000000,
        sub_obj=sub_obj,
    )

    assert res["synced"] is True
    assert res["org_id"] == "org_growth_acme"
    assert res["plan_tier"] == "growth"
    assert res["subscription_status"] == "active"

    mock_db.execute.assert_called_once()
    mock_db.commit.assert_called_once()
    sql_params = mock_db.execute.call_args[0][1]
    assert sql_params["org_id"] == "org_growth_acme"
    assert sql_params["plan_tier"] == "growth"
    assert sql_params["subscription_status"] == "active"
    assert sql_params["max_monitored_jurisdictions"] == 25
    assert sql_params["monthly_rule_checks"] == 10000


def test_sync_subscription_deleted_marks_canceled():
    mock_db = MagicMock()
    sub_obj = {
        "id": "sub_12345",
        "customer": "cus_999",
        "status": "active",
        "metadata": {
            "org_id": "org_agency_inc",
            "plan_tier": "agency",
        },
    }

    res = sync_subscription_event_to_entitlements(
        mock_db,
        event_type="customer.subscription.deleted",
        event_created_ts=1700001000,
        sub_obj=sub_obj,
    )

    assert res["synced"] is True
    assert res["subscription_status"] == "canceled"
    sql_params = mock_db.execute.call_args[0][1]
    assert sql_params["subscription_status"] == "canceled"
    assert sql_params["max_monitored_jurisdictions"] == 50
    assert sql_params["monthly_rule_checks"] == 100000


def test_sync_subscription_resolves_org_by_customer_id():
    mock_db = MagicMock()
    mock_db.execute.return_value = _FakeMappingResult({"org_id": "org_resolved_from_db"})

    sub_obj = {
        "id": "sub_999",
        "customer": "cus_existing",
        "status": "active",
        "metadata": {},
        "items": {
            "data": [
                {"price": {"lookup_key": "growth"}}
            ]
        },
    }

    res = sync_subscription_event_to_entitlements(
        mock_db,
        event_type="customer.subscription.updated",
        event_created_ts=1700002000,
        sub_obj=sub_obj,
    )

    assert res["synced"] is True
    assert res["org_id"] == "org_resolved_from_db"
    assert res["plan_tier"] == "growth"
