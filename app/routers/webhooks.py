import os
import json
import logging
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Request, Header
import stripe
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

from app.metrics import WEBHOOK_INGEST_COUNTER

# Worker import
try:
    from worker import evaluate_tenant_customers
except ImportError:
    import sys
    sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
    from worker import evaluate_tenant_customers

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/webhooks", tags=["Webhooks"])

_TRUTHY_VALUES = {"1", "true", "yes", "on"}


def stripe_webhooks_paused() -> bool:
    return os.getenv("STRIPE_WEBHOOKS_PAUSED", "").strip().lower() in _TRUTHY_VALUES



STRIPE_WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET")
supabase: Client = create_client(
    os.getenv("SUPABASE_URL", "https://placeholder-project.supabase.co"),
    os.getenv("SUPABASE_SERVICE_ROLE_KEY", "placeholder-key")
)


@router.post("/stripe")
async def stripe_webhook(
    request: Request,
    stripe_signature: str | None = Header(None, alias="stripe-signature")
):
    """
    Handles Stripe Connect webhooks, verifies incoming signatures,
    resolves tenant from the connected account ID, records billing events,
    and enqueues customer churn risk evaluation.
    """
    if stripe_webhooks_paused():
        logger.warning("Stripe webhooks are paused via STRIPE_WEBHOOKS_PAUSED; responding with 503.")
        raise HTTPException(
            status_code=503,
            detail={
                "code": "webhooks_paused",
                "message": "Stripe webhook processing is temporarily paused.",
            },
            headers={"Retry-After": "60"},
        )


    payload = await request.body()

    # Verify signature if secret is configured
    if STRIPE_WEBHOOK_SECRET:
        if not stripe_signature:
            raise HTTPException(status_code=400, detail="Missing Stripe-Signature header")
        try:
            event = stripe.Webhook.construct_event(
                payload, stripe_signature, STRIPE_WEBHOOK_SECRET
            )
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid payload")
        except stripe.error.SignatureVerificationError:
            raise HTTPException(status_code=400, detail="Invalid signature")
    else:
        try:
            event = json.loads(payload.decode("utf-8"))
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid JSON payload")

    # Inside your FastAPI /api/v1/webhooks/stripe handler:
    connected_account_id = event.get("account")

    if connected_account_id:
        tenant_res = (
            supabase.table("tenants")
            .select("id")
            .eq("stripe_account_id", connected_account_id)
            .single()
            .execute()
        )
        if not tenant_res.data:
            return {"status": "ignored", "reason": "unrecognized_connected_account"}
        tenant_id = tenant_res.data["id"]
    else:
        return {"status": "ignored", "reason": "missing_connected_account"}

    event_type = event.get("type", "")
    event_data = event.get("data", {}).get("object", {})

    WEBHOOK_INGEST_COUNTER.labels(provider="stripe_connect", event_type=event_type or "unknown").inc()

    logger.info(
        f"Processing Stripe webhook event '{event_type}' for tenant {tenant_id} "
        f"(connected_account: {connected_account_id})"
    )

    # Process billing and subscription events
    if event_type.startswith("invoice."):
        ext_cus_id = event_data.get("customer")
        cus_res = (
            supabase.table("customers")
            .select("id")
            .eq("tenant_id", tenant_id)
            .eq("external_customer_id", ext_cus_id)
            .single()
            .execute()
        )
        if cus_res.data:
            internal_cus_id = cus_res.data["id"]
            supabase.table("billing_events").insert({
                "tenant_id": tenant_id,
                "customer_id": internal_cus_id,
                "event_type": event_type,
                "payload": {
                    "invoice_id": event_data.get("id"),
                    "amount_due": event_data.get("amount_due"),
                },
                "occurred_at": datetime.now(timezone.utc).isoformat(),
            }).execute()

            # Trigger dual-signal risk re-evaluation
            evaluate_tenant_customers.delay(tenant_id)

    elif event_type.startswith("customer.subscription."):
        # Trigger risk re-evaluation when subscription status changes
        evaluate_tenant_customers.delay(tenant_id)

    return {
        "status": "processed",
        "tenant_id": tenant_id,
        "event_type": event_type,
    }
