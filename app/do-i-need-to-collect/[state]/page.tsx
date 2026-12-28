import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  Scale,
  HelpCircle,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  ArrowRight,
  FileSpreadsheet,
  Building2,
  FileText,
  BadgeAlert,
} from 'lucide-react';
import { DECISION_ENGINE_DATA } from '@/lib/decisionEngine';
import NexusThresholdCalculator from '@/components/NexusThresholdCalculator';
import GlobalFooter from '@/app/components/GlobalFooter';

const REGULATORY_DISCLAIMER =
  'GlobalTaxNexus provides automated statutory tax rate and nexus analysis based on published Department of Revenue schedules. This analysis is for educational and operational compliance purposes and does not constitute formal legal or certified CPA tax counsel.';

interface PageProps {
  params: Promise<{ state: string }>;
}

export async function generateStaticParams() {
  return DECISION_ENGINE_DATA.map((item) => ({
    state: item.slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { state } = await params;
  const data = DECISION_ENGINE_DATA.find((s) => s.slug === state);

  if (!data) {
    return { title: 'Sales Tax Collection Guide Not Found | GlobalTaxNexus' };
  }

  return {
    title: `Do I Need to Collect Sales Tax in ${data.stateName}? (2026 Nexus Guide) | GlobalTaxNexus`,
    description: `Determine if your business must collect sales tax in ${data.stateName}. 2026 statutory rules: ${data.economicThresholdSummary}, physical vs. economic nexus triggers, remote seller exceptions, and permit requirements.`,
    alternates: {
      canonical: `https://globaltaxnexus.com/do-i-need-to-collect/${data.slug}`,
    },
  };
}

export default async function StateCollectionDecisionPage({ params }: PageProps) {
  const { state } = await params;
  const item = DECISION_ENGINE_DATA.find((s) => s.slug === state);

  if (!item) {
    notFound();
  }

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `Do I need to collect sales tax in ${item.stateName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `You must collect sales tax in ${item.stateName} if you have physical nexus (remote employees, warehouse inventory, office) OR if you cross the statutory economic nexus threshold: ${item.economicThresholdSummary}`,
        },
      },
      {
        '@type': 'Question',
        name: `What creates physical nexus in ${item.stateName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Physical nexus in ${item.stateName} is created by having resident W-2 employees, traveling sales reps, inventory in Amazon FBA or 3PL warehouses, or leasing property inside the state.`,
        },
      },
      {
        '@type': 'Question',
        name: `What are the penalties for not collecting sales tax in ${item.stateName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.topNonCompliancePenalties,
        },
      },
    ],
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://globaltaxnexus.com',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Do I Need to Collect?',
        item: 'https://globaltaxnexus.com/do-i-need-to-collect',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: item.stateName,
        item: `https://globaltaxnexus.com/do-i-need-to-collect/${item.slug}`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col justify-between selection:bg-cyan-500 selection:text-black">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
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
          <Link href="/do-i-need-to-collect" className="text-slate-300 hover:text-cyan-400">
            All States
          </Link>
          <Link href={`/rates/${item.slug}`} className="text-slate-300 hover:text-cyan-400">
            Tax Rates
          </Link>
          <Link href={`/permits/${item.slug}`} className="text-slate-300 hover:text-cyan-400">
            Permit
          </Link>
          <Link href="/audit" className="text-cyan-400 hover:text-cyan-300 font-semibold">
            CSV Audit
          </Link>
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-10 flex-1 w-full space-y-10">
        {/* Breadcrumbs */}
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link href="/do-i-need-to-collect" className="hover:text-slate-300 transition">
            Do I Need to Collect?
          </Link>
          <span>/</span>
          <span className="text-slate-300 font-semibold">{item.stateName}</span>
        </div>

        {/* Hero Section */}
        <div className="space-y-4 max-w-4xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-semibold">
            <HelpCircle className="w-3.5 h-3.5" />
            {item.stateName} ({item.stateCode}) &bull; Statutory Sales Tax Obligations Checklist
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
            Do I Need to Collect Sales Tax in {item.stateName}?
          </h1>

          <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
            Under {item.stateName} revenue statutes and post-Wayfair economic nexus laws, out-of-state remote sellers must collect sales tax if they maintain physical presence or exceed statutory sales thresholds into the state.
          </p>
        </div>

        {/* Interactive State Nexus Threshold Calculator (Above the Fold) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Scale className="w-5 h-5 text-cyan-400" />
                Interactive {item.stateName} Nexus Simulator
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Adjust your sales volume and transactions to instantly determine whether your business triggers {item.stateName} economic nexus.
              </p>
            </div>
          </div>
          <NexusThresholdCalculator
            stateName={item.stateName}
            stateCode={item.stateCode}
            stateSlug={item.slug}
            ruleSlug={item.slug}
            defaultRevenueThreshold={100000}
          />
        </div>

        {/* Instant Multi-State Audit CTA */}
        <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0c1222] via-[#0e172e] to-[#0c1222] border border-cyan-800/40 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl shadow-cyan-950/20">
          <div className="space-y-1.5 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 text-xs font-bold border border-cyan-500/20">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Automated 50-State Wayfair Audit
            </div>
            <h3 className="text-base font-extrabold text-white">
              Selling to {item.stateName} &amp; Other States? Audit All 50 States at Once
            </h3>
            <p className="text-xs text-slate-400 max-w-xl">
              Upload your transaction CSV. Our client-side analyzer checks your exposure against {item.stateName} statutes and all 45 sales tax states simultaneously without transmitting private records.
            </p>
          </div>
          <Link
            href="/audit"
            className="shrink-0 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 font-bold text-sm text-black shadow-lg shadow-cyan-500/25 transition flex items-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Upload CSV &amp; Audit Free
          </Link>
        </div>

        {/* Decision Checklist Cards */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-cyan-400" />
            4-Step Compliance Decision Checklist
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {item.decisionChecklist.map((step, idx) => (
              <div
                key={idx}
                className="p-6 rounded-2xl bg-[#0c1222] border border-slate-800 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-cyan-500/10 text-cyan-400 font-mono text-xs font-bold flex items-center justify-center border border-cyan-500/20">
                      {idx + 1}
                    </span>
                    <h3 className="text-sm font-bold text-white">{step.question}</h3>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed pl-8">
                    {step.description}
                  </p>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-800/80 pl-8">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">
                    Statutory Verdict If Applicable:
                  </span>
                  <p className="text-xs font-semibold text-cyan-300 mt-0.5">
                    {step.resultIfYes}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Physical Nexus Triggers */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#0c1222] border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-white font-bold text-base">
            <Building2 className="w-5 h-5 text-cyan-400" />
            <h3>Physical Nexus Triggers in {item.stateName}</h3>
          </div>
          <p className="text-xs text-slate-400">
            If your business has ANY of the following in {item.stateName}, you have immediate sales tax collection obligations, regardless of whether your sales exceed the economic nexus dollar threshold:
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
            {item.physicalNexusTriggers.map((trigger, i) => (
              <li
                key={i}
                className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800/80 flex items-start gap-2.5 text-slate-300"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                <span>{trigger}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Marketplace & B2B Rules */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-[#0c1222] border border-slate-800/90 space-y-3">
            <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider block">
              Marketplace Facilitator Law
            </span>
            <p className="text-xs text-slate-300 leading-relaxed">
              {item.marketplaceFacilitatorRule}
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0c1222] border border-slate-800/90 space-y-3">
            <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider block">
              Wholesale &amp; Resale Exemption Policy
            </span>
            <p className="text-xs text-slate-300 leading-relaxed">
              {item.wholesalerResalePolicy}
            </p>
          </div>
        </div>

        {/* Non-compliance Penalties Warning */}
        <div className="p-6 rounded-2xl bg-rose-950/20 border border-rose-900/40 flex items-start gap-3">
          <BadgeAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-white">
              {item.stateName} Non-Compliance &amp; Uncollected Tax Penalties
            </h4>
            <p className="text-xs text-rose-200/80 leading-relaxed">
              {item.topNonCompliancePenalties}
            </p>
          </div>
        </div>

        {/* Action CTA Card */}
        <div className="p-8 rounded-3xl bg-gradient-to-r from-blue-950/40 via-[#0c1222] to-cyan-950/40 border border-cyan-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1 max-w-xl">
            <h3 className="text-lg font-bold text-white">
              Audit Your Transaction History for {item.stateName}
            </h3>
            <p className="text-xs text-slate-400">
              Upload your Stripe, Shopify, or billing CSV to calculate your trailing 12-month exposure against {item.stateName} thresholds.
            </p>
          </div>

          <Link
            href="/audit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/20 shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Launch In-Browser CSV Audit &rarr;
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
    </div>
  );
}
