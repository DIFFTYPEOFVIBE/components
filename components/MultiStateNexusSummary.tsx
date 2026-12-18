"use client";

import Link from "next/link";
import React, { useMemo, useState } from "react";
import { ExportButton } from "./ExportButton";
import { EntitlementGateBanner } from "./EntitlementGateBanner";
import {
  parseEntitlementGateResponse,
  type EntitlementGateErrorState,
} from "@/lib/entitlementGate";

export interface JurisdictionNexusConfig {
  slug: string;
  code: string;
  name: string;
  revenueThreshold: number | null; // null if no general sales tax
  transactionThreshold: number | null; // null if revenue-only or no sales tax
  ruleMode: "or" | "and" | "revenue_only" | "no_sales_tax";
  ruleSlug?: string;
}

export interface MultiStateNexusSummaryProps {
  jurisdictions?: JurisdictionNexusConfig[];
  initialSelectedSlugs?: string[];
  defaultTotalSales?: number;
  defaultTotalTransactions?: number;
  orgId?: string;
}

const DEFAULT_JURISDICTIONS: JurisdictionNexusConfig[] = [
  {
    slug: "indiana",
    code: "IN",
    name: "Indiana",
    revenueThreshold: 100000,
    transactionThreshold: null,
    ruleMode: "revenue_only",
    ruleSlug: "sales-tax-nexus-threshold",
  },
  {
    slug: "texas",
    code: "TX",
    name: "Texas",
    revenueThreshold: 500000,
    transactionThreshold: null,
    ruleMode: "revenue_only",
    ruleSlug: "sales-tax-nexus-threshold",
  },
  {
    slug: "california",
    code: "CA",
    name: "California",
    revenueThreshold: 500000,
    transactionThreshold: null,
    ruleMode: "revenue_only",
    ruleSlug: "sales-tax-nexus-threshold",
  },
  {
    slug: "new-york",
    code: "NY",
    name: "New York",
    revenueThreshold: 500000,
    transactionThreshold: 100,
    ruleMode: "and",
    ruleSlug: "sales-tax-nexus-threshold",
  },
  {
    slug: "illinois",
    code: "IL",
    name: "Illinois",
    revenueThreshold: 100000,
    transactionThreshold: null,
    ruleMode: "revenue_only",
    ruleSlug: "sales-tax-nexus-threshold",
  },
  {
    slug: "georgia",
    code: "GA",
    name: "Georgia",
    revenueThreshold: 100000,
    transactionThreshold: 200,
    ruleMode: "or",
    ruleSlug: "sales-tax-nexus-threshold",
  },
  {
    slug: "florida",
    code: "FL",
    name: "Florida",
    revenueThreshold: 100000,
    transactionThreshold: null,
    ruleMode: "revenue_only",
    ruleSlug: "sales-tax-nexus-threshold",
  },
  {
    slug: "delaware",
    code: "DE",
    name: "Delaware",
    revenueThreshold: null,
    transactionThreshold: null,
    ruleMode: "no_sales_tax",
    ruleSlug: "sales-tax-nexus-threshold",
  },
];

type StateExposureStatus = "triggered" | "approaching" | "below" | "exempt";

