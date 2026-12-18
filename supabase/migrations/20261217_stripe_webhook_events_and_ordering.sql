BEGIN;

-- 1. Idempotency & audit ledger for Stripe webhook deliveries
CREATE TABLE IF NOT EXISTS stripe_webhook_events (
    event_id          TEXT PRIMARY KEY,
    event_type        TEXT NOT NULL,
    event_created     BIGINT NOT NULL,
    org_id            TEXT,
    stripe_object_id  TEXT,
    livemode          BOOLEAN NOT NULL DEFAULT FALSE,
    status            TEXT NOT NULL DEFAULT 'processed'
                      CHECK (status IN ('processed', 'ignored_stale', 'duplicate', 'failed')),
    error_detail      TEXT,
    received_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stripe_webhook_events_org_created
    ON stripe_webhook_events (org_id, event_created DESC);

CREATE INDEX IF NOT EXISTS idx_stripe_webhook_events_type_created
    ON stripe_webhook_events (event_type, event_created DESC);

CREATE INDEX IF NOT EXISTS idx_stripe_webhook_events_failed
    ON stripe_webhook_events (received_at DESC)
    WHERE status = 'failed';


-- 2. Monotonic event-ordering guard on org_entitlements
ALTER TABLE org_entitlements
    ADD COLUMN IF NOT EXISTS last_event_created BIGINT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS last_event_id TEXT,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_org_entitlements_stripe_subscription_id
    ON org_entitlements (stripe_subscription_id)
    WHERE stripe_subscription_id IS NOT NULL;

COMMIT;
