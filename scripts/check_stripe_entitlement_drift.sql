-- scripts/check_stripe_entitlement_drift.sql
-- Fleet-wide entitlement drift detection asserting synchronization between
-- org_entitlements high-water marks and stripe_webhook_events processed ledgers.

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
