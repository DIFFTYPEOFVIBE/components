export interface PlatformGuide {
  slug: string;
  name: string;
  category: string;
  badge: string;
  marketRole: string;
  facilitatorStatus: string;
  nexusTriggerGuidance: string;
  auditTips: string;
  officialDocUrl: string;
}

export const PLATFORM_GUIDES: PlatformGuide[] = [
  {
    slug: 'shopify',
    name: 'Shopify',
    category: 'E-Commerce Platform',
    badge: 'Direct Storefront & POS',
    marketRole: 'Independent storefront software provider. Shopify does not collect or remit sales tax on behalf of merchants.',
    facilitatorStatus: 'Not a Marketplace Facilitator. The merchant is legally responsible for registering with State Departments of Revenue once economic nexus thresholds are crossed.',
    nexusTriggerGuidance: 'Shopify stores that cross $100k or $500k in gross sales in any state must register for a state sales tax permit and configure tax collection in Shopify Settings > Taxes and Duties.',
    auditTips: 'Export your orders via Shopify Admin > Orders > Export (CSV) and drop it directly into the GlobalTaxNexus CSV Audit tool to calculate multi-state liability.',
    officialDocUrl: 'https://help.shopify.com/en/manual/taxes',
  },
  {
    slug: 'stripe',
    name: 'Stripe',
    category: 'Payment Gateway & Billing',
    badge: 'SaaS Billing & Checkouts',
    marketRole: 'Payment processing infrastructure. Stripe processes transactions but does not register or file sales tax returns for merchants.',
    facilitatorStatus: 'Not a Marketplace Facilitator. Remote sellers and SaaS companies accepting credit cards via Stripe are solely responsible for compliance.',
    nexusTriggerGuidance: 'SaaS companies and digital service providers accepting Stripe subscriptions must monitor 50-state economic nexus thresholds ($100k - $500k) and SaaS taxability rules.',
    auditTips: 'Export charges from Stripe Dashboard > Payments > Export > All payments to run an instant 50-state nexus check in GlobalTaxNexus.',
    officialDocUrl: 'https://stripe.com/tax',
  },
  {
    slug: 'amazon',
    name: 'Amazon (FBA & MFN)',
    category: 'Marketplace',
    badge: 'Marketplace Facilitator',
    marketRole: 'Certified Marketplace Facilitator across all 45 states with statewide sales taxes.',
    facilitatorStatus: 'Amazon automatically calculates, collects, and remits sales tax on third-party sales under State Marketplace Facilitator Acts.',
    nexusTriggerGuidance: 'Amazon FBA sellers have physical nexus in states where Amazon stores inventory in fulfillment centers. Amazon marketplace sales count toward establishing economic nexus in states like California and Texas.',
    auditTips: 'Separate your Amazon sales from direct Shopify sales in the GlobalTaxNexus audit tool to verify marketplace-shielded vs direct collection liability.',
    officialDocUrl: 'https://sellercentral.amazon.com/help/hub/reference/G7VYHGJ84MRKWGAP',
  },
  {
    slug: 'woocommerce',
    name: 'WooCommerce',
    category: 'E-Commerce Platform',
    badge: 'Open-Source WordPress Storefront',
    marketRole: 'Self-hosted e-commerce application. Does not collect or remit taxes on behalf of store owners.',
    facilitatorStatus: 'Not a Marketplace Facilitator. All state sales tax collection, reporting, and permit registrations rest on the WooCommerce merchant.',
    nexusTriggerGuidance: 'WooCommerce store owners selling nationwide must monitor state thresholds to ensure automated tax plugins (WooCommerce Tax, Avalara) are activated in triggered states.',
    auditTips: 'Export WooCommerce Analytics > Orders to CSV and audit trailing 12-month orders in GlobalTaxNexus.',
    officialDocUrl: 'https://woocommerce.com/document/setting-up-taxes-in-woocommerce/',
  },
  {
    slug: 'walmart',
    name: 'Walmart Marketplace',
    category: 'Marketplace',
    badge: 'Marketplace Facilitator & WFS',
    marketRole: 'Certified Marketplace Facilitator for third-party marketplace sellers.',
    facilitatorStatus: 'Walmart automatically collects and remits state and local sales tax on marketplace sales under state facilitator statutes.',
    nexusTriggerGuidance: 'Walmart Marketplace sales establish economic nexus in states with gross sales thresholds. Sellers utilizing Walmart Fulfillment Services (WFS) must also monitor physical inventory nexus.',
    auditTips: 'Walmart sales are categorized as facilitator-shielded in the GlobalTaxNexus audit report.',
    officialDocUrl: 'https://sellerhelp.walmart.com',
  },
  {
    slug: 'quickbooks',
    name: 'QuickBooks Online',
    category: 'Accounting & Invoicing',
    badge: 'B2B Invoicing & Bookkeeping',
    marketRole: 'Accounting software. Tracks invoices and accounts receivable but does not file state returns or manage nexus registrations.',
    facilitatorStatus: 'Accounting Software. Not a marketplace or collection agent.',
    nexusTriggerGuidance: 'B2B service providers and wholesalers billing customers via QuickBooks invoices must track out-of-state invoice volume against economic nexus thresholds.',
    auditTips: 'Export Invoice List by Customer from QuickBooks Online reports to audit state-by-state invoice volume in GlobalTaxNexus.',
    officialDocUrl: 'https://quickbooks.intuit.com/learn-support/en-us/help-article/sales-taxes/set-sales-tax-quickbooks-online/L21o2V5hP_US_en_US',
  },
];
