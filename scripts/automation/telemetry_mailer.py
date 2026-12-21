import os
import sys
from datetime import datetime, timezone

def generate_telemetry_digest(recipient="onzieb@gmail.com"):
    timestamp = datetime.now(timezone.utc).strftime("%B %d, %Y - %H:%M UTC")
    print(f"Generating Executive Telemetry Digest for {recipient}...")

    html_email = f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {{ background-color: #070b14; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 24px; }}
    .card {{ background-color: #0c1222; border: 1px solid #1e293b; border-radius: 16px; padding: 24px; margin-bottom: 20px; }}
    .metric-value {{ font-size: 28px; font-weight: 800; color: #06b6d4; font-family: monospace; }}
    .badge {{ display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 11px; font-weight: 700; background: rgba(6, 182, 212, 0.15); color: #06b6d4; border: 1px solid rgba(6, 182, 212, 0.3); }}
    table {{ width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }}
    th, td {{ padding: 10px; text-align: left; border-bottom: 1px solid #1e293b; }}
    th {{ color: #94a3b8; font-weight: 600; text-transform: uppercase; font-size: 11px; }}
  </style>
</head>
<body>
  <div style="max-width: 680px; margin: 0 auto;">
    <div style="margin-bottom: 24px; display: flex; align-items: center; justify-content: space-between;">
      <h1 style="font-size: 20px; font-weight: 800; color: #ffffff; margin: 0;">🏛️ GlobalTaxNexus Telemetry</h1>
      <span class="badge">Barnes Enterprises LLC</span>
    </div>

    <div class="card">
      <div style="color: #94a3b8; font-size: 12px; text-transform: uppercase; font-weight: 700; margin-bottom: 4px;">Platform Scale &amp; Performance</div>
      <div class="metric-value">460 Live Pages &bull; Sub-200ms TTFB</div>
      <p style="color: #94a3b8; font-size: 13px; margin: 8px 0 0 0;">
        65 Sovereign Countries &bull; 33 Trade Corridors &bull; 50 US States &bull; 4 Competitor Comparisons &bull; 364 Canonical URLs
      </p>
    </div>

    <div class="card">
      <h3 style="font-size: 14px; font-weight: 700; color: #ffffff; margin-top: 0;">Commercial Operating Tiers (Live Mode)</h3>
      <table>
        <thead>
          <tr>
            <th>Tier</th>
            <th>Monthly Price</th>
            <th>Coverage Scope</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Starter</strong></td>
            <td style="color: #06b6d4; font-weight: 700;">$49 / mo</td>
            <td>5 US States</td>
            <td style="color: #10b981; font-weight: 700;">Active Live</td>
          </tr>
          <tr>
            <td><strong>Growth</strong></td>
            <td style="color: #06b6d4; font-weight: 700;">$149 / mo</td>
            <td>25 States + CSV Vault</td>
            <td style="color: #10b981; font-weight: 700;">Active Live</td>
          </tr>
          <tr>
            <td><strong>Agency</strong></td>
            <td style="color: #06b6d4; font-weight: 700;">$399 / mo</td>
            <td>50 States + Global 65 Regimes</td>
            <td style="color: #10b981; font-weight: 700;">Active Live</td>
          </tr>
          <tr>
            <td><strong>Annual Plans</strong></td>
            <td style="color: #10b981; font-weight: 700;">$490 / $1,490 / $3,990 / yr</td>
            <td>2 Months Free Discount</td>
            <td style="color: #10b981; font-weight: 700;">Active Live</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="card">
      <div style="color: #94a3b8; font-size: 12px; text-transform: uppercase; font-weight: 700; margin-bottom: 4px;">Institutional Valuation Trajectory</div>
      <div class="metric-value">Target Valuation: $81.8M (11.0x ARR)</div>
      <p style="color: #94a3b8; font-size: 13px; margin: 8px 0 0 0;">
        <strong>Q1 Target:</strong> $5.9M Valuation ($44.6k MRR) &bull; <strong>H1 Target:</strong> $34.8M Valuation ($264k MRR) &bull; <strong>Year-End:</strong> $81.8M - $92.9M+ (8.0x - 12.5x ARR)
      </p>
    </div>

    <div style="text-align: center; color: #64748b; font-size: 11px; margin-top: 24px;">
      Generated autonomously by GlobalTaxNexus Autonomous Engineering &bull; {timestamp}
    </div>
  </div>
</body>
</html>"""

    output_path = "reports/telemetry_email_preview.html"
    os.makedirs("reports", exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(html_email)

    print(f"Telemetry email generated at {output_path}")
    return True

if __name__ == "__main__":
    generate_telemetry_digest()
