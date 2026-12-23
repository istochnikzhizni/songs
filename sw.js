const CACHE_NAME = 'kiz_songs-23.12.26';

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

    if (url.pathname.toLowerCase().endsWith('.pdf')) {
        event.respondWith(fetch(event.request));
        return;
    }

    // if (url.pathname.endsWith('.json')) {
    //     event.respondWith(
    //         fetch(event.request)
    //             .then((networkResponse) => networkResponse)
    //             .catch(() => new Response('[]', {
    //                 status: 200,
    //                 headers: { 'Content-Type': 'application/json' }
    //             }))
    //     );
    //     return;
    // }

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