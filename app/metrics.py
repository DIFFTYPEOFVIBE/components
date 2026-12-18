import time
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from prometheus_client import Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST

# Prometheus Metrics Definitions
HTTP_REQUEST_DURATION = Histogram(
    "http_request_duration_seconds",
    "HTTP request latency in seconds",
    ["method", "endpoint", "status"]
)

WEBHOOK_INGEST_COUNTER = Counter(
    "webhook_events_ingested_total",
    "Total number of webhooks successfully ingested",
    ["provider", "event_type"]
)

CELERY_TASK_COUNTER = Counter(
    "celery_tasks_processed_total",
    "Total Celery background tasks processed",
    ["task_name", "status"]
)


class PrometheusMiddleware(BaseHTTPMiddleware):
    """Middleware to measure HTTP request latency and status codes automatically."""
    async def dispatch(self, request: Request, call_next):
        start_time = time.time()
        path = request.url.path
        method = request.method

        response = await call_next(request)
        
        duration = time.time() - start_time
        status_code = str(response.status_code)

        HTTP_REQUEST_DURATION.labels(
            method=method, endpoint=path, status=status_code
        ).observe(duration)

        return response


def setup_metrics_endpoint(app):
    """Exposes the /metrics Prometheus scrape endpoint on the FastAPI app."""
    @app.get("/metrics", include_in_schema=False)
    async def metrics():
        return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)
