'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Calculator, CheckCircle2, ShieldCheck, Building2, User } from 'lucide-react';

interface InternationalVatCalculatorProps {
  countryName: string;
  standardRate: string;
  currency: string;
  regimeType: string;
  b2bReverseCharge: string;
}

export default function InternationalVatCalculator({
  countryName,
  standardRate,
  currency,
  regimeType,
  b2bReverseCharge,
}: InternationalVatCalculatorProps) {
  const [saleAmount, setSaleAmount] = useState<number>(100);
  const [customerType, setCustomerType] = useState<'b2c' | 'b2b'>('b2c');

  const numericRate = parseFloat(standardRate.replace(/[^0-9.]/g, '')) || 0;
  const taxAmount = customerType === 'b2c' ? (saleAmount * numericRate) / 100 : 0;
  const totalCharged = saleAmount + taxAmount;

  return (
    <div className="p-6 sm:p-8 rounded-3xl bg-[#0c1222] border border-cyan-900/40 space-y-6 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
            <Calculator className="w-4 h-4" />
            <h3>{countryName} {regimeType} Checkout &amp; Payout Simulator</h3>
          </div>
          <p className="text-xs text-slate-400">
            Simulate tax calculation on cross-border transactions and verify B2B reverse charge savings.
          </p>
        </div>

        <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setCustomerType('b2c')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              customerType === 'b2c'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            B2C Consumer
          </button>
          <button
            type="button"
            onClick={() => setCustomerType('b2b')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              customerType === 'b2b'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            B2B Reverse Charge
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
            Transaction Base Amount ($ USD)
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-sm">
              $
            </span>
            <input
              type="number"
              min="1"
              step="any"
              value={saleAmount || ''}
              onChange={(e) => setSaleAmount(parseFloat(e.target.value) || 0)}
              className="w-full pl-8 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono font-bold text-base focus:outline-none focus:border-cyan-500 transition"
              placeholder="100.00"
            />
          </div>
          <span className="text-[11px] text-slate-500 block">
            Standard statutory tax rate: <strong className="text-cyan-400">{standardRate}</strong>
          </span>
        </div>

        <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
              {regimeType} Tax Owed
            </span>
            <div className={`text-xl font-black font-mono ${customerType === 'b2c' ? 'text-amber-400' : 'text-emerald-400'}`}>
              ${taxAmount.toFixed(2)}
            </div>
            <span className="text-[10px] text-slate-500 block truncate">
              {customerType === 'b2c' ? `${standardRate} collected` : 'Reverse charge ($0)'}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
              Total Customer Checkout
            </span>
            <div className="text-xl font-black text-white font-mono">
              ${totalCharged.toFixed(2)}
            </div>
            <span className="text-[10px] text-slate-500 block">
              Charged to buyer
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
              Merchant Net Payout
            </span>
            <div className="text-xl font-black text-cyan-400 font-mono">
              ${saleAmount.toFixed(2)}
            </div>
            <span className="text-[10px] text-slate-500 block">
              100% retained earnings
            </span>
          </div>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-cyan-950/20 border border-cyan-800/30 flex items-start gap-3 text-xs leading-relaxed text-slate-300">
        <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <div>
          {customerType === 'b2c' ? (
            <span>
              <strong className="text-white">B2C Consumer Sale: </strong>
              When selling to non-taxable individual consumers in {countryName}, you must collect {standardRate} {regimeType} and remit it quarterly to the tax authority.
            </span>
          ) : (
            <span>
              <strong className="text-emerald-300">B2B Reverse Charge Applied: </strong>
              {b2bReverseCharge} The customer self-accounts for {regimeType} under domestic laws; you charge $0 tax on the invoice.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
