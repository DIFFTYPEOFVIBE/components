import { US_JURISDICTIONS } from './jurisdictions';

export interface StatePermitGuide {
  slug: string;
  stateName: string;
  stateCode: string;
  agencyName: string;
  agencyUrl: string;
  formName: string;
  filingFee: string;
  processingTime: string;
  renewalCycle: string;
  marketplaceLaw: string;
  statutoryThreshold: string;
}

export const STATE_PERMIT_GUIDES: StatePermitGuide[] = US_JURISDICTIONS.map((j) => {
  const fee =
    j.code === 'CT'
      ? '$100 State Registration Fee'
      : j.code === 'WY'
      ? '$60 License Fee'
      : j.code === 'RI'
      ? '$10 Registration Fee'
      : j.code === 'OH'
      ? '$25 License Fee'
      : j.code === 'AZ'
      ? '$12 per location TPT License'
      : j.ruleMode === 'no_sales_tax'
      ? 'No Sales Tax Permit Required'
      : '$0 (Free Application)';

  const processing = ['CA', 'TX', 'FL', 'IL', 'NY'].includes(j.code)
    ? 'Instant online registration (1-2 business days)'
    : j.ruleMode === 'no_sales_tax'
    ? 'N/A'
    : 'Online permit issuance within 3-5 business days';

  return {
    slug: j.slug,
    stateName: j.name,
    stateCode: j.code,
    agencyName: j.agencyName,
    agencyUrl: j.agencyUrl,
    formName: j.formName,
    filingFee: fee,
    processingTime: processing,
    renewalCycle:
      j.ruleMode === 'no_sales_tax'
        ? 'N/A'
        : 'Continuous validity (active until cancelled by taxpayer)',
    marketplaceLaw: j.marketplaceLaw,
    statutoryThreshold: j.revenueThreshold
      ? `$${j.revenueThreshold.toLocaleString()} gross in-state volume`
      : 'No Statewide General Sales Tax',
  };
});
