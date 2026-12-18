from __future__ import annotations

import os
from typing import Any
from unittest.mock import MagicMock, patch

os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test_db")

import pytest
import stripe
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.routers import stripe_billing
from app.routers.stripe_billing import get_db, router

app = FastAPI()
app.include_router(router)
client = TestClient(app)


class _FakeResult:
    def __init__(
        self,
        first_row: dict[str, Any] | None = None,
        scalar: Any = None,
        scalar_or_none: Any = None,
    ):
        self._first_row = first_row
        self._scalar = scalar
        self._scalar_or_none = scalar_or_none

    def mappings(self) -> "_FakeResult":
        return self

    def first(self) -> dict[str, Any] | None:
        return self._first_row

    def scalar_one(self) -> Any:
        return self._scalar

    def scalar_one_or_none(self) -> Any:
        return self._scalar_or_none


def _build_billing_client(execute_results: list[_FakeResult]) -> tuple[TestClient, MagicMock]:
    mock_db = MagicMock()
    mock_db.execute.side_effect = execute_results

    app = FastAPI()
    app.include_router(stripe_billing.router)
    app.dependency_overrides[stripe_billing.get_db] = lambda: mock_db
    return TestClient(app), mock_db


# ---------------------------------------------------------------------------
# 1. Checkout Session — Metadata, Customer Reuse & Error Codes
# ---------------------------------------------------------------------------
def test_checkout_session_reuses_customer_and_sets_metadata():
    client, _ = _build_billing_client([_FakeResult({"stripe_customer_id": "cus_existing_42"})])
    created_session = MagicMock()
    created_session.__getitem__.side_effect = lambda key: {
        "id": "cs_test_123",
        "url": "https://checkout.stripe.com/c/pay/cs_test_123",
    }[key]

    with (
        patch.object(stripe_billing, "STRIPE_SECRET_KEY", "sk_test_123"),
        patch.object(stripe_billing.stripe, "api_key", "sk_test_123"),
        patch.dict(os.environ, {"STRIPE_PRICE_GROWTH": "price_growth_monthly"}, clear=False),
        patch.object(
            stripe_billing.stripe.checkout.Session,
            "create",
            return_value=created_session,
        ) as mock_create,
    ):
        resp = client.post(
            "/api/v1/billing/checkout-session",
            headers={"X-Org-Id": "org_acme"},
            json={"plan_tier": "growth", "trial_period_days": 14},
        )

    assert resp.status_code == 200
    assert resp.json() == {
        "session_id": "cs_test_123",
        "url": "https://checkout.stripe.com/c/pay/cs_test_123",
        "org_id": "org_acme",
        "plan_tier": "growth",
    }

    kwargs = mock_create.call_args.kwargs
    assert kwargs["mode"] == "subscription"
    assert kwargs["customer"] == "cus_existing_42"
    assert kwargs["client_reference_id"] == "org_acme"
    assert kwargs["metadata"] == {"org_id": "org_acme", "plan_tier": "growth"}
    assert kwargs["subscription_data"] == {
        "metadata": {"org_id": "org_acme", "plan_tier": "growth"},
        "trial_period_days": 14,
    }
    assert kwargs["line_items"] == [{"price": "price_growth_monthly", "quantity": 1}]


def test_checkout_session_uses_customer_email_when_no_customer_id():
    # 1) org_entitlements lookup -> None
    # 2) organizations lookup -> None
    client, _ = _build_billing_client([_FakeResult(None), _FakeResult(None)])
    created_session = {"id": "cs_test_new", "url": "https://checkout.stripe.com/c/pay/cs_test_new"}

    with (
        patch.object(stripe_billing, "STRIPE_SECRET_KEY", "sk_test_123"),
        patch.object(stripe_billing.stripe, "api_key", "sk_test_123"),
        patch.dict(os.environ, {"STRIPE_PRICE_STARTER": "price_starter_monthly"}, clear=False),
        patch.object(
            stripe_billing.stripe.checkout.Session,
            "create",
            return_value=created_session,
        ) as mock_create,
    ):
        resp = client.post(
            "/api/v1/billing/checkout-session",
            headers={"X-Org-Id": "org_brand_new"},
            json={"plan_tier": "starter", "customer_email": "billing@acme.example"},
        )

    assert resp.status_code == 200
    kwargs = mock_create.call_args.kwargs
    assert "customer" not in kwargs
    assert kwargs["customer_email"] == "billing@acme.example"
    assert kwargs["metadata"] == {"org_id": "org_brand_new", "plan_tier": "starter"}




def test_checkout_session_missing_price_env_returns_500():
    client, _ = _build_billing_client([])
    env_without_agency = {k: v for k, v in os.environ.items() if k != "STRIPE_PRICE_AGENCY"}

    with (
        patch.object(stripe_billing, "STRIPE_SECRET_KEY", "sk_test_123"),
        patch.object(stripe_billing.stripe, "api_key", "sk_test_123"),
        patch.dict(os.environ, env_without_agency, clear=True),
    ):
        resp = client.post(
            "/api/v1/billing/checkout-session",
            headers={"X-Org-Id": "org_acme"},
            json={"plan_tier": "agency"},
        )

    assert resp.status_code == 500
    assert "STRIPE_PRICE_AGENCY" in resp.json()["detail"]


