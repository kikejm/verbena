#!/bin/bash
# Hoja de prueba rápida: hoja.sh salida px muestras giro personaje...
A=$(dirname $(realpath $0)); O=$1; PX=$2; SP=$3; YW=$4; shift 4; export HILOS=2; T=$(mktemp -d -p ${TALLER:-/tmp}); printf '%s\n' "$@" | xargs -P 2 -I{} sh -c "$PY $A/prueba.py {} $T/{}.png $PX $SP $YW 2>&1 | grep -E 'Error|error|line [0-9]|modelo' | tail -4"
$PY - "$O" "$T" "$@" <<'P'
import sys; from PIL import Image
o,t,*n=sys.argv[1:]; ims=[Image.open(f'{t}/{k}.png') for k in n]; w,h=max(m.size[0] for m in ims),max(m.size[1] for m in ims); c=min(4,len(n)); r=-(-len(n)//c); s=Image.new('RGB',(w*c,h*r),'#ffb070')
for i,m in enumerate(ims): m.thumbnail((w,h)); s.paste(m,(i%c*w,i//c*h),m)
s.save(o)
P
