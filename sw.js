const CACHE_NAME = 'kiz_songs-v2';

const ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './files/kiz_songs.pdf',
    './files/kiz_xmas.pdf',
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

    event.respondWith(
        caches.match(event.request).then(async (cached) => {
            if (cached) return cached;

            const networkResponse = await fetch(event.request);

            if (networkResponse.status === 200 &&
                networkResponse.type === 'basic') {
                const cache = await caches.open(CACHE_NAME);
                await cache.put(event.request, networkResponse.clone());
            }

            return networkResponse;
        })
    );
});