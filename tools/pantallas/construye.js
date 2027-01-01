/* Construye el mapa de pantallas. Recorre el juego (recorre.js), busca en el código dónde se pinta cada pantalla y lo junta con pantallas.js.
     node tools/pantallas/construye.js [carpeta de salida]            las dos vistas, en paralelo → dist/web/pantallas
     node tools/pantallas/construye.js --suelto fichero.html          además, todo en un solo fichero
     node tools/pantallas/construye.js --sin-recorrer                 reutiliza el último recorrido */
const fs = require('fs'), path = require('path'), cp = require('child_process'), AQUI = __dirname, RAIZ = path.join(AQUI, '../..'), { ZONAS, PANTALLAS } = require('./pantallas.js');
const A = process.argv.slice(2), suelto = A.includes('--suelto') ? A[A.indexOf('--suelto') + 1] : null, SAL = path.resolve(A.find((x, i) => !x.startsWith('--') && A[i - 1] !== '--suelto') || path.join(RAIZ, 'dist/web/pantallas')), TMP = path.join(SAL, 'recorrido'), sh = c => { try { return cp.execSync(c, { cwd: RAIZ, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; } };

/* Pantallas y hojas que hay en el código, con la función que las pinta. Así se nota si falta alguna en el mapa. */
function codigo() {
  const S = {}; for (const f of fs.readdirSync(path.join(RAIZ, 'js')).filter(f => f.endsWith('.js'))) {
    let fn = ''; fs.readFileSync(path.join(RAIZ, 'js', f), 'utf8').split('\n').forEach((t, i) => {
      const d = /^ {2}(?:async )?function (\w+)|^ {2}const (\w+) = [^;]*=>|^ {6}(?:async )?function (\w+)/.exec(t); if (d) fn = d[1] || d[2] || d[3]; const pon = id => { S[id] = S[id] || { f: 'js/' + f, l: i + 1, fn }; };
      for (const m of t.matchAll(/main\.screen\.([a-z0]\w*)/g)) if (m[1] !== 'menu') pon(m[1]);
      for (const m of t.matchAll(/\bfija\('([\w.]+)'(?:, top\(di\('([^']+)')?/g)) pon(m[1] === 'setup' ? 'setup:' + m[2] : m[1]);
      for (const m of t.matchAll(/\bmenu\(di\('([^']+)'/g)) pon('menu:' + m[1]);
      for (const m of t.matchAll(/U\.sheet\(di\('([^']+)'/g)) pon(m[1] === 'Nivel {0}' ? 'hoja:nivel' : 'hoja:' + m[1]);
      for (const m of t.matchAll(/div\.veil\.(\w+)/g)) if (m[1] !== 'generando') pon(m[1]);
    });
  } return S;
}
const vista = v => new Promise((ok, mal) => { const p = cp.spawn(process.execPath, [path.join(AQUI, 'recorre.js'), v, TMP], { stdio: ['ignore', 'inherit', 'inherit'] }); p.on('exit', c => (c ? mal(Error('recorrido ' + v)) : ok())); });

(async () => {
  if (!A.includes('--sin-recorrer')) { fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true }); await Promise.all(['movil', 'tablet'].map(vista)); }
  const V = ['movil', 'tablet'].map(v => path.join(TMP, v + '.json')).filter(fs.existsSync).map(f => JSON.parse(fs.readFileSync(f))), C = codigo(), avisos = [], ids = new Set([...Object.keys(PANTALLAS), ...Object.keys(C), ...V.flatMap(r => r.pasos.flatMap(p => [p.de, p.a]))]), sueltas = [], lista = [];
  for (const id of ids) {
    const m = PANTALLAS[id], fotos = Object.fromEntries(V.map(r => [r.vista, Object.entries(r.fotos).filter(([k]) => k === id || k.startsWith(id + ' · ')).map(([k, f]) => ({ e: k.slice(id.length + 3), f })).sort((a, b) => (a.e ? 1 : 0) - (b.e ? 1 : 0))])), hay = V.some(r => fotos[r.vista].length), dat = q => [...new Set(V.flatMap(r => r.datos).map(d => d.split('|')).filter(d => d[0] === id && d[1] === q).map(d => d[2]))].sort();
    if (m && !C[id] && !hay) { avisos.push(`«${m.n}» (${id}) está en el mapa, pero ya no está en el juego.`); continue; } if (!hay) avisos.push(`${id}: está en ${C[id].f}:${C[id].l}, pero el recorrido no ha llegado a ella.`);
    if (!m) { sueltas.push(id); avisos.push(`«${id}» es nueva y aún no tiene sitio en tools/pantallas/pantallas.js.`); }
    const q = m || { zona: 'nuevas', c: sueltas.length - 1, f: 0, n: id.replace(/^\w+:/, ''), que: 'Pantalla nueva, todavía sin describir.' }; lista.push({ id, ...q, codigo: C[id] || null, lee: dat('lee'), escribe: dat('escribe'), borra: dat('borra'), botones: [...new Set(V.flatMap(r => r.botones[id] || []))], fotos });
  }
  const pasos = {}; for (const r of V) for (const p of r.pasos) { const k = p.de + '|' + p.a, o = (pasos[k] = pasos[k] || { de: p.de, a: p.a, por: [], sola: false, vuelta: true }); if (p.por) { if (!o.por.includes(p.por)) o.por.push(p.por); } else o.sola = true; if (!p.atras && p.a !== 'home') o.vuelta = false; }
  for (const r of V) { r.fallos.forEach(f => avisos.push(`Recorrido en ${r.vista}, ${f}`)); r.errores.forEach(e => avisos.push(`Error del juego en ${r.vista}: ${e}`)); }
  global.VB = {}; require(path.join(RAIZ, 'js/config.js')); const rama = process.env.GITHUB_REF_NAME || sh('git rev-parse --abbrev-ref HEAD'), sha = sh('git rev-parse HEAD'), repo = process.env.GITHUB_REPOSITORY || (/github\.com[:/]([^/]+\/[^/.]+)/.exec(sh('git remote get-url origin')) || [])[1] || '';
  const M = { version: VB.config.version, rama, sha, repo, fecha: new Date().toISOString(), zonas: sueltas.length ? [...ZONAS, { id: 'nuevas', n: 'Sin colocar', x: 1, y: 4, c: '#a1142f' }] : ZONAS, pantallas: lista, pasos: Object.values(pasos), avisos: [...new Set(avisos)] };
  fs.mkdirSync(path.join(SAL, 'fotos'), { recursive: true }); const F = [...new Set(lista.flatMap(p => Object.values(p.fotos).flat().map(f => f.f)))]; F.forEach(f => fs.copyFileSync(path.join(TMP, f), path.join(SAL, 'fotos', f)));
  const T = fs.readFileSync(path.join(AQUI, 'plantilla.html'), 'utf8'), js = o => JSON.stringify(o).replace(/</g, '\\u003c'); fs.writeFileSync(path.join(SAL, 'index.html'), T.replace('<!--letras-->', () => '<link rel="stylesheet" href="../jugar/css/fonts.css">').replace('/*datos*/', () => 'window.MAPA=' + js(M)));
  if (suelto) { const I = Object.fromEntries(F.map(f => [f, 'data:image/webp;base64,' + fs.readFileSync(path.join(TMP, f)).toString('base64')])); fs.writeFileSync(suelto, T.replace('<!--letras-->', () => '<style>' + fs.readFileSync(path.join(RAIZ, 'css/fonts.css'), 'utf8') + '</style>').replace('/*datos*/', () => 'window.MAPA=' + js(M) + ';window.FOTOS=' + js(I))); }
  if (process.env.CI) fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`${lista.length} pantallas, ${F.length} fotos, ${M.pasos.length} pasos, ${M.avisos.length} avisos`); M.avisos.forEach(a => console.log(' -', a));
})().catch(e => { console.error(e); process.exit(1); });
