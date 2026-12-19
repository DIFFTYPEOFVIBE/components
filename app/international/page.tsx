import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Scale, Globe, ArrowRight, ShieldCheck, FileSpreadsheet } from 'lucide-react';
import { INTERNATIONAL_REGIMES } from '@/lib/internationalRegimes';
import GlobalFooter from '@/app/components/GlobalFooter';

export const metadata: Metadata = {
  title: 'International Digital VAT & GST Compliance Directory (2026) | GlobalTaxNexus',
  description:
    'Complete cross-border tax directory for non-resident digital services, cloud software, and SaaS providers across UK, EU OSS, Canada, Australia, and 14+ global regimes.',
  alternates: {
    canonical: 'https://globaltaxnexus.com/international',
  },
};

export default function InternationalDirectoryPage() {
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
            US 50-State Matrix
          </Link>
          <Link href="/saas-taxability" className="text-slate-300 hover:text-cyan-400">
            SaaS Taxability
          </Link>
          <Link href="/pricing" className="text-slate-300 hover:text-cyan-400">
            Pricing
          </Link>
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-12 flex-1 w-full space-y-10">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-semibold">
            <Globe className="w-3.5 h-3.5" />
            Cross-Border Digital Services &bull; Extraterritorial VAT/GST Hub
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            International Digital VAT &amp; GST Statutory Rules
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            Non-resident digital providers, SaaS platforms, and e-commerce stores face strict cross-border tax registration mandates worldwide. Browse statutory thresholds, B2B reverse-charge rules, and tax authority portals below.
          </p>

          <div className="pt-2">
            <Link
              href="/audit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md shadow-cyan-500/20"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Audit Trailing Sales for Cross-Border Exposure &rarr;
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {INTERNATIONAL_REGIMES.map((regime) => (
            <Link
              key={regime.slug}
              href={`/international/${regime.slug}`}
              className="group p-5 rounded-2xl bg-[#0c1222] border border-slate-800 hover:border-cyan-500/50 hover:bg-slate-900/60 transition-all flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{regime.flag}</span>
                    <span className="font-bold text-white group-hover:text-cyan-300 transition-colors">
                      {regime.countryName}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                    {regime.regimeType} {regime.standardRate}
                  </span>
                </div>
                <div className="text-xs font-semibold text-cyan-400">{regime.statutoryThreshold}</div>
                <p className="text-xs text-slate-400 truncate">{regime.taxAuthority}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-500 group-hover:text-cyan-400 font-medium">
                <span>View Country Guide</span>
                <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </main>

      <GlobalFooter />
    </div>
  );
}
