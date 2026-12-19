'use client';

import React, { useState } from 'react';
import { Printer, Copy, Check, FileText } from 'lucide-react';
import { AuditSummary } from '@/lib/csvAudit';
import { REGULATORY_DISCLAIMER } from '@/lib/jurisdictions';

interface ExecutiveAuditMemoModalProps {
  isOpen: boolean;
  onClose: () => void;
  auditData: AuditSummary;
}

export function ExecutiveAuditMemoModal({
  isOpen,
  onClose,
  auditData,
}: ExecutiveAuditMemoModalProps) {
  const [copied, setCopied] = useState(false);
  const [businessName, setBusinessName] = useState('Enterprise Client');

  if (!isOpen) return null;

  const triggeredStates = auditData.results.filter((r) => r.status === 'triggered');
  const approachingStates = auditData.results.filter((r) => r.status === 'approaching');
  const currentDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const auditRef = `GTN-AUDIT-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

  function handlePrint() {
    window.print();
  }

  const memoPlaintext = `GLOBALTAXNEXUS | EXECUTIVE STATUTORY ECONOMIC NEXUS MEMORANDUM
Ref ID: ${auditRef}
Audit Date: ${currentDate}
Prepared For: ${businessName}

1. EXECUTIVE COMPLIANCE SUMMARY
- Total Gross Trailing Sales: $${auditData.totalGrossSales.toLocaleString()}
- Total Order Transactions: ${auditData.totalTransactions.toLocaleString()}
- Direct Store Sales Exposure: $${auditData.totalDirectSales.toLocaleString()}
- Marketplace Facilitator Remitted: $${auditData.totalMarketplaceSales.toLocaleString()}
- Nexus Status: ${auditData.triggeredCount} Triggered, ${auditData.approachingCount} Approaching

2. TRIGGERED JURISDICTIONS (MANDATORY REGISTRATION REQUIRED)
${triggeredStates.length > 0 ? triggeredStates.map((s, i) => `${i + 1}. ${s.jurisdiction.name} (${s.jurisdiction.code}): Gross $${s.grossSales.toLocaleString()} / Threshold $${s.jurisdiction.revenueThreshold?.toLocaleString() || 'N/A'}\n   Agency: ${s.jurisdiction.agencyName}\n   Form: ${s.jurisdiction.formName}\n   Portal: ${s.jurisdiction.agencyUrl}`).join('\n\n') : 'None detected.'}

3. REQUIRED PRE-FILING CHECKLIST
- Federal EIN (FEIN)
- State SOS Entity File #
- Primary NAICS Code
- Effective Nexus Crossing Date
- EFT Depository Bank Routing & Account Numbers

REGULATORY NOTICE:
${REGULATORY_DISCLAIMER}`;

  function handleCopy() {
    navigator.clipboard.writeText(memoPlaintext);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm print:p-0 print:bg-white print:static">
      <div className="bg-[#0b132b] border border-slate-800 rounded-3xl max-w-2xl w-full p-6 space-y-5 shadow-2xl relative max-h-[90vh] overflow-y-auto print:max-w-none print:border-none print:shadow-none print:bg-white print:text-black">
        {/* Controls */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-cyan-400" />
            <h2 className="text-base font-bold text-white">Executive Compliance Memo</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Text'}
            </button>
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button onClick={onClose} className="text-slate-400 hover:text-white px-2 py-1 text-lg font-bold">
              &times;
            </button>
          </div>
        </div>

        {/* Printable Memorandum View */}
        <div className="space-y-5 text-slate-200 print:text-black">
          <div className="border-b border-slate-700/80 print:border-black pb-4 space-y-1">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-400 print:text-slate-600">
                  GlobalTaxNexus &bull; Regulatory Ledger
                </span>
                <h1 className="text-xl font-black text-white print:text-black tracking-tight mt-0.5">
                  Executive Statutory Nexus Memorandum
                </h1>
              </div>
              <div className="text-right text-xs text-slate-400 print:text-slate-600">
                <div>Ref: <strong className="text-slate-200 print:text-black">{auditRef}</strong></div>
                <div>Date: {currentDate}</div>
              </div>
            </div>

            <div className="pt-1 flex items-center gap-2 text-xs">
              <span className="text-slate-400 print:text-slate-600">Audited Entity:</span>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="bg-slate-900 print:bg-transparent border border-slate-700 print:border-none rounded px-2 py-0.5 text-white print:text-black font-semibold text-xs"
              />
            </div>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 print:border print:border-slate-300 print:p-2.5">
            <div className="p-3 rounded-xl bg-slate-900/60 print:bg-transparent border border-slate-800 print:border-none">
              <div className="text-[10px] uppercase font-bold text-slate-400 print:text-slate-600">Gross Volume</div>
              <div className="text-base font-bold text-white print:text-black mt-0.5">
                ${auditData.totalGrossSales.toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/60 print:bg-transparent border border-slate-800 print:border-none">
              <div className="text-[10px] uppercase font-bold text-cyan-400 print:text-slate-600">Direct Store</div>
              <div className="text-base font-bold text-white print:text-black mt-0.5">
                ${auditData.totalDirectSales.toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/60 print:bg-transparent border border-slate-800 print:border-none">
              <div className="text-[10px] uppercase font-bold text-blue-400 print:text-slate-600">Marketplace</div>
              <div className="text-base font-bold text-white print:text-black mt-0.5">
                ${auditData.totalMarketplaceSales.toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-rose-950/20 print:bg-transparent border border-rose-500/30 print:border-none">
              <div className="text-[10px] uppercase font-bold text-rose-400 print:text-slate-600">Triggered</div>
              <div className="text-base font-bold text-rose-400 print:text-black mt-0.5">
                {auditData.triggeredCount} State(s)
              </div>
            </div>
          </div>

          {/* Triggered States */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase text-white print:text-black border-b border-slate-800 print:border-slate-300 pb-1">
              Triggered Jurisdictions (Mandatory Registration)
            </h3>
            {triggeredStates.length > 0 ? (
              <div className="space-y-2">
                {triggeredStates.map((s) => (
                  <div key={s.jurisdiction.slug} className="p-2.5 rounded-lg bg-slate-900/40 print:bg-transparent border border-slate-800 print:border-slate-300 text-xs">
                    <div className="flex justify-between items-center font-bold text-slate-100 print:text-black">
                      <span>{s.jurisdiction.name} ({s.jurisdiction.code})</span>
                      <span className="text-rose-400 print:text-black font-semibold">
                        ${s.grossSales.toLocaleString()} / ${s.jurisdiction.revenueThreshold?.toLocaleString() || 'N/A'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 print:text-slate-600 mt-0.5">
                      {s.jurisdiction.agencyName} &bull; Required Form: <strong>{s.jurisdiction.formName}</strong>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 print:text-slate-600 italic">No jurisdictions currently triggered.</p>
            )}
          </div>

          {/* Disclaimer */}
          <div className="p-2.5 rounded-lg bg-slate-900 print:bg-transparent border border-slate-800 print:border-slate-300 text-[10px] text-slate-400 print:text-slate-600 leading-relaxed">
            <strong className="text-slate-300 print:text-black">Regulatory Notice: </strong>
            {REGULATORY_DISCLAIMER}
          </div>
        </div>

      </div>
    </div>
  );
}
