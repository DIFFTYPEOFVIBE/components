'use client';

import React, { useState, useMemo } from 'react';

export interface MarketData {
  id: string;
  country_code: string;
  country_name: string;
  region_name: string;
  region_abbr?: string;
  name: string;
  currency_code: string;
  currency_symbol: string;
  primary_metric_label: string;
  effective_property_tax_rate: number; // e.g., 0.0085
  local_transfer_tax_rate: number;
  avg_insurance_rate: number;
  avg_vacancy_rate: number;
  avg_maintenance_rate: number;
  median_home_price: number;
  fmr_2br: number;
  lending_rules: {
    min_dscr?: number;
    min_icr_basic?: number;
    min_icr_higher?: number;
    stress_test_rate?: number;
    default_ltv: number;
    default_rate?: number;
    amortization_years: number;
    supports_interest_only: boolean;
  };
}

interface Props {
  marketData: MarketData;
}

// Helper: Monthly Debt Service (Amortizing vs. Interest-Only)
function calculateMonthlyDebtService(
  loanAmount: number,
  annualRatePct: number,
  amortYears: number,
  isInterestOnly: boolean
): number {
  if (loanAmount <= 0 || annualRatePct <= 0) return 0;
  const monthlyRate = annualRatePct / 100 / 12;

  if (isInterestOnly) {
    return loanAmount * monthlyRate;
  }

  const totalPayments = amortYears * 12;
  const factor = Math.pow(1 + monthlyRate, totalPayments);
  return (loanAmount * (monthlyRate * factor)) / (factor - 1);
}

