/* Pruebas del árbitro contra un servidor de verdad (wrangler dev). node pruebas/salas.js [parte del nombre] */
import { Movil, VB, espera, BASE } from './cliente.js';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const cod = () => Array.from({ length: 4 }, () => 'abcdefghjklmnprstuvz'[Math.floor(Math.random() * 20)]).join('');
const nb = g => VB.board.layout(g.tab.length).nb, palabras = g => [...VB.dict.solve(g.tab, nb(g), true)];
const conf = { t: 'empieza', plan: ['plaza'], dur: 14, size: 16, lang: 'es' };
async function mesa(n, c = cod()) { const L = []; for (let i = 0; i < n; i++) { const m = new Movil('Movil' + i); await m.entra(c, { crea: i ? 0 : 1 }); await m.hasta(x => x.yo, 5000, 'el estado'); L.push(m); await espera(30); } await L[0].hasta(x => Object.values(x.J).filter(j => j.p.n).length === n, 5000, 'toda la gente'); return L; }
const pasa = async g => { const f = g.t0 - Date.now(); if (f > 0) await espera(f + 20); };
const P = {
  async 'amigos: ID, petición, aceptar, ficha limpia, invitación, quitar y borrar'() {
    const alta = async () => (await fetch(BASE + '/api/cuenta', { method: 'POST', body: '{"l":"es"}' })).json();
    const api = async (c, ruta, metodo = 'GET', b) => { const r = await fetch(`${BASE}/api/${ruta}`, { method: metodo, body: b && JSON.stringify(b), headers: { Authorization: `Bearer ${c.id}.${c.clave}` } }); return [r.status, await r.json()]; };
    const [a, b, z] = await Promise.all([alta(), alta(), alta()]), hoy = new Date().toISOString().slice(0, 10);
    assert.equal((await api(a, 'progreso', 'PUT', { rev: 0, datos: { yo: { name: 'Ana<script>', char: 'sandi', acc: '../x' }, camino: { f: [3, 2, 9, 'x'], m: { 0: { p: 40, l: 'es' }, raro: 1 } }, stats: { words: 7, long: 'verbena<', secreto: 5 }, ['reto.' + hoy]: { s: 31, n: 9, lit: 2 }, 'reto.2020-01-01': { s: 1 }, entreno: { p: 1 } } }))[0], 200);
    const [, A] = await api(a, 'amigos'), [, B] = await api(b, 'amigos'), [, Z] = await api(z, 'amigos'); assert.match(A.id, /^[A-Z2-9]{8}$/); assert.notEqual(A.id, B.id); assert.equal((await api(a, 'amigos'))[1].id, A.id, 'el ID no cambia');
    assert.equal((await fetch(BASE + '/api/amigos')).status, 401, 'sin cuenta no hay nada');
    assert.equal((await api(b, 'amigos', 'POST', { id: 'ZZZZZZZZ' }))[0], 404); assert.equal((await api(a, 'amigos', 'POST', { id: A.id }))[1].error, 'yo');
    const [, q] = await api(b, 'amigos/quien/' + A.id.toLowerCase()); assert.equal(q.n, 'Anascript'); assert.equal(q.estado, 'no'); assert.equal(q.f, undefined, 'antes de ser amigos solo la cara');
    assert.equal((await api(b, 'amigos', 'POST', { id: A.id }))[1].estado, 'pedida'); assert.equal((await api(b, 'amigos'))[1].amigos.length, 0, 'pedir no deja ver'); assert.equal((await api(b, 'amigos/invita', 'POST', { id: A.id, sala: 'ABCD' }))[0], 403, 'ni invitar'); assert.equal((await api(a, 'amigos/avisos'))[1].piden, 1);
    assert.equal((await api(z, 'amigos/responde', 'POST', { id: B.id, si: true }))[0], 404, 'otro no puede aceptar por ti');
    assert.equal((await api(a, 'amigos/responde', 'POST', { id: B.id, si: true }))[1].estado, 'amigo'); const f = (await api(b, 'amigos'))[1].amigos[0];
    assert.equal(f.id, A.id); assert.equal(f.a, null); assert.deepEqual(f.f, [3, 2, 3, 0]); assert.deepEqual(f.marcas, { 0: { p: 40, l: 'es' } }); assert.equal(f.stats.words, 7); assert.equal(f.stats.long, 'verbena'); assert.equal(f.stats.secreto, undefined); assert.deepEqual(Object.keys(f.reto), [hoy]); assert.equal(f.entreno, undefined); assert.ok(!JSON.stringify(f).includes(a.id), 'el identificador interno no sale');
    assert.equal((await api(z, 'amigos'))[1].amigos.length, 0);
    assert.equal((await api(a, 'amigos/invita', 'POST', { id: B.id, sala: 'abcd' }))[0], 200); const [, av] = await api(b, 'amigos/avisos'); assert.equal(av.invitan[0].sala, 'ABCD'); assert.equal(av.invitan[0].id, A.id); assert.equal((await api(b, 'amigos/avisos'))[1].invitan.length, 0, 'se entrega una vez');
    assert.equal((await api(a, 'amigos/' + B.id, 'DELETE'))[0], 200); assert.equal((await api(b, 'amigos'))[1].amigos.length, 0, 'quitar vale para los dos');
    /* Dos que se piden a la vez quedan hechos; borrar la cuenta lo quita todo. */
    await api(a, 'amigos', 'POST', { id: Z.id }); assert.equal((await api(z, 'amigos', 'POST', { id: A.id }))[1].estado, 'amigo'); await api(a, 'cuenta', 'DELETE'); assert.equal((await api(z, 'amigos'))[1].amigos.length, 0); assert.equal((await api(z, 'amigos/quien/' + A.id))[0], 404);
    await api(b, 'cuenta', 'DELETE'); await api(z, 'cuenta', 'DELETE');
  },
  async 'el paquete del juego y el APK se bajan enteros'() {
    const v = await (await fetch(BASE + '/version.json')).json();
    for (const x of [v.juego, v.apk].filter(Boolean)) { const r = await fetch(`${BASE}/${x.fichero}`); assert.equal(r.status, 200, x.fichero); assert.equal(createHash('sha256').update(Buffer.from(await r.arrayBuffer())).digest('hex'), x.sha256, x.fichero + ' llega entero'); }
  },
  async 'sala vacía, llena y código repetido'() {
    const c = cod(), x = new Movil('Nadie'); await x.entra(c); await x.hasta(m => m.M.some(k => k.t === 'no' && k.q === 'vacia'));
    const L = await mesa(8, c), y = new Movil('Nueve'); await y.entra(c); await y.hasta(m => m.M.some(k => k.t === 'no' && k.q === 'llena')); const z = new Movil('Otro'); await z.entra(c, { crea: 1 }); await z.hasta(m => m.M.some(k => k.t === 'no' && k.q === 'ocupada')); L.forEach(m => m.sale());
  },
  async 'árbitro: buenas, malas, repetidas y tramposas'() {
    const [a, b] = await mesa(2); b.di(conf); await espera(150); assert.equal(a.g.ph, 'lobby', 'solo empieza quien lleva la sala'); a.di(conf); for (const m of [a, b]) await m.hasta(x => x.g.ph === 'round'); const g = a.g; assert.equal(g.tab.length, 16); assert.deepEqual(a.g.tab, b.g.tab);
    const W = palabras(g), res = m => new Promise(ok => { const f = x => { if ((x.t === 'mal' || (x.t === 'w' && x.id === m.yo)) && x.n === m.n) { m.oye.delete(f); ok(x); } }; m.oye.add(f); }), prueba = async (m, p, s) => { const r = res(m); m.palabra(p, s); return r; };
    assert.equal((await prueba(a, W[0][1], 1000)).q, 'hora', 'antes de abrir el tablero'); await pasa(g); const r1 = await prueba(a, W[0][1]); assert.equal(r1.k, W[0][0].length - 2); await b.hasta(m => m.M.some(x => x.t === 'w' && x.id === a.yo && x.l === W[0][0].length && x.x === undefined));
    await espera(200); assert.equal((await prueba(a, W[0][1])).q, 'repe'); assert.equal((await prueba(a, W[1][1], a.ahora() + 9000)).q, 'hora'); assert.equal((await prueba(a, W[1][1], 0)).q, 'hora', 'hacia atrás'); const lejos = [0, 15, 3]; await espera(130); assert.equal((await prueba(a, lejos)).q, 'camino'); assert.equal((await prueba(a, [0, 1, 0])).q, 'camino');
    const no = (() => { for (let i = 0; i < 16; i++) for (const j of nb(g)[i]) for (const k of nb(g)[j]) if (k !== i && !VB.dict.has(g.tab[i] + g.tab[j] + g.tab[k])) return [i, j, k]; })(); await espera(130); assert.equal((await prueba(a, no)).q, 'no'); a.w.send('{"t":"w"'); a.w.send('hola'); a.w.send('[1]'); a.w.send('{"t":"p","p":{"n":"<img src=x>","c":"../x","tr":[1,1,"a b"]}}'); await b.hasta(m => m.J[a.yo].p.n === 'img srcx'); assert.equal(b.J[a.yo].p.c, undefined);
    await espera(200); await prueba(a, W[1][1]); await prueba(b, W[1][1]); await espera(200); await prueba(b, W[2][1]); await b.hasta(m => m.logs, 30000, 'el cierre'); const la = VB.rules.unpack(b.logs[a.yo]), lb = VB.rules.unpack(b.logs[b.yo]); assert.deepEqual(la.map(x => x.w), [W[0][0], W[1][0]]); assert.deepEqual(lb.map(x => x.w), [W[1][0], W[2][0]]);
    b.di({ t: 'sigue', ep: g.ep }); await espera(200); assert.equal(b.g.ph, 'round', 'solo sigue quien lleva la sala'); a.di({ t: 'sigue', ep: g.ep }); await b.hasta(m => m.g.ph === 'end'); const T = VB.rules.tally('plaza', [{ id: a.yo }, { id: b.yo }], { [a.yo]: la, [b.yo]: lb }); for (const r of T) assert.equal(b.g.tot[r.id], r.sum); a.sale(); b.sale();
  },
  async 'corte de red a media ronda'() {
    const [a, b, c] = await mesa(3); a.di({ ...conf, plan: ['tombola', 'plaza'] }); for (const m of [a, b, c]) await m.hasta(x => x.g.ph === 'round'); await pasa(a.g); const W = palabras(a.g); for (let i = 0; i < 4; i++) { b.palabra(W[i][1]); await espera(200); } const yo = b.yo; b.corta(); await a.hasta(m => m.J[yo].p.aus === 1, 8000, 'que b se ha cortado'); await espera(1500); b.M = []; await b.entra(b.sala); await b.hasta(m => m.M.some(x => x.t === 'estado')); const e = b.M.find(m => m.t === 'estado'); assert.equal(e.n, 4, 'recuerda hasta qué palabra le llegó'); assert.equal(b.yo, yo); b.n = 4; await espera(200); b.palabra(W[5][1]); await a.hasta(m => m.J[yo] && !m.J[yo].p.aus);
    /* Quien lleva la sala se va del todo: la hereda quien llegó antes. */
    a.sale(); await b.hasta(m => m.jefe === yo, 12000, 'el relevo'); await b.hasta(m => m.logs, 30000, 'el cierre'); assert.equal(VB.rules.unpack(b.logs[yo]).length, 5); b.di({ t: 'sigue', ep: b.g.ep }); await c.hasta(m => m.g.i === 1); assert.ok(!c.g.ids.includes(a.yo)); assert.ok(c.g.fuera.some(x => x.u === a.yo)); b.sale(); c.sale();
  },
  async 'la traca: cada tablero cambia por su lado'() {
    const [a, b] = await mesa(2); a.di({ ...conf, plan: ['traca'] }); for (const m of [a, b]) await m.hasta(x => x.g.ph === 'round'); await pasa(a.g); const F = new VB.rules.Field('traca', a.g.seed, { tab: a.g.tab }); let n = 0, pts = 0; const K = new VB.rules.Compas(); let ult = 0;
    while (a.ahora() < 13000) { const ya = F.used('x'), W = [...F.words].find(([w]) => !ya.has(w)); if (!W) break; const s = Math.round(a.ahora()), t = s / 1000; K.tick(t - ult); ult = t; const j = F.judge(W[1], t, K.level, 'x'); assert.ok(j.ok); K.add(j.n); a.palabra(W[1], s); F.apply(W[1], j.word, 'x'); n++; pts += j.pts; await espera(140 + Math.random() * 500); }
    await b.hasta(m => m.logs, 30000, 'el cierre'); const L = VB.rules.unpack(b.logs[a.yo]); assert.equal(L.length, n, 'el árbitro da por buenas las mismas'); assert.equal(L.reduce((s, x) => s + x.pts, 0), pts, 'y con los mismos puntos'); a.sale(); b.sale();
  },
  async 'puente y tranvía: piedras, peajes y filas que se mueven'() {
    await Promise.all(['puente', 'tranvia'].map(async mode => {
      const [a, b] = await mesa(2); a.di({ ...conf, dur: 16, plan: [mode] }); for (const m of [a, b]) await m.hasta(x => x.g.ph === 'round'); await pasa(a.g); assert.deepEqual(a.g.tab, VB.rules.tablero(mode, a.g.seed, { size: 16 }).letters, mode + ': el árbitro reparte el mismo tablero que saldría en un móvil'); const F = new VB.rules.Field(mode, a.g.seed, { tab: a.g.tab }), K = new VB.rules.Compas(); let n = 0, pts = 0, ult = 0, cruces = 0, dobles = 0, corte = false;
      while (a.ahora() < 15000) {
        const s = Math.floor(a.ahora()), t = s / 1000; F.mueve(t); const ya = F.used('x'), S = F.piedras.x || new Set(), nuevas = w => w[1].filter(i => !S.has(i)).length, L = [...F.words].filter(([w]) => !ya.has(w)), W = mode === 'puente' ? L.sort((x, y) => nuevas(y) - nuevas(x))[0] : L.find(w => F.judge(w[1], t, K.level, 'x').extra === 'via') || L[n % Math.max(1, L.length)]; if (!W) { await espera(200); continue; }
        K.tick(t - ult); ult = t; const j = F.judge(W[1], t, K.level, 'x'); assert.ok(j.ok); K.add(j.n); a.palabra(W[1], s); const r = F.apply(W[1], j.word, 'x', t); n++; pts += j.pts + (r.peaje || 0); if (r.cruce) cruces++; if (j.extra === 'via') dobles++;
        /* A media ronda se corta la red: al volver, el árbitro sigue por donde iba. */
        if (!corte && t > 11.5) { corte = true; await espera(200); a.corta(); await espera(300); await a.entra(a.sala); await a.hasta(m => m.M.filter(x => x.t === 'estado').length > 1, 5000, 'volver'); a.n = n; }
        await espera(150 + Math.random() * 500);
      }
      await b.hasta(m => m.logs, 30000, 'el cierre'); const L = VB.rules.unpack(b.logs[a.yo], 300); assert.equal(L.length, n, mode + ': las mismas palabras'); assert.equal(L.reduce((s, x) => s + x.pts, 0), pts, mode + ': los mismos puntos'); assert.ok(mode === 'puente' ? cruces : dobles, mode + ': sin premio que comprobar'); a.sale(); b.sale();
    }));
  },
  async 'caretas, fuego y espejo: el árbitro lleva el mismo tablero que el móvil'() {
    await Promise.all(['caretas', 'fuego', 'espejo'].map(async mode => {
      const dur = mode === 'fuego' ? 24 : 14, [a, b] = await mesa(2); a.di({ ...conf, dur, plan: [mode] }); for (const m of [a, b]) await m.hasta(x => x.g.ph === 'round'); await pasa(a.g);
      assert.equal(a.g.tab.join(), VB.rules.tablero(mode, a.g.seed, { size: 16 }).letters.join(), mode + ': el tablero sale de la semilla');
      const F = new VB.rules.Field(mode, a.g.seed, { tab: a.g.tab }), K = new VB.rules.Compas(), yo = a.yo, nb = F.G.nb, visto = new Set(); let n = 0, pts = 0, ult = 0, corte = false, vetada = false, habia = false;
      while (a.ahora() < (dur - 1.2) * 1000) {
        const s = Math.floor(a.ahora()), t = s / 1000; if (mode === 'fuego' && F.quema(yo, t).carbon.length) visto.add('carbon');
        const V = F.vedadas(yo), ya = F.used(yo), falta = L => [...L].filter(([w]) => !ya.has(w));
        /* Una palabra que pasa por una careta o por carbón no cuela. */
        const X = !vetada && V.size && falta(VB.dict.solve(F.letters, nb, true)).find(([, p]) => p.some(i => V.has(i)));
        if (X) { vetada = true; K.tick(t - ult); ult = t; const num = a.palabra(X[1], s); await a.hasta(m => m.M.some(x => x.t === 'mal' && x.n === num), 5000, 'el no'); assert.equal(a.M.find(x => x.t === 'mal' && x.n === num).q, mode === 'fuego' ? 'carbon' : 'careta'); continue; }
        /* Primero las que ponen a prueba lo propio del modo. En el fuego, antes de que salga el primer carbón nadie apaga nada. */
        const A = mode === 'fuego' ? F.llama(yo).arde : null, gana = p => (mode === 'caretas' ? F.destapa(p, yo).length : mode === 'fuego' ? p.filter(i => A.has(i)).length : VB.dict.has(p.map(i => F.letters[i]).reverse().join('')) ? 1 : 0);
        let L = falta(VB.dict.solve(F.libres(yo), nb, true)); if (mode === 'fuego' && t < 19.5) L = L.filter(([, p]) => !gana(p)); else L.sort((x, y) => gana(y[1]) - gana(x[1])); if (mode === 'fuego' && t >= 19.5 && L[0] && gana(L[0][1])) habia = true; const W = L[0]; if (!W) { await espera(200); continue; }
        K.tick(t - ult); ult = t; const j = F.judge(W[1], t, K.level, yo); assert.ok(j.ok, mode + ' ' + j.why); K.add(j.n); a.palabra(W[1], s); F.apply(W[1], j.word, yo, t); n++; pts += j.pts; visto.add(j.extra);
        /* A media ronda se corta la red: al volver, el árbitro rehace su tablero y sigue por donde iba. */
        if (!corte && t > (mode === 'fuego' ? 20.5 : 6)) { corte = true; await espera(200); a.corta(); await espera(300); await a.entra(a.sala); await a.hasta(m => m.M.filter(x => x.t === 'estado').length > 1, 5000, 'volver'); }
        await espera((mode === 'fuego' ? 900 : 150) + Math.random() * 450); /* en el fuego sin prisa, que no se gasten las palabras */
      }
      await b.hasta(m => m.logs, 30000, 'el cierre'); const L = VB.rules.unpack(b.logs[yo], 300); assert.equal(L.length, n, mode + ': las mismas palabras'); assert.equal(L.reduce((s, x) => s + x.pts, 0), pts, mode + ': los mismos puntos');
      /* En un tablero muy pobre no llega a quemarse nada: entonces solo se comprueban las cuentas. */
      const quemo = mode === 'fuego' && F.llama(yo).carbon.size > 0, pide = { caretas: ['careta'], fuego: [...(quemo ? ['carbon'] : []), ...(habia ? ['agua'] : [])], espejo: ['espejo'] }[mode];
      for (const q of pide) assert.ok(visto.has(q), mode + ': sin probar ' + q); if (mode === 'caretas') assert.ok(vetada, mode + ': sin palabra vetada'); if (process.env.DETALLE) console.log('  ', mode, n, [...visto].join(' '), vetada); a.sale(); b.sale();
    }));
  },
  async 'banderines: el reparto del tablero llega igual a todos'() {
    const [a, b] = await mesa(2); a.di({ ...conf, plan: ['banderines'] }); for (const m of [a, b]) await m.hasta(x => x.g.ph === 'round'); await pasa(a.g); const W = palabras(a.g).sort((x, y) => x[0].length - y[0].length); for (let i = 0; i < Math.min(12, W.length); i++) { (i % 2 ? a : b).palabra(W[i][1]); await espera(160); } assert.ok(a.M.some(m => m.t === 'w' && m.id === b.yo && m.x)); await b.hasta(m => m.logs, 30000, 'el cierre'); const L = Object.fromEntries(Object.entries(b.logs).map(([k, v]) => [k, VB.rules.unpack(v)])), F = new VB.rules.Field('banderines', a.g.seed, { tab: a.g.tab }); F.replay(L); const T = VB.rules.tally('banderines', [{ id: a.yo }, { id: b.yo }], L, F); a.di({ t: 'sigue', ep: a.g.ep }); await b.hasta(m => m.g.ph === 'end'); for (const r of T) assert.equal(b.g.tot[r.id], r.sum); a.sale(); b.sale();
  },
  async 'banderines por bandos: con tres entra un robot, con cuatro no'() {
    await Promise.all([3, 4].map(async n => {
      const Q = await mesa(n), [a, b] = Q, R = VB.rules; a.di({ ...conf, plan: ['banderines'] }); for (const m of Q) await m.hasta(x => x.g.ph === 'round'); const g = a.g, ref = R.unpack(g.ref || '', 300), ids = Q.map(m => m.yo); assert.deepEqual(new Set(g.ids), new Set(ids));
      assert.deepEqual(Object.keys(g.ban).sort(), [...ids, ...(n === 3 ? ['refuerzo'] : [])].sort()); assert.equal(Object.values(g.ban).filter(x => x === 0).length, 2); assert.equal(Object.values(g.ban).filter(x => x === 1).length, 2); for (const m of Q) { assert.deepEqual(m.g.ban, g.ban); assert.equal(m.g.ref, g.ref); }
      /* Las palabras del robot están en el tablero, no se repiten y caben en el tiempo. */
      if (n === 4) assert.equal(g.ref, undefined); else { assert.ok(ref.length, 'el robot juega'); assert.equal(new Set(ref.map(x => x.w)).size, ref.length); ref.forEach((x, i) => { assert.equal(x.path.map(k => g.tab[k]).join(''), x.w); assert.ok(x.t < g.dur && (!i || x.t >= ref[i - 1].t)); }); }
      assert.equal(g.tab.join(), VB.board.make(g.seed, { size: 16 }).letters.join(), 'el tablero es el de la semilla, en el idioma de la sala');
      await pasa(g); /* un tablero puede traer solo nueve */ const W = palabras(g).sort((x, y) => x[0].length - y[0].length), van = 2 * Math.min(10, W.length); for (let i = 0; i < van; i++) { Q[i % n].palabra(W[i >> 1][1]); await espera(140); }
      for (const m of Q) await m.hasta(x => x.logs, 30000, 'el cierre'); const L = Object.fromEntries(Object.entries(b.logs).map(([k, v]) => [k, R.unpack(v, 300)])); assert.equal(Object.values(L).flat().length, van + ref.length, 'todas las palabras cuentan'); assert.deepEqual(L.refuerzo || [], ref);
      /* La cuenta, hecha aparte: la mitad por repetir lo que ya ha dicho otra persona y, para cada cual, los azulejos de todo su bando. */
      const F = new R.Field('banderines', g.seed, { tab: g.tab, bando: g.ban }); F.replay(L); const dicha = {}; for (const [id, l] of Object.entries(L)) for (const x of l) if (!dicha[x.w] || x.t < dicha[x.w][0] || (x.t === dicha[x.w][0] && id < dicha[x.w][1])) dicha[x.w] = [x.t, id];
      a.di({ t: 'sigue', ep: g.ep }); await b.hasta(m => m.g.ph === 'end'); assert.deepEqual(Object.keys(b.g.tot).sort(), ids.slice().sort(), 'el robot no entra en la clasificación'); let rep = 0;
      for (const id of ids) { const suma = L[id].reduce((s, x) => { const mia = dicha[x.w][1] === id; rep += !mia; return s + (mia ? x.pts : Math.ceil(x.pts / 2)); }, 0), az = F.owner.filter(o => o && o.who === 'bando' + g.ban[id]).length; assert.equal(b.g.tot[id], suma + az * 3); assert.equal(b.g.pal[id], L[id].length); } assert.ok(rep > 3, 'sin repetidas que comprobar'); Q.forEach(m => m.sale());
    }));
  },
  async 'cola: sienta a dos, a cuatro y no se inventa a nadie'() {
    const l = 'it', uno = new Movil('Solo'); await uno.entra('', { cola: true, l }); uno.di({ t: 'busca', n: 'Solo 11', c: 'sandi' }); await uno.hasta(m => m.M.some(x => x.t === 'cola' && x.n === 1)); await espera(6500); assert.ok(!uno.M.some(x => x.t === 'mesa')); const dos = new Movil('Dos'); await dos.entra('', { cola: true, l }); dos.di({ t: 'busca', n: 'Dos 22', c: 'boti' }); await uno.hasta(m => m.M.some(x => x.t === 'mesa'), 9000, 'la mesa'); await dos.hasta(m => m.M.some(x => x.t === 'mesa')); const c = uno.M.find(x => x.t === 'mesa').c; assert.equal(dos.M.find(x => x.t === 'mesa').c, c); await uno.entra(c); await dos.entra(c); await dos.hasta(m => m.g && m.g.ph === 'round', 9000, 'que empiece sola'); assert.equal(dos.g.plan.length, 3); assert.equal(dos.g.lang, 'it'); uno.sale(); dos.sale();
    const Q = []; for (let i = 0; i < 4; i++) { const m = new Movil('Q' + i); await m.entra('', { cola: true, l: 'fr' }); m.di({ t: 'busca', n: 'Q ' + i }); Q.push(m); } const t = Date.now(); for (const m of Q) await m.hasta(x => x.M.some(y => y.t === 'mesa'), 3000, 'mesa de cuatro al momento'); assert.ok(Date.now() - t < 3000); assert.equal(new Set(Q.map(m => m.M.find(y => y.t === 'mesa').c)).size, 1);
  },
  async 'cuentas: alta, guardar, juntar, traspaso y borrado'() {
    const api = (r, o = {}, k) => fetch(`${BASE}/api/${r}`, { ...o, headers: { 'Content-Type': 'application/json', ...(k ? { Authorization: `Bearer ${k.id}.${k.clave}` } : {}) }, body: o.b ? JSON.stringify(o.b) : undefined }).then(async x => [x.status, await x.json()]);
    const [s, k] = await api('cuenta', { method: 'POST', b: { l: 'es' } }); assert.equal(s, 201); assert.deepEqual(await api('progreso', {}, k), [200, { rev: 0, datos: null }]); assert.deepEqual(await api('progreso', { method: 'PUT', b: { rev: 0, datos: { a: 1 } } }, k), [200, { rev: 1 }]); assert.deepEqual(await api('progreso', { method: 'PUT', b: { rev: 1, datos: { a: 2 } } }, k), [200, { rev: 2 }]); assert.deepEqual(await api('progreso', { method: 'PUT', b: { rev: 1, datos: { a: 9 } } }, k), [409, { rev: 2, datos: { a: 2 } }]);
    assert.equal((await api('progreso', {}, { id: k.id, clave: 'a'.repeat(40) }))[0], 401); const [, tr] = await api('traspaso', { method: 'POST' }, k), [s2, k2] = await api('traspaso/usar', { method: 'POST', b: { codigo: tr.codigo.toLowerCase() } }); assert.equal(s2, 200); assert.equal(k2.id, k.id); assert.notEqual(k2.clave, k.clave); assert.deepEqual((await api('progreso', {}, k2))[1].datos, { a: 2 }); assert.equal((await api('traspaso/usar', { method: 'POST', b: { codigo: tr.codigo } }))[0], 404, 'vale una vez'); assert.equal((await api('cuenta', { method: 'DELETE' }, k2))[0], 200); assert.equal((await api('progreso', {}, k))[0], 401); assert.equal((await fetch(BASE + '/api/salud', { headers: { Origin: 'https://malo.example' } })).status, 403);
  }
};
let mal = 0; const N = Object.entries(P).filter(([n]) => n.includes(process.argv[2] || ''));
await Promise.all(N.map(async ([n, f], i) => { await espera(i * 250); const t = Date.now(); try { await f(); console.log('✓', n, `(${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { mal++; console.log('✗', n, '\n  ', e.stack.split('\n').slice(0, 4).join('\n   ')); } }));
console.log(mal ? `${mal} fallan` : 'Todo bien'); process.exit(mal ? 1 : 0);
