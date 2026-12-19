import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  Scale,
  ShoppingBag,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  ExternalLink,
  FileSpreadsheet,
} from 'lucide-react';
import { PLATFORM_GUIDES, PlatformGuide } from '@/lib/platforms';
import { REGULATORY_DISCLAIMER } from '@/lib/jurisdictions';
import GlobalFooter from '@/app/components/GlobalFooter';

interface PlatformPageProps {
  params: { platform: string };
}

export async function generateStaticParams() {
  return PLATFORM_GUIDES.map((p) => ({ platform: p.slug }));
}

export async function generateMetadata({ params }: PlatformPageProps): Promise<Metadata> {
  const platform = PLATFORM_GUIDES.find((p) => p.slug === params.platform);
  if (!platform) return { title: 'Platform Not Found' };

  return {
    title: `${platform.name} Sales Tax & Economic Nexus Guide (2026) | GlobalTaxNexus`,
    description: `Does ${platform.name} collect sales tax? Review marketplace facilitator laws, merchant liability rules, and 50-state economic nexus thresholds for ${platform.name} sellers.`,
    alternates: {
      canonical: `https://globaltaxnexus.com/platforms/${platform.slug}`,
    },
  };
}

export default function PlatformGuidePage({ params }: PlatformPageProps) {
  const platform = PLATFORM_GUIDES.find((p) => p.slug === params.platform);
  if (!platform) notFound();

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `Does ${platform.name} automatically collect sales tax?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: platform.facilitatorStatus,
        },
      },
      {
        '@type': 'Question',
        name: `Do sales on ${platform.name} count toward state economic nexus thresholds?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: platform.nexusTriggerGuidance,
        },
      },
      {
        '@type': 'Question',
        name: `How do I audit my ${platform.name} transactions for sales tax exposure?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: platform.auditTips,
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
          <Link href="/platforms" className="text-slate-300 hover:text-cyan-400">
            All Platforms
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
        <Link href="/platforms" className="hover:text-slate-300">Platforms</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-slate-200 font-medium">{platform.name}</span>
      </div>

      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-8 flex-1 w-full space-y-10">
        <div className="max-w-4xl space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              {platform.category} &bull; {platform.badge}
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            {platform.name} Sales Tax &amp; Economic Nexus Guide
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            {platform.marketRole}
          </p>
        </div>

        {/* Detail Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl bg-[#0c1222] border border-slate-800 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              Marketplace Facilitator Status
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {platform.facilitatorStatus}
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-[#0c1222] border border-slate-800 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-400 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-blue-400" />
              Economic Nexus Triggers
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {platform.nexusTriggerGuidance}
            </p>
          </div>
        </div>

        {/* Audit Instructions Card */}
        <div className="p-6 rounded-3xl bg-[#0c1222] border border-slate-800 space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-purple-400">
            How to Audit Trailing {platform.name} Transactions
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            {platform.auditTips}
          </p>
          <div className="pt-2">
            <a
              href={platform.officialDocUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 font-semibold"
            >
              Official {platform.name} Tax Documentation <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Action CTA Card */}
        <div className="p-8 rounded-3xl bg-gradient-to-r from-blue-950/40 via-[#0c1222] to-cyan-950/40 border border-cyan-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1 max-w-xl">
            <h3 className="text-lg font-bold text-white">
              Audit Your {platform.name} Sales in 30 Seconds
            </h3>
            <p className="text-xs text-slate-400">
              Export your {platform.name} orders to CSV and drop them into the GlobalTaxNexus auditor for an instant 50-state nexus breakdown.
            </p>
          </div>

          <Link
            href="/audit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/20 shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Audit {platform.name} CSV Now &rarr;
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
