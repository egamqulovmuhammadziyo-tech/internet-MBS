// Service Worker - Offline ishlashi uchun
const CACHE_NAME = "internet-speed-test-v1";
const urlsToCache = ["/", "/index.html", "/style.css", "/main.js"];

// Install event
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("✅ Service Worker cache aytirda");
      return cache.addAll(urlsToCache).catch((err) => {
        console.log("⚠️ Biron bir fayl cachega qo'shilmadi:", err);
      });
    }),
  );
  self.skipWaiting();
});

// Activate event
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log("🗑️ Eski cache o'chirildi:", cacheName);
            return caches.delete(cacheName);
          }
        }),
      );
    }),
  );
  self.clients.claim();
});

// Fetch event - Network first, then cache
self.addEventListener("fetch", (event) => {
  // POST so'rovlarni o'tkazib yuborish
  if (event.request.method !== "GET") {
    return;
  }

  // Tashqi manbalarga so'rov yuborishni harakat qil
  if (
    event.request.url.includes("google.com") ||
    event.request.url.includes("httpbin.org")
  ) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          // Muvaffaqiyatli javob cachega saql
          if (
            !response ||
            response.status !== 200 ||
            response.type === "error"
          ) {
            return response;
          }

          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });

          return response;
        })
        .catch(() => {
          // Agar network bo'lsa, cachdan ol
          return caches.match(event.request).then((response) => {
            return (
              response ||
              new Response("Offline - Keshdan yuklash muvaffaq bo'lmadi", {
                status: 503,
                statusText: "Service Unavailable",
                headers: new Headers({
                  "Content-Type": "text/plain",
                }),
              })
            );
          });
        }),
    );
  } else {
    // Lokal fayllar uchun cache first strategy
    event.respondWith(
      caches.match(event.request).then((response) => {
        return (
          response ||
          fetch(event.request).then((response) => {
            // Network javobini cachega saql
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
            return response;
          })
        );
      }),
    );
  }
});

// Push notifications (ixtiyoriy)
self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  const options = {
    body: data.body || "Internet test natijasi tayyor",
    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><rect fill="%23667eea" width="192" height="192"/><text x="50%" y="50%" font-size="100" fill="white" text-anchor="middle" dy=".3em">⚡</text></svg>',
    badge:
      'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><rect fill="%23667eea" width="192" height="192"/><text x="50%" y="50%" font-size="100" fill="white" text-anchor="middle" dy=".3em">⚡</text></svg>',
    tag: "speed-test-notification",
    requireInteraction: false,
  };

  event.waitUntil(
    self.registration.showNotification("Internet Tezligi Test", options),
  );
});
