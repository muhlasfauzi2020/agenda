// AGENDAKU Service Worker v12
const STATIC_CACHE = 'agendaku-static-v12';

const PRECACHE_URLS = [
  '/logo-agendaku.png',
  '/icons/agendaku-192.png',
  '/icons/agendaku-512.png',
  '/icons/agendaku-maskable-192.png',
  '/icons/agendaku-maskable-512.png',
  '/icons/agendaku-monochrome-192.png',
  '/icons/agendaku-monochrome-512.png',
];

const STATIC_ASSET_EXT_RE = /\.(?:png|jpg|jpeg|webp|svg|ico|woff2?|ttf|otf)$/i;

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) =>
      cache.addAll(PRECACHE_URLS).catch(() => {
        // Abaikan kegagalan precache parsial
      })
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((name) => name !== STATIC_CACHE)
          .map((name) => caches.delete(name))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET') return;
  if (url.origin !== self.location.origin) return;

  // Jangan intercept chunk build Next.js agar terhindar dari mismatch modul pasca deploy.
  if (url.pathname.startsWith('/_next/')) return;

  // Halaman HTML utama (termasuk di dalam iframe) & API: selalu network-first agar sinkron.
  if (request.mode === 'navigate' || url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(
            '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Offline</title></head><body style="font-family:sans-serif;padding:16px">Tidak ada koneksi internet. Silakan coba lagi saat online.</body></html>',
            {
              status: 503,
              headers: { 'Content-Type': 'text/html; charset=utf-8' },
            }
          )
      )
    );
    return;
  }

  // Manifest PWA: stale-while-revalidate agar pembaruan konfigurasi PWA cepat tersinkron.
  if (url.pathname === '/manifest.json') {
    event.respondWith(
      caches.open(STATIC_CACHE).then((cache) =>
        cache.match(request).then((cached) => {
          const networkFetch = fetch(request)
            .then((response) => {
              if (response.ok) cache.put(request, response.clone());
              return response;
            })
            .catch(() => cached);
          return cached || networkFetch;
        })
      )
    );
    return;
  }

  // Aset statis (ikon, logo, font): cache-first untuk hemat bandwidth.
  if (url.pathname.startsWith('/icons/') || STATIC_ASSET_EXT_RE.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  event.respondWith(fetch(request).catch(() => caches.match(request)));
});
