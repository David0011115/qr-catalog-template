/* Капли 3D, панель модерации: the shell opens without a network, the data always comes from the server and is never stored here. */
const CACHE = "kapliadmintest-v2";
const CORE = ["./", "index.html", "css/admin.css", "js/texts.js", "js/admin.js", "supabase.js", "manifest.json", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("kapliadmintest-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request.url.split("?")[0], copy))); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true, cacheName: CACHE }).then(r => r || (e.request.mode === "navigate" ? caches.match("index.html", { cacheName: CACHE }) : Response.error()))));
});
