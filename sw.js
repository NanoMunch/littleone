// Offline support: keeps the app's own files on the phone. It never stores or touches log data,
// and never caches anything from other sites (requests to GitHub always go straight to the network).
const VERSION = 'littleone-1.63.0';
const FILES = [
  './', 'index.html', 'styles.css', 'app.js', 'db.js', 'sync.js', 'pdf.js', 'products.js', 'nutrients.js', 'growth.js', 'growthdata.js', 'moves.js', 'me.js', 'meds.js', 'meds-info.js', 'moments.js', 'home.js', 'daylog.js', 'icons.js', 'sick.js', 'food.js', 'holidays.js', 'iron.js', 'ribbon.js', 'board.js', 'board.css', 'notify.js', 'letter.js', 'demo.js', 'demoseed.js', 'tour.js', 'BUILDLOG.json', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-64.png',
  'fonts/fraunces-400.woff', 'fonts/fraunces-italic.woff', 'fonts/dmsans-400.woff', 'fonts/dmsans-600.woff', 'fonts/figtree.woff2', 'fonts/jakarta.woff2', 'fonts/geist-mono.woff2',
  'fonts/fraunces-400.ttf', 'fonts/fraunces-italic.ttf', 'fonts/dmsans-400.ttf', 'fonts/dmsans-600.ttf',
  'vendor/jspdf.umd.min.js',
];

// A new version takes over as soon as it's downloaded, so the next time the app opens it's the new one. The open app decides
// when to reload itself (see registerSW in app.js).
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('littleone-') && k !== VERSION).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Versions before 1.53.0 ask for this when Update is tapped, then wait for the change. By then this version is already in
// charge, so reload that page for them.
self.addEventListener('message', (event) => {
  if (event.data !== 'skipWaiting') return;
  const c = event.source;
  if (self.registration.active && self.registration.active.state === 'activated' && !self.registration.waiting && c && c.navigate) event.waitUntil(c.navigate(c.url).catch(() => {}));
  else self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(caches.match('index.html').then((r) => r || fetch(req)));
    return;
  }
  event.respondWith(caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req)));
});

// Notifications. The phone has already unlocked the message by the time it gets here. Every one has to be shown, or iPhones switch them off.
self.addEventListener('push', (event) => {
  let m = {}; try { m = event.data.json() || {}; } catch (e) { /* shown without the details */ }
  event.waitUntil(Promise.all([
    self.registration.showNotification(String(m.title || 'Family board').slice(0, 160), { body: String(m.body || "There's something new for you.").slice(0, 700), icon: 'icons/icon-192.png' }),
    self.navigator.setAppBadge && m.n > 0 ? self.navigator.setAppBadge(m.n).catch(() => {}) : null,
    self.clients.matchAll({ type: 'window' }).then((l) => l.forEach((c) => c.postMessage({ push: true }))),
  ]));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) if (!/[?&]demo/.test(c.url) && c.focus) { c.postMessage({ open: 'board' }); return c.focus(); }
    return self.clients.openWindow('./?open=board');
  })());
});
