#!/usr/bin/env python3
"""Detect .m3u / .m3u8 links on a web page and save them to channels(1).json"""
import json, re, sys
from datetime import datetime, timezone
from urllib.parse import urljoin, urlparse

import requests

START_URL = sys.argv[1] if len(sys.argv) > 1 else "https://primesports.indiansserials.com/"
OUT_FILE = "channels(1).json"
MAX_PAGES = 25  # pages/iframes/scripts to scan
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                  "(KHTML, like Gecko) Chrome/124.0 Safari/537.36",
    "Referer": START_URL,
}

M3U_RE = re.compile(r"""https?:(?:\\?/){2}[^\s"'<>\\]+?\.m3u8?(?:\?[^\s"'<>\\]*)?""", re.I)
REL_RE = re.compile(r"""["']([^"'\s]+?\.m3u8?(?:\?[^"'\s]*)?)["']""", re.I)
LINK_RE = re.compile(r"""(?:href|src)\s*=\s*["']([^"'#]+)["']""", re.I)


def get(url, **kw):
    try:
        r = requests.get(url, headers=HEADERS, timeout=20, **kw)
        r.raise_for_status()
        return r
    except Exception as e:
        print(f"[skip] {url}: {e}")
        return None


def find_m3u(text, base):
    text = text.replace("\\/", "/")
    found = set(M3U_RE.findall(text))
    for rel in REL_RE.findall(text):
        found.add(urljoin(base, rel))
    return {u.replace("\\/", "/") for u in found}


def is_playlist(url):
    """True if the URL really returns an M3U/M3U8 playlist."""
    r = get(url, stream=True)
    if not r:
        return False, ""
    head = next(r.iter_content(2048, decode_unicode=True), "") or ""
    body = head if isinstance(head, str) else head.decode("utf-8", "ignore")
    r.close()
    return body.lstrip().startswith("#EXTM3U"), body


def parse_extinf(url):
    """If the playlist lists several channels (#EXTINF), return them."""
    r = get(url)
    if not r or "#EXTINF" not in r.text:
        return []
    out, name, logo, group = [], None, "", ""
    for line in r.text.splitlines():
        line = line.strip()
        if line.startswith("#EXTINF"):
            name = line.rsplit(",", 1)[-1].strip()
            m = re.search(r'tvg-logo="([^"]*)"', line)
            logo = m.group(1) if m else ""
            m = re.search(r'group-title="([^"]*)"', line)
            group = m.group(1) if m else ""
        elif line and not line.startswith("#") and name:
            out.append({"name": name, "url": urljoin(url, line), "logo": logo, "group": group})
            name = None
    return out


def main():
    queue, seen, candidates = [START_URL], set(), {}
    host = urlparse(START_URL).netloc

    while queue and len(seen) < MAX_PAGES:
        page = queue.pop(0)
        if page in seen:
            continue
        seen.add(page)
        r = get(page)
        if not r:
            continue
        print(f"[scan] {page}")
        for u in find_m3u(r.text, page):
            candidates.setdefault(u, page)
        # follow iframes / scripts / same-site links
        for link in LINK_RE.findall(r.text):
            full = urljoin(page, link)
            if full.lower().endswith((".js", ".html", ".php", "/")) or urlparse(full).netloc == host:
                if full not in seen and full.startswith("http") and not re.search(
                        r"\.(png|jpe?g|gif|css|svg|ico|woff2?)(\?|$)", full, re.I):
                    queue.append(full)

    channels = []
    for url, source in candidates.items():
        ok, _ = is_playlist(url)
        print(f"[{'ok' if ok else 'dead'}] {url}")
        if not ok:
            continue
        items = parse_extinf(url)
        if items:
            channels.extend(items)
        else:
            channels.append({"name": urlparse(url).path.split("/")[-1] or url,
                             "url": url, "logo": "", "group": ""})

    data = {
        "source": START_URL,
        "updated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "count": len(channels),
        "channels": channels,
    }
    with open(OUT_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    print(f"Saved {len(channels)} channel(s) to {OUT_FILE}")


if __name__ == "__main__":
    main()
