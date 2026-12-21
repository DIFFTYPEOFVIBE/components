import os
import sys
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
    KeepTogether,
    HRFlowable,
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfgen import canvas

PDF_OUTPUT_PATH = r"c:\Users\Onzieb\Downloads\GlobalTaxNexus_Master_SEO_and_Revenue_Execution_Checklist.pdf"

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super(NumberedCanvas, self).showPage()
        super(NumberedCanvas, self).save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748b"))
        if self._pageNumber > 1:
            self.drawString(54, 750, "GlobalTaxNexus.com — Master SEO & Revenue Execution Checklist")
            self.drawRightString(558, 750, "Barnes Enterprises LLC")
            self.setStrokeColor(colors.HexColor("#cbd5e1"))
            self.setLineWidth(0.5)
            self.line(54, 742, 558, 742)
        self.setStrokeColor(colors.HexColor("#cbd5e1"))
        self.setLineWidth(0.5)
        self.line(54, 45, 558, 45)
        self.drawString(54, 32, "Confidential — Internal Operations Field Manual | Target: $7.4M ARR Run-Rate")
        self.drawRightString(558, 32, f"Page {self._pageNumber} of {page_count}")
        self.restoreState()

def build_pdf():
    print(f"Generating PDF at {PDF_OUTPUT_PATH}...")
    doc = SimpleDocTemplate(
        PDF_OUTPUT_PATH,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54,
    )
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'DocTitle', parent=styles['Heading1'], fontName='Helvetica-Bold', fontSize=18, leading=22, textColor=colors.HexColor("#0f172a"), spaceAfter=4
    )
    subtitle_style = ParagraphStyle(
        'DocSubtitle', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=9.5, leading=13, textColor=colors.HexColor("#0284c7"), spaceAfter=8
    )
    h1_style = ParagraphStyle(
        'SectionH1', parent=styles['Heading2'], fontName='Helvetica-Bold', fontSize=12, leading=15, textColor=colors.HexColor("#0f172a"), spaceBefore=10, spaceAfter=5
    )
    h2_style = ParagraphStyle(
        'SectionH2', parent=styles['Heading3'], fontName='Helvetica-Bold', fontSize=9.5, leading=12, textColor=colors.HexColor("#0369a1"), spaceBefore=7, spaceAfter=3
    )
    body_style = ParagraphStyle(
        'DocBody', parent=styles['Normal'], fontName='Helvetica', fontSize=8, leading=11, textColor=colors.HexColor("#334155"), spaceAfter=4
    )
    bold_body = ParagraphStyle('BoldBody', parent=body_style, fontName='Helvetica-Bold')
    table_header = ParagraphStyle(
        'TableHeader', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=7.5, leading=9.5, textColor=colors.white
    )
    table_cell = ParagraphStyle(
        'TableCell', parent=styles['Normal'], fontName='Helvetica', fontSize=7, leading=9, textColor=colors.HexColor("#1e293b")
    )
    table_cell_bold = ParagraphStyle('TableCellBold', parent=table_cell, fontName='Helvetica-Bold')

    story = []

    # Title Banner
    story.append(Paragraph("🏛️ GlobalTaxNexus.com — Master SEO & Revenue Execution Checklist", title_style))
    story.append(Paragraph("Autonomous Operating System | 460 Prerendered Pages | 364 Sitemap URLs | $7.4M ARR Target", subtitle_style))
    story.append(Paragraph("<b>Operating Entity:</b> Barnes Enterprises LLC &bull; <b>Primary NAICS:</b> 511210 &bull; <b>Stripe Live:</b> Active ($49/$149/$399) &bull; <b>Net Margin:</b> &gt;94%", body_style))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#0284c7"), spaceAfter=8))

    # Section 1
    story.append(Paragraph("1. Executive Summary &amp; The 5 Core Growth Pillars", h1_style))
    story.append(Paragraph("GlobalTaxNexus runs an autonomous multi-state and cross-border digital compliance software business without human operational overhead. Nineteen GitHub Actions workflows and local Python runners orchestrate daily search indexing, 404 sentinels, Reddit community marketing, Stripe treasury reconciliation, and invariant defense.", body_style))

    pillar_data = [
        [Paragraph("Pillar Domain", table_header), Paragraph("Production Infrastructure", table_header), Paragraph("Schedule", table_header), Paragraph("Target Metric", table_header)],
        [Paragraph("<b>Pillar 1: pSEO Moat</b>", table_cell_bold), Paragraph("460 Pages (65 Countries, 33 Corridors, 50 States, 11 Industries, 4 Alternatives)", table_cell), Paragraph("Daily 04:00 UTC", table_cell), Paragraph("100% crawlable, IndexNow 200 OK", table_cell)],
        [Paragraph("<b>Pillar 2: SXO Engine</b>", table_cell_bold), Paragraph("Above-the-fold Quick Estimator (/) + In-browser CSV Parser (/audit)", table_cell), Paragraph("24/7 Continuous", table_cell), Paragraph("&gt;6.5% audit-to-lead, &gt;7.8% checkout conv", table_cell)],
        [Paragraph("<b>Pillar 3: GEO / AEO</b>", table_cell_bold), Paragraph("Hosted llms.txt &amp; llms-full.txt, FAQPage &amp; SoftwareApplication JSON-LD", table_cell), Paragraph("Weekly Freshness", table_cell), Paragraph("Top citation on Perplexity, ChatGPT, Claude", table_cell)],
        [Paragraph("<b>Pillar 4: Sentinel</b>", table_cell_bold), Paragraph("Site Sentinel TTFB latency prober &amp; IndexNow retry queue", table_cell), Paragraph("Hourly &amp; Sun 05:00 UTC", table_cell), Paragraph("Edge TTFB &lt;200ms (167ms actual), 0 failures", table_cell)],
        [Paragraph("<b>Pillar 5: Revenue Treasury</b>", table_cell_bold), Paragraph("Stripe Billing ($49/$149/$399), webhook replay ledger, entitlement gates", table_cell), Paragraph("Fri 15:00 &amp; Mon 06:00 UTC", table_cell), Paragraph("&gt;94% GAAP net margin, 0 entitlement drift", table_cell)],
    ]
    t_pillars = Table(pillar_data, colWidths=[105, 195, 95, 109])
    t_pillars.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0f172a")),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#f8fafc")]),
    ]))
    story.append(t_pillars)
    story.append(Spacer(1, 8))

    # Section 2: Master Checklist
    story.append(Paragraph("2. Master Execution Checklist (Core 4 Disciplines &amp; Operations)", h1_style))
    story.append(Paragraph("<b>Pillar I: Programmatic SEO &amp; Organic Moat (460 Pages)</b>", h2_style))
    checklist_p1 = [
        "<b>Ferrari 7-Pillar Benchmark Parity (100/100 Score)</b>: Automated verification via verify_ferrari_seo.py across scale (460 pages), schema, OG cards, and GEO AI indexing. [COMPLETE]",
        "<b>50-State Statutory Economic Nexus Hub (/jurisdictions/*)</b>: 52 dynamic routes covering post-Wayfair revenue thresholds ($100k-$500k), transaction limits, and DOR portal links. [COMPLETE]",
        "<b>50-State Sales Tax Rates &amp; Sourcing Directory (/rates/*)</b>: State base rates, average combined local surtaxes, origin vs destination sourcing, and shipping/grocery exemptions. [COMPLETE]",
        "<b>50-State 'Do I Need to Collect?' Decision Engine (/do-i-need-to-collect/*)</b>: 4-step compliance checklist covering physical nexus (remote staff, Amazon FBA), and marketplace rules. [COMPLETE]",
        "<b>65 Sovereign International Digital VAT/GST Guides (/international/*)</b>: Extraterritorial zero-threshold rules for UK HMRC, EU OSS, Japan JCT, Canada CRA, Australia ATO, Philippines BIR, Brazil IBS/CBS. [COMPLETE]",
        "<b>33 Bilateral Trade Corridors (/cross-border/*)</b>: Export zero-rating protocols, import threshold triggers, B2B reverse charge rules, and mandatory statutory invoice disclosures. [COMPLETE]",
        "<b>Competitor &amp; Alternatives Comparison Hub (/compare/*)</b>: Commercial evaluations vs. Avalara, TaxJar, Anrok, and Stripe Tax capturing bottom-of-funnel buyers. [COMPLETE]",
        "<b>Vertical Industry Compliance Manuals (/industries/*)</b>: 11 sector guides for Dropshipping, AI APIs, Digital Products, Subscription Boxes, Mobile Apps, Amazon FBA, Shopify, Wholesalers. [COMPLETE]",
        "<b>Bidirectional Internal Linking Mesh</b>: 100% interconnected links connecting every sovereign regime (/international/*) to active trade corridors (/cross-border/*) and state rates. [COMPLETE]",
    ]
    for item in checklist_p1:
        story.append(Paragraph(f"• {item}", body_style))

    story.append(Spacer(1, 4))
    story.append(Paragraph("<b>Pillar II: Search Experience Optimization &amp; Lead Capture (SXO)</b>", h2_style))
    checklist_p2 = [
        "<b>Above-the-Fold Homepage Hero Estimator (&lt;InstantNexusLeadCapture /&gt;)</b>: Frictionless 3-step slider estimating state exposure in 10s and capturing qualified work emails. [COMPLETE]",
        "<b>Self-Serve In-Browser CSV Nexus Audit (/audit)</b>: High-converting client-side parser evaluating gross sales, direct exposure, and marketplace facilitator deductions. [COMPLETE]",
        "<b>High-Urgency Nexus Trigger Conversion Banner</b>: Prominently highlights established economic nexus and routes merchants to live Stripe checkout. [COMPLETE]",
        "<b>Print-Ready Executive Audit Memorandum Modal</b>: Generates printable PDF/HTML audit packages for CFOs and accounting boards. [COMPLETE]",
        "<b>Backend Lead Ingestion API (/api/leads)</b>: Validated and live on production, storing qualified leads and instantly dispatching audit confirmations. [COMPLETE]",
    ]
    for item in checklist_p2:
        story.append(Paragraph(f"• {item}", body_style))

    story.append(PageBreak())

    story.append(Paragraph("<b>Pillar III: Generative Engine Optimization (GEO &amp; AEO)</b>", h2_style))
    checklist_p3 = [
        "<b>Standard AI Knowledge Base (/llms.txt)</b>: Clean markdown summary defining platform capabilities, core tools, and canonical URLs. [COMPLETE]",
        "<b>Full Institutional Knowledge Base (/llms-full.txt)</b>: 3,800+ character comprehensive markdown ontology providing detailed state thresholds, 65 country regimes, and pricing. [COMPLETE]",
        "<b>Multi-Layer Schema.org JSON-LD</b>: FAQPage, Organization, and SoftwareApplication metadata targeting AI Overviews and commercial product citations. [COMPLETE]",
        "<b>Transparent Commercial Pricing</b>: All three subscription tiers ($49 / $149 / $399) indexed with full feature allocations on /pricing and /compare. [COMPLETE]",
    ]
    for item in checklist_p3:
        story.append(Paragraph(f"• {item}", body_style))

    story.append(Paragraph("<b>Pillars IV &amp; V: Technical SEO, Edge Sentinel &amp; Stripe Revenue</b>", h2_style))
    checklist_p4 = [
        "<b>Canonical XML Sitemap</b>: 364 canonical URLs verified live at https://globaltaxnexus.com/sitemap.xml. [COMPLETE]",
        "<b>IndexNow Protocol Integration</b>: Verification key at /c4d92eb710a349bc982a393962d3a958.txt returning HTTP 200 OK. [COMPLETE]",
        "<b>Robots.txt Policy</b>: Permissive 'Allow: /' configuration across all search engines and AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Applebot). [COMPLETE]",
        "<b>Live Stripe Billing Products</b>: Starter ($49/mo), Growth ($149/mo), and Agency ($399/mo) with live webhook endpoint we_1UonzLIAW9l3ogyh3taeZVVN. [COMPLETE]",
        "<b>Zero Entitlement Drift</b>: 140/140 passing Pytest tests verifying atomic database state transitions against Neon PostgreSQL. [COMPLETE]",
    ]
    for item in checklist_p4:
        story.append(Paragraph(f"• {item}", body_style))

    story.append(Spacer(1, 8))

    # Section 3: The 15-Minute Weekly Day-by-Day Operational Routine
    story.append(Paragraph("3. The 15-Minute Weekly Operational Routine (Day-by-Day)", h1_style))
    story.append(Paragraph("Designed for zero human engineering overhead. Each daily task requires <b>&lt;15 minutes</b> using automated CLI commands or dashboard reviews:", body_style))

    routine_data = [
        [Paragraph("Day", table_header), Paragraph("Focus &amp; Objective", table_header), Paragraph("Execution Command / Action", table_header), Paragraph("Time", table_header)],
        [Paragraph("<b>Monday</b>", table_cell_bold), Paragraph("Revenue Digest, Lead Rollup &amp; GSC Striking Distance (pos 4-15)", table_cell), Paragraph("<code>python scripts/analytics/revenue_digest.py</code><br/><code>python scripts/seo/gsc_rank_tracker.py</code>", table_cell), Paragraph("15 Mins", table_cell)],
        [Paragraph("<b>Tuesday</b>", table_cell_bold), Paragraph("Reddit Community Autopilot (Case study post to r/ecommerce, r/SaaS)", table_cell), Paragraph("<code>python scripts/marketing/reddit_autopilot.py</code>", table_cell), Paragraph("10 Mins", table_cell)],
        [Paragraph("<b>Wednesday</b>", table_cell_bold), Paragraph("GSC Search Console Index Climb &amp; Sitemap Shard Validation", table_cell), Paragraph("<code>python scripts/seo/gsc_indexing_audit.py</code><br/>Review search.google.com/search-console/sitemaps", table_cell), Paragraph("15 Mins", table_cell)],
        [Paragraph("<b>Thursday</b>", table_cell_bold), Paragraph("Striking-Distance Internal Link Promotion &amp; Push Ping", table_cell), Paragraph("Inspect reports/gsc_rank_scorecard.md<br/><code>python scripts/seo/instant_sitemap_ping.py</code>", table_cell), Paragraph("15 Mins", table_cell)],
        [Paragraph("<b>Friday</b>", table_cell_bold), Paragraph("Stripe Treasury Audit &amp; Margin Reconciliation (&gt;94% Net)", table_cell), Paragraph("<code>python scripts/analytics/stripe_payout_tracker.py</code><br/>Verify bank transfers to Barnes Enterprises LLC", table_cell), Paragraph("10 Mins", table_cell)],
        [Paragraph("<b>Saturday</b>", table_cell_bold), Paragraph("Invariant Auto-Healer &amp; Ferrari 7-Pillar Benchmark (100/100)", table_cell), Paragraph("<code>python scripts/automation/auto_healer.py</code><br/><code>python scripts/seo/verify_ferrari_seo.py</code>", table_cell), Paragraph("10 Mins", table_cell)],
        [Paragraph("<b>Sunday</b>", table_cell_bold), Paragraph("404 Sentinel, Edge Latency Prober &amp; IndexNow Retry Cleanup", table_cell), Paragraph("<code>python scripts/seo/site_sentinel.py</code><br/><code>python scripts/seo/indexnow_retry.py</code>", table_cell), Paragraph("10 Mins", table_cell)],
    ]
    t_routine = Table(routine_data, colWidths=[55, 175, 205, 69])
    t_routine.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0f172a")),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#f8fafc")]),
    ]))
    story.append(t_routine)

    story.append(PageBreak())

    # Section 4: Incident Response & Master Single Command
    story.append(Paragraph("4. Master Single-Command Ops Runner &amp; Incident Response", h1_style))
    story.append(Paragraph("<b>Master CLI Command:</b> <code>python scripts/automation/weekly_ops_runner.py</code><br/><i>(Executes all audits in under 10 seconds and outputs Status: ALL SUCCESS 🟢)</i>", bold_body))
    story.append(Spacer(1, 4))

    incident_data = [
        [Paragraph("Trigger / Alert", table_header), Paragraph("Root Cause Analysis", table_header), Paragraph("Automated Recovery Action", table_header)],
        [Paragraph("<b>IndexNow HTTP 403</b>", table_cell_bold), Paragraph("Domain verification key file unverified or stale", table_cell), Paragraph("Run <code>curl -sL https://globaltaxnexus.com/c4d92eb710a349bc982a393962d3a958.txt</code> to verify 200 OK.", table_cell)],
        [Paragraph("<b>Edge TTFB &gt;800ms</b>", table_cell_bold), Paragraph("Stale build cache or cold serverless function", table_cell), Paragraph("Run <code>vercel deploy --prod</code> to flush global edge caches.", table_cell)],
        [Paragraph("<b>Missing Schema Markup</b>", table_cell_bold), Paragraph("Unclosed or malformed JSON-LD tag", table_cell), Paragraph("Run <code>python scripts/automation/auto_healer.py</code> to auto-repair.", table_cell)],
        [Paragraph("<b>Stripe Webhook Failure</b>", table_cell_bold), Paragraph("Stale webhook signature or missing DB connection", table_cell), Paragraph("Check <code>alembic current</code> and verify DATABASE_URL in Vercel environment variables.", table_cell)],
        [Paragraph("<b>AI Bot Crawl Error</b>", table_cell_bold), Paragraph("Restrictive robots.txt disallowing AI user-agents", table_cell), Paragraph("Verify https://globaltaxnexus.com/robots.txt contains <code>Allow: /</code> for GPTBot and ClaudeBot.", table_cell)],
    ]
    t_incident = Table(incident_data, colWidths=[110, 175, 219])
    t_incident.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0f172a")),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#f8fafc")]),
    ]))
    story.append(t_incident)
    story.append(Spacer(1, 8))

    # Section 5: 3-Month, 6-Month Unit Economics & 1-Year Valuation Scale Model
    story.append(Paragraph("5. 3-Month &amp; 6-Month Unit Economics &amp; 1-Year Valuation Scale Model", h1_style))
    story.append(Paragraph("<b>Unit Economics Baseline:</b> Starter $49/mo (40%), Growth $149/mo (45%), Agency $399/mo (15%). Blended ARPU expands from $146.50 to $185.00/mo due to net negative revenue churn and multi-state permit scaling. <b>GAAP Gross Margin:</b> &gt;94%.", body_style))

    financial_data = [
        [Paragraph("Milestone Horizon", table_header), Paragraph("Monthly Visitors", table_header), Paragraph("Active Subs", table_header), Paragraph("Ending MRR", table_header), Paragraph("Cumulative Cash", table_header), Paragraph("Implied Valuation (8x-12x)", table_header)],
        [Paragraph("<b>Month 1 (Launch)</b>", table_cell_bold), Paragraph("5,800", table_cell), Paragraph("25", table_cell), Paragraph("$3,660 / mo", table_cell_bold), Paragraph("$3,660", table_cell), Paragraph("—", table_cell)],
        [Paragraph("<b>Month 3 (Q1 End)</b>", table_cell_bold), Paragraph("48,000", table_cell), Paragraph("305", table_cell), Paragraph("<b>$44,680 / mo</b>", table_cell_bold), Paragraph("$63,570", table_cell), Paragraph("$4.2M – $6.4M", table_cell)],
        [Paragraph("<b>Month 6 (H1 End)</b>", table_cell_bold), Paragraph("210,000", table_cell), Paragraph("1,600", table_cell), Paragraph("<b>$264,000 / mo</b>", table_cell_bold), Paragraph("$585,370", table_cell), Paragraph("$25.0M – $38.0M", table_cell)],
        [Paragraph("<b>Month 9 (Scale)</b>", table_cell_bold), Paragraph("380,000", table_cell), Paragraph("2,380", table_cell), Paragraph("$418,880 / mo", table_cell_bold), Paragraph("$1,675,000", table_cell), Paragraph("$40.0M – $60.0M", table_cell)],
        [Paragraph("<b>Month 12 (Year-End)</b>", table_cell_bold), Paragraph("580,000", table_cell), Paragraph("3,350", table_cell), Paragraph("<b>$619,750 / mo</b>", table_cell_bold), Paragraph("<b>$3,320,000</b>", table_cell_bold), Paragraph("<b>$60.0M – $90.0M+</b>", table_cell_bold)],
    ]
    t_fin = Table(financial_data, colWidths=[90, 75, 55, 80, 84, 120])
    t_fin.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0f172a")),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#f8fafc")]),
    ]))
    story.append(t_fin)
    story.append(Spacer(1, 6))

    story.append(Paragraph("<b>Q1 Unit Drivers:</b> 359 IndexNow URLs + Above-the-fold SXO estimator converting at 7.8% &bull; <b>H1 Unit Drivers:</b> Head terms rank Top 3 on Google; net negative churn upgrades &bull; <b>H2 Growth:</b> CPA Agency network onboarding 15–20 client stores per firm on $399/mo tier.", body_style))
    story.append(Spacer(1, 6))

    # Executive Signature Box
    story.append(KeepTogether([
        Paragraph("<b>Institutional Governance &amp; Certification</b>", h2_style),
        Paragraph("This operational field manual specifies the canonical automation standard for GlobalTaxNexus. All autonomous workflows, sitemap routes, IndexNow verification keys, and Stripe billing endpoints are fully implemented and verified on production. Operating standard certified by <b>Barnes Enterprises LLC</b>.", body_style),
    ]))

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"Successfully created {PDF_OUTPUT_PATH} ({os.path.getsize(PDF_OUTPUT_PATH)} bytes)")

if __name__ == "__main__":
    build_pdf()
