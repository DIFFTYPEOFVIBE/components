import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Scale, Percent, ArrowRight, ShieldAlert, FileSpreadsheet, Truck, ShoppingBag } from 'lucide-react';
import { STATE_TAX_RATES_ALL } from '@/lib/rates';
import GlobalFooter from '@/app/components/GlobalFooter';

export const metadata: Metadata = {
  title: 'State Sales Tax Rates (2026) | Base & Local Combined Rates Matrix',
  description:
    'Complete 50-state sales tax rates directory for 2026. Explore state base rates, average combined local rates, origin vs destination sourcing, and shipping taxability.',
  alternates: {
    canonical: 'https://globaltaxnexus.com/rates',
  },
};

export default function RatesDirectoryPage() {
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
          <Link href="/jurisdictions" className="text-slate-300 hover:text-cyan-400">
            50-State Matrix
          </Link>
          <Link href="/pricing" className="text-slate-300 hover:text-cyan-400">
            Pricing
          </Link>
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-12 flex-1 w-full space-y-10">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-semibold">
            <Percent className="w-3.5 h-3.5" />
            50-State Statutory Rates &bull; Updated for 2026 Sourcing Rules
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            US State Sales Tax Rates &amp; Local Surtax Directory
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            State-level sales tax rates range from 0% in NOMAD states up to 7.25% in California, with combined local municipal surtaxes pushing total checkout rates past 10%. Explore each state&apos;s statutory rate, tax sourcing model, and delivery fee rules.
          </p>

          <div className="pt-2 flex flex-wrap gap-4">
            <Link
              href="/audit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md shadow-cyan-500/20"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Audit Transaction CSV For All States &rarr;
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {STATE_TAX_RATES_ALL.map((item) => (
            <Link
              key={item.slug}
              href={`/rates/${item.slug}`}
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
                  <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {item.sourcingRule}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/60 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">State Base Rate</span>
                    <span className="font-mono font-bold text-cyan-400 text-sm">
                      {item.stateRateFormatted}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Avg Combined Rate</span>
                    <span className="font-mono font-bold text-white text-sm">
                      {item.avgCombinedRateFormatted}
                    </span>
                  </div>
                </div>

                <div className="space-y-1 text-[11px] text-slate-400 pt-1">
                  <div className="flex items-center gap-1.5">
                    <Truck className="w-3 h-3 text-slate-500 shrink-0" />
                    <span>Shipping: <strong className="text-slate-300">{item.shippingTaxable}</strong></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ShoppingBag className="w-3 h-3 text-slate-500 shrink-0" />
                    <span>Groceries: <strong className="text-slate-300">{item.groceryTaxability}</strong></span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs font-semibold text-cyan-400 group-hover:text-cyan-300">
                <span>View Full Rate Breakdown</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
              </div>
            </Link>
          ))}
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2.5 leading-relaxed">
          <ShieldAlert className="w-4 h-4 shrink-0 text-cyan-400 mt-0.5" />
          <span>
            <strong className="text-slate-300">Statutory Notice: </strong>
            Sales tax rates and local municipal jurisdictions are subject to quarterly legislative updates. Always audit your business sales volume with GlobalTaxNexus CSV engine or consult your state Department of Revenue.
          </span>
        </div>
      </main>

      <GlobalFooter />
    </div>
  );
}
