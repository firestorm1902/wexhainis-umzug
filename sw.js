// Service Worker: Seite auch bei schlechtem Netz öffnen (Netz zuerst, sonst Zwischenspeicher)
const VERSION = '1.45.0';
const CACHE = 'umzug-v' + VERSION;
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png'];
const WEXCORE = ['wex-core.css', 'wex-base.js', 'wex-core.js', 'wex-weather.js'].map(f => '/wexhainis-stundentracker/core/' + f);   // gemeinsame Bausteine, schon beim ersten Öffnen sichern
// Firebase (versionierte Adresse, ändert sich nie) und Schriften: eigener Speicher, von WexUmzug, Chat und WexApps gemeinsam genutzt, übersteht Updates
const FBC = 'wex-fb', LIBS = ['app', 'auth', 'firestore'].map(x => 'https://www.gstatic.com/firebasejs/13.4.0/firebase-' + x + '.js');
const keep = (name, list, opt) => caches.open(name).then(c => Promise.all(list.map(u => (opt ? Promise.resolve() : c.match(u)).then(h => h || c.add(new Request(u, opt))).catch(() => {}))));
self.addEventListener('install', e => { e.waitUntil(Promise.all([caches.open(CACHE).then(c => c.addAll(CORE)), keep(CACHE, WEXCORE, { cache: 'reload' }), keep(FBC, LIBS)]).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('umzug-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method === 'GET' && ((u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) || u.hostname === 'fonts.gstatic.com')) {
    e.respondWith(caches.open(FBC).then(c => c.match(e.request).then(h => h || fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; })))); return;
  }
  if (e.request.method === 'GET' && u.hostname === 'fonts.googleapis.com') {
    e.respondWith(fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') { const k = r.clone(); caches.open(FBC).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request).then(r => r || Response.error()))); return;
  }
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const core = u.pathname.startsWith('/wexhainis-stundentracker/core/');   // gemeinsame Bausteine immer frisch
  e.respondWith(fetch(e.request, core ? { cache: 'no-cache' } : undefined).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(ca => ca.put(e.request, c)); } return r; })
    .catch(() => caches.open(CACHE).then(c => c.match(e.request)).then(r => r || caches.match(e.request)).then(r => r || (e.request.mode === 'navigate' ? caches.open(CACHE).then(c => c.match('./index.html')) : null)).then(r => r || Response.error())));   // zuerst die eigene Kopie: andere Apps können ältere Bausteine haben
});
