import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  Scale,
  Sparkles,
  CheckCircle2,
  XCircle,
  FileSpreadsheet,
  ShieldAlert,
  ArrowRight,
  Zap,
  Info,
} from 'lucide-react';
import { COMPETITORS, CompetitorComparison } from '@/lib/competitors';
import GlobalFooter from '@/app/components/GlobalFooter';

const REGULATORY_DISCLAIMER =
  'GlobalTaxNexus provides automated statutory tax rate and nexus analysis based on published Department of Revenue schedules. This analysis is for educational and operational compliance purposes and does not constitute formal legal or certified CPA tax counsel.';

interface PageProps {
  params: Promise<{ competitor: string }>;
}

export async function generateStaticParams() {
  return COMPETITORS.map((item) => ({
    competitor: item.slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { competitor } = await params;
  const item = COMPETITORS.find((c) => c.slug === competitor);

  if (!item) {
    return { title: 'Competitor Comparison Not Found | GlobalTaxNexus' };
  }

  return {
    title: `${item.name} Alternative (2026): GlobalTaxNexus vs. ${item.name} | Pricing & Feature Matrix`,
    description: `Detailed 2026 comparison between GlobalTaxNexus and ${item.name}. Compare transparent $49-$399/mo self-serve pricing vs. enterprise lock-in contracts, self-serve CSV audit, and global VAT coverage.`,
    alternates: {
      canonical: `https://globaltaxnexus.com/compare/${item.slug}`,
    },
  };
}

export default async function CompetitorDetailPage({ params }: PageProps) {
  const { competitor } = await params;
  const item = COMPETITORS.find((c) => c.slug === competitor);

  if (!item) {
    notFound();
  }

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `How does GlobalTaxNexus compare to ${item.name}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.summary,
        },
      },
      {
        '@type': 'Question',
        name: `What is the price difference between GlobalTaxNexus and ${item.name}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `GlobalTaxNexus offers transparent self-serve monthly pricing from $49 to $399/month with zero setup fees. In comparison, ${item.name} typically costs ${item.competitorPricing}.`,
        },
      },
      {
        '@type': 'Question',
        name: `Does GlobalTaxNexus require an annual contract like ${item.name}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `No. GlobalTaxNexus is month-to-month with no long-term contract lock-in, whereas ${item.name} enforces ${item.contractTerm}.`,
        },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col justify-between selection:bg-cyan-500 selection:text-black">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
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
          <Link href="/compare" className="text-slate-300 hover:text-cyan-400">
            All Comparisons
          </Link>
          <Link href="/pricing" className="text-slate-300 hover:text-cyan-400">
            Pricing
          </Link>
          <Link href="/audit" className="text-cyan-400 hover:text-cyan-300 font-semibold">
            CSV Audit
          </Link>
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-10 flex-1 w-full space-y-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link href="/compare" className="hover:text-slate-300 transition">
            Comparisons &amp; Alternatives
          </Link>
          <span>/</span>
          <span className="text-slate-300 font-semibold">GlobalTaxNexus vs. {item.name}</span>
        </div>

        {/* Hero Section */}
        <div className="space-y-4 max-w-4xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            2026 Commercial Comparison Matrix &bull; {item.name} Alternative
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
            GlobalTaxNexus vs. {item.name}
          </h1>

          <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
            {item.summary}
          </p>
        </div>

        {/* High-Level Comparison Table */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#0c1222] border border-slate-800 space-y-4 shadow-xl">
          <div className="flex items-center gap-2 text-white font-bold text-base">
            <Zap className="w-5 h-5 text-cyan-400" />
            <h2>Feature &amp; Pricing Breakdown Matrix</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-semibold bg-slate-900/60">
                  <th className="py-3 px-4">Evaluation Criteria</th>
                  <th className="py-3 px-4 text-cyan-400">GlobalTaxNexus</th>
                  <th className="py-3 px-4 text-slate-300">{item.name}</th>
                  <th className="py-3 px-4 text-center">Advantage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {item.comparisonMatrix.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-900/40">
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {row.feature}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-cyan-300">
                      {row.gtn}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {row.competitor}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          row.winner === 'gtn'
                            ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                            : row.winner === 'competitor'
                            ? 'bg-slate-800 text-slate-400 border border-slate-700'
                            : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                        }`}
                      >
                        {row.winner === 'gtn' ? 'GlobalTaxNexus' : row.winner === 'competitor' ? item.name : 'Tie'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detailed Qualitative Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 sm:p-8 rounded-3xl bg-[#0c1222] border border-cyan-900/40 space-y-4">
            <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider block">
              Why High-Growth Companies Switch to GlobalTaxNexus
            </span>
            <ul className="space-y-3 text-xs text-slate-300">
              {item.whyChooseGtn.map((point, i) => (
                <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-6 sm:p-8 rounded-3xl bg-[#0c1222] border border-slate-800 space-y-4">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              When Does {item.name} Make Sense?
            </span>
            <p className="text-xs text-slate-300 leading-relaxed">
              {item.whenToChooseCompetitor}
            </p>
            <div className="pt-2 text-[11px] text-slate-500">
              For fast-moving SaaS founders and modern multi-channel merchants, GlobalTaxNexus delivers 10x faster deployment and 90% cost savings.
            </div>
          </div>
        </div>

        {/* Action CTA Card */}
        <div className="p-8 rounded-3xl bg-gradient-to-r from-blue-950/40 via-[#0c1222] to-cyan-950/40 border border-cyan-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1 max-w-xl">
            <h3 className="text-lg font-bold text-white">
              Audit Your Sales Tax Footprint in 60 Seconds
            </h3>
            <p className="text-xs text-slate-400">
              No sales rep meetings or credit card required. Upload your transaction CSV into our client-side parser to see your multi-state exposure instantly.
            </p>
          </div>

          <Link
            href="/audit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/20 shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Upload Free CSV Audit &rarr;
          </Link>
        </div>

        {/* Legal Notice */}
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
