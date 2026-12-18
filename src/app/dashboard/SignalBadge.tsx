import React from 'react';

interface SignalBadgeProps {
  type: string;
}

export default function SignalBadge({ type }: SignalBadgeProps) {
  const styles: Record<string, string> = {
    silent_churn: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    involuntary_risk: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    expansion_ready: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  };
  const labels: Record<string, string> = {
    silent_churn: 'Silent Churn',
    involuntary_risk: 'Card / Billing Risk',
    expansion_ready: 'Expansion Ready',
  };

  return (
    <span
      className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
        styles[type] || 'bg-slate-800 text-slate-300 border-slate-700'
      }`}
    >
      {labels[type] || type}
    </span>
  );
}
