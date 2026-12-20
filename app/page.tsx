import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  Scale,
  Globe,
  Landmark,
  TrendingUp,
  Cpu,
} from 'lucide-react';
import NexusThresholdCalculator from '@/components/compliance/NexusThresholdCalculator';
import MultiStateNexusSummary from '@/components/compliance/MultiStateNexusSummary';
import InstantNexusLeadCapture from '@/components/compliance/InstantNexusLeadCapture';
import GlobalFooter from './components/GlobalFooter';

export const metadata: Metadata = {
  title: 'GlobalTaxNexus | Autonomous Cross-Border & Multi-State Economic Nexus Monitoring',
  description:
    'Real-time surveillance across 50 US State Departments of Revenue, marketplace facilitator deductions, international VAT/GST regimes, and atomic Stripe subscription entitlement gating.',
  alternates: {
    canonical: 'https://globaltaxnexus.com/',
  },
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col justify-between selection:bg-cyan-500 selection:text-black">
      {/* Top Header Navigation */}
      <header className="border-b border-slate-800/80 px-6 lg:px-12 py-4 flex items-center justify-between max-w-7xl mx-auto w-full backdrop-blur-md sticky top-0 z-50 bg-[#070b14]/90">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 via-blue-600 to-indigo-600 flex items-center justify-center font-black text-white shadow-lg shadow-cyan-500/20 group-hover:scale-105 transition-transform">
            <Scale className="w-5 h-5 text-cyan-200" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-cyan-300 bg-clip-text text-transparent">
                GlobalTaxNexus
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                RegTech v1.4
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium hidden sm:block">
              Autonomous Statutory Surveillance &amp; Entitlements
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-6 text-sm font-medium">
          <Link href="/audit" className="text-cyan-400 hover:text-cyan-300 font-semibold transition-colors">
            CSV Audit
          </Link>
          <a href="#calculator" className="text-slate-300 hover:text-cyan-400 transition-colors">
            Calculator
          </a>
          <a href="#summary-matrix" className="text-slate-300 hover:text-cyan-400 transition-colors hidden md:block">
            50-State Matrix
          </a>
          <a href="#cross-border" className="text-slate-300 hover:text-cyan-400 transition-colors hidden md:block">
            Global VAT/GST
          </a>
          <Link href="/pricing" className="text-slate-300 hover:text-cyan-400 transition-colors">
            Pricing
          </Link>
          <Link
            href="/settings/billing?org_id=org_demo"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-semibold transition-all shadow-md shadow-cyan-600/20 text-xs"
          >
            Billing Portal &rarr;
          </Link>
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-16 flex-1 w-full space-y-24">
        {/* Hero Section */}
        <div className="text-center max-w-4xl mx-auto space-y-6 pt-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 text-xs font-semibold shadow-inner">
            <Landmark className="w-4 h-4 text-cyan-400" />
            <span>Supreme Court South Dakota v. Wayfair Compliant Surveillance</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-tight">
            Surveil Multi-State Economic Nexus{' '}
            <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400 bg-clip-text text-transparent">
              Before Audit Exposure
            </span>
          </h1>

          <p className="text-lg text-slate-300 leading-relaxed max-w-2xl mx-auto">
            Continuously evaluate sales volume and transaction count across 50 US State Departments of Revenue and 48 international VAT regimes. Backed by cryptographic Stripe subscription entitlement gating.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link
              href="/audit"
              className="px-7 py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition-all shadow-lg shadow-cyan-500/25 flex items-center gap-2 text-sm"
            >
              Upload Transactions CSV &rarr;
            </Link>
            <a
              href="#calculator"
              className="px-7 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700/80 font-semibold transition-colors text-sm"
            >
              Test State Thresholds
            </a>
          </div>
          {/* Above-The-Fold SXO Lead Capture Estimator */}
          <div className="pt-8">
            <InstantNexusLeadCapture />
          </div>

        </div>

        {/* Real-Time Compliance Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="p-6 rounded-2xl bg-[#0c1222] border border-slate-800/80 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Scale className="w-4 h-4 text-cyan-400" />
              US State Coverage
            </div>
            <div className="text-3xl font-black text-white tracking-tight">50 / 50 States</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Every Department of Revenue tracked including 5 non-sales tax states (AK, DE, MT, NH, OR).
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0c1222] border border-slate-800/80 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              Threshold Sensitivity
            </div>
            <div className="text-3xl font-black text-white tracking-tight">$100k - $500k</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Automated trigger tracking across revenue-only and 200-transaction dual threshold rules.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0c1222] border border-slate-800/80 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-400" />
              Cross-Border Regimes
            </div>
            <div className="text-3xl font-black text-white tracking-tight">48 Global Hubs</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              International VAT, GST, and digital service tax thresholds for UK, EU OSS, Canada, and Australia.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0c1222] border border-slate-800/80 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-purple-400" />
              Entitlement Latency
            </div>
            <div className="text-3xl font-black text-white tracking-tight">&lt; 15ms Gate</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              In-memory evaluation backed by PostgreSQL monotonic webhook ordering guards.
            </p>
          </div>
        </div>

        {/* Architectural Pipeline Section */}
        <div className="border border-slate-800/80 rounded-3xl bg-[#0c1222]/70 p-8 lg:p-10 backdrop-blur-md space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              Regulatory Architecture
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Immutable Ledger Pipeline
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              From synthetic webhook ingestion to real-time statutory enforcement.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 pt-2">
            <div className="space-y-3 p-5 rounded-2xl bg-slate-900/60 border border-slate-800/60">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center font-bold text-xs">
                01
              </div>
              <h3 className="text-sm font-bold text-slate-100">Stripe Ingestion Ledger</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Atomic webhook delivery with HMAC-SHA256 signature verification and replay protection.
              </p>
            </div>

            <div className="space-y-3 p-5 rounded-2xl bg-slate-900/60 border border-slate-800/60">
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold text-xs">
                02
              </div>
              <h3 className="text-sm font-bold text-slate-100">Statutory Surveillance</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Calculates rolling 12-month gross revenue and order counts against current statutory thresholds.
              </p>
            </div>

            <div className="space-y-3 p-5 rounded-2xl bg-slate-900/60 border border-slate-800/60">
              <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center font-bold text-xs">
                03
              </div>
              <h3 className="text-sm font-bold text-slate-100">Entitlement Gating</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Applies monotonic state guards (402 / 403) when jurisdiction or rule check quotas are reached.
              </p>
            </div>

            <div className="space-y-3 p-5 rounded-2xl bg-slate-900/60 border border-slate-800/60">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold text-xs">
                04
              </div>
              <h3 className="text-sm font-bold text-slate-100">Immutable Audit Vault</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Exports verifiable CSV audit trails for tax attorneys and state auditors with timestamp proofs.
              </p>
            </div>
          </div>
        </div>


        {/* Interactive Calculator Section */}
        <div id="calculator" className="scroll-mt-24 space-y-6">
          <div className="border-t border-slate-800/80 pt-12">
            <div className="mb-6">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                Live Statutory Simulator
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
                Multi-State Nexus Threshold Calculator
              </h2>
              <p className="text-sm text-slate-400 mt-1 max-w-2xl">
                Simulate your gross sales volume and transaction count across statutory thresholds with real-time exposure status.
              </p>
            </div>

            <div className="bg-[#0c1222]/90 rounded-3xl border border-slate-800 p-6 lg:p-8 backdrop-blur-md shadow-2xl">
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
        <div id="summary-matrix" className="scroll-mt-24 space-y-6">
          <div className="border-t border-slate-800/80 pt-12">
            <div className="mb-6">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                State Jurisdictions Directory
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
                Continuous 50-State Statutory Surveillance
              </h2>
              <p className="text-sm text-slate-400 mt-1 max-w-2xl">
                Active statutory rule tracking across all 50 State DORs with cryptographic 402/403 entitlement-gated CSV export vaults.
              </p>
            </div>

            <div className="bg-[#0c1222]/90 rounded-3xl border border-slate-800 p-6 lg:p-8 backdrop-blur-md shadow-2xl">
              <MultiStateNexusSummary />
            </div>
          </div>
        </div>

        {/* Cross-Border VAT/GST Regimes Showcase */}
        <div id="cross-border" className="scroll-mt-24 space-y-6">
          <div className="border-t border-slate-800/80 pt-12">
            <div className="mb-6">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                International Compliance Hub
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
                Cross-Border Digital Services VAT &amp; GST
              </h2>
              <p className="text-sm text-slate-400 mt-1 max-w-2xl">
                Non-resident digital service providers must monitor extraterritorial thresholds across sovereign tax regimes.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl bg-[#0c1222]/90 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-2xl">🇪🇺</span>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    EU One Stop Shop
                  </span>
                </div>
                <h3 className="font-bold text-white">European Union (OSS)</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  €10,000 pan-EU threshold for cross-border B2C digital services. Above this threshold, VAT must be remitted via OSS or individual member state registration.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-[#0c1222]/90 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-2xl">🇬🇧</span>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                    HMRC Statutory
                  </span>
                </div>
                <h3 className="font-bold text-white">United Kingdom (VAT)</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  £90,000 statutory VAT registration threshold. For non-established taxable persons supplying digital services to UK consumers, registration is mandatory from £0.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-[#0c1222]/90 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-2xl">🇨🇦</span>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    CRA Digital Economy
                  </span>
                </div>
                <h3 className="font-bold text-white">Canada (GST/HST)</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  $30,000 CAD rolling 12-month threshold for non-resident cross-border digital economy businesses supplying Canadian consumers.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <GlobalFooter />
    </div>
  );
}
