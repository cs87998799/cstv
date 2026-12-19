#!/usr/bin/env python3
"""Fetch the latest Toffee channel feed and write a compact Sarah TV JSON file."""
import json
import re
import urllib.request
from datetime import datetime, timezone

SOURCE_URL = "https://raw.githubusercontent.com/sm-monirulislam/Toffee-Auto-Update/refs/heads/main/toffee_data.json"
OUTPUT_FILE = "toffee_data.json"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36",
    "Accept": "application/json,text/plain,*/*",
}


def fetch_source():
    request = urllib.request.Request(SOURCE_URL, headers=HEADERS)
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.loads(response.read().decode("utf-8-sig"))


def main():
    payload = fetch_source()
    rows = payload.get("response", []) if isinstance(payload, dict) else payload
    if not isinstance(rows, list) or not rows:
        raise RuntimeError("Upstream Toffee feed has no channel records; refusing to overwrite.")

    channels = []
    for index, item in enumerate(rows, start=1):
        if not isinstance(item, dict):
            continue
        name = str(item.get("name") or item.get("channel_name") or "").strip()
        url = str(item.get("link") or item.get("url") or item.get("stream_url") or "").strip()
        if not name or not re.match(r"^https?://", url, re.I):
            continue
        headers = item.get("headers") if isinstance(item.get("headers"), dict) else {}
        channel = {
            "id": str(item.get("id") or f"toffee-{index}"),
            "name": name,
            "category": "Toffee",
            "url": url,
            "logo": str(item.get("logo") or item.get("logo_url") or ""),
            "headers": headers,
        }
        channels.append(channel)

    if not channels:
        raise RuntimeError("No valid Toffee channels found; refusing to overwrite.")
    output = {
        "source": SOURCE_URL,
        "updated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "upstream_updated": payload.get("Last_update") if isinstance(payload, dict) else None,
        "count": len(channels),
        "channels": channels,
    }
    with open(OUTPUT_FILE, "w", encoding="utf-8") as file:
        json.dump(output, file, ensure_ascii=False, separators=(",", ":"))
        file.write("\n")
    print(f"Saved {len(channels)} Toffee channels to {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
