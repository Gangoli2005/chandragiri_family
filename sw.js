/**
 * Chandragiri Family PWA — Fast-Load & Offline Service Worker
 * - Caches core HTML, CSS, JS, app icons, and key family images
 * - Network-first for HTML & JS so family members always get fresh updates when online
 * - Cache-first for static assets & icons for instant native-app launch speed
 * - Never caches Supabase API calls, uploads, or external audio/video streams
 */
const CACHE_NAME = "chandragiri-family-v72";
const CORE_ASSETS = [
  "/",
  "/index.html",
  "/events.html",
  "/gallery.html",
  "/cards.html",
  "/create-video.html",
  "/chat.html",
  "/reels.html",
  "/videos.html",
  "/branch.html",
  "/call.html",
  "/manifest.json",
  "/styles.css",
  "/css/family-theme.css",
  "/css/cards-2026.css",
  "/css/luxury-gold-cards.css",
  "/css/events-page.css",
  "/css/gallery-page.css",
  "/css/gallery-enhanced.css",
  "/css/video-studio.css",
  "/css/chat.css",
  "/css/reels.css",
  "/css/videos.css",
  "/css/branch-page.css",
  "/css/mobile-only.css",
  "/css/installed-app.css",
  "/css/desktop-sidebar.css",
  "/css/modern-cards-studio.css",
  "/css/call-room.css",
  "/css/royal-luxury-system.css",
  "/css/cards-3d.css",
  "/css/cards-clean.css",
  "/css/video-studio-pro.css",
  "/css/celebration-motion.css",
  "/js/data.js",
  "/js/celebrations.js",
  "/js/events.js",
  "/js/cloud-config.js",
  "/js/member-photos.js",
  "/js/admin-lock.js",
  "/js/wish-sender.js",
  "/js/family-tree.js",
  "/js/events-page.js",
  "/js/gallery-page.js",
  "/js/split-cards.js",
  "/js/luxury-gold-cards.js",
  "/js/family-roster.js",
  "/js/voice-call-global.js",
  "/js/chat-app.js",
  "/js/reels-music-picker.js",
  "/js/reels-camera.js",
  "/js/reels-templates.js",
  "/js/reels-app.js",
  "/js/videos-page.js",
  "/js/branch-page.js",
  "/js/family-call.js",
  "/js/video-studio.js",
  "/js/vendor/mp4-muxer.min.js",
  "/js/video-save-helper.js",
  "/js/songs.js",
  "/js/mobile-nav.js",
  "/js/desktop-sidebar.js",
  "/js/desktop-home.js",
  "/js/card-to-reel.js",
  "/js/tilt-3d.js",
  "/js/cards-clean.js",
  "/js/video-studio-pro.js",
  "/js/celebration-motion.js",
  "/js/app-mode.js",
  "/js/celebration-spotlight.js",
  "/js/pwa.js",
  "/assets/icons/icon-192.png",
  "/assets/icons/icon-512.png",
  "/assets/icons/apple-touch-icon.png",
  "/assets/icons/app-icon.svg",
  "/assets/family-founders.jpg",
  "/assets/hero-banner.jpg",
];

const OFFLINE_HTML = `<!doctype html>
<html lang="te"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>Offline — Chandragiri Family</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#fffdf9;color:#1e293b;font-family:system-ui,sans-serif;text-align:center;}
  .box{max-width:360px;background:#fff;border:2px solid #e5c37e;border-radius:22px;padding:28px 22px;box-shadow:0 12px 30px rgba(124,45,18,.1);}
  h1{margin:8px 0 6px;color:#7c2d12;font-size:1.35rem;}
  p{margin:0 0 18px;color:#64748b;font-size:.92rem;line-height:1.5;}
  button{padding:11px 22px;border:none;border-radius:999px;background:#7c2d12;color:#fff;font-weight:700;font-size:.9rem;cursor:pointer;}
</style></head>
<body><div class="box"><div style="font-size:2.6rem;">🪔</div>
<h1>చంద్రగిరి కుటుంబం</h1>
<p>You appear to be offline right now. Please check your mobile data or Wi-Fi and try again.</p>
<button onclick="location.reload()">Try Again</button></div></body></html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(CORE_ASSETS.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Skip live cloud APIs, auth, external video/audio streams & analytics
  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    url.pathname.includes("/storage/") ||
    url.pathname.includes("/rest/")
  ) {
    return;
  }

  const isHtml = req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html");
  const isCode = /\.(js|css|json)$/i.test(url.pathname);

  if (isHtml || isCode) {
    // Network-first so family members always get the latest updates online
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return resp;
        })
        .catch(() =>
          caches.match(req).then((cached) => {
            if (cached) return cached;
            if (isHtml) {
              return new Response(OFFLINE_HTML, {
                headers: { "Content-Type": "text/html; charset=utf-8" },
              });
            }
            return new Response("", { status: 503 });
          })
        )
    );
    return;
  }

  // Cache-first for icons, images, and static assets
  event.respondWith(
    caches.match(req).then(
      (cached) =>
        cached ||
        fetch(req).then((resp) => {
          if (resp && resp.ok && !url.pathname.endsWith(".mp4")) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return resp;
        })
    )
  );
});

/* ---------------- Rich Web Push Notifications (Midnight + Instant Family Posts) ---------------- */
self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { title: "Chandragiri Family 🎉", body: event.data ? event.data.text() : "New update on Chandragiri Family!" };
  }

  const title = payload.title || "Chandragiri Family 🎉";
  const options = {
    body: payload.body || "Tap to open the Chandragiri Family App!",
    icon: payload.icon || "/assets/icons/icon-192.png",
    badge: payload.badge || "/assets/icons/icon-192.png",
    tag: payload.tag || "cf-celebration",
    vibrate: [200, 100, 200],
    actions: [{ action: "view", title: "👀 View Now" }],
    data: { url: payload.url || "/index.html" },
  };
  if (payload.image) {
    options.image = payload.image;
  }

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/cards.html";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.includes(self.location.origin) && "focus" in client) {
          if ("navigate" in client) client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
