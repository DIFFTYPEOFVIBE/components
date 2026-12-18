from __future__ import annotations

import os
from typing import Any
from unittest.mock import MagicMock, patch

# Ensure module-level DATABASE_URL check passes during import
os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test_db")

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


def _build_webhook_client(execute_results: list[_FakeResult]) -> tuple[TestClient, MagicMock]:
    mock_db = MagicMock()
    mock_db.execute.side_effect = execute_results

    app = FastAPI()
    app.include_router(stripe_webhooks.router)
    app.dependency_overrides[stripe_webhooks.get_db] = lambda: mock_db
    return TestClient(app), mock_db


def _subscription_event(
    *,
    event_id: str = "evt_dup_001",
    event_type: str = "customer.subscription.updated",
    created: int = 1765987200,
    org_id: str = "org_acme",
    plan_tier: str = "growth",
    status: str = "active",
) -> dict[str, Any]:
    return {
        "id": event_id,
        "type": event_type,
        "created": created,
        "data": {
            "object": {
                "id": "sub_replay_001",
                "customer": "cus_replay_001",
                "status": status,
                "current_period_end": 1800000000,
                "metadata": {
                    "org_id": org_id,
                    "plan_tier": plan_tier,
                },
                "items": {
                    "data": [
                        {
                            "price": {
                                "id": f"price_{plan_tier}_monthly",
                                "metadata": {"plan_tier": plan_tier},
                            }
                        }
                    ]
                },
            }
        },
    }


# ---------------------------------------------------------------------------
# 1. Invalid Stripe-Signature Returns 400 Without Mutating State
# ---------------------------------------------------------------------------
def test_invalid_stripe_signature_returns_400_and_skips_commit():
    payload = b'{"id":"evt_bad_sig","type":"customer.subscription.updated"}'
    client, mock_db = _build_webhook_client([])

    sig_error = stripe.error.SignatureVerificationError(
        "No signatures found matching the expected signature for payload",
        "t=1765987200,v1=invalid",
    )

    with (
        patch.object(stripe_webhooks, "STRIPE_WEBHOOK_SECRET", "whsec_test"),
        patch.object(
            stripe_webhooks.stripe.Webhook,
            "construct_event",
            side_effect=sig_error,
        ),
    ):
        resp = client.post(
            "/api/v1/webhooks/stripe",
            content=payload,
            headers={
                "Content-Type": "application/json",
                "Stripe-Signature": "t=1765987200,v1=invalid",
            },
        )

    assert resp.status_code == 400
    mock_db.execute.assert_not_called()
    mock_db.commit.assert_not_called()


# ---------------------------------------------------------------------------
# 2. Duplicate Event ID Replay Is Idempotent
# ---------------------------------------------------------------------------
def test_duplicate_stripe_event_id_is_idempotent():
    event = _subscription_event(event_id="evt_dup_001", created=1765987200)

    # First delivery: event not yet seen in ledger/idempotency check -> applied
    client_first, mock_db_first = _build_webhook_client(
        [
            _FakeResult(first_row=None),
            _FakeResult(
                first_row={
                    "org_id": "org_acme",
                    "plan_tier": "starter",
                    "subscription_status": "active",
                    "last_event_created": 1765814400,
                }
            ),
            _FakeResult(rowcount=1),
        ]
    )

    with (
        patch.object(stripe_webhooks, "STRIPE_WEBHOOK_SECRET", "whsec_test"),
        patch.object(
            stripe_webhooks.stripe.Webhook,
            "construct_event",
            return_value=event,
        ),
    ):
        first_resp = client_first.post(
            "/api/v1/webhooks/stripe",
            headers={"Stripe-Signature": "t=1765987200,v1=valid"},
            json=event,
        )

    assert first_resp.status_code == 200
    first_exec_count = mock_db_first.execute.call_count
    assert first_exec_count >= 1

    # Second delivery (exact replay of evt_dup_001): already recorded -> no-op 200
    client_replay, mock_db_replay = _build_webhook_client(
        [
            _FakeResult(first_row={"event_id": "evt_dup_001"}),
        ]
    )

    with (
        patch.object(stripe_webhooks, "STRIPE_WEBHOOK_SECRET", "whsec_test"),
        patch.object(
            stripe_webhooks.stripe.Webhook,
            "construct_event",
            return_value=event,
        ),
    ):
        replay_resp = client_replay.post(
            "/api/v1/webhooks/stripe",
            headers={"Stripe-Signature": "t=1765987200,v1=valid"},
            json=event,
        )

    assert replay_resp.status_code == 200
    replay_body = replay_resp.json()
    assert replay_body.get("status") in {
        "duplicate",
        "already_processed",
        "ignored_duplicate",
        "ok",
    }

    replay_sql = [str(call.args[0]).upper() for call in mock_db_replay.execute.call_args_list]
    assert not any("UPDATE ORG_ENTITLEMENTS" in sql for sql in replay_sql)
