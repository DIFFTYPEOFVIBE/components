import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ShieldCheck, FileText, ArrowLeft } from 'lucide-react';
import GlobalFooter from '../components/GlobalFooter';

export const metadata: Metadata = {
  title: 'Terms of Service | Churn Intercept',
  description:
    'Terms of Service for Churn Intercept by Barnes Enterprises LLC. Governing flat-rate SaaS billing, Stripe Connect authorization, and service levels.',
  alternates: { canonical: 'https://churnintercept.com/terms' },
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
      <header className="border-b border-slate-800/80 px-6 lg:px-10 py-4 max-w-5xl mx-auto w-full flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-base text-slate-100">
          <ShieldCheck className="w-5 h-5 text-indigo-400" />
          <span>Churn Intercept</span>
        </Link>
        <Link href="/" className="text-xs text-slate-400 hover:text-indigo-300 flex items-center gap-1 transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
        </Link>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 space-y-8 text-slate-300 text-sm leading-relaxed">
        <div className="space-y-2 border-b border-slate-800/80 pb-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-semibold">
            <FileText className="w-3.5 h-3.5" /> Subscription Agreement
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight">Terms of Service</h1>
          <p className="text-xs text-slate-500">Effective Date: December 2026 &bull; Barnes Enterprises LLC</p>
        </div>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">1. Acceptance of Terms</h2>
          <p>
            By accessing or connecting a Stripe account to Churn Intercept (<a href="https://churnintercept.com" className="text-indigo-400 hover:underline">churnintercept.com</a>), operated by Barnes Enterprises LLC (&ldquo;Company&rdquo;), you agree to be bound by these Terms of Service. If you represent an entity, you warrant you have legal authority to bind that entity.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">2. Description of Services & Stripe Authorization</h2>
          <p>
            Churn Intercept provides autonomous churn defense, payment failure diagnostics, smart retry scheduling, and customer card updating tools.
            By completing Stripe Connect OAuth onboarding, you grant Churn Intercept read/write webhook permissions necessary to evaluate decline telemetry and execute automated recovery.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">3. Flat-Rate Pricing & Zero Revenue-Share</h2>
          <p>
            Subscriptions are billed on a predictable flat monthly fee ($99 Starter, $249 Growth, $499 Scale).
            <strong>Churn Intercept never charges a percentage tax or revenue-share fee on the ARR or MRR our engine saves.</strong>
            You retain 100% of all recovered subscription revenue.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">4. Cancellations & Billing Portal</h2>
          <p>
            Subscriptions renew monthly. You may upgrade, downgrade, or cancel your subscription at any time with zero cancellation penalties directly through your self-serve customer billing portal. Access continues through the end of your current paid billing period.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">5. Limitation of Liability & Warranty Disclaimer</h2>
          <p>
            Services are provided on an &ldquo;AS IS&rdquo; and &ldquo;AS AVAILABLE&rdquo; basis with a 99.9% uptime target.
            To the maximum extent permitted by applicable law, Barnes Enterprises LLC shall not be liable for indirect, incidental, punitive, or consequential damages resulting from card issuer rejections, bank clearing delays, or Stripe network outages. Total liability is capped at fees paid by customer in the preceding twelve (12) months.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">6. Governing Law & Jurisdiction</h2>
          <p>
            These Terms are governed by the laws of the State of Delaware, United States, without regard to conflict of law principles. Exclusive jurisdiction lies in state or federal courts situated in Delaware.
          </p>
          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-xs">
            <span className="font-semibold text-slate-200 block">Barnes Enterprises LLC</span>
            <span className="text-slate-400 block">Support & Legal Inquiries: <a href="mailto:support@churnintercept.com" className="text-indigo-400 hover:underline">support@churnintercept.com</a></span>
          </div>
        </section>
      </main>

      <GlobalFooter />
    </div>
  );
}
