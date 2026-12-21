import os
import sys
import subprocess
from datetime import datetime, timezone

DAY_MAP = {
    0: "monday",
    1: "tuesday",
    2: "wednesday",
    3: "thursday",
    4: "friday",
    5: "saturday",
    6: "sunday",
}

ROUTINES = {
    "monday": [
        ("Revenue Digest Rollup", "scripts/analytics/revenue_digest.py", []),
        ("GSC Rank & Striking Distance Tracker", "scripts/seo/gsc_rank_tracker.py", []),
        ("Automated Lead Responder & Inbound Pipeline", "scripts/marketing/auto_lead_responder.py", []),
    ],
    "tuesday": [
        ("Reddit Marketing Autopilot", "scripts/marketing/reddit_autopilot.py", ["--dry-run"]),
    ],
    "wednesday": [
        ("GSC Indexing & Shard Audit", "scripts/seo/gsc_indexing_audit.py", []),
    ],
    "thursday": [
        ("Striking Distance Rank Review", "scripts/seo/gsc_rank_tracker.py", []),
        ("Instant Sitemap Search Engine Ping", "scripts/seo/instant_sitemap_ping.py", []),
        ("Automated Lead Responder & Inbound Pipeline", "scripts/marketing/auto_lead_responder.py", []),
    ],
    "friday": [
        ("Stripe Treasury & Payout Audit", "scripts/analytics/stripe_payout_tracker.py", []),
        ("Enterprise Valuation Acceleration Engine", "scripts/analytics/valuation_tracker.py", []),
    ],
    "saturday": [
        ("Invariant Auto-Healer", "scripts/automation/auto_healer.py", []),
        ("Ferrari 7-Pillar Benchmark Verification", "scripts/seo/verify_ferrari_seo.py", []),
    ],
    "sunday": [
        ("Site Performance & 404 Sentinel", "scripts/seo/site_sentinel.py", []),
        ("IndexNow Retry Queue", "scripts/seo/indexnow_retry.py", []),
    ],
}

def run_task(name, script_path, args=None):
    print(f"\n▶ Executing: {name} ({script_path})")
    cmd = [sys.executable, script_path] + (args or [])
    res = subprocess.run(cmd, text=True)
    if res.returncode != 0:
        print(f"⚠️ Warning: {name} exited with status {res.returncode}")
        return False
    print(f"✓ {name} completed successfully.")
    return True

def main():
    target_day = None
    if len(sys.argv) > 1 and sys.argv[1].startswith("--day="):
        target_day = sys.argv[1].split("=")[1].lower()
    elif len(sys.argv) > 1 and sys.argv[1] in ROUTINES:
        target_day = sys.argv[1].lower()
    elif len(sys.argv) > 1 and sys.argv[1] == "--all":
        target_day = "all"
    else:
        # Auto-detect today UTC
        weekday_idx = datetime.now(timezone.utc).weekday()
        target_day = DAY_MAP[weekday_idx]

    timestamp = datetime.now(timezone.utc).isoformat()
    print(f"==================================================")
    print(f"🏛️ GlobalTaxNexus Daily Routine Orchestrator")
    print(f"Timestamp: {timestamp}")
    print(f"Selected Routine Target: {target_day.upper()}")
    print(f"==================================================")

    days_to_run = list(ROUTINES.keys()) if target_day == "all" else [target_day]
    all_success = True

    for day in days_to_run:
        tasks = ROUTINES.get(day, [])
        print(f"\n--- Running {day.upper()} Schedule ({len(tasks)} Tasks) ---")
        for name, script, args in tasks:
            if not run_task(name, script, args):
                all_success = False

    # Always trigger telemetry digest generator at the end
    print("\n--- Generating Daily Telemetry Receipt ---")
    run_task("Telemetry Digest Generator", "scripts/automation/telemetry_mailer.py", [])

    print(f"\n==================================================")
    print(f"🏁 ROUTINE COMPLETED - Target: {target_day.upper()} | Status: {'ALL SUCCESS 🟢' if all_success else 'WITH WARNINGS ⚠️'}")
    print(f"==================================================")
    return all_success

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
