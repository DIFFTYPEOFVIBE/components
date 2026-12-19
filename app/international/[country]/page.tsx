import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  Scale,
  Globe,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  ExternalLink,
  FileSpreadsheet,
  Landmark,
} from 'lucide-react';
import { INTERNATIONAL_REGIMES, InternationalRegime } from '@/lib/internationalRegimes';
import { REGULATORY_DISCLAIMER } from '@/lib/jurisdictions';
import GlobalFooter from '@/app/components/GlobalFooter';

interface CountryPageProps {
  params: { country: string };
}

export async function generateStaticParams() {
  return INTERNATIONAL_REGIMES.map((r) => ({ country: r.slug }));
}

export async function generateMetadata({ params }: CountryPageProps): Promise<Metadata> {
  const regime = INTERNATIONAL_REGIMES.find((r) => r.slug === params.country);
  if (!regime) return { title: 'Country Not Found' };

  return {
    title: `${regime.countryName} Digital Services ${regime.regimeType} Threshold (2026) | GlobalTaxNexus`,
    description: `Official 2026 cross-border digital compliance guide for ${regime.countryName}: ${regime.statutoryThreshold}, ${regime.standardRate} tax rate, and ${regime.taxAuthority} registration requirements.`,
    alternates: {
      canonical: `https://globaltaxnexus.com/international/${regime.slug}`,
    },
  };
}

export default function CountryRegimePage({ params }: CountryPageProps) {
  const regime = INTERNATIONAL_REGIMES.find((r) => r.slug === params.country);
  if (!regime) notFound();

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `What is the VAT/GST threshold for foreign digital sellers in ${regime.countryName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `In ${regime.countryName}, the statutory threshold is ${regime.statutoryThreshold} (${regime.thresholdUsdApprox}).`,
        },
      },
      {
        '@type': 'Question',
        name: `Does the B2B reverse charge apply in ${regime.countryName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: regime.b2bReverseCharge,
        },
      },
      {
        '@type': 'Question',
        name: `What digital services are subject to tax in ${regime.countryName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: regime.digitalScope,
        },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col justify-between selection:bg-cyan-500 selection:text-black">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      {/* Header */}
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
          <Link href="/international" className="text-slate-300 hover:text-cyan-400">
            All Regimes
          </Link>
          <Link href="/pricing" className="text-slate-300 hover:text-cyan-400">
            Pricing
          </Link>
        </nav>
      </header>

      {/* Breadcrumbs */}
      <div className="max-w-7xl mx-auto px-6 lg:px-12 pt-6 w-full text-xs text-slate-500 flex items-center gap-2">
        <Link href="/" className="hover:text-slate-300">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/international" className="hover:text-slate-300">International</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-slate-200 font-medium">{regime.countryName}</span>
      </div>

      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-8 flex-1 w-full space-y-10">
        <div className="max-w-4xl space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{regime.flag}</span>
            <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              {regime.regimeType} &bull; {regime.standardRate} Standard Rate
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            {regime.countryName} Digital Services {regime.regimeType} Compliance Guide
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Statutory requirements, threshold calculation rules, and non-resident digital services tax obligations under {regime.taxAuthority}.
          </p>
        </div>

        {/* Statutory Metrics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Statutory Threshold</div>
            <div className="text-lg font-black text-white mt-1">{regime.statutoryThreshold}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{regime.thresholdUsdApprox}</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">Standard Tax Rate</div>
            <div className="text-2xl font-black text-white mt-1">{regime.standardRate}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{regime.currency} currency</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-400">Tax Authority</div>
            <div className="text-xs font-bold text-white mt-1 truncate">{regime.taxAuthority}</div>
            <a href={regime.authorityUrl} target="_blank" rel="noopener noreferrer" className="text-[11px] text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 mt-0.5">
              Official Portal <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-purple-400">Statutory Framework</div>
            <div className="text-xs font-bold text-white mt-1 line-clamp-2">{regime.legalBasis}</div>
          </div>
        </div>

        {/* Detailed Guidelines */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl bg-[#0c1222] border border-slate-800 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              B2B Reverse Charge Mechanism
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {regime.b2bReverseCharge}
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-[#0c1222] border border-slate-800 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-400 flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-400" />
              Scope of Digital Services Covered
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {regime.digitalScope}
            </p>
          </div>
        </div>

        {/* Action CTA Card */}
        <div className="p-8 rounded-3xl bg-gradient-to-r from-blue-950/40 via-[#0c1222] to-cyan-950/40 border border-cyan-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1 max-w-xl">
            <h3 className="text-lg font-bold text-white">
              Audit Trailing Sales Against {regime.countryName} Thresholds
            </h3>
            <p className="text-xs text-slate-400">
              Upload your customer transactions CSV to calculate exact exposure across {regime.countryName} and all 50 US states.
            </p>
          </div>

          <Link
            href="/audit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/20 shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Launch Free CSV Audit &rarr;
          </Link>
        </div>

        {/* Legal Disclaimer */}
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2.5 leading-relaxed">
          <ShieldAlert className="w-4 h-4 shrink-0 text-cyan-400 mt-0.5" />
          <span>
            <strong className="text-slate-300">Regulatory Technology Notice: </strong>
            {REGULATORY_DISCLAIMER}
          </span>
        </div>
      </main>

      <GlobalFooter />

      </main>
    </div>
  );
}
