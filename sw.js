const CACHE = 'rv-companion-v044-fix1';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);

    await cache.addAll([
      new Request('./index.html', {cache: 'reload'}),
      new Request('./manifest.webmanifest', {cache: 'reload'})
    ]);

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys.filter(key =>
        key.startsWith('rv-companion-') &&
        key !== CACHE
      ).map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET' ||
      new URL(request.url).origin !== self.location.origin)
    return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);

    try {
      const response = await fetch(request, {
        cache: 'no-store'
      });

      if (response.ok) {
        await cache.put(request, response.clone());
      }

      return response;
    } catch {
      return await cache.match(request) ||
        (request.mode === 'navigate'
          ? await cache.match('./index.html')
          : null) ||
        Response.error();
    }
  })());
});
