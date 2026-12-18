import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { ShieldCheck, ArrowRight, Globe, Layers, TrendingUp, Sparkles, ChevronRight } from 'lucide-react';
import Breadcrumbs from './components/Breadcrumbs';
import ConversionCta from './components/ConversionCta';
import CustomerReviews from './components/CustomerReviews';
import GlobalFooter from '../components/GlobalFooter';
import { getAllSuperClusters } from '@/lib/seo-clusters';

export const metadata: Metadata = {
  title: 'Stripe Churn Defense & Revenue Recovery Solutions by Region',
  description:
    'Explore localized revenue recovery playbooks for 66 global markets. Fix bank declines, corporate card limits, and local rail failures on Stripe.',
  alternates: {
    canonical: 'https://churnintercept.com/solutions',
  },
};

const FEATURED_SOLUTIONS = [
  {
    clusterId: 'au',
    slug: 'stripe-commbank-commbiz-corporate-card-limits-australia',
    flag: '🇦🇺',
    title: 'Fix CommBank & CommBiz Corporate Card Limits',
    desc: 'Automate AEST clearing retries and prevent spending cap drops on Australia’s largest commercial card issuer.',
    badge: 'CommBank CommBiz',
  },
  {
    clusterId: 'sg',
    slug: 'stripe-standard-chartered-singapore-straight2bank-declines',
    flag: '🇸🇬',
    title: 'Fix Standard Chartered Straight2Bank Declines',
    desc: 'Eliminate 3DS challenge timeouts and regional treasury card spending limits in SGD & USD.',
    badge: 'StanChart S2B',
  },
  {
    clusterId: 'li',
    slug: 'stripe-lgt-bank-princely-house-corporate-card-declines',
    flag: '🇱🇮',
    title: 'Fix LGT Bank Corporate Card Declines in Stripe',
    desc: 'Resolve LGT SmartBanking 3-minute token challenge drops and private wealth spending caps in CHF & EUR.',
    badge: 'LGT Bank DACH',
  },
  {
    clusterId: 'au',
    slug: 'stripe-australian-bpay-invoice-alternatives',
    flag: '🇦🇺',
    title: 'Fix Failed Australian BPAY Invoices on Stripe',
    desc: 'Automated electronic invoice reconciliation and PayID instant settlement fallback for Australian enterprise.',
    badge: 'BPAY & PayID',
  },
  {
    clusterId: 'be',
    slug: 'stripe-peppol-bis-3-mandatory-b2b-e-invoicing-belgium',
    flag: '🇧🇪',
    title: 'Peppol BIS 3.0 Belgium B2B E-Invoicing Compliance',
    desc: 'Certified Peppol XML transmission and 10-digit KBO validation to prevent accounts payable holds.',
    badge: 'Peppol BIS 3.0',
  },
  {
    clusterId: 'il',
    slug: 'stripe-israeli-delaware-flip-cross-border-us-saas-billing',
    flag: '🇮🇱',
    title: 'Israeli Delaware-Flip SaaS Cross-Border Billing',
    desc: 'Prevent cross-border velocity blocks and foreign card drops for Israeli-founded US Delaware entities.',
    badge: 'Delaware Flip',
  },
  {
    clusterId: 'br',
    slug: 'stripe-elo-hipercard-domestic-scheme-churn-brazil',
    flag: '🇧🇷',
    title: 'Fix Elo & Hipercard Recurring Card Declines',
    desc: 'Route recurring charges with domestic Brazilian scheme indicators and automated Pix fallback.',
    badge: 'Elo & Hipercard',
  },
  {
    clusterId: 'at',
    slug: 'stripe-erste-bank-sparkasse-george-app-card-declines-austria',
    flag: '🇦🇹',
    title: 'Fix Erste Bank & George App Card Declines',
    desc: 'Resolve s Identity 2FA push drops and SEPA clearing windows for Austrian software subscribers.',
    badge: 'Erste Bank George',
  },
];

export default function SolutionsIndexPage() {
  const clusters = getAllSuperClusters();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-12 px-6 lg:px-10">
      <div className="max-w-6xl mx-auto space-y-12">
        <Breadcrumbs items={[{ label: 'Solutions', href: '/solutions' }]} />

        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 text-xs font-semibold">
            <Globe className="w-3.5 h-3.5" />
            Programmatic SEO Architecture
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
            Revenue Retention & Stripe Churn Solutions
          </h1>
          <p className="text-slate-400 text-base sm:text-lg">
            High-intent recovery frameworks and autonomous dunning engines customized by regional payment rails and banking infrastructure.
          </p>
        </div>

        {/* Priority Internal Linking Silo: High-Demand Regional Bank Decline Vectors */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              Priority Bank Decline & Invoicing Playbooks
            </h2>
            <span className="text-xs text-indigo-400 font-semibold px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20">
              High-Demand Vectors
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURED_SOLUTIONS.map((feat) => (
              <Link
                key={feat.slug}
                href={`/solutions/${feat.clusterId}/${feat.slug}`}
                className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-indigo-500/60 hover:bg-slate-900 transition-all flex flex-col justify-between group space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xl">{feat.flag}</span>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      {feat.badge}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-100 group-hover:text-indigo-300 transition-colors line-clamp-2">
                    {feat.title}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                    {feat.desc}
                  </p>
                </div>
                <div className="pt-2 flex items-center gap-1 text-xs font-semibold text-indigo-400 group-hover:text-indigo-300">
                  <span>View Playbook</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-8">
          <h2 className="text-xl font-bold text-slate-200 flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            Regional Super Clusters
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {clusters.map((cluster) => {
              const spokeCount = Object.keys(cluster.spokes).length;
              return (
                <div
                  key={cluster.id}
                  className="rounded-2xl p-7 bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 transition-all flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-3xl">{cluster.flag}</span>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                        {spokeCount} Programmatic Vectors
                      </span>
                    </div>
                    <h3 className="text-2xl font-bold text-slate-100">{cluster.country}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      {cluster.metaDescription}
                    </p>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-slate-800/80">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                      Core Solutions in Cluster:
                    </span>
                    <ul className="space-y-2">
                      {Object.values(cluster.spokes).slice(0, 3).map((spoke) => (
                        <li key={spoke.slug}>
                          <Link
                            href={`/solutions/${cluster.id}/${spoke.slug}`}
                            className="text-xs sm:text-sm text-indigo-400 hover:text-indigo-300 flex items-center gap-1.5 transition-colors"
                          >
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{spoke.badge}: {spoke.title.replace(/\s*\|\s*Churn Intercept\s*$/i, '') || spoke.h1}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={`/solutions/${cluster.id}`}
                    className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all"
                  >
                    Explore {cluster.country} Super Cluster
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>

        {/* Customer Social Proof / Review Snippet Backing */}
        <CustomerReviews />

        <ConversionCta
          subtitle="Connect your Stripe account in 2 minutes. Automatically audit payment health across all 66 sovereign markets with zero revenue-share tax."
        />
      </div>

      <GlobalFooter />
    </div>
  );
}
