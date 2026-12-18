import os
import sys
import calendar
from datetime import datetime, date, timezone
from urllib.parse import urlencode
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import RedirectResponse
import stripe
from supabase import create_client, Client
from dotenv import load_dotenv

# Ensure environment variables are loaded
load_dotenv()

# Ensure backward compatibility with newer stripe versions where OAuthError is unified
if not hasattr(stripe.error, "OAuthError"):
    class OAuthError(stripe.error.StripeError):
        pass
    stripe.error.OAuthError = OAuthError


# Worker import
try:
    from worker import backfill_stripe_tenant_data
except ImportError:
    project_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    if project_root not in sys.path:
        sys.path.append(project_root)
    from worker import backfill_stripe_tenant_data

router = APIRouter(prefix="/api/v1/auth/stripe", tags=["Stripe Connect"])


STRIPE_SECRET_KEY = os.getenv("STRIPE_SECRET_KEY")
STRIPE_CLIENT_ID = os.getenv("STRIPE_CLIENT_ID")  # ca_... from Stripe Connect settings
APP_BASE_URL = os.getenv("APP_BASE_URL", "http://localhost:3000")
API_BASE_URL = os.getenv("API_BASE_URL", "http://localhost:8000")

stripe.api_key = STRIPE_SECRET_KEY
supabase: Client = create_client(
    os.getenv("SUPABASE_URL", "https://placeholder-project.supabase.co"),
    os.getenv("SUPABASE_SERVICE_ROLE_KEY", "placeholder-key")
)


@router.get("/connect")
async def initiate_stripe_connect(tenant_id: str = Query(..., description="Internal Tenant UUID")):
    """
    Redirects the SaaS founder to Stripe's OAuth screen to authorize read/write access.
    """
    # Verify tenant exists
    tenant = supabase.table("tenants").select("id").eq("id", tenant_id).execute()
    if not tenant.data:
        raise HTTPException(status_code=404, detail="Tenant not found")

    params = {
        "response_type": "code",
        "client_id": STRIPE_CLIENT_ID,
        "scope": "read_write",  # Needed if you later inject coupons or trigger retries
        "redirect_uri": f"{API_BASE_URL}/api/v1/auth/stripe/callback",
        "state": tenant_id,     # In production, sign this with HMAC/JWT to prevent tampering
    }
    stripe_oauth_url = f"https://connect.stripe.com/oauth/authorize?{urlencode(params)}"
    return RedirectResponse(url=stripe_oauth_url)


@router.get("/callback")
async def stripe_connect_callback(
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    error_description: str | None = None,
):
    """
    Handles Stripe OAuth callback, saves connected stripe_account_id,
    and triggers the immediate 90-day historical backfill task.
    """
    if error:
        return RedirectResponse(
            url=f"{APP_BASE_URL}/onboarding?error={error_description or error}"
        )

    if not code or not state:
        raise HTTPException(status_code=400, detail="Missing OAuth code or state")

    tenant_id = state

    try:
        # Exchange authorization code for connected account credentials
        response = stripe.OAuth.token(
            grant_type="authorization_code",
            code=code,
        )
        connected_account_id = response["stripe_user_id"]

        # Link Stripe Account ID to Tenant
        supabase.table("tenants").update({
            "stripe_account_id": connected_account_id
        }).eq("id", tenant_id).execute()

        # Enqueue asynchronous 90-day backfill + initial risk scoring
        backfill_stripe_tenant_data.delay(tenant_id, connected_account_id)

        # Redirect founder straight to the live dashboard (which shows a syncing state)
        return RedirectResponse(
            url=f"{APP_BASE_URL}/dashboard?sync=started"
        )

    except stripe.error.OAuthError as e:
        raise HTTPException(status_code=400, detail=f"Stripe OAuth failed: {e.user_message}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
