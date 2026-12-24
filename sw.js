const CACHE_NAME = 'panaderia-cache-v24';
const urlsToCache = [
  './index.html',
  './manifest.json',
  './version.json',
  'https://cdn.tailwindcss.com',
  'https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/9.23.0/firebase-database-compat.js'
];

function sePuedeCachear(url) {
  return url.startsWith(self.location.origin) ||
    url.startsWith('https://cdn.tailwindcss.com') ||
    url.startsWith('https://www.gstatic.com/firebasejs/');
}

function esPedidoDeVersion(url) {
  return url.indexOf('version.json') !== -1;
}

function esDocumentoApp(request) {
  if (request.mode === 'navigate') return true;
  const url = request.url;
  return url.indexOf('index.html') !== -1;
}

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(urlsToCache).catch(() => {}))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => Promise.all(
      cacheNames.map(cacheName => {
        if (cacheName !== CACHE_NAME) return caches.delete(cacheName);
      })
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = event.request.url;
  if (!sePuedeCachear(url)) return;

  if (esPedidoDeVersion(url)) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }).catch(() => caches.match(event.request))
    );
    return;
  }

  if (esDocumentoApp(event.request)) {
    event.respondWith(
      fetch(event.request).then(response => {
        if (response && response.ok) {
          const copia = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put('./index.html', copia));
        }
        return response;
      }).catch(() => caches.match('./index.html').then(cached => cached || caches.match(event.request)))
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(cache =>
      cache.match(event.request).then(cached => {
        const actualizado = fetch(event.request).then(response => {
          if (response && response.ok) cache.put(event.request, response.clone());
          return response;
        }).catch(() => cached);
        return cached || actualizado;
      })
    )
  );
});
