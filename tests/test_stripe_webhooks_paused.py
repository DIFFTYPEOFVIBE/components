from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.main import app as main_app
from app.routers.stripe_webhooks import stripe_webhooks_paused


@pytest.fixture
def app():
    return main_app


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
    assert response.json()["detail"]["message"] == "Stripe webhook processing is temporarily paused."


def test_stripe_webhook_v1_returns_503_when_paused(monkeypatch, app):
    monkeypatch.setenv("STRIPE_WEBHOOKS_PAUSED", "1")
    client = TestClient(app)

    response = client.post(
        "/api/v1/webhooks/stripe",
        content=b'{"id":"evt_test","type":"customer.subscription.updated"}',
        headers={"Stripe-Signature": "t=1,v1=dummy"},
    )

    assert response.status_code == 503
    assert response.headers.get("retry-after") == "60"
    assert response.json()["detail"]["code"] == "webhooks_paused"


@pytest.mark.parametrize("val", ["1", "true", "TRUE", "yes", "YES", "on", "On"])
def test_stripe_webhooks_paused_truthy(monkeypatch, val: str):
    monkeypatch.setenv("STRIPE_WEBHOOKS_PAUSED", val)
    assert stripe_webhooks_paused() is True


@pytest.mark.parametrize("val", ["0", "false", "no", "off", "", "random"])
def test_stripe_webhooks_paused_falsy(monkeypatch, val: str):
    monkeypatch.setenv("STRIPE_WEBHOOKS_PAUSED", val)
    assert stripe_webhooks_paused() is False


def test_stripe_webhooks_paused_unset(monkeypatch):
    monkeypatch.delenv("STRIPE_WEBHOOKS_PAUSED", raising=False)
    assert stripe_webhooks_paused() is False
