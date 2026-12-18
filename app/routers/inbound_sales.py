"""
Autonomous Inbound SaaS Founder Sales Closer Engine.
Barnes Enterprises LLC — Churn Intercept (churnintercept.com).
Receives inbound founder replies from Resend webhooks, classifies intent via rule-based AI heuristics,
generates personalized consultative closing replies signed by Onzie Barnes, handles opt-outs,
and updates the autonomous sales pipeline.
"""
import os
import re
import json
import logging
from datetime import datetime, timezone
from typing import Dict, Any, Optional, List
from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA_DIR = os.path.join(ROOT_DIR, "data", "outreach")
REPORTS_DIR = os.path.join(ROOT_DIR, "public", "reports")
OPTOUTS_FILE = os.path.join(DATA_DIR, "saas_optouts.json")
PIPELINE_MD = os.path.join(REPORTS_DIR, "inbound_sales_pipeline.md")
PIPELINE_JSON = os.path.join(REPORTS_DIR, "inbound_sales_pipeline.json")
APP_BASE_URL = os.getenv("APP_BASE_URL", "https://churnintercept.com").rstrip("/")
CAL_URL = os.getenv("CAL_URL", "https://churnintercept.com/contact")

logger = logging.getLogger("inbound_sales")

router = APIRouter(prefix="/api/v1/sales", tags=["Inbound Sales Closer"])


class InboundEmailWebhook(BaseModel):
    from_email: str
    from_name: Optional[str] = None
    subject: str
    text: str
    html: Optional[str] = None


