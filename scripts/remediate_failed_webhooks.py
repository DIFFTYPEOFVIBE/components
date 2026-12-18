#!/usr/bin/env python3
"""
CLI script to preview and remediate failed Stripe webhook deliveries.
Removes failed entries from stripe_webhook_events so Stripe automatic retries
or manual dashboard resends can be accepted without hitting duplicate guards.
"""

from __future__ import annotations

import argparse
from datetime import datetime, timedelta, timezone
import json
import logging
import os
import sys
import urllib.request

from dotenv import load_dotenv
from sqlalchemy import create_engine, text

load_dotenv()

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("webhook-remediation")

DATABASE_URL = os.environ.get("DATABASE_URL", "")


def preview_failed_webhooks(engine, hours: int = 24) -> list[dict]:
    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    query = text(
        """
        SELECT event_id, org_id, event_type, error_detail, received_at
        FROM stripe_webhook_events
        WHERE status = 'failed'
          AND event_type LIKE 'customer.subscription.%'
          AND received_at >= :cutoff
        ORDER BY received_at DESC;
        """
    )
    try:
        with engine.connect() as conn:
            rows = conn.execute(query, {"cutoff": cutoff}).mappings().all()
        return [dict(r) for r in rows]
    except Exception as exc:
        if "no such table" in str(exc).lower() or "does not exist" in str(exc).lower():
            logger.warning("Table 'stripe_webhook_events' does not exist in target database.")
            return []
        raise


def remediate_failed_webhooks(engine, event_id: str | None = None, hours: int = 24) -> int:
    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    if event_id:
        delete_query = text(
            """
            DELETE FROM stripe_webhook_events
            WHERE event_id = :event_id
              AND status = 'failed'
            RETURNING event_id;
            """
        )
        params = {"event_id": event_id}
    else:
        delete_query = text(
            """
            DELETE FROM stripe_webhook_events
            WHERE status = 'failed'
              AND event_type LIKE 'customer.subscription.%'
              AND received_at >= :cutoff
            RETURNING event_id;
            """
        )
        params = {"cutoff": cutoff}

    try:
        with engine.begin() as conn:
            result = conn.execute(delete_query, params)
            deleted_count = len(result.all()) if hasattr(result, "all") else result.rowcount
        return deleted_count
    except Exception as exc:
        if "no such table" in str(exc).lower() or "does not exist" in str(exc).lower():
            logger.warning("Table 'stripe_webhook_events' does not exist in target database.")
            return 0
        raise


def quarantine_failed_webhooks(engine, event_id: str | None = None, hours: int = 24) -> int:
    """
    Quarantine failed event(s) by transitioning status to 'duplicate' and annotating error_detail.
    Future Stripe retries will be treated as idempotent duplicates and skipped.
    """
    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(hours=hours)

    if event_id:
        update_query = text(
            """
            UPDATE stripe_webhook_events
            SET
                status = 'duplicate',
                error_detail = COALESCE(error_detail, '') || ' | quarantined_manually',
                processed_at = :now
            WHERE status = 'failed'
              AND event_id = :event_id
            RETURNING event_id;
            """
        )
        params = {"event_id": event_id, "now": now}
    else:
        update_query = text(
            """
            UPDATE stripe_webhook_events
            SET
                status = 'duplicate',
                error_detail = COALESCE(error_detail, '') || ' | quarantined_manually',
                processed_at = :now
            WHERE status = 'failed'
              AND event_type LIKE 'customer.subscription.%'
              AND received_at >= :cutoff
            RETURNING event_id;
            """
        )
        params = {"cutoff": cutoff, "now": now}

    try:
        with engine.begin() as conn:
            result = conn.execute(update_query, params)
            updated_count = len(result.all()) if hasattr(result, "all") else result.rowcount
        return updated_count
    except Exception as exc:
        if "no such table" in str(exc).lower() or "does not exist" in str(exc).lower():
            logger.warning("Table 'stripe_webhook_events' does not exist in target database.")
            return 0
        raise

