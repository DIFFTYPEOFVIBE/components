import os
from fastapi import Depends, FastAPI, Header, Request
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from app.routers.stripe_connect import router as stripe_connect_router
from app.routers.webhooks import router as webhooks_router
from app.routers.stripe_webhooks import router as stripe_webhooks_router, handle_stripe_webhook, get_db
from app.routers.api_keys import router as api_keys_router
from app.routers.telemetry import router as telemetry_router
from app.routers.saas_billing import router as saas_billing_router
from app.routers.compliance_pages import router as compliance_pages_router
from app.routers.compliance_gated import router as compliance_gated_router
from app.routers.inbound_sales import router as inbound_sales_router
from app.routers.stripe_billing import router as stripe_billing_router
from app.metrics import PrometheusMiddleware, setup_metrics_endpoint


app = FastAPI(
    title="GlobalTaxNexus Engine",
    description="Microservice for SaaS multi-tenant economic nexus monitoring, cross-border tax compliance, and Stripe subscription entitlement ledger.",
    version="1.0.0",
)

# CORS configuration
app_base_url = os.getenv("APP_BASE_URL", "http://localhost:3000")
allowed_origins = [origin.strip() for origin in app_base_url.split(",") if origin.strip()]
if "http://localhost:3000" in allowed_origins and "http://127.0.0.1:3000" not in allowed_origins:
    allowed_origins.append("http://127.0.0.1:3000")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Prometheus metrics middleware and /metrics endpoint
app.add_middleware(PrometheusMiddleware)
setup_metrics_endpoint(app)

# Include routers
app.include_router(webhooks_router)
app.include_router(stripe_connect_router)
app.include_router(api_keys_router)
app.include_router(telemetry_router)
app.include_router(saas_billing_router)
app.include_router(compliance_pages_router)
app.include_router(compliance_gated_router)
app.include_router(inbound_sales_router)
app.include_router(stripe_billing_router)

@app.post("/api/webhooks/stripe", include_in_schema=False)
async def stripe_webhook_alias(
    request: Request,
    stripe_signature: str | None = Header(None, alias="Stripe-Signature"),
    db=Depends(get_db),
):
    """Direct webhook delivery to the idempotent monotonic ledger."""
    return await handle_stripe_webhook(request, stripe_signature, db)




@app.get("/health", tags=["Health"])
async def health_check():
    """Service health check endpoint."""
    return {
        "status": "healthy",
        "service": "stripe-connect-service",
        "version": "1.0.0",
    }


@app.get("/", tags=["Root"])
async def root():
    """Service root endpoint."""
    return {
        "message": "GlobalTaxNexus Engine is active",
        "service": "GlobalTaxNexus",
        "domain": "https://globaltaxnexus.com",
        "docs_url": "/docs",
        "health_url": "/health",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
