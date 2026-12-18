import json
import pytest
from unittest.mock import MagicMock, patch
from fastapi.testclient import TestClient
from app.main import app
import app.routers.webhooks as webhooks_module
import stripe


@pytest.fixture
def client(app):
    return TestClient(app)


def test_webhook_missing_account(client):
    with patch.object(webhooks_module, "STRIPE_WEBHOOK_SECRET", None):
        response = client.post(
            "/api/v1/webhooks/stripe",
            json={"id": "evt_1", "type": "invoice.paid", "data": {}},
        )
        assert response.status_code == 200
        assert response.json() == {
            "status": "ignored",
            "reason": "missing_connected_account",
        }


def test_webhook_unrecognized_account(client):
    mock_supabase = MagicMock()
    mock_supabase.table().select().eq().single().execute.return_value = MagicMock(data=None)

    with patch.object(webhooks_module, "STRIPE_WEBHOOK_SECRET", None), \
         patch.object(webhooks_module, "supabase", mock_supabase):

        response = client.post(
            "/api/v1/webhooks/stripe",
            json={
                "id": "evt_2",
                "account": "acct_unknown_999",
                "type": "invoice.paid",
                "data": {},
            },
        )
        assert response.status_code == 200
        assert response.json() == {
            "status": "ignored",
            "reason": "unrecognized_connected_account",
        }


def test_webhook_invoice_payment_failed(client):
    mock_supabase = MagicMock()
    mock_eval = MagicMock()

    # Mock tenant lookup
    tenant_query = MagicMock()
    tenant_query.single().execute.return_value = MagicMock(data={"id": "tenant-uuid-1"})

    # Mock customer lookup
    customer_query = MagicMock()
    customer_query.single().execute.return_value = MagicMock(data={"id": "cust-uuid-internal"})

    def mock_table(name):
        t = MagicMock()
        if name == "tenants":
            t.select().eq.return_value = tenant_query
        elif name == "customers":
            t.select().eq().eq.return_value = customer_query
        elif name == "billing_events":
            t.insert().execute.return_value = MagicMock()
        return t

    mock_supabase.table.side_effect = mock_table

    with patch.object(webhooks_module, "STRIPE_WEBHOOK_SECRET", None), \
         patch.object(webhooks_module, "supabase", mock_supabase), \
         patch.object(webhooks_module.evaluate_tenant_customers, "delay", mock_eval):

        payload = {
            "id": "evt_3",
            "account": "acct_connected_1",
            "type": "invoice.payment_failed",
            "data": {
                "object": {
                    "id": "in_12345",
                    "customer": "cus_stripe_1",
                    "amount_due": 4900,
                }
            },
        }

        response = client.post("/api/v1/webhooks/stripe", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "processed"
        assert data["tenant_id"] == "tenant-uuid-1"
        assert data["event_type"] == "invoice.payment_failed"

        # Verify evaluation was queued
        mock_eval.assert_called_once_with("tenant-uuid-1")


def test_webhook_subscription_updated(client):
    mock_supabase = MagicMock()
    mock_eval = MagicMock()

    tenant_query = MagicMock()
    tenant_query.single().execute.return_value = MagicMock(data={"id": "tenant-uuid-2"})
    mock_supabase.table().select().eq.return_value = tenant_query

    with patch.object(webhooks_module, "STRIPE_WEBHOOK_SECRET", None), \
         patch.object(webhooks_module, "supabase", mock_supabase), \
         patch.object(webhooks_module.evaluate_tenant_customers, "delay", mock_eval):

        payload = {
            "id": "evt_4",
            "account": "acct_connected_2",
            "type": "customer.subscription.updated",
            "data": {"object": {"id": "sub_123"}},
        }

        response = client.post("/api/v1/webhooks/stripe", json=payload)
        assert response.status_code == 200
        assert response.json()["status"] == "processed"
        mock_eval.assert_called_once_with("tenant-uuid-2")


def test_webhook_signature_verification_failure(client):
    with patch.object(webhooks_module, "STRIPE_WEBHOOK_SECRET", "whsec_test_secret"):
        response = client.post(
            "/api/v1/webhooks/stripe",
            content=b'{"id": "evt_bad"}',
            headers={"stripe-signature": "bad_sig"},
        )
        assert response.status_code == 400
        assert response.json()["detail"] == "Invalid signature"


@pytest.fixture
def app():
    from app.main import app as fastapi_app

    return fastapi_app


def test_stripe_webhook_returns_503_when_paused(monkeypatch, app):
    monkeypatch.setenv("STRIPE_WEBHOOKS_PAUSED", "true")
    client = TestClient(app)

    response = client.post(
        "/api/webhooks/stripe",
        content=b'{"id":"evt_test","type":"checkout.session.completed"}',
        headers={"Stripe-Signature": "t=1,v1=dummy"},
    )

    assert response.status_code == 503
    assert response.headers.get("retry-after") == "60"
    assert response.json()["detail"]["code"] == "webhooks_paused"

