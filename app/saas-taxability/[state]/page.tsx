import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  Scale,
  Code2,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  ExternalLink,
  CheckCircle2,
  FileSpreadsheet,
} from 'lucide-react';
import { SAAS_TAXABILITY_RULES, SaasTaxabilityRule } from '@/lib/saasTaxability';
import { US_JURISDICTIONS, REGULATORY_DISCLAIMER } from '@/lib/jurisdictions';
import NexusThresholdCalculator from '@/components/compliance/NexusThresholdCalculator';
import GlobalFooter from '@/app/components/GlobalFooter';

interface SaasPageProps {
  params: { state: string };
}

export async function generateStaticParams() {
  return SAAS_TAXABILITY_RULES.map((r) => ({ state: r.slug }));
}

export async function generateMetadata({ params }: SaasPageProps): Promise<Metadata> {
  const rule = SAAS_TAXABILITY_RULES.find((r) => r.slug === params.state);
  if (!rule) return { title: 'State Not Found' };

  return {
    title: `Is SaaS Taxable in ${rule.stateName}? (2026 Sales Tax Guide) | GlobalTaxNexus`,
    description: `2026 guidance on SaaS taxability in ${rule.stateName}: ${rule.taxabilityStatus} (${rule.rateSummary}), ${rule.statutoryBasis}, and B2B cloud software exemptions.`,
    alternates: {
      canonical: `https://globaltaxnexus.com/saas-taxability/${rule.slug}`,
    },
  };
}

export default function StateSaasTaxabilityPage({ params }: SaasPageProps) {
  const rule = SAAS_TAXABILITY_RULES.find((r) => r.slug === params.state);
  if (!rule) notFound();

  const j = US_JURISDICTIONS.find((item) => item.slug === rule.slug) || US_JURISDICTIONS[0];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `Is SaaS taxable in ${rule.stateName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `In ${rule.stateName}, Software as a Service is classified as ${rule.taxabilityStatus}. ${rule.detailedGuidance}`,
        },
      },
      {
        '@type': 'Question',
        name: `What is the legal statutory basis for SaaS sales tax in ${rule.stateName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `The statutory basis in ${rule.stateName} is governed by ${rule.statutoryBasis}.`,
        },
      },
      {
        '@type': 'Question',
        name: `Are B2B software sales exempt in ${rule.stateName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: rule.b2bExemption,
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
          <Link href="/saas-taxability" className="text-slate-300 hover:text-cyan-400">
            All States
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
        <Link href="/saas-taxability" className="hover:text-slate-300">SaaS Taxability</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-slate-200 font-medium">{rule.stateName}</span>
      </div>

      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-8 flex-1 w-full space-y-10">
        <div className="max-w-4xl space-y-3">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${
              rule.taxabilityStatus === 'Taxable'
                ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                : rule.taxabilityStatus === 'Partially Taxable'
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
            }`}>
              STATUS: {rule.taxabilityStatus.toUpperCase()}
            </span>
            <span className="text-xs text-slate-400">{rule.rateSummary}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Is SaaS Taxable in {rule.stateName}?
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            {rule.detailedGuidance}
          </p>
        </div>

        {/* Statutory Breakdown Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-cyan-400">Statutory Citation</div>
            <div className="text-sm font-bold text-white">{rule.statutoryBasis}</div>
            <p className="text-xs text-slate-400">Governing administrative rule and tax code citation.</p>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-400">B2B Exemption Rules</div>
            <div className="text-xs font-semibold text-slate-200">{rule.b2bExemption}</div>
            <p className="text-xs text-slate-400">Corporate purchasing &amp; resale certificate applicability.</p>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-purple-400">Custom Software</div>
            <div className="text-xs font-semibold text-slate-200">{rule.customSoftwareExemption}</div>
            <p className="text-xs text-slate-400">Prewritten vs bespoke programming distinctions.</p>
          </div>
        </div>

        {/* Embedded Calculator Section */}
        <div className="space-y-4">
          <div className="border-t border-slate-800 pt-8">
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              {rule.stateName} SaaS Nexus Threshold Simulator
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Out-of-state SaaS providers must track economic nexus volume ($ {j.revenueThreshold ? j.revenueThreshold.toLocaleString() : '100,000'} limit) regardless of software taxability.
            </p>
          </div>

          <div className="p-6 sm:p-8 rounded-3xl bg-[#0c1222] border border-slate-800">
            <NexusThresholdCalculator
              stateSlug={rule.slug}
              stateName={rule.stateName}
              stateCode={rule.stateCode}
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
