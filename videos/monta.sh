#!/bin/bash
# Graba imagen y sonido de un guion y los junta: monta.sh guion carpeta [páginas]     PYV = python con numpy, scipy y soundfile
set -e; cd "$(dirname "$0")"; G=$1; S=$2; P=${3:-4}; PYV=${PYV:-/tmp/voz/v/bin/python}; mkdir -p "$S"
node graba.js "$G" "$S/$G-mudo.mp4" --paginas "$P"
"$PYV" sonido.py "$G" "$S/$G-mudo-sonidos.json" "$S/$G.wav"
ffmpeg -y -loglevel error -i "$S/$G-mudo.mp4" -i "$S/$G.wav" -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart "$S/$G.mp4"; echo "MONTADO $S/$G.mp4"
