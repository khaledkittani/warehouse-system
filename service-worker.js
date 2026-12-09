const CACHE_NAME = "warehouse-pwa-shell-v1";
const APP_URL = new URL("./", self.location.href).toString();

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.add(APP_URL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // Keep the app document fresh; use the cached shell only when offline.
  if (request.mode === "navigate" || url.pathname === new URL(APP_URL).pathname) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(APP_URL, response.clone());
        }
        return response;
      } catch (error) {
        const cached = await caches.match(APP_URL);
        return cached || Response.error();
      }
    })());
  }
});