def unlock_stale_webhook(engine, event_id: str) -> int:
    """
    Unlocks an 'ignored_stale' event for manual replay by transitioning its status
    to 'failed' and annotating error_detail = 'unlocked_for_manual_replay'.
    """
    now = datetime.now(timezone.utc)
    query = text(
        """
        UPDATE stripe_webhook_events
        SET
            status = 'failed',
            error_detail = 'unlocked_for_manual_replay',
            processed_at = :now
        WHERE event_id = :event_id
          AND status = 'ignored_stale'
        RETURNING event_id;
        """
    )
    try:
        with engine.begin() as conn:
            result = conn.execute(query, {"event_id": event_id, "now": now})
            count = len(result.all()) if hasattr(result, "all") else result.rowcount
        return count
    except Exception as exc:
        if "no such table" in str(exc).lower() or "does not exist" in str(exc).lower():
            logger.warning("Table 'stripe_webhook_events' does not exist in target database.")
            return 0
        raise

def clear_superseded_webhook(
    engine,
    event_id: str,
    reason: str = "manually cleared: superseded by newer entitlement state",
) -> int:
    """
    Clears a failed event whose payload has been superseded by a newer entitlement state
    by transitioning its status to 'ignored_stale'.
    """
    now = datetime.now(timezone.utc)
    query = text(
        """
        UPDATE stripe_webhook_events
        SET status = 'ignored_stale',
            error_detail = :reason,
            processed_at = :now
        WHERE event_id = :event_id
          AND status = 'failed'
        RETURNING event_id;
        """
    )
    try:
        with engine.begin() as conn:
            result = conn.execute(query, {"event_id": event_id, "reason": reason, "now": now})
            count = len(result.all()) if hasattr(result, "all") else result.rowcount
        return count
    except Exception as exc:
        if "no such table" in str(exc).lower() or "does not exist" in str(exc).lower():
            logger.warning("Table 'stripe_webhook_events' does not exist in target database.")
            return 0
        raise

def check_org_entitlement_sync(engine, org_id: str) -> dict[str, Any] | None:
    """
    Inspects entitlement watermark synchronization against max processed webhook timestamp.
    """
    query = text(
        """
        SELECT e.org_id,
               e.plan_tier,
               e.subscription_status,
               e.last_event_created,
               e.last_event_id,
               MAX(w.event_created) AS max_processed_event_created
        FROM org_entitlements e
        LEFT JOIN stripe_webhook_events w
          ON w.org_id = e.org_id AND w.status = 'processed'
        WHERE e.org_id = :org_id
        GROUP BY e.org_id, e.plan_tier, e.subscription_status, e.last_event_created, e.last_event_id;
        """
    )
    try:
        with engine.connect() as conn:
            row = conn.execute(query, {"org_id": org_id}).mappings().first()
            if not row:
                return None
            res = dict(row)
            last_created = res.get("last_event_created") or 0
            max_processed = res.get("max_processed_event_created")
            res["is_synchronized"] = (max_processed is None) or (last_created >= max_processed)
            res["lag"] = (max_processed - last_created) if (max_processed and max_processed > last_created) else 0
            return res
    except Exception as exc:
        if "no such table" in str(exc).lower() or "does not exist" in str(exc).lower():
            logger.warning("Target table does not exist in database.")
            return None
        raise

def find_active_tenant_failures(engine) -> list[dict[str, Any]]:
    """
    Finds failed events belonging to organizations that have successfully processed events,
    classifying them as either 'superseded' (safe to dismiss) or 'head_failure' (needs replay).
    """
    query = text(
        """
        SELECT f.org_id,
               f.event_id,
               f.event_type,
               f.event_created,
               f.created_at,
               f.error_detail,
               m.max_processed_event_created,
               CASE
                 WHEN f.event_created < m.max_processed_event_created THEN 'superseded'
                 ELSE 'head_failure'
               END AS triage_action
        FROM stripe_webhook_events f
        JOIN (
            SELECT org_id, MAX(event_created) AS max_processed_event_created
            FROM stripe_webhook_events
            WHERE status = 'processed' AND org_id IS NOT NULL
            GROUP BY org_id
        ) m ON m.org_id = f.org_id
        WHERE f.status = 'failed'
        ORDER BY f.event_created DESC;
        """
    )
    try:
        with engine.connect() as conn:
            rows = conn.execute(query).mappings().all()
            return [dict(r) for r in rows]
    except Exception as exc:
        if "no such table" in str(exc).lower() or "does not exist" in str(exc).lower():
            logger.warning("Target table does not exist in database.")
            return []
        raise

