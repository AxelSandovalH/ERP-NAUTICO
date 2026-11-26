// Service worker de FleetNautic. A propósito NO guarda páginas ni datos: la información de cada empresa
// siempre se pide al servidor. Solo muestra un aviso cuando no hay conexión.
const CACHE = "fleetnautic-v1";
const SIN_CONEXION = "/sin-conexion.html";
const ARCHIVOS = [SIN_CONEXION, "/icons/icon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(() => caches.match(SIN_CONEXION)));
  else if (new URL(e.request.url).pathname === "/icons/icon-192.png") e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
