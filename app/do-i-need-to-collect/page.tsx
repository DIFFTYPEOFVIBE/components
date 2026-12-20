import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Scale, HelpCircle, ArrowRight, ShieldAlert, FileSpreadsheet, CheckCircle2, AlertTriangle } from 'lucide-react';
import { DECISION_ENGINE_DATA } from '@/lib/decisionEngine';
import GlobalFooter from '@/app/components/GlobalFooter';

export const metadata: Metadata = {
  title: 'Do I Need to Collect Sales Tax? (2026) | 50-State Decision Engine',
  description:
    'Interactive 50-state compliance decision engine. Find out if your business must collect sales tax based on physical nexus, Wayfair economic thresholds, and marketplace exemptions.',
  alternates: {
    canonical: 'https://globaltaxnexus.com/do-i-need-to-collect',
  },
};

export default function DoINeedToCollectDirectoryPage() {
  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col justify-between selection:bg-cyan-500 selection:text-black">
      <header className="border-b border-slate-800/80 px-6 lg:px-12 py-4 flex items-center justify-between max-w-7xl mx-auto w-full backdrop-blur-md sticky top-0 z-40 bg-[#070b14]/90">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 via-blue-600 to-indigo-600 flex items-center justify-center font-black text-white shadow-lg shadow-cyan-500/20">
            <Scale className="w-5 h-5 text-cyan-200" />
          </div>
          <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-cyan-300 bg-clip-text text-transparent">
            GlobalTaxNexus
          </span>
        </Link>

        <nav className="flex items-center gap-6 text-sm font-medium">
          <Link href="/audit" className="text-cyan-400 hover:text-cyan-300 font-semibold">
            CSV Audit
          </Link>
          <Link href="/rates" className="text-slate-300 hover:text-cyan-400">
            Tax Rates
          </Link>
          <Link href="/pricing" className="text-slate-300 hover:text-cyan-400">
            Pricing
          </Link>
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-12 flex-1 w-full space-y-10">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-semibold">
            <HelpCircle className="w-3.5 h-3.5" />
            Interactive 50-State Decision Engine &bull; Updated for 2026
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Do I Need to Collect Sales Tax in Your Customer&apos;s State?
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            Every out-of-state remote seller, eCommerce merchant, and SaaS business must evaluate four factors: physical presence (remote workers/FBA inventory), economic nexus volume ($100k-$500k), marketplace facilitator collection, and product taxability. Select a state below to run your statutory evaluation.
          </p>

          <div className="pt-2 flex flex-wrap gap-4">
            <Link
              href="/audit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md shadow-cyan-500/20"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Upload Transactions CSV to Audit All States &rarr;
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {DECISION_ENGINE_DATA.map((item) => (
            <Link
              key={item.slug}
              href={`/do-i-need-to-collect/${item.slug}`}
              className="p-6 rounded-2xl bg-[#0c1222]/90 border border-slate-800/80 hover:border-cyan-500/50 hover:bg-slate-900/60 transition group flex flex-col justify-between space-y-4 shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-400 font-mono text-xs font-bold flex items-center justify-center border border-cyan-500/20">
                      {item.stateCode}
                    </span>
                    <h2 className="text-base font-bold text-white group-hover:text-cyan-300 transition">
                      {item.stateName}
                    </h2>
                  </div>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                      item.dorAuditAggressiveness === 'Very High'
                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        : item.dorAuditAggressiveness === 'High'
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    }`}
                  >
                    {item.dorAuditAggressiveness} Audit Risk
                  </span>
                </div>

                <div className="space-y-1 text-xs">
                  <span className="text-slate-500 block text-[11px] font-medium">Statutory Economic Threshold:</span>
                  <p className="text-slate-300 text-xs line-clamp-2">
                    {item.economicThresholdSummary}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-800/60 space-y-1.5 text-[11px] text-slate-400">
                  <div className="flex items-center gap-1.5 text-slate-300 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>Physical Nexus: <strong className="text-white">Employees, 3PLs, FBA</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">Penalties: up to 25% + statutory interest</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs font-semibold text-cyan-400 group-hover:text-cyan-300">
                <span>Run {item.stateName} Decision Flow</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
              </div>
            </Link>
          ))}
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2.5 leading-relaxed">
          <ShieldAlert className="w-4 h-4 shrink-0 text-cyan-400 mt-0.5" />
          <span>
            <strong className="text-slate-300">Compliance Disclaimer: </strong>
            Decisions are evaluated against state statutes and published revenue rulings. Out-of-state sellers with physical presence or over $100k-$500k in gross receipts must register with the state Department of Revenue.
          </span>
        </div>
      </main>

      <GlobalFooter />
    </div>
  );
}
