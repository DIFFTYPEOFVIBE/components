import { NextResponse, type NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, annualRevenue, channel, estimatedExposure, source } = body;

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
    }

    const revFormatted = (annualRevenue || 500000).toLocaleString();
    const isHighTicket = (annualRevenue || 0) >= 500000;

    console.log('[New Qualified Compliance Lead]', {
      email,
      annualRevenue,
      channel,
      estimatedExposure,
      isHighTicket,
      source: source || 'sxo_estimator',
      timestamp: new Date().toISOString(),
    });

    // 1. Instant Automated Email Response via Resend if API key is provided
    const resendKey = process.env.RESEND_API_KEY;
    let autoResponded = false;

    if (resendKey) {
      try {
        const channelAdvice =
          channel === 'fba'
            ? 'Because you utilize Amazon FBA or 3PL logistics, inventory stored in fulfillment centers creates immediate physical nexus under state law—even though Amazon remits tax on Amazon.com sales.'
            : channel === 'multichannel'
            ? 'As a hybrid multi-channel merchant, state auditors require you to report gross multi-channel revenue while deducting marketplace-facilitated sales on individual returns.'
            : 'With direct sales via Stripe or Shopify, 100% of tax collection and remittance liability rests with your business once state thresholds ($100k-$500k) are passed.';

        const emailHtml = `
          <div style="font-family: -apple-system, sans-serif; background-color: #070b14; color: #f8fafc; padding: 24px;">
            <div style="max-width: 600px; margin: 0 auto; background-color: #0c1222; border: 1px solid #1e293b; border-radius: 16px; padding: 24px;">
              <h2 style="color: #06b6d4; margin: 0;">GlobalTaxNexus &bull; Executive Nexus Brief</h2>
              <p style="font-size: 14px; line-height: 1.6; color: #cbd5e1; margin-top: 16px;">
                Based on your direct annual volume of <strong>$${revFormatted} USD</strong>, our statutory surveillance engine indicates your business has established or is rapidly approaching economic nexus in <strong>${estimatedExposure || '2–5 States'}</strong>.
              </p>
              <div style="background-color: rgba(6, 182, 212, 0.08); border: 1px solid rgba(6, 182, 212, 0.25); border-radius: 12px; padding: 14px; margin: 16px 0;">
                <h4 style="color: #38bdf8; margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase;">Statutory Assessment</h4>
                <p style="font-size: 13px; line-height: 1.5; color: #e2e8f0; margin: 0;">${channelAdvice}</p>
              </div>
              <h4 style="color: #ffffff; font-size: 13px;">Recommended Next Steps:</h4>
              <ol style="font-size: 13px; line-height: 1.6; color: #cbd5e1;">
                <li>Audit Transaction CSV Free: <a href="https://globaltaxnexus.com/audit" style="color: #06b6d4;">https://globaltaxnexus.com/audit</a></li>
                <li>Activate Automated Webhook Surveillance ($149 Growth / $399 Agency): <a href="https://globaltaxnexus.com/pricing" style="color: #06b6d4;">https://globaltaxnexus.com/pricing</a></li>
              </ol>
              <div style="margin-top: 24px; padding-top: 12px; border-top: 1px solid #1e293b; font-size: 11px; color: #64748b;">
                GlobalTaxNexus Autonomous Compliance Engineering &bull; Barnes Enterprises LLC
              </div>
            </div>
          </div>
        `;

        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'GlobalTaxNexus Compliance <compliance@globaltaxnexus.com>',
            to: [email],
            subject: `Confidential: Sales Tax Nexus Assessment for $${revFormatted} USD Annual Volume`,
            html: emailHtml,
          }),
        });

        autoResponded = true;
      } catch (e) {
        console.warn('[Auto-Responder Dispatch Note]', e);
      }
    }

    return NextResponse.json({
      success: true,
      autoResponded,
      isHighTicket,
      message: 'Lead received and automated executive audit brief dispatched',
    });
  } catch (err: unknown) {
    console.error('[Leads API Error]', err);
    return NextResponse.json({ error: 'Failed to process lead' }, { status: 500 });
  }
}

