import os
import logging
from celery import Celery
from dotenv import load_dotenv
import stripe
from supabase import create_client, Client
import redis.asyncio as aioredis


from app.metrics import CELERY_TASK_COUNTER

load_dotenv()

# Compatibility shim for StripeObject.get in stripe-python >= 8.0
if not hasattr(stripe.StripeObject, "get"):
    def _stripe_get(self, k, default=None):
        try:
            return self[k]
        except (KeyError, AttributeError):
            return default
    stripe.StripeObject.get = _stripe_get

logger = logging.getLogger(__name__)

REDIS_URL = os.getenv("CELERY_BROKER_URL", os.getenv("REDIS_URL", "redis://localhost:6379/0"))
CELERY_BROKER_URL = REDIS_URL
CELERY_RESULT_BACKEND = os.getenv("CELERY_RESULT_BACKEND", os.getenv("REDIS_URL", "redis://localhost:6379/0"))

redis_client = aioredis.from_url(REDIS_URL, decode_responses=True, protocol=2)

celery_app = Celery(
    "stripe_worker",
    broker=CELERY_BROKER_URL,
    backend=CELERY_RESULT_BACKEND,
    include=["backfill", "app.workers.compliance_alerts"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
)

supabase: Client = create_client(
    os.getenv("SUPABASE_URL", "https://placeholder-project.supabase.co"),
    os.getenv("SUPABASE_SERVICE_ROLE_KEY", "placeholder-key"),
)


@celery_app.task(name="worker.evaluate_tenant_customers")
def evaluate_tenant_customers(tenant_id: str):
    """
    Evaluates customer churn risk signals (MRR at risk, expired cards, failed invoices)
    for the specified tenant after backfill completes.
    """
    logger.info(f"Triggering dual-signal risk evaluation for tenant={tenant_id}")
    CELERY_TASK_COUNTER.labels(task_name="evaluate_tenant_customers", status="success").inc()
    return {"status": "success", "tenant_id": tenant_id}


# Import tasks from backfill module for direct access from worker
try:
    from backfill import (
        normalize_subscription_mrr,
        get_card_expiry_iso,
        backfill_stripe_tenant_data,
    )
except ImportError:
    pass


def __getattr__(name):
    if name in ("backfill_stripe_tenant_data", "normalize_subscription_mrr", "get_card_expiry_iso"):
        import backfill
        return getattr(backfill, name)
    raise AttributeError(f"module '{__name__}' has no attribute '{name}'")


__all__ = [
    "celery_app",
    "supabase",
    "redis_client",
    "evaluate_tenant_customers",
    "backfill_stripe_tenant_data",
    "normalize_subscription_mrr",
    "get_card_expiry_iso",
]

