#!/usr/bin/env python3
"""Sync SM-IPTV web_test.m3u into Sarah TV's CS JSON channel feed."""
import json
import re
import urllib.request
from datetime import datetime, timezone

SOURCE_URL = "https://raw.githubusercontent.com/sm-monirulislam/SM-IPTV/refs/heads/main/web_test.m3u"
OUTPUT_FILE = "cs_data.json"
USER_AGENT = "SarahTV-CS-Sync/1.0"


def parse_playlist(text):
    channels = []
    pending = ""
    for raw_line in text.splitlines():
        line = raw_line.strip()
        if line.startswith("#EXTINF"):
            pending = line
            continue
        if not line or line.startswith("#") or not pending:
            continue

        name = pending.split(",", 1)[-1].strip() or "Channel"
        tvg_id = re.search(r'tvg-id="([^"]*)"', pending)
        tvg_logo = re.search(r'tvg-logo="([^"]*)"', pending)
        stream_url = line
        channels.append({
            "name": name,
            "title": name,
            "tvg_id": tvg_id.group(1) if tvg_id else "",
            "logo": tvg_logo.group(1) if tvg_logo else "https://cs87998799.github.io/cstv/logo.png",
            "category": "CS",
            "group": "CS",
            "sourceName": "CS",
            "url": stream_url,
            "streamUrl": stream_url,
            "servers": [{
                "name": "CS",
                "sourceName": "CS",
                "url": stream_url,
                "rawUrl": stream_url,
                "iframe": ""
            }]
        })
        pending = ""
    return channels


def main():
    request = urllib.request.Request(
        SOURCE_URL,
        headers={"User-Agent": USER_AGENT, "Cache-Control": "no-cache"}
    )
    with urllib.request.urlopen(request, timeout=40) as response:
        playlist = response.read().decode("utf-8-sig", errors="replace")
    if not playlist.lstrip().startswith("#EXTM3U"):
        raise RuntimeError("Source response is not a valid M3U playlist")

    channels = parse_playlist(playlist)
    if not channels:
        raise RuntimeError("No channels parsed; keeping previous JSON unchanged")

    payload = {
        "source": SOURCE_URL,
        "sourceName": "CS",
        "category": "CS",
        "updated": datetime.now(timezone.utc).isoformat(),
        "count": len(channels),
        "channels": channels
    }
    with open(OUTPUT_FILE, "w", encoding="utf-8") as file:
        json.dump(payload, file, ensure_ascii=False, indent=2)
    print(f"Updated {OUTPUT_FILE}: {len(channels)} channels")


if __name__ == "__main__":
    main()
