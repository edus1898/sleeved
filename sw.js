// Keeps the app shell available offline. Data always comes from the network.
const C = 'sleeved-v33';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(C).then((c) => c.addAll(['./', 'manifest.webmanifest', 'icon.svg'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/scan/')) return; // big files the app keeps by itself
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then((r) => {
      if (!u.searchParams.has('join')) {
        const copy = r.clone();
        caches.open(C).then((c) => c.put(e.request, copy));
      }
      return r;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match('./')))
  );
});
