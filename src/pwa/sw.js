/* Service worker de Studio Tableau (gabarit complété au build par vite.config.ts).
 * - installation : met en cache toute l'application (HTML, JS, CSS, polices KaTeX, icônes) ;
 * - ensuite : tout est servi depuis le cache, l'application s'ouvre hors ligne ;
 * - une nouvelle version s'installe en arrière-plan et prend la main au prochain lancement.
 * Aucune requête vers l'extérieur : seules les ressources de l'application sont concernées. */
const VERSION = '__VERSION__';
/* global __FILES__ -- remplacé au build par la liste des fichiers */
const FILES = __FILES__;
const CACHE = `studio-tableau-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith('studio-tableau-') && k !== CACHE) await caches.delete(k);
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'activer') void self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // navigation : la page de l'application, même hors ligne (cache d'abord : ouverture immédiate)
  const key = req.mode === 'navigate' ? '/index.html' : url.pathname;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(key);
      if (hit) return hit;
      return fetch(req);
    })()
  );
});
