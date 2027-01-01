/*
 * 뿅뿅 수호대 — 인터넷이 끊겨도 열리게
 * 인터넷이 되면 늘 새 파일을 받아 오고, 안 될 때만 저장해 둔 것을 쓴다.
 * 그래서 파일을 고쳐도 숫자를 올릴 필요가 없다.
 */
const CACHE = 'ppyong-squad';
const ASSETS = ['./', 'index.html', 'css/style.css', 'js/data.js', 'js/art.js', 'js/audio.js', 'js/save.js', 'js/game.js', 'js/weapons.js', 'js/ui.js',
  'fonts/Jua-Regular.woff2', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html')))
  );
});
