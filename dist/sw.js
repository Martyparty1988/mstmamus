/**
 * MST Service Worker - Production Ready
 * 
 * Strategie:
 * 1. Navigation Request -> Network First -> Fallback to index.html (SPA support)
 * 2. Hashed Assets (/assets/...) -> Cache First (Immutable)
 * 3. Static Files -> Stale While Revalidate
 * 4. API/Data -> Network First / Firebase SDK handles internal offline logic
 */

const CACHE_NAME = 'mst-v2-core';
const ASSETS_CACHE = 'mst-v2-assets';
const DATA_CACHE = 'mst-v2-data';

// Core content needed immediately
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon.svg',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png'
];

// --- INSTALL ---
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// --- ACTIVATE ---
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (![CACHE_NAME, ASSETS_CACHE, DATA_CACHE].includes(name)) {
            return caches.delete(name);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// --- FETCH ---
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // 1. Navigation Requests (HTML) - SPA Fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .catch(() => {
          return caches.match('/index.html');
        })
    );
    return;
  }

  // 2. Hashed Assets (Vite /assets/) -> Cache First
  // Předpokládáme, že soubory v /assets/ mají hash v názvu a nemění se
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const responseClone = response.clone();
            caches.open(ASSETS_CACHE).then((cache) => {
              cache.put(request, responseClone);
            });
          }
          return response;
        });
      })
    );
    return;
  }

  // 3. Other Static Files (Images, Icons) -> Stale While Revalidate
  if (request.destination === 'image' || request.destination === 'font' || request.destination === 'manifest') {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request).then((response) => {
          if (response.ok) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseClone);
            });
          }
          return response;
        });
        return cached || networkFetch;
      })
    );
    return;
  }

  // 4. API / Data -> Network First (Basic fallback, primarily handled by App/Firebase SDK)
  if (url.pathname.startsWith('/api/') || url.hostname.includes('firebase')) {
    // Necháme Firebase SDK řešit offline persistence pro Firestore/Auth
    // Pro HTTP API requesty zkusíme fetch
    return;
  }
});
