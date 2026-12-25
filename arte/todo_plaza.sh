#!/bin/bash
# La plaza en sus cinco luces, la carpa y las lomas del fondo.
cd "$(dirname "$0")"; mkdir -p "$SAL"; export HILOS=${HILOS:-2}
for m in home plaza traca banderines apagon; do for c in lomas plaza; do [ -f "$SAL/$c-$m.png" ] || "$PY" plaza.py $c $m "$SAL/$c-$m.png" 1200 40 2>&1 | grep -E "HECHO|Error|line [0-9]" | grep -v CUEW; done; done
[ -f "$SAL/carpa.png" ] || "$PY" plaza.py carpa tombola "$SAL/carpa.png" 1200 40 2>&1 | grep -E "HECHO|Error" | grep -v CUEW
