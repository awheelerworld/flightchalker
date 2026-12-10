// Flight Chalker service worker.
// Deliberately simple: pages and data are ALWAYS fetched fresh from the network, so a new upload
// shows straight away. The only things kept offline are the app icons and a friendly "you're offline" page.
const CACHE = 'fc-pwa-v1';
const KEEP = ['/offline.html', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(KEEP.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;           // never touch Supabase or other sites
  if (req.mode === 'navigate') {                              // page loads: network first, offline page if no signal
    e.respondWith(fetch(req).catch(() => caches.match('/offline.html')));
    return;
  }
  if (KEEP.includes(url.pathname)) {                          // icons: serve from cache, refresh quietly
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
  }
});
