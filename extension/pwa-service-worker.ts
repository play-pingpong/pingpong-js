/** Lets the web app start without a connection. It only touches the app's own files, never the requests people send. */
declare const __FILES__: string[]; // vite.config.pwa.mts puts in the files of this version

const CACHE = 'pingpong-app';
const worker = self as any;

// A new version waits until all pages of the old one are closed, so nothing changes under a running collection
worker.addEventListener('install', (event: any) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(__FILES__)));
});

// Then the files of older versions can go
worker.addEventListener('activate', (event: any) => {
  const kept = new Set(__FILES__.map((file) => new URL(file, worker.location.href).href));
  event.waitUntil(caches.open(CACHE).then(async (cache) => {
    const old = (await cache.keys()).filter(({ url }) => !kept.has(url));
    await Promise.all(old.map((request) => cache.delete(request)));
  }));
});

worker.addEventListener('fetch', (event: any) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(worker.registration.scope)) return;
  if (request.mode === 'navigate') {
    // The page always comes from the server when it can, so a new version is there right away
    event.respondWith(fetch(request).catch(async () => (await caches.match(worker.registration.scope)) ?? Response.error()));
  } else {
    event.respondWith(caches.match(request).then((kept) => kept ?? fetch(request)));
  }
});

export {};
