#!/bin/bash
# En un móvil simulado: arranca el APK de la web, deja una marca en el progreso, le instala encima la versión de Google Play y
# comprueba que la marca sigue y que los anuncios de prueba se abren y se cierran. Al final, el recordatorio del reto del día. Uso: movil.sh web.apk play.apk carpeta-de-fotos
set -uo pipefail
cd "$(dirname "$0")"; W=$1; P=$2; F=$3; mkdir -p "$F"; A=es.verbena.juego; mal=0; rm -f "$F/simulador-caido"
# El simulador de GitHub a veces se muere entero al abrir la app. Solo entonces se deja apuntado, para que el flujo repita la prueba en otro nuevo;
# si algo falla con el simulador vivo, la prueba falla y no se repite.
vivo() { [ "$(timeout 15 adb shell echo si 2>/dev/null | tr -d '\r')" = si ]; }
caido() { [ $mal = 0 ] && return; sleep 8; vivo && return; echo "::warning::El simulador de GitHub se ha caído"; touch "$F/simulador-caido"; exit 1; }
abre() { adb shell am start -W -n $A/.Juego "$@" >/dev/null; for i in $(seq 30); do PID=$(adb shell pidof $A | tr -d '\r'); [ -n "$PID" ] && adb shell cat /proc/net/unix 2>/dev/null | grep -q "webview_devtools_remote_$PID" && break; sleep 1; done; adb forward --remove-all; adb forward tcp:9222 "localabstract:webview_devtools_remote_$PID" >/dev/null; }
# Los servicios de Google del simulador se reinician solos a veces, y Android cierra entonces las apps que usan su proveedor de letras,
# como la que lleva anuncios. No es un fallo del juego: solo cuando el registro dice eso, el paso se repite una vez.
por_google() { timeout 20 adb logcat -b system -d | grep -q "Killing .*$A.*depends on provider com\.google\.android\.gms"; }
# paso NOMBRE ORDEN: la ejecuta y, si falla, apunta la causa.
paso() {
  adb logcat -b system -c; $2 && return 0; porque $1; por_google || return 1
  echo "::warning::Los servicios de Google del simulador se han reiniciado y Android ha cerrado la app: se repite el paso «$1»"
  sleep 30; [ $1 != aviso ] || timeout 30 adb shell pm clear $A >/dev/null
  adb logcat -b system -c; $2 && return 0; porque $1; return 1
}
# Pantalla pequeña y «menos movimiento»: sin tarjeta gráfica, el decorado a tamaño real tumba el simulador.
adb shell wm size 540x1200; adb shell wm density 210; sleep 2
# Sin los avisos del propio simulador («pantalla completa», «el lanzador no responde»), que se ponen delante del juego y del anuncio.
adb shell settings put secure immersive_mode_confirmations confirmed; adb shell settings put global hide_error_dialogs 1; adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null
adb logcat -c
# Cuando un paso falla se mira ahí mismo por qué: más tarde los avisos del decorado ya han echado esas líneas del registro.
porque() { echo "--- qué ha pasado en el móvil ($1); proceso de la app: $(timeout 15 adb shell pidof $A | tr -d '\r')"; timeout 20 adb logcat -d | grep -E "FATAL EXCEPTION|AndroidRuntime|ANR in|Fatal signal|DEBUG +:|has died|lowmemorykiller|Force finishing|[Rr]enderer|$A" | grep -v -E "CronetUrl|RENDER WARNING|no texture" | cut -c1-300 | tail -60; echo ---; }
web() { adb install -r "$W" && abre && timeout 200 node movil.js web "$F"; }
play() { timeout 20 adb shell am force-stop $A; timeout 90 adb install -r "$P" && abre && timeout 300 node movil.js play "$F"; }
paso web web || mal=1
caido
paso play play || mal=1
caido
# El recordatorio, con el juego cerrado: la alarma está puesta, por la mañana sale la notificación y al tocarla se abre el reto. Va lo último porque cambia la hora.
recuerda() {
  adb shell am force-stop $A; adb shell pm grant $A android.permission.POST_NOTIFICATIONS; abre && timeout 150 node movil.js aviso "$F" || return 1
  adb shell input keyevent 3; sleep 3; adb shell am kill $A; sleep 1
  adb shell dumpsys alarm | grep -c "$A.RETO" >/dev/null && echo "✓ aviso la alarma está puesta" || { echo "✗ aviso sin alarma"; return 1; }
  adb root >/dev/null; sleep 3; timeout 30 adb wait-for-device; adb shell settings put global auto_time 0; adb shell "date $(adb shell date +%m%d | tr -d '\r')1005" >/dev/null; sleep 2
  adb shell am broadcast -a $A.RETO -n $A/.Reto >/dev/null; sleep 4
  adb shell dumpsys notification --noredact | grep "challenge is here" && echo "✓ aviso sale la notificación, en el idioma del juego" || { echo "✗ aviso sin notificación"; adb shell date; return 1; }
  abre --ez reto true && timeout 150 node movil.js toque "$F"
}
paso aviso recuerda || mal=1
caido
[ $mal = 0 ] || timeout 20 adb logcat -d | grep -E "FATAL EXCEPTION|AndroidRuntime: |ANR in|chromium|cr_|Consent|UserMessaging|Ads *:|es\.verbena" | cut -c1-260 | grep -v -E "CronetUrl|RENDER WARNING|no texture" | tail -70
timeout 20 adb logcat -d | grep -c "FATAL EXCEPTION" >/dev/null && mal=1
exit $mal
