import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Scale, CheckCircle2, ArrowRight, ShieldAlert, FileSpreadsheet, Sparkles, Layers } from 'lucide-react';
import { COMPETITORS } from '@/lib/competitors';
import GlobalFooter from '@/app/components/GlobalFooter';

export const metadata: Metadata = {
  title: 'Sales Tax Software Comparisons & Alternatives (2026) | GlobalTaxNexus',
  description:
    'Compare GlobalTaxNexus against Avalara, TaxJar, Anrok, and Stripe Tax. Unbiased feature matrices, pricing transparency, contract terms, and self-serve audit capabilities.',
  alternates: {
    canonical: 'https://globaltaxnexus.com/compare',
  },
};

export default function CompareDirectoryPage() {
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
            <Layers className="w-3.5 h-3.5" />
            Commercial Buyer Guide &bull; 2026 Sales Tax Software Evaluations
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            How GlobalTaxNexus Compares to Industry Alternatives
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            Legacy sales tax providers trap growing merchants in multi-year $5,000+ contracts with opaque volume tiers. GlobalTaxNexus is built for modern finance teams, e-commerce founders, and cross-border SaaS exporters who require transparent self-serve pricing ($49–$399/mo) and instant in-browser CSV auditing.
          </p>

          <div className="pt-2 flex flex-wrap gap-4">
            <Link
              href="/audit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md shadow-cyan-500/20"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Upload Free Transaction CSV &rarr;
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {COMPETITORS.map((item) => (
            <Link
              key={item.slug}
              href={`/compare/${item.slug}`}
              className="p-7 rounded-3xl bg-[#0c1222]/90 border border-slate-800/80 hover:border-cyan-500/50 hover:bg-slate-900/60 transition group flex flex-col justify-between space-y-5 shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 font-mono text-xs font-semibold border border-cyan-500/20">
                    <Sparkles className="w-3 h-3" />
                    vs. {item.name}
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition" />
                </div>

                <h2 className="text-xl font-bold text-white group-hover:text-cyan-300 transition leading-snug">
                  {item.headline}
                </h2>

                <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                  {item.summary}
                </p>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/60 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px] font-medium">GlobalTaxNexus:</span>
                    <span className="font-mono font-bold text-cyan-400 text-xs">
                      $49 - $399 / mo
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px] font-medium">{item.name}:</span>
                    <span className="font-mono font-bold text-slate-300 text-xs truncate block">
                      {item.competitorPricing.split('(')[0]}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-800 text-xs font-semibold text-cyan-400 group-hover:text-cyan-300">
                <span>View Full Feature Comparison &rarr;</span>
                <span className="font-mono text-[11px] text-slate-500">
                  {item.comparisonMatrix.length} Points Evaluated
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2.5 leading-relaxed">
          <ShieldAlert className="w-4 h-4 shrink-0 text-cyan-400 mt-0.5" />
          <span>
            <strong className="text-slate-300">Editorial Disclaimer: </strong>
            Competitor pricing and terms reflect publicly published commercial schedules and customer reports. Product names, logos, and brands are property of their respective owners.
          </span>
        </div>
      </main>

      <GlobalFooter />
    </div>
  );
}
