/* HUGIN ID: the tiles open without a network. Raise CACHE on every change of this folder. */
const CACHE = "kapliadmin-v139";
const CORE = ["./", "index.html", "app.css", "app.js", "work.js", "wait.js", "raven-dark.svg", "raven-calm.svg", "state.js", "sync.js", "checks.js", "log.js", "news-old.js", "backs.js", "plans.js", "steps.js", "plans.html", "plans-page.js", "sql.html", "rules.html", "audit.html", "audit.js", "audit-page.js", "rules.js", "rules-page.js", "places.html", "places.js", "team.html", "team.js", "team-page.js", "sql-data.js", "sql-page.js", "kit.css", "kit.js", "help.js", "guide.js", "seasons.js", "drop.js", "game.js", "stick/2.8.0.webp", "stick/2.9.0.webp", "stick/2.10.0.webp", "guide-ui.js", "new.js", "guide.css", "fresh.js", "updates.html", "updates.js", "updates-data.js", "about.js", "kinds.js", "about/calm.webp", "about/gameicon.webp", "about/chests.webp", "about/dm.webp", "about/moder.webp", "about/english.webp", "about/hints.webp", "about/menu.webp", "about/premium.webp", "about/settings14.webp", "about/skins.webp", "about/splash.webp", "about/tour.webp", "about/trails.webp", "about/tutorial.webp", "manifest.json", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "manifest-gear.json", "manifest-crown.json", "manifest-tiles.json", "../kapli-3d-test/icon-192.png", "../kapli-3d/icon-192.png", "../kapli-admin-test/icon-192.png"];
const CORE_URLS = new Set(CORE.map(u => new URL(u, self.registration.scope).href));
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("kapliadmin-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // the files of the app come from the saved copy at once: a network that hangs must not hold the first screen. The copy is whole, of one version;
  // a newer one is loaded beside it and the page reloads by itself (fresh.js). Everything else (builds of the games, pictures of posts) is asked from the network.
  const net = () => fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request.url.split("?")[0], copy))); } return r; });
  const kept = () => caches.match(e.request, { ignoreSearch: true, cacheName: CACHE }), page = e.request.mode === "navigate";
  e.respondWith(CORE_URLS.has(e.request.url.split(/[?#]/)[0]) ? kept().then(r => r || net()).catch(() => page ? caches.match("index.html", { cacheName: CACHE }) : Response.error())
    : net().catch(() => kept().then(r => r || (page ? caches.match("index.html", { cacheName: CACHE }) : Response.error()))));
});
