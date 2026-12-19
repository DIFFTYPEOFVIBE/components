import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';
import PricingCards from './PricingCards';
import GlobalFooter from '../components/GlobalFooter';

export const metadata: Metadata = {
  title: 'Compliance Plans & Quotas | GlobalTaxNexus',
  description:
    'Predictable statutory compliance monitoring plans. Track multi-state sales tax thresholds and international VAT regimes with automated Stripe billing quotas.',
  alternates: {
    canonical: 'https://globaltaxnexus.com/pricing',
  },
};

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-key'
);

interface PricingPageProps {
  searchParams?: Promise<{ tenant_id?: string; checkout?: string }> | { tenant_id?: string; checkout?: string };
}

export default async function PricingPage({ searchParams }: PricingPageProps) {
  const resolvedParams = searchParams ? await Promise.resolve(searchParams) : {};
  const tenantId = resolvedParams.tenant_id || 'org_demo';

  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, plan_tier')
    .eq('id', tenantId)
    .maybeSingle();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
      {/* Top Header */}
      <header className="border-b border-slate-800/80 px-6 lg:px-10 py-4 flex items-center justify-between max-w-7xl mx-auto w-full">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-black text-white text-sm shadow-md shadow-indigo-600/30">
            GTN
          </div>
          <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            GlobalTaxNexus
          </span>
        </Link>

        <nav className="flex items-center gap-6 text-sm font-medium">
          <Link href="/#calculator" className="text-slate-300 hover:text-white transition-colors">
            Nexus Calculator
          </Link>
          <Link href="/settings/billing?org_id=org_demo" className="text-slate-300 hover:text-white transition-colors">
            Billing Portal
          </Link>
        </nav>
      </header>

      <main className="max-w-6xl mx-auto py-14 px-6 lg:px-10 space-y-12 flex-1 w-full">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <span className="inline-block px-3 py-1 text-xs font-semibold tracking-wide uppercase rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
            Statutory Surveillance Tiers
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
            Predictable Compliance Pricing with Zero Audit Surprises
          </h1>
          <p className="text-slate-400 text-base sm:text-lg">
            Select the jurisdiction coverage and automated monthly rule checks required for your transaction volume. Backed by atomic Stripe entitlement ledgers.
          </p>
        </div>

        {resolvedParams.checkout === 'cancelled' && (
          <div className="max-w-xl mx-auto p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm text-center">
            Checkout was cancelled. Your workspace remains on your current tier.
          </div>
        )}

        {/* Pricing Tiers Grid */}
        <PricingCards
          tenantId={tenantId}
          currentTier={tenant?.plan_tier || 'starter'}
          apiBaseUrl={process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000'}
        />

        {/* Value Proposition Cards */}
        <div className="border-t border-slate-800/80 pt-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm text-slate-400">
          <div className="p-5 rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-2">
            <h3 className="font-semibold text-slate-200">100% Statutory Accuracy</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Real-time economic nexus rules updated across all 50 State Departments of Revenue, Marketplace Facilitator guidelines, and international VAT thresholds.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-2">
            <h3 className="font-semibold text-slate-200">Cryptographic Entitlements</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Automated HMAC webhook verification, monotonic out-of-order rejection, and idempotent activation directly synchronized to PostgreSQL.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-2">
            <h3 className="font-semibold text-slate-200">Instant Self-Serve Scaling</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Scale from 5 to 50 monitored states anytime. Quota limits and jurisdiction locks update in sub-second latency upon Stripe checkout completion.
            </p>
          </div>
        </div>
      </main>

      <GlobalFooter />
    </div>
  );
}
