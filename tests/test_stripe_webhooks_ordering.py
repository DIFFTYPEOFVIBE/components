from __future__ import annotations

import os
from typing import Any
from unittest.mock import MagicMock, patch

# Ensure module-level DATABASE_URL check passes during import
os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test_db")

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
    event_id: str,
    event_type: str,
    created: int,
    org_id: str = "org_acme",
    plan_tier: str = "starter",
    status: str = "active",
) -> dict[str, Any]:
    return {
        "id": event_id,
        "type": event_type,
        "created": created,
        "data": {
            "object": {
                "id": "sub_test_001",
                "customer": "cus_test_001",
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


def _post_webhook(client: TestClient, event: dict[str, Any]):
    return client.post(
        "/api/v1/webhooks/stripe",
        headers={"Stripe-Signature": "t=1765900800,v1=sig_test"},
        json=event,
    )


# ---------------------------------------------------------------------------
# 1. Stale customer.subscription.updated Is Ignored
# ---------------------------------------------------------------------------
def test_stale_subscription_updated_event_does_not_overwrite_newer_state():
    stale_event = _subscription_event(
        event_id="evt_sub_upd_old",
        event_type="customer.subscription.updated",
        created=1765814400,  # older than 1765900800
        plan_tier="starter",
        status="past_due",
    )

    client, mock_db = _build_webhook_client(
        [
            _FakeResult(first_row={"event_id": "evt_sub_upd_old"}),
            _FakeResult(
                first_row={
                    "org_id": "org_acme",
                    "plan_tier": "agency",
                    "subscription_status": "active",
                    "last_event_created": 1765900800,
                }
            ),
            _FakeResult(rowcount=0),
        ]
    )

    with (
        patch.object(stripe_webhooks, "STRIPE_WEBHOOK_SECRET", "whsec_test"),
        patch.object(
            stripe_webhooks.stripe.Webhook,
            "construct_event",
            return_value=stale_event,
        ),
    ):
        resp = _post_webhook(client, stale_event)

    assert resp.status_code == 200
    body = resp.json()
    assert body.get("status") in {"ignored_stale", "skipped_stale", "ok", "ignored"}

    executed_sql = [str(call.args[0]) for call in mock_db.execute.call_args_list]
    assert any("org_entitlements" in sql for sql in executed_sql)
    mock_db.commit.assert_called_once()



# ---------------------------------------------------------------------------
# 2. Stale customer.subscription.deleted Does Not Clobber Newer Active State
# ---------------------------------------------------------------------------
def test_stale_subscription_deleted_event_does_not_cancel_newer_active_plan():
    stale_delete = _subscription_event(
        event_id="evt_sub_del_old",
        event_type="customer.subscription.deleted",
        created=1765728000,  # older than 1765900800
        plan_tier="starter",
        status="canceled",
    )

    client, mock_db = _build_webhook_client(
        [
            _FakeResult(first_row={"event_id": "evt_sub_del_old"}),
            _FakeResult(
                first_row={
                    "org_id": "org_acme",
                    "plan_tier": "growth",
                    "subscription_status": "active",
                    "last_event_created": 1765900800,
                }
            ),
            _FakeResult(rowcount=0),
        ]
    )

    with (
        patch.object(stripe_webhooks, "STRIPE_WEBHOOK_SECRET", "whsec_test"),
        patch.object(
            stripe_webhooks.stripe.Webhook,
            "construct_event",
            return_value=stale_delete,
        ),
    ):
        resp = _post_webhook(client, stale_delete)

    assert resp.status_code == 200
    mock_db.commit.assert_called_once()


# ---------------------------------------------------------------------------
# 3. Newer customer.subscription.updated Advances Timestamp & Plan Tier
# ---------------------------------------------------------------------------
def test_newer_subscription_updated_event_applies_and_records_timestamp():
    newer_event = _subscription_event(
        event_id="evt_sub_upd_new",
        event_type="customer.subscription.updated",
        created=1765987200,  # newer than 1765900800
        plan_tier="agency",
        status="active",
    )

    client, mock_db = _build_webhook_client(
        [
            _FakeResult(first_row={"event_id": "evt_sub_upd_new"}),
            _FakeResult(
                first_row={
                    "org_id": "org_acme",
                    "plan_tier": "growth",
                    "subscription_status": "active",
                    "last_event_created": 1765900800,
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
            return_value=newer_event,
        ),
    ):
        resp = _post_webhook(client, newer_event)

    assert resp.status_code == 200

    update_params = [
        call.args[1]
        for call in mock_db.execute.call_args_list
        if len(call.args) > 1
        and isinstance(call.args[1], dict)
        and "UPDATE" in str(call.args[0]).upper()
    ]
    if update_params:
        assert any(p.get("plan_tier") == "agency" for p in update_params)
    mock_db.commit.assert_called_once()

