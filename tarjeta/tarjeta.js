'use strict';
/* Tarjeta de contacto — QR, uso sin conexión y compartir. Sin dependencias.
   Los botones nacen ocultos en el HTML: sin JavaScript no se muestran
   controles que no funcionarían. */

const URL_TARJETA = 'https://cabrera.pe/tarjeta/';

/* Código QR ------------------------------------------------------------- */
const dialogo = document.getElementById('qr-dialog');
const botonQr = document.getElementById('btn-qr');

if (dialogo && botonQr && typeof dialogo.showModal === 'function') {
  botonQr.hidden = false;
  botonQr.addEventListener('click', () => dialogo.showModal());
  document.getElementById('btn-close').addEventListener('click', () => dialogo.close());
  // Clic en el fondo oscuro (fuera del contenido) cierra el diálogo.
  dialogo.addEventListener('click', event => { if (event.target === dialogo) dialogo.close(); });
  dialogo.addEventListener('close', () => botonQr.focus());

  // Dos códigos: uno abre la tarjeta; el otro lleva el contacto dentro y no necesita internet.
  const imagen = document.getElementById('qr-img');
  const nota = document.getElementById('qr-nota');
  const modos = [...dialogo.querySelectorAll('[data-qr]')];
  modos.forEach(boton => boton.addEventListener('click', () => {
    modos.forEach(otro => otro.setAttribute('aria-pressed', String(otro === boton)));
    imagen.src = boton.dataset.qr;
    imagen.alt = boton.dataset.alt;
    nota.textContent = boton.dataset.nota;
  }));
}

/* Sin conexión ----------------------------------------------------------- */
// sw.js guarda la tarjeta en el teléfono; aquí solo se registra y se avisa del estado.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
const avisoSinConexion = document.getElementById('offline');
if (avisoSinConexion) {
  const actualizar = () => { avisoSinConexion.hidden = navigator.onLine; };
  window.addEventListener('online', actualizar);
  window.addEventListener('offline', actualizar);
  actualizar();
}

/* Compartir -------------------------------------------------------------- */
const botonCompartir = document.getElementById('btn-share');
const etiqueta = document.getElementById('share-label');
const estado = document.getElementById('share-status');

if (botonCompartir && etiqueta && estado) {
  botonCompartir.hidden = false;
  let temporizador;
  const avisar = texto => {
    etiqueta.textContent = texto;
    estado.textContent = texto;
    clearTimeout(temporizador);
    temporizador = setTimeout(() => { etiqueta.textContent = 'Compartir'; estado.textContent = ''; }, 2500);
  };

  botonCompartir.addEventListener('click', async () => {
    const datos = {
      title: 'Martin Cabrera Marchán',
      text: 'Martin Cabrera Marchán · Abogado, árbitro y consultor. Tarjeta de contacto:',
      url: URL_TARJETA,
    };
    if (navigator.share) {
      try { await navigator.share(datos); } catch (_) { /* la persona canceló */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(URL_TARJETA);
      avisar('Enlace copiado');
    } catch (_) {
      // Sin permiso de portapapeles: el QR muestra la dirección para copiarla a mano.
      if (dialogo && typeof dialogo.showModal === 'function') dialogo.showModal();
      else avisar('cabrera.pe/tarjeta');
    }
  });
}
