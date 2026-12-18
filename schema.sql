-- Enable UUID extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Tenants Table
CREATE TABLE IF NOT EXISTS tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    stripe_account_id TEXT,         -- Connected Stripe account ID for Stripe Connect OAuth
    stripe_customer_id TEXT,        -- Founder's Stripe Customer ID for SaaS billing
    stripe_subscription_id TEXT,    -- Founder's active SaaS Subscription ID
    plan_tier TEXT DEFAULT 'starter', -- 'starter', 'growth', 'scale', 'free'
    subscription_status TEXT DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tenants_stripe_account ON tenants(stripe_account_id);
CREATE INDEX IF NOT EXISTS idx_tenants_stripe_customer ON tenants(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_tenants_stripe_subscription ON tenants(stripe_subscription_id);


-- API Keys Table for SDK and Telemetry Authentication
CREATE TABLE IF NOT EXISTS api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name TEXT NOT NULL DEFAULT 'Default SDK Key',
    key_hash TEXT NOT NULL UNIQUE,
    prefix TEXT NOT NULL, -- e.g. 're_live_9a8b'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_used_at TIMESTAMPTZ
);

-- Indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_api_keys_tenant_id ON api_keys(tenant_id);
-- Telemetry Events Table
CREATE TABLE IF NOT EXISTS telemetry_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    external_customer_id TEXT,
    event_name TEXT NOT NULL,
    properties JSONB DEFAULT '{}'::jsonb,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_telemetry_events_tenant_id ON telemetry_events(tenant_id);
CREATE INDEX IF NOT EXISTS idx_telemetry_events_customer ON telemetry_events(tenant_id, external_customer_id);
CREATE INDEX IF NOT EXISTS idx_telemetry_events_name ON telemetry_events(event_name);

CREATE INDEX IF NOT EXISTS idx_api_keys_hash ON api_keys(key_hash);

-- Tenant Memberships Table (supports single founders & future multi-seat Scale teams)
CREATE TABLE IF NOT EXISTS tenant_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'owner', -- 'owner', 'admin', 'member'
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (tenant_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_tenant_members_user_id ON tenant_members(user_id);

-- Customers Table (Synced from Stripe Connect & SDK)
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    external_customer_id TEXT NOT NULL,
    email TEXT NOT NULL,
    mrr NUMERIC(10, 2) DEFAULT 0.00,
    currency TEXT DEFAULT 'usd',
    status TEXT DEFAULT 'active',
    card_expires_at DATE,
    seats_used INT DEFAULT 1,
    seat_limit INT DEFAULT 5,
    quota_used INT DEFAULT 0,
    quota_limit INT DEFAULT 10000,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (tenant_id, external_customer_id)
);

CREATE INDEX IF NOT EXISTS idx_customers_tenant ON customers(tenant_id);

-- Billing Events Table
CREATE TABLE IF NOT EXISTS billing_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL,
    payload JSONB DEFAULT '{}'::jsonb,
    occurred_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_billing_events_tenant ON billing_events(tenant_id);

-- Customer Signals Table (Scored Churn & Expansion Signals)
CREATE TABLE IF NOT EXISTS customer_signals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    signal_type TEXT NOT NULL, -- 'silent_churn', 'involuntary_risk', 'expansion_ready', 'healthy'
    primary_driver TEXT,
    usage_delta_14d NUMERIC(5, 4),
    action_taken TEXT DEFAULT 'none',
    calculated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customer_signals_tenant ON customer_signals(tenant_id);

-- Helper function to return all tenant_ids belonging to the current authenticated user
CREATE OR REPLACE FUNCTION get_user_tenant_ids()
RETURNS SETOF UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT tenant_id
    FROM tenant_members
    WHERE user_id = auth.uid();
$$;

-- Auto-Provisioning Trigger on New User Signup
CREATE OR REPLACE FUNCTION handle_new_user_workspace()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_tenant_id UUID;
    workspace_name TEXT;
