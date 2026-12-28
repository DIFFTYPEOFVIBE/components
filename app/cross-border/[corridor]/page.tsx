import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  Scale,
  ArrowLeftRight,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Globe,
  Landmark,
} from 'lucide-react';
import { TRADE_CORRIDORS, TradeCorridor } from '@/lib/crossBorderCorridors';
import { INTERNATIONAL_REGIMES } from '@/lib/internationalRegimes';
import { REGULATORY_DISCLAIMER } from '@/lib/jurisdictions';
import InternationalVatCalculator from '@/components/compliance/InternationalVatCalculator';
import GlobalFooter from '@/app/components/GlobalFooter';

interface CorridorPageProps {
  params: { corridor: string };
}

export async function generateStaticParams() {
  return TRADE_CORRIDORS.map((c) => ({ corridor: c.slug }));
}

export async function generateMetadata({ params }: CorridorPageProps): Promise<Metadata> {
  const corridor = TRADE_CORRIDORS.find((c) => c.slug === params.corridor);
  if (!corridor) return { title: 'Corridor Not Found' };

  return {
    title: `${corridor.fromCountry} to ${corridor.toCountry} Cross-Border Tax & VAT Guide (2026) | GlobalTaxNexus`,
    description: `Selling from ${corridor.fromCountry} to ${corridor.toCountry}? 2026 trade compliance guide: ${corridor.destinationThreshold} statutory threshold, ${corridor.destinationRate} destination rate, B2B reverse charge, and invoicing requirements.`,
    alternates: {
      canonical: `https://globaltaxnexus.com/cross-border/${corridor.slug}`,
    },
  };
}

