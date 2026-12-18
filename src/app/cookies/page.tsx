import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ShieldCheck, Cookie, ArrowLeft } from 'lucide-react';
import GlobalFooter from '../components/GlobalFooter';

export const metadata: Metadata = {
  title: 'Cookie Policy | Churn Intercept',
  description:
    'Cookie Policy for Churn Intercept by Barnes Enterprises LLC. Transparent disclosure of essential session cookies and zero behavioral ad tracking.',
  alternates: { canonical: 'https://churnintercept.com/cookies' },
};

export default function CookiePolicyPage() {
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
            <Cookie className="w-3.5 h-3.5" /> ePrivacy & Cookie Transparency
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-100 tracking-tight">Cookie Policy</h1>
          <p className="text-xs text-slate-500">Effective Date: December 2026 &bull; Barnes Enterprises LLC</p>
        </div>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">1. What Are Cookies?</h2>
          <p>
            Cookies are small text files placed on your device to ensure core website functionality, security, and session persistence.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">2. Cookies We Deploy</h2>
          <p>
            <strong>Churn Intercept does not deploy third-party advertising cookies or cross-site tracking pixels.</strong> We exclusively utilize strictly necessary cookies:
          </p>
          <div className="overflow-x-auto pt-1">
            <table className="w-full text-xs text-left border border-slate-800 rounded-lg">
              <thead className="bg-slate-900/80 text-slate-200">
                <tr>
                  <th className="p-2.5 border-b border-slate-800">Cookie Name</th>
                  <th className="p-2.5 border-b border-slate-800">Type</th>
                  <th className="p-2.5 border-b border-slate-800">Purpose</th>
                  <th className="p-2.5 border-b border-slate-800">Lifespan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-400">
                <tr>
                  <td className="p-2.5 font-mono text-indigo-300">sb-*-auth-token</td>
                  <td className="p-2.5">Strictly Necessary</td>
                  <td className="p-2.5">Maintains authenticated Supabase merchant sessions across page reloads.</td>
                  <td className="p-2.5">Session / 14 days</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-mono text-indigo-300">__stripe_mid / __stripe_sid</td>
                  <td className="p-2.5">Strictly Necessary (Security)</td>
                  <td className="p-2.5">Stripe fraud prevention & checkout session security token.</td>
                  <td className="p-2.5">1 year / 30 mins</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-slate-100">3. Managing Cookie Preferences</h2>
          <p>
            Because we only deploy strictly necessary technical cookies required for authentication and fraud prevention, disabling these cookies via your browser settings may prevent login and checkout from functioning.
          </p>
          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-xs">
            <span className="font-semibold text-slate-200 block">Questions regarding cookie governance:</span>
            <span className="text-slate-400 block">Email: <a href="mailto:privacy@churnintercept.com" className="text-indigo-400 hover:underline">privacy@churnintercept.com</a></span>
          </div>
        </section>
      </main>

      <GlobalFooter />
    </div>
  );
}
