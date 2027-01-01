// Keeps the app shell available offline. Data always comes from the network.
const C = 'sleeved-v70';
const PICS = 'sleeved-pics'; // the pictures of your own cards, filled by the app (src/ui/offline.js)
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(C).then((c) => c.addAll(['./', 'manifest.webmanifest', 'icon.svg'].map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== C && k !== PICS).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.origin !== location.origin) {
    if (e.request.destination === 'image') e.respondWith(caches.open(PICS).then((c) => c.match(u.href, { ignoreVary: true })).catch(() => null).then((r) => r || fetch(e.request)));
    return;
  }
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
    let bell;
    const first = await Promise.race([net.catch(() => null), new Promise((r) => { bell = setTimeout(r, 4000, null); })]);
    clearTimeout(bell);
    if (first && (first.ok || first.type === 'opaqueredirect')) return first;
    return (await caches.match(e.request)) || (e.request.mode === 'navigate' && (await caches.match('./'))) || net;
  })());
});
// What the nightly robot has to say (robot/push.js). It comes early in the morning, so without a sound.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch { /* shown without a text */ }
  e.waitUntil(self.registration.showNotification(d.title || 'Bindered', { body: d.body || '', icon: 'cards-192.png', badge: 'cards-192.png', tag: 'bindered', silent: true, data: { go: String(d.go || '') } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const go = /^[a-z]+(?:-[\w-]+)?$/i.test(e.notification.data.go) ? e.notification.data.go : 'home';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (all) => {
    for (const c of all) if ('focus' in c) { c.postMessage({ go }); return c.focus(); }
    return self.clients.openWindow(`./#${go}`);
  }));
});
