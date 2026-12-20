const CACHE_NAME = 'kiz_songs-v3';

const ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './books.json',
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((k) => k.startsWith('kiz_songs-') && k !== CACHE_NAME)
                    .map((k) => caches.delete(k))
            )
        )
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    const url = new URL(event.request.url);

    // Network-first for JSON data (books.json and any future *.json)
    if (url.pathname.endsWith('.json')) {
        event.respondWith(
            fetch(event.request, { cache: 'no-store' })
                .then(async (networkResponse) => {
                    if (networkResponse.status === 200 && networkResponse.type === 'basic') {
                        const cache = await caches.open(CACHE_NAME);
                        await cache.put(event.request, networkResponse.clone());
                    }
                    return networkResponse;
                })
                .catch(() => caches.match(event.request))   // offline fallback
        );
        return;
    }

    // Cache-first for everything else (HTML, icons, PDFs)
    event.respondWith(
        caches.match(event.request).then(async (cached) => {
            if (cached) return cached;
            const networkResponse = await fetch(event.request);
            if (networkResponse.status === 200 && networkResponse.type === 'basic') {
                const cache = await caches.open(CACHE_NAME);
                await cache.put(event.request, networkResponse.clone());
            }
            return networkResponse;
        })
    );
});