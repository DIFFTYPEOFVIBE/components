import Link from 'next/link';
import type { Metadata } from 'next';
import { ShieldCheck, ArrowRight, Layers, CreditCard, Sparkles, ChevronRight, Globe } from 'lucide-react';
import GlobalFooter from './components/GlobalFooter';

export const metadata: Metadata = {
  title: {
    absolute: 'Churn Intercept | Autonomous Stripe Churn Defense & Revenue Recovery',
  },
  description:
    'Stop involuntary SaaS churn on Stripe. Intercept bank card declines, automate localized dunning, and recover up to 78% of lost MRR in real time.',
  alternates: {
    canonical: 'https://churnintercept.com/',
  },
};

const FEATURED_VECTORS = [
  {
    path: '/solutions/au/stripe-commbank-commbiz-corporate-card-limits-australia',
    flag: '🇦🇺',
    title: 'CommBank Corporate Card Limits (Australia)',
    desc: 'Automate AEST interbank clearing retries and stop spending cap drops on CBA & CommBiz.',
  },
  {
    path: '/solutions/sg/stripe-standard-chartered-singapore-straight2bank-declines',
    flag: '🇸🇬',
    title: 'Standard Chartered Straight2Bank (Singapore)',
    desc: 'Eliminate 3DS challenge timeouts and regional treasury card spending limits in SGD & USD.',
  },
  {
    path: '/solutions/li/stripe-lgt-bank-princely-house-corporate-card-declines',
    flag: '🇱🇮',
    title: 'LGT Bank Corporate Card Declines (Liechtenstein)',
    desc: 'Resolve SmartBanking token challenge drops and private wealth card limits in CHF & EUR.',
  },
  {
    path: '/solutions/be/stripe-peppol-bis-3-mandatory-b2b-e-invoicing-belgium',
    flag: '🇧🇪',
    title: 'Peppol BIS 3.0 B2B E-Invoicing (Belgium)',
    desc: 'Automated Peppol XML transmission and KBO tax validation to prevent AP payment holds.',
  },
];

export default function HomePage() {
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
      {/* Top Navigation */}
      <header className="border-b border-slate-800/80 px-6 lg:px-10 py-4 flex items-center justify-between max-w-7xl mx-auto w-full">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg text-slate-100">
          <ShieldCheck className="w-5 h-5 text-indigo-400" />
          <span>Churn Intercept</span>
        </Link>

        <nav className="flex items-center gap-6 text-sm font-medium text-slate-300">
          <Link href="/solutions" className="hover:text-white transition-colors">
            Solutions
          </Link>
          <Link href="/pricing" className="hover:text-white transition-colors">
            Pricing
          </Link>
          <Link
            href="/dashboard"
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs sm:text-sm transition-all"
          >
            Dashboard
          </Link>
        </nav>
      </header>

      {/* Main Hero Section */}
      <main className="flex flex-col items-center justify-center p-6 my-auto">
        <div className="max-w-2xl w-full text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            Autonomous Revenue Defense
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
            Autonomous Revenue Intelligence
          </h1>

          <p className="text-slate-400 text-base sm:text-lg leading-relaxed max-w-xl mx-auto">
            Connect your Stripe account to automatically ingest historical telemetry, evaluate churn signals, and intercept involuntary churn in real time.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href="/pricing"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all shadow-lg shadow-indigo-600/20"
            >
              View Pricing & Plans
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/solutions"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-medium text-sm transition-all"
            >
              <Globe className="w-4 h-4 text-indigo-400" />
              Explore 66 Regional Hubs
            </Link>
          </div>
        </div>

        {/* Priority Problem Vectors on Homepage */}
        <div className="max-w-5xl w-full mx-auto mt-16 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              High-Impact Regional Revenue Playbooks
            </h2>
            <Link href="/solutions" className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
              All 2,300+ Playbooks <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURED_VECTORS.map((v) => (
              <Link
                key={v.path}
                href={v.path}
                className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-900 transition-all flex flex-col justify-between space-y-2 group"
              >
                <div className="space-y-1.5">
                  <span className="text-lg">{v.flag}</span>
                  <h3 className="text-xs font-bold text-slate-200 group-hover:text-indigo-300 transition-colors line-clamp-2">
                    {v.title}
                  </h3>
                  <p className="text-[11px] text-slate-400 line-clamp-2">
                    {v.desc}
                  </p>
                </div>
                <div className="text-[11px] font-semibold text-indigo-400 group-hover:text-indigo-300 flex items-center gap-1 pt-1">
                  <span>Read Guide</span>
                  <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </main>

      <GlobalFooter />
    </div>
  );
}

