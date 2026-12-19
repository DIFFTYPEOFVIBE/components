import { US_JURISDICTIONS, Jurisdiction } from './jurisdictions';

export interface StateAuditResult {
  jurisdiction: Jurisdiction;
  directSales: number;
  marketplaceSales: number;
  grossSales: number;
  transactionCount: number;
  status: 'triggered' | 'approaching' | 'safe' | 'exempt';
  pctOfRevenue: number;
  pctOfTx: number | null;
}

export interface AuditSummary {
  totalGrossSales: number;
  totalDirectSales: number;
  totalMarketplaceSales: number;
  totalTransactions: number;
  triggeredCount: number;
  approachingCount: number;
  safeCount: number;
  results: StateAuditResult[];
}

const STATE_MAP: Record<string, string> = {
  AL: 'AL', ALABAMA: 'AL', AK: 'AK', ALASKA: 'AK', AZ: 'AZ', ARIZONA: 'AZ', AR: 'AR', ARKANSAS: 'AR',
  CA: 'CA', CALIFORNIA: 'CA', CO: 'CO', COLORADO: 'CO', CT: 'CT', CONNECTICUT: 'CT', DE: 'DE', DELAWARE: 'DE',
  FL: 'FL', FLORIDA: 'FL', GA: 'GA', GEORGIA: 'GA', HI: 'HI', HAWAII: 'HI', ID: 'ID', IDAHO: 'ID',
  IL: 'IL', ILLINOIS: 'IL', IN: 'IN', INDIANA: 'IN', IA: 'IA', IOWA: 'IA', KS: 'KS', KANSAS: 'KS',
  KY: 'KY', KENTUCKY: 'KY', LA: 'LA', LOUISIANA: 'LA', ME: 'ME', MAINE: 'ME', MD: 'MD', MARYLAND: 'MD',
  MA: 'MA', MASSACHUSETTS: 'MA', MI: 'MI', MICHIGAN: 'MI', MN: 'MN', MINNESOTA: 'MN', MS: 'MS', MISSISSIPPI: 'MS',
  MO: 'MO', MISSOURI: 'MO', MT: 'MT', MONTANA: 'MT', NE: 'NE', NEBRASKA: 'NE', NV: 'NV', NEVADA: 'NV',
  NH: 'NH', 'NEW HAMPSHIRE': 'NH', NJ: 'NJ', 'NEW JERSEY': 'NJ', NM: 'NM', 'NEW MEXICO': 'NM',
  NY: 'NY', 'NEW YORK': 'NY', NC: 'NC', 'NORTH CAROLINA': 'NC', ND: 'ND', 'NORTH DAKOTA': 'ND',
  OH: 'OH', OHIO: 'OH', OK: 'OK', OKLAHOMA: 'OK', OR: 'OR', OREGON: 'OR', PA: 'PA', PENNSYLVANIA: 'PA',
  RI: 'RI', 'RHODE ISLAND': 'RI', SC: 'SC', 'SOUTH CAROLINA': 'SC', SD: 'SD', 'SOUTH DAKOTA': 'SD',
  TN: 'TN', TENNESSEE: 'TN', TX: 'TX', TEXAS: 'TX', UT: 'UT', UTAH: 'UT', VT: 'VT', VERMONT: 'VT',
  VA: 'VA', VIRGINIA: 'VA', WA: 'WA', WASHINGTON: 'WA', WV: 'WV', 'WEST VIRGINIA': 'WV',
  WI: 'WI', WISCONSIN: 'WI', WY: 'WY', WYOMING: 'WY', DC: 'DC', 'DISTRICT OF COLUMBIA': 'DC',
};

