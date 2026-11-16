// Service Worker for iyou_draw PWA
const CACHE_NAME = 'iyou-draw-v1.2.0-' + Date.now();

const ASSETS_TO_CACHE = [
  '/',
  '/static/css/output.css',
  '/static/css/studio.css',
  '/static/js/canvas_engine.js',
  '/static/js/engine/dom.js',
  '/static/js/engine/state.js',
  '/static/js/engine/viewport.js',
  '/static/js/engine/layers.js',
  '/static/js/engine/transformer.js',
  '/static/js/engine/drawing.js',
  '/static/js/engine/bucket.js',
  '/static/js/engine/typography.js',
  '/static/js/engine/shapes.js',
  '/static/js/engine/clipping.js',
  '/static/js/engine/baba.js',
  '/static/js/engine/effects.js',
  '/static/js/engine/audio.js',
  '/static/js/engine/video.js',
  '/static/js/engine/history.js',
  '/static/js/engine/export.js',
  '/static/js/engine/story_mode.js',
  '/static/js/engine/contextual_shelf.js',
  '/static/js/engine/gestures.js',
  '/static/manifest.json',
  '/static/img/favicon.png',
  '/static/img/logo_square.png',
  '/static/img/logo_square_sm.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch((err) => {
        console.debug('SW precache partial fallback:', err);
      });
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.debug('Purging stale cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request);
      })
  );
});
