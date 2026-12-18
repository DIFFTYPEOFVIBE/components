import React from 'react';
import Link from 'next/link';
import { Layers, ChevronRight, ArrowUpRight, Compass } from 'lucide-react';
import { ClusterSpoke } from '@/lib/seo-clusters/types';

export default function RelatedSpokes({
  clusterId,
  spokes,
}: {
  clusterId: string;
  spokes: ClusterSpoke[];
}) {
  return (
    <div className="pt-10 border-t border-slate-800/80 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-indigo-400" />
          <h4 className="text-sm font-bold uppercase tracking-wider text-slate-300">
            Regional Payment Recovery Silo
          </h4>
        </div>
        <div className="flex items-center gap-4 text-xs font-semibold">
          <Link
            href={`/solutions/${clusterId}`}
            className="text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1 transition-colors"
          >
            All {clusterId.toUpperCase()} Solutions
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
          <span className="text-slate-700">•</span>
          <Link
            href="/solutions"
            className="text-slate-400 hover:text-slate-200 inline-flex items-center gap-1 transition-colors"
          >
            <Compass className="w-3.5 h-3.5" />
            Global Directory
          </Link>
        </div>
      </div>

      {spokes && spokes.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {spokes.map((rel) => {
            const cleanTitle = rel.title.replace(/\s*\|\s*Churn Intercept\s*$/i, '') || rel.h1;
            return (
              <Link
                key={rel.slug}
                href={`/solutions/${clusterId}/${rel.slug}`}
                className="p-4 rounded-xl bg-slate-900/40 border border-slate-800/80 hover:border-indigo-500/50 hover:bg-slate-900/80 transition-all flex items-center justify-between group"
              >
                <div className="space-y-1.5 pr-4">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 inline-block">
                      {rel.badge}
                    </span>
                  </div>
                  <span className="text-xs sm:text-sm font-semibold text-slate-200 group-hover:text-indigo-300 transition-colors line-clamp-2">
                    {cleanTitle}
                  </span>
                  <span className="text-[11px] text-slate-500 line-clamp-1">
                    {rel.heroSubtitle.slice(0, 90)}...
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

