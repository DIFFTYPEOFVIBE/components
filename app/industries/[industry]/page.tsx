import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  Scale,
  Briefcase,
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  ShieldAlert,
  ArrowRight,
  Layers,
  Sparkles,
  Info,
} from 'lucide-react';
import { INDUSTRY_GUIDES } from '@/lib/industries';
import InstantNexusLeadCapture from '@/components/compliance/InstantNexusLeadCapture';
import GlobalFooter from '@/app/components/GlobalFooter';

const REGULATORY_DISCLAIMER =
  'GlobalTaxNexus provides automated statutory tax rate and nexus analysis based on published Department of Revenue schedules. This analysis is for educational and operational compliance purposes and does not constitute formal legal or certified CPA tax counsel.';

interface PageProps {
  params: Promise<{ industry: string }>;
}

export async function generateStaticParams() {
  return INDUSTRY_GUIDES.map((item) => ({
    industry: item.slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { industry } = await params;
  const guide = INDUSTRY_GUIDES.find((s) => s.slug === industry);

  if (!guide) {
    return { title: 'Industry Compliance Guide Not Found | GlobalTaxNexus' };
  }

  return {
    title: `${guide.name} US Sales Tax & Economic Nexus Guide (2026) | GlobalTaxNexus`,
    description: `Complete 2026 sales tax compliance guide for ${guide.name.toLowerCase()} businesses. Taxability matrix, physical & economic nexus triggers, marketplace facilitator rules, and audit defense.`,
    alternates: {
      canonical: `https://globaltaxnexus.com/industries/${guide.slug}`,
    },
  };
}

export default async function IndustryGuidePage({ params }: PageProps) {
  const { industry } = await params;
  const guide = INDUSTRY_GUIDES.find((s) => s.slug === industry);

  if (!guide) {
    notFound();
  }

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `What are the sales tax obligations for ${guide.name}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: guide.summary,
        },
      },
      {
        '@type': 'Question',
        name: `What is the primary audit risk for ${guide.name}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: guide.primaryRisk,
        },
      },
      {
        '@type': 'Question',
        name: `What triggers sales tax nexus for ${guide.name}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: guide.keyNexusTriggers.join('; '),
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
        name: 'Industries',
        item: 'https://globaltaxnexus.com/industries',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: guide.name,
        item: `https://globaltaxnexus.com/industries/${guide.slug}`,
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
          <Link href="/industries" className="text-slate-300 hover:text-cyan-400">
            All Industries
          </Link>
          <Link href="/rates" className="text-slate-300 hover:text-cyan-400">
            Tax Rates
          </Link>
          <Link href="/do-i-need-to-collect" className="text-slate-300 hover:text-cyan-400">
            Checklist
          </Link>
          <Link href="/audit" className="text-cyan-400 hover:text-cyan-300 font-semibold">
            CSV Audit
          </Link>
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-10 flex-1 w-full space-y-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link href="/industries" className="hover:text-slate-300 transition">
            Industry Compliance
          </Link>
          <span>/</span>
          <span className="text-slate-300 font-semibold">{guide.name}</span>
        </div>

        {/* Hero Section */}
        <div className="space-y-4 max-w-4xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-semibold">
            <Briefcase className="w-3.5 h-3.5" />
            {guide.tagline}
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
            {guide.headline}
          </h1>

          <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
            {guide.summary}
          </p>
        </div>

        {/* Interactive Industry Nexus Exposure Estimator (Above the Fold) */}
        <InstantNexusLeadCapture />

        {/* Instant Multi-State Audit CTA */}
        <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0c1222] via-[#0e172e] to-[#0c1222] border border-cyan-800/40 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl shadow-cyan-950/20">
          <div className="space-y-1.5 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 text-xs font-bold border border-cyan-500/20">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Automated Industry Audit Sandbox
            </div>
            <h3 className="text-base font-extrabold text-white">
              Operating in {guide.name}? Audit Your Sales Tax Risk in 60s
            </h3>
            <p className="text-xs text-slate-400 max-w-xl">
              Upload your transaction ledger to evaluate marketplace facilitator exemptions, remote employee nexus, and economic thresholds across all 50 states.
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

        {/* Primary Audit Risk Alert */}
        <div className="p-6 rounded-2xl bg-rose-950/25 border border-rose-900/50 flex items-start gap-3.5">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Primary Compliance &amp; Audit Risk
            </h3>
            <p className="text-xs text-rose-200/90 leading-relaxed">
              {guide.primaryRisk}
            </p>
          </div>
        </div>

        {/* Key Nexus Triggers */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#0c1222] border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-white font-bold text-base">
            <Layers className="w-5 h-5 text-cyan-400" />
            <h2>Key Sales Tax Nexus Triggers for {guide.name}</h2>
          </div>
          <ul className="space-y-3 pt-2 text-xs">
            {guide.keyNexusTriggers.map((trigger, i) => (
              <li
                key={i}
                className="p-4 rounded-xl bg-slate-900/80 border border-slate-800/80 flex items-start gap-3 text-slate-300 leading-relaxed"
              >
                <span className="w-2 h-2 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                <span>{trigger}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Taxability Breakdown Matrix Table */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#0c1222] border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-white font-bold text-base">
            <Sparkles className="w-5 h-5 text-cyan-400" />
            <h2>{guide.name} Sales Tax Treatment Matrix</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                  <th className="py-3 px-4">Transaction / Revenue Stream</th>
                  <th className="py-3 px-4">Tax Treatment</th>
                  <th className="py-3 px-4">Statutory Basis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {guide.taxabilityMatrix.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-900/40">
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {row.item}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-cyan-300">
                      {row.treatment}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 leading-relaxed">
                      {row.explanation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Considerations & Best Practices */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-[#0c1222] border border-slate-800 space-y-3">
            <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider block">
              Statutory Considerations
            </span>
            <ul className="space-y-2 text-xs text-slate-300">
              {guide.statutoryConsiderations.map((note, i) => (
                <li key={i} className="flex items-start gap-2 leading-relaxed">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-6 rounded-2xl bg-[#0c1222] border border-slate-800 space-y-3">
            <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider block">
              Audit Defense Best Practices
            </span>
            <ul className="space-y-2 text-xs text-slate-300">
              {guide.bestPractices.map((practice, i) => (
                <li key={i} className="flex items-start gap-2 leading-relaxed">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                  <span>{practice}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Action CTA Card */}
        <div className="p-8 rounded-3xl bg-gradient-to-r from-blue-950/40 via-[#0c1222] to-cyan-950/40 border border-cyan-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1 max-w-xl">
            <h3 className="text-lg font-bold text-white">
              Audit Your {guide.name} Transaction Data
            </h3>
            <p className="text-xs text-slate-400">
              Drop your Stripe, Shopify, or invoicing CSV to separate exempt transactions from taxable nexus volume instantly.
            </p>
          </div>

          <Link
            href="/audit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/20 shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Audit CSV Free &rarr;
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
