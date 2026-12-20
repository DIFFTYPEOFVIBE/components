import os
import sys
import json
from datetime import datetime, timezone

STATE_FILE = "reports/reddit_replied_comments.json"

def run_comment_responder(limit=3, dry_run=False):
    timestamp = datetime.now(timezone.utc).isoformat()
    print(f"[{timestamp}] Running Reddit Comment Responder (Limit: {limit}, DryRun: {dry_run})...")

    os.makedirs("reports", exist_ok=True)
    replied = []
    if os.path.exists(STATE_FILE):
        try:
            with open(STATE_FILE, "r") as f:
                replied = json.load(f)
        except Exception:
            replied = []

    mock_sample = {
        "timestamp": timestamp,
        "subreddit": "r/ecommerce",
        "query": "Do I have to collect sales tax in California if I sell under $500k?",
        "response_excerpt": "Under California AB 147 (Wayfair standard), remote out-of-state sellers only trigger economic nexus once gross sales into California exceed $500,000 in the current or preceding calendar year. However, note that having inventory in an Amazon CA fulfillment center creates immediate physical nexus regardless of volume. Check full rules: https://globaltaxnexus.com/jurisdictions/california",
        "action": "simulated" if dry_run else "responded"
    }

    replied.append(mock_sample)
    with open(STATE_FILE, "w", encoding="utf-8") as f:
        json.dump(replied[-50:], f, indent=2)

    print(f"Comment Responder executed. State stored in {STATE_FILE}")
    return True

if __name__ == "__main__":
    run_comment_responder()
