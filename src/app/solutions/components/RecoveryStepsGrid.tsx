import React from 'react';
import { Clock } from 'lucide-react';
import { RecoveryStep } from '@/lib/seo-clusters/types';

export default function RecoveryStepsGrid({ steps }: { steps: RecoveryStep[] }) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-xl font-bold text-slate-100">
          The Autonomous Recovery Pipeline
        </h3>
        <p className="text-sm text-slate-400 mt-1">
          How Churn Intercept resolves payment drops before customers lose access.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {steps.map((s, idx) => (
          <div
            key={idx}
            className="p-5 rounded-xl bg-slate-900/50 border border-slate-800 space-y-2 relative"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-indigo-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {s.timing}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-400">
                Stage {idx + 1}
              </span>
            </div>
            <h4 className="font-bold text-slate-200 text-sm">{s.step}</h4>
            <p className="text-xs text-slate-400 leading-relaxed">{s.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
