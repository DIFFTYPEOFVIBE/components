import Link from 'next/link';
import { AlertCircle, ArrowLeft } from 'lucide-react';

export default function OnboardingPage({
  searchParams,
}: {
  searchParams?: { error?: string };
}) {
  const error = searchParams?.error;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 space-y-6 text-center">
        {error ? (
          <>
            <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 mx-auto flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-100">Connection Failed</h2>
              <p className="text-rose-400 text-sm mt-2">{error}</p>
            </div>
          </>
        ) : (
          <div>
            <h2 className="text-xl font-bold text-slate-100">Stripe Onboarding</h2>
            <p className="text-slate-400 text-sm mt-2">
              Connect your Stripe account to start tracking multi-state sales tax thresholds and entitlement limits.
            </p>
          </div>
        )}

        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
