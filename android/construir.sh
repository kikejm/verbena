#!/bin/bash
# Construye el APK firmado. Sirve con el SDK de Android (ANDROID_HOME) o solo con los paquetes de Ubuntu
# aapt, apksigner, zipalign, dalvik-exchange y android-framework-res (ANDROID_RES=…/framework-res.apk) más un android.jar (ANDROID_JAR).
#   Firma: FIRMA=ruta/verbena.jks  CLAVE=contraseña     Salida: dist/verbena.apk
set -euo pipefail
A="$(cd "$(dirname "$0")" && pwd)"; R="$(dirname "$A")"; B="$A/build"; mkdir -p "$R/dist"
VERSION=$(node -p "global.VB={};require('$R/js/config.js');VB.config.version"); ORIGEN=$(node -p "global.VB={};require('$R/js/config.js');VB.config.origen")
read -r CODIGO NOMBRE < "$A/version.txt"
rm -rf "$B"; mkdir -p "$B/assets/juego" "$B/gen" "$B/clases" "$B/dex"
(cd "$R" && ./ficheros.sh | tar cf - -T -) | tar xf - -C "$B/assets/juego"
printf '{"version":%s,"origen":"%s"}' "$VERSION" "$ORIGEN" > "$B/assets/app.json"
RES=${ANDROID_RES:-}
if [ -n "${ANDROID_HOME:-}" ] && ls "$ANDROID_HOME"/build-tools/*/d8 >/dev/null 2>&1; then BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1); PATH="$BT:$PATH"; JAR=${ANDROID_JAR:-$(ls "$ANDROID_HOME"/platforms/android-*/android.jar | sort -V | tail -1)}; else JAR=${ANDROID_JAR:?falta ANDROID_JAR}; fi
aapt package -f -m -J "$B/gen" -M "$A/AndroidManifest.xml" -S "$A/res" -A "$B/assets" -I "${RES:-$JAR}" -0 webp -0 png --min-sdk-version 24 --target-sdk-version 35 --version-code "$CODIGO" --version-name "$NOMBRE" -F "$B/base.apk"
javac -nowarn -Xlint:-options --release 8 -encoding UTF-8 -cp "$JAR" -d "$B/clases" $(find "$A/src" "$B/gen" -name '*.java')
if command -v d8 >/dev/null; then d8 --release --min-api 24 --lib "$JAR" --output "$B/dex" $(find "$B/clases" -name '*.class'); else dalvik-exchange --dex --min-sdk-version=24 --output="$B/dex/classes.dex" "$B/clases"; fi
(cd "$B/dex" && zip -q "$B/base.apk" classes.dex)
zipalign -f -p 4 "$B/base.apk" "$B/alineado.apk"
apksigner sign --ks "${FIRMA:-$A/firma/verbena.jks}" --ks-pass "pass:${CLAVE:-$(cat "$A/firma/clave.txt")}" --ks-key-alias verbena --out "$R/dist/verbena.apk" "$B/alineado.apk"
rm -f "$R/dist/verbena.apk.idsig"; apksigner verify --verbose "$R/dist/verbena.apk" 2>/dev/null | grep -E "^Verifie[sd]"; ls -la "$R/dist/verbena.apk"
