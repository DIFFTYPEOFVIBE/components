import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Globe, Layers } from 'lucide-react';

const TOP_REGIONS = [
  { code: 'us', flag: '🇺🇸', name: 'United States' },
  { code: 'au', flag: '🇦🇺', name: 'Australia' },
  { code: 'gb', flag: '🇬🇧', name: 'United Kingdom', path: 'uk' },
  { code: 'ca', flag: '🇨🇦', name: 'Canada' },
  { code: 'sg', flag: '🇸🇬', name: 'Singapore' },
  { code: 'de', flag: '🇩🇪', name: 'Germany' },
  { code: 'br', flag: '🇧🇷', name: 'Brazil' },
  { code: 'il', flag: '🇮🇱', name: 'Israel' },
  { code: 'li', flag: '🇱🇮', name: 'Liechtenstein' },
  { code: 'cz', flag: '🇨🇿', name: 'Czechia' },
  { code: 'hr', flag: '🇭🇷', name: 'Croatia' },
  { code: 'be', flag: '🇧🇪', name: 'Belgium' },
  { code: 'ar', flag: '🇦🇷', name: 'Argentina' },
  { code: 'fr', flag: '🇫🇷', name: 'France' },
];

const FEATURED_VECTORS = [
  {
    path: '/solutions/au/stripe-commbank-commbiz-corporate-card-limits-australia',
    flag: '🇦🇺',
    title: 'CommBank Limits (AU)',
  },
  {
    path: '/solutions/sg/stripe-standard-chartered-singapore-straight2bank-declines',
    flag: '🇸🇬',
    title: 'StanChart Declines (SG)',
  },
  {
    path: '/solutions/li/stripe-lgt-bank-princely-house-corporate-card-declines',
    flag: '🇱🇮',
    title: 'LGT Bank Declines (LI)',
  },
  {
    path: '/solutions/be/stripe-peppol-bis-3-mandatory-b2b-e-invoicing-belgium',
    flag: '🇧🇪',
    title: 'Peppol BIS 3.0 (BE)',
  },
  {
    path: '/solutions/il/stripe-israeli-delaware-flip-cross-border-us-saas-billing',
    flag: '🇮🇱',
    title: 'Delaware Flip (IL)',
  },
  {
    path: '/solutions/br/stripe-elo-hipercard-domestic-scheme-churn-brazil',
    flag: '🇧🇷',
    title: 'Elo & Hipercard (BR)',
  },
];

export default function GlobalFooter() {
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950 text-slate-400 py-10 px-6 lg:px-10 mt-16">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2 space-y-3">
            <Link href="/" className="flex items-center gap-2 font-bold text-base text-slate-100">
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
              <span>Churn Intercept</span>
            </Link>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Autonomous churn defense & real-time revenue recovery for B2B SaaS on Stripe.
              Recover card declines, automate regional dunning, and protect ARR without revenue-share tax.
            </p>
            <div className="text-xs text-slate-500">
              By <span className="text-slate-300 font-medium">Barnes Enterprises LLC</span>.
            </div>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">Platform</h4>
            <ul className="space-y-1.5 text-xs">
              <li><Link href="/solutions" className="hover:text-indigo-400 transition-colors">Directory (66 Regions)</Link></li>
              <li><Link href="/pricing" className="hover:text-indigo-400 transition-colors">Flat-Rate Pricing</Link></li>
              <li><Link href="/dashboard" className="hover:text-indigo-400 transition-colors">Live Dashboard</Link></li>
              <li><Link href="/login" className="hover:text-indigo-400 transition-colors">Sign In</Link></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-indigo-400" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">Global Hubs</h4>
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-xs">
              {TOP_REGIONS.map((r) => (
                <Link key={r.code} href={`/solutions/${r.path || r.code}`} className="hover:text-indigo-300 transition-colors flex items-center gap-1 truncate">
                  <span>{r.flag}</span>
                  <span className="truncate">{r.name}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">Top Playbooks</h4>
            </div>
            <ul className="space-y-1.5 text-xs">
              {FEATURED_VECTORS.map((v) => (
                <li key={v.path}>
                  <Link href={v.path} className="hover:text-indigo-300 transition-colors flex items-center gap-1 truncate">
                    <span>{v.flag}</span>
                    <span className="truncate">{v.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-3">
            <span>© {new Date().getFullYear()} Barnes Enterprises LLC.</span>
            <span className="hidden sm:inline text-slate-700">•</span>
            <span className="text-[11px] text-slate-600">Enterprise Stripe Revenue Defense</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs">
            <Link href="/privacy" className="hover:text-indigo-400 transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-indigo-400 transition-colors">Terms of Service</Link>
            <Link href="/dpa" className="hover:text-indigo-400 transition-colors">DPA (GDPR)</Link>
            <Link href="/cookies" className="hover:text-indigo-400 transition-colors">Cookie Policy</Link>
            <Link href="/pricing" className="hover:text-indigo-400 transition-colors">Pricing</Link>
            <Link href="/login" className="hover:text-indigo-400 transition-colors">Sign In</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
