#!/usr/bin/env bash
# Instala el APK en un emulador, lo abre y comprueba que se ve el texto bíblico.
set -e
adb install app-debug.apk
adb logcat -c
adb shell am start -W -n com.bibliaencontexto.app/.MainActivity
for i in $(seq 1 12); do
  sleep 5
  adb shell uiautomator dump /sdcard/v.xml >/dev/null 2>&1 || true
  adb shell cat /sdcard/v.xml > v.xml 2>/dev/null || true
  if grep -q 'Juan 4' v.xml && grep -q 'Fariseos' v.xml; then echo "PRUEBA CORRECTA: se ve Juan 4"; OK=1; break; fi
done
if grep -q '\[la\]' v.xml; then echo 'Quedan corchetes'; exit 1; fi
grep -oE 'text="[^"]{3,90}' v.xml | head -30 || true
adb logcat -d | grep -E 'FATAL|chromium.*(ERROR|Uncaught)' | head -20 || true
[ -n "$OK" ]
