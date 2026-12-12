#!/usr/bin/env node
/*
 * Build script for Offline Site Saver.
 *
 * Inlines multifile/styles.css and every <script src="..."> from
 * multifile/index.html into a single self-contained "Offline site maker.html".
 * Also keeps the service-worker cache name in sync with CURRENT_VERSION.
 *
 * Usage: node build.js
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'multifile');
const ENTRY = path.join(SRC, 'index.html');
const OUT = path.join(ROOT, 'Offline site maker.html');
const SW = path.join(ROOT, 'sw.js');

function read(file) {
  return fs.readFileSync(file, 'utf8');
}

// Match the formatting used by the existing single-file build: normalize line
// endings, trim trailing spaces, drop blank lines, trim the ends.
function squeeze(text) {
  return text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/, ''))
    .filter((line) => line.trim() !== '')
    .join('\n')
    .replace(/^\n+|\n+$/g, '');
}

function appVersion() {
  const app = read(path.join(SRC, 'app.js'));
  const match = app.match(/CURRENT_VERSION\s*=\s*'([^']+)'/);
  if (!match) throw new Error('CURRENT_VERSION not found in multifile/app.js');
  return match[1];
}

function buildHtml() {
  let html = read(ENTRY);

  // Inline the manifest as a data URI. Browsers block a relative manifest
  // fetch from file:// (opaque origin), which logs CORS errors in the console.
  const manifestFile = path.join(ROOT, 'manifest.json');
  if (fs.existsSync(manifestFile)) {
    const manifest = JSON.parse(read(manifestFile));
    if (Array.isArray(manifest.icons)) {
      manifest.icons.forEach((icon) => {
        const iconFile = path.join(ROOT, icon.src);
        if (fs.existsSync(iconFile)) {
          icon.src = 'data:' + (icon.type || 'image/svg+xml') + ',' +
            encodeURIComponent(read(iconFile));
        }
      });
    }
    const uri = 'data:application/manifest+json,' +
      encodeURIComponent(JSON.stringify(manifest));
    html = html.replace(
      /<link\s+rel="manifest"\s+href="[^"]+"\s*\/?>/,
      '<link rel="manifest" href="' + uri + '">'
    );
  }

  // Stylesheet -> inline <style>
  html = html.replace(
    /<link\s+rel="stylesheet"\s+href="([^"]+)"\s*\/?>/g,
    (full, href) => {
      const file = path.join(SRC, href);
      if (!fs.existsSync(file)) throw new Error('Missing stylesheet: ' + href);
      return '<style>\n' + squeeze(read(file)) + '\n</style>';
    }
  );

  // Local scripts -> inline <script>
  html = html.replace(
    /<script\s+src="([^"]+)"\s*><\/script>/g,
    (full, src) => {
      const file = path.join(SRC, src);
      if (!fs.existsSync(file)) throw new Error('Missing script: ' + src);
      return '<script>\n' + squeeze(read(file)) + '\n</script>';
    }
  );

  return html.replace(/\r\n?/g, '\n');
}

function writeSw(version) {
  let sw = read(SW);
  const cache = 'osm-v' + version;
  if (!/var CACHE = '[^']*';/.test(sw)) {
    throw new Error("Could not find CACHE declaration in sw.js");
  }
  const next = sw.replace(/var CACHE = '[^']*';/, "var CACHE = '" + cache + "';");
  if (next !== sw) fs.writeFileSync(SW, next);
  return cache;
}

function writeShellFiles(version) {
  const libPath = path.join(ROOT, 'offline-player-library.html');
  if (!fs.existsSync(libPath)) {
    throw new Error('offline-player-library.html not found - regenerate the library player before building');
  }
  const shell = read(libPath);
  const m = shell.match(/data-pv="([^"]+)"/);
  if (!m || m[1] !== version) {
    throw new Error('offline-player-library.html is v' + (m ? m[1] : '?') + ' but the app is v' + version +
      ' - regenerate the library player first, then rebuild');
  }
  fs.writeFileSync(path.join(ROOT, 'player-shell.html'), shell);
  fs.writeFileSync(path.join(ROOT, 'player-version.json'), '{"v":"' + version + '"}');
  fs.writeFileSync(path.join(ROOT, 'app-version.json'), '{"v":"' + version + '"}');
}

function main() {
  const version = appVersion();
  const html = buildHtml();
  fs.writeFileSync(OUT, html);
  const cache = writeSw(version);
  writeShellFiles(version);

  const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log('Built ' + path.relative(ROOT, OUT) + ' (v' + version + ', ' + kb + ' KB)');
  console.log('Service worker cache: ' + cache);
}

main();
