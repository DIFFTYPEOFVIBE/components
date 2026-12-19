export interface PlanTier {
  id: 'starter' | 'growth' | 'agency';
  name: string;
  price: number;
  jurisdictionCap: string;
  checksCap: string;
  description: string;
  popular?: boolean;
  features: string[];
}

export const PLANS: PlanTier[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: 49,
    jurisdictionCap: '5 Monitored States',
    checksCap: '1,000 Rule Checks / Mo',
    description: 'Essential economic nexus surveillance for emerging merchants and early-stage SaaS.',
    features: [
      'Up to 5 monitored US jurisdictions',
      '1,000 automated statutory rule checks / month',
      'Real-time threshold percentage calculation',
      'Stripe subscription entitlement ledger sync',
      'Email alerts when reaching 80% of nexus',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: 149,
    jurisdictionCap: '25 Monitored States',
    checksCap: '10,000 Rule Checks / Mo',
    description: 'Full multi-state surveillance and automated audit defense for high-velocity merchants.',
    popular: true,
    features: [
      'Up to 25 monitored US jurisdictions',
      '10,000 automated statutory rule checks / month',
      'Everything in Starter',
      'Instant CSV audit vault export (402/403 gated)',
      'Real-time Slack & webhook notifications',
      'Marketplace facilitator exclusion calculations',
    ],
  },
  {
    id: 'agency',
    name: 'Agency / Enterprise',
    price: 399,
    jurisdictionCap: 'All 50 States + Global VAT/GST',
    checksCap: '100,000 Rule Checks / Mo',
    description: 'Comprehensive nationwide and cross-border nexus coverage with multi-entity support.',
    features: [
      'All 50 US states + 48 international VAT/GST regimes',
      '100,000 automated statutory rule checks / month',
      'Everything in Growth',
      'Multi-entity & multi-currency surveillance',
      'Priority dedicated webhook replay ledger',
      'Dedicated compliance engineer review',
    ],
  },
];
