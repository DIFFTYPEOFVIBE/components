import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  Scale,
  Percent,
  Truck,
  ShoppingBag,
  ExternalLink,
  FileSpreadsheet,
  ShieldAlert,
  ArrowRight,
  Calculator,
  Compass,
  FileText,
} from 'lucide-react';
import { STATE_TAX_RATES_ALL } from '@/lib/rates';
import GlobalFooter from '@/app/components/GlobalFooter';

const REGULATORY_DISCLAIMER =
  'GlobalTaxNexus provides automated statutory tax rate and nexus analysis based on published Department of Revenue schedules. This analysis is for educational and operational compliance purposes and does not constitute formal legal or certified CPA tax counsel.';

interface PageProps {
  params: Promise<{ state: string }>;
}

export async function generateStaticParams() {
  return STATE_TAX_RATES_ALL.map((item) => ({
    state: item.slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { state } = await params;
  const rateData = STATE_TAX_RATES_ALL.find((s) => s.slug === state);

  if (!rateData) {
    return { title: 'State Sales Tax Rate Not Found | GlobalTaxNexus' };
  }

  return {
    title: `${rateData.stateName} Sales Tax Rate (2026) | Base & Local Rates | GlobalTaxNexus`,
    description: `Comprehensive 2026 sales tax rate guide for ${rateData.stateName}. State base rate: ${rateData.stateRateFormatted}, average combined local rate: ${rateData.avgCombinedRateFormatted}. Learn about ${rateData.sourcingRule} sourcing, shipping taxability, and exemptions.`,
    alternates: {
      canonical: `https://globaltaxnexus.com/rates/${rateData.slug}`,
    },
  };
}

export default async function StateTaxRatePage({ params }: PageProps) {
  const { state } = await params;
  const rate = STATE_TAX_RATES_ALL.find((s) => s.slug === state);

  if (!rate) {
    notFound();
  }

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `What is the 2026 sales tax rate in ${rate.stateName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `The statewide base sales tax rate in ${rate.stateName} is ${rate.stateRateFormatted}. With local city and county surtaxes, the average combined sales tax rate is ${rate.avgCombinedRateFormatted}, with a maximum local rate reaching ${rate.maxLocalRateFormatted}.`,
        },
      },
      {
        '@type': 'Question',
        name: `Is shipping taxable in ${rate.stateName}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `${rate.stateName} treats shipping as ${rate.shippingTaxable}. ${rate.shippingRuleDetails}`,
        },
      },
      {
        '@type': 'Question',
        name: `Does ${rate.stateName} use origin or destination-based sales tax sourcing?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `${rate.stateName} adheres to ${rate.sourcingRule} sourcing rules for remote and in-state transactions.`,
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
          <Link href="/rates" className="text-slate-300 hover:text-cyan-400">
            All Rates
          </Link>
          <Link href={`/jurisdictions/${rate.slug}`} className="text-slate-300 hover:text-cyan-400">
            Nexus Matrix
          </Link>
          <Link href={`/permits/${rate.slug}`} className="text-slate-300 hover:text-cyan-400">
            Permit Guide
          </Link>
          <Link href="/audit" className="text-cyan-400 hover:text-cyan-300 font-semibold">
            CSV Audit
          </Link>
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-10 flex-1 w-full space-y-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link href="/rates" className="hover:text-slate-300 transition">
            Sales Tax Rates
          </Link>
          <span>/</span>
          <span className="text-slate-300 font-semibold">{rate.stateName}</span>
        </div>

        {/* Hero Section */}
        <div className="space-y-4 max-w-4xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-semibold">
            <Percent className="w-3.5 h-3.5" />
            {rate.stateName} ({rate.stateCode}) &bull; 2026 Sales Tax Rate Breakdown
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
            {rate.stateName} Sales Tax Rate (2026): Base &amp; Local Surtaxes
          </h1>

          <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
            The state of {rate.stateName} levies a statutory base sales tax rate of{' '}
            <strong className="text-cyan-400 font-mono">{rate.stateRateFormatted}</strong>. Due to local municipal, county, and special transit taxes, the average combined sales tax paid across the state is{' '}
            <strong className="text-white font-mono">{rate.avgCombinedRateFormatted}</strong>, with local rates peaking at{' '}
            <strong className="text-slate-200 font-mono">{rate.maxLocalRateFormatted}</strong>.
          </p>
        </div>

        {/* Rate Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[#0c1222] border border-cyan-900/40 space-y-1">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              State Base Rate
            </span>
            <div className="text-3xl font-black text-cyan-400 font-mono">
              {rate.stateRateFormatted}
            </div>
            <p className="text-[11px] text-slate-500">Statewide mandatory sales tax</p>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800 space-y-1">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Avg Combined Rate
            </span>
            <div className="text-3xl font-black text-white font-mono">
              {rate.avgCombinedRateFormatted}
            </div>
            <p className="text-[11px] text-slate-500">State + average local surtaxes</p>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800 space-y-1">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Max Local Surtax
            </span>
            <div className="text-3xl font-black text-slate-200 font-mono">
              {rate.maxLocalRateFormatted}
            </div>
            <p className="text-[11px] text-slate-500">Highest local municipal rate</p>
          </div>

          <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800 space-y-1">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Tax Sourcing Model
            </span>
            <div className="text-xl font-bold text-slate-200 font-mono mt-1">
              {rate.sourcingRule}
            </div>
            <p className="text-[11px] text-slate-500">Buyer destination vs seller origin</p>
          </div>
        </div>

        {/* Sourcing & Specific Category Rules */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-[#0c1222] border border-slate-800/90 space-y-4">
            <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
              <Truck className="w-4 h-4" />
              <h3>Shipping, Freight &amp; Delivery Taxability</h3>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-400">Shipping Tax Status:</span>
                <span className="font-bold text-white px-2 py-0.5 rounded bg-slate-800">
                  {rate.shippingTaxable}
                </span>
              </div>
              <p className="text-slate-400 leading-relaxed pt-1">
                {rate.shippingRuleDetails}
              </p>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#0c1222] border border-slate-800/90 space-y-4">
            <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
              <ShoppingBag className="w-4 h-4" />
              <h3>Food, Groceries &amp; Clothing Exemptions</h3>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-400">Grocery Taxability:</span>
                <span className="font-bold text-white px-2 py-0.5 rounded bg-slate-800">
                  {rate.groceryTaxability}
                </span>
              </div>
              <p className="text-slate-400 leading-relaxed pb-2 border-b border-slate-800">
                {rate.groceryRateFormatted}
              </p>
              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-400">Clothing &amp; Footwear:</span>
                <span className="font-bold text-white px-2 py-0.5 rounded bg-slate-800">
                  {rate.clothingTaxability}
                </span>
              </div>
              <p className="text-slate-400 leading-relaxed">
                {rate.clothingRuleDetails}
              </p>
            </div>
          </div>
        </div>

        {/* Local Jurisdictions Note */}
        <div className="p-6 rounded-2xl bg-[#0c1222] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Compass className="w-4 h-4 text-cyan-400" />
              <h4>Local Taxing Jurisdictions in {rate.stateName}</h4>
            </div>
            <p className="text-xs text-slate-400">
              {rate.localJurisdictionsCount}. Local rates vary by street address and ZIP+4 code.
            </p>
          </div>
          <a
            href={rate.keyDORLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 shrink-0"
          >
            Official DOR Rate Lookup
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Cross-Link Hub Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            href={`/jurisdictions/${rate.slug}`}
            className="p-5 rounded-2xl bg-gradient-to-br from-[#0c1222] to-slate-900 border border-slate-800 hover:border-cyan-500/40 transition group space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                Economic Nexus Matrix
              </span>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition" />
            </div>
            <h4 className="text-base font-bold text-white group-hover:text-cyan-300 transition">
              {rate.stateName} Statutory Nexus Thresholds &rarr;
            </h4>
            <p className="text-xs text-slate-400">
              Check revenue and transaction limits that mandate registration under Wayfair laws.
            </p>
          </Link>

          <Link
            href={`/permits/${rate.slug}`}
            className="p-5 rounded-2xl bg-gradient-to-br from-[#0c1222] to-slate-900 border border-slate-800 hover:border-cyan-500/40 transition group space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                Permit Registration Guide
              </span>
              <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition" />
            </div>
            <h4 className="text-base font-bold text-white group-hover:text-cyan-300 transition">
              How to Register for a {rate.stateName} Sales Tax Permit &rarr;
            </h4>
            <p className="text-xs text-slate-400">
              State filing fees, DOR registration portals, required documents, and turnaround times.
            </p>
          </Link>
        </div>

        {/* Action CTA Card */}
        <div className="p-8 rounded-3xl bg-gradient-to-r from-blue-950/40 via-[#0c1222] to-cyan-950/40 border border-cyan-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1 max-w-xl">
            <h3 className="text-lg font-bold text-white">
              Audit Your {rate.stateName} Sales Volume Instantly
            </h3>
            <p className="text-xs text-slate-400">
              Upload your customer transactions CSV to benchmark volume against {rate.stateName} and all 50 states without data leaving your browser.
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
