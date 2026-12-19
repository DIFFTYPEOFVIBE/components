from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any
from unittest.mock import MagicMock, patch

# Ensure module-level DATABASE_URL check passes during import
os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test_db")

import pytest
import stripe
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.routers import stripe_webhooks


class _FakeResult:
    def __init__(self, first_row: Any = ...):
        if first_row is ...:
            self._first_row = {"event_id": "evt_default", "org_id": "org_99", "last_event_created": 1765000000}
        else:
            self._first_row = first_row

    def mappings(self) -> "_FakeResult":
        return self

    def first(self) -> dict[str, Any] | None:
        return self._first_row


def _build_webhook_client(execute_results: list[_FakeResult]) -> tuple[TestClient, MagicMock]:
    mock_db = MagicMock()
    results_queue = list(execute_results)

    def _execute(stmt: Any, params: dict[str, Any] | None = None) -> _FakeResult:
        if results_queue:
            return results_queue.pop(0)
        return _FakeResult()

    mock_db.execute.side_effect = _execute

    app = FastAPI()
    app.include_router(stripe_webhooks.router)
    app.dependency_overrides[stripe_webhooks.get_db] = lambda: mock_db
    return TestClient(app), mock_db


def _subscription_event(
    *,
    event_type: str,
    created_ts: int,
    sub_id: str = "sub_123",
    customer_id: str = "cus_123",
    status: str = "active",
    plan_tier: str = "growth",
    org_id: str = "org_acme",
    period_end_ts: int = 1800000000,
) -> dict[str, Any]:
    return {
        "id": f"evt_{created_ts}",
        "object": "event",
        "created": created_ts,
        "type": event_type,
        "data": {
            "object": {
                "id": sub_id,
                "object": "subscription",
                "customer": customer_id,
                "status": status,
                "current_period_end": period_end_ts,
                "metadata": {
                    "org_id": org_id,
                    "plan_tier": plan_tier,
                },
                "items": {"data": []},
            }
        },
    }


# ---------------------------------------------------------------------------
# 1. Signature & Payload Validation Errors
# ---------------------------------------------------------------------------
def test_stripe_webhook_missing_signature_returns_400():
    client, _ = _build_webhook_client([])

    with patch.object(stripe_webhooks, "STRIPE_WEBHOOK_SECRET", "whsec_test_secret"):
        resp = client.post("/api/v1/webhooks/stripe", content=b"{}")

    assert resp.status_code == 400
    assert "Missing Stripe-Signature" in resp.json()["detail"]


def test_stripe_webhook_invalid_signature_returns_401():
    client, _ = _build_webhook_client([])

    with (
        patch.object(stripe_webhooks, "STRIPE_WEBHOOK_SECRET", "whsec_test_secret"),
        patch.object(
            stripe_webhooks.stripe.Webhook,
            "construct_event",
            side_effect=stripe.error.SignatureVerificationError("Bad sig", "t=1,v1=bad"),
        ),
    ):
        resp = client.post(
            "/api/v1/webhooks/stripe",
            content=b'{"id":"evt_1"}',
            headers={"Stripe-Signature": "t=1,v1=bad"},
        )

    assert resp.status_code == 401
    assert "Invalid Stripe webhook signature" in resp.json()["detail"]



