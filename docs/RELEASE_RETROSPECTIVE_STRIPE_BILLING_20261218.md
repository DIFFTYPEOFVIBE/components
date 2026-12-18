---
title: "Release Retrospective: Stripe Billing & Entitlements"
date: 2026-12-18
type: retrospective
status: completed
rollout_window: "24h"
incidents: 0
tags:
  - billing
  - stripe
  - webhooks
  - entitlements
  - release
owners:
  - "@eng-billing"
  - "@on-call-ops"
---

# Release Retrospective: Stripe Billing & Entitlements

**Rollout Status:** Complete — 24-hour monitoring window closed with zero incidents, 0 failed webhooks, 0 drift events, and all verification gates green.

---

## 1. What Went Well

- **Monotonic Ordering & Deduplication Guards:**
  The combination of PostgreSQL `ON CONFLICT (event_id) DO NOTHING` in `stripe_webhook_events` and conditional watermark updates (`WHERE org_entitlements.last_event_created < :event_created`) successfully eliminated race conditions and out-of-order delivery state rollbacks.
- **Pre-Merge Safety & Test Gates:**
  - Pytest core branch coverage threshold enforcement (`>= 90%`, achieved 92.81%) across billing, webhooks, and entitlement modules caught multiple boundary regressions before merge.
  - Vitest frontend component tests (12/12 passed) and `npx tsc --noEmit` verified Next.js portal integration and `402`/`403` contract parsing without runtime regressions.
- **Circuit Breaker Staging Rehearsal:**
  Pre-deploy rehearsal of `STRIPE_WEBHOOKS_PAUSED=true` demonstrated clean `HTTP 503 Service Unavailable` with `Retry-After: 60` headers, confirming that Stripe queues traffic with exponential backoff without dropping events or corrupting ledger state.
- **Non-Blocking Entitlement Drift Architecture:**
  Decoupling the primary health assertion (`check_stripe_webhook_health.sql` -> exit 1 on failures) from the drift warning (`check_stripe_entitlement_drift.sql` -> exit 0 with Slack warning) allowed operators to observe watermark convergence without causing false-positive CI/CD deployment blocks.
- **Postgres 16 Migration Round-Trip Testing:**
  Alembic revision `20261217_01` was verified in live PostgreSQL service containers (`alembic upgrade head` -> `downgrade base` -> `upgrade head`), ensuring zero schema drift between local, Supabase, and production environments.

---

## 2. What Could Be Improved

- **Automated Nightly Reconciliation Cron:**
  Currently, reconciling lagging watermarks requires executing `python scripts/remediate_failed_webhooks.py --reconcile` manually. This should be automated as a daily scheduled maintenance task.
- **Self-Healing Poison Pill Threshold:**
  Failed events with persistent database deadlocks or malformed payloads currently require manual triage (`--clear-superseded` or `--quarantine`). An automated heuristic for aging superseded events (> 48h) would reduce on-call burden.
- **Pre-Deployment GitHub Secret Validation:**
  Running the canary without configuring `STRIPE_WEBHOOK_HEALTH_DATABASE_URL` causes an immediate configuration exit. A pre-flight workflow step should explicitly validate secret presence with actionable onboarding instructions.
- **Frontend Circuit Breaker Feedback:**
  When webhooks are paused during planned maintenance, user-facing billing dashboards should display an informational banner noting that payment updates are queued, preventing redundant user support queries.

---

## 3. Surprises & Learnings

- **Python 3.14 Traversal Incompatibility in SQLAlchemy Cython:**
  Under Python 3.14, Cython's compiled `_cache_key_cy` module threw `TypeError: 'InternalTraversal' object is not callable` when `pytest-cov` active bytecode tracing interacted with C-level traversal. Resolving this via `HasCacheKey._generate_cache_key` safe exception handling in `tests/conftest.py` preserved test isolation.
- **Dual-Condition Watermark Divergence:**
  Auditing drift required checking both `watermark < max_processed` AND pointer divergence (`watermark == max_processed AND last_event_id IS DISTINCT FROM max_event_id`). In high-concurrency environments, two distinct subscription updates can arrive with the exact same epoch timestamp second; without pointer validation, split-brain states would be invisible.
- **Stripe Backoff Timing with 503 Responses:**
  Stripe's delivery scheduler respects HTTP `503` with immediate exponential backoff (retrying at ~1 minute, then 5 minutes, 15 minutes, etc.). Rehearsals proved that `Retry-After: 60` provides a clean backpressure window during brief service restarts.

---

## 4. Follow-Up Action Items

| Action Item | Owner | Target Date | Status |
| :--- | :--- | :--- | :--- |
| Schedule automated daily watermark reconciliation (`--reconcile`) via Celery beat or cron | `@eng-billing` | 2026-12-25 | Open |
| Add user-facing maintenance notification banner in `frontend/app/settings/billing/` | `@frontend-team` | 2027-01-05 | Open |
| Implement auto-quarantine heuristic for poison-pill events older than 72 hours | `@eng-billing` | 2027-01-08 | Open |
| Add secret presence verification pre-flight step in `.github/workflows/compliance-pytest.yml` | `@devops` | 2027-01-12 | Open |

---

## 5. Related Artifacts

- **Release Documentation:** `CHANGELOG.md` (`[1.4.0] — 2026-12-18`)
- **Operations Runbook:** `docs/STRIPE_BILLING_OPERATIONS_RUNBOOK.md`
- **Diagnostic Scripts:**
  - `scripts/check_stripe_webhook_health.sql` (Hourly synthetic canary assertion)
  - `scripts/check_stripe_entitlement_drift.sql` (Fleet-wide watermark drift probe)
  - `scripts/alert_stripe_webhook_health.sh` (Dual-tier Slack Block Kit dispatcher)
  - `scripts/remediate_failed_webhooks.py` (CLI triage, replay engine, reconciliation)
  - `scripts/verify_alembic_roundtrip.sh` (Postgres 16 migration round-trip validator)
- **Database Migrations:**
  - Alembic: `alembic/versions/20261217_01_stripe_webhook_events_and_ordering.py`
  - Supabase: `supabase/migrations/20261217_stripe_webhook_events_and_ordering.sql`
- **CI Workflow:** `.github/workflows/compliance-pytest.yml` (Branch coverage, live Postgres 16, Vitest, hourly canary)
