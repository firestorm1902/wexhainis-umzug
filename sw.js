// Service Worker: Seite auch bei schlechtem Netz öffnen (Netz zuerst, sonst Zwischenspeicher)
const VERSION = '1.17.1';
const CACHE = 'umzug-v' + VERSION;
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('umzug-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const core = u.pathname.startsWith('/wexhainis-stundentracker/core/');   // gemeinsame Bausteine immer frisch
  e.respondWith(fetch(e.request, core ? { cache: 'no-cache' } : undefined).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(ca => ca.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
