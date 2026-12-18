from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from typing import Any
from unittest.mock import MagicMock

import pytest

# Ensure module-level DATABASE_URL check passes during import
os.environ.setdefault("DATABASE_URL", "postgresql://test:test@localhost:5432/test_db")

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.routers import compliance_pages


# ---------------------------------------------------------------------------
# Lightweight SQLAlchemy Session Mock Helpers
# ---------------------------------------------------------------------------
class _FakeResult:
    def __init__(
        self,
        *,
        scalar: Any = None,
        rows: list[dict[str, Any]] | None = None,
        first_row: dict[str, Any] | None = None,
    ):
        self._scalar = scalar
        self._rows = rows or []
        self._first_row = first_row

    def scalar_one(self) -> Any:
        return self._scalar

    def mappings(self) -> "_FakeResult":
        return self

    def all(self) -> list[dict[str, Any]]:
        return self._rows

    def first(self) -> dict[str, Any] | None:
        return self._first_row


def _make_list_client(total: int, rows: list[dict[str, Any]]) -> tuple[TestClient, MagicMock]:
    mock_db = MagicMock()
    mock_db.execute.side_effect = [
        _FakeResult(scalar=total),
        _FakeResult(rows=rows),
    ]

    app = FastAPI()
    app.include_router(compliance_pages.router)
    app.dependency_overrides[compliance_pages.get_db] = lambda: mock_db
    return TestClient(app), mock_db


def _make_detail_client(row: dict[str, Any] | None) -> tuple[TestClient, MagicMock]:
    mock_db = MagicMock()
    mock_db.execute.return_value = _FakeResult(first_row=row)

    app = FastAPI()
    app.include_router(compliance_pages.router)
    app.dependency_overrides[compliance_pages.get_db] = lambda: mock_db
    return TestClient(app), mock_db


# ---------------------------------------------------------------------------
# 1. GET /api/v1/compliance/pages — Status Filters & Pagination
# ---------------------------------------------------------------------------
def test_list_compliance_pages_defaults_to_published_and_paginates():
    now = datetime.now(timezone.utc)
    rows = [
        {
            "id": 11,
            "url_path": "/compliance/indiana/franchise-tax-calculator-and-rules",
            "state_slug": "indiana",
            "state_code": "IN",
            "state_name": "Indiana",
            "rule_slug": "franchise-tax-calculator-and-rules",
            "title": "Indiana Franchise Tax Rules",
            "status": "published",
            "published_at": now,
            "updated_at": now,
        },
        {
            "id": 12,
            "url_path": "/compliance/indiana/sales-tax-nexus-threshold",
            "state_slug": "indiana",
            "state_code": "IN",
            "state_name": "Indiana",
            "rule_slug": "sales-tax-nexus-threshold",
            "title": "Indiana Sales Tax Nexus Threshold",
            "status": "published",
            "published_at": now,
            "updated_at": now,
        },
    ]
    client, mock_db = _make_list_client(total=20, rows=rows)

    resp = client.get("/api/v1/compliance/pages?state_slug=Indiana&limit=2&offset=4")

    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] == 20
    assert body["limit"] == 2
    assert body["offset"] == 4
    assert len(body["items"]) == 2
    assert body["items"][0]["state_slug"] == "indiana"
    assert body["items"][0]["status"] == "published"

    count_sql = str(mock_db.execute.call_args_list[0].args[0])
    count_params = mock_db.execute.call_args_list[0].args[1]
    assert "cp.status = :page_status" in count_sql
    assert "j.slug = :state_slug" in count_sql
    assert count_params["page_status"] == "published"
    assert count_params["state_slug"] == "indiana"

    list_params = mock_db.execute.call_args_list[1].args[1]
    assert list_params["limit"] == 2
    assert list_params["offset"] == 4


@pytest.mark.parametrize("page_status", ["draft", "archived"])
def test_list_compliance_pages_filters_by_status(page_status: str):
    client, mock_db = _make_list_client(total=0, rows=[])

    resp = client.get("/api/v1/compliance/pages", params={"status": page_status})

    assert resp.status_code == 200
    body = resp.json()
    assert body["total"] == 0
    assert body["items"] == []

    count_params = mock_db.execute.call_args_list[0].args[1]
    assert count_params["page_status"] == page_status