def test_checkout_session_stripe_error_returns_502():
    client, _ = _build_billing_client([_FakeResult(None), _FakeResult(None)])

    with (
        patch.object(stripe_billing, "STRIPE_SECRET_KEY", "sk_test_123"),
        patch.object(stripe_billing.stripe, "api_key", "sk_test_123"),
        patch.dict(os.environ, {"STRIPE_PRICE_GROWTH": "price_growth_monthly"}, clear=False),
        patch.object(
            stripe_billing.stripe.checkout.Session,
            "create",
            side_effect=stripe.error.APIError("Stripe unavailable"),
        ),
    ):
        resp = client.post(
            "/api/v1/billing/checkout-session",
            headers={"X-Org-Id": "org_acme"},
            json={"plan_tier": "growth"},
        )

    assert resp.status_code == 502
    assert "Stripe Checkout session creation failed" in resp.json()["detail"]


# ---------------------------------------------------------------------------
# 2. Billing Portal Session — Customer Lookup & Error Codes
# ---------------------------------------------------------------------------
def test_portal_session_falls_back_to_organizations_table_and_returns_url():
    # 1) org_entitlements lookup -> None
    # 2) organizations lookup -> cus_from_orgs
    client, _ = _build_billing_client([
        _FakeResult(None),
        _FakeResult({"stripe_customer_id": "cus_from_orgs"}),
    ])
    portal_resp = {"id": "bps_test_789", "url": "https://billing.stripe.com/p/session/bps_test_789"}

    with (
        patch.object(stripe_billing, "STRIPE_SECRET_KEY", "sk_test_123"),
        patch.object(stripe_billing.stripe, "api_key", "sk_test_123"),
        patch.object(
            stripe_billing.stripe.billing_portal.Session,
            "create",
            return_value=portal_resp,
        ) as mock_portal_create,
    ):
        resp = client.post(
            "/api/v1/billing/portal-session",
            headers={"X-Org-Id": "org_acme"},
            json={"return_url": "https://compliance.example.com/settings/billing"},
        )

    assert resp.status_code == 200
    assert resp.json() == {
        "session_id": "bps_test_789",
        "url": "https://billing.stripe.com/p/session/bps_test_789",
        "org_id": "org_acme",
    }
    mock_portal_create.assert_called_once_with(
        customer="cus_from_orgs",
        return_url="https://compliance.example.com/settings/billing",
    )


def test_portal_session_missing_customer_returns_404():
    client, _ = _build_billing_client([_FakeResult(None), _FakeResult(None)])

    with (
        patch.object(stripe_billing, "STRIPE_SECRET_KEY", "sk_test_123"),
        patch.object(stripe_billing.stripe, "api_key", "sk_test_123"),
    ):
        resp = client.post(
            "/api/v1/billing/portal-session",
            headers={"X-Org-Id": "org_no_customer"},
            json={},
        )

    assert resp.status_code == 404
    assert "No Stripe customer found" in resp.json()["detail"]




# ---------------------------------------------------------------------------
# 3. Entitlement Summary Tests
# ---------------------------------------------------------------------------
def test_get_billing_entitlement_no_row_returns_fallback_inactive():
    client, _ = _build_billing_client([_FakeResult(None)])

    resp = client.get(
        "/api/v1/billing/entitlement",
        headers={"X-Org-Id": "org_fallback"},
    )

    assert resp.status_code == 200
    data = resp.json()
    assert data["org_id"] == "org_fallback"
    assert data["has_entitlement"] is False
    assert data["plan_tier"] == "none"
    assert data["subscription_status"] == "inactive"
    assert data["stripe_customer_id"] is None
    assert data["monitored_jurisdictions"]["used"] == 0
    assert data["monitored_jurisdictions"]["limit"] == 5
    assert data["monitored_jurisdictions"]["remaining"] == 5
    assert data["monthly_rule_checks"]["used"] == 0
    assert data["monthly_rule_checks"]["limit"] == 1000
    assert data["monthly_rule_checks"]["remaining"] == 1000


def test_get_billing_entitlement_existing_active_returns_quotas_and_remaining():
    entitlement_row = {
        "org_id": "org_growth_corp",
        "plan_tier": "growth",
        "subscription_status": "active",
        "stripe_customer_id": "cus_growth_123",
        "current_period_end": None,
        "max_monitored_jurisdictions": 25,
        "monthly_rule_checks": 10000,
    }

    # 1) select org_entitlements
    # 2) count(*) entity_jurisdiction_monitors -> 8
    # 3) select used_count org_usage_counters -> 1250
    client, _ = _build_billing_client([
        _FakeResult(first_row=entitlement_row),
        _FakeResult(scalar=8),
        _FakeResult(scalar_or_none=1250),
    ])

    resp = client.get(
        "/api/v1/billing/entitlement",
        headers={"X-Org-Id": "org_growth_corp"},
    )

    assert resp.status_code == 200
    data = resp.json()
    assert data["org_id"] == "org_growth_corp"
    assert data["has_entitlement"] is True
    assert data["plan_tier"] == "growth"
    assert data["subscription_status"] == "active"
    assert data["stripe_customer_id"] == "cus_growth_123"

    assert data["monitored_jurisdictions"]["used"] == 8
    assert data["monitored_jurisdictions"]["limit"] == 25
    assert data["monitored_jurisdictions"]["remaining"] == 17

    assert data["monthly_rule_checks"]["used"] == 1250
    assert data["monthly_rule_checks"]["limit"] == 10000
    assert data["monthly_rule_checks"]["remaining"] == 8750


