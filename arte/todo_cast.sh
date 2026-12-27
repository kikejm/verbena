#!/bin/bash
# Hornea todo el reparto en paralelo: color, párpados y profundidad de cada postura. PY = python con bpy, SAL = carpeta de salida, P = a la vez.
A=$(dirname $(realpath $0)); mkdir -p "$SAL"; export HILOS=${HILOS:-1} PY SAL A
printf '%s\n' faro pimi boti flan churri dina bere sandi casta croque poma pimi_rojo piezas cordobes clavel peineta parpusa gafas bigote pajarita verbenera corona gorro antifaz flores estrellas paja hojas |
xargs -P ${P:-4} -I{} sh -c '[ -f $SAL/{}.ok ] || { "$PY" $A/hornear_cast.py {} $SAL 3 40 > $SAL/{}.log 2>&1 && touch $SAL/{}.ok; grep -E "HECHO|Error" $SAL/{}.log | grep -v CUEW | tail -1; }'
