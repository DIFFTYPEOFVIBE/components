"use client";

import React from "react";
import Link from "next/link";
import { EntitlementGateErrorState } from "../../lib/entitlements";

interface EntitlementGateModalProps {
  gateState: EntitlementGateErrorState | null;
  onClose: () => void;
}

export function EntitlementGateModal({ gateState, onClose }: EntitlementGateModalProps) {
  if (!gateState) return null;

  const isQuota = gateState.kind === "quota_exceeded";
  const isFeature = gateState.kind === "plan_feature_forbidden";
  const isBilling = gateState.kind === "payment_required";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="entitlement-gate-title"
        className="w-full max-w-lg rounded-xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl text-white"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                isFeature
                  ? "bg-purple-950/60 text-purple-400 border border-purple-800"
                  : isQuota
                  ? "bg-amber-950/60 text-amber-400 border border-amber-800"
                  : "bg-red-950/60 text-red-400 border border-red-800"
              }`}
            >
              {isFeature ? "★" : isQuota ? "⚡" : "!"}
            </div>
            <div>
              <h3 id="entitlement-gate-title" className="text-lg font-semibold text-white">
                {gateState.title}
              </h3>
              {gateState.planTier && (
                <span className="text-xs uppercase tracking-wider text-neutral-400">
                  {gateState.planTier} Plan
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="text-neutral-400 hover:text-white transition-colors text-xl font-bold p-1 leading-none"
          >
            &times;
          </button>
        </div>

        <p className="mt-4 text-sm text-neutral-300 leading-relaxed">
          {gateState.message}
        </p>

        {isQuota && typeof gateState.used === "number" && typeof gateState.limit === "number" && (
          <div className="mt-4 rounded-lg bg-neutral-800/60 border border-neutral-700/60 p-3">
            <div className="flex justify-between text-xs text-neutral-400 mb-1">
              <span>Usage Consumption</span>
              <span>
                {gateState.used.toLocaleString()} / {gateState.limit.toLocaleString()}
              </span>
            </div>
            <div className="h-2 w-full bg-neutral-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full"
                style={{
                  width: `${Math.min(100, (gateState.used / (gateState.limit || 1)) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-neutral-300 hover:bg-neutral-800 transition-colors"
          >
            Dismiss
          </button>
          <Link
            href={gateState.ctaHref}
            className={`rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors shadow-sm ${
              isFeature
                ? "bg-purple-600 hover:bg-purple-500"
                : isQuota
                ? "bg-amber-600 hover:bg-amber-500 text-neutral-900 font-semibold"
                : "bg-blue-600 hover:bg-blue-500"
            }`}
          >
            {gateState.ctaLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
