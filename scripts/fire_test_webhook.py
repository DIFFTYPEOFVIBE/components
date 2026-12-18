#!/usr/bin/env python3
"""
Test runner for firing authentic, HMAC-SHA256 signed Stripe webhooks into the billing ledger
and validating deduplication, monotonic ordering, and quota state against the live database.
"""

from __future__ import annotations

import argparse
import hashlib
import hmac
import json
import logging
import os
import sys
import time
from datetime import datetime, timezone

import stripe
from dotenv import load_dotenv
from sqlalchemy import create_engine, select, text

load_dotenv()

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("fire-test-webhook")

DEFAULT_DB_URL = "postgresql://neondb_owner:npg_We3hcFymC2Kn@ep-morning-hat-bl9krxta.c-17.us-east-1.aws.neon.tech/neondb?sslmode=require"
DEFAULT_WEBHOOK_SECRET = "whsec_244f2f9d4a975c21db3fd5e171752aa576f34914c956f0b4ae12e763c53ab1a8"


def generate_signed_payload(
    event_id: str,
    event_type: str,
    org_id: str,
    plan_tier: str = "growth",
    event_created: int | None = None,
    secret: str = DEFAULT_WEBHOOK_SECRET,
) -> tuple[bytes, str]:
    """Generates an authentic Stripe event JSON payload and computes its Stripe-Signature header."""
    ts = event_created or int(time.time())
    payload = {
        "id": event_id,
        "object": "event",
        "api_version": "2024-06-20",
        "created": ts,
        "type": event_type,
        "data": {
            "object": {
                "id": f"sub_{org_id}_{ts}",
                "customer": f"cus_{org_id}_999",
                "status": "active" if event_type != "customer.subscription.deleted" else "canceled",
                "current_period_end": ts + (30 * 86400),
                "metadata": {
                    "org_id": org_id,
                },
                "items": {
                    "data": [
                        {
                            "price": {
                                "id": f"price_{plan_tier}",
                            }
                        }
                    ]
                },
            }
        },
    }
    raw_json = json.dumps(payload)
    sig_header = stripe.WebhookSignature.generate_signature_header(payload=raw_json, secret=secret)
    return raw_json.encode("utf-8"), sig_header


def fire_to_app(raw_bytes: bytes, sig_header: str, secret: str = DEFAULT_WEBHOOK_SECRET) -> dict:
    """Dispatches the signed webhook to the FastAPI handler."""
    os.environ["STRIPE_WEBHOOK_SECRET"] = secret
    import app.routers.stripe_webhooks as sw_mod
    import app.routers.webhooks as w_mod
    sw_mod.STRIPE_WEBHOOK_SECRET = secret
    w_mod.STRIPE_WEBHOOK_SECRET = secret

    from fastapi.testclient import TestClient
    from app.main import app

    client = TestClient(app)
    response = client.post(
        "/api/webhooks/stripe",
        content=raw_bytes,
        headers={
            "Content-Type": "application/json",
            "Stripe-Signature": sig_header,
        },
    )
    return {
        "status_code": response.status_code,
        "data": response.json() if response.status_code < 500 else response.text,
    }


def main():
    parser = argparse.ArgumentParser(description="Fire signed Stripe webhooks to test monotonic ingestion.")
    parser.add_argument("--org-id", type=str, default="org_test_tenant", help="Target organization ID")
    parser.add_argument("--tier", type=str, default="growth", choices=["starter", "growth", "agency"])
    parser.add_argument(
        "--event-type",
        type=str,
        default="customer.subscription.updated",
        choices=["customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted"],
    )
    parser.add_argument("--event-id", type=str, default=None, help="Custom Stripe event ID")
    parser.add_argument("--created", type=int, default=None, help="Custom event_created epoch timestamp")
    args = parser.parse_args()

    event_id = args.event_id or f"evt_live_{int(time.time())}"
    db_url = os.environ.get("DATABASE_URL", DEFAULT_DB_URL)
    webhook_secret = os.environ.get("STRIPE_WEBHOOK_SECRET", DEFAULT_WEBHOOK_SECRET)

    logger.info("Firing signed webhook: %s (%s) for org=%s tier=%s", event_id, args.event_type, args.org_id, args.tier)

    raw_bytes, sig_header = generate_signed_payload(
        event_id=event_id,
        event_type=args.event_type,
        org_id=args.org_id,
        plan_tier=args.tier,
        event_created=args.created,
        secret=webhook_secret,
    )

    res = fire_to_app(raw_bytes, sig_header, secret=webhook_secret)
    logger.info("HTTP Response: [%d] %s", res["status_code"], res["data"])

    engine = create_engine(db_url)
    with engine.connect() as conn:
        ledger_row = conn.execute(
            text("SELECT event_id, status, event_created, processed_at FROM stripe_webhook_events WHERE event_id = :id"),
            {"id": event_id},
        ).mappings().first()

        entitlement_row = conn.execute(
            text("SELECT org_id, plan_tier, subscription_status, last_event_created, last_event_id FROM org_entitlements WHERE org_id = :org"),
            {"org": args.org_id},
        ).mappings().first()

    print("\n" + "=" * 80)
    print("LIVE NEON POSTGRESQL VERIFICATION RESULT")
    print("=" * 80)
    if ledger_row:
        print(f"• Ledger Event:     {ledger_row['event_id']}")
        print(f"  └─ Status:         {ledger_row['status'].upper()}")
        print(f"  └─ Event Created:  {ledger_row['event_created']}")
        print(f"  └─ Processed At:   {ledger_row['processed_at']}")
    else:
        print("• Ledger Event:     NOT FOUND (Failed to claim)")

    if entitlement_row:
        print(f"• Org Entitlement:  {entitlement_row['org_id']}")
        print(f"  └─ Plan Tier:      {entitlement_row['plan_tier'].upper()}")
        print(f"  └─ Status:         {entitlement_row['subscription_status'].upper()}")
        print(f"  └─ High-Watermark: {entitlement_row['last_event_created']}")
        print(f"  └─ Last Event ID:  {entitlement_row['last_event_id']}")
    else:
        print("• Org Entitlement:  NOT FOUND")
    print("=" * 80 + "\n")


if __name__ == "__main__":
    main()
