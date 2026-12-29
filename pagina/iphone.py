#!/usr/bin/env python3
"""Abre la página en Safari dentro de un iPhone simulado (macOS con Xcode) y la usa."""
import base64, functools, json, pathlib, subprocess, sys, threading, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import http.server
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.safari.options import Options

R = pathlib.Path(__file__).resolve().parent.parent
RAIZ = pathlib.Path('/tmp/pagina'); S = RAIZ / 'biblia-en-contexto'
subprocess.run([sys.executable, str(R / 'pagina/arma.py'), str(S)], check=True)
sh = lambda *a: subprocess.run(a, capture_output=True, text=True)


class Sirve(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.webmanifest': 'application/manifest+json', '.ics': 'text/calendar', '.woff2': 'font/woff2', '.js': 'text/javascript'}

    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8931), functools.partial(Sirve, directory=str(RAIZ)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
U = 'http://localhost:8931/biblia-en-contexto/'

T = json.loads(sh('xcrun', 'simctl', 'list', 'devices', 'available', '-j').stdout)['devices']
sis = sorted((k for k in T if 'iOS' in k and any(d['name'].startswith('iPhone') for d in T[k])), key=lambda k: [int(x) for x in k.split('iOS-')[1].split('-')])[-1]
tel = next(d for d in T[sis] if d['name'].startswith('iPhone'))
print('Teléfono simulado:', tel['name'], sis.split('.')[-1], flush=True)
sh('xcrun', 'simctl', 'boot', tel['udid']); sh('xcrun', 'simctl', 'bootstatus', tel['udid'], '-b')


def foto(n):
    sh('xcrun', 'simctl', 'io', tel['udid'], 'screenshot', '--type=jpeg', '/tmp/f.jpg')
    sh('sips', '-Z', '900', '-s', 'formatOptions', '45', '/tmp/f.jpg')
    print(f'FOTO {n} ' + base64.b64encode(open('/tmp/f.jpg', 'rb').read()).decode(), flush=True)


mal = []


def ok(n, bien, x=''):
    print('CORRECTO ' if bien else 'FALLA    ', n, '' if bien else x, flush=True)
    if not bien:
        mal.append(n)


o = Options()
for k, v in {'platformName': 'iOS', 'safari:useSimulator': True, 'safari:deviceUDID': tel['udid']}.items():
    o.set_capability(k, v)
for intento in range(3):
    try:
        g = webdriver.Safari(options=o); break
    except Exception as e:
        print('intento', intento, str(e)[:300], flush=True); time.sleep(20)
else:
    sh('xcrun', 'simctl', 'openurl', tel['udid'], U); time.sleep(25); foto('safari'); sys.exit('No se pudo manejar Safari')
js = g.execute_script


def espera(c, seg=60):
    fin = time.time() + seg
    while time.time() < fin:
        try:
            if js('return !!(' + c + ')'):
                return True
        except Exception:
            pass
        time.sleep(.5)
    return False


toca = lambda s: g.find_element(By.CSS_SELECTOR, s).click()
g.get(U)
ok('abre Juan 4', espera("document.querySelector('#lec .pz')&&document.querySelector('#lugT').textContent=='Juan 4'", 90)); time.sleep(2); foto('inicio')
ok('es un iPhone para la página', js('return Pagina.ios'))
ok('nada se sale de la pantalla', js('return document.documentElement.scrollWidth<=innerWidth'), js('return [document.documentElement.scrollWidth,innerWidth]'))
ok('se guarda para usarla sin internet', espera("document.querySelector('#sinI').textContent.includes('Lista')", 240), js("return document.querySelector('#sinI').textContent"))
toca('#ins .pri'); time.sleep(1.5); foto('instalar'); toca('#insD [data-x]')
print('voces en español:', js("return speechSynthesis.getVoices().filter(v=>/^es/i.test(v.lang)).map(v=>v.name+' '+v.lang).slice(0,6)"), flush=True)
toca('#bEsc'); leyo = espera("/Juan 4:[2-9]/.test(document.querySelector('#vozT').textContent)", 60)
ok('lee en voz alta y avanza', leyo, js("return document.querySelector('#vozT').textContent")); foto('voz'); toca('#vozX')
srv.shutdown(); srv.server_close(); time.sleep(1)
g.refresh(); ok('abre sin internet', espera("document.querySelector('#lec .pz')", 60))
js("location.hash='leer-PSA-23'"); ok('otro capítulo sin internet', espera("document.querySelector('#lugT').textContent=='Salmos 23'&&document.querySelector('#lec .pz')")); time.sleep(1); foto('salmo')
toca('#v1 .nv'); espera("document.querySelector('#conC [data-ci]')"); toca('[data-img]'); ok('crea la imagen', espera("document.querySelector('#imgV').naturalWidth==1080")); time.sleep(1.5); foto('imagen')
ok('puede compartir la imagen', js("return !document.querySelector('#imgS').hidden"))
for d in ('#imgD', '#comp'):
    toca(d + ' [data-x]')
js("location.hash='plan'"); espera("document.querySelector('[data-pl=juan]')"); js("document.querySelector('[data-pl=juan]').click()"); espera("document.querySelector('#avL')"); js("document.querySelector('.avi').scrollIntoView({block:'center'})"); time.sleep(1); foto('plan')
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8931), functools.partial(Sirve, directory=str(RAIZ))); threading.Thread(target=srv.serve_forever, daemon=True).start()
toca('#avL'); time.sleep(6); foto('calendario')
g.quit()
sys.exit('Fallaron: ' + ', '.join(mal) if mal else 0)
