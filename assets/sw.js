/* Chess Academy service worker: caches the app shell and small assets so
   the installed app opens full-screen and works offline. Lesson videos are
   large and range-requested, so they are left to the network. */
var CACHE = "chess-academy-v1";
var CORE = [
  "../",
  "../index.html",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "apple-touch-icon.png",
  "stockfish.mjs",
  "stockfish.wasm",
  "pieces/wP.svg", "pieces/wN.svg", "pieces/wB.svg", "pieces/wR.svg",
  "pieces/wQ.svg", "pieces/wK.svg", "pieces/bP.svg", "pieces/bN.svg",
  "pieces/bB.svg", "pieces/bR.svg", "pieces/bQ.svg", "pieces/bK.svg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(CORE.map(function (url) {
        return cache.add(url).catch(function () { /* keep installing */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\.mp4$/i.test(url.pathname)) return; // videos: network, range requests
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      // App shell: cache first for instant open, refresh in background.
      return hit || network;
    })
  );
});
