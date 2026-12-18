-- Synthetic canary assertion for Stripe webhook ingestion health.
-- Intended for CI smoke checks, deployment health gates, and synthetic probes.
-- Usage: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/check_stripe_webhook_health.sql

DO $$
DECLARE
    v_failed_count BIGINT;
    v_sample_ids   TEXT;
BEGIN
    SELECT
        COUNT(*),
        STRING_AGG(event_id, ', ' ORDER BY received_at DESC)
    INTO
        v_failed_count,
        v_sample_ids
    FROM (
        SELECT event_id, received_at
        FROM stripe_webhook_events
        WHERE status = 'failed'
          AND received_at >= NOW() - INTERVAL '1 hour'
        ORDER BY received_at DESC
        LIMIT 10
    ) recent_failures;

    IF v_failed_count > 0 THEN
        RAISE EXCEPTION
            'STRIPE_WEBHOOK_HEALTH_FAIL: % unresolved failed webhook event(s) in the last 1h (sample: %)',
            v_failed_count,
            COALESCE(v_sample_ids, 'none')
            USING ERRCODE = 'P0001';
    END IF;
END
$$;
