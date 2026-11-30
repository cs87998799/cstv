#!/usr/bin/env python3
"""Discover publicly exposed M3U/HLS URLs from Teleghor pages.

This scanner does not sign in, bypass DRM, or defeat access controls. It only
records playlist URLs exposed by public HTML/JavaScript and checks whether
they respond as public playlist resources.
"""
import html
import json
import re
import sys
import time
from collections import deque
from datetime import datetime, timezone
from urllib.parse import urljoin, urlsplit

import requests
from bs4 import BeautifulSoup

SOURCE = "https://teleghor.online/"
OUT_JSON = "iptvidn.json"
OUT_M3U = "iptvidn.m3u"
MAX_PAGES = 80
TIMEOUT = 20
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36"

session = requests.Session()
session.headers.update({"User-Agent": UA, "Accept": "text/html,application/json,*/*"})
url_re = re.compile(r"""https?://[^\s"'<>\\]+|(?<!:)//[a-zA-Z0-9.-]+/[^\s"'<>\\]+|["'][^"']+\.(?:m3u8?|mpd)(?:\?[^"']*)?["']""", re.I)
playlist_re = re.compile(r"\.(?:m3u8?|m3u)(?:$|[?#])", re.I)


def clean(raw, base):
    raw = str(raw).replace("\\/", "/").replace("\\u0026", "&").strip().strip("\"'<>")
    raw = raw.rstrip("),];}")
    if not raw:
        return ""
    if raw.startswith("//"):
        raw = "https:" + raw
    elif not raw.startswith(("http://", "https://")):
        raw = urljoin(base, raw)
    try:
        p = urlsplit(raw)
        if p.scheme not in ("http", "https") or not p.hostname:
            return ""
        return raw
    except ValueError:
        return ""


def label_from_text(text, fallback):
    text = re.sub(r"\s+", " ", text or "").strip()
    return (text[:90] or fallback)


def main():
    root_host = urlsplit(SOURCE).hostname
    queue = deque([(SOURCE, "Teleghor")])
    visited = set()
    candidates = {}  # url -> name
    errors = []

    while queue and len(visited) < MAX_PAGES:
        page_url, page_label = queue.popleft()
        if page_url in visited:
            continue
        visited.add(page_url)
        try:
            response = session.get(page_url, timeout=TIMEOUT)
            response.raise_for_status()
            body = html.unescape(response.text).replace("\\/", "/").replace("\\u0026", "&")
        except requests.RequestException as exc:
            errors.append(f"{page_url}: {str(exc)[:180]}")
            continue

        for match in url_re.findall(body):
            raw = match.strip("\"'")
            candidate = clean(raw, page_url)
            if candidate and playlist_re.search(candidate):
                candidates.setdefault(candidate, page_label)

        soup = BeautifulSoup(body, "html.parser")
        for tag in soup.find_all(["a", "iframe", "source"]):
            href = clean(tag.get("href") or tag.get("src"), page_url)
            if not href:
                continue
            text = label_from_text(tag.get_text(" ", strip=True), page_label)
            if playlist_re.search(href):
                candidates.setdefault(href, text)
            elif urlsplit(href).hostname == root_host and href not in visited and len(queue) < MAX_PAGES:
                queue.append((href, text))

        for tag in soup.find_all("script", src=True):
            script_url = clean(tag.get("src"), page_url)
            if not script_url:
                continue
            try:
                js = session.get(script_url, timeout=TIMEOUT)
                if js.ok:
                    js_text = html.unescape(js.text).replace("\\/", "/").replace("\\u0026", "&")
                    for match in url_re.findall(js_text):
                        raw = match.strip("\"'")
                        candidate = clean(raw, script_url)
                        if candidate and playlist_re.search(candidate):
                            candidates.setdefault(candidate, page_label)
            except requests.RequestException as exc:
                errors.append(f"{script_url}: {str(exc)[:140]}")

        print(f"[SCAN] {len(visited)}/{MAX_PAGES} pages; candidates={len(candidates)}")
        time.sleep(0.15)

    results = []
    for index, (url, name) in enumerate(candidates.items(), 1):
        row = {"name": name or f"Channel {index}", "url": url, "http_status": "NOT_TESTED"}
        try:
            r = session.get(
                url, headers={"Referer": SOURCE, "Range": "bytes=0-1023"},
                timeout=TIMEOUT, stream=True, allow_redirects=True
            )
            row["http_status"] = r.status_code
            row["content_type"] = r.headers.get("Content-Type", "")
            row["final_url"] = r.url
            r.close()
        except requests.RequestException as exc:
            row["http_status"] = "ERROR"
            row["error"] = str(exc)[:180]
        results.append(row)

    valid = [
        item for item in results
        if item["http_status"] in (200, 206)
        and (playlist_re.search(item["url"]) or "mpegurl" in item.get("content_type", "").lower())
    ]

    report = {
        "source": SOURCE,
        "updated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "pages_scanned": len(visited),
        "candidates": len(results),
        "count": len(valid),
        "channels": [
            {"name": x["name"], "logo": "", "group": "IPTVIDN", "url": x["url"],
             "http_status": x["http_status"], "content_type": x.get("content_type", "")}
            for x in valid
        ],
        "errors": errors[:100],
        "note": "Only publicly exposed playlist URLs are scanned; no login, DRM, paywall, or access-control bypass."
    }

    if not valid:
        with open("iptvidn-debug.json", "w", encoding="utf-8") as f:
            json.dump({"report": report, "all_candidates": results}, f, ensure_ascii=False, indent=2)
        print("No publicly reachable playlist candidates found; existing playlist files were left untouched.", file=sys.stderr)
        return 1

    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    with open(OUT_M3U, "w", encoding="utf-8") as f:
        f.write("#EXTM3U\n")
        for item in valid:
            name = item["name"].replace("\n", " ").replace("\r", " ")
            f.write(f'#EXTINF:-1 group-title="IPTVIDN",{name}\n{item["url"]}\n')

    print(f"Saved {len(valid)} reachable playlist URL(s) to {OUT_JSON} and {OUT_M3U}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
