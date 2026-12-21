/**
 * PDFZen App-Shell Service Worker (v1)
 * Caches ONLY static application shell assets — never user documents, outputs, or secrets.
 */
const CACHE_NAME = 'pdfzen-shell-v2';
const SHELL_ASSETS = [
  '/',
  '/css/tailwind.min.css',
  '/css/core-app.css',
  '/css/themes.css',
  '/manifest.webmanifest',
  '/favicon.ico',
  '/js/utils/capabilities.js',
  '/js/utils/operation-manager.js',
  '/js/core/app-core.js',
  '/js/utils/icons.js',
  '/js/utils/theme-engine.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('pdf-security.js')) return;
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((resp) => {
        if (resp && resp.ok && /\.(?:css|js|svg|png|ico|woff2?|wasm|webmanifest)$/.test(url.pathname)) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return resp;
      });
    })
  );
});