export default function MultiStateNexusSummary({
  jurisdictions = DEFAULT_JURISDICTIONS,
  initialSelectedSlugs = ["indiana", "texas", "california", "new-york"],
  defaultTotalSales = 320000,
  defaultTotalTransactions = 600,
  orgId,
}: MultiStateNexusSummaryProps) {
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(
    initialSelectedSlugs.filter((s) =>
      jurisdictions.some((j) => j.slug === s)
    )
  );
  const [totalSalesInput, setTotalSalesInput] = useState<string>(
    String(defaultTotalSales)
  );
  const [totalTxInput, setTotalTxInput] = useState<string>(
    String(defaultTotalTransactions)
  );
  const [allocationMode, setAllocationMode] = useState<"even" | "same_per_state">(
    "even"
  );
  const [gateError, setGateError] = useState<EntitlementGateErrorState | null>(null);
  const [monitorLoading, setMonitorLoading] = useState(false);
  const [monitorSuccess, setMonitorSuccess] = useState<string | null>(null);

  async function handleMonitorSelected() {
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
          jurisdiction_slugs: selectedSlugs,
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
          `Successfully added ${selectedSlugs.length} jurisdiction(s) to active monitoring (${data.monitored_used}/${data.monitored_limit} quota used).`
        );
      }
    } catch (err) {
      console.error("Failed to add monitors", err);
    } finally {
      setMonitorLoading(false);
    }
  }

  function toggleState(slug: string) {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  }

  function selectAll() {
    setSelectedSlugs(jurisdictions.map((j) => j.slug));
  }

  function clearAll() {
    setSelectedSlugs([]);
  }

  const summary = useMemo(() => {
    const totalSales = Math.max(0, Number(totalSalesInput) || 0);
    const totalTx = Math.max(0, Math.floor(Number(totalTxInput) || 0));

    const selectedItems = jurisdictions.filter((j) =>
      selectedSlugs.includes(j.slug)
    );
    const count = selectedItems.length;

    const perStateSales =
      count === 0
        ? 0
        : allocationMode === "even"
          ? totalSales / count
          : totalSales;

    const perStateTx =
      count === 0
        ? 0
        : allocationMode === "even"
          ? Math.floor(totalTx / count)
          : totalTx;

    let combinedRevenueThreshold = 0;
    let combinedTxThreshold = 0;
    let triggeredCount = 0;
    let approachingCount = 0;
    let belowCount = 0;

    const rows = selectedItems.map((j) => {
      if (typeof j.revenueThreshold === "number") {
        combinedRevenueThreshold += j.revenueThreshold;
      }
      if (typeof j.transactionThreshold === "number") {
        combinedTxThreshold += j.transactionThreshold;
      }

      if (j.ruleMode === "no_sales_tax" || j.revenueThreshold === null) {
        return {
          jurisdiction: j,
          allocatedSales: perStateSales,
          allocatedTx: perStateTx,
          revPct: null as number | null,
          txPct: null as number | null,
          status: "exempt" as StateExposureStatus,
          reason: "No general state sales tax",
        };
      }

      const revPct = Math.round((perStateSales / j.revenueThreshold) * 100);
      const hasTxCap =
        typeof j.transactionThreshold === "number" && j.transactionThreshold > 0;
      const txPct = hasTxCap
        ? Math.round((perStateTx / (j.transactionThreshold as number)) * 100)
        : null;

      const revMet = perStateSales >= j.revenueThreshold;
      const txMet =
        hasTxCap && perStateTx >= (j.transactionThreshold as number);

      let isTriggered = false;
      let reason = "";

      if (j.ruleMode === "and") {
        isTriggered = Boolean(revMet && txMet);
        reason = isTriggered
          ? "Met both sales and transaction thresholds"
          : `Requires both $${j.revenueThreshold.toLocaleString()} and ${j.transactionThreshold?.toLocaleString()} tx`;
      } else if (j.ruleMode === "or") {
        isTriggered = Boolean(revMet || txMet);
        reason = revMet
          ? `Sales >= $${j.revenueThreshold.toLocaleString()}`
          : txMet
            ? `Transactions >= ${j.transactionThreshold?.toLocaleString()}`
            : `Below $${j.revenueThreshold.toLocaleString()} / ${j.transactionThreshold?.toLocaleString()} tx`;
      } else {
        isTriggered = revMet;
        reason = isTriggered
          ? `Sales >= $${j.revenueThreshold.toLocaleString()}`
          : `Below $${j.revenueThreshold.toLocaleString()} sales threshold`;
      }

      const maxPct = txPct !== null ? Math.max(revPct, txPct) : revPct;
      let status: StateExposureStatus = "below";
      if (isTriggered) {
        status = "triggered";
        triggeredCount += 1;
      } else if (maxPct >= 75) {
        status = "approaching";
        approachingCount += 1;
      } else {
        belowCount += 1;
      }

      return {
        jurisdiction: j,
        allocatedSales: perStateSales,
        allocatedTx: perStateTx,
        revPct,
        txPct,
        status,
        reason,
      };
    });

    const overallRevenueUtilization =
      combinedRevenueThreshold > 0
        ? Math.round((totalSales / combinedRevenueThreshold) * 100)
        : 0;

    return {
      totalSales,
      totalTx,
      selectedCount: count,
      combinedRevenueThreshold,
      combinedTxThreshold,
      overallRevenueUtilization,
      triggeredCount,
      approachingCount,
      belowCount,
      rows,
    };
  }, [jurisdictions, selectedSlugs, totalSalesInput, totalTxInput, allocationMode]);


  return (
    <section
      aria-label="Multi-State Nexus Exposure Summary"
      className="my-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-950 sm:text-2xl">
            Multi-State Nexus Exposure Summary
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Select jurisdictions to compare combined statutory thresholds and identify multi-state exposure.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {orgId && <ExportButton orgId={orgId} />}
          <button
            type="button"
            onClick={selectAll}
            className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Select All
          </button>
          <button
            type="button"
            onClick={clearAll}
            className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Clear
          </button>
        </div>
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

      {/* State Multi-Select Pills */}
      <div className="mt-5">
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Target Jurisdictions ({summary.selectedCount} selected)
        </p>
        <div className="flex flex-wrap gap-2">
          {jurisdictions.map((j) => {
            const active = selectedSlugs.includes(j.slug);
            return (
              <button
                key={j.slug}
                type="button"
                onClick={() => toggleState(j.slug)}
                aria-pressed={active}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {j.code} · {j.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Volume & Allocation Controls */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="multi-state-sales"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
          >
            Annualized Gross Sales ($ USD)
          </label>
          <div className="relative mt-1.5">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              $
            </span>
            <input
              id="multi-state-sales"
              type="number"
              min={0}
              step={5000}
              value={totalSalesInput}
              onChange={(e) => setTotalSalesInput(e.target.value)}
              className="w-full rounded-lg border border-slate-300 py-2.5 pl-8 pr-3 text-sm text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="multi-state-tx"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
          >
            Annualized Transactions (Orders)
          </label>
          <input
            id="multi-state-tx"
            type="number"
            min={0}
            step={25}
            value={totalTxInput}
            onChange={(e) => setTotalTxInput(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="multi-state-mode"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
          >
            Modeling Distribution
          </label>
          <select
            id="multi-state-mode"
            value={allocationMode}
            onChange={(e) =>
              setAllocationMode(e.target.value as "even" | "same_per_state")
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:border-slate-900 focus:outline-none"
          >
            <option value="even">Split evenly across selected states</option>
            <option value="same_per_state">Test full volume in each state</option>
          </select>
        </div>
      </div>

      {/* Combined KPI Strip */}
      <div className="mt-6 grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
          <div className="text-xs font-medium uppercase text-rose-700">Triggered States</div>
          <div className="mt-1 text-2xl font-bold text-rose-700">{summary.triggeredCount}</div>
          <div className="text-xs text-rose-600">Requires tax registration</div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
          <div className="text-xs font-medium uppercase text-amber-700">Approaching (&gt;75%)</div>
          <div className="mt-1 text-2xl font-bold text-amber-700">{summary.approachingCount}</div>
          <div className="text-xs text-amber-600">Proactive tracking advised</div>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
          <div className="text-xs font-medium uppercase text-emerald-700">Below Threshold</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">{summary.belowCount}</div>
          <div className="text-xs text-emerald-600">Safe / non-nexus</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs font-medium uppercase text-slate-500">Combined Threshold</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            ${(summary.combinedRevenueThreshold / 1000).toFixed(0)}k
          </div>
          <div className="text-xs text-slate-500">{summary.overallRevenueUtilization}% threshold utilized</div>
        </div>
      </div>


      {/* Detailed Jurisdiction Breakdown Table */}
      <div className="mt-8 overflow-hidden rounded-xl border border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Jurisdiction</th>
                <th className="px-4 py-3">Statutory Rule</th>
                <th className="px-4 py-3">Allocated Sales</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {summary.rows.map((row) => {
                const j = row.jurisdiction;
                const badgeStyle =
                  row.status === "triggered"
                    ? "bg-rose-50 text-rose-700 ring-rose-200"
                    : row.status === "approaching"
                      ? "bg-amber-50 text-amber-700 ring-amber-200"
                      : row.status === "exempt"
                        ? "bg-slate-50 text-slate-600 ring-slate-200"
                        : "bg-emerald-50 text-emerald-700 ring-emerald-200";

                return (
                  <tr key={j.slug} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{j.name}</div>
                      <div className="text-xs text-slate-500">{j.code}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-xs font-medium text-slate-800">
                        {j.revenueThreshold ? `$${j.revenueThreshold.toLocaleString()}` : "No Sales Tax"}
                        {j.transactionThreshold && ` or ${j.transactionThreshold} tx`}
                      </div>
                      <div className="text-[11px] text-slate-500">{row.reason}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-900">
                        ${Math.round(row.allocatedSales).toLocaleString()}
                      </div>
                      {row.revPct !== null && (
                        <div className="text-xs text-slate-500">{row.revPct}% of limit</div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-900">
                        {row.allocatedTx.toLocaleString()}
                      </div>
                      {row.txPct !== null && (
                        <div className="text-xs text-slate-500">{row.txPct}% of limit</div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${badgeStyle}`}>
                        {row.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/compliance/${j.slug}/${j.ruleSlug || "sales-tax-nexus-threshold"}`}
                        className="text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
                      >
                        Guide &rarr;
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Multi-State Vault CTA Card */}
      <div className="mt-8 rounded-xl bg-slate-900 p-6 text-white sm:flex sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold sm:text-lg">
            Track all {summary.selectedCount} jurisdictions automatically
          </h3>
          <p className="mt-1 text-xs text-slate-300">
            Add your company to the Multi-State Compliance Vault. We track statutory threshold shifts, filing calendars, and deliver 60/30/7-day deadline reminders.
          </p>
        </div>
        <div className="mt-4 flex items-center gap-2 sm:ml-4 sm:mt-0 sm:flex-shrink-0">
          {orgId ? (
            <button
              type="button"
              disabled={monitorLoading || summary.selectedCount === 0}
              onClick={handleMonitorSelected}
              className="inline-flex items-center justify-center rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white shadow transition-colors hover:bg-emerald-400 disabled:opacity-50"
            >
              {monitorLoading ? "Adding Monitors..." : `Monitor ${summary.selectedCount} in Vault`}
            </button>
          ) : (
            <Link
              href="/vault/new"
              className="inline-flex items-center justify-center rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white shadow transition-colors hover:bg-emerald-400"
            >
              Monitor in Customer Vault
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}


