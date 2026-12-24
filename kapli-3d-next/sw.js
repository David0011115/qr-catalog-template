// The candidate of 2.8.0 is out: removes its files from the phone and itself. Touches only the caches of the candidate.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('kapli3dnext-')) await caches.delete(k); await self.registration.unregister(); for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {}); })()));
