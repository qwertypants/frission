/* global self, caches, Request, URL, fetch */

export function setupOffline({ version, files }) {
  const scope = self.registration.scope;
  const shell = new URL('index.html', scope).href;
  const cachePrefix = `its-fission:${scope}:`;
  const cacheName = `${cachePrefix}${version}`;
  const assets = new Set(files.map(({ url }) => new URL(url, scope).href));

  self.addEventListener('install', event => {
    // Integrity checks keep a partially published release out of the offline cache.
    const requests = files.map(({ url, integrity }) =>
      new Request(new URL(url, scope), { cache: 'reload', integrity })
    );
    event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(requests)));
  });

  self.addEventListener('activate', event => {
    // The normal waiting phase lets open tabs finish using the previous build.
    event.waitUntil((async () => {
      const names = await caches.keys();
      await Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== cacheName)
        .map(name => caches.delete(name)));
      await self.clients.claim();
    })());
  });

  self.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    const page = `${url.origin}${url.pathname}`;
    const entry = request.mode === 'navigate' && (page === scope || page === shell);
    const key = entry ? shell : url.href;
    if (!assets.has(key)) return;

    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(key)) ?? fetch(request);
    })());
  });
}