export function parseAndAuditCsv(csvText: string): AuditSummary {
  const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) {
    throw new Error('CSV must contain a header row and at least one data row.');
  }

  const header = lines[0].toLowerCase().split(',').map((h) => h.trim().replace(/^["']|["']$/g, ''));
  const stateIdx = header.findIndex((h) => ['state', 'province', 'shipping_state', 'region', 'state_code'].includes(h));
  const amountIdx = header.findIndex((h) => ['amount', 'total', 'gross', 'price', 'sales', 'subtotal'].includes(h));
  const channelIdx = header.findIndex((h) => ['channel', 'marketplace', 'source', 'platform', 'is_marketplace'].includes(h));

  if (stateIdx === -1 || amountIdx === -1) {
    throw new Error('Could not identify "state" and "amount" columns in CSV header.');
  }

  const stateBuckets: Record<string, { direct: number; marketplace: number; count: number }> = {};

  for (let i = 1; i < lines.length; i++) {
    const row = lines[i].split(',').map((c) => c.trim().replace(/^["']|["']$/g, ''));
    if (row.length <= Math.max(stateIdx, amountIdx)) continue;

    const rawState = (row[stateIdx] || '').toUpperCase();
    const stateCode = STATE_MAP[rawState] || rawState;
    const amount = Math.max(0, parseFloat(row[amountIdx].replace(/[^0-9.-]+/g, '')) || 0);

    const rawChannel = channelIdx !== -1 ? (row[channelIdx] || '').toLowerCase() : '';
    const isMarketplace =
      rawChannel.includes('amazon') ||
      rawChannel.includes('walmart') ||
      rawChannel.includes('etsy') ||
      rawChannel.includes('ebay') ||
      rawChannel === 'true' ||
      rawChannel === '1';

    if (!stateBuckets[stateCode]) {
      stateBuckets[stateCode] = { direct: 0, marketplace: 0, count: 0 };
    }

    if (isMarketplace) {
      stateBuckets[stateCode].marketplace += amount;
    } else {
      stateBuckets[stateCode].direct += amount;
    }
    stateBuckets[stateCode].count += 1;
  }

  let totalGross = 0;
  let totalDirect = 0;
  let totalMkt = 0;
  let totalTx = 0;
  let triggered = 0;
  let approaching = 0;
  let safe = 0;

  const results: StateAuditResult[] = US_JURISDICTIONS.map((j) => {
    const bucket = stateBuckets[j.code] || { direct: 0, marketplace: 0, count: 0 };
    const gross = bucket.direct + bucket.marketplace;

    totalGross += gross;
    totalDirect += bucket.direct;
    totalMkt += bucket.marketplace;
    totalTx += bucket.count;

    if (j.ruleMode === 'no_sales_tax') {
      return {
        jurisdiction: j,
        directSales: bucket.direct,
        marketplaceSales: bucket.marketplace,
        grossSales: gross,
        transactionCount: bucket.count,
        status: 'exempt',
        pctOfRevenue: 0,
        pctOfTx: null,
      };
    }

    const revRatio = j.revenueThreshold ? gross / j.revenueThreshold : 0;
    const txRatio = j.transactionThreshold ? bucket.count / j.transactionThreshold : 0;
    const maxRatio = Math.max(revRatio, txRatio);

    const isTriggered =
      (j.revenueThreshold && gross >= j.revenueThreshold) ||
      (j.transactionThreshold && bucket.count >= j.transactionThreshold);

    let status: 'triggered' | 'approaching' | 'safe' = 'safe';
    if (isTriggered) {
      status = 'triggered';
      triggered += 1;
    } else if (maxRatio >= 0.75) {
      status = 'approaching';
      approaching += 1;
    } else {
      safe += 1;
    }

    return {
      jurisdiction: j,
      directSales: bucket.direct,
      marketplaceSales: bucket.marketplace,
      grossSales: gross,
      transactionCount: bucket.count,
      status,
      pctOfRevenue: Math.min(999, Math.round(revRatio * 100)),
      pctOfTx: j.transactionThreshold ? Math.min(999, Math.round(txRatio * 100)) : null,
    };
  });

  results.sort((a, b) => {
    const score = (s: string) => (s === 'triggered' ? 3 : s === 'approaching' ? 2 : s === 'safe' ? 1 : 0);
    return score(b.status) - score(a.status) || b.grossSales - a.grossSales;
  });

  return {
    totalGrossSales: totalGross,
    totalDirectSales: totalDirect,
    totalMarketplaceSales: totalMkt,
    totalTransactions: totalTx,
    triggeredCount: triggered,
    approachingCount: approaching,
    safeCount: safe,
    results,
  };
}

export const SAMPLE_CSV = `order_id,date,state,amount,channel
ORD-1001,2026-01-15,CA,185000,Shopify
ORD-1002,2026-01-20,CA,340000,Amazon
ORD-1003,2026-02-05,TX,410000,Webstore
ORD-1004,2026-02-12,TX,120000,Walmart
ORD-1005,2026-02-18,NY,490000,Shopify
ORD-1006,2026-03-01,FL,92000,Webstore
ORD-1007,2026-03-10,FL,15000,Shopify
ORD-1008,2026-03-14,IL,88000,Webstore
ORD-1009,2026-03-22,PA,95000,Shopify
ORD-1010,2026-04-02,GA,105000,Shopify
ORD-1011,2026-04-10,WA,78000,Webstore
ORD-1012,2026-04-18,NC,65000,Shopify
ORD-1013,2026-04-25,OH,82000,Webstore
ORD-1014,2026-05-01,CO,94000,Shopify
ORD-1015,2026-05-15,OR,50000,Shopify`;

