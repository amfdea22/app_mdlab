const CACHE = 'medlab-v14';
const ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './js/data.js',
  './js/store.js',
  './js/pdf.js',
  './js/ui.js',
  './js/components.js',
  './js/app.js',
  './js/screens-inicio.js',
  './js/screens-preparo-agendar.js',
  './js/screens-laudos-perfil.js',
  './js/copilot.js',
  './img/hero-lab.jpg',
  './img/unidade-medlab.jpg',
  './img/coleta-domiciliar.jpg',
  './img/checkup-care.jpg',
  './img/checkup-basico.jpg',
  './img/checkup-mulher.jpg',
  './img/checkup-homem.jpg',
  './manifest.webmanifest',
  './icons/icon.svg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res && res.ok) {
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
      }
      return res;
    }).catch(() => caches.match(e.request).then(c => c || caches.match('./index.html')))
  );
});
