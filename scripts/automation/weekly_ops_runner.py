import os
import sys
import subprocess
from datetime import datetime, timezone

def run_step(name, script_path, args=None):
    print(f"\n==================================================")
    print(f"▶ EXECUTING: {name} ({script_path})")
    print(f"==================================================")
    cmd = [sys.executable, script_path] + (args or [])
    res = subprocess.run(cmd, text=True)
    if res.returncode != 0:
        print(f"⚠️ Warning: {name} exited with code {res.returncode}")
        return False
    print(f"✓ {name} completed successfully.")
    return True

def main():
    timestamp = datetime.now(timezone.utc).isoformat()
    print(f"[{timestamp}] Launching GlobalTaxNexus Master Weekly Ops Runner...")

    steps = [
        ("Invariant Auto-Healer", "scripts/automation/auto_healer.py", []),
        ("Instant Sitemap Ping", "scripts/seo/instant_sitemap_ping.py", []),
        ("Daily SEO Indexer", "scripts/seo/daily_seo_indexer.py", ["500"]),
        ("Site Performance Sentinel", "scripts/seo/site_sentinel.py", []),
        ("GSC Indexing Audit", "scripts/seo/gsc_indexing_audit.py", []),
        ("GSC Striking Distance Tracker", "scripts/seo/gsc_rank_tracker.py", []),
        ("Enterprise Growth Suite", "scripts/seo/growth_suite.py", []),
        ("Weekly SEO Analytics", "scripts/seo/analytics_reporter.py", []),
        ("Reddit Autopilot Simulation", "scripts/marketing/reddit_autopilot.py", ["--dry-run"]),
        ("Reddit Engagement Tracker", "scripts/marketing/reddit_engagement_tracker.py", []),
        ("Friday Stripe Payout Audit", "scripts/analytics/stripe_payout_tracker.py", []),
        ("Weekly Revenue Digest", "scripts/analytics/revenue_digest.py", []),
        ("Executive Telemetry Mailer", "scripts/automation/telemetry_mailer.py", []),
    ]

    all_passed = True
    for name, script, args in steps:
        if not run_step(name, script, args):
            all_passed = False

    print(f"\n==================================================")
    print(f"🏁 MASTER OPS RUNNER COMPLETED - Status: {'ALL SUCCESS 🟢' if all_passed else 'WITH WARNINGS ⚠️'}")
    print(f"==================================================")

if __name__ == "__main__":
    main()
