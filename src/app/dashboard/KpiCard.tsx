import React from 'react';

interface KpiCardProps {
  title: string;
  value: string | number;
  badge: string;
  badgeColor: 'emerald' | 'rose' | 'indigo' | 'amber';
  icon: React.ReactNode;
  highlight?: 'emerald' | 'rose';
}

export default function KpiCard({
  title,
  value,
  badge,
  badgeColor,
  icon,
  highlight,
}: KpiCardProps) {
  const borderClass =
    highlight === 'emerald'
      ? 'border-emerald-500/40 bg-emerald-500/5'
      : highlight === 'rose'
      ? 'border-rose-500/40 bg-rose-500/5'
      : 'border-slate-800 bg-slate-900';

  const badgeColors = {
    emerald: 'text-emerald-400 bg-emerald-500/10',
    rose: 'text-rose-400 bg-rose-500/10',
    indigo: 'text-indigo-400 bg-indigo-500/10',
    amber: 'text-amber-400 bg-amber-500/10',
  };

  return (
    <div className={`border rounded-xl p-5 shadow-sm ${borderClass}`}>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-400">{title}</span>
        <div className="p-2 rounded-lg bg-slate-800/70">{icon}</div>
      </div>
      <div className="mt-4">
        <div className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-100">{value}</div>
        <span className={`inline-block mt-2 px-2 py-0.5 rounded text-xs font-medium ${badgeColors[badgeColor]}`}>
          {badge}
        </span>
      </div>
    </div>
  );
}
