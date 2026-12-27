/* Offline copy of the whole app. After one visit it opens without any network.
   Change VERSION whenever a file changes, otherwise tablets keep the old copy ("node tests/stamp.mjs" does it for you). */
const VERSION = 'pulsecare-1.0.0-24f6f1d6';
const FILES = [
  'index.html', 'design-system.html', 'touch-test.html', 'manifest.webmanifest',
  'css/tokens.css', 'css/app.css', 'css/demo.css', 'css/pages.css',
  'js/config.js', 'js/seed.js', 'js/domain.js', 'js/store.js', 'js/ui.js', 'js/charts.js', 'js/screens/entry.js', 'js/screens/clinical.js',
  'js/screens/wardviews.js', 'js/app.js', 'js/notes.js', 'js/demo.js', 'js/pwa.js', 'js/design-system.js', 'js/touch-test.js',
  'fonts/be-vietnam-pro-400.woff2', 'fonts/be-vietnam-pro-500.woff2', 'fonts/be-vietnam-pro-600.woff2', 'fonts/be-vietnam-pro-700.woff2',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', ev => ev.waitUntil(caches.open(VERSION).then(cache => Promise.all(FILES.map(async f => {
  const res = await fetch(f, { cache: 'reload' });
  if (!res.ok) throw new Error(f + ' ' + res.status);
  // Some hosts redirect index.html to "/". A redirected answer may not be served to a page load, so keep a clean copy.
  await cache.put(f, res.redirected ? new Response(await res.blob(), { headers: res.headers }) : res);
})))));

self.addEventListener('activate', ev => ev.waitUntil(caches.keys()
  .then(names => Promise.all(names.filter(n => n.startsWith('pulsecare-') && n !== VERSION).map(n => caches.delete(n))))
  .then(() => self.clients.claim())));

// A new version waits until the presenter presses "Load the new version".
self.addEventListener('message', ev => { if (ev.data === 'go') self.skipWaiting(); });

self.addEventListener('fetch', ev => {
  const url = new URL(ev.request.url), base = new URL('./', self.location);
  if (ev.request.method !== 'GET' || !url.href.startsWith(base.href)) return;
  const name = url.pathname.slice(base.pathname.length) || 'index.html';
  ev.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(name) || (ev.request.mode === 'navigate' && await cache.match(name + '.html'));
    return hit || fetch(ev.request);
  }));
});
