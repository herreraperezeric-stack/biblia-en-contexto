#!/usr/bin/env python3
"""Firma el APK con la clave de la app (esquema v2 de Android, que sirve desde Android 7).

Uso: python3 firmar.py <clave.txt> <entrada.apk> <salida.apk>
clave.txt tiene el formato «clave:archivo PKCS12 en base64». No se guarda en el repositorio.
Sirve para APK ya alineados (los que crea Gradle). Quita la firma anterior y pone la nueva.
"""
import base64, hashlib, struct, sys
from cryptography.hazmat.primitives import hashes, serialization as s
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.serialization import pkcs12

MAGIA = b'APK Sig Block 42'
RSA_SHA256 = 0x0103
V2, RELLENO = 0x7109871a, 0x42726577


def con_largo(b):
    return struct.pack('<I', len(b)) + b


def lista(*partes):
    return con_largo(b''.join(con_largo(p) for p in partes))


def partes(apk):
    """Separa el APK en contenido, índice y cierre, sin el bloque de firma que tuviera."""
    fin = apk.rfind(b'PK\x05\x06')
    if fin < 0 or fin + 22 + struct.unpack_from('<H', apk, fin + 20)[0] != len(apk):
        sys.exit('El archivo no parece un APK completo.')
    largo, indice = struct.unpack_from('<II', apk, fin + 12)
    if indice + largo != fin:
        sys.exit('El índice del APK no termina donde debe.')
    corte = indice
    if apk[indice - 16:indice] == MAGIA:
        corte = indice - struct.unpack_from('<Q', apk, indice - 24)[0] - 8
    return apk[:corte], apk[indice:fin], apk[fin:]


def resumen(contenido, indice, cierre):
    # el cierre se resume como si el índice empezara donde empieza la firma
    cierre = cierre[:16] + struct.pack('<I', len(contenido)) + cierre[20:]
    h = []
    for zona in (contenido, indice, cierre):
        for i in range(0, len(zona), 1 << 20):
            t = zona[i:i + (1 << 20)]
            h.append(hashlib.sha256(b'\xa5' + struct.pack('<I', len(t)) + t).digest())
    return hashlib.sha256(b'\x5a' + struct.pack('<I', len(h)) + b''.join(h)).digest()


def firma(apk, llave, cert):
    contenido, indice, cierre = partes(apk)
    contenido += b'\0' * (-len(contenido) % 4096)
    datos = (lista(struct.pack('<I', RSA_SHA256) + con_largo(resumen(contenido, indice, cierre)))
             + lista(cert.public_bytes(s.Encoding.DER)) + lista())
    f = llave.sign(datos, padding.PKCS1v15(), hashes.SHA256())
    publica = llave.public_key().public_bytes(s.Encoding.DER, s.PublicFormat.SubjectPublicKeyInfo)
    firmante = con_largo(datos) + lista(struct.pack('<I', RSA_SHA256) + con_largo(f)) + con_largo(publica)
    v2 = lista(firmante)
    par = lambda i, v: struct.pack('<QI', len(v) + 4, i) + v
    cuerpo = par(V2, v2)
    cuerpo += par(RELLENO, b'\0' * (-(len(cuerpo) + 8 + 12 + 24) % 4096))
    largo = struct.pack('<Q', len(cuerpo) + 24)
    bloque = largo + cuerpo + largo + MAGIA
    cierre = cierre[:16] + struct.pack('<I', len(contenido) + len(bloque)) + cierre[20:]
    return contenido + bloque + indice + cierre


def main():
    clave, entrada, salida = sys.argv[1:]
    texto = ''.join(open(clave).read().split())
    c, _, b = texto.partition(':')
    llave, cert, _ = pkcs12.load_key_and_certificates(base64.b64decode(b), c.encode())
    open(salida, 'wb').write(firma(open(entrada, 'rb').read(), llave, cert))
    print('Firmado. Huella del certificado:', cert.fingerprint(hashes.SHA256()).hex())


if __name__ == '__main__':
    main()
