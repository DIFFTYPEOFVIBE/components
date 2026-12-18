import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import Breadcrumbs from '../components/Breadcrumbs';
import RoiCalculator from '../components/RoiCalculator';
import CustomerReviews from '../components/CustomerReviews';
import ConversionCta from '../components/ConversionCta';
import GlobalFooter from '../../components/GlobalFooter';
import { EU_SUPER_CLUSTER } from '@/lib/seo-clusters';
import { buildHubJsonLd } from '@/lib/seo-schema';

export const metadata: Metadata = {
  title: EU_SUPER_CLUSTER.title,
  description: EU_SUPER_CLUSTER.metaDescription,
  alternates: { canonical: 'https://churnintercept.com/solutions/eu' },
  openGraph: {
    title: EU_SUPER_CLUSTER.title,
    description: EU_SUPER_CLUSTER.metaDescription,
    url: 'https://churnintercept.com/solutions/eu',
    siteName: 'Churn Intercept - Barnes Enterprises',
    images: [{ url: 'https://churnintercept.com/og-image.png', width: 1200, height: 630, alt: 'European Union & Ireland SaaS Revenue Retention' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: EU_SUPER_CLUSTER.title,
    description: EU_SUPER_CLUSTER.metaDescription,
    images: ['https://churnintercept.com/og-image.png'],
  },
};

export default function EuSuperClusterPage() {
  const spokes = Object.values(EU_SUPER_CLUSTER.spokes);
  const hubJsonLd = buildHubJsonLd(EU_SUPER_CLUSTER);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
      <div className="py-12 px-6 lg:px-10">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(hubJsonLd) }} />
        <div className="max-w-6xl mx-auto space-y-12">
          <Breadcrumbs items={[{ label: 'Solutions', href: '/solutions' }, { label: 'European Union & Ireland', href: '/solutions/eu' }]} />
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 text-xs font-semibold">
              <span>{EU_SUPER_CLUSTER.flag}</span>
              <span>European Union & Ireland SaaS Super Cluster</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">{EU_SUPER_CLUSTER.h1}</h1>
            <p className="text-slate-400 text-base sm:text-lg hero-subtitle">{EU_SUPER_CLUSTER.heroSubtitle}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
              <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Target Ecosystem</span>
              <div className="text-xl font-bold text-slate-100">{EU_SUPER_CLUSTER.marketInsights.totalSaaSMerchants}</div>
              <p className="text-xs text-slate-400">Subscription businesses billing with Stripe in European Union & Ireland</p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
              <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Involuntary Churn Impact</span>
              <div className="text-xl font-bold text-rose-400">{EU_SUPER_CLUSTER.marketInsights.involuntaryChurnShare}</div>
              <p className="text-xs text-slate-400">Of canceled MRR caused by passive card declines & rail returns</p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
              <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Supported Rails</span>
              <div className="text-xl font-bold text-indigo-400">{EU_SUPER_CLUSTER.currency} Rails</div>
              <p className="text-xs text-slate-400">Automated retry logic customized to local banking clearing windows</p>
            </div>
          </div>
          <RoiCalculator currencySymbol="€" defaultMrr={50000} />
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-100">European Union & Ireland Programmatic Problem Vectors</h2>
              <p className="text-sm text-slate-400 mt-1">Select a specialized revenue recovery guide tailored to your payment rail and churn pattern.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {spokes.map((spoke) => (
                <div key={spoke.slug} className="rounded-2xl p-6 bg-slate-900/70 border border-slate-800 hover:border-indigo-500/40 transition-all flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">{spoke.badge}</span>
                    <h3 className="text-lg font-bold text-slate-100 hover:text-indigo-400 transition-colors">
                      <Link href={`/solutions/eu/${spoke.slug}`}>{spoke.h1}</Link>
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-400 line-clamp-3">{spoke.heroSubtitle}</p>
                  </div>
                  <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-emerald-400 font-semibold">{spoke.industryBenchmark.recoverySuccessRate}</span>
                    <Link href={`/solutions/eu/${spoke.slug}`} className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-medium">
                      View Guide <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <CustomerReviews />
          <ConversionCta clusterName="European Union & Ireland" clusterId="eu" />
        </div>
      </div>
      <GlobalFooter />
    </div>
  );
}
