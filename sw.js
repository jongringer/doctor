var VERSION = 'doctor-app-v11';
var PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (c) {
      return Promise.all(PRECACHE.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k.indexOf('doctor-app-') === 0 && k !== VERSION; })
            .map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/')) {
    e.respondWith((async function () {
      try {
        var net = await fetch(req, { cache: 'no-store' });
        var c = await caches.open(VERSION);
        c.put(req, net.clone());
        return net;
      } catch (err) {
        var cc = await caches.open(VERSION);
        return (await cc.match(req, { ignoreSearch: true })) || (await cc.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  e.respondWith((async function () {
    var sc = await caches.open(VERSION);
    var cached = await sc.match(req, { ignoreSearch: true });
    if (cached) {
      fetch(req).then(function (net) {
        if (net && net.ok) sc.put(req, net.clone());
      }).catch(function () {});
      return cached;
    }
    try {
      var net2 = await fetch(req);
      if (net2 && net2.ok) sc.put(req, net2.clone());
      return net2;
    } catch (err2) {
      return Response.error();
    }
  })());
});
