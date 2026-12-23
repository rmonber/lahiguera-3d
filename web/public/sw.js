// Copia local para abrir el pueblo sin cobertura.
// /_astro/ lleva hash en el nombre: primero la copia. Lo demás: primero la red y, si falla, la copia.
const CACHE = 'lahiguera-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (ev) =>
  ev.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ));

// La página manda la lista de lo que usa: se guarda lo que falte y se borran las versiones viejas.
self.addEventListener('message', (ev) =>
  ev.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      const wanted = ev.data.map((u) => new URL(u, self.location.origin).href);
      for (const url of wanted) if (!(await cache.match(url))) await cache.add(url).catch(() => {});
      for (const req of await cache.keys())
        if (req.url.includes('/_astro/') && !wanted.includes(req.url)) await cache.delete(req);
    }),
  ));

self.addEventListener('fetch', (ev) => {
  const url = new URL(ev.request.url);
  if (ev.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const key = url.origin + url.pathname; // los enlaces compartidos (?p=…) usan la misma página
  const fromNetwork = () =>
    fetch(ev.request).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        ev.waitUntil(caches.open(CACHE).then((c) => c.put(key, copy)));
      }
      return res;
    });
  ev.respondWith(
    url.pathname.startsWith('/_astro/')
      ? caches.match(key).then((hit) => hit ?? fromNetwork())
      : fromNetwork().catch(async (err) => (await caches.match(key)) ?? Promise.reject(err)),
  );
});
