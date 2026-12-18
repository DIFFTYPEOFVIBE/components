export interface PlanTier {
  id: 'starter' | 'growth' | 'scale';
  name: string;
  price: number;
  mrrCap: string;
  description: string;
  popular?: boolean;
  features: string[];
}

export const PLANS: PlanTier[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: 99,
    mrrCap: 'Up to $25k tracked MRR',
    description: 'Essential involuntary churn prevention & basic usage decay alerts for early-stage SaaS.',
    features: [
      'Up to 1,000 tracked subscribers',
      'Stripe Connect real-time billing sync',
      'Automated pre-expiry card update emails',
      '14-day Silent Churn detection',
      'Up to 50,000 SDK events / month',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: 249,
    mrrCap: 'Up to $100k tracked MRR',
    description: 'Full dual-signal autonomous retention & expansion engine for scaling PLG teams.',
    popular: true,
    features: [
      'Up to 5,000 tracked subscribers',
      'Everything in Starter',
      'Autonomous Silent Churn check-in sequences',
      '90%+ Quota/Seat Expansion upgrade nudges',
      'Real-time Slack alerts for high-MRR risks',
      'Up to 500,000 SDK events / month',
    ],
  },
  {
    id: 'scale',
    name: 'Scale',
    price: 499,
    mrrCap: 'Up to $250k+ tracked MRR',
    description: 'High-throughput telemetry, custom outbound webhooks, and priority processing.',
    features: [
      'Unlimited tracked subscribers',
      'Everything in Growth',
      'Signed outbound webhooks for custom CRM/in-app flows',
      'Multi-seat team access & audit logs',
      'Up to 2,500,000 SDK events / month',
      'Priority Celery worker queue & dedicated support',
    ],
  },
];
