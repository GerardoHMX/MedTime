// Service worker mínimo: permite instalar la app y abrirla sin conexión.
// Funciona en la raíz o en una subcarpeta (GitHub Pages: /MedTime/): toma la base de su "scope".
// - Páginas: primero la red (siempre la versión más nueva) y, sin conexión, la copia guardada.
// - Archivos de _expo/static y assets: llevan un hash en el nombre, así que se pueden guardar.
const CACHE = 'medtime-v1';
const BASE = new URL(self.registration.scope).pathname;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll([BASE, BASE + 'manifest.json', BASE + 'logo192.png'])));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // El marco de la promoción no es la app: no debe guardarse como su copia sin conexión.
  if (url.pathname === BASE + 'widget.html') return;
  // La página de presentación tampoco.
  if (url.pathname.startsWith(BASE + 'conoce')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(BASE, copy));
          return res;
        })
        .catch(() => caches.match(BASE)),
    );
    return;
  }

  if (url.pathname.startsWith(BASE + '_expo/static/') || url.pathname.startsWith(BASE + 'assets/')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
            return res;
          }),
      ),
    );
  }
});
