/* Guarda el juego entero en el móvil: después de la primera visita funciona sin conexión.
   V y F los rellena publicar.sh; una versión nueva se descarga aparte y entra cuando la persona pulsa «Actualizar». */
const V = 'verbena-local';
const F = ['./'];
addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' }))))));
addEventListener('message', e => { if (e.data === 'ya') skipWaiting(); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('verbena-') && n !== V).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
