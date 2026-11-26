// PharmaCore ERP service worker (FR-19.6) — makes the app shell installable
// and tolerant of brief connectivity loss at the billing counter.
//
// Deliberately simple and hand-rolled (no build-time precache manifest):
// every same-origin GET response is cached as it's fetched ("cache as you go"),
// and served from cache only when the network request actually fails. API
// calls (to the backend origin) are always network-only — serving a stale
// cached API response as if it were live would be worse than no data at all;
// the app's own offline queue (shared/lib/offlineQueue.ts) is what handles
// "no network at checkout", not the service worker.
const CACHE_NAME = 'pharmacore-shell-v1';

self.addEventListener('install', (_event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // backend API + fonts: network-only

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        return cached || caches.match('/');
      }),
  );
});
