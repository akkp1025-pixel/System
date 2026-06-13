// JEE Ascension System — Service Worker v4
const CACHE = 'jee-system-v4';
const ASSETS = ['./index.html', './manifest.json', './icon.svg'];

// Install — cache all assets
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

// Activate — clear old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch — serve from cache, fallback to network
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(cached => {
      const network = fetch(e.request).then(res => {
        if (res && res.status === 200 && e.request.url.startsWith(self.location.origin)) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});

// Push notifications handler
self.addEventListener('push', e => {
  const data = e.data ? e.data.json() : { title: 'JEE System', body: 'System alert.' };
  e.waitUntil(
    self.registration.showNotification(data.title || 'JEE System', {
      body: data.body || 'The System has a message.',
      icon: './icon.svg',
      badge: './icon.svg',
      vibrate: [200, 100, 200],
      data: data,
      actions: [
        { action: 'open', title: 'Open System' },
        { action: 'dismiss', title: 'Dismiss' }
      ]
    })
  );
});

// Notification click
self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.action === 'open' || !e.action) {
    e.waitUntil(clients.openWindow('./index.html'));
  }
});

// Background sync — schedule automation checks
self.addEventListener('sync', e => {
  if (e.tag === 'auto-check') {
    e.waitUntil(
      self.clients.matchAll().then(clients => {
        clients.forEach(c => c.postMessage({ type: 'RUN_AUTO' }));
      })
    );
  }
});
