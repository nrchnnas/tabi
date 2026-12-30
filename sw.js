// Keeps the last loaded copy on the phone so the site still opens in tunnels and mountains.
const CACHE = 'tabi-v1'; // sw 3
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'splash.js', 'icon.svg', 'icon-192.png', 'manifest.webmanifest', 'd/data.bin', 'version.json'];
self.addEventListener('install', (e) => {
  self.skipWaiting();
  // Save the app itself straight away so it opens with no signal.
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => fetch(u, { cache: 'no-cache' }).then(r => r.ok && c.put(new URL(u, location.href).origin + new URL(u, location.href).pathname, r)).catch(() => {})))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === location.origin;
  const font = /fonts\.(googleapis|gstatic)\.com$|^upload\.wikimedia\.org$/.test(url.hostname); // fonts and place photos
  if (!sameOrigin && !font) return;
  // Network first, falling back to the saved copy when offline.
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const keyReq = sameOrigin ? new Request(url.origin + url.pathname) : req;
    try {
      // Always ask the server first, past the browser's own cache, so a new version shows at once.
      const res = await fetch(sameOrigin ? new Request(url.href, { cache: 'no-cache', credentials: 'same-origin' }) : req);
      if (res.ok || res.type === 'opaque') cache.put(keyReq, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(keyReq);
      if (hit) return hit;
      throw err;
    }
  })());
});
