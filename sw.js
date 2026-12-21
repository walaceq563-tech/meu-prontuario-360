// Meu Prontuário 360 — service worker do pacote instalável (v20.24)
// Cache só do PROGRAMA. Dados de saúde ficam em localStorage/IndexedDB
// do aparelho e nunca são lidos, copiados ou apagados por este arquivo.
const CACHE = 'mp360-app-v20.24-2';
const APP_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.svg',
  './icon-512.svg',
  './icon-maskable-192.svg',
  './icon-maskable-512.svg'
];

self.addEventListener('install', (event) => {
  // Sem skipWaiting automatico: na primeira instalacao ativa sozinho;
  // em atualizacao, espera a pessoa tocar em "atualizar agora" no app.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(APP_FILES)));
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Fora da origem (ex.: bibliotecas de PDF/OCR sob demanda, IA opcional):
  // nunca interceptar nem guardar em cache.
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/')) {
    // Programa: rede primeiro (atualizacao chega), cache como reserva offline.
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true }))
    );
    return;
  }
  // Icones/manifest: cache primeiro, rede como reserva.
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((cache) => cache.put(req, copy));
      return res;
    }))
  );
});
