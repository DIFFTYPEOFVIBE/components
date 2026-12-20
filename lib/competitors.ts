export interface CompetitorComparison {
  slug: string;
  name: string;
  headline: string;
  tagline: string;
  summary: string;
  competitorPricing: string;
  gtnPricing: string;
  contractTerm: string;
  setupTime: string;
  csvAuditCapabilities: string;
  globalCoverage: string;
  developerSimplicity: string;
  comparisonMatrix: {
    feature: string;
    gtn: string;
    competitor: string;
    winner: 'gtn' | 'competitor' | 'tie';
  }[];
  whyChooseGtn: string[];
  whenToChooseCompetitor: string;
}

export const COMPETITORS: CompetitorComparison[] = [
  {
    slug: 'avalara',
    name: 'Avalara',
    headline: 'GlobalTaxNexus vs. Avalara (2026 Comparison)',
    tagline: 'Transparent $49–$399/mo self-serve pricing vs. $5,000+ mandatory annual enterprise contracts.',
    summary: 'Avalara (AvaTax) is the legacy incumbent in sales tax automation, known for enterprise ERP integrations but plagued by opaque pricing tiers, high implementation fees, and aggressive multi-year contract renewals. GlobalTaxNexus provides modern, developer-friendly economic nexus surveillance and self-serve CSV audits at a fraction of the cost.',
    competitorPricing: '$5,000 – $35,000+ / year (Custom sales quotes, tiered transaction fees, and setup charges)',
    gtnPricing: '$49 – $399 / month (100% transparent self-serve pricing, zero setup fees, cancel anytime)',
    contractTerm: 'Mandatory 1 to 3-year enterprise contracts with auto-renewal penalties',
    setupTime: '2 to 8 weeks involving sales engineers, professional service fees, and manual onboarding',
    csvAuditCapabilities: 'Requires manual uploads or paid professional services review',
    globalCoverage: 'Global VAT available only as expensive enterprise add-on modules',
    developerSimplicity: 'Complex SOAP/REST enterprise APIs with steep learning curves',
    comparisonMatrix: [
      {
        feature: 'Monthly Self-Serve Pricing',
        gtn: '$49 / $149 / $399 /mo',
        competitor: '$5,000+ Annual Minimum',
        winner: 'gtn',
      },
      {
        feature: 'Free In-Browser CSV Nexus Audit',
        gtn: 'Instant Client-Side Engine (Free)',
        competitor: 'Paid Consulting Review',
        winner: 'gtn',
      },
      {
        feature: 'Annual Contract Lock-In',
        gtn: 'None (Month-to-month)',
        competitor: '1–3 Year Required Commitment',
        winner: 'gtn',
      },
      {
        feature: 'Global VAT & GST Support',
        gtn: '65 Sovereign Regimes Included',
        competitor: 'Expensive Separate Modules',
        winner: 'gtn',
      },
      {
        feature: 'Stripe Subscription Integration',
        gtn: 'Native Entitlement Ledger Sync',
        competitor: 'Third-party Connector',
        winner: 'gtn',
      },
      {
        feature: 'Legacy Enterprise ERP (SAP/Oracle)',
        gtn: 'REST / Webhook / CSV Native',
        competitor: 'Deep Certified ERP Connectors',
        winner: 'competitor',
      },
    ],
    whyChooseGtn: [
      'Zero mandatory sales calls: Sign up and audit in 60 seconds.',
      'Saves $10,000+ per year in unnecessary enterprise platform fees.',
      'Includes 65 international digital VAT regimes and 33 cross-border corridors out of the box.',
      'Client-side privacy: Your transaction records never leave your browser during CSV audits.',
    ],
    whenToChooseCompetitor: 'Choose Avalara only if your business runs on legacy on-premise ERP software (SAP, Oracle) and requires physical point-of-sale tax calculation across 10,000+ retail store registers.',
  },
  {
    slug: 'taxjar',
    name: 'TaxJar',
    headline: 'GlobalTaxNexus vs. TaxJar (2026 Comparison)',
    tagline: 'Modern multi-state surveillance & global VAT vs. post-acquisition price hikes and feature freezes.',
    summary: 'TaxJar was once the favorite for small eCommerce merchants before being acquired by Stripe. Since the acquisition, pricing tiers have escalated, legacy features have stagnated, and international VAT/GST surveillance remains heavily limited compared to modern cross-border requirements.',
    competitorPricing: '$99 – $1,200+ / month (Scales steeply with order volume tiers)',
    gtnPricing: '$49 – $399 / month (Generous statutory check caps and transparent multi-state monitoring)',
    contractTerm: 'Monthly or Annual',
    setupTime: '1 to 3 days',
    csvAuditCapabilities: 'Basic transaction CSV upload',
    globalCoverage: 'Predominantly US-centric; minimal international digital regime coverage',
    developerSimplicity: 'Standard REST API (Stripe Tax ecosystem)',
    comparisonMatrix: [
      {
        feature: 'Starter Plan Cost',
        gtn: '$49 / mo (5 States)',
        competitor: '$99 / mo (Basic)',
        winner: 'gtn',
      },
      {
        feature: 'International Cross-Border Support',
        gtn: '65 Sovereign Regimes + 33 Corridors',
        competitor: 'US Only (Very limited VAT)',
        winner: 'gtn',
      },
      {
        feature: 'Marketplace Exclusion Math',
        gtn: 'Automatic Multi-Channel Deductions',
        competitor: 'Standard Reporting Only',
        winner: 'gtn',
      },
      {
        feature: 'Executive Audit Memo Export',
        gtn: 'Print / PDF Ready Memo Included',
        competitor: 'Standard CSV Export Only',
        winner: 'gtn',
      },
    ],
    whyChooseGtn: [
      '50% lower starting price point ($49/mo vs $99/mo).',
      'True global reach: Built for international cross-border trade, not just US domestic sales.',
      'Bilateral corridor analysis: Maps origin export zero-rating vs destination import thresholds.',
    ],
    whenToChooseCompetitor: 'Choose TaxJar if you are exclusively a US domestic seller who desires automated state sales tax return filing (AutoFile) and is willing to pay premium per-state filing surcharges.',
  },
  {
    slug: 'anrok',
    name: 'Anrok',
    headline: 'GlobalTaxNexus vs. Anrok (2026 Comparison)',
    tagline: 'Self-serve sales tax & VAT for all businesses vs. VC-backed $10,000+ SaaS-only pricing.',
    summary: 'Anrok specializes in sales tax for SaaS and software companies. While visually polished, Anrok requires mandatory enterprise sales meetings, enforces steep $8,000–$15,000 annual minimum commitments, and does not cater to hybrid physical/digital merchants, drop-shippers, or multi-channel sellers.',
    competitorPricing: '$8,000 – $20,000+ / year (Mandatory sales calls and annual commitments)',
    gtnPricing: '$49 – $399 / month (Accessible self-serve subscription with instant activation)',
    contractTerm: 'Annual contracts only',
    setupTime: '1 to 2 weeks with customer success onboarding',
    csvAuditCapabilities: 'CSV import available via dashboard',
    globalCoverage: 'Strong SaaS VAT coverage, but excludes physical goods & multi-channel inventory',
    developerSimplicity: 'Modern REST API',
    comparisonMatrix: [
      {
        feature: 'Entry Price',
        gtn: '$49 / mo ($588/yr)',
        competitor: '$8,000+ / year',
        winner: 'gtn',
      },
      {
        feature: 'Multi-Channel Support (Shopify/Amazon)',
        gtn: 'Full Support (Direct + FBA + 3PL)',
        competitor: 'Pure SaaS / Billing Only',
        winner: 'gtn',
      },
      {
        feature: 'Instant Self-Serve Checkout',
        gtn: '1-Click Stripe Checkout',
        competitor: 'Book a Demo with Sales Rep',
        winner: 'gtn',
      },
      {
        feature: 'SaaS Taxability Matrix',
        gtn: '29 State Guides + 65 Regimes',
        competitor: 'Proprietary Software Engine',
        winner: 'tie',
      },
    ],
    whyChooseGtn: [
      'Save over $7,500/year while maintaining full statutory nexus surveillance.',
      'Immediate access: No waiting for enterprise sales rep approval.',
      'Supports hybrid merchants who sell both digital software and physical merchandise.',
    ],
    whenToChooseCompetitor: 'Choose Anrok if you are a late-stage Series B+ enterprise SaaS company with $20M+ in ARR, an unlimited compliance budget, and need specialized CRM billing reconciliation.',
  },
  {
    slug: 'stripe-tax',
    name: 'Stripe Tax',
    headline: 'GlobalTaxNexus vs. Stripe Tax (2026 Comparison)',
    tagline: 'Multi-channel cross-platform auditing vs. locked-in 0.5% transaction fees on Stripe-only sales.',
    summary: 'Stripe Tax calculates tax directly inside Stripe Checkout. However, Stripe Tax charges 0.5% on EVERY transaction (costing high-volume businesses thousands of dollars per month) and CANNOT audit transactions processed through Amazon, Shopify POS, PayPal, or offline invoices.',
    competitorPricing: '0.5% of total transaction volume (Adds up to $5,000/mo on $1M in sales)',
    gtnPricing: 'Flat $49–$399/mo (Predictable flat fee regardless of sales volume)',
    contractTerm: 'Pay-as-you-go per transaction fee',
    setupTime: '1 click inside Stripe Dashboard',
    csvAuditCapabilities: 'None (Only calculates on live Stripe API charges)',
    globalCoverage: 'Supported in 40+ countries within Stripe ecosystem',
    developerSimplicity: 'Native Stripe Dashboard toggle',
    comparisonMatrix: [
      {
        feature: 'Pricing Model',
        gtn: 'Predictable Flat Fee ($49-$399)',
        competitor: '0.5% Revenue Tax (Uncapped)',
        winner: 'gtn',
      },
      {
        feature: 'Multi-Channel Aggregation',
        gtn: 'Shopify, Amazon, Stripe, QuickBooks',
        competitor: 'Stripe-Only Transactions',
        winner: 'gtn',
      },
      {
        feature: 'Historical CSV Audit',
        gtn: 'Client-Side In-Browser Engine',
        competitor: 'No Standalone Audit Tool',
        winner: 'gtn',
      },
      {
        feature: 'Native Stripe Checkout Toggle',
        gtn: 'Stripe Entitlement Sync',
        competitor: 'Native Built-in Feature',
        winner: 'competitor',
      },
    ],
    whyChooseGtn: [
      'Flat fee economics: On $1,000,000 in sales, Stripe Tax costs $5,000 in fees; GlobalTaxNexus costs $149/mo.',
      'Unifies multi-channel data: Aggregates Amazon FBA + Shopify + Stripe to detect true cumulative economic nexus.',
      'Evaluates historical CSV records to identify past liabilities before tax authorities audit your business.',
    ],
    whenToChooseCompetitor: 'Choose Stripe Tax if 100% of your sales occur exclusively through Stripe Checkout, your volume is low (<$100k/year), and you prefer convenience over volume-based fee optimization.',
  },

];
