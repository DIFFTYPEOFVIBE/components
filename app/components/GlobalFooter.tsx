import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Scale, Globe } from 'lucide-react';

const KEY_STATES = [
  { code: 'CA', name: 'California ($500k)' },
  { code: 'TX', name: 'Texas ($500k)' },
  { code: 'NY', name: 'New York ($500k / 100 tx)' },
  { code: 'FL', name: 'Florida ($100k)' },
  { code: 'IL', name: 'Illinois ($100k / 200 tx)' },
  { code: 'PA', name: 'Pennsylvania ($100k)' },
];

const GLOBAL_REGIMES = [
  { code: 'EU', flag: '🇪🇺', name: 'EU VAT One Stop Shop (OSS)' },
  { code: 'UK', flag: '🇬🇧', name: 'UK HMRC VAT (£90k)' },
  { code: 'PH', flag: '🇵🇭', name: 'Philippines BIR VAT (12%)' },
  { code: 'KR', flag: '🇰🇷', name: 'South Korea NTS VAT (10%)' },
  { code: 'BR', flag: '🇧🇷', name: 'Brazil Unified IBS/CBS' },
  { code: 'CA', flag: '🇨🇦', name: 'Canada GST/HST ($30k CAD)' },
  { code: 'AU', flag: '🇦🇺', name: 'Australia ATO GST ($75k AUD)' },
  { code: 'IE', flag: '🇮🇪', name: 'Ireland Revenue VAT (23%)' },
];

export default function GlobalFooter() {
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950 text-slate-400 py-12 px-6 lg:px-10 mt-20">
      <div className="max-w-7xl mx-auto space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="flex items-center gap-2.5 font-bold text-lg text-slate-100">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-black text-white text-sm shadow-md shadow-indigo-600/30">
                GTN
              </div>
              <span className="bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
                GlobalTaxNexus
              </span>
            </Link>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Autonomous multi-state economic nexus surveillance, statutory sales tax threshold calculation, and cross-border VAT monitoring. Gated with cryptographic Stripe billing entitlement ledgers.
            </p>
            <div className="text-xs text-slate-500">
              Operational standard by <span className="text-slate-300 font-semibold">Barnes Enterprises LLC</span>.
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-200">
              <Scale className="w-3.5 h-3.5 text-indigo-400" />
              <span>Surveillance Tools</span>
            </div>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/audit" className="hover:text-cyan-400 text-cyan-300 font-semibold transition-colors">
                  Instant CSV Audit Tool
                </Link>
              </li>
              <li>
                <Link href="/rates" className="hover:text-cyan-400 text-slate-300 transition-colors">
                  50-State Sales Tax Rates
                </Link>
              </li>
              <li>
                <Link href="/do-i-need-to-collect" className="hover:text-cyan-400 text-slate-300 transition-colors">
                  Do I Need to Collect? Hub
                </Link>
              </li>
              <li>
                <Link href="/industries" className="hover:text-cyan-400 text-slate-300 transition-colors">
                  Industry Compliance Guides
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-cyan-400 text-slate-300 transition-colors">
                  Compare Alternatives
                </Link>
              </li>
              <li>
                <Link href="/jurisdictions" className="hover:text-indigo-400 transition-colors">
                  50-State Nexus Matrix
                </Link>
              </li>
              <li>
                <Link href="/permits" className="hover:text-indigo-400 transition-colors">
                  State Permit Applications
                </Link>
              </li>
              <li>
                <Link href="/saas-taxability" className="hover:text-indigo-400 transition-colors">
                  SaaS Taxability Hub
                </Link>
              </li>
              <li>
                <Link href="/cross-border" className="hover:text-indigo-400 transition-colors">
                  Cross-Border Trade Corridors
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-200">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              <span>High-Volume States</span>
            </div>
            <ul className="space-y-1.5 text-xs">
              {KEY_STATES.map((s) => (
                <li key={s.code} className="text-slate-400 hover:text-slate-200 transition-colors">
                  {s.name}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-200">
              <Globe className="w-3.5 h-3.5 text-indigo-400" />
              <span>Cross-Border VAT/GST</span>
            </div>
            <ul className="space-y-1.5 text-xs">
              {GLOBAL_REGIMES.map((r) => (
                <li key={r.code} className="flex items-center gap-1.5 truncate text-slate-400 hover:text-slate-200 transition-colors">
                  <span>{r.flag}</span>
                  <span className="truncate">{r.name}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-900 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            &copy; {new Date().getFullYear()} GlobalTaxNexus. All rights reserved. Registered under Barnes Enterprises LLC.
          </div>
          <div className="flex items-center gap-6">
            <Link href="/pricing" className="hover:text-slate-400 transition-colors">
              Pricing
            </Link>
            <Link href="/settings/billing?org_id=org_demo" className="hover:text-slate-400 transition-colors">
              Billing Portal
            </Link>
            <a
              href="https://github.com/DIFFTYPEOFVIBE/components"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-400 transition-colors"
            >
              GitHub Repository
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
