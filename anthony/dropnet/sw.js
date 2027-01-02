/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

/* DropNet service worker - offline app shell and notifications. */

const VERSION = '5.0';
const CACHE_NAME = 'dropnet-shell-' + VERSION;
const SHARE_CACHE = 'dropnet-share';
const LAUNCH_CACHE = 'dropnet-menu'; // see ux/scripts/launch.js
const SHELL = [
  './',
  'index.html',
  'manifest.json?v=' + VERSION,
  'ux/styles/main.css?v=' + VERSION,
  'ux/styles/bold.css?v=' + VERSION,
  'ux/scripts/i18n.js?v=' + VERSION,
  'ux/scripts/config.js?v=' + VERSION,
  'ux/scripts/state.js?v=' + VERSION,
  'ux/scripts/screens.js?v=' + VERSION,
  'ux/scripts/host-list.js?v=' + VERSION,
  'ux/scripts/zip.js?v=' + VERSION,
  'ux/scripts/zip-worker.js?v=' + VERSION,
  'ux/wasm/zip.wasm?v=' + VERSION,
  'ux/scripts/folders.js?v=' + VERSION,
  'ux/scripts/host.js?v=' + VERSION,
  'ux/scripts/receiver.js?v=' + VERSION,
  'ux/scripts/storage.js?v=' + VERSION,
  'ux/scripts/sums.js?v=' + VERSION,
  'ux/scripts/session.js?v=' + VERSION,
  'ux/scripts/sharing.js?v=' + VERSION,
  'ux/scripts/vanish.js?v=' + VERSION,
  'ux/scripts/backup.js?v=' + VERSION,
  'ux/scripts/network.js?v=' + VERSION,
  'ux/scripts/cards.js?v=' + VERSION,
  'ux/scripts/names.js?v=' + VERSION,
  'ux/scripts/trusted.js?v=' + VERSION,
  'ux/scripts/pairing.js?v=' + VERSION,
  'ux/scripts/trust.js?v=' + VERSION,
  'ux/scripts/stream.js?v=' + VERSION,
  'ux/scripts/previews.js?v=' + VERSION,
  'ux/scripts/tags.js?v=' + VERSION,
  'ux/scripts/player.js?v=' + VERSION,
  'ux/scripts/tools.js?v=' + VERSION,
  'ux/scripts/photo-tags.js?v=' + VERSION,
  'ux/scripts/details.js?v=' + VERSION,
  'ux/scripts/develop.js?v=' + VERSION,
  'ux/scripts/photos.js?v=' + VERSION,
  'ux/scripts/history.js?v=' + VERSION,
  'ux/scripts/nearby.js?v=' + VERSION,
  'ux/scripts/check.js?v=' + VERSION,
  'ux/scripts/board.js?v=' + VERSION,
  'ux/scripts/album.js?v=' + VERSION,
  'ux/scripts/extras.js?v=' + VERSION,
  'ux/scripts/chat.js?v=' + VERSION,
  'ux/scripts/voice.js?v=' + VERSION,
  'ux/scripts/notify.js?v=' + VERSION,
  'ux/scripts/speed.js?v=' + VERSION,
  'ux/scripts/total.js?v=' + VERSION,
  'ux/scripts/lastroom.js?v=' + VERSION,
  'ux/scripts/wifi.js?v=' + VERSION,
  'ux/scripts/done.js?v=' + VERSION,
  'ux/scripts/update.js?v=' + VERSION,
  'ux/scripts/mp4.js?v=' + VERSION,
  'ux/scripts/editor.js?v=' + VERSION,
  'ux/scripts/join.js?v=' + VERSION,
  'ux/scripts/sounds.js?v=' + VERSION,
  'ux/scripts/best.js?v=' + VERSION,
  'ux/scripts/yours.js?v=' + VERSION,
  'ux/scripts/pickups.js?v=' + VERSION,
  'ux/scripts/sheet.js?v=' + VERSION,
  'ux/scripts/rooms.js?v=' + VERSION,
  'ux/scripts/pages.js?v=' + VERSION,
  'ux/scripts/picking.js?v=' + VERSION,
  'ux/scripts/otherway.js?v=' + VERSION,
  'ux/scripts/batch.js?v=' + VERSION,
  'ux/scripts/pieces.js?v=' + VERSION,
  'ux/scripts/touches.js?v=' + VERSION,
  'ux/scripts/wide.js?v=' + VERSION,
  'ux/scripts/mouse.js?v=' + VERSION,
  'ux/scripts/care.js?v=' + VERSION,
  'ux/scripts/dock.js?v=' + VERSION,
  'ux/scripts/receiver-list.js?v=' + VERSION,
  'ux/scripts/focus.js?v=' + VERSION,
  'ux/scripts/scanner.js?v=' + VERSION,
  'ux/scripts/camera.js?v=' + VERSION,
  'ux/scripts/shapes.js?v=' + VERSION,
  'ux/scripts/motion.js?v=' + VERSION,
  'ux/scripts/effects.js?v=' + VERSION,
  'ux/scripts/arrive.js?v=' + VERSION,
  'ux/scripts/tour.js?v=' + VERSION,
  'ux/scripts/buttons.js?v=' + VERSION,
  'ux/scripts/choices.js?v=' + VERSION,
  'ux/scripts/mylook.js?v=' + VERSION,
  'ux/scripts/bold.js?v=' + VERSION,
  'ux/scripts/about.js?v=' + VERSION,
  'ux/scripts/people.js?v=' + VERSION,
  'ux/scripts/heap.js?v=' + VERSION,
  'ux/scripts/mini.js?v=' + VERSION,
  'ux/scripts/try.js?v=' + VERSION,
  'ux/scripts/theme.js?v=' + VERSION,
  'ux/scripts/settings.js?v=' + VERSION,
  'ux/scripts/utils.js?v=' + VERSION,
  'ux/scripts/undo.js?v=' + VERSION,
  'ux/scripts/eggs.js?v=' + VERSION,
  'ux/scripts/actions.js?v=' + VERSION,
  'ux/scripts/launch.js?v=' + VERSION,
  'ux/scripts/main.js?v=' + VERSION,
  'ux/older-versions.html?v=' + VERSION,
  'ux/scripts/vendor/peerjs.min.js?v=' + VERSION,
  'ux/scripts/vendor/qrcode.js?v=' + VERSION,
  'ux/scripts/vendor/jsqr.min.js?v=' + VERSION,
  'ux/images/dropnet.svg?v=' + VERSION,
  'ux/images/drop.svg?v=' + VERSION,
  'ux/images/pick.svg?v=' + VERSION,
  'ux/images/dropnet-192.png?v=' + VERSION,
  'ux/images/dropnet-512.png?v=' + VERSION,
  'ux/fonts/Varela_Round/VarelaRound-Regular.woff2',
  'ux/fonts/Google_Sans_Flex/GoogleSansFlex-Title.woff2',
  'ux/fonts/Google_Sans_Flex/GoogleSansFlex-Title-ext.woff2',
  'ux/fonts/Google_Sans_Flex/GoogleSansFlex-Text.woff2',
  'ux/fonts/Google_Sans_Flex/GoogleSansFlex-Text-ext.woff2',
  'ux/fonts/Varela_Round/VarelaRound-Regular.woff',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(SHELL.map(async (url) => {
      try { await cache.add(new Request(url, { cache: 'reload' })); }
      catch (err) { /* keep going if one asset is unavailable */ }
    }));
    // Languages that were in use before this update.
    const used = new Set();
    for (const name of await caches.keys()) {
      if (!name.startsWith('dropnet-shell-')) continue;
      for (const req of await (await caches.open(name)).keys()) {
        const found = /ux\/languages\/([\w-]+)\.js/.exec(req.url);
        if (found) used.add(found[1]);
      }
    }
    for (const id of used) await cache.add(new Request(`ux/languages/${id}.js?v=${VERSION}`, { cache: 'reload' })).catch(() => {});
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

// A file that is still on another device (see ux/scripts/stream.js). The page fetches each part.
const STREAM_PART = 8 * 1024 * 1024;
async function streamPart(req, url) {
  const [page, uid] = url.pathname.split('/stream/')[1].split('/');
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || '');
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const ask = (start, end) => new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ size: 0 }), 150000);
    for (const client of pages) { // only the page with this id answers
      const channel = new MessageChannel();
      channel.port1.onmessage = (e) => { clearTimeout(timer); resolve(e.data); };
      client.postMessage({ t: 'dropnet-range', page, uid: Number(uid), start, end, ranged: !!range }, [channel.port2]);
    }
  });
  const start = range ? Number(range[1]) : 0;
  const asked = range && range[2] ? Number(range[2]) : null;
  const first = await ask(start, asked);
  if (!first.data) {
    return first.size && start >= first.size
      ? new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${first.size}` } })
      : new Response(null, { status: 503 });
  }
  // Players that name an end get all of it: some (iPhone) give up on a shorter answer. Players that
  // name none ask on by themselves, so they get a limited part. Pictures are asked for as a whole.
  const end = Math.min(first.size - 1, !range ? Infinity : asked === null ? start + STREAM_PART - 1 : asked);
  const headers = {
    'Content-Type': first.type || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff', 'Content-Length': String(end - start + 1),
    ...(range ? { 'Content-Range': `bytes ${start}-${end}/${first.size}` } : {}),
  };
  let at = start;
  let part = first;
  const body = new ReadableStream({
    async pull(control) { // called only when the player has room for more
      if (!part) part = await ask(at, end);
      if (!part.data) { control.error(new Error('lost')); return; }
      control.enqueue(new Uint8Array(part.data));
      at += part.data.byteLength;
      part = null;
      if (at > end) control.close();
    },
  }, { highWaterMark: 0 });
  return new Response(body, { status: range ? 206 : 200, headers });
}

// manifest.json with how this device opens DropNet.
async function ownManifest(req) {
  const usual = (await caches.match(req)) || (await fetch(req));
  try {
    const launch = await caches.match('launch-handler', { cacheName: LAUNCH_CACHE });
    if (!launch || !usual.ok) return usual;
    const made = { ...await usual.clone().json(), launch_handler: await launch.json() };
    return new Response(JSON.stringify(made), { headers: { 'Content-Type': 'application/manifest+json' } });
  } catch (err) { return usual; }
}

// Parks shared items in a cache, then opens the Drop files screen, which collects them.
async function receiveShare(req) {
  try {
    const form = await req.formData();
    await caches.delete(SHARE_CACHE);
    const cache = await caches.open(SHARE_CACHE);
    let n = 0;
    for (const file of form.getAll('files')) {
      if (!file || typeof file === 'string') continue;
      await cache.put('shared-file-' + (n++), new Response(file, { headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'X-File-Name': encodeURIComponent(file.name || 'file'),
      } }));
    }
    const parts = [form.get('text'), form.get('url')].filter((x) => typeof x === 'string' && x.trim());
    const text = [...new Set(parts)].join('\n') || (n ? '' : String(form.get('title') || ''));
    if (text) await cache.put('shared-text', new Response(text));
  } catch (err) { /* open the app anyway */ }
  return Response.redirect('index.html?shared=1', 303);
}

// A page that was opened without this worker (first visit, forced reload) asks to be served by it.
self.addEventListener('message', (event) => {
  if (event.data && event.data.t === 'dropnet-claim') event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Android Share menu (share_target in manifest.json).
  if (req.method === 'POST' && url.pathname.endsWith('/share-target')) {
    event.respondWith(receiveShare(req));
    return;
  }
  if (req.method !== 'GET') return;

  if (url.pathname.startsWith(new URL('stream/', self.registration.scope).pathname)) {
    event.respondWith(streamPart(req, url));
    return;
  }

  if (url.pathname.endsWith('/manifest.json')) { event.respondWith(ownManifest(req)); return; }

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

// Tapping a notification brings DropNet forward on the right screen.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const { screen, request } = event.notification.data || {};
  event.waitUntil((async () => {
    const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const page = pages.find((p) => p.url.startsWith(self.registration.scope));
    if (!page) { await self.clients.openWindow('./'); return; }
    if (event.action) {
      // Every open DropNet page gets the answer; only the one that asked knows the request.
      for (const p of pages) p.postMessage({ t: 'dropnet-answer', request, action: event.action });
      return;
    }
    page.postMessage({ t: 'dropnet-open', screen });
    try { await page.focus(); } catch (err) { /* not allowed */ }
  })());
});
