# DeSocial

An open-source, distraction-free browser extension for YouTube on both Desktop (`www.youtube.com`) and Mobile (`m.youtube.com`) with built-in Distraction filters, YouTube Content Blocker, Clean Thumbnails, and Interface Customization.

[![Firefox Add-ons](https://img.shields.io/badge/Firefox-Add--ons-FF7139?style=for-the-badge&logo=firefoxbrowser&logoColor=white)](https://addons.mozilla.org/en-US/firefox/addon/desocial/)
[![Microsoft Edge Add-ons](https://img.shields.io/badge/Microsoft%20Edge-Add--ons-0078D7?style=for-the-badge&logo=microsoftedge&logoColor=white)](https://microsoftedge.microsoft.com/addons/detail/desocial-block-youtube-/pohhcbebkdiinggldljhobelceefjedg)

---

## Features

- **Distractions Removal**:
  - Remove Shorts, Home feed recommendations, Comments, Live Chat, Community Posts, Auto-play, and Search annoyances.
  - Optional automatic redirects to Subscriptions or Channel Videos.
  - **Clean Video Thumbnails**: Replace clickbait YouTube thumbnails with neutral video frames (`hq2.jpg`) while preserving live streams, premieres, subscriptions, channels, and playlists.
- **YouTube Content Blocker**:
  - Block channels and videos directly from YouTube's 3-dot context menu on both Desktop and Mobile.
  - Manage blocked **Channels**, **Videos**, and **Title Keywords** from the Options dashboard with live search and multi-entry adding.
- **Interface Customization**:
  - Clean up channel banners, subscriber counts, about sections, video action buttons, and description boxes.
  - Multi-column search grid (`Search Row`), minimalist modes, and bottom navigation cleanup.

---

## Installation

### Browser Stores
- **Firefox**: [Install from Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/desocial/)
- **Microsoft Edge**: [Install from Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/desocial-block-youtube-/pohhcbebkdiinggldljhobelceefjedg)

### Manual Installation — Chrome, Brave, Edge & Opera (Manifest V3)
1. Clone or download this repository.
2. Open `chrome://extensions` (or `brave://extensions` / `edge://extensions`).
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select this directory.

### Manual Installation — Firefox (Manifest V3, Firefox 128+)
1. Run `.\package.ps1` to generate `dist/desocial-firefox.zip` (or swap `manifest.firefox.json` in place of `manifest.json`).
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on...** and select `dist/desocial-firefox.zip` (or `manifest.json`).

### Packaging Releases
Run `.\package.ps1` from this directory to build both store-ready archives in `dist/`:
- `dist/desocial-chrome.zip` (Chrome / Brave / Edge / Opera)
- `dist/desocial-firefox.zip` (Firefox Add-ons)

---

## License

DeSocial is free software licensed under the **GNU General Public License v3.0 (GPL-3.0)**.
See [LICENSE](LICENSE) for the full license text.

---

## Third-Party Credits & Licenses

See [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md) for complete notices.

- **BlockTube** — Copyright (c) [amitbl](https://github.com/amitbl/blocktube), licensed under **GPL-3.0**. Portions of the YouTube InnerTube interception and 3-dot context menu injection logic are adapted from BlockTube.

---

## Disclaimer

DeSocial is an independent browser extension and is not affiliated with or endorsed by YouTube or Google.