# ---------------------------------------------------------------------------
# 2. Subscription Created, Updated & Deleted Syncing
# ---------------------------------------------------------------------------
@pytest.mark.parametrize(
    ("event_type", "sub_status", "plan_tier", "expected_status", "expected_max_states", "expected_checks"),
    [
        ("customer.subscription.created", "active", "starter", "active", 5, 1000),
        ("customer.subscription.updated", "past_due", "growth", "past_due", 25, 10000),
        ("customer.subscription.deleted", "active", "agency", "canceled", 50, 100000),
    ],
)
def test_stripe_webhook_syncs_subscription_lifecycle_events(
    event_type: str,
    sub_status: str,
    plan_tier: str,
    expected_status: str,
    expected_max_states: int,
    expected_checks: int,
):
    event = _subscription_event(
        event_type=event_type,
        created_ts=1765000000,
        status=sub_status,
        plan_tier=plan_tier,
        org_id="org_99",
    )
    # 1) UPSERT org_entitlements
    client, mock_db = _build_webhook_client([_FakeResult()])

    with (
        patch.object(stripe_webhooks, "STRIPE_WEBHOOK_SECRET", "whsec_test_secret"),
        patch.object(stripe_webhooks.stripe.Webhook, "construct_event", return_value=event),
    ):
        resp = client.post(
            "/api/v1/webhooks/stripe",
            content=b"raw-body",
            headers={"Stripe-Signature": "t=1765000000,v1=valid"},
        )

    assert resp.status_code == 200
    body = resp.json()
    assert body["received"] is True
    assert body["type"] == event_type
    assert body["sync"] == {
        "synced": True,
        "org_id": "org_99",
        "plan_tier": plan_tier,
        "subscription_status": expected_status,
    }

    sql_text = str(mock_db.execute.call_args.args[0])
    params = mock_db.execute.call_args.args[1]
    assert "INSERT INTO org_entitlements" in sql_text
    assert "ON CONFLICT (org_id)" in sql_text
    assert params["org_id"] == "org_99"
    assert params["plan_tier"] == plan_tier
    assert params["subscription_status"] == expected_status
    assert params["max_monitored_jurisdictions"] == expected_max_states
    assert params["monthly_rule_checks"] == expected_checks
    assert params["last_stripe_event_at"] == datetime.fromtimestamp(1765000000, tz=timezone.utc)
    mock_db.commit.assert_called_once()


# ---------------------------------------------------------------------------
# 3. Out-of-Order Event Guard
# ---------------------------------------------------------------------------
def test_stripe_webhook_enforces_event_timestamp_ordering_guard():
    older_ts = 1764000000
    event = _subscription_event(
        event_type="customer.subscription.updated",
        created_ts=older_ts,
        status="canceled",
        plan_tier="starter",
        org_id="org_out_of_order",
    )
    client, mock_db = _build_webhook_client([_FakeResult()])

    with (
        patch.object(stripe_webhooks, "STRIPE_WEBHOOK_SECRET", "whsec_test_secret"),
        patch.object(stripe_webhooks.stripe.Webhook, "construct_event", return_value=event),
    ):
        resp = client.post(
            "/api/v1/webhooks/stripe",
            content=b"raw-body",
            headers={"Stripe-Signature": "t=1764000000,v1=valid"},
        )

    assert resp.status_code == 200
    sql_text = str(mock_db.execute.call_args.args[0])
    params = mock_db.execute.call_args.args[1]

    # Postgres skips the DO UPDATE when last_stripe_event_at > EXCLUDED.last_stripe_event_at
    assert "org_entitlements.last_stripe_event_at IS NULL" in sql_text
    assert "org_entitlements.last_stripe_event_at <= EXCLUDED.last_stripe_event_at" in sql_text
    assert params["last_stripe_event_at"] == datetime.fromtimestamp(older_ts, tz=timezone.utc)
    mock_db.commit.assert_called_once()




# ---------------------------------------------------------------------------
# 4. Error Cases & Edge Conditions (Secret, Malformed, Unknown Event)
# ---------------------------------------------------------------------------
def test_stripe_webhook_missing_secret_returns_500():
    client, _ = _build_webhook_client([])
    with patch.object(stripe_webhooks, "STRIPE_WEBHOOK_SECRET", ""):
        resp = client.post("/api/v1/webhooks/stripe", headers={"Stripe-Signature": "sig"})
    assert resp.status_code == 500
    assert "STRIPE_WEBHOOK_SECRET is not configured" in resp.json()["detail"]


def test_stripe_webhook_invalid_payload_returns_400():
    client, _ = _build_webhook_client([])
    with (
        patch.object(stripe_webhooks, "STRIPE_WEBHOOK_SECRET", "whsec_test"),
        patch.object(stripe_webhooks.stripe.Webhook, "construct_event", side_effect=ValueError("bad json")),
    ):
        resp = client.post("/api/v1/webhooks/stripe", content=b"invalid", headers={"Stripe-Signature": "sig"})
    assert resp.status_code == 400
    assert "Invalid webhook payload" in resp.json()["detail"]


