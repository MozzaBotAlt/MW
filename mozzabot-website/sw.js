const CACHE_NAME = "mozzabot-v1";

// Core files cached immediately on first visit
const PRECACHE_ASSETS = [
  "/",
  "/index.html",
  "/offline.html",
  "/manifest.json",
  "/icons/favico.png",
  "/icons/favico.ico",
  "/icons/favico.svg",
  // Add your main local CSS/JS/logo paths here, e.g. '/styles.css'
];

// 1. Install: pre-cache core shell & offline fallback
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS)),
  );
  self.skipWaiting();
});

// 2. Activate: remove old cache versions when you bump CACHE_NAME
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

// 3. Fetch: Network first, cache fallback, then offline.html
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  // Handle full page navigations
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          const copy = networkResponse.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(event.request, copy));
          return networkResponse;
        })
        .catch(async () => {
          const cachedPage = await caches.match(event.request);
          return cachedPage || caches.match("/offline.html");
        }),
    );
    return;
  }

  // Handle static assets (CSS, JS, images, fonts)
  event.respondWith(
    caches.match(event.request).then((cachedAsset) => {
      if (cachedAsset) return cachedAsset;

      return fetch(event.request).then((networkResponse) => {
        // Only cache same-origin valid responses
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === "basic"
        ) {
          const copy = networkResponse.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(event.request, copy));
        }
        return networkResponse;
      });
    }),
  );
});
