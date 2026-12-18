import React from 'react';
import {
  AlertTriangle,
  TrendingUp,
  ShieldCheck,
  Zap,
  Clock,
} from 'lucide-react';
import KpiCard from './KpiCard';

interface HeaderKpiSectionProps {
  savedMRR: number;
  savedAccountsCount: number;
  silentChurnMRR: number;
  silentChurnCount: number;
  expansionPipelineMRR: number;
  expansionCount: number;
  autonomousInterventionsCount: number;
}

export default function HeaderKpiSection({
  savedMRR,
  savedAccountsCount,
  silentChurnMRR,
  silentChurnCount,
  expansionPipelineMRR,
  expansionCount,
  autonomousInterventionsCount,
}: HeaderKpiSectionProps) {
  return (
    <>
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">
              Retention & Expansion Command Center
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
              Autonomous Mode
            </span>
          </div>
          <p className="text-slate-400 text-sm mt-1">
            Dual-signal behavioral decay & Stripe telemetry scoring across your subscriber base.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-400 bg-slate-900 px-4 py-2.5 rounded-lg border border-slate-800">
          <Clock className="w-4 h-4 text-emerald-400" />
          <span>Scoring Sweep: Every 6h • Resend Actions: Enabled</span>
        </div>
      </div>

      {/* 4 Core KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Saved MRR (Recovered)"
          value={`$${savedMRR.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          badge={`${savedAccountsCount} accounts retained`}
          badgeColor="emerald"
          icon={<ShieldCheck className="w-5 h-5 text-emerald-400" />}
          highlight="emerald"
        />
        <KpiCard
          title="Silent Churn Exposure"
          value={`$${silentChurnMRR.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          badge={`${silentChurnCount} decaying accounts`}
          badgeColor="rose"
          icon={<AlertTriangle className="w-5 h-5 text-rose-400" />}
          highlight={silentChurnMRR > 0 ? 'rose' : undefined}
        />
        <KpiCard
          title="Expansion Pipeline"
          value={`+$${expansionPipelineMRR.toLocaleString(undefined, { maximumFractionDigits: 0 })}/mo`}
          badge={`${expansionCount} accounts ≥90% quota`}
          badgeColor="indigo"
          icon={<TrendingUp className="w-5 h-5 text-indigo-400" />}
        />
        <KpiCard
          title="Autonomous Interventions"
          value={autonomousInterventionsCount}
          badge="Emails & webhooks dispatched"
          badgeColor="amber"
          icon={<Zap className="w-5 h-5 text-amber-400" />}
        />
      </div>
    </>
  );
}
