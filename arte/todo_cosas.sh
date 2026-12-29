#!/bin/bash
# Todas las piezas y, después, la plaza en sus seis luces. PY = python con bpy, SAL = carpeta de renders.
cd "$(dirname "$0")"; mkdir -p "$SAL"; export HILOS=${HILOS:-2}
for g in panel,btn_,redondo_ az_ marco,farol_,band_,pano_ ico_,jamon,chorizo,brazo,peana,palo,cohete,medalla,estrella,aspas,nube_,toldo rotulo_ let_; do "$PY" cosas.py "$SAL" $g 56 2>&1 | grep -E "HECHO|Error|line [0-9]" | grep -v CUEW; done
