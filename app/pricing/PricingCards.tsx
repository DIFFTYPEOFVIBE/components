'use client';

import { useState } from 'react';
import { Check, Loader2, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { PLANS, PlanTier } from './plans';

export default function PricingCards({
  tenantId,
  currentTier,
  apiBaseUrl,
}: {
  tenantId: string;
  currentTier: string;
  apiBaseUrl: string;
}) {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [loadingTier, setLoadingTier] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleCheckout(tierId: 'starter' | 'growth' | 'agency') {
    setLoadingTier(tierId);
    setErrorMsg(null);

    try {
      const endpoint = apiBaseUrl && !apiBaseUrl.includes('localhost')
        ? `${apiBaseUrl}/api/v1/saas/billing/create-checkout-session`
        : '/api/checkout';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_id: tenantId,
          tier: tierId,
          billing: billingCycle,
          success_url: `${window.location.origin}/settings/billing?tenant_id=${tenantId}&checkout=success`,
          cancel_url: `${window.location.origin}/pricing?tenant_id=${tenantId}&checkout=cancelled`,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.checkout_url) {
        throw new Error(data.error || data.detail || 'Failed to initialize Stripe Checkout session.');
      }

      window.location.href = data.checkout_url;
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong starting checkout.');
      setLoadingTier(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Billing Cycle Selector */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 text-sm">
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800">
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              billingCycle === 'monthly'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Monthly Billing
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('annual')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
              billingCycle === 'annual'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>Annual Prepayment</span>
            <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Save 2 Months Free
            </span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="max-w-xl mx-auto p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm text-center">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {PLANS.map((plan) => {
          const isCurrent = currentTier.toLowerCase() === plan.id;
          const isLoading = loadingTier === plan.id;
          const isAnnual = billingCycle === 'annual';
          const displayPrice = isAnnual ? plan.annualPerMonth : plan.price;
          const subText = isAnnual
            ? `/month ($${plan.annualPrice}/yr)`
            : '/month';

          return (
            <div
              key={plan.id}
              className={`relative flex flex-col justify-between rounded-2xl p-7 border transition-all ${
                plan.popular
                  ? 'bg-slate-900 border-indigo-500 shadow-lg shadow-indigo-500/10'
                  : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-600 text-white shadow">
                    <Sparkles className="w-3 h-3" />
                    Recommended
                  </span>
                </div>
              )}

              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-100">{plan.name}</h2>
                    <span className="text-xs font-semibold text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-md border border-indigo-500/20">
                      {plan.jurisdictionCap}
                    </span>
                  </div>
                  <p className="text-sm text-slate-400 mt-2">{plan.description}</p>
                </div>

                <div className="border-y border-slate-800/80 py-4">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-extrabold tracking-tight text-white">
                      ${displayPrice}
                    </span>
                    <span className="text-sm text-slate-400">{subText}</span>
                  </div>
                  {isAnnual && (
                    <div className="mt-2 text-xs font-medium text-emerald-400 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      Save ${plan.annualSavings}/year with annual prepayment
                    </div>
                  )}
                </div>

                <div className="text-xs font-medium text-emerald-400">
                  {plan.checksCap}
                </div>

                <ul className="space-y-3 text-sm text-slate-300">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-8">
                <button
                  onClick={() => handleCheckout(plan.id)}
                  disabled={isCurrent || loadingTier !== null}
                  className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition-colors ${
                    isCurrent
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 cursor-default'
                      : plan.popular
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700'
                  } disabled:opacity-60`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Redirecting to Stripe...
                    </>
                  ) : isCurrent ? (
                    'Current Active Plan'
                  ) : (
                    <>
                      Activate {plan.name} {isAnnual ? '(Annual)' : ''}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
