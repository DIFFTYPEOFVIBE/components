import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CheckCircle2 } from 'lucide-react';
import NexusThresholdCalculator from '@/components/compliance/NexusThresholdCalculator';
import MultiStateNexusSummary from '@/components/compliance/MultiStateNexusSummary';

export const metadata: Metadata = {
  title: 'GlobalTaxNexus | Autonomous Cross-Border & Multi-State Economic Nexus Monitoring',
  description:
    'Track 50-state sales tax thresholds, international VAT & GST rules, and automate Stripe subscription entitlement gating in real time.',
  alternates: {
    canonical: 'https://globaltaxnexus.com/',
  },
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-indigo-500 selection:text-white">
      {/* Top Navigation */}
      <header className="border-b border-slate-800/80 px-6 lg:px-10 py-4 flex items-center justify-between max-w-7xl mx-auto w-full backdrop-blur-sm sticky top-0 z-40 bg-slate-950/80">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-emerald-400 flex items-center justify-center font-black text-white shadow-lg shadow-indigo-500/20">
            GTN
          </div>
          <div>
            <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
              GlobalTaxNexus
            </span>
            <span className="hidden sm:inline-block ml-2 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              v1.4.0
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-6 text-sm font-medium">
          <Link href="#calculator" className="text-slate-300 hover:text-white transition-colors">
            Nexus Calculator
          </Link>
          <Link href="/pricing" className="text-slate-300 hover:text-white transition-colors">
            Pricing
          </Link>
          <Link
            href="/settings/billing?org_id=org_demo"
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-all shadow-md shadow-indigo-600/20 text-xs"
          >
            Billing Dashboard &rarr;
          </Link>
        </nav>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-6 lg:px-10 py-16 flex-1 w-full space-y-20">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            50-State Statutory Rules Active
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-tight">
            Autonomous Tax Nexus &amp;{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-indigo-300 to-emerald-400 bg-clip-text text-transparent">
              Entitlement Gating
            </span>
          </h1>

          <p className="text-lg text-slate-400 leading-relaxed max-w-2xl mx-auto">
            Real-time multi-state economic nexus surveillance, cross-border VAT monitoring, and atomic Stripe subscription entitlement gating with synthetic canary protection.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <a
              href="#calculator"
              className="px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all shadow-lg shadow-indigo-600/30 flex items-center gap-2 text-sm"
            >
              Test State Nexus Thresholds &rarr;
            </a>
            <Link
              href="/settings/billing?org_id=org_demo"
              className="px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 font-semibold transition-colors text-sm"
            >
              Manage Quotas &amp; Plans
            </Link>
          </div>
        </div>

        {/* Interactive Calculator Section */}
        <div id="calculator" className="scroll-mt-24 space-y-8">
          <div className="border-t border-slate-800/80 pt-12">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-white tracking-tight">
                Multi-State Nexus Threshold Calculator
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Simulate your gross sales volume and transaction count across statutory thresholds.
              </p>
            </div>

            <div className="bg-slate-900/60 rounded-3xl border border-slate-800/80 p-6 lg:p-8 backdrop-blur-md shadow-2xl">
              <NexusThresholdCalculator
                stateName="California"
                stateCode="CA"
                stateSlug="california"
                ruleSlug="economic-nexus-threshold"
                defaultRevenueThreshold={500000}
                defaultTransactionThreshold={null}
              />
            </div>
          </div>
        </div>

        {/* 50-State Summary Table Section */}
        <div className="space-y-8">
          <div className="border-t border-slate-800/80 pt-12">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-white tracking-tight">
                Continuous State Nexus Surveillance
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Active statutory rule tracking with 402/403 entitlement-gated CSV export vaults.
              </p>
            </div>

            <div className="bg-slate-900/60 rounded-3xl border border-slate-800/80 p-6 lg:p-8 backdrop-blur-md shadow-2xl">
              <MultiStateNexusSummary />
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 mt-20 py-10 px-6 lg:px-10 max-w-7xl mx-auto w-full flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
        <div>
          &copy; {new Date().getFullYear()} GlobalTaxNexus (Barnes Enterprises LLC). All rights reserved.
        </div>
        <div className="flex items-center gap-6">
          <Link href="/pricing" className="hover:text-slate-300 transition-colors">
            Pricing
          </Link>
          <Link href="/settings/billing?org_id=org_demo" className="hover:text-slate-300 transition-colors">
            Billing
          </Link>
          <a
            href="https://github.com/DIFFTYPEOFVIBE/components"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-slate-300 transition-colors"
          >
            GitHub
          </a>
        </div>
      </footer>

      </main>
    </div>
  );
}
