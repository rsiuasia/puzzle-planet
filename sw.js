// Keeps the whole game on the device so it works offline.
// Change VERSION for every update that goes live. Without that, devices keep the old game.
const VERSION = '1.5.0';
importScripts('./files.js?v=' + VERSION);
const CACHE = 'puzzle-planet-' + VERSION;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const queue = ['./', ...self.FILES];
    const save = async (file, tries = 3) => {
      try {
        const res = await fetch(new Request(file, { cache: 'reload' }));
        if (!res.ok) throw new Error(file + ' ' + res.status);
        await cache.put(file, res);
      } catch (err) {
        if (tries <= 1) throw err;
        await save(file, tries - 1);
      }
    };
    const worker = async () => { while (queue.length) await save(queue.shift()); };
    await Promise.all(Array.from({ length: 8 }, worker));
    await self.skipWaiting(); // all files are here: the next refresh or start uses them
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('puzzle-planet-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

// Asked for by pages of version 1.3.0 and older.
self.addEventListener('message', (event) => { if (event.data === 'use-new-version') self.skipWaiting(); });

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true });
    return hit || fetch(request);
  })());
});
