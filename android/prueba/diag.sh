#!/bin/bash
cd "$(dirname "$0")"; A=es.verbena.juego; mkdir -p /tmp/f
adb shell wm size 540x1200; adb shell wm density 210; sleep 2; adb install -r "$1"; adb logcat -c; (adb logcat -v time > /tmp/log.txt 2>&1 &)
adb shell am start -W -n $A/.Juego; for i in $(seq 30); do PID=$(adb shell pidof $A | tr -d '\r'); [ -n "$PID" ] && adb shell cat /proc/net/unix 2>/dev/null | grep -c "webview_devtools_remote_$PID" >/dev/null && break; sleep 1; done
adb forward tcp:9222 "localabstract:webview_devtools_remote_$PID"; (for i in $(seq 12); do free -m | sed -n 2p; ps aux | grep -m1 "[q]emu-system" | awk '{print "emulador cpu", $3, "mem", $6/1024}'; sleep 5; done) &
adb shell dumpsys SurfaceFlinger | grep -m1 GLES; adb shell dumpsys webviewupdate | grep -m1 "Current WebView"; timeout 120 node movil.js web /tmp/f; R=$?; echo "SALIDA $R"; pgrep -f qemu-system >/dev/null && echo "emulador vivo" || echo "emulador muerto"
grep -E "chromium|cr_|es.verbena|OpenGL|EGL|gralloc|lowmemory|FATAL|DEBUG|libc|Choreographer|swiftshader|HWC|SurfaceFlinger" /tmp/log.txt | tail -60 | cut -c1-240; exit $R