export default function DealCalculatorClient({ marketData }: Props) {
  const isUK = marketData.country_code.toLowerCase() === 'uk';
  const sym = marketData.currency_symbol || '$';

  // Localized initial defaults
  const initialPrice = Number(marketData.median_home_price) || 250000;
  const initialRent = Number(marketData.fmr_2br) || 1800;
  const initialLtv = Math.round((marketData.lending_rules?.default_ltv || 0.75) * 100);
  const initialRate =
    marketData.lending_rules?.default_rate ||
    marketData.lending_rules?.stress_test_rate ||
    7.25;
  const targetRatio =
    marketData.lending_rules?.min_dscr ||
    marketData.lending_rules?.min_icr_basic ||
    1.25;

  // Form State
  const [purchasePrice, setPurchasePrice] = useState<number>(initialPrice);
  const [monthlyRent, setMonthlyRent] = useState<number>(initialRent);
  const [ltvPct, setLtvPct] = useState<number>(initialLtv);
  const [interestRate, setInterestRate] = useState<number>(initialRate);
  const [isInterestOnly, setIsInterestOnly] = useState<boolean>(isUK);
  const [taxRatePct, setTaxRatePct] = useState<number>(
    Number((Number(marketData.effective_property_tax_rate) * 100).toFixed(2))
  );
  const [insuranceAnnual, setInsuranceAnnual] = useState<number>(
    Math.round(initialPrice * (Number(marketData.avg_insurance_rate) || 0.0045))
  );
  const [vacancyPct, setVacancyPct] = useState<number>(
    Number(marketData.avg_vacancy_rate) || 5
  );
  const [maintenancePct, setMaintenancePct] = useState<number>(
    Number(marketData.avg_maintenance_rate) || 8
  );
  const [hoaMonthly, setHoaMonthly] = useState<number>(0);
  const [showFormulaBreakdown, setShowFormulaBreakdown] = useState<boolean>(false);

  // Conversion Modals State
  const [activeModal, setActiveModal] = useState<'none' | 'paywall' | 'lead'>('none');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadSubmitted, setLeadSubmitted] = useState(false);
  const [submittingLead, setSubmittingLead] = useState(false);

  // Core Underwriting Engine
  const metrics = useMemo(() => {
    const loanAmount = purchasePrice * (ltvPct / 100);
    const downPayment = purchasePrice - loanAmount;
    const grossAnnualRent = monthlyRent * 12;

    // Operating Expenses (US/Global NOI deductions; UK ICR uses gross rent)
    const effectiveGrossIncome = grossAnnualRent * (1 - vacancyPct / 100);
    const annualPropertyTax = isUK ? 0 : purchasePrice * (taxRatePct / 100);
    const annualMaintenance = grossAnnualRent * (maintenancePct / 100);
    const annualHoa = hoaMonthly * 12;
    const totalAnnualOpEx =
      annualPropertyTax + insuranceAnnual + annualMaintenance + annualHoa;

    const annualNOI = effectiveGrossIncome - totalAnnualOpEx;
    const monthlyNOI = annualNOI / 12;

    const monthlyDebtService = calculateMonthlyDebtService(
      loanAmount,
      interestRate,
      marketData.lending_rules?.amortization_years || 30,
      isInterestOnly
    );
    const annualDebtService = monthlyDebtService * 12;

    // Primary Coverage Ratio:
    // UK Buy-to-Let ICR = Gross Annual Rent / Annual Interest-Only Debt Service
    // US / Standard DSCR = Annual NOI / Annual Debt Service
    const coverageRatio =
      annualDebtService > 0
        ? isUK
          ? grossAnnualRent / annualDebtService
          : annualNOI / annualDebtService
        : 0;

    const monthlyCashFlow = monthlyNOI - monthlyDebtService;
    const annualCashFlow = monthlyCashFlow * 12;
    const capRatePct = purchasePrice > 0 ? (annualNOI / purchasePrice) * 100 : 0;
    const cashOnCashPct = downPayment > 0 ? (annualCashFlow / downPayment) * 100 : 0;
    const passesLenderMin = coverageRatio >= targetRatio;

    // Stress-Test Matrix (-50 bps, Base, +50 bps, +100 bps)
    const rateDeltas = [-0.5, 0, 0.5, 1.0];
    const stressMatrix = rateDeltas.map((delta) => {
      const stressedRate = Math.max(0.5, interestRate + delta);
      const stressedMonthlyDebt = calculateMonthlyDebtService(
        loanAmount,
        stressedRate,
        marketData.lending_rules?.amortization_years || 30,
        isInterestOnly
      );
      const stressedAnnualDebt = stressedMonthlyDebt * 12;
      const stressedRatio =
        stressedAnnualDebt > 0
          ? isUK
            ? grossAnnualRent / stressedAnnualDebt
            : annualNOI / stressedAnnualDebt
          : 0;
      const stressedCashFlow = monthlyNOI - stressedMonthlyDebt;

      return {
        deltaLabel: delta === 0 ? 'Base Rate' : `${delta > 0 ? '+' : ''}${delta.toFixed(2)}%`,
        rate: stressedRate,
        monthlyDebt: stressedMonthlyDebt,
        ratio: stressedRatio,
        monthlyCashFlow: stressedCashFlow,
        passes: stressedRatio >= targetRatio,
      };
    });

    return {
      loanAmount,
      downPayment,
      grossAnnualRent,
      effectiveGrossIncome,
      annualPropertyTax,
      totalAnnualOpEx,
      annualNOI,
      monthlyNOI,
      monthlyDebtService,
      annualDebtService,
      coverageRatio,
      monthlyCashFlow,
      capRatePct,
      cashOnCashPct,
      passesLenderMin,
      stressMatrix,
    };
  }, [
    purchasePrice,
    monthlyRent,
    ltvPct,
    interestRate,
    isInterestOnly,
    taxRatePct,
    insuranceAnnual,
    vacancyPct,
    maintenancePct,
    hoaMonthly,
    isUK,
    marketData.lending_rules?.amortization_years,
    targetRatio,
  ]);

  // Lead Capture Submission Handler
  async function handleLeadSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingLead(true);
    try {
      await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          municipality_id: marketData.id,
          country_code: marketData.country_code,
          email: leadEmail,
          phone: leadPhone,
          deal_snapshot: {
            purchasePrice,
            monthlyRent,
            ltvPct,
            interestRate,
            isInterestOnly,
            coverageRatio: Number(metrics.coverageRatio.toFixed(2)),
            monthlyCashFlow: Math.round(metrics.monthlyCashFlow),
            name: marketData.name,
          },
        }),
      });
      setLeadSubmitted(true);
    } finally {
      setSubmittingLead(false);
    }
  }


  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* LEFT COLUMN: Interactive Deal Inputs */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Deal Parameters</h2>
            <p className="text-xs text-slate-500">Fine-tune localized acquisition, financing, and operating variables.</p>
          </div>
          <span className="text-xs px-2.5 py-1 bg-slate-100 rounded-full font-medium text-slate-600">
            {marketData.name} ({marketData.currency_code})
          </span>
        </div>

        {/* Section 1: Acquisition & Financing */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">1. Acquisition & Financing</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Purchase Price ({sym})
              </label>
              <input
                type="number"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 border rounded-lg font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              />
              <span className="text-[11px] text-slate-500">Market Median: {sym}{initialPrice.toLocaleString()}</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Loan-to-Value (LTV %)
              </label>
              <input
                type="number"
                min={10}
                max={90}
                value={ltvPct}
                onChange={(e) => setLtvPct(Math.max(1, Math.min(95, Number(e.target.value) || 0)))}
                className="w-full px-3 py-2 border rounded-lg font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              />
              <span className="text-[11px] text-slate-500">
                Loan: {sym}{Math.round(metrics.loanAmount).toLocaleString()} | Down: {sym}{Math.round(metrics.downPayment).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Note Interest Rate (%)
              </label>
              <input
                type="number"
                step="0.125"
                value={interestRate}
                onChange={(e) => setInterestRate(Math.max(0.1, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 border rounded-lg font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              />
              <span className="text-[11px] text-slate-500">Guideline Base: {initialRate}%</span>
            </div>

            <div className="flex flex-col justify-center pt-2">
              <label className="inline-flex items-center cursor-pointer text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={isInterestOnly}
                  onChange={(e) => setIsInterestOnly(e.target.checked)}
                  className="rounded text-blue-600 mr-2 focus:ring-blue-500 h-4 w-4"
                />
                Interest-Only (I/O) Loan Product
              </label>
              <span className="text-[11px] text-slate-500 mt-0.5">
                {isInterestOnly ? 'Excludes principal amortization' : '30-Year Amortizing Principal & Interest'}
              </span>
            </div>
          </div>
        </div>

        {/* Section 2: Rental Income */}
        <div className="space-y-4 pt-2 border-t">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">2. Rental Income & Vacancy</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Gross Monthly Rent ({sym})
              </label>
              <input
                type="number"
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 border rounded-lg font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              />
              <span className="text-[11px] text-slate-500">HUD FMR 2BR Benchmark: {sym}{initialRent.toLocaleString()}/mo</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Vacancy & Credit Loss (%)
              </label>
              <input
                type="number"
                min={0}
                max={30}
                value={vacancyPct}
                onChange={(e) => setVacancyPct(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 border rounded-lg font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              />
              <span className="text-[11px] text-slate-500">Effective Gross Rent: {sym}{Math.round(metrics.effectiveGrossIncome / 12).toLocaleString()}/mo</span>
            </div>
          </div>
        </div>


        {/* Section 3: Operating Expenses */}
        <div className="space-y-4 pt-2 border-t">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">3. Operating Expenses & Escrows</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Property Tax Rate (%/yr)
              </label>
              <input
                type="number"
                step="0.01"
                value={taxRatePct}
                onChange={(e) => setTaxRatePct(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 border rounded-lg font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              />
              <span className="text-[11px] text-slate-500">
                {isUK ? 'Council tax (paid by tenant in UK)' : `Annual Tax: ${sym}${Math.round(metrics.annualPropertyTax).toLocaleString()}`}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Hazard Insurance ({sym}/yr)
              </label>
              <input
                type="number"
                value={insuranceAnnual}
                onChange={(e) => setInsuranceAnnual(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 border rounded-lg font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              />
              <span className="text-[11px] text-slate-500">{sym}{Math.round(insuranceAnnual / 12).toLocaleString()}/month</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Maintenance Reserve (%)
              </label>
              <input
                type="number"
                min={0}
                max={25}
                value={maintenancePct}
                onChange={(e) => setMaintenancePct(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 border rounded-lg font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              />
              <span className="text-[11px] text-slate-500">{sym}{Math.round((metrics.grossAnnualRent * maintenancePct) / 1200).toLocaleString()}/month</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Monthly HOA / Dues ({sym})
              </label>
              <input
                type="number"
                value={hoaMonthly}
                onChange={(e) => setHoaMonthly(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 border rounded-lg font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              />
              <span className="text-[11px] text-slate-500">{sym}{hoaMonthly * 12}/yr</span>
            </div>
          </div>
        </div>

        {/* Formula Breakdown Toggle */}
        <div className="pt-2 border-t">
          <button
            type="button"
            onClick={() => setShowFormulaBreakdown(!showFormulaBreakdown)}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
          >
            {showFormulaBreakdown ? 'Hide Underwriting Formula & Methodology' : 'View Underwriting Formula & Methodology'}
          </button>
          {showFormulaBreakdown && (
            <div className="mt-3 p-4 bg-slate-50 rounded-xl text-xs text-slate-600 space-y-2 border border-slate-200">
              <p className="font-semibold text-slate-900">
                {isUK ? 'UK Buy-to-Let Interest Coverage Ratio (ICR) Formula:' : 'US Debt Service Coverage Ratio (DSCR) Formula:'}
              </p>
              <p className="font-mono bg-white p-2 rounded border text-slate-800">
                {isUK
                  ? `ICR = Gross Annual Rent (${sym}${metrics.grossAnnualRent.toLocaleString()}) ÷ Annual Debt Service (${sym}${Math.round(metrics.annualDebtService).toLocaleString()}) = ${metrics.coverageRatio.toFixed(2)}x`
                  : `DSCR = Annual NOI (${sym}${Math.round(metrics.annualNOI).toLocaleString()}) ÷ Annual Debt Service (${sym}${Math.round(metrics.annualDebtService).toLocaleString()}) = ${metrics.coverageRatio.toFixed(2)}x`}
              </p>
              <p>
                {isUK
                  ? `Prudential Regulation Authority (PRA) guidelines require a minimum 125% ICR for basic rate taxpayers and 145% for higher rate taxpayers, stressed against a minimum 5.50% reference rate.`
                  : `Non-QM DSCR lenders require a minimum 1.20x - 1.25x coverage ratio to qualify for standard 75-80% LTV financing without personal income verification.`}
              </p>
            </div>
          )}
        </div>
      </div>


      {/* RIGHT COLUMN: Real-Time Underwriting Summary */}
      <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
        {/* Primary Metric Hero Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {marketData.primary_metric_label}
            </span>
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider ${
                metrics.passesLenderMin
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              {metrics.passesLenderMin ? 'Passes Lender Minimum' : 'Below Target Floor'}
            </span>
          </div>

          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-5xl font-black text-slate-900 tracking-tight">
              {metrics.coverageRatio.toFixed(2)}x
            </span>
            <span className="text-sm font-semibold text-slate-500">
              (Target: {targetRatio}x)
            </span>
          </div>

          <p className="text-xs text-slate-600 mb-6">
            {metrics.passesLenderMin
              ? `Deal qualifies for standard Non-QM underwriting in ${marketData.name}. Cash flows exceed lender requirements.`
              : `Current cash flow does not reach the ${targetRatio}x target. Consider increasing down payment or requesting an interest-only structure.`}
          </p>

          <div className="space-y-3 pt-4 border-t text-sm">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Monthly NOI</span>
              <span className="font-semibold text-slate-900">{sym}{Math.round(metrics.monthlyNOI).toLocaleString()}/mo</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Monthly Debt Service</span>
              <span className="font-semibold text-slate-900">{sym}{Math.round(metrics.monthlyDebtService).toLocaleString()}/mo</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Net Monthly Cash Flow</span>
              <span
                className={`font-bold ${
                  metrics.monthlyCashFlow >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {metrics.monthlyCashFlow >= 0 ? '+' : ''}{sym}{Math.round(metrics.monthlyCashFlow).toLocaleString()}/mo
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Cap Rate</span>
              <span className="font-semibold text-slate-900">{metrics.capRatePct.toFixed(2)}%</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Cash-on-Cash Return</span>
              <span className="font-semibold text-slate-900">{metrics.cashOnCashPct.toFixed(2)}%</span>
            </div>
          </div>
        </div>


        {/* Sensitivity & Stress Test Matrix */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Interest Rate Stress Testing
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b text-slate-400">
                  <th className="pb-2 font-medium">Scenario</th>
                  <th className="pb-2 font-medium">Note Rate</th>
                  <th className="pb-2 font-medium">Debt Pmt</th>
                  <th className="pb-2 font-medium">Coverage</th>
                  <th className="pb-2 font-medium text-right">Cash Flow</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics.stressMatrix.map((sc, idx) => (
                  <tr key={idx} className={sc.deltaLabel === 'Base Rate' ? 'bg-slate-50/70 font-semibold' : ''}>
                    <td className="py-2.5 text-slate-700">{sc.deltaLabel}</td>
                    <td className="py-2.5 text-slate-600">{sc.rate.toFixed(2)}%</td>
                    <td className="py-2.5 text-slate-600">{sym}{Math.round(sc.monthlyDebt).toLocaleString()}</td>
                    <td className="py-2.5">
                      <span className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${sc.passes ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                        {sc.ratio.toFixed(2)}x
                      </span>
                    </td>
                    <td className={`py-2.5 text-right font-medium ${sc.monthlyCashFlow >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {sc.monthlyCashFlow >= 0 ? '+' : ''}{sym}{Math.round(sc.monthlyCashFlow).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Action CTAs */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setActiveModal('lead')}
            className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-sm text-sm transition-colors flex items-center justify-center gap-2"
          >
            Match With Wholesale Lenders in {marketData.name} &rarr;
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('paywall')}
            className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs transition-colors"
          >
            Export Certified Underwriting Report & Term Sheet (PDF)
          </button>
        </div>
      </div>
    </div>

      {/* Lead Capture Modal */}
      {activeModal === 'lead' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => { setActiveModal('none'); setLeadSubmitted(false); }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 text-xl font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100"
            >
              &times;
            </button>

            {!leadSubmitted ? (
              <>
                <div className="mb-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                    Direct Wholesale Access
                  </span>
                  <h3 className="text-xl font-black text-slate-900 mt-1">
                    Match With Lenders in {marketData.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Route your qualified <strong>{metrics.coverageRatio.toFixed(2)}x {marketData.primary_metric_label}</strong> snapshot to top-tier institutional Non-QM lenders.
                  </p>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 mb-4 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Loan Amount:</span>
                    <span className="font-bold text-slate-900">{sym}{Math.round(metrics.loanAmount).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Coverage Ratio:</span>
                    <span className="font-bold text-emerald-700">{metrics.coverageRatio.toFixed(2)}x</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Estimated Cash Flow:</span>
                    <span className="font-bold text-slate-900">{metrics.monthlyCashFlow >= 0 ? '+' : ''}{sym}{Math.round(metrics.monthlyCashFlow).toLocaleString()}/mo</span>
                  </div>
                </div>

                <form onSubmit={handleLeadSubmit} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                    <input
                      type="email"
                      required
                      value={leadEmail}
                      onChange={(e) => setLeadEmail(e.target.value)}
                      placeholder="investor@example.com"
                      className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number (Optional)</label>
                    <input
                      type="tel"
                      value={leadPhone}
                      onChange={(e) => setLeadPhone(e.target.value)}
                      placeholder="(555) 000-0000"
                      className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingLead}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition-colors shadow-sm disabled:opacity-50"
                  >
                    {submittingLead ? 'Routing Deal Snapshot...' : 'Submit & Receive Term Sheet'}
                  </button>
                  <p className="text-[11px] text-slate-400 text-center">
                    Zero hard credit inquiries. Connects directly to qualified Non-QM wholesale partners.
                  </p>
                </form>
              </>
            ) : (
              <div className="text-center py-6 space-y-3">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
                  ✓
                </div>
                <h3 className="text-lg font-bold text-slate-900">Deal Snapshot Dispatched!</h3>
                <p className="text-xs text-slate-600 max-w-sm mx-auto">
                  Your deal has been qualified at <strong>{metrics.coverageRatio.toFixed(2)}x {marketData.primary_metric_label}</strong> and routed to our lending desk.
                </p>
                <button
                  type="button"
                  onClick={() => { setActiveModal('none'); setLeadSubmitted(false); }}
                  className="px-6 py-2 bg-slate-900 text-white rounded-lg text-xs font-bold hover:bg-slate-800"
                >
                  Close Window
                </button>
              </div>
            )}
          </div>
        </div>
      )}



      {/* Paywall / Report Export Modal */}
      {activeModal === 'paywall' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150">
            <button
              type="button"
              onClick={() => setActiveModal('none')}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 text-xl font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100"
            >
              &times;
            </button>

            <div className="mb-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                Institutional Export
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-1">
                Lender Term Sheet & Audit Pack
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Generate a publication-grade PDF commitment memo for {marketData.name}.
              </p>
            </div>

            <ul className="text-xs text-slate-600 space-y-2 mb-6">
              <li className="flex items-center gap-2">
                <span className="text-emerald-500 font-bold">✓</span> Full itemized debt service & PITIA schedule
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-500 font-bold">✓</span> Form 1007 rent audit vs local HUD benchmarks
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-500 font-bold">✓</span> 4-stage interest rate stress test curve (-50 to +100 bps)
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-500 font-bold">✓</span> Underwriter prior-to-doc (PTD) compliance checklist
              </li>
            </ul>

            <button
              type="button"
              onClick={async () => {
                try {
                  const uwRes = await fetch('/api/underwrite', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      property_value: purchasePrice,
                      desired_ltv_pct: ltvPct,
                      interest_rate_pct: interestRate,
                      amortization_type: isInterestOnly ? '10_YEAR_IO' : '30_YEAR_FIXED',
                      gross_monthly_rent: monthlyRent,
                      annual_property_taxes: metrics.annualPropertyTax,
                      annual_hazard_insurance: insuranceAnnual,
                      monthly_hoa_dues: hoaMonthly,
                      credit_score: 740,
                    }),
                  });
                  const uwData = await uwRes.json();
                  const tsRes = await fetch('/api/term-sheet', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      underwriting_result: uwData,
                      borrower_name: 'Investment Borrower LLC',
                      property_address: `${marketData.name}, ${marketData.region_name}`,
                      lender_name: 'Apex Capital Non-QM Wholesale',
                    }),
                  });
                  const html = await tsRes.text();
                  const win = window.open('', '_blank');
                  if (win) {
                    win.document.write(html);
                    win.document.close();
                  }
                } catch (e: any) {
                  alert('Error opening memo: ' + e.message);
                }
              }}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-colors shadow-sm"
            >
              Open Printable Underwriting Term Sheet &rarr;
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

