import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ShieldCheck, Database, ArrowLeft, CheckCircle2 } from 'lucide-react';
import GlobalFooter from '../components/GlobalFooter';

export const metadata: Metadata = {
  title: 'Data Processing Addendum (DPA) | Churn Intercept',
  description:
    'Data Processing Addendum for Churn Intercept by Barnes Enterprises LLC. Governing GDPR Article 28 processor terms and Standard Contractual Clauses.',
  alternates: { canonical: 'https://churnintercept.com/dpa' },
};

export default function DpaPage() {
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
            <Database className="w-3.5 h-3.5" /> GDPR Article 28 Compliance
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight">Data Processing Addendum</h1>
          <p className="text-xs text-slate-500">Effective Date: December 2026 &bull; Barnes Enterprises LLC</p>
        </div>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">1. Scope & Application</h2>
          <p>
            This Data Processing Addendum (&ldquo;DPA&rdquo;) supplements the Terms of Service between Barnes Enterprises LLC (&ldquo;Processor&rdquo;) and subscribing merchants (&ldquo;Controller&rdquo;), governing processing under GDPR, UK GDPR, and Swiss FADP.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">2. Technical & Organizational Measures (TOMs)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 space-y-1">
              <span className="font-bold text-slate-200 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" /> Encryption at Rest & Transit</span>
              <p className="text-slate-400">Database encrypted with AES-256. Webhooks and API endpoints enforce TLS 1.3 encryption.</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 space-y-1">
              <span className="font-bold text-slate-200 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" /> Row-Level Security (RLS)</span>
              <p className="text-slate-400">PostgreSQL row-level isolation guarantees strict multi-tenant separation across all merchant workspaces.</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 space-y-1">
              <span className="font-bold text-slate-200 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" /> Zero PCI Footprint</span>
              <p className="text-slate-400">Raw credit card PANs and CVVs never touch our application. Tokenized via Stripe PCI-DSS Level 1.</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 space-y-1">
              <span className="font-bold text-slate-200 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-indigo-400" /> Least-Privilege Access</span>
              <p className="text-slate-400">Role-based access control (RBAC), multi-factor authentication, and audit logs on all production environments.</p>
            </div>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">3. Standard Contractual Clauses (SCCs)</h2>
          <p>
            Transfers of personal data originating in the European Economic Area (EEA), UK, or Switzerland to US infrastructure are governed by the EU Commission Standard Contractual Clauses (Module 2: Controller-to-Processor), incorporated herein by reference.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">4. Sub-processors & Deletion</h2>
          <p>
            Controller authorizes engagement of SOC-2 Type II sub-processors (Stripe, Supabase, Vercel, Resend). Upon subscription termination, all customer records and webhook tokens are permanently expunged within 30 days.
          </p>
          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-xs">
            <span className="font-semibold text-slate-200 block">DPA Counter-signing & Security Audit Requests:</span>
            <span className="text-slate-400 block">Email: <a href="mailto:dpa@churnintercept.com" className="text-indigo-400 hover:underline">dpa@churnintercept.com</a></span>
          </div>
        </section>
      </main>

      <GlobalFooter />
    </div>
  );
}
