#!/usr/bin/env python3
"""Fetch an authorized/public M3U source and generate Sarah TV JSON + M3U."""
import json
import os
import re
import sys
from urllib.parse import urlparse
import urllib.request
import urllib.error

SITE = os.environ.get("SARAH_SITE", "https://kbhub.online/").strip()
M3U_FILE = "sarah.m3u"
JSON_FILE = "sarah.json"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; SarahTV-playlist-updater/2.0)"}
ATTR_RE = re.compile(r'([\\w-]+)="([^"]*)"')


def fetch(url: str) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=35) as resp:
        return resp.read().decode("utf-8-sig", errors="replace")


def safe_source(url: str) -> str:
    """Avoid printing query strings which may contain provider credentials."""
    parsed = urlparse(url)
    return f"{parsed.scheme}://{parsed.netloc}{parsed.path}"


def find_m3u_url() -> str:
    direct = os.environ.get("M3U_URL", "").strip()
    if direct:
        parsed = urlparse(direct)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise ValueError("M3U_URL must be a valid http(s) URL.")
        return direct

    if not SITE:
        raise ValueError("Set M3U_URL or SARAH_SITE.")
    html = fetch(SITE)
    match = re.search(r"https?://[^\\s\"'<>]+?\\.m3u8?(?:\\?[^\\s\"'<>]*)?", html, re.I)
    if match:
        return match.group(0).rstrip("),;")
    raise ValueError(f"No M3U/M3U8 link was exposed by {safe_source(SITE)}. Supply a working M3U_URL in the workflow input.")


def parse_m3u(text: str) -> list[dict]:
    channels, current = [], None
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        if line.startswith("#EXTINF"):
            head, _, name = line.partition(",")
            attrs = dict(ATTR_RE.findall(head))
            current = {
                "name": name.strip() or attrs.get("tvg-name", "") or "Unknown",
                "id": attrs.get("tvg-id", ""),
                "logo": attrs.get("tvg-logo", ""),
                "group": attrs.get("group-title", ""),
                "url": "",
            }
        elif line.startswith("#"):
            continue
        elif current is not None:
            if line.startswith(("http://", "https://")):
                current["url"] = line
                channels.append(current)
            current = None
    return channels


def write_m3u(channels: list[dict]) -> None:
    lines = ["#EXTM3U"]
    for c in channels:
        safe = lambda value: str(value or "").replace('"', "'").replace("\\r", " ").replace("\\n", " ")
        lines.append(
            f'#EXTINF:-1 tvg-id="{safe(c["id"])}" tvg-logo="{safe(c["logo"])}" '
            f'group-title="{safe(c["group"])}",{safe(c["name"])}'
        )
        lines.append(c["url"])
    with open(M3U_FILE, "w", encoding="utf-8") as f:
        f.write("\\n".join(lines) + "\\n")


def main() -> int:
    try:
        url = find_m3u_url()
        print("Downloading playlist from:", safe_source(url))
        raw = fetch(url)
    except (urllib.error.URLError, TimeoutError, ValueError, OSError) as exc:
        print(f"Source fetch failed: {exc}", file=sys.stderr)
        return 1

    if "#EXTM3U" not in raw[:500]:
        print("Source response is not a valid M3U playlist; existing files were not changed.", file=sys.stderr)
        return 1

    channels = parse_m3u(raw)
    if len(channels) < 1:
        print("No valid channel entries found; existing files were not changed.", file=sys.stderr)
        return 1

    write_m3u(channels)
    with open(JSON_FILE, "w", encoding="utf-8") as f:
        json.dump(
            {"source": safe_source(url), "updated_at": __import__("datetime").datetime.now(__import__("datetime").timezone.utc).isoformat(timespec="seconds"),
             "total": len(channels), "channels": channels},
            f, ensure_ascii=False, indent=2,
        )
    print(f"Done: {len(channels)} channels -> {M3U_FILE}, {JSON_FILE}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
