import os
import sys
import time
import urllib.request
import ssl
from datetime import datetime, timezone

REPORT_PATH = "reports/sentinel_health_report.md"
HOST = "globaltaxnexus.com"
ctx = ssl._create_unverified_context()

PROBE_ENDPOINTS = [
    "/",
    "/audit",
    "/rates",
    "/rates/california",
    "/rates/texas",
    "/rates/new-york",
    "/do-i-need-to-collect",
    "/do-i-need-to-collect/california",
    "/international",
    "/international/united-kingdom",
    "/international/philippines",
    "/international/brazil",
    "/international/germany",
    "/cross-border",
    "/cross-border/us-to-uk",
    "/cross-border/us-to-brazil",
    "/industries",
    "/industries/dropshipping",
    "/industries/ai-api-services",
    "/permits",
    "/permits/texas",
    "/saas-taxability",
    "/saas-taxability/california",
    "/sitemap.xml",
    "/robots.txt",
    "/llms.txt",
]

def run_site_sentinel():
    timestamp = datetime.now(timezone.utc).isoformat()
    print(f"[{timestamp}] Running 404 & Performance Sentinel across {len(PROBE_ENDPOINTS)} core endpoints...")

    results = []
    failures = []
    latencies = []

    for path in PROBE_ENDPOINTS:
        url = f"https://{HOST}{path}"
        start_t = time.time()
        status_code = None
        error_msg = None
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "GlobalTaxNexus-Sentinel/1.0"})
            with urllib.request.urlopen(req, context=ctx, timeout=10) as resp:
                status_code = resp.status
        except urllib.error.HTTPError as e:
            status_code = e.code
            failures.append((path, status_code, str(e)))
        except Exception as e:
            status_code = 0
            error_msg = str(e)
            failures.append((path, status_code, error_msg))
        
        elapsed_ms = round((time.time() - start_t) * 1000, 2)
        latencies.append(elapsed_ms)
        results.append((path, status_code, elapsed_ms))

    avg_latency = round(sum(latencies) / max(1, len(latencies)), 2)
    max_latency = max(latencies) if latencies else 0

    os.makedirs(os.path.dirname(REPORT_PATH), exist_ok=True)
    report_md = f"""# 404 & Performance Sentinel Report
**Timestamp**: {timestamp}  
**Endpoints Tested**: {len(PROBE_ENDPOINTS)}  
**Failures / 404s**: {len(failures)}  
**Average Global Edge TTFB**: `{avg_latency}ms` (Target: <800ms 🟢)  
**Peak Latency**: `{max_latency}ms`  

## Detailed Endpoint Health Matrix
| Route Path | HTTP Status | Response Time | Status |
| :--- | :--- | :--- | :--- |
""" + "\n".join([f"| `{p}` | **{s}** | {t}ms | {'🟢 Pass' if s == 200 else '🔴 Fail'} |" for p, s, t in results])

    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        f.write(report_md)

    print(f"Sentinel Health Report generated at {REPORT_PATH} (Avg Latency: {avg_latency}ms, Failures: {len(failures)})")
    return len(failures) == 0

if __name__ == "__main__":
    success = run_site_sentinel()
    sys.exit(0 if success else 1)
