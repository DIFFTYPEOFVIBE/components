import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ShieldCheck, Lock, ArrowLeft } from 'lucide-react';
import GlobalFooter from '../components/GlobalFooter';

export const metadata: Metadata = {
  title: 'Privacy Policy | Churn Intercept',
  description:
    'Privacy Policy for Churn Intercept by Barnes Enterprises LLC. Learn how we handle Stripe telemetry, merchant data, and comply with GDPR & CCPA.',
  alternates: { canonical: 'https://churnintercept.com/privacy' },
};

export default function PrivacyPolicyPage() {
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
            <Lock className="w-3.5 h-3.5" /> Data Governance & GDPR
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight">Privacy Policy</h1>
          <p className="text-xs text-slate-500">Effective Date: December 2026 &bull; Barnes Enterprises LLC</p>
        </div>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">1. Overview</h2>
          <p>
            Barnes Enterprises LLC (&ldquo;Company&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;) operates Churn Intercept (<a href="https://churnintercept.com" className="text-indigo-400 hover:underline">churnintercept.com</a>).
            We act as a B2B data processor under GDPR Article 28 and CCPA. <strong>We never sell, rent, or monetize merchant data.</strong>
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">2. Information Processed</h2>
          <ul className="list-disc pl-5 space-y-1 text-slate-400 text-xs sm:text-sm">
            <li><strong>Merchant Workspace:</strong> Name, work email, workspace settings, connected Stripe Account ID.</li>
            <li><strong>Billing Telemetry:</strong> Plan intervals, subscription amounts, invoice failure codes (e.g., <code>card_velocity_exceeded</code>), and card expiry dates.</li>
            <li><strong>PCI Scope Isolation:</strong> We <em>never</em> receive, store, or process raw Primary Account Numbers (PANs) or CVVs. All payment credentials are encrypted by Stripe under PCI-DSS Level 1.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">3. Legal Bases (GDPR / CCPA)</h2>
          <p>
            Processing is conducted under Contract Performance (Art. 6(1)(b) GDPR) to deliver payment retry automation, Legitimate Interests (Art. 6(1)(f)) for security monitoring, and Legal Compliance (Art. 6(1)(c)).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">4. Certified Sub-processors</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
              <span className="font-bold text-slate-200 block">Stripe, Inc.</span>
              <span className="text-slate-400">Payment orchestration & Connect OAuth tokenization.</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
              <span className="font-bold text-slate-200 block">Supabase, Inc. (AWS us-east-1)</span>
              <span className="text-slate-400">Encrypted multi-tenant PostgreSQL database with RLS.</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
              <span className="font-bold text-slate-200 block">Vercel, Inc.</span>
              <span className="text-slate-400">Global edge compute, TLS termination, asset distribution.</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800">
              <span className="font-bold text-slate-200 block">Resend, Inc.</span>
              <span className="text-slate-400">Transactional email delivery for customer pre-dunning.</span>
            </div>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">5. Retention & Your Rights</h2>
          <p>
            Webhook logs are purged after 90 days. Workspace disconnects initiate permanent deletion of customer records within 30 days. To exercise GDPR/CCPA access or deletion rights, contact:
          </p>
          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-xs">
            <span className="font-semibold text-slate-200 block">Barnes Enterprises LLC — Privacy Office</span>
            <span className="text-slate-400 block">Email: <a href="mailto:privacy@churnintercept.com" className="text-indigo-400 hover:underline">privacy@churnintercept.com</a></span>
          </div>
        </section>
      </main>

      <GlobalFooter />
    </div>
  );
}
