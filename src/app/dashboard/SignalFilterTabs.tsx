'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';

const TABS = [
  { id: 'all', label: 'All Signals' },
  { id: 'silent_churn', label: 'Silent Churn' },
  { id: 'involuntary_risk', label: 'Billing Risk' },
  { id: 'expansion_ready', label: 'Expansion' },
];

export default function SignalFilterTabs({ activeFilter }: { activeFilter: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function selectTab(filterId: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (filterId === 'all') {
      params.delete('filter');
    } else {
      params.set('filter', filterId);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  return (
    <div className="inline-flex rounded-lg bg-slate-950 p-1 border border-slate-800">
      {TABS.map((tab) => {
        const isActive = activeFilter === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => selectTab(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              isActive
                ? 'bg-slate-800 text-slate-100 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