def test_list_compliance_pages_rejects_invalid_limit():
    client, _ = _make_list_client(total=0, rows=[])

    resp = client.get("/api/v1/compliance/pages?limit=0")
    assert resp.status_code == 422



# ---------------------------------------------------------------------------
# 2. GET /api/v1/compliance/pages/{state}/{rule} — Detail & 404 Handling
# ---------------------------------------------------------------------------
def test_get_compliance_page_detail_returns_parsed_rules_and_faqs():
    now = datetime.now(timezone.utc)
    detail_row = {
        "id": 101,
        "url_path": "/compliance/indiana/sales-tax-nexus-threshold",
        "state_slug": "indiana",
        "state_code": "IN",
        "state_name": "Indiana",
        "rule_slug": "sales-tax-nexus-threshold",
        "title": "Indiana Sales Tax Nexus Threshold",
        "summary": "Economic nexus is triggered at $100,000 in gross sales.",
        "status": "published",
        "source_gov_url": "https://www.in.gov/dor/sales-tax/",
        "source_content_hash": "abc123def456",
        "structured_rules_json": json.dumps({"revenue_threshold": 100000, "transaction_threshold": None}),
        "faqs_json": json.dumps(
            [
                {
                    "question": "Does Indiana still have a 200-transaction threshold?",
                    "answer": "No, Indiana removed the 200-transaction threshold; economic nexus is based on $100,000 in gross revenue.",
                }
            ]
        ),
        "last_verified_at": now,
        "published_at": now,
        "updated_at": now,
    }
    client, mock_db = _make_detail_client(detail_row)

    resp = client.get("/api/v1/compliance/pages/Indiana/Sales-Tax-Nexus-Threshold")

    assert resp.status_code == 200
    body = resp.json()
    assert body["id"] == 101
    assert body["state_slug"] == "indiana"
    assert body["state_code"] == "IN"
    assert body["structured_rules_json"]["revenue_threshold"] == 100000
    assert body["structured_rules_json"]["transaction_threshold"] is None
    assert len(body["faqs"]) == 1
    assert body["faqs"][0]["question"].startswith("Does Indiana still have")

    sql_text = str(mock_db.execute.call_args.args[0])
    params = mock_db.execute.call_args.args[1]
    assert "AND cp.status = 'published'" in sql_text
    assert params == {
        "state_slug": "indiana",
        "rule_slug": "sales-tax-nexus-threshold",
    }


def test_get_compliance_page_detail_returns_404_when_not_found():
    client, _ = _make_detail_client(row=None)

    resp = client.get("/api/v1/compliance/pages/atlantis/nonexistent-rule")

    assert resp.status_code == 404
    assert "not found" in resp.json()["detail"].lower()


def test_get_compliance_page_detail_include_drafts_omits_published_filter():
    now = datetime.now(timezone.utc)
    draft_row = {
        "id": 202,
        "url_path": "/compliance/texas/franchise-tax-calculator-and-rules",
        "state_slug": "texas",
        "state_code": "TX",
        "state_name": "Texas",
        "rule_slug": "franchise-tax-calculator-and-rules",
        "title": "Texas Franchise Tax Rules",
        "summary": "Draft summary.",
        "status": "draft",
        "source_gov_url": None,
        "source_content_hash": None,
        "structured_rules_json": {"revenue_threshold": 2470000},
        "faqs_json": [],
        "last_verified_at": None,
        "published_at": None,
        "updated_at": now,
    }
    client, mock_db = _make_detail_client(draft_row)

    resp = client.get(
        "/api/v1/compliance/pages/texas/franchise-tax-calculator-and-rules?include_drafts=true"
    )

    assert resp.status_code == 200
    assert resp.json()["status"] == "draft"
    sql_text = str(mock_db.execute.call_args.args[0])
    assert "AND cp.status = 'published'" not in sql_text

