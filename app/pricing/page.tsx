import React from 'react';
import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';
import PricingCards from './PricingCards';
import GlobalFooter from '../components/GlobalFooter';

export const metadata: Metadata = {
  title: 'Pricing & Plans: Flat-Rate Stripe Churn Interception',
  description:
    'Transparent flat pricing with zero revenue-share tax. Recover lost SaaS revenue from failed Stripe payments, card declines, and involuntary churn.',
  alternates: {
    canonical: 'https://churnintercept.com/pricing',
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
  // In production, extract tenant_id from the authenticated Supabase session
  const tenantId = resolvedParams.tenant_id || 'YOUR_DEFAULT_TENANT_UUID';

  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, plan_tier')
    .eq('id', tenantId)
    .maybeSingle();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-14 px-6 lg:px-10">
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <span className="inline-block px-3 py-1 text-xs font-semibold tracking-wide uppercase rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
            Autonomous Revenue Protection
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
            Save 10x Your Subscription in Recovered MRR
          </h1>
          <p className="text-slate-400 text-base sm:text-lg">
            Flat, predictable pricing designed for B2B PLG & SaaS teams scaling from $20k to $250k+ MRR. No revenue-share tax.
          </p>
        </div>

        {resolvedParams.checkout === 'cancelled' && (
          <div className="max-w-xl mx-auto p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm text-center">
            Checkout was cancelled. Your workspace remains on the free audit tier until you activate a plan below.
          </div>
        )}

        {/* Pricing Tiers Grid */}
        <PricingCards
          tenantId={tenantId}
          currentTier={tenant?.plan_tier || 'free'}
          apiBaseUrl={process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000'}
        />

        {/* Bottom Guarantee / FAQ Strip */}
        <div className="border-t border-slate-800/80 pt-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-400">
          <div>
            <h3 className="font-semibold text-slate-200 mb-1">15-Minute Setup</h3>
            <p>Connect Stripe OAuth in one click and drop our 5-line zero-dependency TypeScript SDK into your app.</p>
          </div>
          <div>
            <h3 className="font-semibold text-slate-200 mb-1">Zero Revenue Share</h3>
            <p>Keep 100% of the failed payments, silent churn saves, and expansion upgrades our engine recovers.</p>
          </div>
          <div>
            <h3 className="font-semibold text-slate-200 mb-1">Cancel or Switch Anytime</h3>
            <p>Upgrade or downgrade tiers instantaneously via your self-serve Stripe Billing Portal.</p>
          </div>
        </div>
      </div>

      <GlobalFooter />
    </div>
  );
}
