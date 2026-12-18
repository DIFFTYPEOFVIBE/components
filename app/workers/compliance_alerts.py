from __future__ import annotations

import html
import logging
import os
from collections import defaultdict
from datetime import datetime, timezone
from typing import Any

import resend
from celery import shared_task
from dotenv import load_dotenv
from sqlalchemy import bindparam, create_engine, text
from sqlalchemy.orm import sessionmaker

load_dotenv()

logger = logging.getLogger(__name__)

DATABASE_URL = os.environ.get("DATABASE_URL", "")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is required")

RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "")
RESEND_FROM_EMAIL = os.environ.get("RESEND_FROM_EMAIL", "alerts@compliance.example.com")
SITE_URL = (os.environ.get("NEXT_PUBLIC_SITE_URL") or "https://compliance.example.com").rstrip("/")

engine = create_engine(DATABASE_URL, pool_pre_ping=True, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


def _render_alert_html(org_name: str, changes: list[dict[str, Any]]) -> str:
    rows_html: list[str] = []
    for ch in changes:
        state_name = html.escape(str(ch.get("state_name") or ""))
        state_code = html.escape(str(ch.get("state_code") or ""))
        title = html.escape(str(ch.get("page_title") or ch.get("rule_slug") or "Compliance Rule"))
        summary = html.escape(str(ch.get("change_summary") or "Statutory content hash changed."))
        url_path = str(ch.get("url_path") or "/compliance")
        full_url = f"{SITE_URL}{url_path if url_path.startswith('/') else '/' + url_path}"
        source_url = html.escape(str(ch.get("source_gov_url") or ""))

        source_link = (
            f' · <a href="{source_url}" style="color:#475569;">.gov source</a>'
            if source_url
            else ""
        )
        rows_html.append(
            f"""
            <li style="margin-bottom:14px;padding:12px;border:1px solid #e2e8f0;border-radius:8px;list-style:none;">
              <div style="font-size:12px;color:#475569;font-weight:600;">{state_name} ({state_code})</div>
              <div style="font-size:15px;font-weight:700;color:#0f172a;margin:4px 0;">
                <a href="{html.escape(full_url)}" style="color:#1d4ed8;text-decoration:none;">{title}</a>
              </div>
              <div style="font-size:13px;color:#334155;">{summary}{source_link}</div>
            </li>
            """
        )

    safe_org = html.escape(org_name or "Team")
    return f"""
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;">
      <h2 style="margin-bottom:8px;">Compliance Rule Change Alert</h2>
      <p style="font-size:14px;color:#475569;margin-top:0;">
        Hello {safe_org}, our automated statutory monitor detected
        <strong>{len(changes)}</strong> update(s) in jurisdictions you track:
      </p>
      <ul style="padding:0;margin:16px 0;">
        {''.join(rows_html)}
      </ul>
      <p style="font-size:12px;color:#64748b;">
        Manage monitored jurisdictions in your <a href="{SITE_URL}/compliance" style="color:#1d4ed8;">Compliance Directory</a>.
      </p>
    </div>
    """


def send_org_diff_alert_email(
    *,
    to_email: str,
    org_name: str,
    changes: list[dict[str, Any]],
) -> dict[str, Any]:
    """Send a grouped statutory change digest email via Resend."""
    if not RESEND_API_KEY:
        raise RuntimeError("RESEND_API_KEY environment variable is required to send alert emails")

    resend.api_key = RESEND_API_KEY
    subject = (
        f"[Compliance Alert] {len(changes)} statutory rule update(s) detected"
        if len(changes) > 1
        else f"[Compliance Alert] {changes[0].get('state_code', '')} rule update: {changes[0].get('page_title', 'Change detected')}"
    )

    return resend.Emails.send(
        {
            "from": RESEND_FROM_EMAIL,
            "to": [to_email],
            "subject": subject,
            "html": _render_alert_html(org_name, changes),
        }
    )


@shared_task(
    name="compliance.send_unnotified_diff_alerts",
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 3},
)
def send_unnotified_diff_alerts(self, batch_size: int = 100) -> dict[str, Any]:
    """
    Query unnotified compliance_rule_changes rows, email active subscribed
    organizations monitoring the affected jurisdictions via Resend, and
    stamp notified_at on processed change rows.
    """
    with SessionLocal() as db:
        unnotified_rows = (
            db.execute(
                text(
                    """
                    SELECT
                        rc.id AS change_id,
                        rc.compliance_page_id,
                        rc.change_summary,
                        rc.detected_at,
                        cp.jurisdiction_id,
                        cp.url_path,
                        cp.rule_slug,
                        cp.title AS page_title,
                        cp.source_gov_url,
                        j.code AS state_code,
                        j.name AS state_name
                    FROM compliance_rule_changes rc
                    JOIN compliance_pages cp ON cp.id = rc.compliance_page_id
                    JOIN jurisdictions j ON j.id = cp.jurisdiction_id
                    WHERE rc.notified_at IS NULL
                    ORDER BY rc.detected_at ASC, rc.id ASC
                    LIMIT :batch_size
                    """
                ),
                {"batch_size": batch_size},
            )
            .mappings()
            .all()
        )

        if not unnotified_rows:
            return {"status": "empty", "changes_processed": 0, "emails_sent": 0}

        jurisdiction_ids = sorted({int(r["jurisdiction_id"]) for r in unnotified_rows})

        subscribers = (
            db.execute(
                text(
                    """
                    SELECT DISTINCT
                        o.id AS org_id,
                        o.name AS org_name,
                        o.billing_email AS email,
                        jm.jurisdiction_id
                    FROM organizations o
                    JOIN org_entitlements oe ON oe.org_id = o.id
                    JOIN entity_jurisdiction_monitors jm ON jm.org_id = o.id
                    WHERE oe.subscription_status IN ('active', 'trialing')
                      AND oe.plan_tier IN ('starter', 'growth', 'agency')
                      AND o.billing_email IS NOT NULL
                      AND jm.jurisdiction_id IN :jurisdiction_ids
                    """
                ).bindparams(bindparam("jurisdiction_ids", expanding=True)),
                {"jurisdiction_ids": jurisdiction_ids},
            )
            .mappings()
            .all()
        )

        # Group changes per (org_id, email, org_name)
        changes_by_jurisdiction: dict[int, list[dict[str, Any]]] = defaultdict(list)
        for row in unnotified_rows:
            changes_by_jurisdiction[int(row["jurisdiction_id"])].append(dict(row))

        org_digests: dict[tuple[str, str, str], dict[int, dict[str, Any]]] = defaultdict(dict)
        for sub in subscribers:
            org_key = (str(sub["org_id"]), str(sub["email"]), str(sub["org_name"] or ""))
            for ch in changes_by_jurisdiction.get(int(sub["jurisdiction_id"]), []):
                org_digests[org_key][int(ch["change_id"])] = ch

        emails_sent = 0
        failed_orgs: list[str] = []
        for (org_id, email, org_name), changes_map in org_digests.items():
            ordered_changes = sorted(
                changes_map.values(),
                key=lambda item: int(item["change_id"]),
            )
            try:
                send_org_diff_alert_email(
                    to_email=email,
                    org_name=org_name,
                    changes=ordered_changes,
                )
                emails_sent += 1
            except Exception as exc:
                logger.exception("Failed to send compliance alert email to org_id=%s: %s", org_id, exc)
                failed_orgs.append(org_id)

        # Only mark notified_at if no subscriber delivery failed
        if not failed_orgs:
            change_ids = [int(r["change_id"]) for r in unnotified_rows]
            now_utc = datetime.now(timezone.utc)
            db.execute(
                text(
                    """
                    UPDATE compliance_rule_changes
                    SET notified_at = :notified_at
                    WHERE id IN :change_ids
                    """
                ).bindparams(bindparam("change_ids", expanding=True)),
                {"notified_at": now_utc, "change_ids": change_ids},
            )
            db.commit()
            return {
                "status": "notified",
                "changes_processed": len(change_ids),
                "emails_sent": emails_sent,
            }

        return {
            "status": "partial_failure",
            "changes_processed": 0,
            "emails_sent": emails_sent,
            "failed_orgs": failed_orgs,
        }

