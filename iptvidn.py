#!/usr/bin/env python3
"""Detect public M3U/HLS playlists exposed by Teleghor's website.

No login, DRM, paywall, or access-control bypass is attempted.
"""
import html
import json
import re
import sys
from collections import deque
from datetime import datetime, timezone
from urllib.parse import urljoin, urlparse

from playwright.sync_api import sync_playwright

SOURCE = "https://teleghor.online/"
OUT_JSON = "iptvidn.json"
OUT_M3U = "iptvidn.m3u"
MAX_PAGES = 60
WAIT_MS = 2500
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36"
URL_RE = re.compile(r"""https?://[^\s"'<>\\]+|(?<!:)//[a-zA-Z0-9.-]+/[^\s"'<>\\]+|["'][^"']+\.(?:m3u8?|m3u)(?:\?[^"']*)?["']""", re.I)
PLAYLIST_RE = re.compile(r"\.(?:m3u8?|m3u)(?:$|[?#])", re.I)

found = {}
errors = []
state = {"label": "Teleghor"}


def normalize(raw, base):
    raw = html.unescape(str(raw)).replace("\\/", "/").replace("\\u0026", "&")
    raw = raw.strip().strip("\"'<>").rstrip("),];}")
    if not raw:
        return ""
    if raw.startswith("//"):
        raw = "https:" + raw
    elif not raw.startswith(("http://", "https://")):
        raw = urljoin(base, raw)
    try:
        parsed = urlparse(raw)
        if parsed.scheme not in ("http", "https") or not parsed.hostname:
            return ""
        return raw
    except ValueError:
        return ""


def add(url, source, headers=None):
    url = normalize(url, SOURCE)
    if not url or not PLAYLIST_RE.search(url):
        return
    item = found.setdefault(url, {"name": state["label"], "source": source, "headers": {}})
    if headers:
        for key in ("referer", "origin", "user-agent"):
            if headers.get(key):
                item["headers"][key] = headers[key]


def scan_text(text, base, source):
    if not text:
        return
    text = html.unescape(text).replace("\\/", "/").replace("\\u0026", "&")
    for match in URL_RE.finditer(text):
        add(match.group(0), source)


def main():
    host = urlparse(SOURCE).hostname
    queue = deque([(SOURCE, "Teleghor")])
    visited = set()

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(
            user_agent=UA,
            viewport={"width": 1366, "height": 900},
            ignore_https_errors=False,
        )
        page = context.new_page()

        def on_request(request):
            if PLAYLIST_RE.search(request.url):
                add(request.url, "network-request", request.headers)

        def on_response(response):
            try:
                ctype = (response.headers.get("content-type") or "").lower()
                if any(x in ctype for x in ("json", "javascript", "text", "mpegurl", "xml")):
                    body = response.text()
                    if len(body) <= 8_000_000:
                        if body.lstrip().startswith("#EXTM3U"):
                            add(response.url, "playlist-response")
                        scan_text(body, response.url, "response-body")
            except Exception:
                pass

        page.on("request", on_request)
        page.on("response", on_response)

        while queue and len(visited) < MAX_PAGES:
            page_url, label = queue.popleft()
            if page_url in visited:
                continue
            visited.add(page_url)
            state["label"] = label or f"Page {len(visited)}"
            try:
                page.goto(page_url, wait_until="domcontentloaded", timeout=60000)
                page.wait_for_timeout(WAIT_MS)
                scan_text(page.content(), page_url, "rendered-html")

                links = page.locator("a[href], iframe[src], source[src]").evaluate_all(
                    """els => els.map(e => ({
                      url: e.href || e.src || "",
                      name: (e.innerText || e.getAttribute("aria-label") || e.getAttribute("title") || "").trim()
                    }))"""
                )
                for item in links:
                    target = normalize(item.get("url", ""), page_url)
                    if not target:
                        continue
                    if PLAYLIST_RE.search(target):
                        add(target, "dom-link")
                    elif urlparse(target).hostname == host and target not in visited and len(queue) < MAX_PAGES:
                        queue.append((target, item.get("name") or state["label"]))
                media = page.locator("video, source").evaluate_all(
                    """els => els.map(e => e.currentSrc || e.src || e.getAttribute("src") || "")"""
                )
                for media_url in media:
                    add(media_url, "video-element")
                print(f"[SCAN] {len(visited)} pages; {len(found)} playlist candidate(s)")
            except Exception as exc:
                errors.append(f"{page_url}: {str(exc)[:180]}")

        # Check candidate manifests without trying to defeat provider restrictions.
        results = []
        for index, (url, item) in enumerate(found.items(), 1):
            headers = {"user-agent": UA, "referer": SOURCE}
            headers.update(item["headers"])
            row = {
                "name": item["name"] or f"Channel {index}",
                "url": url,
                "found_in": item["source"],
                "http_status": "NOT_TESTED",
            }
            try:
                response = context.request.get(
                    url, headers=headers, timeout=15000,
                    headers_array=None,
                )
                row["http_status"] = response.status
                row["content_type"] = response.headers.get("content-type", "")
                row["final_url"] = response.url
                response.dispose()
            except Exception as exc:
                row["http_status"] = "ERROR"
                row["error"] = str(exc)[:180]
            results.append(row)

        browser.close()

    valid = [
        x for x in results
        if x["http_status"] in (200, 206)
        and (PLAYLIST_RE.search(x["url"]) or "mpegurl" in x.get("content_type", "").lower())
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
        print("No publicly reachable playlist candidates found; existing playlists were left untouched.", file=sys.stderr)
        return 1

    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    with open(OUT_M3U, "w", encoding="utf-8") as f:
        f.write("#EXTM3U\n")
        for item in valid:
            name = item["name"].replace("\n", " ").replace("\r", " ")
            f.write(f'#EXTINF:-1 group-title="IPTVIDN",{name}\n{item["url"]}\n')
    print(f"Saved {len(valid)} publicly reachable playlist(s).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
