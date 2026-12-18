import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { DeclineStrategy } from '@/lib/seo-clusters/types';

export default function DeclineCodeTable({ declineCodes }: { declineCodes: DeclineStrategy[] }) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-xl font-bold text-slate-100">
          Stripe Decline Codes & Recovery Strategies
        </h3>
        <p className="text-sm text-slate-400 mt-1">
          Exact decline behavior and automated interception workflows handled by Churn Intercept.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/50">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-900 text-xs uppercase tracking-wider text-slate-400 border-b border-slate-800">
            <tr>
              <th className="px-5 py-3.5 font-semibold">Stripe Error Code</th>
              <th className="px-5 py-3.5 font-semibold">Root Cause</th>
              <th className="px-5 py-3.5 font-semibold">Autonomous Recovery Strategy</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {declineCodes.map((item) => (
              <tr key={item.code} className="hover:bg-slate-900/80 transition-colors">
                <td className="px-5 py-4 font-mono text-xs font-semibold text-rose-400 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {item.code}
                  </div>
                </td>
                <td className="px-5 py-4 text-xs sm:text-sm text-slate-300">
                  {item.reason}
                </td>
                <td className="px-5 py-4 text-xs sm:text-sm text-emerald-400 font-medium">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
                    <span>{item.strategy}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
