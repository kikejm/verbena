#!/bin/bash
# Prepara en dist/web todo lo que va a internet: la página de descarga, el juego para el navegador (y iPhone),
# el paquete con el que se actualizan las apps instaladas y el APK (publico/verbena.apk, si existe).
set -euo pipefail
cd "$(dirname "$0")"; W=dist/web; rm -rf $W; mkdir -p $W/jugar
./ficheros.sh | tar cf - -T - | tar xf - -C $W/jugar
V=$(node -p "global.VB={};require('./js/config.js');VB.config.version")
node - "$V" <<'JS'
const fs = require('fs'), cp = require('child_process'), v = process.argv[2], F = ['./', ...cp.execSync('./ficheros.sh').toString().trim().split('\n')];
fs.writeFileSync('dist/web/jugar/sw.js', fs.readFileSync('sw.js', 'utf8').replace("'verbena-local'", `'verbena-${v}'`).replace("['./']", JSON.stringify(F)));
JS
(cd $W/jugar && find . -type f ! -name sw.js | LC_ALL=C sort | TZ=UTC zip -q -X -@ ../juego-$V.zip)
cp publico/*.* $W/
node - "$V" <<'JS'
const fs = require('fs'), c = require('crypto'), v = +process.argv[2], W = 'dist/web/', h = f => c.createHash('sha256').update(fs.readFileSync(W + f)).digest('hex');
const notas = fs.existsSync('NOVEDADES.md') ? (fs.readFileSync('NOVEDADES.md', 'utf8').split(/^## /m)[1] || '').split('\n').slice(1).join(' ').trim().slice(0, 300) : '', o = { juego: { version: v, fichero: `juego-${v}.zip`, sha256: h(`juego-${v}.zip`), minimo: 0, notas } };
if (fs.existsSync(W + 'verbena.apk')) { const [codigo, nombre] = fs.readFileSync('android/version.txt', 'utf8').trim().split(/\s+/); o.apk = { codigo: +codigo, nombre, fichero: 'verbena.apk', sha256: h('verbena.apk') }; }
fs.writeFileSync(W + 'version.json', JSON.stringify(o, null, 1)); console.log(JSON.stringify(o));
JS
touch $W/.nojekyll; du -sh $W | cut -f1