def find_replay_candidates(engine, hours: int = 72) -> list[dict[str, Any]]:
    """
    Evaluates failed and duplicate webhook events over the lookback window
    against subsequent processed events to classify them into actionable replay decisions:
      - replay_candidate: failed event with no newer or equal processed event (must retry)
      - verify_prior_processed: duplicate event without newer or equal processed event
      - inspect_missing_org: duplicate event missing org_id
      - skip_superseded: newer or equal processed event exists (safe to skip/dismiss)
    """
    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    query = text(
        """
        WITH latest_org_entitlement AS (
            SELECT
                org_id,
                COALESCE(last_event_created, 0) AS current_event_created
            FROM org_entitlements
        ),
        candidate_events AS (
            SELECT
                w.event_id,
                w.event_type,
                w.org_id,
                w.status,
                w.event_created,
                w.created_at,
                SUBSTR(COALESCE(w.error_detail, ''), 1, 240) AS error_preview,
                COALESCE(e.current_event_created, 0) AS current_entitlement_created,
                EXISTS (
                    SELECT 1
                    FROM stripe_webhook_events p
                    WHERE p.org_id = w.org_id
                      AND p.event_type = w.event_type
                      AND p.status = 'processed'
                      AND p.event_created >= w.event_created
                ) AS has_newer_or_equal_processed
            FROM stripe_webhook_events w
            LEFT JOIN latest_org_entitlement e
              ON e.org_id = w.org_id
            WHERE w.status IN ('failed', 'duplicate')
              AND w.created_at >= :cutoff
        )
        SELECT
            event_id,
            event_type,
            org_id,
            status,
            event_created,
            current_entitlement_created,
            created_at,
            error_preview,
            CASE
                WHEN status = 'failed' AND NOT has_newer_or_equal_processed THEN 'replay_candidate'
                WHEN status = 'duplicate' AND org_id IS NULL THEN 'inspect_missing_org'
                WHEN status = 'duplicate' AND NOT has_newer_or_equal_processed THEN 'verify_prior_processed'
                ELSE 'skip_superseded'
            END AS replay_action
        FROM candidate_events
        ORDER BY
            CASE
                WHEN status = 'failed' AND NOT has_newer_or_equal_processed THEN 1
                WHEN status = 'duplicate' AND NOT has_newer_or_equal_processed THEN 2
                ELSE 3
            END,
            event_created ASC,
            created_at ASC;
        """
    )
    try:
        with engine.connect() as conn:
            rows = conn.execute(query, {"cutoff": cutoff}).mappings().all()
            return [dict(r) for r in rows]
    except Exception as exc:
        if "no such table" in str(exc).lower() or "does not exist" in str(exc).lower():
            logger.warning("Target table does not exist in database.")
            return []
        raise





