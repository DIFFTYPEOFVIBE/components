import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://globaltaxnexus.com'),
  title: {
    default: 'GlobalTaxNexus | Autonomous Cross-Border & Multi-State Economic Nexus Monitoring',
    template: '%s | GlobalTaxNexus',
  },
  description:
    'Real-time multi-state economic nexus surveillance, international VAT & GST threshold monitoring, and Stripe subscription entitlement gating.',
  keywords: [
    'tax nexus',
    'economic nexus',
    'sales tax threshold',
    'multi-state compliance',
    'Stripe billing',
    'entitlement gating',
    'VAT compliance',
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
    url: 'https://globaltaxnexus.com',
    siteName: 'GlobalTaxNexus - Barnes Enterprises LLC',
    title: 'GlobalTaxNexus | Autonomous Cross-Border & Multi-State Economic Nexus Monitoring',
    description:
      'Real-time multi-state economic nexus surveillance and Stripe subscription entitlement gating.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'GlobalTaxNexus | Autonomous Economic Nexus Monitoring',
    description:
      'Real-time multi-state economic nexus surveillance and Stripe subscription entitlement gating.',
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
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
};

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'GlobalTaxNexus',
  legalName: 'Barnes Enterprises LLC',
  url: 'https://globaltaxnexus.com',
  description:
    'Autonomous multi-state tax nexus monitoring, statutory threshold calculation, and Stripe entitlement ledger.',
  foundingDate: '2026',
  sameAs: ['https://github.com/DIFFTYPEOFVIBE/components'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </head>
      <body className="antialiased bg-slate-950 text-slate-100">{children}</body>
    </html>
  );
}
