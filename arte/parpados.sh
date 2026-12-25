#!/bin/bash
# Repite solo los párpados cerrados y las medidas de los personajes ya horneados.
cd "$(dirname "$0")"; export SOLO=1 HILOS=${HILOS:-2}; for w in "$@"; do "$PY" hornear_cast.py $w "$SAL" 3 48 2>&1 | grep -E "HECHO|Error|line [0-9]" | grep -v CUEW; done
