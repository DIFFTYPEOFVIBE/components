import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://churnintercept.com'),
  title: {
    default: 'Churn Intercept | Autonomous Revenue & Churn Intelligence',
    template: '%s | Churn Intercept',
  },
  description:
    'Autonomous churn interception, Stripe Connect intelligence, and real-time revenue recovery for high-growth B2B SaaS platforms.',
  keywords: [
    'churn reduction',
    'revenue intelligence',
    'Stripe Connect',
    'SaaS metrics',
    'MRR retention',
    'failed payment recovery',
    'customer success automation',
  ],
  alternates: {
    canonical: './',
  },
  authors: [{ name: 'Barnes Enterprises LLC' }],
  creator: 'Barnes Enterprises LLC',
  publisher: 'Barnes Enterprises LLC',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://churnintercept.com',
    siteName: 'Churn Intercept - Barnes Enterprises',
    title: 'Churn Intercept | Autonomous Revenue & Churn Intelligence',
    description:
      'Autonomous churn interception and automated retention engine for B2B SaaS companies.',
    images: [
      {
        url: 'https://churnintercept.com/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Churn Intercept | Autonomous Revenue & Churn Intelligence',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Churn Intercept | Autonomous Revenue Retention',
    description:
      'Autonomous churn interception and automated retention engine for B2B SaaS companies.',
    images: ['https://churnintercept.com/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    other: {
      'msvalidate.01': '8B88990DCB5DFFCF318A3F960D65A8B0',
    },
  },
};

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Churn Intercept',
  legalName: 'Barnes Enterprises LLC',
  url: 'https://churnintercept.com',
  description:
    'Autonomous churn interception, Stripe Connect intelligence, and real-time revenue recovery for high-growth B2B SaaS platforms.',
  foundingDate: '2026',
  sameAs: [
    'https://github.com/retention-engine-ai/retention-engine',
  ],
};

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Churn Intercept',
  url: 'https://churnintercept.com',
  potentialAction: {
    '@type': 'SearchAction',
    target: 'https://churnintercept.com/solutions?q={search_term_string}',
    'query-input': 'required name=search_term_string',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <meta name="msvalidate.01" content="8B88990DCB5DFFCF318A3F960D65A8B0" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
      </head>
      <body className="antialiased bg-slate-950 text-slate-100">{children}</body>
    </html>
  );
}