export default function TradeCorridorPage({ params }: CorridorPageProps) {
  const corridor = TRADE_CORRIDORS.find((c) => c.slug === params.corridor);
  if (!corridor) notFound();

  const destRegime = INTERNATIONAL_REGIMES.find(
    (r) =>
      r.countryName.toLowerCase() === corridor.toCountry.toLowerCase() ||
      (r.slug === 'european-union' && corridor.toCountry === 'European Union')
  );
  const origRegime = INTERNATIONAL_REGIMES.find(
    (r) =>
      r.countryName.toLowerCase() === corridor.fromCountry.toLowerCase() ||
      (r.slug === 'european-union' && corridor.fromCountry === 'European Union')
  );

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `Do I charge sales tax or VAT when selling from ${corridor.fromCountry} to ${corridor.toCountry}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `For B2C sales: ${corridor.b2cRule} For B2B sales: ${corridor.b2bRule}`,
        },
      },
      {
        '@type': 'Question',
        name: `What is the registration threshold in ${corridor.toCountry}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: corridor.destinationThreshold,
        },
      },
      {
        '@type': 'Question',
        name: `What invoice disclosure is required when selling from ${corridor.fromCountry} to ${corridor.toCountry}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: corridor.invoiceNotice,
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
        name: 'Cross-Border',
        item: 'https://globaltaxnexus.com/cross-border',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: `${corridor.fromCountry} to ${corridor.toCountry}`,
        item: `https://globaltaxnexus.com/cross-border/${corridor.slug}`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col justify-between selection:bg-cyan-500 selection:text-black">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />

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
          <Link href="/cross-border" className="text-slate-300 hover:text-cyan-400">
            All Corridors
          </Link>
          <Link href="/jurisdictions" className="text-slate-300 hover:text-cyan-400">
            US 50-State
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
        <Link href="/cross-border" className="hover:text-slate-300">Cross-Border</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-slate-200 font-medium">{corridor.fromCountry} to {corridor.toCountry}</span>
      </div>

      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-8 flex-1 w-full space-y-10">
        <div className="max-w-4xl space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">{corridor.fromFlag}</span>
            <span className="text-xs text-slate-400 font-bold">➔</span>
            <span className="text-xl">{corridor.toFlag}</span>
            <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 ml-2">
              Bilateral Trade Protocol
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Selling from {corridor.fromCountry} to {corridor.toCountry}
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Statutory tax treatment, extraterritorial registration thresholds, and invoicing disclosure mandates for digital services and SaaS transactions between {corridor.fromCountry} and {corridor.toCountry}.
          </p>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Origin Export Tax</div>
            <div className="text-sm font-bold text-white mt-1">{corridor.exportTaxTreatment}</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">Destination Threshold</div>
            <div className="text-xs font-bold text-white mt-1">{corridor.destinationThreshold}</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-400">Destination Rate</div>
            <div className="text-xl font-black text-white mt-1">{corridor.destinationRate}</div>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
            <div className="text-[11px] font-bold uppercase tracking-wider text-purple-400">Competent Authority</div>
            <div className="text-xs font-bold text-white mt-1 truncate">{corridor.taxAuthority}</div>
            <a href={corridor.authorityUrl} target="_blank" rel="noopener noreferrer" className="text-[11px] text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 mt-0.5 font-semibold">
              Portal <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Interactive Destination VAT/GST Calculator (Above the Fold) */}
        {destRegime && (
          <InternationalVatCalculator
            countryName={destRegime.countryName}
            standardRate={destRegime.standardRate}
            currency={destRegime.currency}
            regimeType={destRegime.regimeType}
            b2bReverseCharge={destRegime.b2bReverseCharge}
          />
        )}

        {/* Instant Cross-Border Audit CTA */}
        <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0c1222] via-[#0e172e] to-[#0c1222] border border-cyan-800/40 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl shadow-cyan-950/20">
          <div className="space-y-1.5 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 text-xs font-bold border border-cyan-500/20">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Bilateral Cross-Border Audit Engine
            </div>
            <h3 className="text-base font-extrabold text-white">
              Selling from {corridor.fromCountry} to {corridor.toCountry}? Verify Obligations Instantly
            </h3>
            <p className="text-xs text-slate-400 max-w-xl">
              Upload your transaction ledger to evaluate {corridor.destinationThreshold} thresholds, tax residency evidence, and reverse charge qualifications in under 60 seconds.
            </p>
          </div>
          <Link
            href="/audit"
            className="shrink-0 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 font-bold text-sm text-black shadow-lg shadow-cyan-500/25 transition flex items-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Audit {corridor.toCountry} Exposure
          </Link>
        </div>

        {/* Detailed B2C and B2B Rules */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl bg-[#0c1222] border border-slate-800 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              B2C Consumer Sales Rules
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {corridor.b2cRule}
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-[#0c1222] border border-slate-800 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-400 flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-blue-400" />
              B2B Business Sales &amp; Reverse Charge
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {corridor.b2bRule}
            </p>
          </div>
        </div>

        {/* Required Statutory Invoicing Notice Box */}
        <div className="p-6 rounded-3xl bg-[#0c1222] border border-slate-800 space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-purple-400 flex items-center gap-2">
            <FileText className="w-4 h-4 text-purple-400" />
            Mandatory Statutory Invoice Disclosure
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            When issuing invoices from {corridor.fromCountry} to business clients in {corridor.toCountry}, the following statutory language must be printed:
          </p>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-cyan-300">
            {corridor.invoiceNotice}
          </div>
        </div>
        {/* Sovereign Regulatory Hub Cross-Links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {destRegime ? (
            <Link
              href={`/international/${destRegime.slug}`}
              className="p-5 rounded-2xl bg-gradient-to-br from-[#0c1222] to-slate-900 border border-slate-800 hover:border-cyan-500/40 transition group space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  Destination Regime Guide
                </span>
                <span className="text-base">{destRegime.flag}</span>
              </div>
              <h4 className="text-sm font-bold text-white group-hover:text-cyan-300 transition">
                {destRegime.countryName} Full {destRegime.regimeType} Compliance Guide &rarr;
              </h4>
              <p className="text-xs text-slate-400">
                Explore the complete {destRegime.standardRate} statutory guide, OECD evidence sourcing protocol, and 4-step registration roadmap.
              </p>
            </Link>
          ) : corridor.toCountry === 'United States' ? (
            <Link
              href="/jurisdictions"
              className="p-5 rounded-2xl bg-gradient-to-br from-[#0c1222] to-slate-900 border border-slate-800 hover:border-cyan-500/40 transition group space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Landmark className="w-3.5 h-3.5" />
                  US Destination Matrix
                </span>
                <span className="text-base">🇺🇸</span>
              </div>
              <h4 className="text-sm font-bold text-white group-hover:text-cyan-300 transition">
                50-State US Economic Nexus Directory &rarr;
              </h4>
              <p className="text-xs text-slate-400">
                Review statutory thresholds and Department of Revenue registration requirements across all 50 states + DC.
              </p>
            </Link>
          ) : null}

          {origRegime ? (
            <Link
              href={`/international/${origRegime.slug}`}
              className="p-5 rounded-2xl bg-gradient-to-br from-[#0c1222] to-slate-900 border border-slate-800 hover:border-blue-500/40 transition group space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  Origin Country Tax Regime
                </span>
                <span className="text-base">{origRegime.flag}</span>
              </div>
              <h4 className="text-sm font-bold text-white group-hover:text-blue-300 transition">
                {origRegime.countryName} {origRegime.regimeType} Export Guidelines &rarr;
              </h4>
              <p className="text-xs text-slate-400">
                Statutory export zero-rating criteria, domestic VAT deduction rules, and foreign customer invoicing rules.
              </p>
            </Link>
          ) : corridor.fromCountry === 'United States' ? (
            <Link
              href="/rates"
              className="p-5 rounded-2xl bg-gradient-to-br from-[#0c1222] to-slate-900 border border-slate-800 hover:border-blue-500/40 transition group space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5" />
                  US Origin Tax Guide
                </span>
                <span className="text-base">🇺🇸</span>
              </div>
              <h4 className="text-sm font-bold text-white group-hover:text-blue-300 transition">
                US State Sales Tax Rates &amp; Export Sourcing &rarr;
              </h4>
              <p className="text-xs text-slate-400">
                Zero-rating export rules under US state sales tax codes and extraterritorial sourcing principles.
              </p>
            </Link>
          ) : null}
        </div>


        {/* Action CTA Card */}
        <div className="p-8 rounded-3xl bg-gradient-to-r from-blue-950/40 via-[#0c1222] to-cyan-950/40 border border-cyan-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1 max-w-xl">
            <h3 className="text-lg font-bold text-white">
              Audit Your {corridor.fromCountry} ➔ {corridor.toCountry} Sales Volume
            </h3>
            <p className="text-xs text-slate-400">
              Upload your customer transactions CSV to benchmark volume against {corridor.toCountry} thresholds and all 50 US states.
            </p>
          </div>

          <Link
            href="/audit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/20 shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Audit Cross-Border CSV &rarr;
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
