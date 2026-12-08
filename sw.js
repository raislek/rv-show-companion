
const CACHE = 'rv-companion-v056-revised';
const QR = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([
      new Request('./index.html', {cache:'reload'}),
      new Request('./manifest.webmanifest', {cache:'reload'})
    ]);
    try {
      await cache.add(new Request(QR, {
        mode:'cors',
        credentials:'omit'
      }));
    } catch (e) {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k =>
      k.startsWith('rv-companion-') &&
      k !== CACHE
    ).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  if (request.url === QR) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(QR);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok)
        await cache.put(QR, response.clone());
      return response;
    })());
    return;
  }

  if (new URL(request.url).origin !==
      self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request, {
        cache:'no-store'
      });
      if (response.ok)
        await cache.put(request, response.clone());
      return response;
    } catch {
      return await cache.match(request) ||
        (request.mode === 'navigate'
          ? await cache.match('./index.html')
          : null) || Response.error();
    }
  })());
});
