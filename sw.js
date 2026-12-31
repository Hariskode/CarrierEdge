// CarrierPlus Service Worker
// Cache-first for the app shell; network-first for external resources.
// Version bump here forces old caches to evict on next visit.
const CACHE = 'carrieredge-v23';

const SHELL = [
  './index.html',
  './app.html',
  './manifest.json',
];

self.addEventListener('install', e => {
  e.waitUntil(
    // One file per add: a page that redirects to another domain is skipped, not fatal.
    caches.open(CACHE).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  // Only handle same-origin GETs (don't intercept Anthropic/EIA/FMCSA calls).
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Never cache API routes — always hit the Worker directly.
  if (url.pathname.startsWith('/api/')) return;

  // Pages: network-first so a deploy shows on the next load; cache only when offline.
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      }).catch(() => caches.match(e.request).then(c => c || caches.match('./index.html')))
    );
    return;
  }

  // Other files: cache-first; stale-while-revalidate keeps them fresh.
  e.respondWith(
    caches.match(e.request).then(cached => {
      const network = fetch(e.request).then(res => {
        if (res.ok) {
          caches.open(CACHE).then(c => c.put(e.request, res.clone()));
        }
        return res;
      }).catch(() => null);
      return cached || network;
    })
  );
});
