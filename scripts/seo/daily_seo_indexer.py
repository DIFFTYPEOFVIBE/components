import os
import sys
import json
import urllib.request
import ssl
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

INDEXNOW_KEY = os.environ.get("INDEXNOW_KEY", "c4d92eb710a349bc982a393962d3a958")
HOST = "globaltaxnexus.com"
SITEMAP_URL = f"https://{HOST}/sitemap.xml"
REPORT_PATH = "reports/daily_seo_indexing_report.md"
ctx = ssl._create_unverified_context()

def run_daily_indexer(batch_size=1000):
    timestamp = datetime.now(timezone.utc).isoformat()
    print(f"[{timestamp}] Running Daily SEO Indexer (Batch Size: {batch_size})...")

    # Fetch sitemap
    req = urllib.request.Request(SITEMAP_URL, headers={"User-Agent": "GlobalTaxNexus-DailyIndexer/1.0"})
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=20) as resp:
            xml_data = resp.read()
    except Exception as e:
        print(f"Error reading sitemap: {e}")
        return False

    root = ET.fromstring(xml_data)
    ns = {"ns": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    all_urls = [elem.text.strip() for elem in root.findall(".//ns:loc", ns)]
    
    # Calculate offset rotation
    day_of_year = datetime.now(timezone.utc).timetuple().tm_yday
    offset = (day_of_year * 100) % max(1, len(all_urls))
    rotated_batch = all_urls[offset:offset + batch_size]
    if len(rotated_batch) < min(batch_size, len(all_urls)):
        rotated_batch += all_urls[:batch_size - len(rotated_batch)]

    print(f"Total Available URLs: {len(all_urls)}. Selected Rotated Batch: {len(rotated_batch)} URLs.")

    # Submit to IndexNow
    indexnow_status = "Skipped"
    try:
        payload = {
            "host": HOST,
            "key": INDEXNOW_KEY,
            "keyLocation": f"https://{HOST}/{INDEXNOW_KEY}.txt",
            "urlList": rotated_batch
        }
        post_req = urllib.request.Request(
            "https://api.indexnow.org/indexnow",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json; charset=utf-8"}
        )
        with urllib.request.urlopen(post_req, context=ctx, timeout=15) as res:
            indexnow_status = f"HTTP {res.status} OK ({len(rotated_batch)} URLs submitted)"
    except Exception as e:
        indexnow_status = f"Failed: {e}"

    # Generate Markdown Report
    os.makedirs(os.path.dirname(REPORT_PATH), exist_ok=True)
    report_content = f"""# Daily SEO Indexing Report
**Generated At**: {timestamp}  
**Total Canonical URLs**: {len(all_urls)}  
**Batch Rotation Size**: {len(rotated_batch)}  
**IndexNow Status**: {indexnow_status}  

## Sample Rotated URLs Submitted
""" + "\n".join([f"- `{u}`" for u in rotated_batch[:15]]) + f"\n\n*Plus {max(0, len(rotated_batch) - 15)} additional URLs in batch.*"

    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        f.write(report_content)

    print(f"Report generated at {REPORT_PATH}")
    return True

if __name__ == "__main__":
    batch = int(sys.argv[1]) if len(sys.argv) > 1 else 1000
    success = run_daily_indexer(batch)
    sys.exit(0 if success else 1)
