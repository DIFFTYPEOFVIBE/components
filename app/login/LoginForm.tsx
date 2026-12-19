'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createBrowserSupabase } from '@/lib/supabase/client';
import { ShieldCheck, Loader2, Mail, Lock, Sparkles } from 'lucide-react';

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams ? searchParams.get('next') || '/dashboard' : '/dashboard';
  const callbackError = searchParams ? searchParams.get('error') : null;

  const supabase = createBrowserSupabase();

  const [mode, setMode] = useState<'password' | 'magic'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    callbackError ? 'Authentication link expired or invalid. Please try again.' : null
  );
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    if (mode === 'password') {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      setLoading(false);

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      router.push(nextPath);
      router.refresh();
    } else {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });

      setLoading(false);

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      setMagicLinkSent(true);
    }
  }

  return (
    <div className="max-w-md w-full space-y-8">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4" />
          GlobalTaxNexus Compliance Portal
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Welcome back</h1>
        <p className="text-sm text-slate-400">
          Sign in to monitor multi-state nexus exposure, state tax rule changes, and entitlement quotas.
        </p>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-7 space-y-6 shadow-xl">
        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode('password');
              setMagicLinkSent(false);
              setErrorMsg(null);
            }}
            className={`py-2 rounded-md flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'password' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            Password
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('magic');
              setErrorMsg(null);
            }}
            className={`py-2 rounded-md flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'magic' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Magic Link
          </button>
        </div>
        {errorMsg && (
          <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            {errorMsg}
          </div>
        )}

        {magicLinkSent ? (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm text-center space-y-1">
            <p className="font-semibold">Magic link dispatched!</p>
            <p className="text-xs text-emerald-200/80">
              Check <span className="font-mono">{email}</span> and click the one-click login link.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">Work Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="founder@yourcompany.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-10 pr-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {mode === 'password' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {mode === 'password' ? 'Signing in...' : 'Sending Magic Link...'}
                </>
              ) : mode === 'password' ? (
                'Sign In'
              ) : (
                'Send One-Click Magic Link'
              )}
            </button>
          </form>
        )}
      </div>

      <p className="text-center text-sm text-slate-400">
        New to the platform?{' '}
        <Link href="/signup" className="text-indigo-400 hover:text-indigo-300 font-medium">
          Create a free workspace
        </Link>
      </p>
    </div>
  );
}
