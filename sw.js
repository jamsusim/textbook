/* 오프라인에서도 열리도록 핵심 파일을 저장해 두는 서비스 워커
   파일을 고쳐서 올릴 때는 아래 CACHE 이름의 v1 숫자를 올려 주세요(v2, v3 …). */
var CACHE = 'textbook-v11';
var V = '?v=11';
var ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/styles.css' + V,
  './assets/curriculum.js' + V,
  './assets/curriculum-4-1.js' + V,
  './assets/curriculum-5-1.js' + V,
  './assets/curriculum-5-2.js' + V,
  './assets/curriculum-6-1.js' + V,
  './assets/curriculum-6-2.js' + V,
  './assets/curriculum-m1-1.js' + V,
  './assets/curriculum-m1-2.js' + V,
  './assets/curriculum-m2-1.js' + V,
  './assets/curriculum-m2-2.js' + V,
  './assets/curriculum-m3-1.js' + V,
  './assets/curriculum-m3-2.js' + V,
  './assets/diagrams.js' + V,
  './assets/app.js' + V,
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon.svg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      var reqs = ASSETS.map(function (u) { return new Request(u, { cache: 'reload' }); });
      return cache.addAll(reqs).catch(function () {});
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./index.html');
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      });
    })
  );
});
