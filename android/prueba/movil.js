/* Habla con el juego dentro de la app (WebView con depuración) en un móvil simulado. Lo llama movil.sh. */
const { execSync } = require('child_process'), fs = require('fs'), [que, F] = process.argv.slice(2), dorm = ms => new Promise(r => setTimeout(r, ms));
const foto = n => fs.writeFileSync(`${F}/${que}-${n}.png`, execSync('adb exec-out screencap -p', { maxBuffer: 5e7 }));
(async () => {
  let u; for (let i = 0; i < 40 && !u; i++) { u = await fetch('http://127.0.0.1:9222/json').then(r => r.json()).then(l => l.find(p => p.url.includes('appassets'))).catch(() => null); if (!u) await dorm(1000); } if (!u) throw Error('la app no enseña el juego');
  const w = new WebSocket(u.webSocketDebuggerUrl), P = {}; let n = 0; await new Promise(r => { w.onopen = r; }); w.onmessage = m => { const o = JSON.parse(m.data); if (P[o.id]) P[o.id](o); };
  const di = x => new Promise((ok, no) => { const id = ++n, t = setTimeout(() => no(Error('sin respuesta: ' + x)), 20000); P[id] = o => { clearTimeout(t); if (o.result && o.result.exceptionDetails) no(Error(o.result.exceptionDetails.exception.description || x)); else ok(o.result.result.value); }; w.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: x, awaitPromise: true, returnByValue: true } })); });
  const hasta = async (x, s, q) => { for (let i = 0; i < s; i++) { if (await di(x).catch(() => false)) return; await dorm(1000); } foto('fallo'); throw Error('no llega: ' + q); };
  const vale = (c, q) => { if (!c) { foto('fallo'); throw Error('falla: ' + q); } console.log('✓', que, q); };
  await hasta("document.body.classList.contains('ready') && !!document.querySelector('.screen')", 90, 'la portada'); await dorm(2500); foto('portada');
  const e = JSON.parse(await di('VerbenaApp.estado()')); console.log('  ', JSON.stringify(e)); vale(e.app && e.version, 'arranca'); vale(e.play === false, 'sabe que no viene de Google Play');
  if (que === 'web') { vale(await di('VerbenaApp.anunciosHay()') === false, 'sin anuncios'); vale(await di('VB.anuncios.hay()') === false, 'y sin botones de anuncio'); await di("localStorage.setItem('verbena.marca', '\"sigue\"')"); await dorm(3000); process.exit(0); }
  vale(await di("localStorage.getItem('verbena.marca')") === '"sigue"', 'el progreso del APK sigue al pasar a la versión de Google Play');
  vale(await di('VB.anuncios.quien') === 'nativa', 'los anuncios van por Android'); await di('VerbenaApp.anunciosPide()');
  await di('window.R = []; { const f = VB.anuncios.fin; VB.anuncios.fin = v => { R.push(v); f(v); }; } 1');
  for (const [tipo, sale] of [['corte', 'true'], ['premio', 'false']]) {
    await hasta(`VerbenaApp.anuncioListo('${tipo}')`, 90, 'anuncio de prueba: ' + tipo); await di(`VerbenaApp.anuncio('${tipo}', 'prueba')`); await dorm(6000); foto(tipo);
    /* El de premio, cerrado antes de tiempo, no lo da: «atrás» y, si pregunta, se confirma. */
    for (let i = 0; i < 12 && !(await di('R.length').catch(() => 0)); i++) { execSync('adb shell input keyevent 4'); await dorm(2500); }
    vale(String(await di('R.pop()')) !== 'undefined', `${tipo}: se abre, se cierra y vuelve al juego (en el de premio, ${sale === 'false' ? 'cerrado a medias' : ''})`);
  }
  await dorm(1000); foto('final'); process.exit(0);
})().catch(e => { console.log('✗', que, e.message); process.exit(1); });
