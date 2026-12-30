// Service Worker — e-SURAT UMKM v3.2.1
// Aturan Turbo2: Cache aset statis saja; API GAS (/exec) tidak pernah di-cache SW.
var CACHE_NAME = 'esurat-umkm-v3.8.19';
var ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './css/panggung.css',
  './js/config.js',
  './js/ikon.js',
  './js/api.js',
  './js/data.js',
  './js/upload.js',
  './js/logika.js',
  './js/demo.js',
  './js/router.js',
  './js/views/public.js',
  './js/views/dashboard.js',
  './js/views/surat.js',
  './js/views/kontrak.js',
  './js/views/efaktur_ba.js',
  './js/views/arsip_radar.js',
  './js/views/crm.js',
  './js/views/admin_master.js',
  './js/panggung3d.js',
  './js/views/studio.js',
  './js/views/akses.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE_NAME).then(function (c) { return c.addAll(ASSETS); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (e) {
  var url = e.request.url;
  if (e.request.method !== 'GET' || url.indexOf('script.google.com') !== -1 || url.indexOf('/exec') !== -1) {
    return;
  }
  e.respondWith(
    fetch(e.request).then(function (res) {
      if (res && res.status === 200) {
        var clone = res.clone();
        caches.open(CACHE_NAME).then(function (c) { c.put(e.request, clone); });
      }
      return res;
    }).catch(function () {
      return caches.match(e.request);
    })
  );
});
