import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Scale, Briefcase, ArrowRight, ShieldAlert, FileSpreadsheet, Layers, Sparkles } from 'lucide-react';
import { INDUSTRY_GUIDES } from '@/lib/industries';
import GlobalFooter from '@/app/components/GlobalFooter';

export const metadata: Metadata = {
  title: 'Industry Sales Tax Compliance Guides (2026) | GlobalTaxNexus',
  description:
    'Industry-specific sales tax compliance guides for Dropshipping, SaaS & AI APIs, Digital Products, Subscription Boxes, Mobile Apps, Amazon FBA, Shopify, and Wholesalers.',
  alternates: {
    canonical: 'https://globaltaxnexus.com/industries',
  },
};

export default function IndustriesDirectoryPage() {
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
            <Briefcase className="w-3.5 h-3.5" />
            Vertical Compliance Guides &bull; 2026 Industry Tax Matrices
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Industry Sales Tax &amp; Nexus Guides
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            Every business model faces distinct tax hurdles: dropshippers battle tri-party resale certificates, AI companies navigate data processing rules, and Amazon FBA merchants trigger physical nexus across dozens of fulfillment centers. Explore your sector&apos;s statutory guide below.
          </p>

          <div className="pt-2 flex flex-wrap gap-4">
            <Link
              href="/audit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md shadow-cyan-500/20"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Upload Transaction CSV &rarr;
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {INDUSTRY_GUIDES.map((item) => (
            <Link
              key={item.slug}
              href={`/industries/${item.slug}`}
              className="p-7 rounded-3xl bg-[#0c1222]/90 border border-slate-800/80 hover:border-cyan-500/50 hover:bg-slate-900/60 transition group flex flex-col justify-between space-y-5 shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 font-mono text-xs font-semibold border border-cyan-500/20">
                    <Sparkles className="w-3 h-3" />
                    {item.name}
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition" />
                </div>

                <h2 className="text-xl font-bold text-white group-hover:text-cyan-300 transition leading-snug">
                  {item.headline}
                </h2>

                <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                  {item.summary}
                </p>

                <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800/80 text-[11px] text-rose-300/90 leading-relaxed">
                  <strong className="text-white block pb-0.5">Primary Audit Risk:</strong>
                  {item.primaryRisk}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-800 text-xs font-semibold text-cyan-400 group-hover:text-cyan-300">
                <span>Read Full Industry Guide &amp; Tax Matrix</span>
                <span className="font-mono text-[11px] text-slate-500 group-hover:text-slate-400">
                  {item.taxabilityMatrix.length} Rules Analyzed &rarr;
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2.5 leading-relaxed">
          <ShieldAlert className="w-4 h-4 shrink-0 text-cyan-400 mt-0.5" />
          <span>
            <strong className="text-slate-300">Industry Compliance Notice: </strong>
            Industry classification codes (NAICS) and business model nuances impact state tax sourcing. Run your transaction audit through GlobalTaxNexus before filing state returns.
          </span>
        </div>
      </main>

      <GlobalFooter />
    </div>
  );
}
