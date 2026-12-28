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
  CheckCircle2,
  FileText,
  Fingerprint,
  Layers,
  AlertCircle,
  HelpCircle,
  ArrowLeftRight,
} from 'lucide-react';
import { INTERNATIONAL_REGIMES, InternationalRegime } from '@/lib/internationalRegimes';
import { TRADE_CORRIDORS } from '@/lib/crossBorderCorridors';
import { REGULATORY_DISCLAIMER } from '@/lib/jurisdictions';
import InternationalVatCalculator from '@/components/compliance/InternationalVatCalculator';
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
    title: `${regime.countryName} ${regime.regimeType} & Digital Tax Compliance (2026 Guide) | GlobalTaxNexus`,
    description: `Complete 2026 cross-border tax guide for ${regime.countryName}. Standard rate: ${regime.standardRate}, statutory threshold: ${regime.statutoryThreshold} (${regime.thresholdUsdApprox}), and ${regime.taxAuthority} foreign seller registration rules.`,
    alternates: {
      canonical: `https://globaltaxnexus.com/international/${regime.slug}`,
    },
  };
}

export default function CountryRegimePage({ params }: CountryPageProps) {
  const regime = INTERNATIONAL_REGIMES.find((r) => r.slug === params.country);
  if (!regime) notFound();

  const matchingCorridors = TRADE_CORRIDORS.filter((c) => {
    const normCountry = regime.countryName.toLowerCase();
    const normTo = c.toCountry.toLowerCase();
    const normFrom = c.fromCountry.toLowerCase();
    return (
      normTo === normCountry ||
      normFrom === normCountry ||
      (regime.slug === 'european-union' && (c.toCountry === 'European Union' || c.fromCountry === 'European Union'))
    );
  });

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
        name: 'International',
        item: 'https://globaltaxnexus.com/international',
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: regime.countryName,
        item: `https://globaltaxnexus.com/international/${regime.slug}`,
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

        {/* Interactive VAT Calculator (Above the Fold) */}
        <InternationalVatCalculator
          countryName={regime.countryName}
          standardRate={regime.standardRate}
          currency={regime.currency}
          regimeType={regime.regimeType}
          b2bReverseCharge={regime.b2bReverseCharge}
        />

        {/* Instant Multi-Currency CSV Audit Widget CTA */}
        <div className="p-6 rounded-3xl bg-gradient-to-r from-[#0c1222] via-[#0e172e] to-[#0c1222] border border-cyan-800/40 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl shadow-cyan-950/20">
          <div className="space-y-1.5 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 text-xs font-bold border border-cyan-500/20">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Automated Non-Resident Audit Engine
            </div>
            <h3 className="text-base font-extrabold text-white">
              Exporting to {regime.countryName}? Check Your Statutory Exposure in 60s
            </h3>
            <p className="text-xs text-slate-400 max-w-xl">
              Upload your Stripe, Shopify, or billing CSV. Our autonomous engine flags cross-border VAT obligations, B2B reverse charge exemptions, and currency thresholds without storing your customer data.
            </p>
          </div>
          <Link
            href="/audit"
            className="shrink-0 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 font-bold text-sm text-black shadow-lg shadow-cyan-500/25 transition flex items-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Upload CSV & Audit Liability
          </Link>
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

        {/* OECD Evidence Sourcing Protocol */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#0c1222] border border-slate-800 space-y-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
              <Fingerprint className="w-4 h-4" />
              <h3>OECD Customer Location Sourcing Protocol ({regime.countryName})</h3>
            </div>
            <p className="text-xs text-slate-400">
              Under international tax standards and {regime.taxAuthority} enforcement, digital suppliers must capture at least two non-conflicting pieces of commercial evidence to prove customer tax residency.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
              <span className="text-[10px] font-bold uppercase text-cyan-400 tracking-wider block">Evidence Pillar 1</span>
              <h4 className="text-xs font-bold text-white">IP Geolocation</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                IP address connecting to checkout resolving to a {regime.countryName} ISP subnet.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
              <span className="text-[10px] font-bold uppercase text-blue-400 tracking-wider block">Evidence Pillar 2</span>
              <h4 className="text-xs font-bold text-white">Bank / Card BIN</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Payment card issuing bank Bank Identification Number (BIN) registered in {regime.countryName}.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
              <span className="text-[10px] font-bold uppercase text-indigo-400 tracking-wider block">Evidence Pillar 3</span>
              <h4 className="text-xs font-bold text-white">Billing Address</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Customer-provided street or postal address inside {regime.countryName} on file.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
              <span className="text-[10px] font-bold uppercase text-emerald-400 tracking-wider block">Evidence Pillar 4</span>
              <h4 className="text-xs font-bold text-white">SIM / Calling Code</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Mobile phone country prefix or SIM identity tied to customer 2FA verification.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800/80 text-[11px] text-slate-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              If any two pieces point to {regime.countryName}, applying {regime.standardRate} {regime.regimeType} is mandatory on B2C sales.
            </span>
          </div>
        </div>

        {/* 4-Step Registration Roadmap */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#0c1222] border border-slate-800 space-y-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
              <Layers className="w-4 h-4" />
              <h3>4-Step {regime.countryName} Simplified Compliance Roadmap</h3>
            </div>
            <p className="text-xs text-slate-400">
              How foreign non-resident digital businesses register, calculate, and file under {regime.taxAuthority} rules.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-cyan-500/10 text-cyan-400 font-mono text-xs font-bold flex items-center justify-center border border-cyan-500/20">
                  1
                </span>
                <h4 className="text-xs font-bold text-white">Trailing Threshold Audit</h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed pl-8">
                Monitor cumulative 12-month B2C sales against {regime.statutoryThreshold}. Zero-threshold jurisdictions obligate registration before the first transaction.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-cyan-500/10 text-cyan-400 font-mono text-xs font-bold flex items-center justify-center border border-cyan-500/20">
                  2
                </span>
                <h4 className="text-xs font-bold text-white">Digital Vendor Registration</h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed pl-8">
                Submit application via {regime.taxAuthority} online portal to receive a dedicated cross-border non-resident tax identification number.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-cyan-500/10 text-cyan-400 font-mono text-xs font-bold flex items-center justify-center border border-cyan-500/20">
                  3
                </span>
                <h4 className="text-xs font-bold text-white">Checkout Engine Tax Sourcing</h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed pl-8">
                Configure your billing checkout to collect {regime.standardRate} on verified B2C customers while recording customer B2B tax IDs for zero-rated reverse charge.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-cyan-500/10 text-cyan-400 font-mono text-xs font-bold flex items-center justify-center border border-cyan-500/20">
                  4
                </span>
                <h4 className="text-xs font-bold text-white">Periodic Remittance &amp; FX Fixing</h4>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed pl-8">
                Remit collected {regime.currency} taxes quarterly using published central bank foreign exchange conversion fixing rates.
              </p>
            </div>
          </div>
        </div>

        {/* Statutory Invoicing & Reverse Charge Language */}
        <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <FileText className="w-4 h-4 text-cyan-400" />
            <h3>Mandatory Statutory Invoicing Notice</h3>
          </div>
          <p className="text-xs text-slate-400">
            When issuing B2B reverse-charge or simplified B2C cross-border invoices into {regime.countryName}, include this statutory notice:
          </p>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-cyan-300">
        {/* Bilateral Trade Corridors Section */}
        {matchingCorridors.length > 0 && (
          <div className="p-6 sm:p-8 rounded-3xl bg-[#0c1222] border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <ArrowLeftRight className="w-5 h-5 text-cyan-400" />
                <h3>Bilateral Trade Corridors for {regime.countryName}</h3>
              </div>
              <Link
                href="/cross-border"
                className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
              >
                All 33 Corridors &rarr;
              </Link>
            </div>
            <p className="text-xs text-slate-400">
              Cross-border export zero-rating, import thresholds, and mandatory invoice disclosures for routes connecting with {regime.countryName}:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
              {matchingCorridors.map((corridor) => (
                <Link
                  key={corridor.slug}
                  href={`/cross-border/${corridor.slug}`}
                  className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-cyan-500/40 hover:bg-slate-900 transition group space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-base">
                      <span>{corridor.fromFlag}</span>
                      <span className="text-xs text-slate-500">➔</span>
                      <span>{corridor.toFlag}</span>
                    </div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                      {corridor.destinationRate}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-white group-hover:text-cyan-300 transition line-clamp-1">
                    {corridor.title}
                  </h4>
                  <p className="text-[11px] text-slate-400 line-clamp-2">
                    {corridor.destinationThreshold}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}

            &ldquo;Cross-border supply of electronic services. Reverse charge applies where applicable under {regime.legalBasis}.&rdquo;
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
    </div>
  );
}
