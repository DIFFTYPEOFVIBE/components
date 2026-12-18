"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { EntitlementGateBanner } from "@/components/compliance/EntitlementGateBanner";
import {
  parseEntitlementGateResponse,
  type EntitlementGateErrorState,
} from "@/lib/entitlementGate";

type PlanTier = "starter" | "growth" | "agency";

export interface QuotaUsageSummary {
  used: number;
  limit: number;
  remaining: number;
}

export interface EntitlementSummary {
  org_id: string;
  has_entitlement: boolean;
  plan_tier: string;
  subscription_status: string;
  stripe_customer_id: string | null;
  current_period_end: string | null;
  period_key: string;
  monitored_jurisdictions: QuotaUsageSummary;
  monthly_rule_checks: QuotaUsageSummary;
}

interface PlanOption {
  tier: PlanTier;
  name: string;
  priceLabel: string;
  description: string;
  highlights: string[];
  recommended?: boolean;
}

const PLAN_OPTIONS: PlanOption[] = [
  {
    tier: "starter",
    name: "Starter",
    priceLabel: "$49 / mo",
    description: "Core economic nexus calculator & baseline state monitoring.",
    highlights: [
      "Up to 5 monitored jurisdictions",
      "1,000 monthly rule checks",
      "Nexus calculator & state monitor",
    ],
  },
  {
    tier: "growth",
    name: "Growth",
    priceLabel: "$149 / mo",
    description: "Automated .gov diff alerts, CSV/API exports & higher volume.",
    highlights: [
      "Up to 25 monitored jurisdictions",
      "10,000 monthly rule checks",
      "Resend diff digests & API export",
    ],
    recommended: true,
  },
  {
    tier: "agency",
    name: "Agency",
    priceLabel: "$399 / mo",
    description: "Full 50-state coverage & multi-entity compliance operations.",
    highlights: [
      "Up to 50 monitored jurisdictions",
      "100,000 monthly rule checks",
      "Multi-entity support & full exports",
    ],
  },
];

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || ""
).replace(/\/$/, "");


function formatStatusBadge(statusValue: string): {
  label: string;
  classes: string;
} {
  const normalized = statusValue.trim().toLowerCase();
  if (normalized === "active" || normalized === "trialing") {
    return {
      label: normalized.toUpperCase(),
      classes: "bg-emerald-100 text-emerald-800 border-emerald-200",
    };
  }
  if (normalized === "past_due") {
    return {
      label: "PAST DUE",
      classes: "bg-amber-100 text-amber-900 border-amber-200",
    };
  }
  if (normalized === "canceled" || normalized === "unpaid") {
    return {
      label: normalized.toUpperCase(),
      classes: "bg-rose-100 text-rose-800 border-rose-200",
    };
  }
  return {
    label: (normalized || "INACTIVE").toUpperCase(),
    classes: "bg-slate-100 text-slate-700 border-slate-200",
  };
}

