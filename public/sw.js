// A pass-through service worker — it exists solely to satisfy browsers'
// PWA-installability criteria (Chrome/Android requires one to offer the
// "Install app" prompt). It does not cache anything: every feature here
// (the analyzer, Practice Studio, second opinions) needs a live network
// call anyway, so there's no real offline experience to build for.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  event.respondWith(fetch(event.request));
});
