import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  Landmark,
  Scale,
  ShieldCheck,
  ExternalLink,
  ChevronRight,
  ShieldAlert,
  FileText,
  FileSpreadsheet,
} from 'lucide-react';
import { US_JURISDICTIONS, Jurisdiction, REGULATORY_DISCLAIMER } from '@/lib/jurisdictions';
import NexusThresholdCalculator from '@/components/compliance/NexusThresholdCalculator';
import GlobalFooter from '@/components/GlobalFooter';

interface StatePageProps {
  params: { state: string };
}

export async function generateStaticParams() {
  return US_JURISDICTIONS.map((j) => ({ state: j.slug }));
}

export async function generateMetadata({ params }: StatePageProps): Promise<Metadata> {
  const j = US_JURISDICTIONS.find((item) => item.slug === params.state);
  if (!j) return { title: 'Jurisdiction Not Found' };

  const thresholdText = j.revenueThreshold
    ? `$${(j.revenueThreshold / 1000).toFixed(0)},000`
    : 'No General Sales Tax';

  return {
    title: `${j.name} Sales Tax Economic Nexus Threshold (2026) | GlobalTaxNexus`,
    description: `Official 2026 economic nexus guidance for ${j.name}: ${thresholdText} statutory threshold, ${j.marketplaceLaw}, and ${j.agencyName} registration rules.`,
    alternates: {
      canonical: `https://globaltaxnexus.com/jurisdictions/${j.slug}`,
    },
  };
}

export default function StateJurisdictionPage({ params }: StatePageProps) {
  const j = US_JURISDICTIONS.find((item) => item.slug === params.state);
  if (!j) notFound();

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `What is the sales tax economic nexus threshold in ${j.name}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: j.revenueThreshold
            ? `In ${j.name}, an out-of-state seller establishes economic nexus when gross sales exceed $${j.revenueThreshold.toLocaleString()} in the current or previous calendar year under ${j.marketplaceLaw}.`
            : `${j.name} has no general statewide sales tax.`,
        },
      },
      {
        '@type': 'Question',
        name: `Do marketplace sales count toward the ${j.name} economic nexus threshold?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Under ${j.marketplaceLaw}, marketplace sales through facilitators like Amazon and Walmart generally count toward calculating the economic nexus threshold, but the facilitator is responsible for remitting the tax.`,
        },
      },
      {
        '@type': 'Question',
        name: `How do I register for a sales tax permit in ${j.name}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Businesses register directly with ${j.agencyName} using form ${j.formName} via their official portal at ${j.agencyUrl}.`,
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
          <Link href="/jurisdictions" className="text-slate-300 hover:text-cyan-400">
            All 50 States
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
        <Link href="/jurisdictions" className="hover:text-slate-300">Jurisdictions</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-slate-200 font-medium">{j.name}</span>
      </div>

      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-8 flex-1 w-full space-y-12">
        <div className="max-w-4xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-semibold">
            <Landmark className="w-3.5 h-3.5" />
            {j.code} Statutory Economic Nexus Guide &bull; 2026 Codification
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            {j.name} Sales Tax Economic Nexus Threshold
          </h1>
          <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
            Statutory remote seller requirements, marketplace facilitator deductions, and {j.agencyName} registration rules for out-of-state businesses.
          </p>
        </div>

        {/* Statutory Metrics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Revenue Threshold</div>
            <div className="text-2xl font-black text-white mt-1">
              {j.revenueThreshold ? `$${j.revenueThreshold.toLocaleString()}` : 'No Sales Tax'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Gross in-state volume</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">Transaction Rule</div>
            <div className="text-2xl font-black text-white mt-1">
              {j.transactionThreshold ? `${j.transactionThreshold} Orders` : 'Repealed / None'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">{j.transactionThreshold ? 'Dual threshold condition' : 'Revenue-only standard'}</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-400">State Agency</div>
            <div className="text-sm font-bold text-white mt-1 truncate">
              {j.agencyName}
            </div>
            <a href={j.agencyUrl} target="_blank" rel="noopener noreferrer" className="text-[11px] text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 mt-0.5">
              Launch Portal <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-purple-400">Marketplace Law</div>
            <div className="text-xs font-bold text-white mt-1 truncate">
              {j.marketplaceLaw}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Facilitator remittance</div>
          </div>
        </div>

        {/* Embedded Calculator */}
        <div className="space-y-4">
          <div className="border-t border-slate-800 pt-8">
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              {j.name} Nexus Exposure Simulator
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Test your direct sales, marketplace volume, and transaction numbers against current {j.name} law.
            </p>
          </div>

          <div className="p-6 sm:p-8 rounded-3xl bg-[#0c1222] border border-slate-800">
            <NexusThresholdCalculator
              stateSlug={j.slug}
              stateName={j.name}
              stateCode={j.code}
              defaultRevenueThreshold={j.revenueThreshold || 100000}
              defaultTransactionThreshold={j.transactionThreshold}
            />
          </div>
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
