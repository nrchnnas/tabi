// Keeps the last loaded copy on the phone so the site still opens in tunnels and mountains.
const CACHE = 'tabi-v1';
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === location.origin;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !font) return;
  // Network first, falling back to the saved copy when offline.
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const keyReq = sameOrigin ? new Request(url.origin + url.pathname) : req;
    try {
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') cache.put(keyReq, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(keyReq);
      if (hit) return hit;
      throw err;
    }
  })());
});
