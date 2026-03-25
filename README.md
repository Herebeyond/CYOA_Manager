# CYOA Image Manager

A lightweight desktop app to store, organize, and browse community-made CYOA (Choose Your Own Adventure) image sets — replacing dozens of open browser tabs with a searchable local collection.

Built with [Tauri v2](https://v2.tauri.app/) (Rust + React + TypeScript). Runs natively on Windows using the system WebView2 — no Chromium bundled, small footprint.

## Features

- **Add CYOAs** — Import images via drag-and-drop or file browser, name the group, assign tags and a rating
- **Organize pages** — Drag-and-drop reordering of pages within each CYOA
- **Browse collection** — Grid view of all saved CYOAs with thumbnail previews, searchable by name or tag
- **View CYOAs** — Vertically stacked page viewer with zoom controls and smooth/snap scroll modes
- **Tags** — Create, search, and filter by tags across your collection
- **Ratings** — Rate CYOAs from 1–5 stars

## Download

Grab the latest **portable exe** from [Releases](https://github.com/Herebeyond/CYOA_Manager/releases). Just double-click — no installation needed.

> **Prerequisite:** Windows 10/11 with [WebView2](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) runtime installed (comes pre-installed on most Windows 10/11 systems).

## Build from Source

Requires [Node.js](https://nodejs.org/) (LTS) and [Rust](https://rustup.rs/).

```bash
# Install dependencies
npm install

# Run in dev mode (hot-reload)
npm run tauri dev

# Build release exe
npm run tauri build
