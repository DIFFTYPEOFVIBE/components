from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any
from unittest.mock import MagicMock, patch

# Ensure module-level DATABASE_URL check passes during import
os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test_db")

from app.workers import compliance_alerts


# ---------------------------------------------------------------------------
# Lightweight SQLAlchemy Session Mock Helpers
# ---------------------------------------------------------------------------
class _FakeResult:
    def __init__(self, rows: list[dict[str, Any]] | None = None):
        self._rows = rows or []

    def mappings(self) -> "_FakeResult":
        return self

    def all(self) -> list[dict[str, Any]]:
        return self._rows


def _make_session_ctx(side_effects: list[_FakeResult]) -> tuple[MagicMock, MagicMock]:
    mock_db = MagicMock()
    mock_db.execute.side_effect = side_effects
    mock_ctx = MagicMock()
    mock_ctx.__enter__.return_value = mock_db
    mock_ctx.__exit__.return_value = False
    return mock_ctx, mock_db


# ---------------------------------------------------------------------------
# 1. Empty Queue
# ---------------------------------------------------------------------------
def test_send_unnotified_diff_alerts_empty_queue():
    mock_ctx, mock_db = _make_session_ctx([_FakeResult(rows=[])])

    with (
        patch.object(compliance_alerts, "SessionLocal", return_value=mock_ctx),
        patch.object(compliance_alerts, "send_org_diff_alert_email") as mock_send,
    ):
        result = compliance_alerts.send_unnotified_diff_alerts.run(batch_size=50)

    assert result == {
        "status": "empty",
        "changes_processed": 0,
        "emails_sent": 0,
    }
    mock_send.assert_not_called()
    # Only the initial SELECT should run
    assert mock_db.execute.call_count == 1
    mock_db.commit.assert_not_called()


# ---------------------------------------------------------------------------
# 2. Digest Email Grouping & Deduplication -> Stamps notified_at
# ---------------------------------------------------------------------------
def test_send_unnotified_diff_alerts_groups_digest_and_marks_notified():
    now = datetime.now(timezone.utc)
    unnotified_rows = [
        {
            "change_id": 10,
            "compliance_page_id": 101,
            "change_summary": "Threshold updated from $100k to $200k.",
            "detected_at": now,
            "jurisdiction_id": 1,
            "url_path": "/compliance/indiana/sales-tax-nexus-threshold",
            "rule_slug": "sales-tax-nexus-threshold",
            "page_title": "Indiana Sales Tax Nexus Threshold",
            "source_gov_url": "https://www.in.gov/dor/sales-tax/",
            "state_code": "IN",
            "state_name": "Indiana",
        },
        {
            "change_id": 11,
            "compliance_page_id": 202,
            "change_summary": "Franchise tax deadline moved to May 15.",
            "detected_at": now,
            "jurisdiction_id": 2,
            "url_path": "/compliance/texas/franchise-tax-calculator-and-rules",
            "rule_slug": "franchise-tax-calculator-and-rules",
            "page_title": "Texas Franchise Tax Rules",
            "source_gov_url": "https://comptroller.texas.gov/taxes/franchise/",
            "state_code": "TX",
            "state_name": "Texas",
        },
    ]

    subscribers = [
        # Org A monitors both IN (1) and TX (2) -> should receive 1 grouped email with 2 changes
        {"org_id": "org_a", "org_name": "Acme Corp", "email": "tax@acme.com", "jurisdiction_id": 1},
        {"org_id": "org_a", "org_name": "Acme Corp", "email": "tax@acme.com", "jurisdiction_id": 2},
        # Org B monitors only TX (2) -> should receive 1 email with 1 change
        {"org_id": "org_b", "org_name": "Beta LLC", "email": "ops@beta.io", "jurisdiction_id": 2},
    ]

    mock_ctx, mock_db = _make_session_ctx(
        [
            _FakeResult(rows=unnotified_rows),
            _FakeResult(rows=subscribers),
            _FakeResult(rows=[]),  # UPDATE compliance_rule_changes
        ]
    )

    with (
        patch.object(compliance_alerts, "SessionLocal", return_value=mock_ctx),
        patch.object(compliance_alerts, "send_org_diff_alert_email", return_value={"id": "re_123"}) as mock_send,
    ):
        result = compliance_alerts.send_unnotified_diff_alerts.run(batch_size=100)

    assert result == {
        "status": "notified",
        "changes_processed": 2,
        "emails_sent": 2,
    }
    assert mock_send.call_count == 2

    # Verify grouped payloads per org
    calls_by_email = {call.kwargs["to_email"]: call.kwargs for call in mock_send.call_args_list}
    assert [c["change_id"] for c in calls_by_email["tax@acme.com"]["changes"]] == [10, 11]
    assert [c["change_id"] for c in calls_by_email["ops@beta.io"]["changes"]] == [11]

    # 1 SELECT unnotified + 1 SELECT subscribers + 1 UPDATE notified_at
    assert mock_db.execute.call_count == 3
    update_sql = str(mock_db.execute.call_args_list[2].args[0])
    update_params = mock_db.execute.call_args_list[2].args[1]
    assert "UPDATE compliance_rule_changes" in update_sql
    assert update_params["change_ids"] == [10, 11]
    mock_db.commit.assert_called_once()


# ---------------------------------------------------------------------------
# 3. Partial Failure -> Leaves notified_at NULL & Returns failed_orgs
# ---------------------------------------------------------------------------
def test_send_unnotified_diff_alerts_handles_partial_failure_without_commit():
    now = datetime.now(timezone.utc)
    unnotified_rows = [
        {
            "change_id": 21,
            "compliance_page_id": 303,
            "change_summary": "Updated LLC annual report fee.",
            "detected_at": now,
            "jurisdiction_id": 3,
            "url_path": "/compliance/california/llc-annual-report-fee-deadline",
            "rule_slug": "llc-annual-report-fee-deadline",
            "page_title": "California LLC Annual Report Fee",
            "source_gov_url": "https://www.sos.ca.gov/",
            "state_code": "CA",
            "state_name": "California",
        }
    ]
    subscribers = [
        {"org_id": "org_fail", "org_name": "Fail Co", "email": "fail@example.com", "jurisdiction_id": 3},
        {"org_id": "org_ok", "org_name": "Good Co", "email": "ok@example.com", "jurisdiction_id": 3},
    ]

    mock_ctx, mock_db = _make_session_ctx(
        [
            _FakeResult(rows=unnotified_rows),
            _FakeResult(rows=subscribers),
        ]
    )

    def _fake_send(*, to_email: str, org_name: str, changes: list[dict[str, Any]]):
        if to_email == "fail@example.com":
            raise RuntimeError("Resend 429 rate limit")
        return {"id": "re_ok"}

    with (
        patch.object(compliance_alerts, "SessionLocal", return_value=mock_ctx),
        patch.object(compliance_alerts, "send_org_diff_alert_email", side_effect=_fake_send),
    ):
        result = compliance_alerts.send_unnotified_diff_alerts.run(batch_size=100)

    assert result == {
        "status": "partial_failure",
        "changes_processed": 0,
        "emails_sent": 1,
        "failed_orgs": ["org_fail"],
    }
    # No UPDATE or commit should occur when any org delivery fails
    assert mock_db.execute.call_count == 2
    mock_db.commit.assert_not_called()

