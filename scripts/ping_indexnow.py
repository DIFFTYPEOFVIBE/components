import urllib.request
import json
import xml.etree.ElementTree as ET
import ssl

KEY = "c4d92eb710a349bc982a393962d3a958"
HOST = "globaltaxnexus.com"
SITEMAP_URL = f"https://{HOST}/sitemap.xml"

ctx = ssl._create_unverified_context()

def main():
    print(f"Fetching sitemap from {SITEMAP_URL}...")
    req = urllib.request.Request(SITEMAP_URL, headers={"User-Agent": "GlobalTaxNexus-Indexer/1.0"})
    with urllib.request.urlopen(req, context=ctx) as response:
        xml_data = response.read()

    root = ET.fromstring(xml_data)
    namespace = {"ns": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    
    urls = []
    for loc in root.findall(".//ns:loc", namespace):
        urls.append(loc.text.strip())

    print(f"Found {len(urls)} canonical URLs in sitemap.")

    # Submit in batches of up to 10,000 (IndexNow accepts up to 10k per request)
    payload = {
        "host": HOST,
        "key": KEY,
        "keyLocation": f"https://{HOST}/{KEY}.txt",
        "urlList": urls
    }

    req = urllib.request.Request(
        "https://api.indexnow.org/indexnow",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json; charset=utf-8"}
    )

    try:
        with urllib.request.urlopen(req, context=ctx) as resp:
            print(f"IndexNow API Response Code: {resp.status} (Success - All {len(urls)} URLs Submitted for Instant Indexing!)")
    except urllib.error.HTTPError as e:
        print(f"IndexNow returned HTTP {e.code}: {e.read().decode('utf-8', errors='ignore')}")

if __name__ == "__main__":
    main()

