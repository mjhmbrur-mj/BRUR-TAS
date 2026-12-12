/* BRUR-TAS v3.12 service worker — makes the site installable as an app
   on mobile and PC, and keeps the app shell available offline.

   Rules kept deliberately strict:
   - Only same-origin GET requests are ever cached. Firebase, Google
     sign-in, fonts and every other cross-origin request go straight to
     the network, untouched. Non-GET requests are never cached.
   - Page navigations are network-first (fresh HTML when online), with
     the cached index.html as the offline fallback.
   - Same-origin static files use stale-while-revalidate: instant from
     cache, refreshed in the background, so updates arrive on the next
     visit without ever showing a blank page.
   - All URLs are relative, because the live site runs on a GitHub Pages
     subpath (https://mjhmbrur-mj.github.io/BRUR--tas/).
   - Bump CACHE_NAME on every release so old caches are deleted.
*/
const CACHE_NAME = 'brur-tas-v3.12';

// The 3 home slideshow images (~320 KB total) are precached so the
// slideshow is instant; default-teacher-photos/*.jpg (159 photos) are
// deliberately NOT precached — lazy-loaded by the page, runtime-
// cached below after first view, so app install stays light.
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './data.js',
  './firebase-auth.js',
  './manifest.webmanifest',
  './brur-campus.jpg',
  './brur-building.jpg',
  './brur-gate-night.jpg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
  // logo.png (1.1 MB) is deliberately NOT precached — the header, footer
  // and favicon use the small icon-192.png instead, so the app shell
  // stays light and fast to install.
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      // Cache files one by one so a single missing file can never
      // stop the whole install.
      .then(cache => Promise.all(
        APP_SHELL.map(url => cache.add(url).catch(() => null))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const { request } = event;

  // Never touch non-GET requests (Firestore writes, sign-in, forms).
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never cache cross-origin requests: Firebase / Firestore, Google
  // sign-in, Google Fonts and anything else external goes to network.
  if (url.origin !== self.location.origin) return;

  // Page navigations: network-first, cached app shell when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put('./index.html', copy));
          return response;
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true })
          .then(cached => cached || caches.match('./', { ignoreSearch: true })))
    );
    return;
  }

  // Same-origin static files (including default-teacher-photos/*.jpg
  // after they are first viewed): stale-while-revalidate runtime cache.
  event.respondWith(
    caches.open(CACHE_NAME).then(cache =>
      cache.match(request, { ignoreSearch: true }).then(cached => {
        const network = fetch(request)
          .then(response => {
            if (response && response.ok) cache.put(request, response.clone());
            return response;
          })
          .catch(() => cached);
        return cached || network;
      })
    )
  );
});
