#!/bin/bash
# Escenarios de partida: la plaza en sus cinco luces, los once pueblos del camino, las lomas de cada uno y la carpa.
# PY = python con bpy, SAL = carpeta de renders, P = trabajos a la vez (uno por núcleo libre). Si se corta, al repetirlo sigue donde iba.
cd "$(dirname "$0")"; mkdir -p "$SAL"; export HILOS=${HILOS:-1} PY SAL
{ for m in home traca plaza apagon banderines; do echo "plaza.py plaza $m $SAL/plaza-$m.png 1200 36"; done
  for z in puerto huerto feria nevada sierra molinos ronda sevilla carnaval hogueras palacio; do echo "escenas.py $z plaza $SAL/plaza-$z.png 1200 26"; done
  for m in home traca plaza apagon banderines; do echo "plaza.py lomas $m $SAL/lomas-$m.png 1200 30"; done
  for z in puerto huerto feria nevada sierra molinos ronda sevilla carnaval hogueras palacio; do echo "escenas.py $z lomas $SAL/lomas-$z.png 1200 24"; done
  echo "plaza.py carpa tombola $SAL/carpa.png 1200 36"; } |
xargs -P ${P:-3} -L1 sh -c 'o=$(echo "$@" | grep -o "[^ ]*\.png"); [ -f $o.ok ] || { "$PY" "$@" > $o.log 2>&1 && touch $o.ok; grep -E "HECHO|Error" $o.log | grep -v CUEW | tail -1; }' _
