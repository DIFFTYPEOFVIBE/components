import os
import time
from datetime import datetime, timezone
from typing import Optional
from fastapi import HTTPException, status
import redis.asyncio as aioredis
from supabase import Client
from dotenv import load_dotenv

load_dotenv()

# Tiers Configuration
PLAN_LIMITS = {
    "free": {
        "max_subscribers": 100,
        "max_monthly_events": 5000,
    },
    "starter": {
        "max_subscribers": 1000,
        "max_monthly_events": 50000,
    },
    "growth": {
        "max_subscribers": 5000,
        "max_monthly_events": 500000,
    },
    "scale": {
        "max_subscribers": 25000,
        "max_monthly_events": 2500000,
    },
}

REDIS_URL = os.getenv("CELERY_BROKER_URL", os.getenv("REDIS_URL", "redis://localhost:6379/0"))
redis_client = aioredis.from_url(REDIS_URL, decode_responses=True, protocol=2)


def get_plan_limits(plan_tier: str = "free") -> dict:
    """Returns the limits for a specific plan tier with fallback to free."""
    return PLAN_LIMITS.get((plan_tier or "free").lower(), PLAN_LIMITS["free"])


async def get_tenant_plan_tier(supabase: Client, tenant_id: str) -> str:
    """Retrieves tenant plan tier, cached in Redis for 10 minutes to protect Postgres."""
    cache_key = f"tenant_tier:{tenant_id}"
    try:
        cached_tier = await redis_client.get(cache_key)
        if cached_tier:
            return cached_tier
    except (aioredis.RedisError, RuntimeError):
        pass

    try:
        res = supabase.table("tenants").select("plan_tier").eq("id", tenant_id).execute()
        tier = res.data[0].get("plan_tier", "free") if res.data else "free"
    except Exception:
        tier = "free"

    try:
        await redis_client.set(cache_key, tier, ex=600)  # Cache for 10 mins
    except aioredis.RedisError:
        pass

    return tier


async def enforce_subscriber_limit(supabase: Client, tenant_id: str, incoming_count: int = 1):
    """
    Ensures syncing or creating active customers does not exceed the plan subscriber cap.
    """
    tier = await get_tenant_plan_tier(supabase, tenant_id)
    limit = PLAN_LIMITS.get(tier, PLAN_LIMITS["free"])["max_subscribers"]

    # Count current active customers for tenant in database
    try:
        count_res = supabase.table("customers").select("id", count="exact").eq("tenant_id", tenant_id).execute()
        current_subscribers = count_res.count if hasattr(count_res, "count") and count_res.count is not None else len(count_res.data or [])
    except Exception:
        current_subscribers = 0

    if current_subscribers + incoming_count > limit:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "error": "Subscriber quota exceeded",
                "tier": tier,
                "current_subscribers": current_subscribers,
                "limit": limit,
                "message": f"Your {tier.capitalize()} plan allows up to {limit:,} subscribers. Please upgrade to continue syncing.",
            },
        )


async def enforce_event_quota(
    redis_instance: Optional[aioredis.Redis] = None,
    supabase: Optional[Client] = None,
    tenant_id: str = "",
    batch_size: int = 1,
):
    """
    Tracks monthly SDK ingestion events in Redis using a YYYY-MM key and enforces plan caps.
    """
    r_client = redis_instance or redis_client
    tier = await get_tenant_plan_tier(supabase, tenant_id) if supabase else "free"
    limit = PLAN_LIMITS.get(tier, PLAN_LIMITS["free"])["max_monthly_events"]

    current_month_key = f"events:{tenant_id}:{time.strftime('%Y-%m')}"

    try:
        # Atomically increment event counter
        current_usage = await r_client.incrby(current_month_key, batch_size)
        # Set TTL for 45 days so old monthly keys auto-expire
        await r_client.expire(current_month_key, 60 * 60 * 24 * 45)

        if current_usage > limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail={
                    "error": "Monthly SDK event quota exceeded",
                    "tier": tier,
                    "events_recorded": current_usage,
                    "limit": limit,
                    "message": f"Your {tier.capitalize()} plan monthly event limit of {limit:,} has been reached.",
                },
            )
    except HTTPException:
        raise
    except (aioredis.RedisError, RuntimeError):
        # Fail open: allow ingestion if cache is unavailable
        pass


async def enforce_monthly_event_quota(tenant_id: str, plan_tier: str, batch_size: int = 1):
    """Preserved alias for direct plan_tier based checks."""
    limits = get_plan_limits(plan_tier)
    max_events = limits["max_monthly_events"]

    current_month = datetime.now(timezone.utc).strftime("%Y-%m")
    redis_key = f"monthly_events:{tenant_id}:{current_month}"

    try:
        pipe = redis_client.pipeline()
        pipe.incrby(redis_key, batch_size)
        pipe.expire(redis_key, 35 * 86400)
        results = await pipe.execute()

        current_usage = results[0]

        if current_usage > max_events:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "error": "Monthly event quota exceeded",
                    "plan_tier": plan_tier,
                    "usage": current_usage,
                    "quota": max_events,
                    "message": f"Tenant has exceeded the monthly quota of {max_events:,} events for tier '{plan_tier}'. Please upgrade your subscription plan at /pricing.",
                },
            )
    except aioredis.RedisError:
        pass

