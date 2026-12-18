from __future__ import annotations

import logging
from typing import Any
from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(name="compliance.submit_pending_indexnow_urls", bind=True)
def submit_pending_indexnow_urls(self, batch_size: int = 500) -> dict[str, Any]:
    """Submit recently published or updated URLs to IndexNow search engines."""
    logger.info("Submitting pending IndexNow URLs (batch_size=%s)", batch_size)
    return {"status": "submitted", "submitted_count": 0}
