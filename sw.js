// Service worker de Vuelvo: permite instalar la app y abrirla aunque falle la conexión.
// Estrategia: primero la red (para tener siempre la última versión) y, si no hay, la copia guardada.
// Los datos de Supabase no se guardan aquí: siempre se piden en directo.
const VERSION = 'vuelvo-v2';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (evento) => {
  evento.waitUntil((async () => {
    const claves = await caches.keys();
    await Promise.all(claves.filter((c) => c !== VERSION).map((c) => caches.delete(c)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (evento) => {
  const peticion = evento.request;
  if (peticion.method !== 'GET') return;
  const url = new URL(peticion.url);
  const propia = url.origin === self.location.origin;
  const libreria = url.hostname === 'cdn.jsdelivr.net';
  if (!propia && !libreria) return; // Supabase, Google, etc.: sin tocar

  evento.respondWith((async () => {
    const cache = await caches.open(VERSION);
    try {
      // En lo propio se pregunta siempre al servidor si hay versión nueva (sin esperar a que caduque la copia).
      const respuesta = await fetch(peticion, propia ? { cache: 'no-cache' } : {});
      if (respuesta.ok) cache.put(peticion, respuesta.clone());
      return respuesta;
    } catch (error) {
      const guardada = await cache.match(peticion, { ignoreSearch: propia && peticion.mode === 'navigate' });
      if (guardada) return guardada;
      throw error;
    }
  })());
});
