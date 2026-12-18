# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.4.0] — Stripe Billing & Entitlements (2026-12-18)

### Added
- **Idempotent Webhook Ledger & Ordering Guards:** Added `stripe_webhook_events` (`ON CONFLICT` deduplication) and monotonic `last_event_created` / `last_event_id` guards on `org_entitlements` (Alembic revision `20261217_01`, verified with live `postgres:16` upgrade/downgrade/upgrade round-trip checks).
- **Atomic Quota Isolation & Gate Contracts:** Enforced `org_usage_counters` `YYYY-MM` period isolation with `ON CONFLICT` cap enforcement, standardized `402`/`403` entitlement gate responses, and Checkout/Portal session wiring (`src/lib/entitlementGate.ts`, `EntitlementGateBanner`).
- **Kill-Switch Guard:** Added `STRIPE_WEBHOOKS_PAUSED` boolean guard in the FastAPI Stripe webhook router returning HTTP `503` (`Retry-After: 60`) prior to ledger claims.
- **Observability & Drift Alerting:** Added hourly `webhook-health` Slack Block Kit alerting (`scripts/alert_stripe_webhook_health.sh`) with a non-blocking entitlement drift check (`scripts/check_stripe_entitlement_drift.sql`) and `ENABLE_DRIFT_WARN=0` maintenance silencing.
- **CI Gates & Tests:** Extended `.github/workflows/compliance-pytest.yml` with `>= 90%` `--cov-branch` gating, `tests/test_stripe_webhooks_paused.py`, and stubbed `psql`/`curl` health-script verification in `tests/test_alert_stripe_webhook_health.sh`.
- **Operations Runbooks:** Added post-merge Slack triage, read-only drift and 72-hour replay audit SQL queries, emergency pause/rollback procedures, and required GitHub Actions secret docs (`STRIPE_WEBHOOK_HEALTH_DATABASE_URL`, `STRIPE_ALERT_WEBHOOK_URL`).

### Status
- **24-Hour Post-Deploy Close-Out Verified:** Zero `failed` rows in `stripe_webhook_events`, zero drift in `org_entitlements`, clean `org_usage_counters` `YYYY-MM` isolation, sub-second p95 latency, and 100% hourly canary pass rate. Rollout window closed to standard steady-state monitoring.
