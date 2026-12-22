/**
 * PDFZen App-Shell Service Worker (v1)
 * Caches ONLY static application shell assets — never user documents, outputs, or secrets.
 */
const CACHE_PREFIX = 'pdfzen-shell-';
const CACHE_NAME = 'pdfzen-shell-v5';
const SHELL_ASSETS = [
  '/',
  '/css/tailwind.min.css',
  '/css/core-app.css',
  '/css/themes.css',
  '/manifest.webmanifest',
  '/favicon.ico',
  '/js/utils/capabilities.js',
  '/js/utils/operation-manager.js',
  '/js/utils/icons.js',
  '/js/utils/theme-engine.js',
  '/js/utils/workspace-ui.js',
  '/js/utils/parsers.js',
  '/js/utils/pdf-text-layout.js',
  '/js/utils/crypto-codec.js',
  '/js/utils/barcode-qr.js',
  '/js/utils/media-codecs.js',
  '/js/core/app-core.js',
  '/js/catalog-registry.js',
  '/js/kit-app.js',
  '/vendor/pdf-lib.min.js',
  '/vendor/pdf.min.js',
  '/vendor/pdf.worker.min.js',
  '/vendor/jszip.min.js',
  '/vendor/Sortable.min.js',
  '/vendor/html2canvas.min.js',
  '/vendor/confetti.browser.min.js',
  '/vendor/jsQR.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async (cache) => {
        const results = await Promise.allSettled(
          SHELL_ASSETS.map((asset) => cache.add(asset))
        );
        const failed = results
          .map((r, i) => (r.status === 'rejected' ? SHELL_ASSETS[i] : null))
          .filter(Boolean);
        if (failed.length) {
          console.warn('[PDFZen SW] Partial precache miss:', failed);
        }
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('pdf-security.js')) return;
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok && url.pathname === '/') {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/', clone)).catch(() => {});
          }
          return resp;
        })
        .catch(() => caches.match(req).then((c) => c || caches.match('/')))
    );
    return;
  }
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
