import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Churn Intercept | Autonomous Revenue & Churn Intelligence';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          background: 'linear-gradient(to bottom right, #020617, #0f172a, #1e1b4b)',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'sans-serif',
          color: '#f8fafc',
          padding: '60px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            marginBottom: '24px',
            background: 'rgba(99, 102, 241, 0.15)',
            border: '1px solid rgba(129, 140, 248, 0.3)',
            borderRadius: '9999px',
            padding: '12px 28px',
          }}
        >
          <span style={{ fontSize: '24px', color: '#818cf8', fontWeight: 700 }}>
            🛡️ Churn Intercept
          </span>
          <span style={{ fontSize: '18px', color: '#94a3b8' }}>
            Autonomous Revenue Defense
          </span>
        </div>

        <h1
          style={{
            fontSize: '64px',
            fontWeight: 800,
            textAlign: 'center',
            lineHeight: 1.15,
            maxWidth: '1000px',
            margin: '0 0 20px 0',
            letterSpacing: '-0.03em',
            background: 'linear-gradient(to right, #ffffff, #cbd5e1)',
            backgroundClip: 'text',
            color: 'transparent',
          }}
        >
          Autonomous Revenue & Churn Intelligence
        </h1>

        <p
          style={{
            fontSize: '28px',
            color: '#94a3b8',
            textAlign: 'center',
            maxWidth: '850px',
            lineHeight: 1.4,
            margin: 0,
          }}
        >
          Intercept failed credit card renewals, corporate spending caps, and involuntary churn across 66 sovereign markets on Stripe.
        </p>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '32px',
            marginTop: '40px',
            fontSize: '18px',
            color: '#818cf8',
            fontWeight: 600,
          }}
        >
          <span>⚡ Sub-10s SEPA & ACH Fallbacks</span>
          <span>•</span>
          <span>🌍 66 Sovereign Clusters</span>
          <span>•</span>
          <span>📈 96%+ Recovered ARR</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
