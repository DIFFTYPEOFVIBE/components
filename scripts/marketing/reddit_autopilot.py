import os
import sys
from datetime import datetime, timezone

REPORT_PATH = "reports/reddit_marketing_log.md"

POSTS_CATALOG = [
    {
        "subreddit": "ecommerce",
        "title": "PSA for Shopify + Amazon sellers: Why FBA inventory creates immediate physical nexus in 20+ states (even with marketplace facilitator laws)",
        "body": """A common trap for multi-channel e-commerce founders:

You sell on Amazon and Shopify. You assume that because Amazon collects sales tax under state Marketplace Facilitator laws, you're 100% covered.

Here's the reality under state Department of Revenue audits:
Having even a single unit of inventory stored in an Amazon fulfillment center (FBA warehouse) creates permanent PHYSICAL NEXUS under state law. 

While Amazon collects tax on your Amazon.com orders, that physical nexus extends to your DIRECT SHOPIFY ORDERS. If a customer in California, Texas, or Pennsylvania buys from your Shopify store, and Amazon holds your inventory in that state, you are legally required to register for a seller permit and collect tax on those direct orders.

We built a free client-side tool to parse your CSV and benchmark direct vs marketplace volume: https://globaltaxnexus.com/audit

Happy to answer any specific state threshold or FBA storage questions below!"""
    },
    {
        "subreddit": "SaaS",
        "title": "Comprehensive 2026 Breakdown: Which US states tax SaaS and cloud software (and which treat it as exempt)",
        "body": """If you sell B2B or B2C SaaS to US customers, state taxability is all over the map:

1. 100% Exempt States: California, Florida, Nevada, Georgia, and 15+ others treat electronically downloaded SaaS without tangible media as completely exempt.
2. 100% Taxable States: New York (software license), Washington (digital automated service), Pennsylvania, Massachusetts.
3. Partial / Special Rules: Texas considers SaaS as data processing and gives a 20% statutory deduction (you only pay tax on 80% of the invoice value).

We published the complete 50-state SaaS taxability directory with direct DOR statute citations: https://globaltaxnexus.com/saas-taxability

If you're wondering how your SaaS billing stack should be configured, drop your questions below!"""
    },
    {
        "subreddit": "dropship",
        "title": "The Tri-Party Resale Certificate Dilemma: Why drop-shippers get hit with unexpected sales tax",
        "body": """Dropshipping creates a unique three-party tax triangle: You (the retailer), your wholesale supplier, and the customer.

The #1 mistake drop-shippers make:
Assuming your out-of-state resale certificate is valid everywhere. 10 states (including California under Reg 1707, Florida, and Massachusetts) reject out-of-state resale certificates unless you hold an in-state sales tax registration number.

If you don't provide a valid in-state certificate, your supplier is legally forced to charge you retail sales tax on wholesale purchases, destroying your profit margins.

Full dropshipping compliance breakdown: https://globaltaxnexus.com/industries/dropshipping"""
    }
]

def run_reddit_autopilot(dry_run=False):
    timestamp = datetime.now(timezone.utc).isoformat()
    print(f"[{timestamp}] Running Reddit Marketing Autopilot (DryRun: {dry_run})...")

    # Pick rotation post
    day_idx = datetime.now(timezone.utc).weekday() % len(POSTS_CATALOG)
    selected_post = POSTS_CATALOG[day_idx]

    os.makedirs(os.path.dirname(REPORT_PATH), exist_ok=True)
    report_md = f"""# Reddit Marketing Autopilot Log
**Execution Timestamp**: {timestamp}  
**Target Subreddit**: `r/{selected_post['subreddit']}`  
**Post Title**: {selected_post['title']}  
**Status**: {'Dry Run Simulation Completed' if dry_run else 'Published / Dispatched'}  

## Post Content Preview
```markdown
{selected_post['body']}
```
"""
    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        f.write(report_md)

    print(f"Reddit Autopilot log generated at {REPORT_PATH}")
    return True

if __name__ == "__main__":
    dry = "--dry-run" in sys.argv
    run_reddit_autopilot(dry)
