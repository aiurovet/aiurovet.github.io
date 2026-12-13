# Anthkeys

A searchable keyboard-shortcut reference for Windows, macOS, Linux, ChromeOS and popular apps (Office, Adobe, IDEs, browsers and more). Works offline as an installable PWA, in 21 languages.
Part of [aiurovet.github.io](https://aiurovet.github.io/anthony/anthkeys/anthkeys.html).

**Live site:** `https://aiurovet.com/anthony/anthkeys/anthkeys.html`

---

## Files

| Path | Purpose |
| --- | --- |
| `anthkeys.html` | The app page: top bar, search, shortcut tables, settings panel, splash-screen inline scripts, What's-new list |
| `js/anthkeys.js` | Main app: shortcut data + rendering, **English i18n dict + one dict per language**, settings, sync, banners, tour, diagnostics |
| `js/i18n-recent.js` | Recent translation additions for the 20 non-English languages (merged by the lookup chain) |
| `js/i18n-wn.js` | What's-new release-note translations, per language per version |
| `css/anthkeys.css` | All styles: themes, splash + presets, banners, settings |
| `sw.js` | Service worker: offline precache, silent update checks |
| `manifest.json`, icons | PWA install assets |
| `tools/i18n_lint.py` | Translation-coverage linter (see below) |

## Key systems

**Versioning** — The app version (shown in About) is read from the `anthkeys.js?v=X` script URL. Update detection (`verCmp`) compares versions found in the page, the service-worker cache and the freshly deployed HTML.

**Service worker** — Precaches the app and serves assets cache-first; pages are network-first so HTML updates arrive on the next visit. `self.skipWaiting()` + `clients.claim()` apply new builds quickly. The cache name (`const CACHE = 'anthkeys-vX'`) **must change whenever content you want delivered changes** — that is what triggers a fresh precache. A silent update check compares the deployed version with the running one and lights the settings dot.

**Startup splash** — Inline script in `anthkeys.html`. Presets: `default`, `minimal`, `bounce`, `spin`, `glow`, `pulse`, `shake`, `flash`, `wave`, `aurora` (logo hue-cycles). "Show loading progress on startup" (details mode) adds a progress bar and stretches the hold to 2–5 s. The splash always appears: with Reduce animations (toggle or OS setting) it renders **static**; Performance mode never hides it.

**Banners** — `#welcomeBanner` (true first launch only) introduces the site; `#updateBanner` lists What's-new bullets published since the visitor's last seen version (`anthkeys-seen-version`). The settings dot (15px) appears when a new version exists, opens What's new on tap, and shows a "Check out what's new in Anthkeys vX" tooltip on hover. The About version badge and the banner version chip play one of 22 random tap animations and are unselectable.

**i18n (21 languages)** — Lookup order per key: language dict (inside `js/anthkeys.js`) → `I18N_RECENT[lang]` → English fallback. HTML text uses `data-i18n`, `data-i18n-placeholder`, `data-i18n-title`. What's-new bullets are swapped per language by `applyWhatsNewLanguage()` from `I18N_WN[lang][version]` (arrays map 1:1 to the entry's `<li>` items). Settings persist in localStorage `anthkeys-settings`; version bookkeeping lives in `anthkeys-*-version` keys.

**Diagnostics** — Add `?debug=1` to the URL for the diagnostics panel (version, storage, errors, service worker, startup boot log).

## Adding a shortcut

Shortcuts are plain `<tr>` rows in `anthkeys.html`, grouped under `<tr class="category">` headers.

1. Open `anthkeys.html` and find the panel for the platform or app
   (e.g. `<div class="panel" id="apps">` for the Apps tab).
2. Add a row inside the right `<tbody>`:

   ```html
   <tr><td data-i18n="app.gmail-reply">Reply</td><td><kbd>R</kbd></td></tr>
   ```

3. Add the English label in `js/anthkeys.js` inside the `i18n.en` block, using the same key:

   ```js
   'app.gmail-reply': 'Reply',
   ```

   The UI falls back to the English label for every other language until a
   translation is added, so a shortcut always displays correctly.

### `<kbd>` syntax

- Single key: `<kbd>C</kbd>`
- Combination: `<kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>F</kbd>`
- Key sequence (press one after the other): `<kbd>G</kbd> <kbd>I</kbd>`
- Modifier names: `Ctrl`, `Alt`, `Shift`, `Win`, `Cmd`, `Search`, arrows (`←`, `↑`, `↓`, `→`)

## Adding a language

Languages are full `i18n.<code>` objects in `js/anthkeys.js` (currently: ar, cs, da,
de, es, fi, fr, hi, hu, it, ja, ko, nl, no, pl, pt, ru, sv, tr, vi).

1. Copy the `i18n.en` block as a template and replace every value with the translation.
   Keys must match exactly; missing keys fall back to English automatically.
2. Register the language code so the language picker can offer it:

   ```html
   <button class="theme-opt" data-lang="xx">... <span data-i18n="lang.xx">XX</span></button>
   ```

   and add the picker label, e.g. `'lang.xx': 'XX'`, to every `i18n.<code>` block.
3. Add the language to the `<option>`/picker list in `anthkeys.html`.
4. Add a `I18N_WN.<code>` block in `js/i18n-wn.js` for What's-new translations.

> Tip: keep the whole `i18n` object valid JSON-style JavaScript and don't break the
> `'lang.auto': 'Device language'` default, which drives `navigator.language`.

## Release checklist

1. Bump `js/anthkeys.js?v=X` in `anthkeys.html` — this **is** the app version (e.g. `54.14`).
2. Bump `css/anthkeys.css?v=N` in `anthkeys.html` if CSS changed.
3. Bump `sw.js?v=N` in the `navigator.serviceWorker.register(...)` call and `const CACHE = 'anthkeys-vX'` in `sw.js`.
4. Add a `<div class="wn-entry">` for the new version at the top of the What's-new list in `anthkeys.html` (English bullets).
5. Translate the new bullets in `js/i18n-wn.js` for all 20 languages: es, fr, de, it, pt, nl, ja, ru, ko, pl, tr, vi, ar, hi, sv, da, fi, no, cs, hu (array items map to the `<li>` order).
6. If new UI strings were added, cover all 21 languages: English in `js/anthkeys.js` (the `en:` dict), the other 20 in `js/i18n-recent.js`.
7. Run the linter — it must end with `RESULT: PASS (0 errors)`:
   ```
   python tools/i18n_lint.py
   ```
8. Test locally (`python -m http.server` from the repo root, then open `/anthony/anthkeys/anthkeys.html`), commit, push. GitHub Pages deploys automatically; the service worker delivers the new build to visitors on their next visit.

## Line endings (important)

`anthkeys.html`, `sw.js`, `css/anthkeys.css`, `js/i18n-recent.js` and `js/i18n-wn.js` use **CRLF**; `js/anthkeys.js` uses **LF**. Preserve them when editing — scripts and checks assume they stay stable.

## i18n linter

`python tools/i18n_lint.py` checks, per language:
- **R1/R2** — every key used on the surface (HTML `data-i18n` + JS `data-i18n`/`tx()`/`t()`) is translated everywhere (untranslated/dead = error)
- **R3** — partial keys present in some dictionaries but missing elsewhere
- **R4/R5** — every What's-new version in the HTML has translations in all 20 languages, and no stale entries

The goal state is `RESULT: PASS (0 errors)`.

## License

MIT. Copyright (C) Alexander Iurovetski 2023.
