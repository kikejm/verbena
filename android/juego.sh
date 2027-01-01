#!/bin/bash
# Deja en la carpeta $1 lo que va dentro de la app: el juego entero y app.json, con su versión y de dónde se actualiza.
set -euo pipefail
A="$(cd "$(dirname "$0")" && pwd)"; R="$(dirname "$A")"; D="$1"; rm -rf "$D"; mkdir -p "$D/juego"
(cd "$R" && ./ficheros.sh | tar cf - -T -) | tar xf - -C "$D/juego"
node -e "global.VB={};require('$R/js/config.js');const c=VB.config;process.stdout.write(JSON.stringify({version:c.version,origen:c.origen}))" > "$D/app.json"
