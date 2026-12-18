import React from 'react';
import { TrendingUp, DollarSign, ArrowUpRight } from 'lucide-react';

interface ExpansionPanelProps {
  expansionReadyAccounts: any[];
  savedCustomers: any[];
  savedMRR: number;
}

export default function ExpansionPanel({
  expansionReadyAccounts,
  savedCustomers,
  savedMRR,
}: ExpansionPanelProps) {
  return (
    <div className="space-y-6">
      {/* Expansion Ready Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-400" />
            Expansion Ready ({expansionReadyAccounts.length})
          </h3>
          <span className="text-xs text-indigo-400 font-medium">≥90% Utilization</span>
        </div>

        {expansionReadyAccounts.length === 0 ? (
          <p className="text-xs text-slate-500">
            No accounts have crossed the 90% seat or API quota threshold yet.
          </p>
        ) : (
          <div className="space-y-3">
            {expansionReadyAccounts.map((c) => {
              const seatPct = Math.round(
                ((c.seats_used || 0) / Math.max(c.seat_limit || 1, 1)) * 100
              );
              return (
                <div
                  key={c.id}
                  className="p-3.5 rounded-lg bg-indigo-500/5 border border-indigo-500/20 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200 truncate max-w-[170px]">
                      {c.email}
                    </span>
                    <span className="inline-flex items-center gap-1 text-indigo-400 font-semibold">
                      Upsell Sent <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5">
                    <div
                      className="bg-indigo-500 h-1.5 rounded-full"
                      style={{ width: `${Math.min(seatPct, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>
                      Seats: {c.seats_used}/{c.seat_limit} ({seatPct}%)
                    </span>
                    <span>Current: ${c.mrr}/mo</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recently Saved MRR Ledger */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-emerald-400" />
            Recently Saved Accounts
          </h3>
          <span className="text-xs text-emerald-400 font-semibold">
            +${savedMRR.toFixed(0)}/mo
          </span>
        </div>

        {savedCustomers.length === 0 ? (
          <p className="text-xs text-slate-500">
            Recovered accounts will appear here once flagged subscribers re-engage or update cards.
          </p>
        ) : (
          <div className="space-y-2.5">
            {savedCustomers.slice(0, 5).map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20 text-xs"
              >
                <span className="text-slate-200 font-medium truncate max-w-[175px]">
                  {c.email}
                </span>
                <span className="text-emerald-400 font-semibold">
                  +${Number(c.mrr).toFixed(2)}/mo
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
