import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { ArrowRight, Sparkles } from 'lucide-react';
import Breadcrumbs from '../../components/Breadcrumbs';
import RoiCalculator from '../../components/RoiCalculator';
import DeclineCodeTable from '../../components/DeclineCodeTable';
import BenchmarkStrip from '../../components/BenchmarkStrip';
import RecoveryStepsGrid from '../../components/RecoveryStepsGrid';
import FaqAccordion from '../../components/FaqAccordion';
import CustomerReviews from '../../components/CustomerReviews';
import ConversionCta from '../../components/ConversionCta';
import RelatedSpokes from '../../components/RelatedSpokes';
import GlobalFooter from '../../../components/GlobalFooter';
import { EU_SUPER_CLUSTER } from '@/lib/seo-clusters';
import { buildSpokeJsonLd } from '@/lib/seo-schema';

interface PageProps {
  params: {
    slug: string;
  };
}

export function generateStaticParams() {
  return Object.keys(EU_SUPER_CLUSTER.spokes).map((slug) => ({
    slug,
  }));
}

export function generateMetadata({ params }: PageProps): Metadata {
  const spoke = EU_SUPER_CLUSTER.spokes[params.slug];
  if (!spoke) return {};

  const url = `https://churnintercept.com/solutions/eu/${spoke.slug}`;

  return {
    title: spoke.title,
    description: spoke.metaDescription,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: spoke.title,
      description: spoke.metaDescription,
      url,
      siteName: 'Churn Intercept - Barnes Enterprises',
      type: 'article',
      images: [
        {
          url: 'https://churnintercept.com/og-image.png',
          width: 1200,
          height: 630,
          alt: `${spoke.title} - Churn Intercept`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: spoke.title,
      description: spoke.metaDescription,
      images: ['https://churnintercept.com/og-image.png'],
    },
  };
}

export default function EuSpokePage({ params }: PageProps) {
  const spoke = EU_SUPER_CLUSTER.spokes[params.slug];
  if (!spoke) {
    notFound();
  }

  const softwareJsonLd = buildSpokeJsonLd({
    spoke,
    clusterId: 'eu',
    clusterCountry: 'European Union & Ireland',
    currency: 'EUR',
    price: '99.00',
  });

  const relatedSpokes = spoke.relatedSlugs
    .map((slug) => EU_SUPER_CLUSTER.spokes[slug])
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
      <div className="py-12 px-6 lg:px-10">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareJsonLd) }}
        />

        <div className="max-w-5xl mx-auto space-y-14">
          <Breadcrumbs
            items={[
              { label: 'Solutions', href: '/solutions' },
              { label: 'European Union & Ireland', href: '/solutions/eu' },
              { label: spoke.badge, href: `/solutions/eu/${spoke.slug}` },
            ]}
          />

          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              {spoke.badge} • European Union & Ireland
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
              {spoke.h1}
            </h1>

            <p className="text-slate-400 text-base sm:text-lg leading-relaxed max-w-3xl hero-subtitle">
              {spoke.heroSubtitle}
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
              <Link
                href="/pricing"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all shadow-lg shadow-indigo-600/20"
              >
                Start Free Revenue Recovery
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/solutions/eu"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 font-medium text-sm transition-all"
              >
                Back to European Union & Ireland Super Cluster
              </Link>
            </div>
          </div>

          <BenchmarkStrip benchmark={spoke.industryBenchmark} />

          <DeclineCodeTable declineCodes={spoke.declineCodes} />

          <RecoveryStepsGrid steps={spoke.recoverySteps} />

          <RoiCalculator currencySymbol="€" defaultMrr={45000} />

          <FaqAccordion faqs={spoke.faqs} />

          <CustomerReviews />

          <ConversionCta clusterName="European Union & Ireland" clusterId="eu" />

          <RelatedSpokes clusterId="eu" spokes={relatedSpokes} />
        </div>
      </div>

      <GlobalFooter />
    </div>
  );
}
