# Offline Site Maker

A single-file, offline-first web app that saves websites to your device and plays your media anywhere — with no accounts, no servers, and no tracking.

**Open it:** [`Offline site maker.html`](Offline%20site%20maker.html) — one file, runs entirely in your browser.

## What it does

### Site Saver

- Capture any web page into a self-contained HTML file you can keep forever
- Capture history with re-capture, storage statistics, and full-text-friendly organization
- Unlimited, searchable capture history stored in IndexedDB (no 20-item limit), with clear/undo, export and import
- Material You (M3) theming, 10 UI languages, auto light/dark mode, wallpaper library shared with the player
- Themed startup splash that follows your light or dark theme
- **Reset all settings** card on the main Settings page — restores theme, accent, splash, sound, language and shortcuts while keeping history, presets and built players
- Editable keyboard shortcuts, capture presets (per-site rules), and settings backup (export/import JSON)

### Offline Player (built from the app)

- Build a **library player** whose tracks live in a folder you choose — one player file, survives app updates
- Build **snapshot players** with media embedded (plays anywhere) or linked (small file)
- **Library auto-load**: the folder you grant is remembered in IndexedDB, so on refresh the player re-opens read access and scans the folder automatically — no re-picking and no directory prompt when the grant is still valid
- **Stream on demand**: tracks are resolved from disk as they play instead of preloading every file, so large libraries stay responsive
- **Playlists**: create, rename and switch playlists; reorder the up-next queue
- **Smooth crossfade** between tracks — audio via gain, video via a frozen-frame snapshot overlay so only one decoder runs at a time
- Features: shuffle/repeat, up-next queue, per-track speed memory, bookmarks, video screenshots, A–B loop, sleep timer with gentle fade-out, subtitles, equalizer, visualizer, mouse wheel volume, listening statistics, keyboard shortcuts (press `?`), wallpapers, auto light/dark theme
- Thumbnails are generated when idle (paused, visible, no recent interaction) and rendered in batches, avoiding freezes on long lists
- **Portable copy** — pack your whole library into one file for USB sticks or sharing
- **Resume playback**: positions are remembered and retried until they land, for files of any size
- Controls stay hidden until media is playing, with an auto-hiding control bar for a clean view

## Privacy

Everything runs client-side. Captured pages and media never leave your device. Note: some captures that a browser would normally block (CORS) are routed through public third-party CORS proxies — those requests involve the target site's content passing through the proxy service.

## Project layout

| Path | What it is |
|---|---|
| `Offline site maker.html` | The built, single-file app — **this is the one you open** |
| `offline-player-library.html` | Generated library-player build (produced from the app) |
| `multifile/` | Source files (scripts, styles, translations, wallpapers) used to generate the single-file build |
| `build.js` | Rebuilds the single file from `multifile/` and syncs the service-worker cache version |
| `manifest.json` | PWA install metadata (name, icons, start URL) |
| `sw.js` | Service worker: network-first app shell, cache-first assets |

## Build

Edit files in `multifile/`, then run:

```bash
node build.js
```

This inlines the stylesheet and scripts into `Offline site maker.html` and updates the
`CACHE` name in `sw.js` to match `CURRENT_VERSION` in `multifile/app.js`. The app version
lives in one place — bump `CURRENT_VERSION` only.

## Browser support

Built and tested primarily on Google Chrome. Uses modern APIs (File System Access, IndexedDB, Web Audio, media controls), so other Chromium browsers (Edge, Brave, Opera) should mostly work. Firefox may work with reduced functionality — folder-based library scanning depends on the File System Access API, which Firefox does not implement, so it falls back to manual file selection.
