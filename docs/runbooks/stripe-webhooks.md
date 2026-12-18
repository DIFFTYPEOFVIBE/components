---
title: "Stripe Webhooks Operations Runbook"
last_updated: 2026-12-18
owner: "@<on-call-or-release-owner>"
tags:
  - billing
  - stripe
  - webhooks
  - runbook
---

# Stripe Webhooks Operations Runbook

## Table of Contents

1. [Overview & Key Signals](#1-overview--key-signals)
2. [Choosing Between `STRIPE_WEBHOOKS_PAUSED` and Disabling the Stripe Endpoint](#2-choosing-between-stripe_webhooks_paused-and-disabling-the-stripe-endpoint)
3. [Slack Announcement Templates (Pause & Resume)](#3-slack-announcement-templates-pause--resume)
4. [Inspecting Failed Events (Read-Only SQL)](#4-inspecting-failed-events-read-only-sql)
5. [Checking for Superseded Events](#5-checking-for-superseded-events)
6. [Replaying Failed Events & Re-Verification](#6-replaying-failed-events--re-verification)
7. [Entitlement Drift Check (`check_stripe_entitlement_drift.sql`)](#7-entitlement-drift-check-check_stripe_entitlement_driftsql)

---

## 1. Overview & Key Signals

- **Health Check Workflow:** `webhook-health` (runs hourly; can also be triggered via `workflow_dispatch`). Exits `0` when healthy, `1` when `failed` rows exist in `stripe_webhook_events`.
- **Ledger Table:** `stripe_webhook_events` tracks `event_id`, `event_type`, `org_id`, `status`, `last_error`, `event_created`, and `updated_at`.
- **Entitlement Table:** `org_entitlements` enforces monotonic ordering via `last_event_created` and `last_event_id`.
- **Kill-Switch Env Var:** `STRIPE_WEBHOOKS_PAUSED=true` returns HTTP `503` (`Retry-After: 60`) *before* signature verification or ledger claims.

---

## 2. Choosing Between `STRIPE_WEBHOOKS_PAUSED` and Disabling the Stripe Endpoint

Use this decision matrix during incidents or maintenance windows to stop webhook ingestion safely:

1. **Check API health:**
   - **Use `STRIPE_WEBHOOKS_PAUSED=true`** when the FastAPI service is reachable and healthy enough to return HTTP `503` (`Retry-After: 60`) *before* signature verification and ledger claims.
   - **Disable the endpoint in Stripe Dashboard** (**Developers → Webhooks → (endpoint)**) when the API is hard-down, throwing `500`s, or needs zero inbound traffic (e.g., destructive DB maintenance or major outage).
2. **Match the pause duration:**
   - **Short pauses (minutes to a few hours):** Prefer `STRIPE_WEBHOOKS_PAUSED=true` so Stripe automatically backs off and retries without risking a forgotten disabled endpoint.
   - **Extended pauses (multi-hour maintenance or major rollback):** Disable the Stripe endpoint to avoid exhausting retry attempts and flooding logs with `503`s.
3. **Verify on recovery:**
   - **After unsetting `STRIPE_WEBHOOKS_PAUSED`:** Let Stripe's retry queue drain, then run `webhook-health` (`workflow_dispatch`) and `scripts/check_stripe_entitlement_drift.sql`.
   - **After re-enabling the Stripe endpoint:** Manually resend any missed events from the Event Log if the pause exceeded Stripe's retry window, then verify zero `failed` rows and clean drift output.

---

## 3. Slack Announcement Templates (Pause & Resume)

### Pausing Ingestion
> :warning: **Stripe Webhooks Paused**
> **Mechanism:** `STRIPE_WEBHOOKS_PAUSED=true` | Stripe Dashboard Endpoint Disabled
> **Reason:** `<brief reason / incident link>`
> **Impact:** Inbound Stripe events are being held (`503 Retry-After: 60` or queued in Stripe). Entitlement updates will resume once cleared.
> **Owner:** `@<owner>`

### Resuming Ingestion
> :white_check_mark: **Stripe Webhooks Resumed**
> **Action:** Kill-switch unset / Endpoint re-enabled at `<HH:MM TZ>`.
> **Verification:** `webhook-health` exited `0`, `0` failed rows in `stripe_webhook_events`, and `check_stripe_entitlement_drift.sql` returned no drift.
> **Owner:** `@<owner>`

---

## 4. Inspecting Failed Events (Read-Only SQL)

Run this whenever `webhook-health` exits `1` or the Stripe Dashboard shows failed deliveries:

```sql
SELECT
  event_id,
  event_type,
  org_id,
  status,
  last_error,
  event_created,
  updated_at
FROM stripe_webhook_events
WHERE status = 'failed'
ORDER BY event_created ASC, updated_at ASC
LIMIT 50;
```

---

## 5. Checking for Superseded Events

Run this query to directly compare each failed event against the organization's current entitlement watermark:

```sql
SELECT
  e.org_id,
  e.last_event_created,
  e.last_event_id,
  w.event_id AS failed_event_id,
  w.event_created AS failed_event_created
FROM org_entitlements e
JOIN stripe_webhook_events w
  ON w.org_id = e.org_id
WHERE w.status = 'failed'
ORDER BY w.event_created ASC;
```

- **If `failed_event_created < last_event_created`:** The event is **superseded**. A newer subscription event has already been applied to `org_entitlements`. Replaying this event would be ignored by the monotonic guard. Safe to dismiss via:
  ```bash
  python scripts/remediate_failed_webhooks.py --event-id <failed_event_id> --clear-superseded
  ```
- **If `failed_event_created >= last_event_created`:** The event is **not superseded**. It represents the latest authoritative state from Stripe, and the tenant is currently stuck in an un-updated state. Proceed to [Replaying Failed Events & Re-Verification](#6-replaying-failed-events--re-verification).

### 72-Hour Replay Decision Query
Evaluates failed/duplicate events against subsequent deliveries to classify actionable decisions:

```sql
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
        LEFT(COALESCE(w.error_detail, ''), 240) AS error_preview,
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
      AND w.created_at >= NOW() - INTERVAL '72 hours'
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
```

### Dismissing Superseded Failures
If an event is tagged `skip_superseded`, dismiss it via CLI to clear the canary alert while preserving audit history:
```bash
python scripts/remediate_failed_webhooks.py --event-id <event_id> --clear-superseded
```

---

## 6. Replaying Failed Events & Re-Verification

For active failures tagged `replay_candidate` (where no newer event exists):

### Step 1: Clear the Failed Ledger Lock
Deleting the failed record allows Stripe's delivery worker to re-claim the primary key via `INSERT ... ON CONFLICT (event_id) DO NOTHING`.

- **Via Direct SQL (Atomic Transaction):**
  ```sql
  BEGIN;
  DELETE FROM stripe_webhook_events
  WHERE status = 'failed'
    AND event_id IN ('<evt_id_1>', '<evt_id_2>');
  COMMIT;
  ```
- **Via Remediation CLI:**
  ```bash
  python scripts/remediate_failed_webhooks.py --event-id <event_id> --apply
  ```

### Step 2: Trigger Stripe Delivery Replay
- **Via Stripe CLI:**
  ```bash
  stripe events resend <event_id>
  ```
- **Via Stripe Dashboard:**
  Navigate to **Developers** > **Webhooks** > select endpoint > click failed event > click **"Resend"**.

### Step 3: Verify Ingestion & Entitlement Sync
```bash
# Verify the event transitioned to processed
python scripts/remediate_failed_webhooks.py --org-id <org_id> --check-sync
```

---

## 7. Entitlement Drift Check (`check_stripe_entitlement_drift.sql`)

The drift assertion query verifies that `org_entitlements.last_event_created` is perfectly synchronized with the latest processed event in `stripe_webhook_events`:

```sql
WITH latest_processed_events AS (
    SELECT DISTINCT ON (org_id)
        org_id,
        event_id AS latest_processed_event_id,
        event_created AS latest_processed_event_created
    FROM stripe_webhook_events
    WHERE org_id IS NOT NULL
      AND status = 'processed'
    ORDER BY org_id, event_created DESC, created_at DESC, event_id DESC
)
SELECT
    e.org_id,
    COALESCE(e.last_event_created, 0) AS entitlement_event_created,
    lpe.latest_processed_event_created,
    (lpe.latest_processed_event_created - COALESCE(e.last_event_created, 0)) AS lag_seconds,
    lpe.latest_processed_event_id
FROM org_entitlements e
JOIN latest_processed_events lpe
  ON lpe.org_id = e.org_id
WHERE COALESCE(e.last_event_created, 0) < lpe.latest_processed_event_created
   OR (
        COALESCE(e.last_event_created, 0) = lpe.latest_processed_event_created
        AND e.last_event_id IS DISTINCT FROM lpe.latest_processed_event_id
      )
ORDER BY lag_seconds DESC
LIMIT 20;
```

### Operational Commands
- **Audit Drift:** `python scripts/remediate_failed_webhooks.py --check-sync`
- **Reconcile Lagging Watermarks:** `python scripts/remediate_failed_webhooks.py --reconcile`
- **Silence Warnings in CI/CD:** Set `ENABLE_DRIFT_WARN=0` during planned maintenance.
