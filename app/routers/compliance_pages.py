from __future__ import annotations

import json
import os
from datetime import datetime
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException, Path, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

DATABASE_URL = os.environ.get("DATABASE_URL", "")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is required")

engine = create_engine(DATABASE_URL, pool_pre_ping=True, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


router = APIRouter(prefix="/api/v1/compliance", tags=["compliance-pages"])


# ---------------------------------------------------------------------------
# Response Models
# ---------------------------------------------------------------------------
class CompliancePageSummaryOut(BaseModel):
    id: int
    url_path: str
    state_slug: str
    state_code: str
    state_name: str
    rule_slug: str
    title: str
    status: str
    published_at: datetime | None = None
    updated_at: datetime | None = None


class CompliancePagesListOut(BaseModel):
    total: int
    limit: int
    offset: int
    items: list[CompliancePageSummaryOut]


class FaqEntryOut(BaseModel):
    question: str
    answer: str


class CompliancePageDetailOut(BaseModel):
    id: int
    url_path: str
    state_slug: str
    state_code: str
    state_name: str
    rule_slug: str
    title: str
    summary: str
    status: str
    source_gov_url: str | None = None
    source_content_hash: str | None = None
    structured_rules_json: dict[str, Any] = Field(default_factory=dict)
    faqs: list[FaqEntryOut] = Field(default_factory=list)
    last_verified_at: datetime | None = None
    published_at: datetime | None = None
    updated_at: datetime | None = None


# ---------------------------------------------------------------------------
# JSONB Normalization Helpers
# ---------------------------------------------------------------------------
def _parse_json_obj(value: Any) -> dict[str, Any]:
    if isinstance(value, dict):
        return value
    if isinstance(value, str) and value.strip():
        try:
            parsed = json.loads(value)
            if isinstance(parsed, dict):
                return parsed
        except json.JSONDecodeError:
            pass
    return {}


def _parse_faqs(raw_faqs: Any, rules_dict: dict[str, Any]) -> list[FaqEntryOut]:
    candidate = raw_faqs
    if candidate is None and isinstance(rules_dict.get("faqs"), list):
        candidate = rules_dict["faqs"]

    if isinstance(candidate, str) and candidate.strip():
        try:
            candidate = json.loads(candidate)
        except json.JSONDecodeError:
            candidate = []

    if not isinstance(candidate, list):
        return []

    parsed_items: list[FaqEntryOut] = []
    for entry in candidate:
        if isinstance(entry, dict):
            q = str(entry.get("question") or "").strip()
            a = str(entry.get("answer") or "").strip()
            if q and a:
                parsed_items.append(FaqEntryOut(question=q, answer=a))
    return parsed_items


# ---------------------------------------------------------------------------
# 1. GET /api/v1/compliance/pages (Powers sitemap.ts & Indexers)
# ---------------------------------------------------------------------------
@router.get(
    "/pages",
    response_model=CompliancePagesListOut,
    status_code=status.HTTP_200_OK,
)
def list_compliance_pages(
    page_status: Literal["published", "draft", "archived"] | None = Query(
        default="published",
        alias="status",
        description="Filter by page publication status.",
    ),
    state_slug: str | None = Query(
        default=None,
        min_length=2,
        max_length=64,
        description="Optional jurisdiction slug filter (e.g. 'indiana').",
    ),
    limit: int = Query(default=500, ge=1, le=50000),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> CompliancePagesListOut:
    """List compliance pages with optional status and state filters for sitemaps and indexing."""
    conditions: list[str] = []
    params: dict[str, Any] = {
        "limit": limit,
        "offset": offset,
    }

    if page_status is not None:
        conditions.append("cp.status = :page_status")
        params["page_status"] = page_status

    if state_slug:
        conditions.append("j.slug = :state_slug")
        params["state_slug"] = state_slug.strip().lower()

    where_sql = f"WHERE {' AND '.join(conditions)}" if conditions else ""

    total = int(
        db.execute(
            text(
                f"""
                SELECT COUNT(*)
                FROM compliance_pages cp
                JOIN jurisdictions j ON j.id = cp.jurisdiction_id
                {where_sql}
                """
            ),
            params,
        ).scalar_one()
    )

    rows = (
        db.execute(
            text(
                f"""
                SELECT
                    cp.id,
                    cp.url_path,
                    j.slug AS state_slug,
                    j.code AS state_code,
                    j.name AS state_name,
                    cp.rule_slug,
                    cp.title,
                    cp.status,
                    cp.published_at,
                    cp.updated_at
                FROM compliance_pages cp
                JOIN jurisdictions j ON j.id = cp.jurisdiction_id
                {where_sql}
                ORDER BY j.name ASC, cp.rule_slug ASC, cp.id ASC
                LIMIT :limit OFFSET :offset
                """
            ),
            params,
        )
        .mappings()
        .all()
    )

    items = [
        CompliancePageSummaryOut(
            id=int(r["id"]),
            url_path=str(r["url_path"]),
            state_slug=str(r["state_slug"]),
            state_code=str(r["state_code"]),
            state_name=str(r["state_name"]),
            rule_slug=str(r["rule_slug"]),
            title=str(r["title"]),
            status=str(r["status"]),
            published_at=r["published_at"],
            updated_at=r["updated_at"],
        )
        for r in rows
    ]

    return CompliancePagesListOut(
        total=total,
        limit=limit,
        offset=offset,
        items=items,
    )



# ---------------------------------------------------------------------------
# 2. GET /api/v1/compliance/pages/{state}/{rule} (Powers Dynamic Rule Pages)
# ---------------------------------------------------------------------------
@router.get(
    "/pages/{state}/{rule}",
    response_model=CompliancePageDetailOut,
    status_code=status.HTTP_200_OK,
)
def get_compliance_page_by_state_and_rule(
    state: str = Path(..., min_length=2, max_length=64),
    rule: str = Path(..., min_length=2, max_length=128),
    include_drafts: bool = Query(
        default=False,
        description="Allow fetching non-published pages when true.",
    ),
    db: Session = Depends(get_db),
) -> CompliancePageDetailOut:
    """Fetch a single compliance rule page by jurisdiction slug and rule slug."""
    normalized_state = state.strip().lower()
    normalized_rule = rule.strip().lower()

    status_filter = "" if include_drafts else "AND cp.status = 'published'"

    row = (
        db.execute(
            text(
                f"""
                SELECT
                    cp.id,
                    cp.url_path,
                    j.slug AS state_slug,
                    j.code AS state_code,
                    j.name AS state_name,
                    cp.rule_slug,
                    cp.title,
                    cp.summary,
                    cp.status,
                    cp.source_gov_url,
                    cp.source_content_hash,
                    cp.structured_rules_json,
                    cp.faqs_json,
                    cp.last_verified_at,
                    cp.published_at,
                    cp.updated_at
                FROM compliance_pages cp
                JOIN jurisdictions j ON j.id = cp.jurisdiction_id
                WHERE j.slug = :state_slug
                  AND cp.rule_slug = :rule_slug
                  {status_filter}
                ORDER BY cp.id DESC
                LIMIT 1
                """
            ),
            {
                "state_slug": normalized_state,
                "rule_slug": normalized_rule,
            },
        )
        .mappings()
        .first()
    )

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Compliance rule '{normalized_rule}' not found for '{normalized_state}'.",
        )

    rules_dict = _parse_json_obj(row.get("structured_rules_json"))
    faqs_list = _parse_faqs(row.get("faqs_json"), rules_dict)

    return CompliancePageDetailOut(
        id=int(row["id"]),
        url_path=str(row["url_path"]),
        state_slug=str(row["state_slug"]),
        state_code=str(row["state_code"]),
        state_name=str(row["state_name"]),
        rule_slug=str(row["rule_slug"]),
        title=str(row["title"]),
        summary=str(row["summary"] or ""),
        status=str(row["status"]),
        source_gov_url=str(row["source_gov_url"]) if row.get("source_gov_url") else None,
        source_content_hash=(
            str(row["source_content_hash"]) if row.get("source_content_hash") else None
        ),
        structured_rules_json=rules_dict,
        faqs=faqs_list,
        last_verified_at=row.get("last_verified_at"),
        published_at=row.get("published_at"),
        updated_at=row.get("updated_at"),
    )