def find_lagging_organizations(engine, limit: int = 20) -> list[dict[str, Any]]:
    """
    Fleet-wide audit query finding any organizations whose entitlement watermark lags
    behind the latest processed webhook in stripe_webhook_events.
    """
    is_postgres = "postgres" in getattr(engine.dialect, "name", "").lower()
    if is_postgres:
        query = text(
            """
            WITH latest_processed_events AS (
                SELECT DISTINCT ON (org_id)
                    org_id,
                    event_id AS latest_processed_event_id,
                    event_type AS latest_processed_event_type,
                    event_created AS latest_processed_event_created,
                    created_at AS latest_processed_at
                FROM stripe_webhook_events
                WHERE org_id IS NOT NULL
                  AND status = 'processed'
                ORDER BY org_id, event_created DESC, created_at DESC, event_id DESC
            )
            SELECT
                e.org_id,
                e.plan_tier,
                e.subscription_status,
                COALESCE(e.last_event_created, 0) AS entitlement_event_created,
                e.last_event_id AS entitlement_event_id,
                lpe.latest_processed_event_created,
                lpe.latest_processed_event_id,
                lpe.latest_processed_event_type,
                (lpe.latest_processed_event_created - COALESCE(e.last_event_created, 0)) AS lag_seconds,
                lpe.latest_processed_at,
                e.updated_at AS entitlement_updated_at
            FROM org_entitlements e
            JOIN latest_processed_events lpe
              ON lpe.org_id = e.org_id
            WHERE COALESCE(e.last_event_created, 0) < lpe.latest_processed_event_created
               OR (
                    COALESCE(e.last_event_created, 0) = lpe.latest_processed_event_created
                    AND e.last_event_id IS DISTINCT FROM lpe.latest_processed_event_id
                  )
            ORDER BY lag_seconds DESC, lpe.latest_processed_at DESC
            LIMIT :limit;
            """
        )
    else:
        # SQLite compatible cross-dialect query
        query = text(
            """
            SELECT
                e.org_id,
                e.plan_tier,
                e.subscription_status,
                COALESCE(e.last_event_created, 0) AS entitlement_event_created,
                e.last_event_id AS entitlement_event_id,
                MAX(w.event_created) AS latest_processed_event_created,
                (SELECT w2.event_id FROM stripe_webhook_events w2 WHERE w2.org_id = e.org_id AND w2.status = 'processed' ORDER BY w2.event_created DESC, w2.processed_at DESC LIMIT 1) AS latest_processed_event_id,
                (SELECT w3.event_type FROM stripe_webhook_events w3 WHERE w3.org_id = e.org_id AND w3.status = 'processed' ORDER BY w3.event_created DESC, w3.processed_at DESC LIMIT 1) AS latest_processed_event_type,
                (MAX(w.event_created) - COALESCE(e.last_event_created, 0)) AS lag_seconds,
                MAX(w.processed_at) AS latest_processed_at,
                e.updated_at AS entitlement_updated_at
            FROM org_entitlements e
            JOIN stripe_webhook_events w
              ON w.org_id = e.org_id AND w.status = 'processed'
            GROUP BY e.org_id, e.plan_tier, e.subscription_status, e.last_event_created, e.last_event_id
            HAVING COALESCE(e.last_event_created, 0) < MAX(w.event_created)
                OR (
                    COALESCE(e.last_event_created, 0) = MAX(w.event_created)
                    AND e.last_event_id != (SELECT w4.event_id FROM stripe_webhook_events w4 WHERE w4.org_id = e.org_id AND w4.status = 'processed' ORDER BY w4.event_created DESC, w4.processed_at DESC LIMIT 1)
                )
            ORDER BY lag_seconds DESC
            LIMIT :limit;
            """
        )

    try:
        with engine.connect() as conn:
            rows = conn.execute(query, {"limit": limit}).mappings().all()
            return [dict(r) for r in rows]
    except Exception as exc:
        if "no such table" in str(exc).lower() or "does not exist" in str(exc).lower():
            logger.warning("Target table does not exist in database.")
            return []
        raise








def check_webhook_health(engine, hours: float = 1.0) -> tuple[int, list[str]]:
    """
    Synthetic probe checking for unresolved failed webhook deliveries in the last N hours.
    Returns (failed_count, sample_event_ids).
    """
    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    query = text(
        """
        SELECT event_id
        FROM stripe_webhook_events
        WHERE status = 'failed'
          AND received_at >= :cutoff
        ORDER BY received_at DESC
        LIMIT 10;
        """
    )
    try:
        with engine.connect() as conn:
            rows = conn.execute(query, {"cutoff": cutoff}).scalars().all()
        return len(rows), list(rows)
    except Exception as exc:
        if "no such table" in str(exc).lower() or "does not exist" in str(exc).lower():
            logger.warning("Table 'stripe_webhook_events' does not exist in target database.")
            return 0, []
        raise

def get_webhook_metrics(engine, hours: float = 1.0) -> dict[str, int]:
    """
    Returns metrics dict with is_unhealthy (0 or 1) and failed count over the lookback window.
    """
    cutoff = datetime.now(timezone.utc) - timedelta(hours=hours)
    query = text(
        """
        SELECT
            CASE WHEN COUNT(*) = 0 THEN 0 ELSE 1 END AS is_unhealthy,
            COUNT(*) AS failed_last_1h
        FROM stripe_webhook_events
        WHERE status = 'failed'
          AND received_at >= :cutoff;
        """
    )
    try:
        with engine.connect() as conn:
            row = conn.execute(query, {"cutoff": cutoff}).mappings().first()
            if row:
                return {"is_unhealthy": int(row["is_unhealthy"]), "failed_last_1h": int(row["failed_last_1h"])}
        return {"is_unhealthy": 0, "failed_last_1h": 0}
    except Exception as exc:
        if "no such table" in str(exc).lower() or "does not exist" in str(exc).lower():
            logger.warning("Table 'stripe_webhook_events' does not exist in target database.")
            return {"is_unhealthy": 0, "failed_last_1h": 0}
        raise




