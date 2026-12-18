from __future__ import annotations

import os
from celery import Celery
from celery.schedules import crontab
from dotenv import load_dotenv

load_dotenv()

REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/0")

celery_app = Celery(
    "compliance_saas",
    broker=REDIS_URL,
    backend=REDIS_URL,
    include=[
        "app.workers.compliance_scraper",
        "app.workers.compliance_alerts",
        "app.workers.compliance_indexnow",
    ],
)

celery_app.conf.update(
    timezone="UTC",
    enable_utc=True,
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    # Route heavy scraping away from fast alert & IndexNow queues
    task_routes={
        "compliance.enqueue_stale_scrapes": {"queue": "scraper"},
        "compliance.scrape_and_diff_page": {"queue": "scraper"},
        "compliance.send_unnotified_diff_alerts": {"queue": "alerts"},
        "compliance.submit_pending_indexnow_urls": {"queue": "indexnow"},
    },
    beat_schedule={
        # 1. Daily staggered .gov scrape & SHA-256 diffing (02:00 UTC)
        # Dispatches individual compliance.scrape_and_diff_page jobs for stale/published pages
        "compliance-daily-scrape-and-diff": {
            "task": "compliance.enqueue_stale_scrapes",
            "schedule": crontab(hour=2, minute=0),
            "kwargs": {"stale_hours": 24, "batch_size": 250},
            "options": {"queue": "scraper", "expires": 3600},
        },
        # 2. Diff alert digest emails via Resend (every 30 minutes)
        # Batches multiple rule updates per org so subscribers get 1 clean digest
        "compliance-send-unnotified-diff-alerts": {
            "task": "compliance.send_unnotified_diff_alerts",
            "schedule": crontab(minute="*/30"),
            "kwargs": {"batch_size": 100},
            "options": {"queue": "alerts", "expires": 1500},
        },
        # 3. IndexNow submission for newly published or diffed URLs (every 15 minutes)
        # Keeps stale_pending_indexnow_urls well under the 30-minute health alert threshold
        "compliance-submit-pending-indexnow": {
            "task": "compliance.submit_pending_indexnow_urls",
            "schedule": crontab(minute="*/15"),
            "kwargs": {"batch_size": 500},
            "options": {"queue": "indexnow", "expires": 840},
        },
    },
)