def load_optouts() -> List[str]:
    if not os.path.exists(OPTOUTS_FILE):
        return []
    try:
        with open(OPTOUTS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return []


def save_optout(email: str, domain: str) -> None:
    os.makedirs(DATA_DIR, exist_ok=True)
    optouts = load_optouts()
    for item in [email.lower().strip(), domain.lower().strip()]:
        if item and item not in optouts:
            optouts.append(item)
    with open(OPTOUTS_FILE, "w", encoding="utf-8") as f:
        json.dump(optouts, f, indent=2)


def classify_founder_intent(text: str, subject: str) -> str:
    combined = f"{subject} {text}".lower()

    # 1. Unsubscribe / Opt-out
    if any(k in combined for k in ["unsubscribe", "remove me", "stop emailing", "opt out", "not interested", "take me off", "leave me alone", "spam"]):
        return "OPT_OUT"

    # 2. Security & Compliance (SOC-2, PCI DSS, token safety)
    if any(k in combined for k in ["soc2", "soc 2", "pci", "security", "store card", "credentials", "compliance", "gdpr", "data privacy", "permissions"]):
        return "SECURITY_COMPLIANCE"

    # 3. Pricing & ROI / Cost
    if any(k in combined for k in ["price", "pricing", "how much", "cost", "tier", "subscription fee", "contract", "rates"]):
        return "PRICING_ROI"

    # 4. High Interest / Onboarding / How it works
    if any(k in combined for k in ["how does it work", "interested", "tell me more", "send link", "walk me through", "demo", "setup", "integrate", "yes", "sounds good", "ready"]):
        return "INTEREST_GENERAL"

    # 5. Default Consultation
    return "CUSTOM_CONSULT"



def synthesize_closing_response(intent: str, from_name: Optional[str], from_email: str, company_name: str) -> Dict[str, str]:
    first_name = from_name.split()[0] if from_name and " " in from_name else (from_name or "there")

    if intent == "OPT_OUT":
        subject = f"Re: You've been unsubscribed from Churn Intercept"
        body = f"""<p>Hi {first_name},</p>
<p>Understood completely. You and {company_name} have been permanently removed from our outreach queue with zero further follow-ups.</p>
<p>Wishing you and your team continued success.</p>
<p>Best regards,<br>
<strong>Onzie Barnes</strong><br>
Founder &amp; Principal Architect &bull; Churn Intercept</p>"""
        return {"subject": subject, "body_html": body, "action": "SUPPRESS"}

    elif intent == "SECURITY_COMPLIANCE":
        subject = f"Re: Security & Compliance Architecture — Churn Intercept"
        body = f"""<p>Hi {first_name},</p>
<p>Great question regarding security. When connecting to {company_name}'s Stripe account, we adhere to strict <strong>PCI DSS Level 1</strong> standards:</p>
<div style="background-color: #0f172a; padding: 14px 18px; border-left: 4px solid #6366f1; border-radius: 6px; margin: 14px 0; color: #f8fafc;">
  <p style="margin: 0 0 6px 0; font-weight: bold; color: #a5b4fc;">🛡️ Enterprise Security Posture:</p>
  <ul style="margin: 0; padding-left: 18px; color: #cbd5e1; font-size: 13px; line-height: 1.6;">
    <li><strong>Zero Cardholder Data Storage:</strong> We NEVER store primary account numbers (PAN), CVVs, or bank secrets on our servers.</li>
    <li><strong>Restricted Stripe OAuth:</strong> Integration uses restricted webhook scopes and OAuth2 tokens that can be revoked in 1-click inside your Stripe Dashboard.</li>
    <li><strong>Issuing Bank Clearing Window Retries:</strong> Retries are coordinated during clearing windows rather than brute-force attempts, keeping dispute ratios minimal.</li>
  </ul>
</div>
<p>You can activate your 14-day zero-risk audit securely here: <a href="{APP_BASE_URL}/onboarding" style="color: #6366f1; font-weight: bold;">churnintercept.com/onboarding</a>.</p>
<p>Let me know if you would like me to review your setup personally.</p>
<p>Best,<br>
<strong>Onzie Barnes</strong><br>
Founder, Churn Intercept</p>"""
        return {"subject": subject, "body_html": body, "action": "REPLY_SECURITY"}

    elif intent == "PRICING_ROI":
        subject = f"Re: Transparent Pricing & Guaranteed ROI for {company_name}"
        body = f"""<p>Hi {first_name},</p>
<p>Our pricing is designed to deliver a guaranteed <strong>10x+ ROI</strong> in the first 30 days:</p>
<div style="background-color: #0f172a; padding: 14px 18px; border-left: 4px solid #10b981; border-radius: 6px; margin: 14px 0; color: #f8fafc;">
  <p style="margin: 0 0 6px 0; font-weight: bold; color: #34d399;">💎 Transparent Pricing Tiers:</p>
  <ul style="margin: 0; padding-left: 18px; color: #cbd5e1; font-size: 13px; line-height: 1.6;">
    <li><strong>Starter ($99/mo):</strong> Up to 1,000 active subscribers &amp; 50k monthly events.</li>
    <li><strong>Growth ($249/mo):</strong> Up to 5,000 subscribers, ML banking clearing retries &amp; pre-dunning card updater.</li>
    <li><strong>Scale ($499/mo):</strong> Unlimited volume, custom dunning webhooks, and dedicated SLA.</li>
  </ul>
</div>
<p>For SaaS businesses at {company_name}'s scale, recovering just <strong>1 or 2 failed renewals</strong> covers the entire subscription for the month.</p>
<p>You can start with a <strong>14-day zero-risk trial</strong> (no upfront charge): <a href="{APP_BASE_URL}/onboarding" style="color: #10b981; font-weight: bold;">churnintercept.com/onboarding</a>.</p>
<p>Best,<br>
<strong>Onzie Barnes</strong><br>
Founder, Churn Intercept</p>"""
        return {"subject": subject, "body_html": body, "action": "REPLY_PRICING"}

    elif intent == "INTEREST_GENERAL":
        subject = f"Re: Activating 14-Day Stripe Recovery for {company_name}"
        body = f"""<p>Hi {first_name},</p>
<p>Thrilled to connect! The entire integration takes under <strong>60 seconds</strong>:</p>
<ol style="color: #334155; font-size: 13px; line-height: 1.6;">
  <li>Click <a href="{APP_BASE_URL}/onboarding" style="color: #4f46e5; font-weight: bold;">churnintercept.com/onboarding</a>.</li>
  <li>Authenticate your Stripe account via standard OAuth (read-only billing &amp; webhooks).</li>
  <li>Our ML retry heuristics immediately ingest failed invoice signals and schedule optimal recovery windows.</li>
</ol>
<p>You get a <strong>14-day zero-risk trial</strong> to see exactly how much MRR is salvaged before deciding to keep it active.</p>
<p>If you'd like a 10-minute walkthrough first, pick any time on my calendar: <a href="{CAL_URL}">Book 10-Min Briefing with Onzie</a>.</p>
<p>Looking forward to protecting {company_name}'s revenue!</p>
<p>Best,<br>
<strong>Onzie Barnes</strong><br>
Founder &amp; Principal Architect &bull; Churn Intercept</p>"""
        return {"subject": subject, "body_html": body, "action": "REPLY_CLOSE"}

    else:
        # Custom Consult
        subject = f"Re: Involuntary Churn Recovery for {company_name}"
        body = f"""<p>Hi {first_name},</p>
<p>Thanks for getting back to me! I reviewed {company_name}'s business model and our automated retry engine is built specifically for your type of recurring customer billing.</p>
<p>You can connect your Stripe account in 60 seconds with our 14-day zero-risk trial: <a href="{APP_BASE_URL}/onboarding" style="color: #4f46e5; font-weight: bold;">churnintercept.com/onboarding</a>.</p>
<p>Alternatively, reply with any specific questions you have about your current decline rates, and I'll analyze them for you personally.</p>
<p>Best,<br>
<strong>Onzie Barnes</strong><br>
Founder, Churn Intercept</p>"""
        return {"subject": subject, "body_html": body, "action": "REPLY_CONSULT"}


def log_inbound_deal(record: Dict[str, Any]) -> None:
    os.makedirs(REPORTS_DIR, exist_ok=True)
    pipeline = []
    if os.path.exists(PIPELINE_JSON):
        try:
            with open(PIPELINE_JSON, "r", encoding="utf-8") as f:
                pipeline = json.load(f)
        except Exception:
            pipeline = []

    pipeline.insert(0, record)
    with open(PIPELINE_JSON, "w", encoding="utf-8") as f:
        json.dump(pipeline[:100], f, indent=2)

    # Write Markdown Scorecard
    md_rows = ""
    for p in pipeline[:20]:
        md_rows += f"| {p.get('timestamp', '')[:16]} | **{p.get('email', '')}** | {p.get('company', '')} | `{p.get('intent', '')}` | 🟢 {p.get('action', '')} |\n"

    md_content = f"""# 🎯 Autonomous Inbound SaaS Sales Pipeline
**Platform:** [Churn Intercept (churnintercept.com)](https://churnintercept.com)  
**Last Updated:** {datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")}  
**Total Inbound Inquiries Triaged:** {len(pipeline)}

| Timestamp | Lead Email | Company / Domain | Classified Intent | Automated Action |
| :--- | :--- | :--- | :--- | :--- |
{md_rows}
"""
    with open(PIPELINE_MD, "w", encoding="utf-8") as f:
        f.write(md_content)


def process_inbound_lead(from_email: str, from_name: Optional[str], subject: str, body_text: str, dry_run: bool = False) -> Dict[str, Any]:
    from app.email_nurturing import send_resend_email
    now_str = datetime.now(timezone.utc).isoformat()

    # Extract company domain
    domain = from_email.split("@")[-1].lower() if "@" in from_email else ""
    company_name = domain.split(".")[0].title() if domain else "your company"

    intent = classify_founder_intent(body_text, subject)
    response_data = synthesize_closing_response(intent, from_name, from_email, company_name)

    if intent == "OPT_OUT":
        save_optout(from_email, domain)
        logger.info(f"Suppressed {from_email} / {domain} from outbound directory.")

    # Dispatch email response via Resend
    email_result = {"status": "dry_run"}
    if not dry_run:
        try:
            email_result = send_resend_email(
                to_email=from_email,
                subject=response_data["subject"],
                body_html=response_data["body_html"],
                sender_name="Onzie Barnes <founder@thebarnesenterprises.com>"
            )
        except Exception as e:
            logger.error(f"Failed to dispatch closing email to {from_email}: {e}")
            email_result = {"status": "error", "error": str(e)}

    deal_record = {
        "timestamp": now_str,
        "email": from_email,
        "name": from_name or "",
        "domain": domain,
        "company": company_name,
        "subject": subject,
        "intent": intent,
        "action": response_data["action"],
        "dispatched": email_result.get("status") in ["success", "simulated", "dry_run"],
    }
    log_inbound_deal(deal_record)
    return deal_record


@router.post("/inbound-webhook")
async def handle_inbound_email(payload: InboundEmailWebhook, background_tasks: BackgroundTasks):
    """
    Receives incoming founder emails from Resend inbound webhook or automated proxy.
    Automatically classifies intent and dispatches high-converting closing response.
    """
    record = process_inbound_lead(
        from_email=payload.from_email,
        from_name=payload.from_name,
        subject=payload.subject,
        body_text=payload.text,
        dry_run=False
    )
    return {
        "status": "PROCESSED",
        "intent": record["intent"],
        "action": record["action"],
        "lead": record["email"]
    }


@router.get("/pipeline")
async def get_sales_pipeline():
    """Retrieve recent inbound sales triage telemetry."""
    if os.path.exists(PIPELINE_JSON):
        with open(PIPELINE_JSON, "r", encoding="utf-8") as f:
            return json.load(f)
    return []
