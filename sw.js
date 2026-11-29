// The Netted app moved to /app/. This replaces the old app's offline helper at the site root:
// it clears the old saved copies and removes itself, so the landing page always loads fresh.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (!k.startsWith('netted-app')) await caches.delete(k);
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
  })());
});
