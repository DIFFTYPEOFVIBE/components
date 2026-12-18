"use client";

import Link from "next/link";
import type { EntitlementGateErrorState } from "@/lib/entitlementGate";

interface EntitlementGateBannerProps {
  gateState: EntitlementGateErrorState | null;
  onDismiss?: () => void;
  className?: string;
}

export function EntitlementGateBanner({
  gateState,
  onDismiss,
  className = "",
}: EntitlementGateBannerProps) {
  if (!gateState) return null;

  const isForbidden = gateState.kind === "plan_feature_forbidden";

  const containerClasses = isForbidden
    ? "border-indigo-200 bg-indigo-50/90 text-indigo-950"
    : "border-amber-300 bg-amber-50/95 text-amber-950";

  const badgeClasses = isForbidden
    ? "bg-indigo-100 text-indigo-800 border-indigo-200"
    : "bg-amber-100 text-amber-900 border-amber-200";

  const buttonClasses = isForbidden
    ? "bg-indigo-600 hover:bg-indigo-700 text-white"
    : "bg-amber-900 hover:bg-amber-800 text-white";

  const showQuotaBar =
    gateState.kind === "quota_exceeded" &&
    typeof gateState.used === "number" &&
    typeof gateState.limit === "number" &&
    gateState.limit > 0;

  const pct = showQuotaBar
    ? Math.min(100, Math.round((gateState.used! / gateState.limit!) * 100))
    : 0;

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`rounded-xl border p-4 shadow-sm transition ${containerClasses} ${className}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-medium ${badgeClasses}`}
            >
              HTTP {gateState.status} · {gateState.code}
            </span>
            <h3 className="text-sm font-semibold leading-snug">
              {gateState.title}
            </h3>
          </div>

          <p className="text-sm leading-relaxed opacity-90">
            {gateState.message}
          </p>

          {showQuotaBar && (
            <div className="pt-1">
              <div className="mb-1 flex justify-between text-xs font-medium opacity-80">
                <span>{gateState.quotaMetric?.replace(/[_-]+/g, " ")}</span>
                <span>
                  {gateState.used!.toLocaleString()} /{" "}
                  {gateState.limit!.toLocaleString()} ({pct}%)
                </span>
              </div>
              <div className="h-1.5 w-full max-w-md overflow-hidden rounded-full bg-amber-200/80">
                <div
                  className="h-full rounded-full bg-amber-800"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={gateState.ctaHref}
            className={`inline-flex items-center justify-center rounded-lg px-3.5 py-2 text-xs font-semibold transition ${buttonClasses}`}
          >
            {gateState.ctaLabel}
          </Link>

          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notice"
              className="rounded-lg border border-current/15 px-2.5 py-2 text-xs font-medium opacity-75 transition hover:opacity-100"
            >
              Dismiss
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
