import React from 'react';
import { IndustryBenchmark } from '@/lib/seo-clusters/types';

export default function BenchmarkStrip({ benchmark }: { benchmark: IndustryBenchmark }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
      <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800">
        <span className="text-xs text-slate-400 block mb-1">Baseline Churn Hazard</span>
        <span className="text-xl sm:text-2xl font-bold text-rose-400">
          {benchmark.averageFailureRate}
        </span>
        <span className="text-[11px] text-slate-500 block mt-1">Unassisted Stripe decay</span>
      </div>

      <div className="p-5 rounded-xl bg-slate-900/60 border border-indigo-500/30">
        <span className="text-xs text-slate-400 block mb-1">Autonomous Recovery Rate</span>
        <span className="text-xl sm:text-2xl font-bold text-emerald-400">
          {benchmark.recoverySuccessRate}
        </span>
        <span className="text-[11px] text-slate-500 block mt-1">Verified US subscriber saves</span>
      </div>

      <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800">
        <span className="text-xs text-slate-400 block mb-1">Average Value Preserved</span>
        <span className="text-xl sm:text-2xl font-bold text-indigo-400">
          {benchmark.avgSavedPer50kMRR}
        </span>
        <span className="text-[11px] text-slate-500 block mt-1">Direct monthly bottom-line addition</span>
      </div>
    </div>
  );
}
