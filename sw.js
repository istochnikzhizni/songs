const CACHE_NAME = 'kiz_songs-v1.1';

const APP_SHELL = [
    './',
    './index.html',
    './manifest.json'
];

// Install: cache essential application files.
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(APP_SHELL))
            .then(() => self.skipWaiting())
    );
});

// Activate: remove only outdated caches belonging to this app.
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys
                    .filter(key =>
                        key.startsWith('kiz_songs-') &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

// Fetch: cache-first for PDFs and static resources.
self.addEventListener('fetch', (event) => {
    const request = event.request;

    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    event.respondWith(
        caches.match(request).then(async (cachedResponse) => {
            if (cachedResponse) {
                return cachedResponse;
            }

            try {
                const networkResponse = await fetch(request);

                if (networkResponse.ok && networkResponse.type === 'basic') {
                    const cache = await caches.open(CACHE_NAME);

                    event.waitUntil(
                        cache.put(request, networkResponse.clone())
                    );
                }

                return networkResponse;

            } catch (error) {
                if (request.mode === 'navigate') {
                    const cache = await caches.open(CACHE_NAME);
                    const fallback = await cache.match('./index.html');

                    if (fallback) return fallback;
                }

                return new Response(
                    'Resource unavailable offline.',
                    {
                        status: 503,
                        statusText: 'Service Unavailable',
                        headers: {
                            'Content-Type': 'text/plain; charset=utf-8'
                        }
                    }
                );
            }
        })
    );
});