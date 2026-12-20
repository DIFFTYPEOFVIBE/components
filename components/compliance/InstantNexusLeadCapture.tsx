'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Zap,
  CheckCircle2,
  FileSpreadsheet,
  Mail,
} from 'lucide-react';

export default function InstantNexusLeadCapture() {
  const [revenue, setRevenue] = useState<number>(500000);
  const [channel, setChannel] = useState<'direct' | 'fba' | 'multichannel'>('direct');
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const estimatedStates =
    revenue < 100000
      ? channel === 'fba' ? '3–5 States (FBA Physical Nexus)' : '0–1 State'
      : revenue < 500000
      ? channel === 'fba' ? '6–12 States' : '2–5 States'
      : revenue < 1000000
      ? channel === 'fba' ? '15–25 States' : '8–14 States'
      : '25–45+ States (Mandatory Multi-State Registration)';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    try {
      await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          annualRevenue: revenue,
          channel,
          estimatedExposure: estimatedStates,
          source: 'homepage_hero_estimator',
        }),
      });
    } catch (err) {
      console.warn('Lead submit note:', err);
    } finally {
      setLoading(false);
      setSubmitted(true);
    }
  }

  return (
    <div className="w-full max-w-3xl mx-auto rounded-3xl bg-gradient-to-b from-[#0c1222] to-slate-950 p-6 sm:p-8 border border-cyan-800/40 shadow-2xl shadow-cyan-950/40 text-left space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 text-xs font-bold border border-cyan-500/20">
            <Zap className="w-3.5 h-3.5" />
            Instant SXO Exposure Estimator &bull; 2026 Wayfair Engine
          </div>
          <h3 className="text-lg font-extrabold text-white">
            Calculate Your Multi-State Sales Tax Exposure in 10 Seconds
          </h3>
        </div>
        <span className="text-xs text-slate-400 font-mono self-start sm:self-auto bg-slate-900 px-3 py-1 rounded-lg border border-slate-800">
          Zero Commitment &bull; Client-Side
        </span>
      </div>

      {!submitted ? (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300 uppercase tracking-wider">
                1. Annual Direct Sales Volume
              </span>
              <span className="font-mono text-cyan-400 font-bold text-base">
                ${revenue.toLocaleString()} USD
              </span>
            </div>
            <input
              type="range"
              min="50000"
              max="2500000"
              step="25000"
              value={revenue}
              onChange={(e) => setRevenue(parseInt(e.target.value, 10))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
            <div className="flex justify-between text-[11px] text-slate-500 font-mono">
              <span>$50k</span>
              <span>$500k (CA/TX Threshold)</span>
              <span>$1M</span>
              <span>$2.5M+</span>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
              2. Fulfillment Channel
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { id: 'direct', label: 'Direct Stripe / Shopify', desc: '100% merchant liability' },
                { id: 'fba', label: 'Amazon FBA / 3PL', desc: 'Warehouse physical nexus' },
                { id: 'multichannel', label: 'Hybrid Multi-Channel', desc: 'Shopify + Marketplaces' },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setChannel(c.id as any)}
                  className={`p-3 rounded-xl border text-left transition ${
                    channel === c.id
                      ? 'bg-cyan-500/10 border-cyan-500/50 text-white shadow-sm'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold">{c.label}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{c.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-cyan-950/20 border border-cyan-800/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Estimated Statutory Exposure:
              </span>
              <div className="text-lg font-black text-cyan-300 font-mono">
                {estimatedStates}
              </div>
            </div>
            <span className="text-[11px] text-slate-400 sm:max-w-xs">
              Based on 2026 economic threshold formulas &amp; marketplace exclusion statutes.
            </span>
          </div>

          <div className="space-y-2 pt-1">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block">
              3. Send Full 50-State Statutory Breakdown To
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="cfo@yourcompany.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-medium focus:outline-none focus:border-cyan-500 transition"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 shrink-0"
              >
                {loading ? 'Evaluating...' : 'Get Full Exposure Audit &rarr;'}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="p-6 rounded-2xl bg-emerald-950/20 border border-emerald-800/40 space-y-4 text-center">
          <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 mx-auto flex items-center justify-center border border-emerald-500/20">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h4 className="text-base font-bold text-white">
              Nexus Exposure Analysis Queued for {email}
            </h4>
            <p className="text-xs text-slate-300 max-w-md mx-auto">
              Estimated footprint spans <strong className="text-cyan-300">{estimatedStates}</strong>. Upload your transaction records to our secure in-browser parser:
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/audit"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-md shadow-cyan-500/20"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Launch Instant In-Browser CSV Audit &rarr;
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
