import React from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck, Zap, Lock, CreditCard } from 'lucide-react';

interface ConversionCtaProps {
  clusterName?: string;
  clusterId?: string;
  subtitle?: string;
}

export default function ConversionCta({
  clusterName,
  clusterId,
  subtitle,
}: ConversionCtaProps) {
  return (
    <div className="relative overflow-hidden rounded-3xl p-8 sm:p-10 bg-gradient-to-br from-indigo-950/60 via-slate-900/80 to-slate-950 border border-indigo-500/30 shadow-2xl space-y-8">
      {/* Decorative background glow */}
      <div className="absolute -top-24 -right-24 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-3xl space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 text-xs font-semibold">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Autonomous Revenue Protection</span>
        </div>

        <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight">
          {clusterName
            ? `Stop Involuntary Churn in ${clusterName} & Worldwide`
            : 'Stop Involuntary Churn & Recover Failed Payments'}
        </h3>

        <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
          {subtitle ||
            'Connect your Stripe account in 2 minutes. Eliminate involuntary churn, resolve local payment rail declines, and automate smart retries with zero revenue-share tax.'}
        </p>

        {/* Feature Badges */}
        <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-emerald-400" />
            <span>2-Min Stripe Connect</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Lock className="w-4 h-4 text-indigo-400" />
            <span>No Revenue-Share Tax</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-cyan-400" />
            <span>Smart Rail Retries</span>
          </div>
        </div>
      </div>

      {/* Action Links */}
      <div className="relative z-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
        <Link
          href="/signup"
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50"
        >
          <span>Connect Stripe & Start Free</span>
          <ArrowRight className="w-4 h-4" />
        </Link>

        <Link
          href="/pricing"
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-semibold text-sm transition-all"
        >
          <span>View Predictable Pricing</span>
        </Link>

        {clusterId && (
          <Link
            href="/solutions"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-slate-400 hover:text-slate-200 font-medium text-sm transition-all"
          >
            <span>All Solutions Hubs</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}
