const C = 'blockjam-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(C);
    await Promise.all(CORE.map(async u => { try { await c.add(new Request(u, { cache: 'reload' })); } catch (_) { } }));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const cache = await caches.open(C);
      const hit = await cache.match('./index.html');
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) { cache.put('./index.html', fresh.clone()); return fresh; }
      } catch (_) { }
      return hit || fetch(req);
    })());
    return;
  }
  e.respondWith((async () => {
    const cache = await caches.open(C);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok && new URL(req.url).origin === location.origin) cache.put(req, fresh.clone());
      return fresh;
    } catch (_) {
      return new Response('', { status: 504 });
    }
  })());
});
