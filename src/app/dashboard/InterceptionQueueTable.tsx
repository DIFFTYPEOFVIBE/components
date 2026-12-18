import React from 'react';
import { Activity, Zap } from 'lucide-react';
import SignalFilterTabs from './SignalFilterTabs';
import SignalBadge from './SignalBadge';

interface InterceptionQueueTableProps {
  filteredAccounts: any[];
  latestSignalByCustomer: Map<string, any>;
  activeFilter: string;
}

export default function InterceptionQueueTable({
  filteredAccounts,
  latestSignalByCustomer,
  activeFilter,
}: InterceptionQueueTableProps) {
  return (
    <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Activity className="w-5 h-5 text-indigo-400" />
            Live Dual-Signal Interception Queue
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Accounts flagged by 14-day usage decay or Stripe billing friction.
          </p>
        </div>
        <SignalFilterTabs activeFilter={activeFilter} />
      </div>

      {filteredAccounts.length === 0 ? (
        <div className="text-center py-14 border border-dashed border-slate-800 rounded-lg text-slate-500 text-sm">
          No accounts match the selected signal filter.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 text-slate-400 uppercase text-xs">
              <tr>
                <th className="pb-3 font-medium">Subscriber</th>
                <th className="pb-3 font-medium">Signal</th>
                <th className="pb-3 font-medium">14d Usage</th>
                <th className="pb-3 font-medium">MRR</th>
                <th className="pb-3 font-medium">Autonomous Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredAccounts.map((customer) => {
                const sig = latestSignalByCustomer.get(customer.id)!;
                const usagePct = Math.round((sig?.usage_delta_14d || 0) * 100);

                return (
                  <tr key={customer.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-4">
                      <div className="font-medium text-slate-200">{customer.email}</div>
                      <div className="text-xs text-slate-500 font-mono">
                        {customer.external_customer_id}
                      </div>
                    </td>
                    <td className="py-4">
                      <SignalBadge type={sig?.signal_type || 'unknown'} />
                    </td>
                    <td className="py-4 font-mono text-xs">
                      <span
                        className={
                          usagePct <= -50
                            ? 'text-rose-400 font-semibold'
                            : usagePct >= 0
                            ? 'text-emerald-400'
                            : 'text-amber-400'
                        }
                      >
                        {usagePct > 0 ? `+${usagePct}%` : `${usagePct}%`}
                      </span>
                    </td>
                    <td className="py-4 font-semibold text-slate-200">
                      ${Number(customer.mrr || 0).toFixed(2)}
                    </td>
                    <td className="py-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-slate-800 text-slate-300 border border-slate-700">
                        <Zap className="w-3 h-3 text-amber-400" />
                        {sig?.action_taken || 'queued'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
