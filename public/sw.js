const CACHE_NAME = "paddock-pitch-shell-v1";
const SHELL_ASSETS = [
  "/",
  "/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/images/hero-f1-night.jpg",
  "/images/hero-football-stadium.jpg",
  "/images/news-football-match.jpg",
  "/images/news-f1-pitlane.jpg",
  "/images/news-transfer-tunnel.jpg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Always fetch live API routes fresh from network
  if (url.pathname.startsWith("/api/")) {
    return;
  }

  // Network-first with cached shell fallback for pages & static assets
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && url.origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
