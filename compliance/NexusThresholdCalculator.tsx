"use client";

import React, { useMemo, useState } from "react";
import { StateRegistrationModal } from "./StateRegistrationModal";
import { US_JURISDICTIONS, Jurisdiction, REGULATORY_DISCLAIMER } from "@/lib/jurisdictions";
import { Scale, ShieldAlert, FileText, ChevronDown } from "lucide-react";

export interface NexusThresholdCalculatorProps {
  stateName?: string;
  stateCode?: string;
  stateSlug?: string;
  ruleSlug?: string;
  defaultRevenueThreshold?: number;
  defaultTransactionThreshold?: number | null;
  leadCaptureEndpoint?: string;
  orgId?: string;
}

type NexusStatus = "triggered" | "approaching" | "below";

export default function NexusThresholdCalculator({
  stateSlug: initialSlug = "california",
}: NexusThresholdCalculatorProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>(initialSlug);
  const [directSales, setDirectSales] = useState<string>("85000");
  const [marketplaceSales, setMarketplaceSales] = useState<string>("25000");
  const [annualTransactions, setAnnualTransactions] = useState<string>("140");
  const [hasPhysicalPresence, setHasPhysicalPresence] = useState<boolean>(false);
  const [isRegModalOpen, setIsRegModalOpen] = useState<boolean>(false);

  const currentJurisdiction = useMemo<Jurisdiction>(() => {
    return (
      US_JURISDICTIONS.find((j) => j.slug === selectedSlug) ||
      US_JURISDICTIONS[0]
    );
  }, [selectedSlug]);

  const evaluation = useMemo(() => {
    const directNum = Math.max(0, Number(directSales) || 0);
    const mktNum = Math.max(0, Number(marketplaceSales) || 0);
    const grossVolume = directNum + mktNum;
    const txNum = Math.max(0, Math.floor(Number(annualTransactions) || 0));

    const revThreshold = currentJurisdiction.revenueThreshold;
    const txThreshold = currentJurisdiction.transactionThreshold;

    let revenueTriggered = false;
    let txTriggered = false;

    if (revThreshold && revThreshold > 0) {
      revenueTriggered = grossVolume >= revThreshold;
    }
    if (txThreshold && txThreshold > 0) {
      txTriggered = txNum >= txThreshold;
    }

    const salesRatio = revThreshold ? grossVolume / revThreshold : 0;
    const txRatio = txThreshold ? txNum / txThreshold : 0;
    const maxRatio = Math.max(salesRatio, txRatio);

    let status: NexusStatus = "below";
    if (hasPhysicalPresence || revenueTriggered || txTriggered) {
      status = "triggered";
    } else if (maxRatio >= 0.75) {
      status = "approaching";
    }

    return {
      directNum,
      mktNum,
      grossVolume,
      txNum,
      status,
      pctOfRevenue: Math.min(999, Math.round(salesRatio * 100)),
      pctOfTx: txThreshold ? Math.min(999, Math.round(txRatio * 100)) : null,
    };
  }, [directSales, marketplaceSales, annualTransactions, hasPhysicalPresence, currentJurisdiction]);

  return (
    <div className="space-y-6">
      {/* State Selector Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900 border border-slate-800">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
            Select Jurisdiction for Statutory Audit
          </label>
          <div className="text-sm font-semibold text-white mt-0.5">
            {currentJurisdiction.name} ({currentJurisdiction.code}) &bull; {currentJurisdiction.agencyName}
          </div>
        </div>

        <div className="relative">
          <select
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            className="w-full sm:w-64 appearance-none rounded-xl bg-slate-950 border border-slate-700 py-2.5 pl-4 pr-10 text-xs font-semibold text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            {US_JURISDICTIONS.map((j) => (
              <option key={j.slug} value={j.slug}>
                {j.name} ({j.code}) — {j.revenueThreshold ? `$${(j.revenueThreshold / 1000).toFixed(0)}k` : "No Tax"}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
        </div>
      </div>

      {/* Input Grid */}
      <div className="grid gap-5 sm:grid-cols-3">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
            Direct / Webstore Sales ($ USD)
          </label>
          <div className="relative mt-2">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 text-xs">$</span>
            <input
              type="number"
              min={0}
              step={1000}
              value={directSales}
              onChange={(e) => setDirectSales(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pl-7 pr-3 text-xs text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-400">Direct sales subject to merchant collection liability.</p>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
            Marketplace Sales ($ USD)
          </label>
          <div className="relative mt-2">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 text-xs">$</span>
            <input
              type="number"
              min={0}
              step={1000}
              value={marketplaceSales}
              onChange={(e) => setMarketplaceSales(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pl-7 pr-3 text-xs text-white focus:border-cyan-500 focus:outline-none"
            />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-400">Amazon/Walmart/Etsy: remitted by facilitator.</p>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
            Order Count (Transactions)
          </label>
          <input
            type="number"
            min={0}
            step={10}
            value={annualTransactions}
            onChange={(e) => setAnnualTransactions(e.target.value)}
            disabled={!currentJurisdiction.transactionThreshold}
            className="mt-2 w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 px-3 text-xs text-white focus:border-cyan-500 focus:outline-none disabled:opacity-40"
          />
          <p className="mt-1.5 text-[11px] text-slate-400">
            {currentJurisdiction.transactionThreshold
              ? `Threshold: ${currentJurisdiction.transactionThreshold} orders.`
              : `${currentJurisdiction.name} repealed transaction thresholds.`}
          </p>
        </div>
      </div>

      {/* Physical Presence Toggle */}
      <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-300">
        <input
          id="presence-toggle"
          type="checkbox"
          checked={hasPhysicalPresence}
          onChange={(e) => setHasPhysicalPresence(e.target.checked)}
          className="h-4 w-4 rounded border-slate-700 text-cyan-500 focus:ring-cyan-500"
        />
        <label htmlFor="presence-toggle" className="cursor-pointer">
          Our business maintains physical presence (inventory, remote team, 3PL warehouse, or office) in {currentJurisdiction.name}.
        </label>
      </div>


      {/* Statutory Determination Card */}
      <div className={`p-6 rounded-2xl border transition-all ${
        evaluation.status === "triggered"
          ? "bg-rose-950/20 border-rose-500/40"
          : evaluation.status === "approaching"
          ? "bg-amber-950/20 border-amber-500/40"
          : "bg-emerald-950/20 border-emerald-500/40"
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                evaluation.status === "triggered"
                  ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                  : evaluation.status === "approaching"
                  ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                  : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
              }`}>
                STATUS: {evaluation.status.toUpperCase()}
              </span>
              <span className="text-xs text-slate-400">Statute: {currentJurisdiction.marketplaceLaw}</span>
            </div>

            <h3 className="text-lg font-bold text-white mt-1.5">
              {evaluation.status === "triggered"
                ? `Sales Tax Nexus Triggered in ${currentJurisdiction.name}`
                : evaluation.status === "approaching"
                ? `Approaching Statutory Nexus in ${currentJurisdiction.name} (${evaluation.pctOfRevenue}%)`
                : `Below Statutory Registration Threshold in ${currentJurisdiction.name}`}
            </h3>

            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Gross In-State Volume: <strong>${evaluation.grossVolume.toLocaleString()}</strong> of ${currentJurisdiction.revenueThreshold ? currentJurisdiction.revenueThreshold.toLocaleString() : "N/A"} threshold.
              {evaluation.mktNum > 0 && ` Direct collection liability applies only to direct sales ($${evaluation.directNum.toLocaleString()}).`}
            </p>
          </div>

          <button
            onClick={() => setIsRegModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors shrink-0 shadow-lg shadow-cyan-500/20"
          >
            <FileText className="w-3.5 h-3.5" />
            {evaluation.status === "triggered" ? "Generate State Filing Packet" : "View Agency Checklist"}
          </button>
        </div>
      </div>

      {/* Regulatory Legal Disclaimer */}
      <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2.5 leading-relaxed">
        <ShieldAlert className="w-4 h-4 shrink-0 text-cyan-400 mt-0.5" />
        <span>
          <strong className="text-slate-300">Legal Technology Notice: </strong>
          {REGULATORY_DISCLAIMER}
        </span>
      </div>

      {/* Modal */}
      <StateRegistrationModal
        isOpen={isRegModalOpen}
        onClose={() => setIsRegModalOpen(false)}
        jurisdiction={currentJurisdiction}
        companyName="Registered Entity"
        directSales={evaluation.directNum}
        marketplaceSales={evaluation.mktNum}
        annualTransactions={evaluation.txNum}
      />

    </div>
  );
}