def dispatch_health_alert(
    webhook_url: str,
    failed_events: list[dict],
    timeout_sec: int = 10,
    hours: float = 1.0,
    slack_format: str | None = None,
) -> bool:
    """
    Dispatches a structured JSON health alert (Slack Block Kit or text) to the provided webhook URL.
    """
    fmt = (slack_format or os.environ.get("SLACK_ALERT_FORMAT", "blocks")).strip().lower()
    repo = os.environ.get("GITHUB_REPOSITORY", "")
    run_id = os.environ.get("GITHUB_RUN_ID", "")
    server_url = os.environ.get("GITHUB_SERVER_URL", "https://github.com")
    run_url = f"{server_url}/{repo}/actions/runs/{run_id}" if (repo and run_id) else ""

    count = len(failed_events)
    event_ids_inline = ", ".join(f"`{r.get('event_id')}`" for r in failed_events) if failed_events else "_none_"
    summary_text = f":rotating_light: *STRIPE_WEBHOOK_HEALTH_FAIL* — {count} failed event(s) in the last {hours}h"

    if fmt == "text":
        lines = [
            f"STRIPE_WEBHOOK_HEALTH_FAIL ({hours}h, count={count})",
            "event_ids: " + (", ".join(str(r.get("event_id")) for r in failed_events) if failed_events else "none"),
        ]
        for r in failed_events[:10]:
            lines.append(f"- {r.get('event_id')} | org={r.get('org_id') or '-'} | {r.get('event_type')} | {r.get('error_detail') or 'no detail'}")
        if run_url:
            lines.append(f"run: {run_url}")
        payload = {"text": "\n".join(lines)}
    else:
        detail_lines = [
            f"• `{r.get('event_id')}` — `{r.get('event_type')}` (org: `{r.get('org_id') or '-'}`)"
            + (f" — {str(r.get('error_detail'))[:120]}" if r.get("error_detail") else "")
            for r in failed_events[:10]
        ]
        blocks = [
            {
                "type": "header",
                "text": {"type": "plain_text", "text": f"Stripe Webhook Health Alert ({hours}h)", "emoji": True},
            },
            {
                "type": "section",
                "text": {
                    "type": "mrkdwn",
                    "text": f"{summary_text}\n*Failed IDs:* {event_ids_inline}",
                },
            },
        ]
        if detail_lines:
            blocks.append({
                "type": "section",
                "text": {"type": "mrkdwn", "text": "\n".join(detail_lines)},
            })
        context_elements = [{"type": "mrkdwn", "text": "Table: `stripe_webhook_events` (`status = 'failed'`)"}]
        if run_url:
            context_elements.append({"type": "mrkdwn", "text": f"<{run_url}|View CI Run>"})
        blocks.append({"type": "context", "elements": context_elements})
        payload = {"text": summary_text, "blocks": blocks}

    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        webhook_url,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            return 200 <= resp.status < 300
    except Exception as exc:
        logger.error("Failed to dispatch alert webhook to %s: %s", webhook_url, exc)
        return False





