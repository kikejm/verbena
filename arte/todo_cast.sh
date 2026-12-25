#!/bin/bash
# Hornea todo el reparto en paralelo. PY=python con bpy, SAL=carpeta de salida
A=$(dirname $(realpath $0)); export HILOS=2
printf '%s\n' faro clavel cordobes croque boti peineta churri dina parpusa casta sandi gafas pimi pimi_rojo bigote pajarita piezas | xargs -P 2 -I{} sh -c "$PY $A/hornear_cast.py {} $SAL > $SAL/{}.log 2>&1; grep -E 'HECHO|Error' $SAL/{}.log | tail -2"
