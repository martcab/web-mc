'use strict';
/* Tarjeta de contacto — funcionamiento sin conexión.
   Guarda en el teléfono la tarjeta y sus recursos la primera vez que se abre.
   - La página: primero la red (para traer la última columna); si no responde
     en 3 segundos o no hay conexión, la copia guardada.
   - Estilos, fuentes, fotos, QR y contacto: la copia guardada al instante,
     y se renueva en segundo plano cuando hay conexión.
   Al cambiar la lista de recursos, sube el número de VERSION. */

const VERSION = 'tarjeta-v1';
const RECURSOS = [
  './',
  'tarjeta.css',
  'tarjeta.js',
  'tarjeta.webmanifest',
  'martin-cabrera.vcf',
  'qr.svg',
  'qr-contacto.svg',
  'icono-192.png',
  '../favicon.svg',
  '../assets/fonts/archivo-variable.woff2',
  '../assets/fonts/public-sans-variable.woff2',
  '../assets/martin-cabrera-retrato-600.webp',
  '../assets/martin-cabrera-retrato-900.webp',
];
const AMBITO = new URL('./', self.location).pathname;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(RECURSOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(nombres => Promise.all(nombres.filter(n => n.startsWith('tarjeta-') && n !== VERSION).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

const guardar = async (peticion, respuesta) => {
  if (respuesta.ok && respuesta.type === 'basic') (await caches.open(VERSION)).put(peticion, respuesta.clone());
  return respuesta;
};

const paginaPrimeroRed = async peticion => {
  const cache = await caches.open(VERSION);
  const guardada = (await cache.match(peticion, { ignoreSearch: true })) || (await cache.match('./'));
  const deRed = fetch(peticion).then(r => guardar(peticion, r));
  if (!guardada) return deRed;
  const espera = new Promise(resolve => setTimeout(() => resolve(guardada), 3000));
  return Promise.race([deRed.catch(() => guardada), espera]);
};

const recursoGuardadoPrimero = async peticion => {
  const guardada = await caches.match(peticion, { ignoreSearch: true });
  const deRed = fetch(peticion).then(r => guardar(peticion, r));
  if (!guardada) return deRed;
  deRed.catch(() => {});
  return guardada;
};

self.addEventListener('fetch', event => {
  const peticion = event.request;
  const url = new URL(peticion.url);
  if (peticion.method !== 'GET' || url.origin !== self.location.origin) return;
  if (peticion.mode === 'navigate') {
    // Solo la propia tarjeta; el resto del sitio se pide a la red como siempre.
    if (url.pathname === AMBITO || url.pathname === AMBITO + 'index.html') event.respondWith(paginaPrimeroRed(peticion));
    return;
  }
  event.respondWith(recursoGuardadoPrimero(peticion));
});
