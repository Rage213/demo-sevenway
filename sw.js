/* Кабинет открывается и без сети: сначала сеть (не дольше 4 секунд), без неё копия из кэша.
   На rage213.github.io живут и другие демо, поэтому чистим только свои кэши. */
const PREFIX = 'sevenway-demo-';
const CACHE = PREFIX + '3';
const PHOTOS = ['front', 'front-left', 'side-left', 'rear-left', 'rear', 'rear-right', 'dash', 'driver', 'rear-seats', 'trunk'];
const ASSETS = [
  './', 'index.html', 'styles.css', 'app.js', 'manifest.webmanifest',
  'fonts/onest-cyrillic.woff2', 'fonts/onest-latin.woff2', 'fonts/onest-latin-ext.woff2',
  'icons/mark.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png', 'icons/favicon.png',
  ...PHOTOS.map((n) => `img/gs4-${n}-s.jpg`),
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

function fromCache(req) {
  return caches.match(req, { ignoreSearch: true }).then((hit) => {
    if (hit) return hit;
    if (req.mode === 'navigate') return caches.match('./');
    return Response.error();
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const net = fetch(req, { cache: 'no-cache' }).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
    }
    return res;
  });
  const slow = new Promise((resolve) => setTimeout(resolve, 4000)).then(() => fromCache(req));
  e.respondWith(Promise.race([net.catch(() => fromCache(req)), slow.then((r) => (r.type === 'error' ? net : r))]));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((list) => (list.length ? list[0].focus() : self.clients.openWindow('./'))),
  );
});
