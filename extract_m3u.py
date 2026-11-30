#!/usr/bin/env python3
"""Fetch the SM-IPTV m3u playlist and save the detected stream links to momo.json."""
import json
import re
import urllib.request

SOURCE = "https://raw.githubusercontent.com/sm-monirulislam/SM-IPTV/refs/heads/main/ottpl_sm.m3u"
OUTPUT = "momo.json"


def parse_m3u(text):
    channels, info = [], None
    for raw in text.splitlines():
        line = raw.strip()
        if line.startswith("#EXTINF"):
            attrs = dict(re.findall(r'([\w-]+)="([^"]*)"', line))
            info = {
                "id": attrs.get("tvg-id", ""),
                "name": attrs.get("tvg-name") or line.rsplit(",", 1)[-1].strip(),
                "logo": attrs.get("tvg-logo", ""),
            }
        elif line and not line.startswith("#") and info:
            info["url"] = line
            channels.append(info)
            info = None
    return channels


def main():
    req = urllib.request.Request(SOURCE, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        text = r.read().decode("utf-8")
    channels = parse_m3u(text)
    with open(OUTPUT, "w", encoding="utf-8") as f:
        json.dump({"source": SOURCE, "total": len(channels), "channels": channels},
                  f, ensure_ascii=False, indent=2)
    print(f"Saved {len(channels)} links to {OUTPUT}")


if __name__ == "__main__":
    main()
