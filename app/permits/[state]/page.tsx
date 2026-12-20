import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  Scale,
  FileText,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  ExternalLink,
  FileSpreadsheet,
  CheckCircle2,
  Landmark,
} from 'lucide-react';
import { STATE_PERMIT_GUIDES, StatePermitGuide } from '@/lib/permits';
import { US_JURISDICTIONS, REGULATORY_DISCLAIMER } from '@/lib/jurisdictions';
import NexusThresholdCalculator from '@/components/compliance/NexusThresholdCalculator';
import GlobalFooter from '@/app/components/GlobalFooter';

interface PermitPageProps {
  params: { state: string };
}

export async function generateStaticParams() {
  return STATE_PERMIT_GUIDES.map((p) => ({ state: p.slug }));
}

export async function generateMetadata({ params }: PermitPageProps): Promise<Metadata> {
  const permit = STATE_PERMIT_GUIDES.find((p) => p.slug === params.state);
  if (!permit) return { title: 'State Permit Not Found' };

  return {
    title: `How to Get a ${permit.stateName} Sales Tax Permit (${permit.formName}) | GlobalTaxNexus`,
    description: `Official 2026 application guide for the ${permit.stateName} ${permit.formName}: ${permit.filingFee}, ${permit.processingTime}, and direct ${permit.agencyName} portal registration.`,
    alternates: {
      canonical: `https://globaltaxnexus.com/permits/${permit.slug}`,
    },
  };
}

export default function StatePermitPage({ params }: PermitPageProps) {
  const permit = STATE_PERMIT_GUIDES.find((p) => p.slug === params.state);
  if (!permit) notFound();

  const j = US_JURISDICTIONS.find((item) => item.slug === permit.slug) || US_JURISDICTIONS[0];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `How much does a ${permit.stateName} sales tax permit cost?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `The application fee for a ${permit.stateName} sales tax permit (${permit.formName}) is ${permit.filingFee}.`,
        },
      },
      {
        '@type': 'Question',
        name: `How long does it take to get a sales tax permit in ${permit.stateName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `In ${permit.stateName}, processing takes approximately ${permit.processingTime}.`,
        },
      },
      {
        '@type': 'Question',
        name: `Where do I apply for a ${permit.stateName} sales tax permit?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Businesses apply directly with ${permit.agencyName} via their online portal at ${permit.agencyUrl}.`,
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
          <Link href="/permits" className="text-slate-300 hover:text-cyan-400">
            All Permits
          </Link>
          <Link href="/jurisdictions" className="text-slate-300 hover:text-cyan-400">
            50-State Matrix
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
        <Link href="/permits" className="hover:text-slate-300">Permits</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-slate-200 font-medium">{permit.stateName}</span>
      </div>

      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-8 flex-1 w-full space-y-10">
        <div className="max-w-4xl space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              {permit.stateCode} &bull; {permit.filingFee}
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            How to Get a Sales Tax Permit in {permit.stateName}
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Official registration instructions, required document checklist, and electronic filing portal links for the {permit.agencyName} {permit.formName}.
          </p>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Application Fee</div>
            <div className="text-xl font-black text-white mt-1">{permit.filingFee}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">State permit issuance</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">Processing Time</div>
            <div className="text-sm font-bold text-white mt-1">{permit.processingTime}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Electronic filing speed</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-400">Official Portal</div>
            <div className="text-xs font-bold text-white mt-1 truncate">{permit.formName}</div>
            <a href={permit.agencyUrl} target="_blank" rel="noopener noreferrer" className="text-[11px] text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 mt-0.5 font-semibold">
              Launch Portal <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-purple-400">Economic Nexus Trigger</div>
            <div className="text-xs font-bold text-white mt-1">{permit.statutoryThreshold}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">{permit.marketplaceLaw}</div>
          </div>
        </div>

        {/* 4-Step Registration Guide */}
        <div className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Step-by-Step Registration Checklist
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800 space-y-2">
              <div className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center font-bold">1</div>
              <h3 className="font-bold text-white">Confirm Nexus</h3>
              <p className="text-slate-400">Verify trailing 12-month sales exceed {permit.statutoryThreshold} before submitting.</p>
            </div>

            <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800 space-y-2">
              <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold">2</div>
              <h3 className="font-bold text-white">Gather Entity Info</h3>
              <p className="text-slate-400">Collect Federal EIN, Secretary of State file number, NAICS code, and officer ID.</p>
            </div>

            <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800 space-y-2">
              <div className="w-7 h-7 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center font-bold">3</div>
              <h3 className="font-bold text-white">Apply Online</h3>
              <p className="text-slate-400">Submit electronic form {permit.formName} directly through {permit.agencyName}.</p>
            </div>

            <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800 space-y-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold">4</div>
              <h3 className="font-bold text-white">Configure Tax Rates</h3>
              <p className="text-slate-400">Enter permit number into Stripe Tax or Shopify to begin remitting sales tax.</p>
            </div>
          </div>
        </div>


        {/* Embedded Calculator Section */}
        <div className="space-y-4">
          <div className="border-t border-slate-800 pt-8">
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              {permit.stateName} Nexus Simulator
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Verify your numbers before filing your {permit.formName} with {permit.agencyName}.
            </p>
          </div>

          <div className="p-6 sm:p-8 rounded-3xl bg-[#0c1222] border border-slate-800">
            <NexusThresholdCalculator
              stateSlug={permit.slug}
              stateName={permit.stateName}
              stateCode={permit.stateCode}
              defaultRevenueThreshold={j.revenueThreshold || 100000}
              defaultTransactionThreshold={j.transactionThreshold}
            />
          </div>
        </div>

        {/* Action CTA */}
        <div className="p-8 rounded-3xl bg-gradient-to-r from-blue-950/40 via-[#0c1222] to-cyan-950/40 border border-cyan-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1 max-w-xl">
            <h3 className="text-lg font-bold text-white">
              Audit Trailing Orders Across All 50 States
            </h3>
            <p className="text-xs text-slate-400">
              Drop your transactions CSV to calculate exact exposure before applying for permits.
            </p>
          </div>

          <Link
            href="/audit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/20 shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Launch 50-State Audit &rarr;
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
