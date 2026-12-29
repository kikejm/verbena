#!/bin/bash
# Graba imagen y sonido de un guion y los junta: monta.sh guion carpeta [trozos]     PYV = python con numpy, scipy y soundfile
# La imagen se graba en trozos, cada uno en su navegador: cada uno usa un núcleo y no se estorban. Lo que ya esté hecho no se repite.
set -e; cd "$(dirname "$0")"; G=$1; S=$2; N=${3:-4}; export G S; PYV=${PYV:-/tmp/voz/v/bin/python}; mkdir -p "$S"
node graba.js "$G" "$S/$G-mudo.png" --fotos 0 --esc .1 > "$S/$G.log"; D=$(node -p "Math.round(require('$(realpath "$S")/$G-mudo-sonidos.json').dur*30)")
seq 0 $((N - 1)) | awk -v d="$D" -v n="$N" '{a=int(d*$1/n+.5); b=int(d*($1+1)/n+.5); printf "%d %.6f %.6f\n",$1,a/30,b/30}' | xargs -P "$(nproc)" -L1 bash -c '[ -f "$S/${G}_$0.ok" ] || { node graba.js "$G" "$S/${G}_$0.mp4" --de "$1" --a "$2" --paginas 1 > "$S/${G}_$0.log" 2>&1 && touch "$S/${G}_$0.ok"; }'
for i in $(seq 0 $((N - 1))); do [ -f "$S/${G}_$i.ok" ] || { echo "falta el trozo $i"; exit 1; }; echo "file '${G}_$i.mp4'"; done > "$S/$G.txt"
"$PYV" sonido.py "$G" "$S/$G-mudo-sonidos.json" "$S/$G.wav"
ffmpeg -y -loglevel error -f concat -safe 0 -i "$S/$G.txt" -i "$S/$G.wav" -c:v copy -af "alimiter=limit=0.80:attack=2:release=60:level=disabled" -c:a aac -b:a 256k -shortest -movflags +faststart "$S/$G.mp4"; echo "MONTADO $S/$G.mp4"
