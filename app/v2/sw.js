/* Service worker: abre offline. Subir a versão a cada publicação que mude arquivos. */
var VERSAO = 'treino-v0.1.8';
var ARQUIVOS = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icone.svg',
  'js/util.js', 'js/db.js', 'js/metricas.js', 'js/gamificacao.js', 'js/ia.js', 'js/saude.js', 'js/demo.js', 'js/app.js', 'js/viewport.js'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSAO).then(function (c) { return c.addAll(ARQUIVOS); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSAO; }).map(function (k) { return caches.delete(k); })); }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Rede primeiro (sempre a versão nova quando há internet); cache só quando offline.
  e.respondWith(fetch(e.request).then(function (r) {
    var copia = r.clone(); caches.open(VERSAO).then(function (c) { c.put(e.request, copia); }); return r;
  }).catch(function () { return caches.match(e.request); }));
});
