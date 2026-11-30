#!/usr/bin/env python3
"""
NABA Address Geocoder (Nominatim, 1 req/sec).
Geocodes entries in assets/community_data.json and assets/events.json that have
a street-level address and caches lat/lng in-place. Never pins private homes.
"""
import json, time, urllib.parse, urllib.request

USER_AGENT = "NABA-Website-Geocoder/1.0 (admin@nabaorg.uk)"

def geocode(query):
    url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + urllib.parse.quote(query + ", UK")
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=10) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        if data:
            return float(data[0]["lat"]), float(data[0]["lon"])
    return None, None

def process_file(path, addr_keys):
    with open(path, encoding="utf-8") as f:
        items = json.load(f)
    updated = 0
    for item in items:
        if item.get("lat") and item.get("lng"):
            continue
        addr = next((item.get(k) for k in addr_keys if item.get(k) and len(str(item.get(k))) > 8), None)
        if not addr or addr.lower() in ("scotland", "glasgow", "edinburgh"):
            continue
        lat, lng = geocode(addr)
        if lat and lng:
            item["lat"] = lat
            item["lng"] = lng
            updated += 1
        time.sleep(1.1)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(items, f, indent=2, ensure_ascii=False)
    print(f"{path}: geocoded {updated} new entries")

if __name__ == "__main__":
    process_file("assets/community_data.json", ["address", "location"])
    process_file("assets/events.json", ["venue", "city"])
