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
ctx = ssl._create_unverified_context()

def ping_search_engines():
    print(f"[{datetime.now(timezone.utc).isoformat()}] Pinging Search Engines for {SITEMAP_URL}...")
    
    # 1. Fetch URLs
    req = urllib.request.Request(SITEMAP_URL, headers={"User-Agent": "GlobalTaxNexus-SitemapPing/1.0"})
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=15) as res:
            xml_data = res.read()
    except Exception as e:
        print(f"Error fetching sitemap: {e}")
        return False

    root = ET.fromstring(xml_data)
    ns = {"ns": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    urls = [elem.text.strip() for elem in root.findall(".//ns:loc", ns)]
    print(f"Extracted {len(urls)} canonical URLs from sitemap.")

    # 2. Ping IndexNow
    payload = {
        "host": HOST,
        "key": INDEXNOW_KEY,
        "keyLocation": f"https://{HOST}/{INDEXNOW_KEY}.txt",
        "urlList": urls[:1000]
    }
    req_indexnow = urllib.request.Request(
        "https://api.indexnow.org/indexnow",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json; charset=utf-8"}
    )
    try:
        with urllib.request.urlopen(req_indexnow, context=ctx, timeout=15) as resp:
            print(f"IndexNow Ping Response: {resp.status} (OK)")
    except Exception as e:
        print(f"IndexNow Ping Warning: {e}")

    # 3. Ping Google Sitemap Ping Endpoint
    try:
        google_ping = f"https://www.google.com/ping?sitemap={SITEMAP_URL}"
        with urllib.request.urlopen(urllib.request.Request(google_ping, headers={"User-Agent": "curl/8.0"}), context=ctx, timeout=10) as g_resp:
            print(f"Google Sitemap Ping: {g_resp.status}")
    except Exception as e:
        print(f"Google ping note: {e}")

    # 4. Ping Bing Sitemap Ping Endpoint
    try:
        bing_ping = f"https://www.bing.com/ping?sitemap={SITEMAP_URL}"
        with urllib.request.urlopen(urllib.request.Request(bing_ping, headers={"User-Agent": "curl/8.0"}), context=ctx, timeout=10) as b_resp:
            print(f"Bing Sitemap Ping: {b_resp.status}")
    except Exception as e:
        print(f"Bing ping note: {e}")

    return True

if __name__ == "__main__":
    success = ping_search_engines()
    sys.exit(0 if success else 1)
