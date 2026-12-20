import { NextResponse, type NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, annualRevenue, channel, estimatedExposure, source } = body;

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
    }

    console.log('[New Qualified Compliance Lead]', {
      email,
      annualRevenue,
      channel,
      estimatedExposure,
      source: source || 'sxo_estimator',
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      message: 'Lead received and queued for audit package generation',
    });
  } catch (err: unknown) {
    console.error('[Leads API Error]', err);
    return NextResponse.json({ error: 'Failed to process lead' }, { status: 500 });
  }
}
