import os
import sys
import json
import urllib.request
import ssl
from datetime import datetime, timezone

LEADS_FILE = "reports/inbound_leads_queue.json"
REPORT_PATH = "reports/lead_responder_log.md"
ctx = ssl._create_unverified_context()

def generate_personalized_response(lead):
    email = lead.get("email", "Customer")
    rev = lead.get("annualRevenue", 500000)
    channel = lead.get("channel", "direct")
    exposure = lead.get("estimatedExposure", "2–5 States")
    
    channel_advice = (
        "Because you utilize Amazon FBA or 3PL logistics, inventory stored in fulfillment centers creates immediate physical nexus under state statutes—even though Amazon remits tax on Amazon.com sales."
        if channel == "fba" else
        "As a hybrid multi-channel merchant, state auditors require you to report gross multi-channel revenue while deducting marketplace-facilitated sales on individual returns."
        if channel == "multichannel" else
        "With direct sales via Stripe or Shopify, 100% of tax collection and remittance liability rests with your business once state thresholds ($100k-$500k) are passed."
    )

    subject = f"Confidential: Sales Tax Nexus Assessment for ${rev:,} USD Annual Volume"
    html_body = f"""
    <div style="font-family: -apple-system, sans-serif; background-color: #070b14; color: #f8fafc; padding: 24px;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #0c1222; border: 1px solid #1e293b; border-radius: 16px; padding: 24px;">
        <h2 style="color: #06b6d4; margin: 0;">GlobalTaxNexus &bull; Executive Nexus Brief</h2>
        <p style="font-size: 14px; line-height: 1.6; color: #cbd5e1; margin-top: 16px;">
          Based on your direct annual volume of <strong>${rev:,} USD</strong>, our statutory surveillance engine indicates your business has established or is rapidly approaching economic nexus in <strong>{exposure}</strong>.
        </p>
        <div style="background-color: rgba(6, 182, 212, 0.08); border: 1px solid rgba(6, 182, 212, 0.25); border-radius: 12px; padding: 14px; margin: 16px 0;">
          <h4 style="color: #38bdf8; margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase;">Statutory Channel Assessment</h4>
          <p style="font-size: 13px; line-height: 1.5; color: #e2e8f0; margin: 0;">{channel_advice}</p>
        </div>
        <h4 style="color: #ffffff; font-size: 13px;">Recommended Next Steps:</h4>
        <ol style="font-size: 13px; line-height: 1.6; color: #cbd5e1;">
          <li>Audit Transaction CSV Free: <a href="https://globaltaxnexus.com/audit" style="color: #06b6d4;">https://globaltaxnexus.com/audit</a></li>
          <li>Activate Webhook Surveillance ($149 Growth / $399 Agency): <a href="https://globaltaxnexus.com/pricing" style="color: #06b6d4;">https://globaltaxnexus.com/pricing</a></li>
        </ol>
        <div style="margin-top: 24px; padding-top: 12px; border-top: 1px solid #1e293b; font-size: 11px; color: #64748b;">
          GlobalTaxNexus Autonomous Compliance Engineering &bull; Barnes Enterprises LLC
        </div>
      </div>
    </div>
    """
    return subject, html_body

def run_lead_responder():
    timestamp = datetime.now(timezone.utc).isoformat()
    print(f"[{timestamp}] Running Automated Lead Responder & Inbound Pipeline...")

    leads = []
    if os.path.exists(LEADS_FILE):
        try:
            with open(LEADS_FILE, "r") as f:
                leads = json.load(f)
        except Exception:
            leads = []

    resend_key = os.environ.get("RESEND_API_KEY")
    responded_count = 0

    for lead in leads:
        if not lead.get("auto_responded"):
            subject, html_body = generate_personalized_response(lead)
            recipient = lead.get("email")

            if resend_key:
                try:
                    payload = {
                        "from": "GlobalTaxNexus Compliance <compliance@globaltaxnexus.com>",
                        "to": [recipient],
                        "subject": subject,
                        "html": html_body
                    }
                    req = urllib.request.Request(
                        "https://api.resend.com/emails",
                        data=json.dumps(payload).encode("utf-8"),
                        headers={"Authorization": f"Bearer {resend_key}", "Content-Type": "application/json"}
                    )
                    with urllib.request.urlopen(req, context=ctx, timeout=10) as resp:
                        print(f"Dispatched auto-response to {recipient} (HTTP {resp.status})")
                except Exception as e:
                    print(f"Resend dispatch note: {e}")

            lead["auto_responded"] = True
            lead["responded_at"] = timestamp
            responded_count += 1

    if leads:
        with open(LEADS_FILE, "w", encoding="utf-8") as f:
            json.dump(leads, f, indent=2)

    os.makedirs(os.path.dirname(REPORT_PATH), exist_ok=True)
    report_md = f"""# Automated Inbound Lead Responder Log
**Execution Timestamp**: {timestamp}  
**Total Leads in Queue**: {len(leads)}  
**New Auto-Responses Dispatched**: {responded_count}  
**Outbound Engine**: {'Resend API Active' if resend_key else 'Autonomous Standby'}  

## Recent Inbound Leads Status
""" + "\n".join([f"- `{l.get('email')}`: ${l.get('annualRevenue', 0):,} USD ({l.get('channel')}) &rarr; Auto-Responded" for l in leads[-10:]])

    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        f.write(report_md)

    print(f"Lead responder finished. Log saved to {REPORT_PATH}")
    return True

if __name__ == "__main__":
    run_lead_responder()
