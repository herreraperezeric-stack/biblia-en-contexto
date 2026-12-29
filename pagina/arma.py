#!/usr/bin/env python3
"""Arma la página web en la carpeta indicada: la app de web/ más lo de pagina/. Uso: python3 pagina/arma.py _sitio"""
import hashlib, json, pathlib, re, shutil, sys

P = pathlib.Path(__file__).resolve().parent
W, S = P.parent / 'web', pathlib.Path(sys.argv[1])
shutil.rmtree(S, ignore_errors=True)
shutil.copytree(W, S)
shutil.copytree(P / 'iconos', S / 'iconos')
for f in ('pagina.js', 'pagina.css', 'manifest.webmanifest'):
    shutil.copy(P / f, S / f)


def cambia(t, a, b):
    if len(re.findall(a, t)) != 1:
        sys.exit(f'index.html cambió: no se encuentra una sola vez {a}')
    return re.sub(a, lambda _: b, t)


h = (S / 'index.html').read_text(encoding='utf-8')
h = cambia(h, r'<meta name="viewport"[^>]*>\n', (P / 'cabeza.html').read_text(encoding='utf-8'))
h = cambia(h, r'<meta name="theme-color" content[^>]*>\n', '')
h = cambia(h, r'<link rel="stylesheet" href="app\.css">', '<link rel="stylesheet" href="app.css">\n<link rel="stylesheet" href="pagina.css">')
h = cambia(h, r'<footer>', (P / 'cuerpo.html').read_text(encoding='utf-8') + '<footer>')
h = cambia(h, r'<script src="strong\.js"></script>', '<script src="pagina.js"></script>\n<script src="strong.js"></script>')
(S / 'index.html').write_text(h, encoding='utf-8')

# recordatorio diario para el calendario, uno por cada media hora
URL = 'https://herreraperezeric-stack.github.io/biblia-en-contexto/#plan'
(S / 'avisos').mkdir()
for n in range(48):
    h, m = n // 2, n % 2 * 30
    (S / f'avisos/{h:02}{m:02}.ics').write_text('\r\n'.join([
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Biblia en contexto//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
        f'UID:lectura-{h:02}{m:02}@biblia-en-contexto', 'DTSTAMP:20260101T000000Z', f'DTSTART:20260101T{h:02}{m:02}00', 'DURATION:PT15M', 'RRULE:FREQ=DAILY',
        'SUMMARY:Leer la Biblia', 'DESCRIPTION:Abre Biblia en contexto y mira qué te toca hoy.', f'URL:{URL}', 'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Leer la Biblia', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', '']), encoding='utf-8', newline='')
(S / '.nojekyll').touch()

# lista de archivos con su resumen: así cada celular descarga solo lo que cambió. Las otras versiones se bajan aparte, si se piden.
F = {}
for f in sorted(S.rglob('*')):
    r = f.relative_to(S).as_posix()
    if f.is_file() and not r.startswith(('ver/', 'avisos/', '.')) and r != 'iconos/compartir.png':
        F[r] = hashlib.sha256(f.read_bytes()).hexdigest()[:10]
s = (P / 'sw.js').read_text(encoding='utf-8')
V = hashlib.sha256((s + json.dumps(F)).encode()).hexdigest()[:10]
(S / 'sw.js').write_text(s.replace('__V__', V).replace('__F__', json.dumps(F, separators=(',', ':'))), encoding='utf-8')
print(f'{len(F)} archivos para usar sin internet, versión {V}')
