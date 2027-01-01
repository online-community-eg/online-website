/*
 * ONLINE service worker (Next.js App Router) — caches public shell and public assets only.
 * Never intercepted: non-GET requests (all submissions), `/api/*`, cross-origin requests,
 * and URLs with query strings.
 */
const VERSION = new URL(self.location.href).searchParams.get("v") || "next-v1";
const CACHE = `online-shell-${VERSION}`;
const PUBLIC_ASSET =
  /^\/(?:_next\/static\/.+\.(?:js|css|woff2?|png|svg|webp|jpg|jpeg)|images\/[a-z0-9-]+\.webp|icon-(?:64|192|512)\.png|manifest\.webmanifest)$/;
const STATIC_PRECACHE = ["/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/icon-64.png"];

async function precache() {
  const cache = await caches.open(CACHE);
  await Promise.all(
    STATIC_PRECACHE.map((url) =>
      cache.add(new Request(url, { cache: "reload", credentials: "omit" })).catch(() => {}),
    ),
  );
}

self.addEventListener("install", (event) => event.waitUntil(precache()));

self.addEventListener("message", (event) => {
  if (event.data === "activate") self.skipWaiting();
});

self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith("online-shell-") && name !== CACHE) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  ),
);

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/_vercel/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok && response.type === "basic" && !url.search) {
            const cache = await caches.open(CACHE);
            await cache.put(request, response.clone()).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          return (await caches.match(request)) || (await caches.match("/")) || Response.error();
        }),
    );
    return;
  }

  if (url.search) return;

  if (PUBLIC_ASSET.test(url.pathname)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const hit = await cache.match(request);
        if (hit) return hit;
        const response = await fetch(request);
        if (response.ok && response.type === "basic") {
          await cache.put(request, response.clone()).catch(() => {});
        }
        return response;
      })(),
    );
  }
});
