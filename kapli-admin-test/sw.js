/* Капли 3D, панель модерации: the shell opens without a network, the data always comes from the server and is never stored here. */
const CACHE = "kapliadmintest-v10";
const CORE = ["./", "index.html", "css/admin.css", "css/light.css", "js/texts.js", "js/admin.js", "supabase.js", "manifest.json", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("kapliadmintest-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request.url.split("?")[0], copy))); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true, cacheName: CACHE }).then(r => r || (e.request.mode === "navigate" ? caches.match("index.html", { cacheName: CACHE }) : Response.error()))));
});
// a push is empty on purpose: nothing about players leaves the server. An open panel tells about the case itself.
self.addEventListener("push", e => { e.waitUntil(self.clients.matchAll({ type: "window" }).then(cs => cs.some(c => c.focused) ? null : self.registration.showNotification("Новое дело", { body: "Откройте панель модерации.", tag: "kapli-case", renotify: true, icon: "icon-192.png", badge: "icon-192.png", lang: "ru" }))); });
self.addEventListener("notificationclick", e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => { const c = cs.find(x => x.url.startsWith(self.registration.scope)); return c ? c.focus() : self.clients.openWindow("./"); })); });
