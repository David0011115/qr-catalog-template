/* Капли 3D, панель модерации: the shell opens without a network, the data always comes from the server and is never stored here. */
const CACHE = "kapliadminmain-v6";
const CORE = ["./", "index.html", "css/admin.css", "css/light.css", "raven-dark.svg", "raven-calm.svg", "js/base.js", "js/texts.js", "js/admin.js", "supabase.js", "manifest.json", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
const CORE_URLS = new Set(CORE.map(u => new URL(u, self.registration.scope).href));
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("kapliadminmain-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // the shell comes from the saved copy at once: a network that hangs must not hold the first screen. A newer one is loaded beside it, admin.js reloads or offers it
  const net = () => fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request.url.split("?")[0], copy))); } return r; });
  const kept = () => caches.match(e.request, { ignoreSearch: true, cacheName: CACHE }), page = e.request.mode === "navigate";
  e.respondWith(CORE_URLS.has(e.request.url.split(/[?#]/)[0]) ? kept().then(r => r || net()).catch(() => page ? caches.match("index.html", { cacheName: CACHE }) : Response.error())
    : net().catch(() => kept().then(r => r || (page ? caches.match("index.html", { cacheName: CACHE }) : Response.error()))));
});
// a push is empty on purpose: nothing about players leaves the server. An open panel tells about the case itself.
self.addEventListener("push", e => { e.waitUntil(self.clients.matchAll({ type: "window" }).then(cs => cs.some(c => c.focused) ? null : self.registration.showNotification("Новое дело", { body: "Откройте панель модерации.", tag: "kapli-case", renotify: true, icon: "icon-192.png", badge: "icon-192.png", lang: "ru" }))); });
self.addEventListener("notificationclick", e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => { const c = cs.find(x => x.url.startsWith(self.registration.scope)); return c ? c.focus() : self.clients.openWindow("./"); })); });
// sum afed4e669bacdda1