def test_stripe_webhook_unhandled_event_type_ignored():
    client, _ = _build_webhook_client([])
    event = {"id": "evt_charge_123", "type": "charge.succeeded", "created": 1700000000, "data": {"object": {}}}
    with (
        patch.object(stripe_webhooks, "STRIPE_WEBHOOK_SECRET", "whsec_test"),
        patch.object(stripe_webhooks.stripe.Webhook, "construct_event", return_value=event),
    ):
        resp = client.post("/api/v1/webhooks/stripe", content=b"body", headers={"Stripe-Signature": "sig"})
    assert resp.status_code == 200
    assert resp.json()["ignored"] is True


def test_stripe_webhook_malformed_object_returns_400():
    client, _ = _build_webhook_client([])
    event = {"id": "evt_sub", "type": "customer.subscription.created", "created": 1700000000, "data": {"object": "not-a-dict"}}
    with (
        patch.object(stripe_webhooks, "STRIPE_WEBHOOK_SECRET", "whsec_test"),
        patch.object(stripe_webhooks.stripe.Webhook, "construct_event", return_value=event),
    ):
        resp = client.post("/api/v1/webhooks/stripe", content=b"body", headers={"Stripe-Signature": "sig"})
    assert resp.status_code == 400
    assert "Malformed subscription object" in resp.json()["detail"]


# ---------------------------------------------------------------------------
# 5. Org Resolution Fallbacks & Price Mappings
# ---------------------------------------------------------------------------
def test_sync_subscription_resolves_org_by_entitlement_db():
    mock_db = MagicMock()
    mock_db.execute.side_effect = [
        _FakeResult({"org_id": "org_via_entitlement"}),
        _FakeResult(),
    ]
    sub_obj = {"id": "sub_1", "customer": "cus_1", "status": "active", "metadata": {}}
    res = stripe_webhooks.sync_subscription_event_to_entitlements(
        mock_db,
        event_type="customer.subscription.created",
        event_created_ts=1700000000,
        sub_obj=sub_obj,
    )
    assert res["synced"] is True
    assert res["org_id"] == "org_via_entitlement"


def test_sync_subscription_resolves_org_by_organizations_db():
    mock_db = MagicMock()
    mock_db.execute.side_effect = [
        _FakeResult(None),
        _FakeResult({"id": "org_via_organizations"}),
        _FakeResult(),
    ]
    sub_obj = {"id": "sub_2", "customer": {"id": "cus_2"}, "status": "active", "metadata": {}}
    res = stripe_webhooks.sync_subscription_event_to_entitlements(
        mock_db,
        event_type="customer.subscription.updated",
        event_created_ts=1700000000,
        sub_obj=sub_obj,
    )
    assert res["synced"] is True
    assert res["org_id"] == "org_via_organizations"


def test_sync_subscription_missing_org_returns_unsynced():
    mock_db = MagicMock()
    mock_db.execute.side_effect = [_FakeResult(None), _FakeResult(None)]
    sub_obj = {"id": "sub_3", "customer": "cus_unknown", "status": "active", "metadata": {}}
    res = stripe_webhooks.sync_subscription_event_to_entitlements(
        mock_db,
        event_type="customer.subscription.created",
        event_created_ts=1700000000,
        sub_obj=sub_obj,
    )
    assert res["synced"] is False
    assert res["reason"] == "org_not_found"


def test_resolve_plan_tier_price_id_and_lookup_keys():
    with patch.dict(os.environ, {"STRIPE_PRICE_GROWTH": "price_growth_test"}):
        tier = stripe_webhooks._resolve_plan_tier({
            "items": {"data": [{"price": {"id": "price_growth_test"}}]}
        })
        assert tier == "growth"

    tier = stripe_webhooks._resolve_plan_tier({
        "items": {"data": [{"price": {"lookup_key": "agency"}}]}
    })
    assert tier == "agency"

    tier = stripe_webhooks._resolve_plan_tier({
        "items": {"data": [{"price": {"nickname": "growth"}}]}
    })
    assert tier == "growth"

    tier = stripe_webhooks._resolve_plan_tier({"items": {"data": ["invalid"]}})
    assert tier == "starter"


def test_ts_to_utc_datetime_handles_none_and_invalid():
    assert stripe_webhooks._ts_to_utc_datetime(None) is None
    assert stripe_webhooks._ts_to_utc_datetime("not-a-timestamp") is None
    dt = stripe_webhooks._ts_to_utc_datetime(1700000000)
    assert dt == datetime(2023, 11, 14, 22, 13, 20, tzinfo=timezone.utc)

