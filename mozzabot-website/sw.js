const CACHE_NAME = "mozzabot-v5";

const PRECACHE_ASSETS = [
  "/",
  "/index.html",
  "/intro.html",
  "/404.html",
  "/offline.html",
  "/manifest.json",
  "/style.css",
  "/script.js",
  "/intro.css",
  "/intro.js",
  "/project.css",
  "/icons/favico.ico",
  "/icons/favico.png",
  "/icons/favico.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/projects/",
  "/projects/index.html",
  "/projects/beyond-the-beaker/",
  "/projects/ain-faraid/",
  "/projects/infositemrsm/",
  "/projects/mosque-infosite/",
  "/projects/gapim/",
];

const isCacheableResponse = (response) =>
  response.status === 200 && response.type === "basic";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith("mozzabot-") && key !== CACHE_NAME,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (
    request.method !== "GET" ||
    new URL(request.url).origin !== self.location.origin
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (isCacheableResponse(response)) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, response.clone()).catch((error) => {
              console.warn("Could not cache page response:", error);
            });
          }
          return response;
        } catch (error) {
          const cachedPage = await caches.match(request, {
            ignoreSearch: true,
          });
          const offlinePage = cachedPage || (await caches.match("/offline.html"));
          return offlinePage || Response.error();
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cachedAsset = await caches.match(request);
      if (cachedAsset) {
        return cachedAsset;
      }

      const response = await fetch(request);
      if (isCacheableResponse(response)) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone()).catch((error) => {
          console.warn("Could not cache asset response:", error);
        });
      }
      return response;
    })(),
  );
});
