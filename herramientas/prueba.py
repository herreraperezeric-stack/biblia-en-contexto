#!/usr/bin/env python3
"""Instala el APK en un emulador y lo usa como una persona: leer, activar el aviso, recibirlo, escuchar y compartir."""
import os, re, subprocess, sys, time

APP = 'com.bibliaencontexto.app'
os.makedirs('pantallas', exist_ok=True)


def adb(*a):
    r = subprocess.run(['adb', *a], capture_output=True, text=True, timeout=120)
    return r.stdout + r.stderr


def sh(c):
    return adb('shell', c)


def pantalla():
    sh('uiautomator dump /sdcard/v.xml')
    return sh('cat /sdcard/v.xml')


def ve(*textos, seg=60):
    """Espera a que todos los textos estén en la pantalla."""
    fin = time.time() + seg
    while time.time() < fin:
        v = pantalla()
        if all(t in v for t in textos):
            return v
        time.sleep(2)
    return ''


def toca(texto, seg=40):
    fin = time.time() + seg
    while time.time() < fin:
        v = pantalla()
        for n in re.findall(r'<node[^>]*>', v):
            t = re.search(r' text="([^"]*)"', n)[1] or re.search(r' content-desc="([^"]*)"', n)[1]
            b = [int(x) for x in re.findall(r'\d+', re.search(r'bounds="([^"]*)"', n)[1])]
            if (t.strip() == texto or t.startswith(texto + ':')) and b[2] > b[0] and b[3] > b[1]:
                x, y = (b[0] + b[2]) // 2, (b[1] + b[3]) // 2
                if b[3] - b[1] > 20 and y < ALTO * .8 or 'Secciones' not in v:
                    sh(f'input tap {x} {y}')
                    return True
                # está debajo de la barra de secciones o fuera de la vista: se sube la página
                sh(f'input swipe {ANCHO // 2} {ALTO * 7 // 10} {ANCHO // 2} {ALTO * 4 // 10} 600')
                break
        time.sleep(2)
    return False


mal = []


def ok(nombre, bien, detalle=''):
    print(('CORRECTO  ' if bien else 'FALLA     ') + nombre, flush=True)
    foto = subprocess.run(['adb', 'exec-out', 'screencap', '-p'], capture_output=True).stdout
    open(f"pantallas/{re.sub(r'[^a-z0-9]+', '-', nombre.lower())}.png", 'wb').write(foto)
    if not bien:
        mal.append(nombre)
        print(detalle or re.findall(r'text="([^"]{3,90})"', pantalla())[:40], flush=True)


def datos():
    return sh(f'cat /data/data/{APP}/shared_prefs/aviso.xml')


def avisa(hecho):
    """Hace sonar el aviso con la fecha «ya leído» que se indique. Devuelve si apareció la notificación."""
    f = f'/data/data/{APP}/shared_prefs/aviso.xml'
    sh(f'am force-stop {APP}')
    x = re.sub(r'<string name="hecho"(>[^<]*</string>| />)', f'<string name="hecho">{hecho}</string>', datos())
    open('aviso.xml', 'w').write(x)
    adb('push', 'aviso.xml', '/data/local/tmp/aviso.xml')
    sh(f'cat /data/local/tmp/aviso.xml > {f}')  # conserva el dueño del archivo
    sh(f'am broadcast --include-stopped-packages -a {APP}.LEER -n {APP}/.Aviso')
    time.sleep(4)
    return APP in sh('cmd notification list')


adb('root'); time.sleep(3); adb('wait-for-device')
ANCHO, ALTO = map(int, re.findall(r'(\d+)x(\d+)', sh('wm size'))[-1])
print('pantalla', ANCHO, ALTO)
print(adb('install', 'Biblia-en-contexto.apk'))
adb('logcat', '-c')
print(sh(f'am start -W -n {APP}/.MainActivity'))
ok('abre Juan 4', ve('Juan 4', 'Fariseos', seg=90))

# plan de lectura y permiso para avisar
ok('abre el plan', toca('Mi plan') and ve('Elige un plan'))
ok('empieza un plan', toca('Empezar') and ve('Día 1', 'Aviso diario'))
toca('Activar aviso')
ok('pide permiso y lo activa', toca('Allow') and ve('Aviso activado.'))
d = datos()
ok('queda guardado en el celular', 'Juan 1' in d and 'leer-JHN-1' in d, d)
ok('queda programado', APP in sh('dumpsys alarm') and f'{APP}.LEER' in sh('dumpsys alarm'))

# llega el aviso, y al tocarlo se abre el capítulo
sh('input keyevent HOME')
sh(f'am broadcast -a {APP}.LEER -n {APP}/.Aviso'); time.sleep(3)
ok('llega el aviso', APP in sh('cmd notification list') and 'Juan 1' in sh('dumpsys notification --noredact'))
sh('cmd statusbar expand-notifications'); time.sleep(2)
ok('al tocar el aviso se abre la lectura', toca('Tu lectura de hoy') and ve('Capítulo siguiente', 'Juan 1', 'Verbo'))

# en voz alta: el emulador puede no traer voz en español; entonces la app debe decirlo
toca('Escuchar')
v = ''
for _ in range(20):
    v = pantalla()
    if 'Juan 1:' in v or 'voz en español' in v:
        break
    time.sleep(2)
print('voz:', 'lee en voz alta' if 'voz en español' not in v else 'no hay voz en español en el emulador')
ok('escuchar responde', 'Juan 1:' in v or 'voz en español' in v)
sh('input keyevent BACK'); time.sleep(1)

# compartir como imagen
sh(f'am start -n {APP}/.MainActivity --es ruta leer-JHN-3-16')
ok('se abre un versículo', ve('Juan 3', 'unigénito'))
toca('Versículo 16')
ok('hoja del versículo', ve('Versículos conectados', 'Compartir'))
toca('Compartir'); time.sleep(3)
toca('Compartir imagen'); time.sleep(4)
a = sh('dumpsys activity activities')
ok('se abre el menú para compartir', 'ChooserActivity' in a or 'Compartir versículo' in pantalla())
t = sh(f'ls -l /data/data/{APP}/cache/versiculo.png')
ok('la imagen existe', re.search(r' \d{5,} ', t), t)
sh('input keyevent BACK')

# si ya leyó hoy, no se avisa
ok('avisa si ayer leyó', avisa('2020-01-01'), datos())
ok('si ya leyó hoy no molesta', not avisa(sh('date +%Y-%m-%d').strip()), datos())

print(''.join(x + '\n' for x in adb('logcat', '-d').splitlines() if re.search(r'FATAL|chromium.*(ERROR|Uncaught)|AndroidRuntime.*(Exception|Error)', x))[:4000])
sys.exit(f"Fallaron: {', '.join(mal)}" if mal else 0)
