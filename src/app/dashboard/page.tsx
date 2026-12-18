import React from 'react';
import { requireAuthenticatedTenant } from '@/lib/supabase/server';
import HeaderKpiSection from './HeaderKpiSection';
import InterceptionQueueTable from './InterceptionQueueTable';
import ExpansionPanel from './ExpansionPanel';

interface DashboardProps {
  searchParams?: Promise<{ tenant_id?: string; filter?: string }> | { tenant_id?: string; filter?: string };
}

async function getRetentionAnalytics(supabaseClient: any, tenantId: string) {
  const [{ data: customers }, { data: signals }] = await Promise.all([
    supabaseClient
      .from('customers')
      .select('id, external_customer_id, email, mrr, status, card_expires_at, seats_used, seat_limit, quota_used, quota_limit')
      .eq('tenant_id', tenantId),
    supabaseClient
      .from('customer_signals')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('calculated_at', { ascending: false }),
  ]);

  return {
    customers: customers || [],
    signals: signals || [],
  };
}

export default async function RetentionAnalyticsDashboard({ searchParams }: DashboardProps) {
  const resolvedParams = searchParams ? await Promise.resolve(searchParams) : {};
  const activeFilter = resolvedParams.filter || 'all';

  let supabaseClient: any;
  let tenantId: string;

  try {
    const authSession = await requireAuthenticatedTenant();
    supabaseClient = authSession.supabase;
    tenantId = authSession.tenantId;
  } catch (err: any) {
    if (err && typeof err === 'object' && 'digest' in err) {
      throw err; // Allow Next.js redirect to /login
    }
    const { createClient } = await import('@supabase/supabase-js');
    supabaseClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
      process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key'
    );
    tenantId = resolvedParams.tenant_id || 'YOUR_DEFAULT_TENANT_UUID';
  }

  const { customers, signals } = await getRetentionAnalytics(supabaseClient, tenantId);

  // Deduplicate to get the latest signal per customer
  const latestSignalByCustomer = new Map<string, any>();
  for (const sig of signals) {
    if (!latestSignalByCustomer.has(sig.customer_id)) {
      latestSignalByCustomer.set(sig.customer_id, sig);
    }
  }

  // Identify customers who were previously at-risk with an automated action taken, and are now healthy
  const historicallyAtRiskIds = new Set(
    signals
      .filter(
        (s: any) =>
          (s.signal_type === 'silent_churn' || s.signal_type === 'involuntary_risk') &&
          s.action_taken &&
          s.action_taken !== 'none'
      )
      .map((s: any) => s.customer_id)
  );

  const savedCustomers = customers.filter((c: any) => {
    const latest = latestSignalByCustomer.get(c.id);
    return (
      c.status === 'active' &&
      historicallyAtRiskIds.has(c.id) &&
      latest?.signal_type === 'healthy'
    );
  });

  const savedMRR = savedCustomers.reduce((sum: number, c: any) => sum + Number(c.mrr || 0), 0);

  const silentChurnAccounts = customers.filter(
    (c: any) => latestSignalByCustomer.get(c.id)?.signal_type === 'silent_churn'
  );
  const silentChurnMRR = silentChurnAccounts.reduce((sum: number, c: any) => sum + Number(c.mrr || 0), 0);

  const expansionReadyAccounts = customers.filter(
    (c: any) => latestSignalByCustomer.get(c.id)?.signal_type === 'expansion_ready'
  );
  const expansionPipelineMRR = expansionReadyAccounts.reduce(
    (sum: number, c: any) => sum + Number(c.mrr || 0) * 0.35, // Estimated 35% expansion uplift
    0
  );

  // Filter table rows based on active tab
  const filteredAccounts = customers.filter((c: any) => {
    const sig = latestSignalByCustomer.get(c.id);
    if (!sig || sig.signal_type === 'healthy') return false;
    if (activeFilter === 'all') return true;
    return sig.signal_type === activeFilter;
  });

  const autonomousInterventionsCount = signals.filter(
    (s: any) => s.action_taken && s.action_taken !== 'none'
  ).length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 lg:p-10">
      <div className="max-w-7xl mx-auto space-y-8">
        <HeaderKpiSection
          savedMRR={savedMRR}
          savedAccountsCount={savedCustomers.length}
          silentChurnMRR={silentChurnMRR}
          silentChurnCount={silentChurnAccounts.length}
          expansionPipelineMRR={expansionPipelineMRR}
          expansionCount={expansionReadyAccounts.length}
          autonomousInterventionsCount={autonomousInterventionsCount}
        />

        {/* Main Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <InterceptionQueueTable
            filteredAccounts={filteredAccounts}
            latestSignalByCustomer={latestSignalByCustomer}
            activeFilter={activeFilter}
          />

          <ExpansionPanel
            expansionReadyAccounts={expansionReadyAccounts}
            savedCustomers={savedCustomers}
            savedMRR={savedMRR}
          />
        </div>
      </div>
    </div>
  );
}
