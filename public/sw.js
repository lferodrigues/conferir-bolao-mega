// Deixa o app instalável e abre mesmo sem internet.
const CACHE = 'confere-mega-v6';
const BASE = ['/', '/manifest.webmanifest', '/logo.webp', '/icones/icone-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;

  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then((r) => { if (r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put('/', copia)); } return r; })
        .catch(() => caches.match('/')),
    );
    return;
  }

  // Arquivos com nome único ou que não mudam: cache primeiro.
  if (/^\/(assets|ocr|icones|telas)\//.test(url.pathname) || ['/logo.webp', '/marca-felipe-rodrigues.svg'].includes(url.pathname)) {
    e.respondWith(
      caches.match(e.request).then((achado) => achado || fetch(e.request).then((r) => {
        if (r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); }
        return r;
      })),
    );
  }
});
