'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  UploadCloud,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle2,
  FileText,
  ShieldAlert,
  Scale,
  Sparkles,
} from 'lucide-react';
import { parseAndAuditCsv, AuditSummary, StateAuditResult, SAMPLE_CSV } from '@/lib/csvAudit';
import { StateRegistrationModal } from '@/components/compliance/StateRegistrationModal';
import { ExecutiveAuditMemoModal } from '@/components/compliance/ExecutiveAuditMemoModal';
import { Jurisdiction, REGULATORY_DISCLAIMER } from '@/lib/jurisdictions';
import GlobalFooter from '../components/GlobalFooter';

export default function AuditPage() {
  const [auditData, setAuditData] = useState<AuditSummary | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'triggered' | 'approaching' | 'safe'>('all');
  const [selectedJurisdiction, setSelectedJurisdiction] = useState<Jurisdiction | null>(null);
  const [selectedResult, setSelectedResult] = useState<StateAuditResult | null>(null);
  const [isMemoModalOpen, setIsMemoModalOpen] = useState(false);

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const result = parseAndAuditCsv(text);
        setAuditData(result);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to parse CSV file.');
      }
    };
    reader.readAsText(file);
  }

  function handleLoadDemo() {
    setErrorMsg(null);
    try {
      const result = parseAndAuditCsv(SAMPLE_CSV);
      setAuditData(result);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to parse demo CSV.');
    }
  }

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col justify-between selection:bg-cyan-500 selection:text-black">
      {/* Header Navigation */}
      <header className="border-b border-slate-800/80 px-6 lg:px-12 py-4 flex items-center justify-between max-w-7xl mx-auto w-full backdrop-blur-md sticky top-0 z-40 bg-[#070b14]/90">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 via-blue-600 to-indigo-600 flex items-center justify-center font-black text-white shadow-lg shadow-cyan-500/20">
            <Scale className="w-5 h-5 text-cyan-200" />
          </div>
          <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-cyan-300 bg-clip-text text-transparent">
            GlobalTaxNexus
          </span>
        </Link>

        <nav className="flex items-center gap-6 text-sm font-medium">
          <Link href="/#calculator" className="text-slate-300 hover:text-cyan-400">
            Calculator
          </Link>
          <Link href="/pricing" className="text-slate-300 hover:text-cyan-400">
            Pricing
          </Link>
          <Link
            href="/settings/billing?org_id=org_demo"
            className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs"
          >
            Billing Portal &rarr;
          </Link>
        </nav>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-12 flex-1 w-full space-y-10">
        <div className="max-w-3xl space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-xs font-semibold">
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Client-Side Secure In-Browser Processing
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            Self-Serve CSV Multi-State Nexus Audit
          </h1>
          <p className="text-slate-400 text-sm">
            Upload transaction records from Shopify, Stripe, Amazon, or QuickBooks. Evaluate economic nexus exposure across all 50 State DORs in milliseconds.
          </p>
        </div>

        {/* Upload Zone */}
        <div className="p-8 rounded-3xl bg-[#0c1222] border-2 border-dashed border-slate-700/80 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 mx-auto flex items-center justify-center">
            <UploadCloud className="w-6 h-6" />
          </div>
          <div>
            <label htmlFor="csv-input" className="cursor-pointer">
              <span className="text-sm font-bold text-cyan-400 hover:text-cyan-300 underline">
                Browse transactions CSV
              </span>
              <span className="text-xs text-slate-400 block mt-1">
                Required columns: <strong>state</strong>, <strong>amount</strong> (optional: <strong>channel</strong>)
              </span>
              <input id="csv-input" type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          <div className="pt-2 flex items-center justify-center gap-3">
            <span className="text-xs text-slate-500">&mdash; OR &mdash;</span>
            <button
              onClick={handleLoadDemo}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400 inline mr-1.5" />
              Load Sample Dataset (15 Orders across CA, TX, NY, FL, IL)
            </button>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Audit Results View */}
        {auditData && (
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* KPI Metrics Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Gross Volume</div>
                <div className="text-2xl font-black text-white mt-1">
                  ${auditData.totalGrossSales.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">{auditData.totalTransactions} orders parsed</div>
              </div>

              <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">Direct Store Exposure</div>
                <div className="text-2xl font-black text-white mt-1">
                  ${auditData.totalDirectSales.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">Merchant collection liability</div>
              </div>

              <div className="p-5 rounded-2xl bg-[#0c1222] border border-slate-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-blue-400">Marketplace Remitted</div>
                <div className="text-2xl font-black text-white mt-1">
                  ${auditData.totalMarketplaceSales.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">Facilitator shielded</div>
              </div>

              <div className="p-5 rounded-2xl bg-[#0c1222] border border-rose-500/30 bg-rose-950/10">
                <div className="text-[11px] font-bold uppercase tracking-wider text-rose-400">Nexus Triggered</div>
                <div className="text-2xl font-black text-rose-400 mt-1">
                  {auditData.triggeredCount} State(s)
                </div>
                <div className="text-[11px] text-rose-300 mt-0.5">Registration required</div>
              </div>

              <div className="p-5 rounded-2xl bg-[#0c1222] border border-amber-500/30 bg-amber-950/10 col-span-2 lg:col-span-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">Approaching (75%+)</div>
                <div className="text-2xl font-black text-amber-400 mt-1">
                  {auditData.approachingCount} State(s)
                </div>
                <div className="text-[11px] text-amber-300 mt-0.5">Watch-list</div>
              </div>
            </div>
            {/* High-Intent Conversion Banner */}
            {auditData.triggeredCount > 0 && (
              <div className="p-6 rounded-2xl bg-gradient-to-r from-rose-950/40 via-[#0c1222] to-amber-950/40 border border-rose-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
                    <AlertTriangle className="w-4 h-4" />
                    <h4>Action Required: Economic Nexus Established in {auditData.triggeredCount} State(s)</h4>
                  </div>
                  <p className="text-xs text-slate-300">
                    You are legally obligated to register for sales tax permits before your next customer checkout. Connect Stripe or Shopify for continuous webhook monitoring to prevent failure-to-file penalties.
                  </p>
                </div>
                <Link
                  href="/pricing"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-slate-950 font-bold text-xs shrink-0 shadow-lg shadow-rose-500/20"
                >
                  Activate Continuous Monitoring &rarr;
                </Link>
              </div>
            )}


            {/* Filter & Export Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                {(['all', 'triggered', 'approaching', 'safe'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors ${
                      activeFilter === filter
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {filter} {filter === 'triggered' && `(${auditData.triggeredCount})`}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setIsMemoModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors shadow-md shadow-cyan-500/20"
              >
                <FileText className="w-3.5 h-3.5" />
                Export Executive Memo (PDF / Print)
              </button>
            </div>

            {/* State Table */}
            <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-[#0c1222]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-900/60">
                    <th className="p-4">Jurisdiction</th>
                    <th className="p-4">Gross In-State</th>
                    <th className="p-4">Direct / Mkt Split</th>
                    <th className="p-4">Statutory Threshold</th>
                    <th className="p-4">Exposure Status</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {auditData.results
                    .filter((r) => activeFilter === 'all' || r.status === activeFilter)
                    .map((r) => (
                      <tr key={r.jurisdiction.slug} className="hover:bg-slate-900/40 transition-colors">
                        <td className="p-4">
                          <div className="font-bold text-white text-sm">
                            {r.jurisdiction.name} ({r.jurisdiction.code})
                          </div>
                          <div className="text-[10px] text-slate-500">{r.jurisdiction.agencyName}</div>
                        </td>
                        <td className="p-4">
                          <div className="font-semibold text-slate-100">${r.grossSales.toLocaleString()}</div>
                          <div className="text-[10px] text-slate-400">{r.transactionCount} order(s)</div>
                        </td>
                        <td className="p-4">
                          <div className="text-[11px] text-cyan-300 font-medium">Direct: ${r.directSales.toLocaleString()}</div>
                          <div className="text-[10px] text-slate-400">Mkt: ${r.marketplaceSales.toLocaleString()}</div>
                        </td>
                        <td className="p-4">
                          {r.jurisdiction.revenueThreshold ? (
                            <div>
                              <div className="font-medium text-slate-200">${r.jurisdiction.revenueThreshold.toLocaleString()}</div>
                              <div className="text-[10px] text-slate-500">{r.pctOfRevenue}% of threshold</div>
                            </div>
                          ) : (
                            <span className="text-slate-500 italic">No Sales Tax</span>
                          )}
                        </td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                            r.status === 'triggered'
                              ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                              : r.status === 'approaching'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                              : r.status === 'exempt'
                              ? 'bg-slate-800 text-slate-400 border-slate-700'
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          }`}>
                            {r.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          {r.status === 'triggered' || r.status === 'approaching' ? (
                            <button
                              onClick={() => {
                                setSelectedJurisdiction(r.jurisdiction);
                                setSelectedResult(r);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-sm"
                            >
                              Filing Package &rarr;
                            </button>
                          ) : (
                            <span className="text-slate-500 text-[11px]">No Filing Required</span>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {/* Legal Notice */}
            <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 text-cyan-400 mt-0.5" />
              <span>
                <strong className="text-slate-300">Regulatory Technology Notice: </strong>
                {REGULATORY_DISCLAIMER}
              </span>
            </div>

          </div>
        )}


        {/* State Registration Assistant Modal */}
        {selectedJurisdiction && selectedResult && (
          <StateRegistrationModal
            isOpen={true}
            onClose={() => {
              setSelectedJurisdiction(null);
              setSelectedResult(null);
            }}
            jurisdiction={selectedJurisdiction}
            companyName="Audited Merchant"
            directSales={selectedResult.directSales}
            marketplaceSales={selectedResult.marketplaceSales}
            annualTransactions={selectedResult.transactionCount}
          />
        )}

        {/* Executive Audit Memo Modal */}
        {auditData && (
          <ExecutiveAuditMemoModal
            isOpen={isMemoModalOpen}
            onClose={() => setIsMemoModalOpen(false)}
            auditData={auditData}
          />
        )}


      </main>

      <GlobalFooter />
    </div>
  );
}
