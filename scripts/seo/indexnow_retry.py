import os
import sys
import json
import urllib.request
import ssl
from datetime import datetime, timezone

INDEXNOW_KEY = os.environ.get("INDEXNOW_KEY", "c4d92eb710a349bc982a393962d3a958")
HOST = "globaltaxnexus.com"
ctx = ssl._create_unverified_context()

def run_retry_queue(limit=500, chunk_size=100, dry_run=False):
    timestamp = datetime.now(timezone.utc).isoformat()
    print(f"[{timestamp}] Running IndexNow Retry Queue (Limit: {limit}, Chunk: {chunk_size}, DryRun: {dry_run})...")

    # In production, failures are logged or queried from database/queue file
    failure_file = "reports/indexnow_failures.json"
    failed_urls = []
    if os.path.exists(failure_file):
        try:
            with open(failure_file, "r") as f:
                failed_urls = json.load(f)
        except Exception as e:
            print(f"Error reading {failure_file}: {e}")

    if not failed_urls:
        print("No pending failed URLs in queue. Queue is clean.")
        return True

    batch = failed_urls[:limit]
    print(f"Retrying {len(batch)} URLs in chunks of {chunk_size}...")

    if dry_run:
        print("[Dry Run] Skipped actual submission.")
        return True

    success_count = 0
    remaining = []

    for i in range(0, len(batch), chunk_size):
        chunk = batch[i:i + chunk_size]
        payload = {
            "host": HOST,
            "key": INDEXNOW_KEY,
            "keyLocation": f"https://{HOST}/{INDEXNOW_KEY}.txt",
            "urlList": chunk
        }
        req = urllib.request.Request(
            "https://api.indexnow.org/indexnow",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json; charset=utf-8"}
        )
        try:
            with urllib.request.urlopen(req, context=ctx, timeout=15) as res:
                if res.status in (200, 202):
                    success_count += len(chunk)
                else:
                    remaining.extend(chunk)
        except Exception as e:
            print(f"Chunk failed: {e}")
            remaining.extend(chunk)

    # Save remaining
    with open(failure_file, "w") as f:
        json.dump(remaining + failed_urls[limit:], f)

    print(f"Successfully retried {success_count} URLs. {len(remaining)} remain in queue.")
    return True

if __name__ == "__main__":
    run_retry_queue()
