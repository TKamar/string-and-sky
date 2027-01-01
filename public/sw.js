/* Offline support: pages come from the network first, fingerprinted files from the cache first. */
const CACHE = 'site-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range') || /\/podcast\/[^/]+\.mp3$|\.mp4$/.test(u.pathname)) return;
  const put = (x) => { if (x.ok) { const c = x.clone(); e.waitUntil(caches.open(CACHE).then((k) => k.put(r, c))); } return x; };
  if (u.pathname.includes('/_astro/')) e.respondWith(caches.match(r).then((x) => x || fetch(r).then(put)));
  else e.respondWith(fetch(r).then(put).catch(() => caches.match(r).then((x) => x || Response.error())));
});
