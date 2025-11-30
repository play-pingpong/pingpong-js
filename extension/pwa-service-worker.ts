/**
 * PingPong PWA Service Worker
 * 
 * Handles:
 * - App caching for offline support
 * - PWA installation
 * - Background sync (future)
 */

const CACHE_NAME = 'pingpong-pwa-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/app.js',
  '/app.css',
  '/icons/icon-16.png',
  '/icons/icon-32.png',
  '/icons/icon-48.png',
  '/icons/icon-128.png',
];

// Install event - cache resources
self.addEventListener('install', (event: any) => {
  console.log('[PingPong PWA] Service Worker installing...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[PingPong PWA] Opened cache');
        return cache.addAll(urlsToCache).catch((err) => {
          console.error('[PingPong PWA] Failed to cache some resources:', err);
          // Continue even if some resources fail to cache
        });
      })
  );
  // Force the waiting service worker to become the active service worker
  (self as any).skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event: any) => {
  console.log('[PingPong PWA] Service Worker activating...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('[PingPong PWA] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  // Claim all clients immediately
  (self as any).clients.claim();
});

// Fetch event - serve from cache, fall back to network
self.addEventListener('fetch', (event: any) => {
  const request = event.request;
  
  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip chrome-extension:// URLs (shouldn't happen in PWA but just in case)
  if (request.url.startsWith('chrome-extension://')) {
    return;
  }

  event.respondWith(
    caches.match(request)
      .then((response) => {
        // Cache hit - return response
        if (response) {
          return response;
        }

        // Clone the request
        const fetchRequest = request.clone();

        return fetch(fetchRequest).then((response) => {
          // Check if valid response
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }

          // Clone the response
          const responseToCache = response.clone();

          caches.open(CACHE_NAME)
            .then((cache) => {
              cache.put(request, responseToCache);
            });

          return response;
        }).catch(() => {
          // Network request failed, try to serve from cache
          return caches.match(request);
        });
      })
  );
});

// Message event - handle messages from the app
self.addEventListener('message', (event: any) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    (self as any).skipWaiting();
  }
});

// Background sync (future feature for syncing collections/history)
self.addEventListener('sync', (event: any) => {
  if (event.tag === 'sync-collections') {
    console.log('[PingPong PWA] Syncing collections...');
    event.waitUntil(
      // TODO: Implement collection sync
      Promise.resolve()
    );
  }
});

// Push notifications (future feature for API monitoring)
self.addEventListener('push', (event: any) => {
  console.log('[PingPong PWA] Push notification received');
  const data = event.data?.json() ?? {};
  
  event.waitUntil(
    (self as any).registration.showNotification(data.title || 'PingPong', {
      body: data.body || 'New notification',
      icon: '/icons/icon-128.png',
      badge: '/icons/icon-48.png',
      data: data,
    })
  );
});

// Notification click handler
self.addEventListener('notificationclick', (event: any) => {
  event.notification.close();
  
  event.waitUntil(
    (self as any).clients.openWindow(event.notification.data?.url || '/')
  );
});

export {};

