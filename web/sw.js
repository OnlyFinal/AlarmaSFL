const CACHE_NAME = "alarmasfl-shell-v96";
const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./styles.css?v=20261226-skills-nft-production-1",
  "./core.js?v=20261226-skills-nft-production-1",
  "./cooking.js?v=20261226-cooking-6",
  "./app.js?v=20261229-crop-buds-fruit-greenhouse-10",
  "./data/bumpkin-skills.json",
  "./data/pets-and-recipes.json",
  "./data/crafting-recipes.json",
  "./data/buildings-economy.json",
  "./data/production-catalog.json",
  "./data/aging-shed.json",
  "./data/expansion-requirements.json",
  "./data/shop-catalog.json",
  "./data/chest-rewards.json",
  "./data/collectible-lifecycle.json",
  "./data/pumpkin-pete-missions.json",
  "./data/flower-breeding.json",
  "./data/chapter-calendar.json",
  "./data/faction-economy.json",
  "./data/bumpkin-progression.json",
  "./catalog.json",
  "./assets/flower-token.webp",
  "./flowers.js",
  "./fishing.js?v=20261226-parity-39",
  "./animal-simulator.js?v=20261226-skills-nft-production-1",
  "./production-effects.js?v=20261229-crop-buds-fruit-greenhouse-10",
  "./data/animal-simulator.json",
  "./manifest.json",
  "./icon.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("alarmasfl-shell-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put("./index.html", response.clone());
        }
        return response;
      } catch {
        return (await caches.match("./index.html")) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    const refresh = fetch(request).then(async response => {
      if (response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    }).catch(() => cached || Response.error());
    return cached || refresh;
  })());
});
