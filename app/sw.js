// Lets the installed game open quickly, and lets Solo play work offline.
// The newest version from the server is always preferred. The saved copy is used
// only when there is no internet, or while the free server is still waking up.
const CACHE = 'agreas-v1';
const WAIT = 4000;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add('/')).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('agreas-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname !== '/' && url.pathname !== '/index.html') return;

  // Only pages really sent by the game server are saved (not an error page from somewhere else).
  const fresh = fetch(e.request).then(async (res) => {
    if (!res.ok || !res.headers.get('X-Agreas')) return { res, real: false };
    const copy = res.clone();
    const c = await caches.open(CACHE);
    e.waitUntil(c.put('/', copy).catch(() => {}));
    return { res, real: true };
  });
  const saved = () => caches.match('/');

  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const slow = new Promise((r) => setTimeout(r, WAIT, null));
    try {
      const first = await Promise.race([fresh, slow]);
      if (first && first.real) return first.res;
      return (await saved()) || (await fresh).res;
    } catch (err) {
      return (await saved()) || Response.error();
    }
  })());
});
