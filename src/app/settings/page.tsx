import React from 'react';
import { createClient } from '@supabase/supabase-js';
import SettingsClient from './SettingsClient';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key'
);

interface SettingsPageProps {
  searchParams?: Promise<{ tenant_id?: string; error?: string }> | { tenant_id?: string; error?: string };
}

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const resolvedParams = searchParams ? await Promise.resolve(searchParams) : {};
  // In production, extract tenant_id from authenticated Supabase session
  const tenantId = resolvedParams.tenant_id || 'YOUR_DEFAULT_TENANT_UUID';

  const [{ data: tenant }, { data: apiKeys }] = await Promise.all([
    supabase
      .from('tenants')
      .select('id, name, stripe_account_id, slack_webhook_url, webhook_action_url, plan_tier')
      .eq('id', tenantId)
      .maybeSingle(),
    supabase
      .from('api_keys')
      .select('id, name, prefix, created_at, last_used_at')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }),
  ]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 lg:p-10">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="border-b border-slate-800 pb-6">
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">
            Setup & Autonomous Engine Configuration
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Connect Stripe, install the 5-line behavioral SDK, and configure automated save workflows.
          </p>
        </div>

        {resolvedParams.error && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
            Stripe Connection Error: {resolvedParams.error}
          </div>
        )}

        <SettingsClient
          tenantId={tenantId}
          initialTenant={tenant}
          initialKeys={apiKeys || []}
          apiBaseUrl={process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000'}
        />
      </div>
    </div>
  );
}
