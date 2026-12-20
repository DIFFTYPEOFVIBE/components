export interface IndustryGuide {
  slug: string;
  name: string;
  headline: string;
  tagline: string;
  summary: string;
  primaryRisk: string;
  keyNexusTriggers: string[];
  taxabilityMatrix: {
    item: string;
    treatment: string;
    explanation: string;
  }[];
  statutoryConsiderations: string[];
  bestPractices: string[];
}

export const INDUSTRY_GUIDES: IndustryGuide[] = [
  {
    "slug": "dropshipping",
    "name": "Dropshipping & Third-Party Fulfillment",
    "headline": "Dropshipping Sales Tax, Resale Certificates & Tri-Party Nexus Guide",
    "tagline": "Mastering sales tax obligations across the retail merchant, the drop-ship supplier, and the end customer.",
    "summary": "Dropshipping creates a unique tri-party sales tax dynamic involving the end consumer, the retail storefront, and third-party wholesale suppliers. A retailer without physical nexus can easily trigger unexpected tax liability if their supplier has physical nexus in the destination state.",
    "primaryRisk": "Suppliers charging retail sales tax to the merchant because the merchant fails to provide an acceptable state-specific resale certificate.",
    "keyNexusTriggers": [
      "Supplier Nexus (Deemed Agency): In select states (such as California or New York), a supplier holding inventory in-state may be deemed to create vendor status or require collection on the wholesale price.",
      "Economic Nexus: Crossing state transaction or dollar thresholds ($100k - $500k) based on gross retail receipts, regardless of where supplier ships from.",
      "Drop-Ship Exemption Refusals: States that do not accept out-of-state resale certificates without an in-state registration number."
    ],
    "taxabilityMatrix": [
      {
        "item": "Wholesale Purchase from Supplier",
        "treatment": "Exempt with Resale Certificate",
        "explanation": "Must furnish valid resale certificate (e.g., CDTFA-230, Texas 01-339) or supplier must collect wholesale tax."
      },
      {
        "item": "Direct Retail Sale to Consumer",
        "treatment": "Taxable in Nexus States",
        "explanation": "If merchant has economic or physical nexus in customer's state, retail sales tax must be collected."
      },
      {
        "item": "Shipping & Handling Markups",
        "treatment": "State-Dependent",
        "explanation": "Taxable if combined with taxable goods; exempt in states allowing separately stated pass-through freight."
      }
    ],
    "statutoryConsiderations": [
      "10 states reject out-of-state resale certificates; merchants must obtain a local sales tax permit in those jurisdictions to purchase tax-free.",
      "California Regulation 1707 allows drop shippees to collect tax from drop shippers calculated as wholesale cost plus a standard 10% markup.",
      "Marketplace facilitator rules shift collection burden when dropshipping through Walmart Marketplace, Amazon, or eBay."
    ],
    "bestPractices": [
      "Implement an automated resale certificate management workflow for all domestic suppliers.",
      "Audit your gross drop-ship sales volume state-by-state using client-side CSV parsing.",
      "Register for sales tax permits in states where your primary supplier fulfillment centers are located."
    ]
  },
  {
    "slug": "digital-products",
    "name": "Digital Products, E-books & Courses",
    "headline": "Digital Products, E-books & Streaming Media Sales Tax Guide",
    "tagline": "Navigating state definitions of digital goods, audiovisual works, and asynchronous educational content.",
    "summary": "States vary wildly in how they classify intangible electronic items. Over 30 states now tax digital goods (e-books, streaming audio, digital artwork, and downloadable media), while others restrict sales tax strictly to tangible personal property.",
    "primaryRisk": "Assuming digital goods are universally exempt, leading to multi-year retroactive tax assessments during state DOR audits.",
    "keyNexusTriggers": [
      "Economic Nexus Thresholds: 100% of digital product gross revenues count toward economic nexus thresholds in 45 states.",
      "CDN & Server Presence: Having owned caching nodes or physical server colocation in select states can trigger physical nexus.",
      "Digital Audio-Visual Legislation: States adhering to the Streamlined Sales and Use Tax Agreement (SSUTA) enforce unified digital goods classifications."
    ],
    "taxabilityMatrix": [
      {
        "item": "Downloadable E-books (PDF/EPUB)",
        "treatment": "Taxable in ~32 States",
        "explanation": "States treating digital books as equivalent to printed books (e.g., Texas, Washington, Pennsylvania)."
      },
      {
        "item": "Live Interactive Webinars",
        "treatment": "Generally Exempt",
        "explanation": "Treated as educational/professional services rather than digital products in most jurisdictions."
      },
      {
        "item": "Pre-recorded Asynchronous Courses",
        "treatment": "Taxable in ~25 States",
        "explanation": "Subject to sales tax when sold without live human instruction or interactive grading components."
      }
    ],
    "statutoryConsiderations": [
      "Under SSUTA (Streamlined Sales Tax), digital goods are classified into Digital Audio-Visual Works, Digital Audio Works, and Digital Books.",
      "New York exempts digital books and information services that are personal and individual in nature.",
      "Washington State taxes virtually all digital automated services and digital goods under RCW 82.04.192."
    ],
    "bestPractices": [
      "Differentiate live educational coaching from static video downloads in invoice descriptions.",
      "Capture full 9-digit postal ZIP codes during checkout to apply accurate local tax rates.",
      "Regularly audit state economic nexus status as digital course revenue expands."
    ]
  },
  {
    "slug": "ai-api-services",
    "name": "AI APIs, LLM Tokens & Generative SaaS",
    "headline": "AI APIs, LLM Inference & Generative Cloud Services Sales Tax Guide",
    "tagline": "Complying with modern software tax codes for tokenized compute, generative models, and API endpoints.",
    "summary": "As companies commercialize generative AI, machine learning APIs, and token-based inference, state tax authorities are classifying these services under existing SaaS, data processing, or information services statutes.",
    "primaryRisk": "Mischaracterizing taxable API inference as non-taxable professional consulting, creating uncollected liabilities across high-volume developer accounts.",
    "keyNexusTriggers": [
      "High Transaction Counts: Pay-per-token or micro-billing models can easily trigger 200-transaction statutory thresholds in states still enforcing transaction caps.",
      "SaaS Classification: States like New York, Pennsylvania, and Texas classify API access as taxable computer software or data processing.",
      "Enterprise Data Processing: Texas taxes data processing services at 80% of value (20% statutory exemption under Tax Code \u00a7 151.351)."
    ],
    "taxabilityMatrix": [
      {
        "item": "Metered LLM API Invocations",
        "treatment": "Taxable in ~20 States",
        "explanation": "Characterized as taxable SaaS, software access, or automated computer processing services."
      },
      {
        "item": "Custom Fine-Tuning Engineering",
        "treatment": "Exempt Professional Service",
        "explanation": "Nontaxable consulting when billed separately from underlying software execution."
      },
      {
        "item": "Enterprise AI Embeddings & Vector Search",
        "treatment": "Taxable Information Service",
        "explanation": "Subject to sales tax in states taxing electronic database searching and information retrieval."
      }
    ],
    "statutoryConsiderations": [
      "Texas Tax Code \u00a7 151.0035 considers computerized data manipulation and processing taxable, applying an automatic 20% statutory deduction.",
      "Ohio Commercial Activity Tax (CAT) applies to gross receipts from digital compute services sourcing to Ohio customers.",
      "European Union and UK HMRC classify AI API endpoints as electronically supplied services (ESS), triggering mandatory zero-threshold VAT."
    ],
    "bestPractices": [
      "Separate pure professional model tuning from tokenized inference access on enterprise customer contracts.",
      "Verify customer corporate headquarters vs. user endpoint IP to establish accurate tax sourcing.",
      "Monitor transaction volume in states with transaction-based economic nexus thresholds."
    ]
  },
  {
    "slug": "subscription-boxes",
    "name": "Subscription Boxes & Hybrid Goods",
    "headline": "Subscription Boxes & Bundled Merchandise Sales Tax Compliance Guide",
    "tagline": "Mastering sales tax on recurring packages containing mixed goods, food, cosmetics, and shipping.",
    "summary": "Subscription boxes combine tangible merchandise, perishables, digital downloads, and delivery fees into a single recurring subscription fee, triggering complex bundled transaction statutory rules across all 50 states.",
    "primaryRisk": "Applying a single blended tax rate or treating the whole box as exempt when it contains even a small portion of taxable tangible merchandise.",
    "keyNexusTriggers": [
      "Inventory Distribution: Storing subscription merchandise in third-party fulfillment centers (3PLs) creates immediate physical nexus.",
      "Bundled Transaction Rules: If taxable items exceed 10% of total box value, the entire box is often deemed taxable at full rate.",
      "Recurring Monthly Charges: Monthly auto-rebills rapidly accumulate toward state revenue threshold counts."
    ],
    "taxabilityMatrix": [
      {
        "item": "General Tangible Merchandise Box",
        "treatment": "Fully Taxable",
        "explanation": "Taxable at customer delivery address in all states with sales tax."
      },
      {
        "item": "Curated Gourmet Food Box",
        "treatment": "Exempt or Reduced Rate",
        "explanation": "Unprepared pantry items qualify for grocery exemptions unless packaged with non-food gifts."
      },
      {
        "item": "Monthly Box Shipping Fee",
        "treatment": "Taxable in Most States",
        "explanation": "Treated as part of the total sales price when delivery of merchandise is mandatory."
      }
    ],
    "statutoryConsiderations": [
      "Streamlined Sales Tax (SSUTA) bundled transaction rules classify packages with taxable goods exceeding 10% of total retail price as 100% taxable.",
      "Colorado Retail Delivery Fee applies to all motor vehicle deliveries containing taxable tangible items.",
      "Packaging materials purchased for inclusion in subscription boxes qualify for resale exemption when transferred to customer."
    ],
    "bestPractices": [
      "Itemize internal cost breakdown of taxable merchandise vs. exempt consumables in financial records.",
      "Track physical nexus in all states where fulfillment and kitting centers operate.",
      "Audit sales CSVs to identify states where recurring subscriber volume nears nexus thresholds."
    ]
  },
  {
    "slug": "mobile-apps",
    "name": "Mobile Apps & In-App Purchases",
    "headline": "Mobile Apps, Microtransactions & App Store Nexus Guide",
    "tagline": "Complying with sales tax requirements across Apple App Store, Google Play, and direct web checkout.",
    "summary": "App developers face dual compliance rules: sales made through native app stores are typically handled by marketplace facilitators, whereas direct web checkouts or third-party billing integrations place 100% compliance on the developer.",
    "primaryRisk": "Failing to collect sales tax on web-based subscription upgrades and direct-to-consumer digital credits.",
    "keyNexusTriggers": [
      "Web-to-App Funnels: Selling credits or subscriptions via web checkouts bypassing App Store fee shifts full sales tax collection to developer.",
      "Marketplace Protection Limits: Apple and Google collect tax as marketplace facilitators on in-app purchases, but only within their walled gardens.",
      "Virtual Currency Taxability: In-app game currency, avatar items, and digital subscriptions are taxable in over 30 states."
    ],
    "taxabilityMatrix": [
      {
        "item": "Apple App Store / Google Play Purchases",
        "treatment": "Facilitator Remitted",
        "explanation": "Apple/Google remit sales tax on developer's behalf in all marketplace states."
      },
      {
        "item": "Direct Stripe Web Billing for App Access",
        "treatment": "Developer Obligation",
        "explanation": "Developer is 100% responsible for state tax registration, calculation, and remittance."
      },
      {
        "item": "Cosmetic In-Game Items & Virtual Goods",
        "treatment": "Taxable Digital Good",
        "explanation": "Classified as digital personal property or software licenses in taxable jurisdictions."
      }
    ],
    "statutoryConsiderations": [
      "Marketplace facilitator statutes relieve developers of tax collection only for transactions processed through the marketplace checkout.",
      "Direct web checkouts generate independent economic nexus exposure that does not inherit marketplace facilitator protection.",
      "California considers electronically downloaded software without tangible media completely exempt from sales and use tax."
    ],
    "bestPractices": [
      "Separate app store revenue reporting from direct-to-consumer web billing volume.",
      "Monitor economic nexus thresholds on direct web sales channels.",
      "Register for sales tax permits in states where direct web volume exceeds statutory thresholds."
    ]
  },
  {
    "slug": "amazon-fba-sellers",
    "name": "Amazon FBA Sellers & Marketplace Nexus",
    "headline": "Amazon FBA Inventory Storage, Physical Nexus & Multi-State Compliance",
    "tagline": "Demystifying physical nexus created by Amazon FBA warehouses and multi-channel fulfillment.",
    "summary": "Amazon FBA stores seller inventory across dozens of fulfillment centers nationwide. Even if Amazon collects tax as a marketplace facilitator on Amazon.com, having inventory stored in a state establishes physical nexus for all other direct sales channels (Shopify, WooCommerce, wholesale).",
    "primaryRisk": "Failing to collect sales tax on non-Amazon sales channels (Shopify, wholesale) in states where Amazon holds your FBA inventory.",
    "keyNexusTriggers": [
      "FBA Warehouse Physical Nexus: Inventory stored in an Amazon fulfillment center creates physical nexus under state law regardless of sales volume.",
      "Multi-Channel Fulfillment (MCF): Shipping direct orders from Amazon warehouses creates physical and delivery nexus in destination states.",
      "Trailing Nexus: Many states enforce trailing nexus laws, keeping tax liability active for 12 months after inventory is removed."
    ],
    "taxabilityMatrix": [
      {
        "item": "Sales on Amazon.com",
        "treatment": "Amazon Collects & Remits",
        "explanation": "Protected by state Marketplace Facilitator statutes across all 45 sales tax states."
      },
      {
        "item": "Shopify Sales into States with FBA Inventory",
        "treatment": "Seller Must Collect",
        "explanation": "Physical presence created by FBA inventory obligates seller to register and collect on all direct sales."
      },
      {
        "item": "Inventory Transfers between Fulfillment Centers",
        "treatment": "Non-Taxable Movement",
        "explanation": "Subject to state documentation of consignment / bailment inventory tracking."
      }
    ],
    "statutoryConsiderations": [
      "Every major sales tax state maintains that consigning inventory in a third-party warehouse constitutes physical nexus.",
      "California CDTFA aggressively pursues out-of-state FBA sellers for past-due use tax on direct non-Amazon sales.",
      "Pennsylvania DOR issues formal assessment notices to sellers identified through Amazon warehouse records."
    ],
    "bestPractices": [
      "Pull the Amazon Daily Inventory History report to map all states where your stock has been held.",
      "Obtain sales tax permits in states where both FBA inventory and substantial direct web sales overlap.",
      "Use GlobalTaxNexus CSV audit tool to distinguish marketplace-protected revenue from direct liability."
    ]
  },
  {
    "slug": "shopify-merchants",
    "name": "Shopify Multi-Channel Merchants",
    "headline": "Shopify Multi-State Sales Tax Setup & Nexus Threshold Guide",
    "tagline": "Configuring Shopify Tax, managing economic nexus alerts, and handling multi-channel marketplace deductions.",
    "summary": "Shopify merchants selling across their own storefront, social channels, and marketplaces must configure accurate tax sourcing and keep track of when cumulative shipments trigger registration requirements.",
    "primaryRisk": "Relying on default Shopify tax settings without setting up state tax registrations, resulting in uncollected taxes owed directly to DORs.",
    "keyNexusTriggers": [
      "Crossing $100k or 200 Transactions: High-velocity Shopify stores trigger economic nexus across 10-25 states within their first year.",
      "Social Commerce Integration: Sales through Instagram / Facebook Shop or TikTok Shop may be classified under marketplace facilitator rules.",
      "3PL Warehouse Expansion: Utilizing third-party logistics (ShipBob, Deliverr) establishes immediate physical nexus in warehouse states."
    ],
    "taxabilityMatrix": [
      {
        "item": "Direct Shopify Storefront Orders",
        "treatment": "Seller Collects if Nexus Exists",
        "explanation": "Shopify does not collect tax on merchant's behalf; merchant must register and configure tax calculation."
      },
      {
        "item": "Integrated Marketplace Sales (eBay/Walmart)",
        "treatment": "Marketplace Remits",
        "explanation": "Tax is collected and remitted by the marketplace; sales must be deducted on state returns."
      },
      {
        "item": "Shipping & Delivery Fees",
        "treatment": "Destination-Rule Dependent",
        "explanation": "Automatically calculated by Shopify Tax based on destination state shipping taxability statutes."
      }
    ],
    "statutoryConsiderations": [
      "Shopify Tax provides calculation but does not register, prepare, or file sales tax returns with state revenue departments.",
      "Gross sales displayed on Shopify reports often include non-taxable marketplace sales that must be excluded when filing state tax returns.",
      "Local district taxes in California, New York, and Colorado require accurate rooftop ZIP+4 rate resolution."
    ],
    "bestPractices": [
      "Export order CSVs monthly into GlobalTaxNexus to verify exact economic nexus threshold percentages.",
      "Enable Shopify Tax enhanced address validation to minimize local jurisdiction miscalculations.",
      "Register for state seller permits before turning on sales tax collection in Shopify admin."
    ]
  },
  {
    "slug": "consulting-agencies",
    "name": "Consulting, Agencies & Professional Services",
    "headline": "Consulting, Creative Agencies & Professional Services Sales Tax Guide",
    "tagline": "Distinguishing exempt professional services from taxable digital marketing, data, and software deliverables.",
    "summary": "While traditional professional services (legal, accounting, management consulting) are generally exempt from state sales tax, digital marketing, web development, SEO data delivery, and automated reporting are increasingly scrutinized.",
    "primaryRisk": "Bundling taxable software access (e.g., custom dashboards, SaaS tools) with exempt consulting services, rendering the entire contract taxable.",
    "keyNexusTriggers": [
      "Remote Employees & Contractors: Employing remote creatives, developers, or account managers creates physical nexus in their home states.",
      "Software Deliverables: Handing over prewritten software code, digital templates, or website assets is taxable in several states.",
      "Information & Data Services: Providing market research, lead lists, or SEO auditing data is taxable in states like New York and Texas."
    ],
    "taxabilityMatrix": [
      {
        "item": "Pure Advisory & Strategy Consulting",
        "treatment": "Exempt Service",
        "explanation": "Non-taxable professional service in 48 states (Hawaii and New Mexico tax general services)."
      },
      {
        "item": "Custom Website Design & Coding",
        "treatment": "Taxable in ~15 States",
        "explanation": "Taxable if delivered as tangible media or deemed prewritten software creation under state definitions."
      },
      {
        "item": "Marketing Analytics & Data Reports",
        "treatment": "Taxable Information Service",
        "explanation": "Subject to sales tax in Texas (80% taxable) and New York (unless report is strictly personal/individual)."
      }
    ],
    "statutoryConsiderations": [
      "Hawaii General Excise Tax (GET 4%) and New Mexico Gross Receipts Tax (GRT 5%) tax virtually all professional services.",
      "New York Tax Law \u00a7 1105(c)(1) taxes the furnishing of information services unless the information is personal and individual to recipient.",
      "Unbundled invoicing: Separately itemizing exempt strategic consulting from taxable digital deliverables protects contracts from full taxability."
    ],
    "bestPractices": [
      "Always use separate line items for strategic labor vs. software licensing or digital deliverables.",
      "Do not include physical media (USB drives) when delivering design assets; deliver electronically.",
      "Monitor remote contractor locations to prevent unexpected physical payroll and sales tax nexus."
    ]
  },
  {
    "slug": "creator-economy",
    "name": "Content Creators, Patreon & Communities",
    "headline": "Content Creators, Memberships & Digital Community Sales Tax Guide",
    "tagline": "Navigating sales tax rules for Patreon, Substack, Discord memberships, and paid community tiers.",
    "summary": "Monetizing digital communities, creator subscriptions, exclusive videos, and paid newsletters crosses multiple sales tax jurisdictions, especially when tiers bundle physical merch with digital content.",
    "primaryRisk": "Failing to recognize that paid membership perks trigger digital goods taxability in 30+ states.",
    "keyNexusTriggers": [
      "Platform Marketplace Policies: Platforms like Patreon collect sales tax on taxable creator subscriptions in eligible US states.",
      "Independent Community Hosting: Running custom community platforms via direct Stripe checkout shifts full compliance to the creator.",
      "Merch Bundling: Offering physical T-shirts or stickers as membership tier rewards triggers tangible personal property tax rules."
    ],
    "taxabilityMatrix": [
      {
        "item": "Paid Newsletter Subscriptions",
        "treatment": "Exempt in Most States",
        "explanation": "Digital periodicals and news publications enjoy statutory exemptions in many jurisdictions."
      },
      {
        "item": "Exclusive Community Chat Access",
        "treatment": "Exempt Service",
        "explanation": "Treated as nontaxable communication or membership service in majority of states."
      },
      {
        "item": "Physical Merch Tier Rewards",
        "treatment": "Taxable Tangible Good",
        "explanation": "Subject to sales tax based on fair market value of merchandise shipped to subscriber."
      }
    ],
    "statutoryConsiderations": [
      "Patreon operates as a registered marketplace facilitator in states with digital goods laws, automatically collecting tax on eligible pledge tiers.",
      "Independent community creators using Stripe must register and collect sales tax directly once economic nexus thresholds are passed.",
      "UK and EU VAT rules mandate 20% VAT on digital memberships without any small-business threshold for non-resident creators."
    ],
    "bestPractices": [
      "Audit your direct member billing channels outside of managed marketplace platforms.",
      "Structure membership rewards to keep digital content unbundled from physical promotional merchandise.",
      "Verify international member distribution to comply with overseas digital VAT and GST requirements."
    ]
  },
  {
    "slug": "wholesale-resale",
    "name": "Wholesale & B2B Distribution",
    "headline": "Wholesale B2B Distribution & Resale Certificate Compliance Guide",
    "tagline": "Validating exemption certificates, preventing audit assessments, and managing multi-state distributor nexus.",
    "summary": "Wholesale distributors frequently sell millions of dollars in goods without collecting sales tax under the assumption that all B2B transactions are exempt. However, an invalid or missing resale certificate immediately converts the sale into a 100% taxable retail transaction under audit.",
    "primaryRisk": "Failing to collect and verify state-specific resale certificates prior to shipping, resulting in 100% tax liability assessed directly against distributor.",
    "keyNexusTriggers": [
      "Wholesale Dollar Thresholds: Many states include exempt wholesale sales in calculating whether a distributor has crossed economic nexus thresholds.",
      "Warehouse & Fleet Logistics: Operating distribution centers or employing delivery truck drivers creates permanent physical nexus.",
      "Drop-Ship Deliveries: Fulfilling drop-ship orders for out-of-state retailers requires collecting an exemption certificate valid in customer's state."
    ],
    "taxabilityMatrix": [
      {
        "item": "Sales with Valid In-State Resale Certificate",
        "treatment": "100% Tax-Exempt",
        "explanation": "Properly completed state certificate (or MTC uniform certificate) relieves distributor of collection duty."
      },
      {
        "item": "Sales with Missing or Expired Resale Certificate",
        "treatment": "Classified as 100% Taxable",
        "explanation": "State auditors disallow resale treatment; distributor is assessed full sales tax plus interest and penalties."
      },
      {
        "item": "Wholesale Freight & Inter-State Shipping",
        "treatment": "Exempt with Certificate",
        "explanation": "Exempt when underlying goods are verified wholesale resale transactions."
      }
    ],
    "statutoryConsiderations": [
      "Streamlined Sales Tax (SST) Certificate of Exemption is accepted by 24 member states.",
      "Multistate Tax Commission (MTC) Uniform Sales & Use Tax Resale Certificate is accepted by ~38 participating states.",
      "Ten non-conforming states (including CA, FL, MA, WA) enforce strict local certificate requirements and disallow generic out-of-state forms."
    ],
    "bestPractices": [
      "Implement mandatory digital certificate validation before releasing initial wholesale orders.",
      "Establish annual audit review cycles to renew expiring state resale certificates.",
      "Monitor gross wholesale volume state-by-state using automated nexus tracking to anticipate filing requirements."
    ]
  }
];
