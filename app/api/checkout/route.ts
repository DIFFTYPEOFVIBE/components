import { NextResponse, type NextRequest } from 'next/server';

const LIVE_STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';

const STRIPE_PRICES: Record<string, string> = {
  starter:
    process.env.STRIPE_PRICE_STARTER || 'price_1Uony1IAW9l3ogyhao9XR21o', // $49/mo
  growth:
    process.env.STRIPE_PRICE_GROWTH || 'price_1UonyFIAW9l3ogyhbX8Ah3eL', // $149/mo
  agency:
    process.env.STRIPE_PRICE_AGENCY || process.env.STRIPE_PRICE_SCALE || 'price_1UonyTIAW9l3ogyhdnjEwVNq', // $399/mo
  scale:
    process.env.STRIPE_PRICE_SCALE || process.env.STRIPE_PRICE_AGENCY || 'price_1UonyTIAW9l3ogyhdnjEwVNq',
  starter_annual:
    process.env.STRIPE_PRICE_STARTER_ANNUAL || 'price_1UouaLIAW9l3ogyhBPhCKPFI', // $490/yr
  growth_annual:
    process.env.STRIPE_PRICE_GROWTH_ANNUAL || 'price_1Uoub2IAW9l3ogyhOjQII6E0', // $1,490/yr
  agency_annual:
    process.env.STRIPE_PRICE_AGENCY_ANNUAL || 'price_1Uoub2IAW9l3ogyhUBzV6IFe', // $3,990/yr
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const billing = (body.billing || 'monthly').toLowerCase();
    const tierRaw = (body.tier || 'starter').toLowerCase();
    const tierKey = billing === 'annual' ? `${tierRaw}_annual` : tierRaw;
    const priceId = STRIPE_PRICES[tierKey] || STRIPE_PRICES[tierRaw];

    if (!priceId) {
      return NextResponse.json(
        { error: 'Invalid subscription tier selected' },
        { status: 400 }
      );
    }

    const origin =
      req.headers.get('origin') ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      'https://globaltaxnexus.com';

    const tenantId = body.tenant_id || 'self-serve-customer';
    const successUrl = `${origin}/settings/billing?tenant_id=${tenantId}&checkout=success`;
    const cancelUrl = `${origin}/pricing?tenant_id=${tenantId}&checkout=cancelled`;

    // Direct Stripe API call for maximum reliability & zero dependency bloat
    const params = new URLSearchParams();
    params.append('mode', 'subscription');
    params.append('line_items[0][price]', priceId);
    params.append('line_items[0][quantity]', '1');
    params.append('success_url', successUrl);
    params.append('cancel_url', cancelUrl);
    params.append('client_reference_id', tenantId);
    params.append('metadata[tier]', tier);
    params.append('metadata[tenant_id]', tenantId);

    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${LIVE_STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    const session = await stripeRes.json();

    if (!stripeRes.ok || !session.url) {
      console.error('[Stripe API Error]', session);
      return NextResponse.json(
        { error: session.error?.message || 'Failed to initialize Stripe Checkout' },
        { status: stripeRes.status }
      );
    }

    return NextResponse.json({
      checkout_url: session.url,
      session_id: session.id,
      livemode: session.livemode,
    });
  } catch (err: unknown) {
    console.error('[Checkout Route Error]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
