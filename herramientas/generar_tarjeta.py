#!/usr/bin/env python3
"""Genera los archivos de la tarjeta de contacto (cabrera.pe/tarjeta/).

  tarjeta/martin-cabrera.vcf   contacto para «Guardar contacto» (vCard 3.0, con foto)
  tarjeta/qr.svg               código QR que abre la tarjeta
  tarjeta/qr-contacto.svg      código QR con el contacto dentro (sirve sin internet)

Ejecútalo solo cuando cambie un dato de contacto o la dirección de la tarjeta:

  python3 herramientas/generar_tarjeta.py

El .vcf usa solo la biblioteca estándar. El QR necesita «segno»
(pip install segno); si no está instalado, se conserva el qr.svg existente.
Los datos de abajo deben coincidir con los que muestra tarjeta/index.html.
"""
import base64
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / 'tarjeta'
FOTO = RAIZ / 'assets' / 'martin-cabrera-contacto-400.jpg'

URL_TARJETA = 'https://cabrera.pe/tarjeta/'
NOMBRES, APELLIDOS = 'Martin', 'Cabrera Marchán'
CARGO = 'Abogado, árbitro y consultor'
ORGANIZACION = 'IPOC Consultores'
CORREO = 'martin@cabrera.pe'
TELEFONO = '+51997362604'  # formato internacional sin espacios; vacío = no se incluye
NOTA = 'Gestión pública, asuntos parlamentarios, relaciones interinstitucionales y arbitraje.'
ENLACES = [  # (etiqueta, dirección)
    ('Sitio web', 'https://cabrera.pe/'),
    ('Tarjeta digital', URL_TARJETA),
    ('Publicaciones', 'https://cabrera.pe/publicaciones/'),
]
REDES = [  # (tipo vCard, dirección)
    ('linkedin', 'https://www.linkedin.com/in/martcab/'),
    ('twitter', 'https://x.com/martcab'),
    ('instagram', 'https://www.instagram.com/martcab/'),
    ('facebook', 'https://www.facebook.com/martcab'),
    ('tiktok', 'https://www.tiktok.com/@martcab9'),
]


def escapar(texto: str) -> str:
    return texto.replace('\\', '\\\\').replace(',', '\\,').replace(';', '\\;').replace('\n', '\\n')


def plegar(linea: str) -> str:
    """Corta las líneas a 75 octetos (RFC 2426) sin partir caracteres UTF-8."""
    partes, actual, limite = [], '', 75
    for caracter in linea:
        if len((actual + caracter).encode('utf-8')) > limite:
            partes.append(actual)
            actual, limite = caracter, 74  # las continuaciones llevan un espacio delante
        else:
            actual += caracter
    partes.append(actual)
    return '\r\n '.join(partes)


def vcard() -> str:
    lineas = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        f'N:{escapar(APELLIDOS)};{escapar(NOMBRES)};;;',
        f'FN:{escapar(NOMBRES + " " + APELLIDOS)}',
        f'ORG:{escapar(ORGANIZACION)}',
        f'TITLE:{escapar(CARGO)}',
        f'EMAIL;TYPE=INTERNET,WORK,PREF:{CORREO}',
    ]
    if TELEFONO:
        lineas.append(f'TEL;TYPE=CELL,VOICE,PREF:{TELEFONO}')
    for i, (etiqueta, url) in enumerate(ENLACES, 1):
        lineas += [f'item{i}.URL:{url}', f'item{i}.X-ABLabel:{escapar(etiqueta)}']
    lineas += [f'X-SOCIALPROFILE;TYPE={tipo}:{url}' for tipo, url in REDES]
    lineas += [
        'ADR;TYPE=WORK:;;;Lima;;;Perú',
        f'NOTE:{escapar(NOTA)}',
        'PHOTO;ENCODING=b;TYPE=JPEG:' + base64.b64encode(FOTO.read_bytes()).decode('ascii'),
        'END:VCARD',
    ]
    return '\r\n'.join(plegar(linea) for linea in lineas) + '\r\n'


def vcard_breve() -> str:
    """Contacto mínimo para el QR sin internet: cuanto más corto, más fácil de escanear."""
    lineas = [
        'BEGIN:VCARD', 'VERSION:3.0',
        f'N:{escapar(APELLIDOS)};{escapar(NOMBRES)}',
        f'FN:{escapar(NOMBRES + " " + APELLIDOS)}',
        f'ORG:{escapar(ORGANIZACION)}',
        f'TITLE:{escapar(CARGO)}',
    ]
    if TELEFONO:
        lineas.append(f'TEL;TYPE=CELL:{TELEFONO}')
    lineas += [f'EMAIL:{CORREO}', f'URL:{URL_TARJETA}', 'END:VCARD']
    return '\r\n'.join(lineas) + '\r\n'


def main() -> None:
    SALIDA.mkdir(exist_ok=True)
    destino = SALIDA / 'martin-cabrera.vcf'
    destino.write_bytes(vcard().encode('utf-8'))
    print(f'{destino.relative_to(RAIZ)}: {destino.stat().st_size / 1024:.1f} KB')
    try:
        import segno
    except ImportError:
        print('qr.svg sin cambios: instala «segno» (pip install segno) para regenerarlo.')
        return
    qr = SALIDA / 'qr.svg'
    segno.make(URL_TARJETA, error='m').save(str(qr), kind='svg', border=2, dark='#15191e', light='#ffffff',
                                             xmldecl=False, svgclass=None, lineclass=None, omitsize=True)
    print(f'{qr.relative_to(RAIZ)}: abre {URL_TARJETA}')
    contacto = segno.make(vcard_breve().encode('utf-8'), error='l', micro=False)
    qr2 = SALIDA / 'qr-contacto.svg'
    contacto.save(str(qr2), kind='svg', border=2, dark='#15191e', light='#ffffff',
                  xmldecl=False, svgclass=None, lineclass=None, omitsize=True)
    print(f'{qr2.relative_to(RAIZ)}: contacto sin internet (QR versión {contacto.version})')


if __name__ == '__main__':
    main()
