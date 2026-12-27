/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

/* DropNet service worker - offline app shell and notifications. */

const VERSION = '0.2.56';
const CACHE_NAME = 'dropnet-shell-' + VERSION;
const SHELL = [
  './',
  'index.html',
  'manifest.json?v=' + VERSION,
  'ux/styles/main.css?v=' + VERSION,
  'ux/scripts/i18n.js?v=' + VERSION,
  'ux/scripts/main.js?v=' + VERSION,
  'ux/scripts/vendor/peerjs.min.js?v=' + VERSION,
  'ux/scripts/vendor/qrcode.js?v=' + VERSION,
  'ux/images/dropnet.svg?v=' + VERSION,
  'ux/images/drop.svg?v=' + VERSION,
  'ux/images/pick.svg?v=' + VERSION,
  'ux/images/dropnet-192.png?v=' + VERSION,
  'ux/images/dropnet-512.png?v=' + VERSION,
  'ux/fonts/Varela_Round/VarelaRound-Regular.woff2',
  'ux/fonts/Varela_Round/VarelaRound-Regular.woff',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(SHELL.map(async (url) => {
      try { await cache.add(new Request(url, { cache: 'reload' })); }
      catch (err) { /* keep going if one asset is unavailable */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) =>
      name.startsWith('dropnet-shell-') && name !== CACHE_NAME
    ).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Update checks must always reach the network.
  if (url.pathname.endsWith('/version.json')) return;

  // Pages: network first, cached shell when offline.
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req, { cache: 'no-store' });
        if (fresh.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./', fresh.clone());
          await cache.put('index.html', fresh.clone());
        }
        return fresh;
      } catch (err) {
        return (await caches.match('./')) || (await caches.match('index.html'));
      }
    })());
    return;
  }

  // Static assets: cache first, then fetch and store.
  event.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) return cached;
    try {
      const fresh = await fetch(req);
      if (fresh.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(req, fresh.clone());
      }
      return fresh;
    } catch (err) {
      return cached || Response.error();
    }
  })());
});