function QuotaProgressBar({
  label,
  quota,
  loading,
}: {
  label: string;
  quota: QuotaUsageSummary | undefined;
  loading: boolean;
}) {
  const used = quota?.used ?? 0;
  const limit = quota?.limit ?? 0;
  const remaining = quota?.remaining ?? Math.max(0, limit - used);
  const rawPct = limit > 0 ? Math.round((used / limit) * 100) : 0;
  const clampedPct = Math.min(100, Math.max(0, rawPct));
  const isNearOrOverLimit = limit > 0 && used >= limit;
  const isHighUsage = !isNearOrOverLimit && clampedPct >= 80;

  const barColor = isNearOrOverLimit
    ? "bg-rose-600"
    : isHighUsage
      ? "bg-amber-500"
      : "bg-indigo-600";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </span>
        <span className="text-xs font-medium text-slate-600">
          {loading ? "Syncing..." : `${remaining.toLocaleString()} remaining`}
        </span>
      </div>

      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-bold text-slate-950">
          {loading ? "—" : used.toLocaleString()}
        </span>
        <span className="text-sm font-medium text-slate-500">
          / {loading ? "—" : limit.toLocaleString()} ({clampedPct}%)
        </span>
      </div>

      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit > 0 ? limit : 100}
        aria-valuenow={used}
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${loading ? 0 : clampedPct}%` }}
        />
      </div>
    </div>
  );
}

function BillingSettingsContent() {
  const searchParams = useSearchParams();

  const initialOrgId = useMemo(() => {
    const queryOrg = searchParams.get("org_id")?.trim();
    if (queryOrg) return queryOrg;
    return process.env.NEXT_PUBLIC_DEFAULT_ORG_ID?.trim() || "org_demo";
  }, [searchParams]);

  const checkoutStatus = searchParams.get("checkout");

  const [orgId, setOrgId] = useState<string>(initialOrgId);
  const [customerEmail, setCustomerEmail] = useState<string>("");
  const [currentTier, setCurrentTier] = useState<PlanTier>("starter");
  const [loadingTier, setLoadingTier] = useState<PlanTier | null>(null);
  const [portalLoading, setPortalLoading] = useState<boolean>(false);
  const [gateError, setGateError] = useState<EntitlementGateErrorState | null>(
    null
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [entitlement, setEntitlement] = useState<EntitlementSummary | null>(null);
  const [loadingEntitlement, setLoadingEntitlement] = useState<boolean>(false);

  const normalizedOrgId = orgId.trim();

  const loadEntitlement = useCallback(async (targetOrgId: string) => {
    if (!targetOrgId) {
      setEntitlement(null);
      return;
    }
    setLoadingEntitlement(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/billing/entitlement`, {
        headers: { "X-Org-Id": targetOrgId },
      });
      if (res.ok) {
        const data: EntitlementSummary = await res.json();
        setEntitlement(data);
        if (data.plan_tier && ["starter", "growth", "agency"].includes(data.plan_tier)) {
          setCurrentTier(data.plan_tier as PlanTier);
        }
      }
    } catch {
      // Non-blocking background fetch
    } finally {
      setLoadingEntitlement(false);
    }
  }, []);

  useEffect(() => {
    if (normalizedOrgId) {
      void loadEntitlement(normalizedOrgId);
    }
  }, [normalizedOrgId, loadEntitlement]);

  async function handleStartCheckout(planTier: PlanTier) {
    setGateError(null);
    setStatusMessage(null);

    if (!normalizedOrgId) {
      setStatusMessage("Enter a valid Organization ID before starting checkout.");
      return;
    }

    setLoadingTier(planTier);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/billing/checkout-session`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Org-Id": normalizedOrgId,
        },
        body: JSON.stringify({
          plan_tier: planTier,
          ...(customerEmail.trim()
            ? { customer_email: customerEmail.trim() }
            : {}),
        }),
      });

      const parsedGate = await parseEntitlementGateResponse(response);
      if (parsedGate) {
        setGateError(parsedGate);
        return;
      }

      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.url) {
        setStatusMessage(
          data?.detail?.message ||
            data?.detail ||
            `Unable to start Checkout session (HTTP ${response.status}).`
        );
        return;
      }

      setCurrentTier(planTier);
      window.location.assign(String(data.url));
    } catch {
      setStatusMessage(
        "Network error while connecting to the billing service. Please retry."
      );
    } finally {
      setLoadingTier(null);
    }
  }

  async function handleOpenPortal() {
    setGateError(null);
    setStatusMessage(null);

    if (!normalizedOrgId) {
      setStatusMessage(
        "Enter a valid Organization ID before opening the Billing Portal."
      );
      return;
    }

    setPortalLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/billing/portal-session`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Org-Id": normalizedOrgId,
        },
        body: JSON.stringify({
          return_url:
            typeof window !== "undefined"
              ? `${window.location.origin}/settings/billing`
              : undefined,
        }),
      });

      const parsedGate = await parseEntitlementGateResponse(response);
      if (parsedGate) {
        setGateError(parsedGate);
        return;
      }

      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.url) {
        setStatusMessage(
          data?.detail?.message ||
            data?.detail ||
            `Unable to open Billing Portal (HTTP ${response.status}).`
        );
        return;
      }

      window.location.assign(String(data.url));
    } catch {
      setStatusMessage(
        "Network error while opening the Stripe Billing Portal. Please retry."
      );
    } finally {
      setPortalLoading(false);
    }
  }


  const activePlanTier = (entitlement?.plan_tier || "none").toLowerCase();
  const statusBadge = formatStatusBadge(
    entitlement?.subscription_status || "inactive"
  );
  const periodEndLabel = entitlement?.current_period_end
    ? new Date(entitlement.current_period_end).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "—";

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Organization Billing &amp; Quotas
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-950">
            Subscription &amp; Plan Management
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Monitor live plan tier, subscription status, and quota consumption,
            or launch Stripe Checkout / Billing Portal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setStatusMessage(null);
              void loadEntitlement(normalizedOrgId);
            }}
            disabled={loadingEntitlement || loadingTier !== null || portalLoading}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loadingEntitlement ? "Refreshing..." : "Refresh Usage"}
          </button>

          <button
            type="button"
            onClick={handleOpenPortal}
            disabled={portalLoading || loadingTier !== null}
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {portalLoading ? "Opening Portal..." : "Manage in Stripe Portal"}
          </button>
        </div>
      </div>

      {/* Checkout Return Banner */}
      {checkoutStatus === "success" && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          Checkout completed. Your subscription entitlement syncs automatically via
          Stripe webhooks.
        </div>
      )}
      {checkoutStatus === "canceled" && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700"
        >
          Checkout was canceled. No changes were made to your current plan.
        </div>
      )}

      {/* 402 / 403 Entitlement Gate Banner */}
      {gateError && (
        <div className="mt-6">
          <EntitlementGateBanner
            gateState={gateError}
            onDismiss={() => setGateError(null)}
          />
        </div>
      )}

      {/* General / Validation / Portal Error Notice */}
      {statusMessage && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
        >
          {statusMessage}
        </div>
      )}

      {/* Organization Context Bar */}
      <section
        aria-label="Organization billing context"
        className="mt-6 grid gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2"
      >
        <div>
          <label
            htmlFor="billing-org-id"
            className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Organization ID (`X-Org-Id`)
          </label>
          <input
            id="billing-org-id"
            type="text"
            value={orgId}
            onChange={(e) => setOrgId(e.target.value)}
            placeholder="org_123"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="billing-customer-email"
            className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
          >
            Customer Email (Optional for New Customers)
          </label>
          <input
            id="billing-customer-email"
            type="email"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            placeholder="ops@company.com"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </section>

      {/* Active Entitlement & Quota Overview */}
      <section
        aria-label="Current subscription and quotas"
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-slate-900">
              Subscription Status:
            </span>
            <span className="inline-flex items-center rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-indigo-700 ring-1 ring-inset ring-indigo-700/10">
              {activePlanTier} tier
            </span>
            <span
              className={`inline-flex items-center rounded-md border px-2.5 py-1 font-mono text-xs font-semibold ${statusBadge.classes}`}
            >
              {statusBadge.label}
            </span>
          </div>

          <div className="text-xs text-slate-500">
            {entitlement?.current_period_end ? (
              <span>
                Period ends: <strong className="text-slate-700">{periodEndLabel}</strong>
              </span>
            ) : (
              <span>Billing Cycle: {entitlement?.period_key || "—"}</span>
            )}
          </div>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <QuotaProgressBar
            label="Monitored Jurisdictions"
            quota={entitlement?.monitored_jurisdictions}
            loading={loadingEntitlement}
          />
          <QuotaProgressBar
            label="Monthly Rule Checks"
            quota={entitlement?.monthly_rule_checks}
            loading={loadingEntitlement}
          />
        </div>
      </section>


      {/* Plan Tier Cards */}
      <section
        aria-label="Subscription plans"
        className="mt-8 grid gap-6 md:grid-cols-3"
      >
        {PLAN_OPTIONS.map((plan) => {
          const isCurrent = currentTier === plan.tier;
          const isSubmitting = loadingTier === plan.tier;

          return (
            <div
              key={plan.tier}
              className={`flex flex-col justify-between rounded-2xl border p-6 shadow-sm transition ${
                plan.recommended
                  ? "border-indigo-300 bg-white ring-1 ring-indigo-200"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-slate-950">
                    {plan.name}
                  </h2>
                  {plan.recommended && (
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      Popular
                    </span>
                  )}
                </div>

                <p className="mt-2 text-2xl font-extrabold text-slate-950">
                  {plan.priceLabel}
                </p>
                <p className="mt-2 text-sm text-slate-600">
                  {plan.description}
                </p>

                <ul className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-sm text-slate-700">
                  {plan.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 font-bold text-emerald-600"
                      >
                        ✓
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleStartCheckout(plan.tier)}
                disabled={loadingTier !== null || portalLoading}
                className={`mt-6 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  plan.recommended
                    ? "bg-indigo-600 text-white hover:bg-indigo-700"
                    : "bg-slate-900 text-white hover:bg-slate-800"
                }`}
              >
                {isSubmitting
                  ? "Redirecting to Checkout..."
                  : isCurrent
                    ? `Select ${plan.name} Again`
                    : `Upgrade to ${plan.name}`}
              </button>
            </div>
          );
        })}
      </section>
    </main>
  );
}

export default function BillingSettingsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl px-4 py-10 text-sm text-slate-500">
          Loading billing settings...
        </main>
      }
    >
      <BillingSettingsContent />
    </Suspense>
  );
}

