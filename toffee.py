#!/usr/bin/env python3
"""Refresh Sarah TV's Toffee M3U from the upstream auto-update playlist."""
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

SOURCE = "https://raw.githubusercontent.com/sm-monirulislam/Toffee-Auto-Update/refs/heads/main/toffee_playlist.m3u"
OUTPUT = Path("toffee.m3u")
MIN_CHANNELS = 10

def main():
    request = Request(SOURCE, headers={"User-Agent": "SarahTV-Toffee-Updater/1.0"})
    try:
        with urlopen(request, timeout=60) as response:
            content = response.read()
    except (HTTPError, URLError, TimeoutError, OSError) as exc:
        raise SystemExit(f"Could not download upstream Toffee playlist: {exc}")

    text = content.decode("utf-8-sig")
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    if not lines or lines[0] != "#EXTM3U":
        raise SystemExit("Upstream response is not a valid M3U playlist.")

    channel_count = sum(line.startswith("#EXTINF:") for line in lines)
    stream_count = sum(
        line.startswith(("http://", "https://"))
        for line in lines
    )
    if channel_count < MIN_CHANNELS or stream_count < MIN_CHANNELS:
        raise SystemExit(
            f"Playlist looks incomplete ({channel_count} entries, {stream_count} URLs); "
            "keeping the previous working file."
        )

    # Toffee streams expect the Android app's User-Agent; the player proxy forwards it.
    playback_lines = []
    for line in lines:
        if line.startswith(("http://", "https://")):
            playback_lines.append("#EXTVLCOPT:http-user-agent=okhttp/5.1.0")
            playback_lines.append("#EXTVLCOPT:http-referrer=https://toffeelive.com/")
        playback_lines.append(line)
    OUTPUT.write_text("\n".join(playback_lines) + "\n", encoding="utf-8")
    print(f"Updated {OUTPUT} with {channel_count} channels.")

if __name__ == "__main__":
    main()
