const CACHE_NAME = 'iceyacht-qc-suite-v5.9';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=5.8',
  './logo.js?v=5.8',
  './config.js?v=5.8',
  './charts.js?v=5.8',
  './xlsx-engine.js?v=5.8',
  './pdf-engine.js?v=5.8',
  './app.js?v=5.8',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.hostname.includes('script.google.com') || u.hostname.includes('googleusercontent.com')) return;
  if (u.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request).then(resp => {
      if (resp && resp.status === 200) {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
      }
      return resp;
    }).catch(() => caches.match(e.request).then(c => c || caches.match('./index.html')))
  );
});
