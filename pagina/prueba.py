#!/usr/bin/env python3
"""Usa la página como en un iPhone: instalarla, leer sin internet, recordatorio y actualización. Uso: prueba.py <webkit|chromium>"""
import base64, functools, http.server, io, pathlib, subprocess, sys, threading, time
from playwright.sync_api import sync_playwright

MOTOR = sys.argv[1]
R = pathlib.Path(__file__).resolve().parent.parent
RAIZ = pathlib.Path('/tmp/pagina'); S = RAIZ / 'biblia-en-contexto'
FOTOS = pathlib.Path('fotos'); FOTOS.mkdir(exist_ok=True)
subprocess.run([sys.executable, str(R / 'pagina/arma.py'), str(S)], check=True)


class Sirve(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.webmanifest': 'application/manifest+json', '.ics': 'text/calendar', '.woff2': 'font/woff2', '.js': 'text/javascript'}

    def log_message(self, *a):
        pass


class Servidor(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def enciende():
    s = Servidor(('127.0.0.1', 8931), functools.partial(Sirve, directory=str(RAIZ)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


mal = []


def ok(n, bien, x=''):
    print('CORRECTO ' if bien else 'FALLA    ', n, '' if bien else x, flush=True)
    if not bien:
        mal.append(n)


U = 'http://127.0.0.1:8931/biblia-en-contexto/'
srv = enciende()
with sync_playwright() as p:
    b = getattr(p, MOTOR).launch()
    c = b.new_context(**{**p.devices['iPhone 13'], 'locale': 'es-MX'})
    g = c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)))
    foto = lambda n: g.screenshot(path=str(FOTOS / f'{MOTOR}-{n}.png'))
    g.goto(U); g.wait_for_selector('#lec .pz'); g.wait_for_timeout(700)
    ok('abre Juan 4', 'Juan 4' in g.inner_text('#lugT')); foto('inicio')
    ok('invita a poner el ícono', 'pantalla de inicio' in g.inner_text('#ins')); g.click('#ins .pri'); g.wait_for_timeout(500); foto('instalar')
    ok('explica cómo', g.locator('#insD li').count() == 3); ok('la hoja se ve', g.evaluate("getComputedStyle(document.querySelector('#insD')).opacity") == '1'); g.click('#insD [data-x]')
    ok('nada se sale de la pantalla', g.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    for h in ('manifest.webmanifest', 'iconos/iphone.png', 'iconos/compartir.png', 'avisos/0730.ics'):
        ok('existe ' + h, c.request.get(U + h).ok)
    # guardar todo para usarla sin internet
    g.wait_for_function("document.querySelector('#sinI').textContent.includes('Lista')", timeout=180000)
    ok('se guarda completa', True); g.click('#aa'); g.wait_for_timeout(400); foto('ajustes'); g.click('#aju [data-x]')
    srv.shutdown(); srv.server_close(); time.sleep(.5)
    g.reload(); g.wait_for_selector('#lec .pz'); ok('abre sin internet', True)
    g.goto(U + '#leer-ISA-53'); g.wait_for_function("document.querySelector('#lugT').textContent=='Isaías 53'&&document.querySelector('#lec .pz')")
    g.locator('#v5 .nv').click(); g.wait_for_selector('#conC [data-ci]'); ok('versículos conectados sin internet', True); foto('conectados')
    g.click('[data-img]'); g.wait_for_function("document.querySelector('#imgV').naturalWidth==1080"); g.wait_for_timeout(300); ok('crea la imagen', True); foto('imagen')
    for d in ('#imgD', '#comp'):
        g.click(d + ' [data-x]')
    g.locator('#lec .pz').first.click(); g.wait_for_selector('#fic:visible'); g.wait_for_timeout(500); ok('diccionario sin internet', len(g.inner_text('#fic')) > 60); foto('strong')
    g.goto(U + '#buscar'); g.fill('#q3', 'no temas'); g.keyboard.press('Enter'); g.wait_for_selector('.rs'); ok('busca sin internet', g.locator('.rs').count() > 10)
    # plan y recordatorio
    g.goto(U + '#plan'); g.click('[data-pl=juan]'); g.wait_for_selector('#avS'); g.select_option('#avS', '0730'); ok('recordatorio', g.get_attribute('#avL', 'href') == 'avisos/0730.ics')
    g.locator('.avi').scroll_into_view_if_needed(); foto('plan')
    ok('puede leer en voz alta', g.evaluate("'speechSynthesis' in window") or MOTOR == 'webkit')
    # vuelve internet: otra versión de la Biblia y una actualización
    srv = enciende()
    g.goto(U + '#leer-JHN-3'); g.wait_for_selector('#lec .pz'); g.click('.car .ver'); g.click('[data-des=VBL]'); g.wait_for_selector('[data-lee=VBL]', timeout=60000); ok('descarga otra versión', True); g.click('#vers [data-x]')
    i = S / 'sw.js'; t = i.read_text(); v = t.split("const V = '")[1][:10]
    (S / 'libros.json').write_text((S / 'libros.json').read_text() + ' '); h = t.split('"libros.json":"')[1][:10]
    i.write_text(t.replace(v, 'nueva00001').replace(h, 'cambiado01'))
    g.reload(); g.wait_for_selector('#act', timeout=60000); ok('avisa de la versión nueva', True); foto('nueva')
    g.click('#act button'); g.wait_for_function("caches.keys().then(k=>k.length==1&&k[0]=='bc-nueva00001')", timeout=60000); g.wait_for_selector('#act', state='detached'); g.wait_for_selector('#lec .pz')
    n = g.evaluate("caches.open('bc-nueva00001').then(c=>c.keys()).then(k=>k.length)"); ok('conserva lo ya guardado', n > 300, n)
    ok('conserva el plan', g.evaluate("JSON.parse(localStorage.getItem('bc:q-plan')).id") == 'juan')
    ok('sin errores', not er, er[:4]); b.close()
if '--fotos' in sys.argv:  # para verlas desde el registro de GitHub
    from PIL import Image
    for f in sorted(FOTOS.glob(MOTOR + '-*.png')):
        m = Image.open(f).convert('RGB'); m.thumbnail((900, 760)); z = io.BytesIO(); m.save(z, 'JPEG', quality=55)
        print(f'FOTO {f.stem} ' + base64.b64encode(z.getvalue()).decode())
print('Fallaron: ' + ', '.join(mal) if mal else 'Todo bien')
sys.exit(1 if mal else 0)