def reconcile_org_entitlements(engine, org_id: str | None = None) -> list[dict]:
    """
    Reconciles org_entitlements last_event_created and last_event_id with the latest
    processed event in stripe_webhook_events if org_entitlements is lagging behind.
    """
    now = datetime.now(timezone.utc)
    is_postgres = "postgres" in getattr(engine.dialect, "name", "").lower()

    if is_postgres:
        reconcile_query = text(
            """
            WITH latest_processed AS (
                SELECT DISTINCT ON (org_id)
                    org_id,
                    event_id,
                    event_created
                FROM stripe_webhook_events
                WHERE (:org_id IS NULL OR org_id = :org_id)
                  AND status = 'processed'
                  AND event_type LIKE 'customer.subscription.%'
                ORDER BY org_id, event_created DESC, processed_at DESC
            )
            UPDATE org_entitlements oe
            SET
                last_event_created = lp.event_created,
                last_event_id = lp.event_id,
                updated_at = :now
            FROM latest_processed lp
            WHERE oe.org_id = lp.org_id
              AND oe.last_event_created < lp.event_created
            RETURNING oe.org_id, oe.plan_tier, oe.subscription_status, oe.last_event_created, oe.last_event_id;
            """
        )
        params = {"org_id": org_id, "now": now}
    else:
        reconcile_query = text(
            """
            UPDATE org_entitlements
            SET
                last_event_created = (
                    SELECT MAX(swe.event_created)
                    FROM stripe_webhook_events swe
                    WHERE swe.org_id = org_entitlements.org_id
                      AND swe.status = 'processed'
                      AND swe.event_type LIKE 'customer.subscription.%'
                ),
                last_event_id = (
                    SELECT swe.event_id
                    FROM stripe_webhook_events swe
                    WHERE swe.org_id = org_entitlements.org_id
                      AND swe.status = 'processed'
                      AND swe.event_type LIKE 'customer.subscription.%'
                    ORDER BY swe.event_created DESC, swe.processed_at DESC LIMIT 1
                ),
                updated_at = :now
            WHERE (:org_id IS NULL OR org_id = :org_id)
              AND last_event_created < (
                    SELECT MAX(swe2.event_created)
                    FROM stripe_webhook_events swe2
                    WHERE swe2.org_id = org_entitlements.org_id
                      AND swe2.status = 'processed'
                      AND swe2.event_type LIKE 'customer.subscription.%'
              )
            RETURNING org_id, plan_tier, subscription_status, last_event_created, last_event_id;
            """
        )
        params = {"org_id": org_id, "now": now}

    try:
        with engine.begin() as conn:
            result = conn.execute(reconcile_query, params)
            rows = result.mappings().all()
        return [dict(r) for r in rows]
    except Exception as exc:
        if "no such table" in str(exc).lower() or "does not exist" in str(exc).lower():
            logger.warning("Target table does not exist in database.")
            return []
        raise




