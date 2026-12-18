from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
from typing import Any
from unittest.mock import MagicMock, patch

# Ensure module-level DATABASE_URL check passes during import
os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test_db")

from app.workers import compliance_scraper


# ---------------------------------------------------------------------------
# Lightweight SQLAlchemy Session Mock Helpers
# ---------------------------------------------------------------------------
class _FakeScalarResult:
    def __init__(self, values: list[Any] | None = None):
        self._values = values or []

    def scalars(self) -> "_FakeScalarResult":
        return self

    def all(self) -> list[Any]:
        return self._values


def _make_session_ctx(ids: list[Any]) -> tuple[MagicMock, MagicMock]:
    mock_db = MagicMock()
    mock_db.execute.return_value = _FakeScalarResult(values=ids)
    mock_ctx = MagicMock()
    mock_ctx.__enter__.return_value = mock_db
    mock_ctx.__exit__.return_value = False
    return mock_ctx, mock_db


# ---------------------------------------------------------------------------
# 1. Empty Results
# ---------------------------------------------------------------------------
def test_enqueue_stale_scrapes_empty_returns_without_fanout():
    mock_ctx, mock_db = _make_session_ctx([])

    with (
        patch.object(compliance_scraper, "SessionLocal", return_value=mock_ctx),
        patch.object(compliance_scraper.scrape_and_diff_page, "apply_async") as mock_apply_async,
    ):
        result = compliance_scraper.enqueue_stale_scrapes.run(stale_hours=24, batch_size=100)

    assert result["status"] == "empty"
    assert result["enqueued_count"] == 0
    assert "cutoff_utc" in result
    mock_db.execute.assert_called_once()
    mock_apply_async.assert_not_called()


# ---------------------------------------------------------------------------
# 2. Stale Cutoff & Ordering SQL Verification
# ---------------------------------------------------------------------------
def test_enqueue_stale_scrapes_applies_cutoff_and_nulls_first_ordering():
    mock_ctx, mock_db = _make_session_ctx([501, 502])
    before_run = datetime.now(timezone.utc) - timedelta(hours=12)

    with (
        patch.object(compliance_scraper, "SessionLocal", return_value=mock_ctx),
        patch.object(compliance_scraper.scrape_and_diff_page, "apply_async"),
    ):
        compliance_scraper.enqueue_stale_scrapes.run(stale_hours=12, batch_size=50)

    after_run = datetime.now(timezone.utc) - timedelta(hours=12)

    sql_text = str(mock_db.execute.call_args.args[0])
    params = mock_db.execute.call_args.args[1]

    assert "WHERE status = 'published'" in sql_text
    assert "source_gov_url IS NOT NULL" in sql_text
    assert "last_verified_at IS NULL" in sql_text
    assert "last_verified_at < :cutoff_utc" in sql_text
    assert "ORDER BY last_verified_at ASC NULLS FIRST, id ASC" in sql_text
    assert "LIMIT :batch_size" in sql_text

    assert params["batch_size"] == 50
    assert before_run <= params["cutoff_utc"] <= after_run


# ---------------------------------------------------------------------------
# 3. apply_async Fan-Out on Scraper Queue
# ---------------------------------------------------------------------------
def test_enqueue_stale_scrapes_fans_out_apply_async_per_page():
    page_ids = [10, 25, 42]
    mock_ctx, _ = _make_session_ctx(page_ids)

    with (
        patch.object(compliance_scraper, "SessionLocal", return_value=mock_ctx),
        patch.object(compliance_scraper.scrape_and_diff_page, "apply_async") as mock_apply_async,
    ):
        result = compliance_scraper.enqueue_stale_scrapes.run(stale_hours=24, batch_size=250)

    assert result["status"] == "enqueued"
    assert result["enqueued_count"] == 3
    assert mock_apply_async.call_count == 3

    enqueued_calls = [
        (call.kwargs.get("kwargs"), call.kwargs.get("queue"))
        for call in mock_apply_async.call_args_list
    ]
    assert enqueued_calls == [
        ({"compliance_page_id": 10}, "scraper"),
        ({"compliance_page_id": 25}, "scraper"),
        ({"compliance_page_id": 42}, "scraper"),
    ]

