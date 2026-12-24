/* Капли Админ: the tiles open without a network. Raise CACHE on every change of this folder. */
const CACHE = "kapliadmin-v36";
const CORE = ["./", "index.html", "app.css", "app.js", "state.js", "checks.js", "log.js", "plans.js", "plans.html", "plans-page.js", "kit.css", "kit.js", "help.js", "guide.js", "seasons.js", "guide-ui.js", "guide.css", "fresh.js", "updates.html", "updates.js", "updates-data.js", "about.js", "kinds.js", "about/calm.webp", "about/chests.webp", "about/dm.webp", "about/moder.webp", "about/english.webp", "about/hints.webp", "about/menu.webp", "about/premium.webp", "about/settings14.webp", "about/skins.webp", "about/splash.webp", "about/tour.webp", "about/trails.webp", "about/tutorial.webp", "manifest.json", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "manifest-gear.json", "manifest-crown.json", "manifest-tiles.json", "logo/gear/icon-192.png", "logo/crown/icon-192.png", "logo/tiles/icon-192.png", "../kapli-3d-test/icon-192.png", "../kapli-3d/icon-192.png", "../kapli-admin-test/icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("kapliadmin-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request.url.split("?")[0], copy))); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true, cacheName: CACHE }).then(r => r || (e.request.mode === "navigate" ? caches.match("index.html", { cacheName: CACHE }) : Response.error()))));
});
