import os
import time
from fastapi import HTTPException, status
import redis.asyncio as aioredis
from dotenv import load_dotenv

load_dotenv()

# Initialize async Redis connection pool
REDIS_URL = os.getenv("CELERY_BROKER_URL", os.getenv("REDIS_URL", "redis://localhost:6379/0"))
redis_client = aioredis.from_url(REDIS_URL, decode_responses=True, protocol=2)

# Rate limit configuration (e.g., 5,000 requests per minute per tenant)
RATE_LIMIT_MAX_REQUESTS = int(os.getenv("RATE_LIMIT_MAX_REQUESTS", "5000"))
RATE_LIMIT_WINDOW_SECONDS = int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", "60"))


async def enforce_rate_limit(tenant_id: str):
    """
    Checks Redis counter for the tenant within the current 60-second window.
    Raises HTTP 429 Too Many Requests if the limit is exceeded.
    Fails open on Redis errors to prevent dropping customer events.
    """
    current_window = int(time.time() / RATE_LIMIT_WINDOW_SECONDS)
    redis_key = f"rate_limit:{tenant_id}:{current_window}"

    try:
        # Increment request count for this tenant in the current time window
        pipe = redis_client.pipeline()
        pipe.incr(redis_key, 1)
        pipe.expire(redis_key, RATE_LIMIT_WINDOW_SECONDS + 10)  # TTL buffer
        results = await pipe.execute()

        request_count = results[0]

        if request_count > RATE_LIMIT_MAX_REQUESTS:
            retry_after = RATE_LIMIT_WINDOW_SECONDS - (int(time.time()) % RATE_LIMIT_WINDOW_SECONDS)
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail={
                    "error": "Rate limit exceeded",
                    "limit": RATE_LIMIT_MAX_REQUESTS,
                    "window_seconds": RATE_LIMIT_WINDOW_SECONDS,
                    "retry_after_seconds": retry_after,
                },
                headers={"Retry-After": str(retry_after)},
            )
    except HTTPException:
        raise
    except (aioredis.RedisError, RuntimeError):
        # Fail open: if Redis goes down, allow telemetry ingestion rather than dropping customer events
        pass
