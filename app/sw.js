// Netted service worker: lets the app open with no internet, and picks up new versions automatically.
// Change the version number below whenever you want to force every device to refresh its saved copy.
const CACHE = 'netted-app-v18';

const CORE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'netted-logo.png',
  'netted-logo-dark.png',
  'netted-arrow.png',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'favicon-32.png'
];

// Save a copy of the app. Each file is saved on its own, so one missing file can't break the rest.
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

// Remove copies saved by older versions.
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Only handle the app's own files. Supabase, Claude and exchange-rate requests always go to the internet.
  if (url.origin !== self.location.origin) return;

  // The app page itself: try the internet first (so updates show right away), fall back to the saved copy offline.
  if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html')) {
    e.respondWith(
      fetch(req)
        .then(res => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('index.html', copy)); }
          return res;
        })
        .catch(() => caches.match('index.html').then(m => m || caches.match('./')))
    );
    return;
  }

  // Images, icons and the manifest: use the saved copy, and save anything new.
  e.respondWith(
    caches.match(req).then(m => m || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }))
  );
});
