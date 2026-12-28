// Keeps the app shell available offline. Data always comes from the network.
const C = 'sleeved-v46';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(C).then((c) => c.addAll(['./', 'manifest.webmanifest', 'icon.svg'].map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/scan/')) return; // big files the app keeps by itself
  const net = fetch(e.request, { cache: 'no-cache' }).then((r) => {
    if (r.ok && !u.searchParams.has('join')) {
      const copy = r.clone();
      caches.open(C).then((c) => c.put(e.request, copy));
    }
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  // The newest one, unless it does not come, is an error page (while the app is being published) or takes
  // longer than anybody wants to look at an empty screen. Then the one on the phone; the new one is there next time.
  e.respondWith((async () => {
    const first = await Promise.race([net.catch(() => null), new Promise((r) => setTimeout(r, 4000, null))]);
    if (first && (first.ok || first.type === 'opaqueredirect')) return first;
    return (await caches.match(e.request)) || (e.request.mode === 'navigate' && (await caches.match('./'))) || net;
  })());
});
