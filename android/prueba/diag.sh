#!/bin/bash
# Abre el juego cinco veces seguidas y cuenta cuántas llega a la portada sin que se caiga el simulador.
cd "$(dirname "$0")"; A=es.verbena.juego; mkdir -p /tmp/f; mal=0
adb shell wm size 540x1200; adb shell wm density 210; sleep 2; adb install -r "$1"
for v in 1 2 3 4 5; do
  adb shell am force-stop $A; adb shell am start -W -n $A/.Juego >/dev/null || { mal=1; break; }
  for i in $(seq 30); do PID=$(adb shell pidof $A | tr -d '\r'); [ -n "$PID" ] && adb shell cat /proc/net/unix 2>/dev/null | grep -c "webview_devtools_remote_$PID" >/dev/null && break; sleep 1; done
  adb forward --remove-all; adb forward tcp:9222 "localabstract:webview_devtools_remote_$PID" >/dev/null; timeout 60 node movil.js web /tmp/f; R=$?; echo "SALIDA $v $R"; [ $R = 0 ] || { mal=1; break; }
done
echo "RESULTADO $mal"; exit 0
