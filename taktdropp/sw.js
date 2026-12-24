/* Gör att spelet kan installeras och fungerar utan internet.
   Hämtar alltid från nätet först, så att nya versioner syns direkt,
   och använder sparade kopior bara när nätet inte svarar. */
const CACHE = 'taktdropp-v1';
const FILES = ['./', 'index.html', 'latar.js', 'analys.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'latar/sing-along-with-jim.mp3', 'latar/cheery-monday.mp3', 'latar/fluffing-a-duck.mp3', 'latar/move-forward.mp3'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('taktdropp-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if(url.origin !== location.origin && !font) return;
  e.respondWith(
    fetch(req).then(res => {
      if(res.ok || res.type === 'opaque'){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, {ignoreSearch:true}).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined)))
  );
});
