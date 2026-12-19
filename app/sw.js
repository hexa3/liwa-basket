// Cache the app so producer pages open even on weak festival signal.
var CACHE = 'liwa-basket-v10';
var FILES = ['./', 'index.html', 'privacy.html', 'style.css', 'catalog.js', 'core.js', 'qr.js', 'toons.js', 'ai.js', 'account.js', 'i18n.js', 'app.js', 'tour.js', 'manifest.webmanifest', 'icon.svg', 'fonts/fonts.css', 'fonts/baloo-latin.woff2', 'fonts/baloo-arabic.woff2', 'fonts/nunito-latin.woff2'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }));
});
// Network first, so catalogue changes reach phones as soon as they are online.
self.addEventListener('fetch', function (e) {
  // only this site's own files: Google sign-in always goes to the network
  if (new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) {
    var copy = r.clone();
    caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
    return r;
  }).catch(function () { return caches.match(e.request); }));
});
