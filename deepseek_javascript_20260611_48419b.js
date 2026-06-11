// Service Worker dla Gadu-Gadu PWA
const CACHE_NAME = 'gg-retro-v1';
const ASSETS = [
    './',
    './index.html',
    './styles.css',
    './app.js',
    './protocol.js',
    './manifest.json'
];

// Instalacja
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(ASSETS))
            .then(() => self.skipWaiting())
    );
});

// Aktywacja
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys.filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});

// Pobieranie (cache first, potem network)
self.addEventListener('fetch', (event) => {
    event.respondWith(
        caches.match(event.request)
            .then(response => response || fetch(event.request))
    );
});

// Powiadomienia push
self.addEventListener('push', (event) => {
    const data = event.data ? event.data.json() : { title: 'GG', body: 'Nowa wiadomość!' };
    event.waitUntil(
        self.registration.showNotification(data.title, {
            body: data.body,
            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="%23FFD700"/></svg>'
        })
    );
});

// Kliknięcie w powiadomienie
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    event.waitUntil(
        clients.matchAll({ type: 'window' })
            .then(clients => {
                if (clients.length > 0) {
                    clients[0].focus();
                } else {
                    clients.openWindow('./');
                }
            })
    );
});