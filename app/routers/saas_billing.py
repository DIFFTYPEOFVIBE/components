import os
import json
from typing import Optional
from fastapi import APIRouter, HTTPException, Request, Header
from pydantic import BaseModel, Field
import stripe
from supabase import create_client, Client
from app.metrics import WEBHOOK_INGEST_COUNTER

from dotenv import load_dotenv

load_dotenv()

router = APIRouter(prefix="/api/v1/saas/billing", tags=["SaaS Billing"])

STRIPE_SECRET_KEY = os.getenv("STRIPE_SECRET_KEY")
APP_BASE_URL = os.getenv("APP_BASE_URL", "http://localhost:3000")

stripe.api_key = STRIPE_SECRET_KEY
supabase: Client = create_client(
    os.getenv("SUPABASE_URL", "https://placeholder-project.supabase.co"),
    os.getenv("SUPABASE_SERVICE_ROLE_KEY", "placeholder-key"),
)

# Map internal tiers to Stripe Price IDs (configurable via environment variables)
STRIPE_PRICE_MAP = {
    "starter": os.getenv("STRIPE_PRICE_STARTER", "price_1NxMockStarterId99"),  # $99/mo
    "growth": os.getenv("STRIPE_PRICE_GROWTH", "price_1NxMockGrowthId249"),   # $249/mo
    "scale": os.getenv("STRIPE_PRICE_SCALE", "price_1NxMockScaleId499"),      # $499/mo
}


class CheckoutRequest(BaseModel):
    tenant_id: str = Field(..., description="Internal Tenant UUID")
    tier: str = Field(..., description="'starter', 'growth', or 'scale'")
    success_url: Optional[str] = None
    cancel_url: Optional[str] = None


class CustomerPortalRequest(BaseModel):
    tenant_id: str = Field(..., description="Internal Tenant UUID")
    return_url: Optional[str] = None


@router.post("/create-checkout-session")
async def create_checkout_session(payload: CheckoutRequest):
    """
    Creates a Stripe Checkout Session for a founder subscribing to retention SaaS tiers.
    Enables Dynamic Payment Methods by omitting hardcoded payment_method_types.
    """
    if payload.tier not in STRIPE_PRICE_MAP:
        raise HTTPException(status_code=400, detail="Invalid subscription tier selected")

    # Verify tenant exists
    tenant_res = (
        supabase.table("tenants")
        .select("id, name, stripe_customer_id")
        .eq("id", payload.tenant_id)
        .execute()
    )
    if not tenant_res.data:
        raise HTTPException(status_code=404, detail="Tenant not found")

    tenant_data = tenant_res.data[0]
    price_id = STRIPE_PRICE_MAP[payload.tier]
    success_url = payload.success_url or f"{APP_BASE_URL}/dashboard?checkout=success"
    cancel_url = payload.cancel_url or f"{APP_BASE_URL}/pricing?checkout=cancelled"

    session_params = {
        "line_items": [{
            "price": price_id,
            "quantity": 1,
        }],
        "mode": "subscription",
        "success_url": success_url,
        "cancel_url": cancel_url,
        "client_reference_id": payload.tenant_id,
        "metadata": {
            "tenant_id": payload.tenant_id,
            "tier": payload.tier,
        },
    }

    # Re-use existing customer if already registered
    if tenant_data.get("stripe_customer_id"):
        session_params["customer"] = tenant_data["stripe_customer_id"]

    try:
        checkout_session = stripe.checkout.Session.create(**session_params)
        return {"checkout_url": checkout_session.url}

    except stripe.error.StripeError as e:
        raise HTTPException(status_code=400, detail=f"Stripe error: {e.user_message}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/customer-portal")
async def create_customer_portal_session(payload: CustomerPortalRequest):
    """
    Creates a Stripe Billing Customer Portal session for subscribers to manage their
    payment methods, view past invoices, or change subscriptions.
    """
    tenant_res = (
        supabase.table("tenants")
        .select("id, stripe_customer_id")
        .eq("id", payload.tenant_id)
        .execute()
    )
    if not tenant_res.data:
        raise HTTPException(status_code=404, detail="Tenant not found")

    tenant = tenant_res.data[0]
    customer_id = tenant.get("stripe_customer_id")
    if not customer_id:
        raise HTTPException(status_code=400, detail="Tenant does not have an active billing customer record")

    return_url = payload.return_url or f"{APP_BASE_URL}/dashboard"

    try:
        portal_session = stripe.billing_portal.Session.create(
            customer=customer_id,
            return_url=return_url,
        )
        return {"portal_url": portal_session.url}
    except stripe.error.StripeError as e:
        raise HTTPException(status_code=400, detail=f"Stripe error: {e.user_message}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))



@router.post("/webhook")
async def stripe_billing_webhook(
    request: Request,
    stripe_signature: Optional[str] = Header(None, alias="stripe-signature"),
):
    """
    Handles Stripe Checkout and subscription lifecycle webhooks for SaaS platform billing.
    Updates tenant plan_tier, stripe_customer_id, and stripe_subscription_id.
    """
    payload = await request.body()
    webhook_secret = os.getenv("STRIPE_BILLING_WEBHOOK_SECRET")

    if webhook_secret:
        sig_header = stripe_signature or request.headers.get("stripe-signature")
        if not sig_header:
            raise HTTPException(status_code=400, detail="Missing stripe-signature header")
        try:
            event = stripe.Webhook.construct_event(payload, sig_header, webhook_secret)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid webhook signature")
    else:
        try:
            event = json.loads(payload.decode("utf-8") if isinstance(payload, bytes) else payload)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid payload")

    event_type = event.get("type", "unknown")
    data_object = event.get("data", {}).get("object", {})

    WEBHOOK_INGEST_COUNTER.labels(provider="stripe_billing", event_type=event_type or "unknown").inc()

    if event_type == "checkout.session.completed":
        metadata = data_object.get("metadata", {})
        tenant_id = metadata.get("tenant_id") or data_object.get("client_reference_id")
        tier = metadata.get("tier")
        customer_id = data_object.get("customer")
        subscription_id = data_object.get("subscription")

        if tenant_id and tier:
            # Update tenant plan tier & attach Stripe Customer ID & Subscription ID
            update_data = {
                "plan_tier": tier,
                "subscription_status": "active",
            }
            if customer_id:
                update_data["stripe_customer_id"] = customer_id
            if subscription_id:
                update_data["stripe_subscription_id"] = subscription_id

            supabase.table("tenants").update(update_data).eq("id", tenant_id).execute()

    elif event_type == "customer.subscription.deleted":
        # Handle cancellations / downgrades to free tier
        sub_id = data_object.get("id")
        customer_id = data_object.get("customer")
        if sub_id:
            supabase.table("tenants").update({
                "plan_tier": "free",
                "subscription_status": "canceled",
            }).eq("stripe_subscription_id", sub_id).execute()
        elif customer_id:
            supabase.table("tenants").update({
                "plan_tier": "free",
                "subscription_status": "canceled",
            }).eq("stripe_customer_id", customer_id).execute()

    return {"status": "success"}

