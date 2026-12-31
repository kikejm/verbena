#!/bin/bash
# Los doce pueblos del camino vistos desde arriba, con sus lados para tablet. PY = python con bpy, SAL = carpeta de renders, P = a la vez.
cd "$(dirname "$0")"; mkdir -p "$SAL"; export HILOS=${HILOS:-1} PY SAL
{ for z in 1 2 3 4 5 6 7 8 9 10 11 12; do echo "$z z$z"; done; for z in 1 2 3 4 5 6 7 8 9 10 11 12; do echo "$z l$z lados"; done; } |
xargs -P ${P:-4} -L1 sh -c 'o=$SAL/$1; [ -f $o.ok ] || { "$PY" mapa.py $0 $o.png 1000 24 $2 > $o.log 2>&1 && touch $o.ok; grep -E "HECHO|Error" $o.log | grep -v CUEW | tail -1; }'
