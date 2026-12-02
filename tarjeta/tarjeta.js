'use strict';
/* Tarjeta de contacto — QR y compartir. Sin dependencias.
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
