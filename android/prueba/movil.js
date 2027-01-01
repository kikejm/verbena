/* Habla con el juego dentro de la app (WebView con depuración) en un móvil simulado. Lo llama movil.sh. */
const { execSync } = require('child_process'), fs = require('fs'), WS = require('ws'), [que, F] = process.argv.slice(2), dorm = ms => new Promise(r => setTimeout(r, ms));
const foto = n => { const b = execSync('adb exec-out screencap -p', { maxBuffer: 5e7, timeout: 15000 }); if (b.length > 1000) fs.writeFileSync(`${F}/${que}-${n}.png`, b); };
(async () => {
  let u; for (let i = 0; i < 40 && !u; i++) { u = await fetch('http://127.0.0.1:9222/json').then(r => r.json()).then(l => l.find(p => p.url.includes('appassets'))).catch(() => null); if (!u) await dorm(1000); } if (!u) throw Error('la app no enseña el juego');
  console.log('  ', que, u.title, u.url); const w = new WS(u.webSocketDebuggerUrl, { handshakeTimeout: 10000 }), P = {}; let n = 0; await new Promise((ok, no) => { w.onopen = ok; w.onerror = e => no(Error('depuración: ' + e.message)); }); w.onmessage = m => { const o = JSON.parse(m.data); if (P[o.id]) P[o.id](o); };
  const di = x => new Promise((ok, no) => { const id = ++n, t = setTimeout(() => no(Error('sin respuesta: ' + x)), 8000); P[id] = o => { clearTimeout(t); if (o.result && o.result.exceptionDetails) no(Error(o.result.exceptionDetails.exception.description || x)); else ok(o.result.result.value); }; w.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: x, awaitPromise: true, returnByValue: true } })); });
  const hasta = async (x, s, q) => { const t = Date.now(); let e = ''; while (Date.now() - t < s * 1000) { if (await di(x).catch(m => { e = m.message; return false; })) return; await dorm(1000); } throw Error(`no llega: ${q} ${e}`); };
  const vale = (c, q) => { if (!c) throw Error('falla: ' + q); console.log('✓', que, q); };
  /* Tras tocar el recordatorio con el juego cerrado: derecho al reto del día. */
  if (que === 'toque') { await hasta("!!document.querySelector('.screen.daily')", 100, 'el reto del día'); await dorm(2500); foto('reto'); vale(true, 'abre el reto del día'); process.exit(0); }
  await hasta("document.body.classList.contains('ready') && !!document.querySelector('.screen')", 90, 'la portada'); await dorm(8000); foto('portada'); console.log('  ', await di("JSON.stringify([innerWidth, innerHeight, document.querySelector('.screen').className, document.querySelector('.screen').innerText.slice(0, 120), matchMedia('(prefers-reduced-motion: reduce)').matches])"));
  const e = JSON.parse(await di('VerbenaApp.estado()')); console.log('  ', JSON.stringify(e)); vale(e.app && e.version, 'arranca');
  if (que === 'aviso') { vale(await di('VerbenaApp.avisosEstado()') === 'si', 'puede avisar'); await di("localStorage.setItem('verbena.yo', JSON.stringify({ char: 'churri', name: 'Prueba', acc: 'nada', ready: true })); VB.app.recuerda()"); await dorm(3000); process.exit(0); }
  vale(e.play === false, 'sabe que no viene de Google Play');
  if (que === 'web') { vale(await di('VerbenaApp.anunciosHay()') === false, 'sin anuncios'); vale(await di('VB.anuncios.hay()') === false, 'y sin botones de anuncio'); await di("localStorage.setItem('verbena.marca', '\"sigue\"')"); await dorm(3000); process.exit(0); }
  vale(await di("localStorage.getItem('verbena.marca')") === '"sigue"', 'el progreso del APK sigue al pasar a la versión de Google Play');
  vale(await di('VB.idioma.cur') === 'en', 'y el idioma del móvil también');
  vale(await di('VB.anuncios.quien') === 'nativa', 'los anuncios van por Android'); await di('VerbenaApp.anunciosPide()');
  await di('window.R = []; { const f = VB.anuncios.fin; VB.anuncios.fin = v => { R.push(v); f(v); }; } 1');
  for (const tipo of ['corte', 'premio']) {
    await hasta(`VerbenaApp.anuncioListo('${tipo}')`, 90, 'anuncio de prueba: ' + tipo); await di(`VerbenaApp.anuncio('${tipo}', 'prueba')`); await dorm(6000); foto(tipo);
    /* «Atrás» cierra el de corte; el de premio puede pedir esperar o tocar su aspa, arriba a la derecha. */
    let v; for (let i = 0; i < 24 && v === undefined; i++) {
      execSync('adb shell input ' + (i % 4 === 3 ? 'tap 505 45' : 'keyevent 4'), { timeout: 15000 }); await dorm(2500); v = await di('R.length ? R.pop() : undefined').catch(() => undefined); if (i === 8) foto(tipo + '-espera');
    }
    vale(tipo === 'corte' ? v === true : typeof v === 'boolean', `${tipo}: se abre, se cierra y el juego recibe «${v ? 'visto' : 'cerrado antes de tiempo, sin premio'}»`);
  }
  await dorm(1000); foto('final'); process.exit(0);
})().catch(e => { console.log('✗', que, e.message); try { foto('fallo'); } catch { /* sin foto */ } process.exit(1); });
