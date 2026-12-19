# 📺 Sarah TV

<p align="center">
  <strong>Your entertainment, organized in one place.</strong><br/>
  A web-based live TV and streaming hub designed for mobile, desktop, and Android TV screens.
</p>

<p align="center">
  <a href="https://cs87998799.github.io/cstv/"><strong>▶ Open Sarah TV</strong></a>
  ·
  <a href="https://github.com/cs87998799/cstv">Source Code</a>
</p>

---

## ✨ About

**Sarah TV** is a browser-based entertainment interface that brings supported live-channel playlists, streaming sources, and drama collections together in one place. It is built with a responsive interface for both touch screens and remote-control navigation.

> এক জায়গায় পছন্দের চ্যানেল ও বিনোদন — এটাই Sarah TV-এর লক্ষ্য।

## 🌟 Features

- **Live TV playlists** — load supported M3U and JSON channel sources.
- **Multiple streaming servers** — keep alternate stream links under the same channel entry where the source data provides them.
- **Smart channel organization** — browse channels by category and keep duplicate channel names grouped together.
- **Progressive source loading** — channels can appear as individual playlist sources finish loading, while remaining sources continue in the background.
- **Built-in player** — playback support for compatible HLS, DASH and common media links using browser playback, HLS.js and Shaka Player where applicable.
- **Playback controls** — available controls include stream/server selection and quality options when supported by the stream.
- **Drama and featured sections** — browse available drama collections, featured content, live match items and upcoming schedule information.
- **Custom playlist support** — add a supported playlist URL through the source controls.
- **Responsive layouts** — designed for mobile, desktop and TV-style screens, including remote-friendly navigation.
- **Installable web experience** — supported browsers can install Sarah TV as an app.
- **Offline fallback page** — when the network is unavailable, the cached offline page can be displayed. Live streams still need an internet connection.

## 🚀 Use Sarah TV

Open the hosted site:

**https://cs87998799.github.io/cstv/**

For the best first-time offline experience:

1. Open Sarah TV while connected to the internet.
2. Allow the page to finish loading.
3. Keep the site installed or revisit it occasionally so the browser can update its cached app files.
4. If the connection drops, the offline fallback page may be shown by the browser's service worker.

## 📂 Playlist Sources

Sarah TV can load supported playlist data from its configured sources. The interface also provides controls for adding or reloading supported M3U/JSON sources.

### Supported source formats

| Format | Typical use |
|---|---|
| M3U / M3U8 playlist | Channel names, logos, groups and stream URLs |
| JSON playlist | Structured channel and server information |
| Direct stream URL | Testing a compatible stream in the custom player |

A stream may fail even when its URL opens in another player or browser. Playback depends on the stream format, server availability, CORS policy, HTTPS/mixed-content restrictions, browser support and any access restrictions applied by the stream provider.

## 🧰 Technology

Sarah TV uses standard web technologies and browser-based playback libraries, including:

- HTML, CSS and JavaScript
- HLS.js for compatible HLS streams
- Shaka Player for supported DASH and other streaming formats
- Service Worker and Cache API for app-shell caching and offline fallback
- GitHub Pages for hosting

## 📱 Compatibility

Sarah TV is intended for modern browsers on:

- Android phones and tablets
- Desktop and laptop browsers
- Android TV and compatible TV browsers / WebView environments

Actual playback compatibility varies by device, browser, codec, stream provider and network.

## 🔒 Content & Usage Notice

Sarah TV is a playlist-based player/interface. It does not guarantee the availability, ownership or licensing status of third-party channels, playlists, logos or streams.

- Use only streams and playlist sources that you are authorized to access.
- Third-party sources may change, become unavailable or impose their own access restrictions.
- Channel names and logos belong to their respective owners.
- Sarah TV does not host or re-upload third-party video content.

## 🛠️ Project

- **Repository:** https://github.com/cs87998799/cstv
- **Live website:** https://cs87998799.github.io/cstv/
- **Main page:** `index.html`
- **Offline fallback:** `offline.html`
- **Service worker:** `sw.js`

The project is continuously updated. Features and source availability may change over time.

## 💬 Feedback

Found a bug or have an idea to improve Sarah TV? Please open an issue in the GitHub repository with:

- A short description of the problem
- Your device and browser
- Steps to reproduce the issue
- Relevant error messages or screenshots (remove private information)

---

<p align="center">
  Made with ❤️ for a better viewing experience.<br/>
  <strong>Sarah TV</strong>
</p>
