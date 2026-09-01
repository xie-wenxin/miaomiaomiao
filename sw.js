/* Service Worker：离线缓存
 * - 静态资源（html/css/js/图标）：cache-first，首次安装时预缓存
 * - 词库 data/words.json：network-first，联网时优先取最新（便于更新词库），离线时回退缓存
 * - 改动任何静态资源后请 bump CACHE 版本号，以强制客户端刷新缓存
 */
const CACHE = 'vocab-v8';

const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/main.js',
  './js/store.js',
  './js/scheduler.js',
  './js/deck.js',
  './js/gesture.js',
  './js/ui.js',
  './js/stats.js',
  './data/words.json',
  './data/roots.json',
  './data/wiktionary.json',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-180.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const isWords = url.pathname.endsWith('/data/words.json');
  event.respondWith(isWords ? networkFirst(event.request) : cacheFirst(event.request));
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const resp = await fetch(request);
  const copy = resp.clone();
  caches.open(CACHE).then((cache) => cache.put(request, copy));
  return resp;
}

async function networkFirst(request) {
  try {
    const resp = await fetch(request);
    const copy = resp.clone();
    caches.open(CACHE).then((cache) => cache.put(request, copy));
    return resp;
  } catch (e) {
    const cached = await caches.match(request);
    return cached || caches.match('./index.html');
  }
}