def main():
    parser = argparse.ArgumentParser(
        description="Preview, remediate, quarantine, or reconcile Stripe webhook deliveries and org entitlements."
    )
    parser.add_argument("--hours", type=int, default=24, help="Lookback window in hours (default: 24)")
    parser.add_argument("--event-id", type=str, default=None, help="Target a specific Stripe event ID")
    parser.add_argument("--org-id", type=str, default=None, help="Target a specific organization ID")
    parser.add_argument("--apply", action="store_true", help="Execute deletion to allow Stripe replay (default is dry-run)")
    parser.add_argument(
        "--quarantine",
        action="store_true",
        help="Mark failed event(s) as 'duplicate' with quarantine audit trail to permanently silence retries",
    )
    parser.add_argument(
        "--reconcile",
        action="store_true",
        help="Reconcile org_entitlements high-water mark timestamp from stripe_webhook_events",
    )
    parser.add_argument(
        "--unlock-stale",
        action="store_true",
        help="Unlock an 'ignored_stale' event for manual replay (requires --event-id)",
    )
    parser.add_argument(
        "--clear-superseded",
        action="store_true",
        help="Mark a failed event as 'ignored_stale' (superseded by newer state, requires --event-id)",
    )
    parser.add_argument(
        "--triage-active",
        action="store_true",
        help="Inspect failed events belonging to active organizations with processed events",
    )
    parser.add_argument(
        "--triage-replays",
        action="store_true",
        help="Classify failed/duplicate events into actionable replay candidates over lookback window",
    )
    parser.add_argument(
        "--check-sync",
        action="store_true",
        help="Check watermark synchronization between org_entitlements and stripe_webhook_events (requires --org-id)",
    )
    parser.add_argument(
        "--check-health",
        action="store_true",
        help="Run health check asserting no unresolved failed webhook events in lookback window",
    )
    parser.add_argument(
        "--metrics",
        action="store_true",
        help="Output metrics (is_unhealthy, failed_last_1h) for monitoring systems and Grafana",
    )
    parser.add_argument(
        "--alert-webhook-url",
        type=str,
        default=os.environ.get("STRIPE_ALERT_WEBHOOK_URL", ""),
        help="Optional webhook URL to post structured alerts when health check fails (or STRIPE_ALERT_WEBHOOK_URL env)",
    )
    args = parser.parse_args()

    if not DATABASE_URL:
        logger.error("DATABASE_URL environment variable is required")
        sys.exit(1)


    engine = create_engine(DATABASE_URL, pool_pre_ping=True)

    if args.metrics:
        metrics = get_webhook_metrics(engine, hours=args.hours)
        print(f"is_unhealthy: {metrics['is_unhealthy']}")
        print(f"failed_last_{args.hours}h: {metrics['failed_last_1h']}")
        return

    if args.check_health:
        count, sample_ids = check_webhook_health(engine, hours=args.hours)
        if count > 0:
            logger.error(
                "STRIPE_WEBHOOK_HEALTH_FAIL: %d unresolved failed webhook event(s) in the last %d hour(s) (sample: %s)",
                count,
                args.hours,
                ", ".join(sample_ids) if sample_ids else "none",
            )
            if args.alert_webhook_url:
                failed_events = preview_failed_webhooks(engine, hours=args.hours)
                dispatched = dispatch_health_alert(
                    args.alert_webhook_url,
                    failed_events=failed_events,
                    hours=args.hours,
                )
                if dispatched:
                    logger.info("Successfully dispatched health alert to %s", args.alert_webhook_url)
            sys.exit(1)
        else:
            logger.info("STRIPE_WEBHOOK_HEALTH_OK: 0 failed webhook event(s) in the last %d hour(s).", args.hours)
            return

    if args.unlock_stale:
        if not args.event_id:
            logger.error("--event-id is required when using --unlock-stale")
            sys.exit(1)
        count = unlock_stale_webhook(engine, event_id=args.event_id)
        if count > 0:
            logger.info("Successfully unlocked stale event '%s' -> transitioned to 'failed' for replay.", args.event_id)
        else:
            logger.warning("No 'ignored_stale' event found matching event_id '%s'.", args.event_id)
        return
    if args.clear_superseded:
        if not args.event_id:
            logger.error("--event-id is required when using --clear-superseded")
            sys.exit(1)
        count = clear_superseded_webhook(engine, event_id=args.event_id)
        if count > 0:
            logger.info("Successfully marked event '%s' as 'ignored_stale' (manually cleared: superseded).", args.event_id)
        else:
            logger.warning("No 'failed' event found matching event_id '%s'.", args.event_id)
        return
    if args.triage_active:
        active_failures = find_active_tenant_failures(engine)
        logger.info("Found %d failed event(s) across active tenant organizations.", len(active_failures))
        if active_failures:
            print(f"\n{'ORG ID':<16} | {'EVENT ID':<22} | {'TYPE':<30} | {'CREATED':<12} | {'MAX PROCESSED':<14} | {'ACTION'}")
            print("-" * 110)
            for r in active_failures:
                print(f"{r['org_id']:<16} | {r['event_id']:<22} | {r['event_type']:<30} | {r['event_created']:<12} | {r['max_processed_event_created']:<14} | {r['triage_action'].upper()}")
                if r.get("error_detail"):
                    print(f"  └─ Error: {r['error_detail'][:100]}")
            print("-" * 110)
            print("Guide:")
            print("  • SUPERSEDED: Safe to clear via 'python scripts/remediate_failed_webhooks.py --event-id <id> --clear-superseded'")
            print("  • HEAD_FAILURE: Needs replay via 'python scripts/remediate_failed_webhooks.py --event-id <id> --apply'")
        return

    if args.triage_replays:
        candidates = find_replay_candidates(engine, hours=args.hours)
        logger.info("Found %d candidate event(s) across the last %d hours.", len(candidates), args.hours)
        if candidates:
            print(f"\n{'EVENT ID':<22} | {'TYPE':<28} | {'ORG ID':<14} | {'STATUS':<10} | {'CREATED':<12} | {'ENTITLEMENT':<12} | {'REPLAY ACTION'}")
            print("-" * 120)
            for r in candidates:
                org = r["org_id"] or "<null>"
                print(f"{r['event_id']:<22} | {r['event_type']:<28} | {org:<14} | {r['status']:<10} | {r['event_created']:<12} | {r['current_entitlement_created']:<12} | {r['replay_action'].upper()}")
                if r.get("error_preview"):
                    print(f"  └─ Error: {r['error_preview'][:100]}")
            print("-" * 120)
            print("Action Playbook:")
            print("  • REPLAY_CANDIDATE:        Run 'python scripts/remediate_failed_webhooks.py --event-id <id> --apply' to delete and trigger Stripe replay.")
            print("  • VERIFY_PRIOR_PROCESSED:  Inspect if an earlier event or rollback caused a duplicate flag without updating the high-water mark.")
            print("  • INSPECT_MISSING_ORG:     Investigate missing organization mapping or unlinked customer in Stripe payload metadata.")
            print("  • SKIP_SUPERSEDED:         A newer or equal event was already processed. Safe to run --clear-superseded.")
        return



    if args.check_sync:
        if args.org_id:
            sync_info = check_org_entitlement_sync(engine, org_id=args.org_id)
            if not sync_info:
                logger.warning("No entitlement record found for org '%s'.", args.org_id)
                return

            print(f"\nENTITLEMENT SYNCHRONIZATION STATUS: {args.org_id}")
            print("-" * 70)
            print(f"Plan Tier:                    {sync_info['plan_tier']}")
            print(f"Subscription Status:          {sync_info['subscription_status']}")
            print(f"Recorded last_event_created:  {sync_info['last_event_created']} ({sync_info['last_event_id'] or 'none'})")
            print(f"Max Processed in Ledger:      {sync_info['max_processed_event_created'] or 'none'}")
            if sync_info["is_synchronized"]:
                print(f"Status:                       SYNCHRONIZED (Lag: 0s)")
            else:
                print(f"Status:                       LAGGING BEHIND (Lag: {sync_info['lag']}s)")
                print(f"Action:                       Run with --org-id {args.org_id} --reconcile to advance watermark.")
            print("-" * 70)
            return

        # Fleet-wide audit query across all organizations
        lagging_orgs = find_lagging_organizations(engine)
        logger.info("Fleet audit complete. Found %d lagging organization(s).", len(lagging_orgs))
        if lagging_orgs:
            print(f"\n{'ORG ID':<18} | {'TIER':<10} | {'STATUS':<10} | {'WATERMARK':<12} | {'LEDGER MAX':<12} | {'LAG (s)':<10} | {'LATEST EVENT ID'}")
            print("-" * 105)
            for r in lagging_orgs:
                print(f"{r['org_id']:<18} | {r['plan_tier']:<10} | {r['subscription_status']:<10} | {r['entitlement_event_created']:<12} | {r['latest_processed_event_created']:<12} | {r['lag_seconds']:<10} | {r['latest_processed_event_id']}")
            print("-" * 105)
            logger.info("Run 'python scripts/remediate_failed_webhooks.py --reconcile' to synchronize all lagging organizations.")
        else:
            logger.info("All organizations are perfectly synchronized with the webhook ledger.")
        return





    if args.reconcile:
        reconciled = reconcile_org_entitlements(engine, org_id=args.org_id)
        logger.info("Reconciliation complete. Updated %d lagging organization entitlement(s).", len(reconciled))
        for row in reconciled:
            logger.info("  -> Org: %s | Plan: %s | Status: %s | last_event_created: %s",
                        row["org_id"], row.get("plan_tier"), row.get("subscription_status"), row.get("last_event_created"))
        return

    if args.quarantine:
        count = quarantine_failed_webhooks(engine, event_id=args.event_id, hours=args.hours)
        target_desc = f"event '{args.event_id}'" if args.event_id else f"failed events in last {args.hours} hour(s)"
        logger.info("Successfully quarantined %d record(s) for %s.", count, target_desc)
        return

    failed_events = preview_failed_webhooks(engine, hours=args.hours)
    if args.event_id:
        failed_events = [e for e in failed_events if e["event_id"] == args.event_id]

    logger.info("Found %d failed subscription event(s) in the last %d hour(s).", len(failed_events), args.hours)

    if failed_events:
        print(f"\n{'EVENT ID':<24} | {'ORG ID':<16} | {'EVENT TYPE':<32} | {'RECEIVED AT'}")
        print("-" * 100)
        for e in failed_events:
            print(f"{e['event_id']:<24} | {str(e.get('org_id') or 'N/A'):<16} | {e['event_type']:<32} | {e['received_at']}")
            if e.get("error_detail"):
                print(f"  └─ Error: {e['error_detail'][:120]}")
        print("-" * 100)

    if not args.apply:
        logger.info(
            "DRY-RUN mode. Pass --apply to delete entries (allowing Stripe retries) "
            "or --quarantine to silence future retries with an audit note."
        )
        return

    if not failed_events:
        logger.info("No failed events found to remediate.")
        return

    deleted = remediate_failed_webhooks(engine, event_id=args.event_id, hours=args.hours)
    target_desc = f"event '{args.event_id}'" if args.event_id else f"{deleted} failed event record(s)"
    logger.info("Successfully deleted %d failed event record(s) for %s. Ready for Stripe replay.", deleted, target_desc)


if __name__ == "__main__":
    main()
