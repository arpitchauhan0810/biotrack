const CACHE_NAME = "biotrack-shell-v10";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./images/icons/biotech.png",
  "./images/icons/cs.png",
  "./images/icons/trophy.png",
  "./images/icons/streak.png",
  "./images/icons/analytics.png",
  "./images/icons/notebook.png",
];

async function cacheAsset(cache, rawUrl) {
  try {
    const absUrl = new URL(rawUrl, self.location.origin).href;
    const res = await fetch(absUrl, { cache: "reload" });
    if (res && res.ok) {
      await cache.put(absUrl, res.clone());
    }
  } catch {
    /* ignore offline cache warm errors */
  }
}

async function warmAssetsFromHtml(cache) {
  try {
    const res = await fetch("./index.html", { cache: "no-store" });
    if (!res.ok) return;
    await cache.put(new URL("./index.html", self.location.origin).href, res.clone());
    const html = await res.text();
    const matches = html.matchAll(/(?:src|href)=["'](\.\/assets\/[^"']+)["']/g);
    const assetUrls = Array.from(new Set(Array.from(matches, (m) => m[1])));
    if (assetUrls.length) {
      await Promise.allSettled(assetUrls.map((url) => cacheAsset(cache, url)));
    }
  } catch {
    /* ignore offline install */
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(APP_SHELL.map((url) => cacheAsset(cache, url)));
      await warmAssetsFromHtml(cache);
    }).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  const payload = event.data;
  if (!payload || payload.type !== "CACHE_URLS" || !Array.isArray(payload.urls)) return;
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      const sameOrigin = payload.urls.filter((raw) => {
        try {
          const u = new URL(raw, self.location.origin);
          return u.origin === self.location.origin && u.pathname.includes("/assets/");
        } catch {
          return false;
        }
      });
      await Promise.allSettled(
        sameOrigin.map(async (url) => {
          const absUrl = new URL(url, self.location.origin).href;
          const exists = await cache.match(absUrl, { ignoreVary: true });
          if (!exists) await cacheAsset(cache, absUrl);
        }),
      );
    }),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML/navigation and the living opportunities catalog so fresh cycles load immediately.
  const isNetworkFirst =
    request.mode === "navigate" ||
    url.pathname.endsWith(".html") ||
    url.pathname === "/" ||
    url.pathname.endsWith("/data/catalog.json");
  if (isNetworkFirst) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request.url, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(request.url, { ignoreVary: true })
            .then((cached) => cached || caches.match(new URL("./index.html", self.location.origin).href, { ignoreVary: true })),
        ),
    );
    return;
  }

  // Cache-first for immutable hashed assets and icons (ignoring Vary headers for Vite preview/CORS parity).
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request.url, { ignoreVary: true });
      if (cached) return cached;
      const response = await fetch(request);
      if (response && response.ok) {
        await cache.put(request.url, response.clone());
      }
      return response;
    }),
  );
});
