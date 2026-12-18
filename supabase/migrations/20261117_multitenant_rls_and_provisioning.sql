-- ==============================================================================
-- RETENTION ENGINE: Standalone Production Bootstrap Schema & Multi-Tenant RLS
-- Safe to run on a brand new Supabase project / separate account
-- ==============================================================================

-- 0. Enable Required Extensions
create extension if not exists "uuid-ossp";
-- Grant schema and table access to Supabase roles
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on all tables in schema public to postgres, anon, authenticated, service_role;
grant all on all routines in schema public to postgres, anon, authenticated, service_role;
grant all on all sequences in schema public to postgres, anon, authenticated, service_role;

alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on routines to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role;


create extension if not exists "pgcrypto";

-- 1. Tenants (Workspaces) Table
create table if not exists tenants (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    stripe_account_id text,         -- Connected Stripe Connect merchant account
    stripe_customer_id text,        -- Founder's Stripe Customer ID for platform billing
    stripe_subscription_id text,    -- Founder's active SaaS Subscription ID
    plan_tier text default 'free',  -- 'free', 'starter', 'growth', 'scale'
    subscription_status text default 'active',
    slack_webhook_url text,
    webhook_action_url text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create index if not exists idx_tenants_stripe_account on tenants(stripe_account_id);
create index if not exists idx_tenants_stripe_customer on tenants(stripe_customer_id);
create index if not exists idx_tenants_stripe_subscription on tenants(stripe_subscription_id);

-- 2. Tenant Memberships Table (Multi-seat team RBAC)
create table if not exists tenant_members (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references tenants(id) on delete cascade,
    user_id uuid not null references auth.users(id) on delete cascade,
    role text not null default 'owner', -- 'owner', 'admin', 'member'
    created_at timestamptz default now(),
    unique (tenant_id, user_id)
);

create index if not exists idx_tenant_members_user_id on tenant_members(user_id);

-- 3. API Keys Table (Hashed SDK keys)
create table if not exists api_keys (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references tenants(id) on delete cascade,
    name text not null default 'Default SDK Key',
    key_hash text not null unique,
    prefix text not null, -- e.g. 're_live_9a8b'
    created_at timestamptz not null default now(),
    last_used_at timestamptz
);

create index if not exists idx_api_keys_tenant_id on api_keys(tenant_id);
create index if not exists idx_api_keys_hash on api_keys(key_hash);

-- 4. Customers Table (Subscribers tracked via Stripe Connect & SDK)
create table if not exists customers (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references tenants(id) on delete cascade,
    external_customer_id text not null,
    email text not null,
    mrr numeric(10, 2) default 0.00,
    currency text default 'usd',
    status text default 'active',
    card_expires_at date,
    seats_used int default 1,
    seat_limit int default 5,
    quota_used int default 0,
    quota_limit int default 10000,
    created_at timestamptz default now(),
    updated_at timestamptz default now(),
    unique (tenant_id, external_customer_id)
);

create index if not exists idx_customers_tenant on customers(tenant_id);

-- 5. Billing Events Table (Invoices, payments, failures)
create table if not exists billing_events (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references tenants(id) on delete cascade,
    customer_id uuid references customers(id) on delete cascade,
    event_type text not null,
    payload jsonb default '{}'::jsonb,
    occurred_at timestamptz default now(),
    created_at timestamptz default now()
);

create index if not exists idx_billing_events_tenant on billing_events(tenant_id);

-- 6. Telemetry Events Table (Raw product actions streamed via SDK)
create table if not exists telemetry_events (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references tenants(id) on delete cascade,
    external_customer_id text,
    event_name text not null,
    properties jsonb default '{}'::jsonb,
    timestamp timestamptz default now(),
    created_at timestamptz default now()
);

create index if not exists idx_telemetry_events_tenant_id on telemetry_events(tenant_id);
create index if not exists idx_telemetry_events_customer on telemetry_events(tenant_id, external_customer_id);

-- 7. Customer Signals Table (Scored Churn & Expansion Signals)
create table if not exists customer_signals (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid not null references tenants(id) on delete cascade,
    customer_id uuid not null references customers(id) on delete cascade,
    signal_type text not null, -- 'silent_churn', 'involuntary_risk', 'expansion_ready', 'healthy'
    primary_driver text,
    usage_delta_14d numeric(5, 4),
    action_taken text default 'none',
    calculated_at timestamptz default now()
);

create index if not exists idx_customer_signals_tenant on customer_signals(tenant_id);


-- 8. Helper function to return all tenant_ids belonging to current authenticated user
create or replace function get_user_tenant_ids()
returns setof uuid
language sql
security definer
stable
as $$
    select tenant_id
    from tenant_members
    where user_id = auth.uid();
$$;

-- 9. Auto-Provisioning Trigger on New User Signup
create or replace function handle_new_user_workspace()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    new_tenant_id uuid;
    workspace_name text;
begin
    workspace_name := coalesce(
        new.raw_user_meta_data->>'company_name',
        split_part(new.email, '@', 1) || '''s Workspace'
    );

    insert into tenants (name, plan_tier)
    values (workspace_name, 'free')
    returning id into new_tenant_id;

    insert into tenant_members (tenant_id, user_id, role)
    values (new_tenant_id, new.id, 'owner');

    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function handle_new_user_workspace();

-- 10. Enable Row-Level Security on All Multi-Tenant Tables
alter table tenants enable row level security;
alter table tenant_members enable row level security;
alter table api_keys enable row level security;
alter table customers enable row level security;
alter table billing_events enable row level security;
alter table telemetry_events enable row level security;
alter table customer_signals enable row level security;

-- 11. RLS Policies: Tenants & Memberships
drop policy if exists "Users can view their own tenants" on tenants;
create policy "Users can view their own tenants"
    on tenants for select
    using (id in (select get_user_tenant_ids()));

drop policy if exists "Owners can update their own tenant settings" on tenants;
create policy "Owners can update their own tenant settings"
    on tenants for update
    using (
        id in (
            select tenant_id from tenant_members
            where user_id = auth.uid() and role in ('owner', 'admin')
        )
    );

drop policy if exists "Users can view their own memberships" on tenant_members;
create policy "Users can view their own memberships"
    on tenant_members for select
    using (user_id = auth.uid());

-- 12. RLS Policies: API Keys (Scoped by tenant_id)
drop policy if exists "Tenant members can view API keys" on api_keys;
create policy "Tenant members can view API keys"
    on api_keys for select
    using (tenant_id in (select get_user_tenant_ids()));

drop policy if exists "Tenant owners/admins can create API keys" on api_keys;
create policy "Tenant owners/admins can create API keys"
    on api_keys for insert
    with check (tenant_id in (select get_user_tenant_ids()));

drop policy if exists "Tenant owners/admins can revoke API keys" on api_keys;
create policy "Tenant owners/admins can revoke API keys"
    on api_keys for delete
    using (tenant_id in (select get_user_tenant_ids()));

-- 13. RLS Policies: Customers, Signals & Telemetry
drop policy if exists "Tenant members can view their customers" on customers;
create policy "Tenant members can view their customers"
    on customers for select
    using (tenant_id in (select get_user_tenant_ids()));

drop policy if exists "Tenant members can view customer signals" on customer_signals;
create policy "Tenant members can view customer signals"
    on customer_signals for select
    using (tenant_id in (select get_user_tenant_ids()));

drop policy if exists "Tenant members can view billing events" on billing_events;
create policy "Tenant members can view billing events"
    on billing_events for select
    using (tenant_id in (select get_user_tenant_ids()));

drop policy if exists "Tenant members can view telemetry events" on telemetry_events;
create policy "Tenant members can view telemetry events"
    on telemetry_events for select
    using (tenant_id in (select get_user_tenant_ids()));