BEGIN
    workspace_name := COALESCE(
        new.raw_user_meta_data->>'company_name',
        split_part(new.email, '@', 1) || '''s Workspace'
    );

    INSERT INTO tenants (name, plan_tier)
    VALUES (workspace_name, 'free')
    RETURNING id INTO new_tenant_id;

    INSERT INTO tenant_members (tenant_id, user_id, role)
    VALUES (new_tenant_id, new.id, 'owner');

    RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user_workspace();

-- Enable Row-Level Security on All Multi-Tenant Tables
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE telemetry_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_signals ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Tenants & Memberships
CREATE POLICY "Users can view their own tenants"
    ON tenants FOR SELECT
    USING (id IN (SELECT get_user_tenant_ids()));

CREATE POLICY "Owners can update their own tenant settings"
    ON tenants FOR UPDATE
    USING (
        id IN (
            SELECT tenant_id FROM tenant_members
            WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
        )
    );

CREATE POLICY "Users can view their own memberships"
    ON tenant_members FOR SELECT
    USING (user_id = auth.uid());

-- RLS Policies: API Keys
CREATE POLICY "Tenant members can view API keys"
    ON api_keys FOR SELECT
    USING (tenant_id IN (SELECT get_user_tenant_ids()));

CREATE POLICY "Tenant owners/admins can create API keys"
    ON api_keys FOR INSERT
    WITH CHECK (tenant_id IN (SELECT get_user_tenant_ids()));

CREATE POLICY "Tenant owners/admins can revoke API keys"
    ON api_keys FOR DELETE
    USING (tenant_id IN (SELECT get_user_tenant_ids()));

-- RLS Policies: Customers, Signals & Telemetry
CREATE POLICY "Tenant members can view their customers"
    ON customers FOR SELECT
    USING (tenant_id IN (SELECT get_user_tenant_ids()));

CREATE POLICY "Tenant members can view customer signals"
    ON customer_signals FOR SELECT
    USING (tenant_id IN (SELECT get_user_tenant_ids()));

CREATE POLICY "Tenant members can view billing events"
    ON billing_events FOR SELECT
    USING (tenant_id IN (SELECT get_user_tenant_ids()));

CREATE POLICY "Tenant members can view telemetry events"
    ON telemetry_events FOR SELECT
    USING (tenant_id IN (SELECT get_user_tenant_ids()));



-- ---------------------------------------------------------------------------
-- Compliance & Stripe Billing Entitlement Extensions
-- ---------------------------------------------------------------------------

-- Org Entitlements (Platform organizations & active subscription state)
CREATE TABLE IF NOT EXISTS org_entitlements (
    org_id                      VARCHAR(128) PRIMARY KEY,
    stripe_customer_id          TEXT,
    stripe_subscription_id      TEXT,
    plan_tier                   TEXT NOT NULL DEFAULT 'starter',
    subscription_status         TEXT NOT NULL DEFAULT 'active',
    max_monitored_jurisdictions INT NOT NULL DEFAULT 5,
    monthly_rule_checks         INT NOT NULL DEFAULT 1000,
    current_period_end          TIMESTAMPTZ,
    last_stripe_event_at        TIMESTAMPTZ,
    last_event_created          BIGINT NOT NULL DEFAULT 0,
    last_event_id               TEXT,
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_org_entitlements_customer_id
    ON org_entitlements (stripe_customer_id)
    WHERE stripe_customer_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_org_entitlements_stripe_subscription_id
    ON org_entitlements (stripe_subscription_id)
    WHERE stripe_subscription_id IS NOT NULL;

-- Stripe Webhook Events (Idempotency and delivery audit ledger)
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
-- Org Usage Counters (Atomic quota consumption per billing period)
CREATE TABLE IF NOT EXISTS org_usage_counters (
    org_id      VARCHAR(128) NOT NULL,
    period_key  VARCHAR(32) NOT NULL,
    metric      VARCHAR(64) NOT NULL,
    used_count  INT NOT NULL DEFAULT 0,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (org_id, period_key, metric)
);

CREATE INDEX IF NOT EXISTS idx_org_usage_counters_lookup
    ON org_usage_counters (org_id, period_key, metric);



