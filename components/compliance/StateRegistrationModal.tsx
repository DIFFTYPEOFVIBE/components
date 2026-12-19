'use client';

import React, { useState } from 'react';
import { ExternalLink, Copy, Check, ShieldAlert, Landmark, CheckCircle2 } from 'lucide-react';
import { Jurisdiction, REGULATORY_DISCLAIMER } from '@/lib/jurisdictions';

interface StateRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  jurisdiction: Jurisdiction;
  companyName?: string;
  directSales: number;
  marketplaceSales: number;
  annualTransactions: number;
}

export function StateRegistrationModal({
  isOpen,
  onClose,
  jurisdiction,
  companyName = 'Registered Entity',
  directSales,
  marketplaceSales,
  annualTransactions,
}: StateRegistrationModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const totalSales = directSales + marketplaceSales;
  const memoText = `STATE TAX REGISTRATION PACKET - ${jurisdiction.name.toUpperCase()}
Agency: ${jurisdiction.agencyName}
Portal: ${jurisdiction.agencyUrl}
Form: ${jurisdiction.formName}
Statute: ${jurisdiction.marketplaceLaw}

BUSINESS: ${companyName}
Total Gross In-State Volume: $${totalSales.toLocaleString()}
Direct Taxable Sales: $${directSales.toLocaleString()}
Marketplace Facilitator Remitted: $${marketplaceSales.toLocaleString()}
Order Count: ${annualTransactions.toLocaleString()}

CHECKLIST:
- Federal EIN (FEIN)
- State SOS Entity File Number
- Primary NAICS Industry Code
- Date Threshold Exceeded
- Depository Bank Routing & Account Numbers

NOTICE:
${REGULATORY_DISCLAIMER}`;

  function handleCopy() {
    navigator.clipboard.writeText(memoText);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-[#0b132b] border border-slate-800 rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between border-b border-slate-800 pb-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-[10px] font-bold uppercase">
              <Landmark className="w-3 h-3" />
              State Agency Filing
            </div>
            <h2 className="text-xl font-bold text-white mt-1">
              {jurisdiction.name} Registration Package
            </h2>
            <p className="text-xs text-slate-400">{jurisdiction.agencyName}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl font-bold">
            &times;
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-800/50 flex items-center justify-between gap-3">
          <div className="text-xs">
            <span className="font-bold text-cyan-300">Permit: </span>
            <span className="text-slate-200">{jurisdiction.formName}</span>
          </div>
          <a
            href={jurisdiction.agencyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
          >
            Launch Portal <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-xs font-bold uppercase text-slate-300">Required Checklist</h3>
          <div className="grid grid-cols-2 gap-1.5 text-xs text-slate-300">
            <div className="flex items-center gap-1.5 p-2 rounded bg-slate-900 border border-slate-800">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Federal EIN</span>
            </div>
            <div className="flex items-center gap-1.5 p-2 rounded bg-slate-900 border border-slate-800">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>SOS Entity #</span>
            </div>
            <div className="flex items-center gap-1.5 p-2 rounded bg-slate-900 border border-slate-800">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>NAICS Code</span>
            </div>
            <div className="flex items-center gap-1.5 p-2 rounded bg-slate-900 border border-slate-800">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Officer DL/SSN</span>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase text-slate-300">Pre-Filled Memo</h3>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied' : 'Copy Packet'}
            </button>
          </div>
          <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-300 font-mono overflow-x-auto max-h-32">
            {memoText}
          </pre>
        </div>

        <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[10px] flex items-start gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
          <span>{REGULATORY_DISCLAIMER}</span>
        </div>

        <div className="pt-2 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-slate-300 text-xs font-semibold border border-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
