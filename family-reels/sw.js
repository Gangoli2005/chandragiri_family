const CACHE_NAME = "family-reels-v5";
const CORE_ASSETS = [
  "/family-reels/",
  "/family-reels/index.html",
  "/family-reels/manifest.json",
  "/family-reels/css/reels.css",
  "/family-reels/css/family-reels-auth.css",
  "/family-reels/css/fr-social.css",
  "/family-reels/js/cloud-config.js",
  "/family-reels/js/ai-reels-data.js",
  "/family-reels/js/family-reels-auth.js",
  "/family-reels/js/fr-social.js",
  "/family-reels/js/reels-music-picker.js",
  "/family-reels/js/reels-camera.js",
  "/family-reels/js/vendor/mp4-muxer.min.js",
  "/family-reels/js/video-save-helper.js",
  "/family-reels/js/reels-templates.js",
  "/family-reels/js/reels-app.js",
  "/assets/icons/icon-192.png",
  "/assets/icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/\.html$|\.(js|css)$/i.test(url.pathname) || url.pathname === "/") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }
  event.respondWith(caches.match(req).then((cached) => cached || fetch(req)));
});
