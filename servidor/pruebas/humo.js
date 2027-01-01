/* Comprobación rápida de un servidor ya publicado: web, cuenta y una ronda de verdad entre dos. SERVIDOR=https://… node pruebas/humo.js */
import { Movil, VB, espera, BASE } from './cliente.js';
import assert from 'node:assert/strict';
const corte = setTimeout(() => { console.log('✗ no acaba'); process.exit(1); }, 60000), paso = q => console.log('✓', q);
/* Recién publicado, la dirección puede tardar unos segundos en responder. */
for (let i = 0; ; i++) { const r = await fetch(BASE + '/api/salud').catch(() => null); if (r && r.ok) break; if (i > 14) throw Error('no responde ' + BASE); await espera(2000); } paso('responde');
for (const [f, t] of [['/', /Verbena/], ['/jugar/', /js\/main\.js/], ['/privacidad.html', /Privacidad/], ['/version.json', /"juego"/]]) { const r = await fetch(BASE + f), x = await r.text(); assert.equal(r.status, 200, f); assert.match(x, t, f); } paso('la web y el juego');
const api = (r, o = {}, k) => fetch(`${BASE}/api/${r}`, { ...o, headers: { 'Content-Type': 'application/json', ...(k ? { Authorization: `Bearer ${k.id}.${k.clave}` } : {}) }, body: o.b && JSON.stringify(o.b) }).then(async x => [x.status, await x.json()]);
const [s, k] = await api('cuenta', { method: 'POST', b: { l: 'es' } }); assert.equal(s, 201); assert.deepEqual(await api('progreso', { method: 'PUT', b: { rev: 0, datos: { prueba: 1 } } }, k), [200, { rev: 1 }]); assert.deepEqual((await api('progreso', {}, k))[1].datos, { prueba: 1 }); assert.equal((await api('cuenta', { method: 'DELETE' }, k))[0], 200); assert.equal((await api('progreso', {}, k))[0], 401); paso('cuenta: crear, guardar, leer y borrar');
const sala = Array.from({ length: 4 }, () => 'abcdefghjklmnprstuvz'[Math.floor(Math.random() * 20)]).join(''), a = new Movil('Prueba A'), b = new Movil('Prueba B'); await a.entra(sala, { crea: 1 }); await a.hasta(m => m.yo); await b.entra(sala); await a.hasta(m => Object.values(m.J).filter(j => j.p.n).length === 2, 8000, 'la segunda persona');
a.di({ t: 'empieza', plan: ['plaza'], dur: 60, size: 16, lang: 'es' }); for (const m of [a, b]) await m.hasta(x => x.g && x.g.ph === 'round'); await espera(Math.max(0, a.g.t0 - Date.now()) + 1500);
const W = [...VB.dict.solve(a.g.tab, VB.board.layout(a.g.tab.length).nb, true)], t = Date.now(); a.palabra(W[0][1]); await b.hasta(m => m.M.some(x => x.t === 'w' && x.id === a.yo), 6000, 'la palabra'); paso(`una ronda entre dos; una palabra tarda ${Date.now() - t} ms en llegar al otro móvil`);
a.sale(); b.sale(); await espera(300); clearTimeout(corte); console.log('Todo bien'); process.exit(0);
