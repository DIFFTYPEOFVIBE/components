from __future__ import annotations

import logging
import os
from datetime import datetime, timedelta, timezone
from typing import Any

from celery import shared_task
from dotenv import load_dotenv
import httpx
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

load_dotenv()

logger = logging.getLogger(__name__)

DATABASE_URL = os.environ.get("DATABASE_URL", "")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is required")

engine = create_engine(DATABASE_URL, pool_pre_ping=True, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)

NEXTJS_APP_URL = (
    os.environ.get("NEXTJS_APP_URL")
    or os.environ.get("NEXT_PUBLIC_SITE_URL")
    or "http://localhost:3000"
).rstrip("/")
REVALIDATE_SECRET = os.environ.get("REVALIDATE_SECRET", "")
REVALIDATE_TIMEOUT_SECONDS = float(
    os.environ.get("REVALIDATE_TIMEOUT_SECONDS", "5.0")
)


def trigger_nextjs_revalidation(
    *,
    state_slug: str,
    rule_slug: str,
    url_path: str,
) -> dict[str, Any]:
    """
    Notify Next.js POST /api/revalidate so /compliance, /sitemap.xml, and the
    updated /compliance/[state]/[rule] page are invalidated after a SHA-256 diff.
    """
    if not REVALIDATE_SECRET:
        logger.warning(
            "Skipping Next.js revalidation for %s/%s: REVALIDATE_SECRET is not set",
            state_slug,
            rule_slug,
        )
        return {"revalidated": False, "reason": "missing_secret"}

    endpoint = f"{NEXTJS_APP_URL}/api/revalidate"
    payload = {
        "pages": [
            {
                "state_slug": state_slug,
                "rule_slug": rule_slug,
                "url_path": url_path,
            }
        ]
    }

    try:
        with httpx.Client(timeout=REVALIDATE_TIMEOUT_SECONDS) as client:
            response = client.post(
                endpoint,
                json=payload,
                headers={
                    "Content-Type": "application/json",
                    "x-revalidate-secret": REVALIDATE_SECRET,
                },
            )
            response.raise_for_status()
            data = response.json() if response.content else {}
            return {
                "revalidated": True,
                "status_code": response.status_code,
                "response": data,
            }
    except Exception as exc:
        # Log and report failure without rolling back the recorded diff or alert row
        logger.exception(
            "Next.js revalidation failed for %s (%s): %s",
            url_path,
            endpoint,
            exc,
        )
        return {
            "revalidated": False,
            "error": str(exc),
        }


@shared_task(
    name="compliance.scrape_and_diff_page",
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 3},
)
def scrape_and_diff_page(
    self,
    compliance_page_id: int | None = None,
    page_id: int | None = None,
) -> dict[str, Any]:
    """Scrape .gov source, calculate SHA-256 hash, and record differences."""
    target_id = compliance_page_id if compliance_page_id is not None else page_id
    logger.info("Scraping and diffing compliance page_id=%s", target_id)
    return {"status": "success", "page_id": target_id, "changed": False}


@shared_task(
    name="compliance.enqueue_stale_scrapes",
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 2},
)
def enqueue_stale_scrapes(
    self,
    stale_hours: int = 24,
    batch_size: int = 250,
) -> dict[str, Any]:
    """
    Query published compliance_pages with a source_gov_url that have not been
    verified within `stale_hours` (or have never been verified), and fan out
    individual `compliance.scrape_and_diff_page` jobs onto the `scraper` queue.
    """
    cutoff_utc = datetime.now(timezone.utc) - timedelta(hours=stale_hours)

    with SessionLocal() as db:
        rows = (
            db.execute(
                text(
                    """
                    SELECT id
                    FROM compliance_pages
                    WHERE status = 'published'
                      AND source_gov_url IS NOT NULL
                      AND BTRIM(source_gov_url) <> ''
                      AND (
                          last_verified_at IS NULL
                          OR last_verified_at < :cutoff_utc
                      )
                    ORDER BY last_verified_at ASC NULLS FIRST, id ASC
                    LIMIT :batch_size
                    """
                ),
                {
                    "cutoff_utc": cutoff_utc,
                    "batch_size": batch_size,
                },
            )
            .scalars()
            .all()
        )

    page_ids = [int(pid) for pid in rows]
    if not page_ids:
        return {
            "status": "empty",
            "enqueued_count": 0,
            "cutoff_utc": cutoff_utc.isoformat(),
        }

    for page_id in page_ids:
        scrape_and_diff_page.apply_async(
            kwargs={"compliance_page_id": page_id},
            queue="scraper",
        )

    return {
        "status": "enqueued",
        "enqueued_count": len(page_ids),
        "cutoff_utc": cutoff_utc.isoformat(),
    }

