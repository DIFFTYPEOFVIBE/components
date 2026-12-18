"use client";

import React, { useMemo, useState } from "react";
import { EntitlementGateBanner } from "./EntitlementGateBanner";
import {
  parseEntitlementGateResponse,
  type EntitlementGateErrorState,
} from "@/lib/entitlementGate";

export interface NexusThresholdCalculatorProps {
  stateName: string;
  stateCode: string;
  stateSlug: string;
  ruleSlug: string;
  defaultRevenueThreshold?: number;
  defaultTransactionThreshold?: number | null;
  leadCaptureEndpoint?: string;
  orgId?: string;
}

type NexusStatus = "triggered" | "approaching" | "below";

export default function NexusThresholdCalculator({
  stateName,
  stateCode,
  stateSlug,
  ruleSlug,
  defaultRevenueThreshold = 100000,
  defaultTransactionThreshold = 200,
  leadCaptureEndpoint = "/api/v1/compliance/leads",
  orgId,
}: NexusThresholdCalculatorProps) {
  const [annualSales, setAnnualSales] = useState<string>("85000");
  const [annualTransactions, setAnnualTransactions] = useState<string>("140");
  const [hasPhysicalPresence, setHasPhysicalPresence] = useState<boolean>(false);

  const [email, setEmail] = useState<string>("");
  const [companyName, setCompanyName] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [gateError, setGateError] = useState<EntitlementGateErrorState | null>(null);
  const [monitorLoading, setMonitorLoading] = useState(false);
  const [monitorSuccess, setMonitorSuccess] = useState<string | null>(null);

  async function handleAddMonitor() {
    if (!orgId) return;
    setGateError(null);
    setMonitorSuccess(null);
    setMonitorLoading(true);
    try {
      const res = await fetch("/api/v1/compliance/monitors", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Org-Id": orgId,
        },
        body: JSON.stringify({
          jurisdiction_slug: stateSlug,
          state_code: stateCode,
        }),
      });

      const parsed = await parseEntitlementGateResponse(res);
      if (parsed) {
        setGateError(parsed);
        return;
      }

      if (res.ok) {
        const data = await res.json();
        setMonitorSuccess(
          `Actively monitoring ${stateName} compliance (${data.monitored_used}/${data.monitored_limit} monitors used).`
        );
      }
    } catch (err) {
      console.error("Failed to add monitor", err);
    } finally {
      setMonitorLoading(false);
    }
  }

  const evaluation = useMemo(() => {
    const salesNum = Math.max(0, Number(annualSales) || 0);
    const txNum = Math.max(0, Math.floor(Number(annualTransactions) || 0));

    const revenueTriggered =
      defaultRevenueThreshold > 0 && salesNum >= defaultRevenueThreshold;
    const txTriggered =
      typeof defaultTransactionThreshold === "number" &&
      defaultTransactionThreshold > 0 &&
      txNum >= defaultTransactionThreshold;

    const salesRatio =
      defaultRevenueThreshold > 0 ? salesNum / defaultRevenueThreshold : 0;
    const txRatio =
      typeof defaultTransactionThreshold === "number" &&
      defaultTransactionThreshold > 0
        ? txNum / defaultTransactionThreshold
        : 0;

    const maxRatio = Math.max(salesRatio, txRatio);

    let status: NexusStatus = "below";
    if (hasPhysicalPresence || revenueTriggered || txTriggered) {
      status = "triggered";
    } else if (maxRatio >= 0.75) {
      status = "approaching";
    }

    const triggers: string[] = [];
    if (hasPhysicalPresence) {
      triggers.push("Physical presence / inventory / remote employees in-state");
    }
    if (revenueTriggered) {
      triggers.push(
        `Sales ($${salesNum.toLocaleString()}) >= statutory $${defaultRevenueThreshold.toLocaleString()} threshold`
      );
    }
    if (txTriggered && defaultTransactionThreshold) {
      triggers.push(
        `Transactions (${txNum.toLocaleString()}) >= ${defaultTransactionThreshold.toLocaleString()} order threshold`
      );
    }

    return {
      salesNum,
      txNum,
      status,
      triggers,
      pctOfRevenue: Math.min(999, Math.round(salesRatio * 100)),
      pctOfTx:
        typeof defaultTransactionThreshold === "number" &&
        defaultTransactionThreshold > 0
          ? Math.min(999, Math.round(txRatio * 100))
          : null,
    };
  }, [
    annualSales,
    annualTransactions,
    hasPhysicalPresence,
    defaultRevenueThreshold,
    defaultTransactionThreshold,
  ]);

  async function handleLeadSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setErrorMsg("Please enter a valid work or business email address.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(leadCaptureEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          company_name: companyName.trim() || null,
          state_slug: stateSlug,
          state_code: stateCode,
          rule_slug: ruleSlug,
          annual_sales: evaluation.salesNum,
          annual_transactions: evaluation.txNum,
          has_physical_presence: hasPhysicalPresence,
          nexus_status: evaluation.status,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(
          typeof data?.detail === "string"
            ? data.detail
            : "Could not save your compliance summary. Please try again."
        );
      }

      setSubmitted(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to submit assessment."
      );
    } finally {
      setSubmitting(false);
    }
  }

  const badgeStyles =
    evaluation.status === "triggered"
      ? "bg-rose-50 text-rose-800 ring-rose-200"
      : evaluation.status === "approaching"
        ? "bg-amber-50 text-amber-800 ring-amber-200"
        : "bg-emerald-50 text-emerald-800 ring-emerald-200";

  const cardBorder =
    evaluation.status === "triggered"
      ? "border-rose-300 bg-rose-50/40"
      : evaluation.status === "approaching"
        ? "border-amber-300 bg-amber-50/40"
        : "border-emerald-300 bg-emerald-50/40";


  return (
    <section
      aria-label={`${stateName} Economic Nexus Calculator`}
      className="my-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-950 sm:text-2xl">
            {stateName} Economic Nexus Calculator
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Estimate compliance exposure based on annualized {stateName} sales, order volume, and physical nexus.
          </p>
        </div>
        <span className={`rounded-full px-3.5 py-1 text-xs font-semibold ring-1 ${badgeStyles}`}>
          STATUS: {evaluation.status.toUpperCase()}
        </span>
      </div>

      {/* Interactive Input Form */}
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {/* Sales Input */}
        <div>
          <label
            htmlFor={`sales-${stateSlug}`}
            className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
          >
            Annualized {stateCode} Gross Sales ($ USD)
          </label>
          <div className="relative mt-2">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              $
            </span>
            <input
              id={`sales-${stateSlug}`}
              type="number"
              min={0}
              step={1000}
              value={annualSales}
              onChange={(e) => setAnnualSales(e.target.value)}
              className="w-full rounded-lg border border-slate-300 py-2.5 pl-8 pr-3 text-sm text-slate-900 shadow-sm focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
            <span>Statutory Threshold: ${defaultRevenueThreshold.toLocaleString()}</span>
            <span className="font-medium text-slate-700">{evaluation.pctOfRevenue}%</span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full transition-all duration-300 ${
                evaluation.pctOfRevenue >= 100
                  ? "bg-rose-500"
                  : evaluation.pctOfRevenue >= 75
                    ? "bg-amber-500"
                    : "bg-emerald-500"
              }`}
              style={{ width: `${Math.min(100, evaluation.pctOfRevenue)}%` }}
            />
          </div>
        </div>

        {/* Transactions Input */}
        <div>
          <label
            htmlFor={`tx-${stateSlug}`}
            className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
          >
            Annualized {stateCode} Transactions (Orders)
          </label>
          <input
            id={`tx-${stateSlug}`}
            type="number"
            min={0}
            step={10}
            value={annualTransactions}
            onChange={(e) => setAnnualTransactions(e.target.value)}
            disabled={defaultTransactionThreshold === null}
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600 disabled:bg-slate-50 disabled:text-slate-400"
          />
          {defaultTransactionThreshold ? (
            <>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                <span>Statutory Threshold: {defaultTransactionThreshold.toLocaleString()} orders</span>
                <span className="font-medium text-slate-700">{evaluation.pctOfTx}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full transition-all duration-300 ${
                    (evaluation.pctOfTx || 0) >= 100
                      ? "bg-rose-500"
                      : (evaluation.pctOfTx || 0) >= 75
                        ? "bg-amber-500"
                        : "bg-emerald-500"
                  }`}
                  style={{ width: `${Math.min(100, evaluation.pctOfTx || 0)}%` }}
                />
              </div>
            </>
          ) : (
            <p className="mt-2 text-xs text-slate-500 italic">
              {stateName} has repealed or does not enforce a transaction-count threshold.
            </p>
          )}
        </div>
      </div>


      {/* Physical Presence Checkbox */}
      <div className="mt-4 flex items-center gap-2.5">
        <input
          id={`presence-${stateSlug}`}
          type="checkbox"
          checked={hasPhysicalPresence}
          onChange={(e) => setHasPhysicalPresence(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
        />
        <label htmlFor={`presence-${stateSlug}`} className="text-xs text-slate-700">
          Our business has remote employees, warehouse inventory, 3PL stock, or offices located in {stateName}.
        </label>
      </div>

      {/* Evaluation Results Banner */}
      <div className={`mt-6 rounded-xl border p-5 ${cardBorder}`}>
        <h3 className="text-base font-bold text-slate-900">
          {evaluation.status === "triggered"
            ? `⚠️ Sales Tax Nexus Likely Triggered in ${stateName}`
            : evaluation.status === "approaching"
              ? `⚡ Approaching Nexus Threshold in ${stateName}`
              : `✅ Below Registration Threshold in ${stateName}`}
        </h3>
        <p className="mt-1 text-sm text-slate-700">
          {evaluation.status === "triggered"
            ? `Based on your inputs, your business is legally obligated to register with the ${stateName} Department of Revenue and begin remitting sales tax.`
            : evaluation.status === "approaching"
              ? `You are within 25% of crossing the statutory threshold in ${stateName}. We recommend setting up proactive deadline tracking.`
              : `You are currently under the statutory threshold in ${stateName}. You are not required to register unless physical presence is established.`}
        </p>

        {evaluation.triggers.length > 0 && (
          <ul className="mt-3 list-disc space-y-1 pl-5 text-xs font-medium text-slate-800">
            {evaluation.triggers.map((trigger, idx) => (
              <li key={idx}>{trigger}</li>
            ))}
          </ul>
        )}

        {orgId && (
          <div className="mt-4 flex items-center justify-between border-t border-slate-200/60 pt-3">
            <span className="text-xs text-slate-600">
              Add {stateName} to your continuous automated threshold monitors.
            </span>
            <button
              type="button"
              disabled={monitorLoading}
              onClick={handleAddMonitor}
              className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow transition hover:bg-slate-800 disabled:opacity-50"
            >
              {monitorLoading ? "Adding..." : `Monitor ${stateCode} Compliance`}
            </button>
          </div>
        )}
      </div>

      {gateError && (
        <div className="mt-4">
          <EntitlementGateBanner
            gateState={gateError}
            onDismiss={() => setGateError(null)}
          />
        </div>
      )}

      {monitorSuccess && (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-800">
          <span>✅ {monitorSuccess}</span>
          <button
            type="button"
            onClick={() => setMonitorSuccess(null)}
            className="ml-2 font-bold text-emerald-700 hover:text-emerald-950"
          >
            &times;
          </button>
        </div>
      )}

      {/* Lead Capture Form: Converts visitors into monitor subscribers */}
      <div className="mt-8 border-t border-slate-100 pt-6">
        {submitted ? (
          <div className="rounded-xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
            <h4 className="text-sm font-bold text-emerald-900">
              Assessment Report Generated!
            </h4>
            <p className="mt-1 text-xs text-emerald-700">
              We have dispatched your {stateName} nexus evaluation and statutory filing calendar to <strong>{email}</strong>.
            </p>
          </div>
        ) : (
          <form onSubmit={handleLeadSubmit} className="space-y-4">
            <div>
              <h4 className="text-sm font-bold text-slate-950">
                Email this {stateName} nexus assessment report & filing checklist
              </h4>
              <p className="mt-0.5 text-xs text-slate-600">
                Receive statutory citations, exemption certificate templates, and automated change alerts for {stateName}.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="email"
                required
                placeholder="work@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none"
              />
              <input
                type="text"
                placeholder="Company Name (optional)"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            {errorMsg && (
              <p className="text-xs font-medium text-rose-600">{errorMsg}</p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white shadow transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 disabled:bg-slate-400"
            >
              {submitting ? "Generating Assessment..." : `Send ${stateName} Compliance Checklist`}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

