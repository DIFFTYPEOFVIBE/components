import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAuthenticatedTenant } from '@/lib/supabase/server';
import { ShieldCheck, LayoutDashboard, Settings, CreditCard } from 'lucide-react';
import SignOutButton from './SignOutButton';

export const metadata: Metadata = {
  title: 'Dashboard | Churn Intercept',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  let tenant: any = null;

  try {
    const session = await requireAuthenticatedTenant();
    tenant = session.tenant;
  } catch (err: any) {
    if (err && typeof err === 'object' && 'digest' in err) {
      throw err; // Allow Next.js redirect to /login
    }
  }

  const planStyles: Record<string, string> = {
    free: 'bg-slate-800 text-slate-300 border-slate-700',
    starter: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
    growth: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    scale: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  };

  const tier = tenant?.plan_tier || 'free';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur sticky top-0 z-50 px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/dashboard" className="flex items-center gap-2 font-bold text-lg text-slate-100">
            <ShieldCheck className="w-5 h-5 text-indigo-400" />
            <span>RetentionEngine</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-sm font-medium text-slate-400">
            <Link
              href="/dashboard"
              className="px-3 py-1.5 rounded-lg hover:text-slate-100 hover:bg-slate-800/60 transition-colors flex items-center gap-2"
            >
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </Link>
            <Link
              href="/settings"
              className="px-3 py-1.5 rounded-lg hover:text-slate-100 hover:bg-slate-800/60 transition-colors flex items-center gap-2"
            >
              <Settings className="w-4 h-4" />
              Settings & SDK
            </Link>
            <Link
              href="/pricing"
              className="px-3 py-1.5 rounded-lg hover:text-slate-100 hover:bg-slate-800/60 transition-colors flex items-center gap-2"
            >
              <CreditCard className="w-4 h-4" />
              Billing & Plans
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          {/* Workspace & Plan Badge */}
          <div className="hidden sm:flex items-center gap-2.5 bg-slate-950 px-3.5 py-1.5 rounded-lg border border-slate-800 text-xs">
            <span className="font-semibold text-slate-200 truncate max-w-[140px]">
              {tenant?.name || 'Workspace'}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider border ${
                planStyles[tier] || planStyles.free
              }`}
            >
              {tier}
            </span>
          </div>

          <SignOutButton />
        </div>
      </header>

      {/* Main Page Content */}
      <main className="flex-1">{children}</main>
    </div>
  );
}
