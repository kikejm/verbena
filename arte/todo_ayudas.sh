#!/bin/bash
# Potenciadores y piñatas. PY = python con bpy, SAL = carpeta de renders.
cd "$(dirname "$0")"; mkdir -p "$SAL"; "$PY" ayudas.py "$SAL" a,b,c,d,m,p,r 56 2>&1 | grep -E "HECHO|Error|line [0-9]" | grep -v CUEW; "$PY" ayudas.py hoja "$SAL" ..
