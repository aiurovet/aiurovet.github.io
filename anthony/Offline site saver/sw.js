var CACHE = 'osm-v22.3';
var ASSETS = ['Offline site maker.html', 'multifile/app.js', 'multifile/styles.css', 'multifile/translations.js', 'multifile/wallpapers.js', 'multifile/router.js', 'multifile/yt-fallback.js', 'multifile/nav-inject.js', 'multifile/index.html', 'oss-icon.svg', 'oss-icon-maskable.svg', 'manifest.json'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(ASSETS);
  }).catch(function () {}));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function isNavigation(req) {
  var accept = req.headers.get('accept') || '';
  return req.mode === 'navigate' || accept.indexOf('text/html') >= 0;
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return; // never cache cross-origin captures or proxy traffic

  // App shell: network-first, so a freshly built version is picked up right
  // away. Fall back to the cached copy when offline.
  if (isNavigation(req)) {
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match(req).then(function (r) {
        return r || caches.match('Offline site maker.html');
      });
    }));
    return;
  }

  // Static assets: cache-first with a background refresh.
  e.respondWith(caches.match(req).then(function (cached) {
    var network = fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () { return cached; });
    return cached || network;
  }));
});
