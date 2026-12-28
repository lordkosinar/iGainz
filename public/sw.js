// iGainz – offline štart. Sieť má prednosť, uložená kópia sa použije len bez signálu alebo pri pomalom spojení.
const CACHE = 'igainz-shell-v1';
const SHELL = ['./', 'icon-192.png', 'apple-touch-icon.png'];
const NAV_TIMEOUT_MS = 3000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('igainz-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  // Denník (/api/) ide vždy priamo na sieť
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    const network = fetch(req.url, { cache: 'no-cache' }).then(async (res) => {
      if (res.ok) {
        const cache = await caches.open(CACHE);
        await cache.put('./', res.clone());
      }
      return res;
    });
    event.waitUntil(network.catch(() => {}));
    event.respondWith((async () => {
      const cached = await caches.match('./');
      if (!cached) return network;
      const timeout = new Promise((resolve) => setTimeout(() => resolve(cached), NAV_TIMEOUT_MS));
      return Promise.race([network.catch(() => cached), timeout]);
    })());
    return;
  }

  event.respondWith(caches.match(req).then((cached) => cached || fetch(req)));
});
