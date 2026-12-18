'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Calculator, ArrowRight, TrendingUp, DollarSign } from 'lucide-react';

export default function RoiCalculator({
  currencySymbol = '$',
  defaultMrr = 45000,
}: {
  currencySymbol?: string;
  defaultMrr?: number;
}) {
  const [mrr, setMrr] = useState<number>(defaultMrr);
  const [churnRate, setChurnRate] = useState<number>(6.5);

  const monthlyAtRisk = (mrr * churnRate) / 100;
  const monthlyRecovered = monthlyAtRisk * 0.714;
  const annualRecovered = monthlyRecovered * 12;
  const starterPlanCost = 99 * 12;
  const roiMultiple = Math.round(annualRecovered / starterPlanCost);

  return (
    <div className="rounded-2xl p-6 sm:p-8 bg-slate-900/90 border border-indigo-500/30 shadow-2xl shadow-indigo-500/10 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-100 text-lg">Interactive MRR Recovery Calculator</h3>
            <p className="text-xs text-slate-400">Modeled on live 71.4% US Stripe recovery benchmarks</p>
          </div>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
          71.4% Avg Save Rate
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-slate-300 font-medium">Monthly Recurring Revenue (MRR)</span>
            <span className="text-indigo-400 font-bold">
              {currencySymbol}{mrr.toLocaleString()}
            </span>
          </div>
          <input
            type="range"
            min={10000}
            max={250000}
            step={5000}
            value={mrr}
            onChange={(e) => setMrr(Number(e.target.value))}
            className="w-full accent-indigo-500 bg-slate-800 h-2 rounded-lg cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-slate-500">
            <span>{currencySymbol}10k</span>
            <span>{currencySymbol}100k</span>
            <span>{currencySymbol}250k+</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-slate-300 font-medium">Monthly Involuntary Churn Rate</span>
            <span className="text-indigo-400 font-bold">{churnRate}%</span>
          </div>
          <input
            type="range"
            min={2.0}
            max={12.0}
            step={0.5}
            value={churnRate}
            onChange={(e) => setChurnRate(Number(e.target.value))}
            className="w-full accent-indigo-500 bg-slate-800 h-2 rounded-lg cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-slate-500">
            <span>2.0% (Low)</span>
            <span>6.5% (Average)</span>
            <span>12.0% (High)</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
        <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
          <span className="text-xs text-slate-400 block mb-1">Monthly Leaked MRR</span>
          <span className="text-xl sm:text-2xl font-bold text-rose-400">
            {currencySymbol}{Math.round(monthlyAtRisk).toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-500 block mt-1">Declines & expired cards</span>
        </div>

        <div className="p-4 rounded-xl bg-slate-950/60 border border-indigo-500/30">
          <span className="text-xs text-slate-400 block mb-1">Recovered Every Month</span>
          <span className="text-xl sm:text-2xl font-bold text-indigo-400">
            +{currencySymbol}{Math.round(monthlyRecovered).toLocaleString()}
          </span>
          <span className="text-[11px] text-emerald-400 block mt-1">Direct retained subscriptions</span>
        </div>

        <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-500/40">
          <span className="text-xs text-indigo-300 block mb-1">Annual Retained Value</span>
          <span className="text-xl sm:text-2xl font-extrabold text-emerald-400">
            +{currencySymbol}{Math.round(annualRecovered).toLocaleString()}
          </span>
          <span className="text-[11px] text-indigo-300 block mt-1">{roiMultiple}x ROI on $99/mo Plan</span>
        </div>
      </div>

      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800/80">
        <div className="text-xs text-slate-400">
          Zero engineering required. Connects via Stripe OAuth in under 2 minutes.
        </div>
        <Link
          href="/pricing"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all shadow-lg shadow-indigo-600/20"
        >
          Recover My Leaked MRR
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
