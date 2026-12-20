import { US_JURISDICTIONS } from './jurisdictions';

export interface StateCollectionDecisionData {
  slug: string;
  stateName: string;
  stateCode: string;
  economicThresholdSummary: string;
  physicalNexusTriggers: string[];
  marketplaceFacilitatorRule: string;
  wholesalerResalePolicy: string;
  saasAndDigitalPolicy: string;
  dorAuditAggressiveness: 'Very High' | 'High' | 'Moderate' | 'Low (No Sales Tax)';
  topNonCompliancePenalties: string;
  decisionChecklist: {
    question: string;
    description: string;
    resultIfYes: string;
  }[];
}

export const DECISION_ENGINE_DATA: StateCollectionDecisionData[] = US_JURISDICTIONS.map((j) => {
  const isNoTax = j.ruleMode === 'no_sales_tax';
  
  const economicSummary = isNoTax
    ? ${j.name} does not impose a statewide general sales tax. Out-of-state remote sellers have no general retail sales tax collection obligations.
    : j.transactionThreshold
    ? $ in gross sales OR  separate transactions into  during the current or preceding calendar year.
    : $ in gross retail sales into  during the current or preceding calendar year (transaction count does not trigger nexus).;

  const aggressiveness: 'Very High' | 'High' | 'Moderate' | 'Low (No Sales Tax)' = isNoTax
    ? 'Low (No Sales Tax)'
    : ['CA', 'TX', 'NY', 'WA', 'IL', 'PA', 'FL'].includes(j.code)
    ? 'Very High'
    : ['OH', 'GA', 'NC', 'CO', 'AZ', 'MI', 'TN'].includes(j.code)
    ? 'High'
    : 'Moderate';

  const physicalTriggers = isNoTax
    ? ['No general retail sales tax physical nexus triggers apply in this jurisdiction.']
    : [
        Maintaining a physical office, retail storefront, or executive headquarters in ,
        Employing remote W-2 workers, resident 1099 sales representatives, or traveling service technicians in ,
        Storing inventory in an in-state third-party warehouse, logistics center, or Amazon FBA fulfillment center located in ,
        Leasing tangible business equipment, vehicles, or physical property to customers located inside ,
        Attending temporary trade shows, industry exhibitions, or pop-up retail markets exceeding statutory de minimis days in ,
      ];

  const penalties = isNoTax
    ? 'No retail sales tax non-compliance penalties apply.'
    : Failure to collect sales tax when nexus is established results in personal corporate officer liability, statutory failure-to-file penalties (up to 25% of uncollected tax), and mandatory statutory interest accruing at 6% to 12% annually from the original exposure date.;

  return {
    slug: j.slug,
    stateName: j.name,
    stateCode: j.code,
    economicThresholdSummary: economicSummary,
    physicalNexusTriggers: physicalTriggers,
    marketplaceFacilitatorRule: isNoTax
      ? 'No marketplace facilitator sales tax requirement.'
      : ${j.marketplaceLaw} mandates that registered marketplace facilitators (Amazon, Etsy, Walmart, eBay) calculate, collect, and remit sales tax on all sales made through their platform into . If you sell exclusively through qualifying marketplaces, you generally do not need an independent sales tax permit unless you also maintain physical nexus or make direct web/invoice sales.,
    wholesalerResalePolicy: isNoTax
      ? 'No resale certificate required for retail sales tax.'
      : Sales made strictly for resale are exempt from sales tax provided the seller collects and retains a valid  Resale Certificate or a Multistate Tax Commission (MTC) Uniform Exemption Certificate on file prior to transaction completion.,
    saasAndDigitalPolicy: isNoTax
      ? 'No tax on digital goods or software.'
      : Software-as-a-Service (SaaS), downloaded digital software, and electronic media taxation varies under  administrative code. Verify taxability status before determining your taxable exposure baseline.,
    dorAuditAggressiveness: aggressiveness,
    topNonCompliancePenalties: penalties,
    decisionChecklist: isNoTax
      ? [
          {
            question: Do you conduct retail sales into ?,
            description: ${j.name} has no general sales tax. No registration is required.,
            resultIfYes: 'NO COLLECTION REQUIRED - Jurisdiction does not impose general retail sales tax.',
          },
        ]
      : [
          {
            question: Do you have physical presence, employees, or inventory in ?,
            description: Having a resident employee, leased property, or warehouse inventory (including Amazon FBA) creates immediate physical nexus regardless of your revenue volume.,
            resultIfYes: YES - IMMEDIATE REGISTRATION REQUIRED: Physical nexus obligates you to register for a  before shipping goods or providing taxable services.,
          },
          {
            question: Did your direct sales into  exceed ?,
            description: Under South Dakota v. Wayfair statutory standards, crossing economic nexus thresholds requires state tax registration for out-of-state remote vendors.,
            resultIfYes: YES - STATUTORY REGISTRATION REQUIRED: You have crossed  economic nexus thresholds and must begin collecting sales tax on all taxable transactions.,
          },
          {
            question: Do you sell 100% of your products exclusively through marketplace facilitators?,
            description: If Amazon, Etsy, or Walmart collects sales tax as the registered marketplace facilitator on every single dollar of your sales.,
            resultIfYes: CONDITIONAL EXEMPTION: Marketplace facilitators handle tax collection, but you may still need a reporting-only or physical presence permit depending on in-state inventory.,
          },
          {
            question: Are all of your sales into  strictly tax-exempt B2B wholesale transactions?,
            description: Transactions where the buyer provides an authorized resale exemption certificate prior to fulfillment.,
            resultIfYes: EXEMPT FROM TAX COLLECTION: Maintain verified resale certificates on file for 3+ years to defend against audit assessments.,
          },
        ],
  };
});
