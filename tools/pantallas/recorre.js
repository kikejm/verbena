/* Recorre el juego de verdad y apunta lo que ve: fotos, pasos entre pantallas, datos que toca y botones.
   Lo usa construye.js. Las rondas se acortan; lo demás es el juego tal cual, con «menos movimiento» activado. */
const http = require('http'), fs = require('fs'), path = require('path'), RAIZ = path.join(__dirname, '../..');
let PW; try { PW = require('playwright'); } catch { PW = require('playwright-core'); }
const TIPO = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png', webmanifest: 'application/json' };
const sirve = () => new Promise(r => { const s = http.createServer((q, a) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e || !f.startsWith(RAIZ)) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': TIPO[f.split('.').pop()] || 'application/octet-stream' }); a.end(d); }); }).listen(0, '127.0.0.1', () => r(s)); });

/* Se instala dentro de la página: avisa de cada cambio de pantalla, con el botón que lo ha causado. */
function espia() {
  const Q = (window.__q = { ult: null, clic: null, pasos: [], datos: [], avisos: [] }), ls = Storage.prototype;
  const tit = e => { const t = e && e.querySelector('h1,h2'); return t ? t.textContent.trim().replace(/^(Entrar a la sala) [A-Z]{4}$/, '$1 {0}') : ''; };
  Q.id = () => {
    const v = [...document.querySelectorAll('#app .veil:not(.bye)')].pop(); if (v) return v.matches('.pinata') ? 'hoja:piñata' : v.matches('.botin') ? 'hoja:botín' : v.matches('.regalo') ? 'regalo' : v.matches('.nivel') ? 'hoja:nivel' : 'hoja:' + tit(v);
    const s = document.querySelector('#app .screen'); if (!s) return null; const c = [...s.classList].filter(x => !['screen', 'fija', 'ancho', 'nob'].includes(x)); return c[0] === 'menu' || c[0] === 'setup' ? c[0] + ':' + tit(s) : c[0] === 'daily' && c.includes('end') ? 'daily.end' : c[0];
  };
  Q.nombre = b => { const t = b.getAttribute('aria-label') || (b.matches('.ticket') ? b.querySelector('span').firstChild.textContent : (b.querySelector('b') || b).textContent); return t.trim().replace(/\d+/g, '#').replace(/^Ronda #: .*\. Cambiar$/, 'Cambiar ronda').replace(/^# rondas?: .*$/, 'Rondas').slice(0, 48); };
  Q.botones = () => { const v = [...document.querySelectorAll('#app .veil:not(.bye)')].pop() || document.querySelector('#app .screen'); return v ? [...v.querySelectorAll('button')].filter(b => b.offsetParent && !b.disabled) : []; };
  for (const [k, m] of [['getItem', 'lee'], ['setItem', 'escribe'], ['removeItem', 'borra']]) { const f = ls[k]; ls[k] = function (c, ...r) { if (/^verbena\./.test(c)) { const d = [Q.ult || 'arranque', m, c.slice(8).replace(/\d{4}-\d\d-\d\d/, 'AAAA-MM-DD')].join('|'); if (!Q.datos.includes(d)) Q.datos.push(d); } return f.call(this, c, ...r); }; }
  addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b) Q.clic = { n: Q.nombre(b), atras: b.matches('.volver'), t: performance.now() }; }, true);
  const mira = () => { const id = Q.id(); if (!id || id === Q.ult) return; const c = Q.clic, va = c && performance.now() - c.t < 9000; if (Q.ult) { Q.pasos.push({ de: Q.ult, a: id, por: va ? c.n : null, atras: !!(va && c.atras) || (/^hoja:|^regalo/.test(Q.ult) && !/^hoja:|^regalo/.test(id) && id === Q.base) }); } if (!/^hoja:|^regalo/.test(id)) Q.base = id; Q.ult = id; Q.clic = null; };
  Q.corta = () => { Q.ult = null; Q.clic = null; };
  document.addEventListener('DOMContentLoaded', () => { new MutationObserver(mira).observe(document.querySelector('#app'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); });
}

const YO = { yo: { char: 'churri', name: 'Nora', acc: 'nada', ready: true }, idioma: 'es', baul: { tengo: { 'conf:farolillos': 1 } }, sound: { music: false, sfx: false, buzz: false }, cfg: { n: 3, plan: ['plaza', 'tombola'], dur: 60, vel: 2, tramp: true }, stats: { games: 9, wins: 4, words: 3212, long: 'responsabilidad', best: 88, streak: 3, v: 4, pts: 33640, rounds: 27, uni: 444, largas: 38, esp: 12, gente: 2, retos: 5, faros: 25, seg: 2430, pseg: 212, ppm: 9.3, ronda: 41, top: { w: 'verbenero', n: 14 }, len: { 3: 90, 4: 70, 5: 30, 6: 12, 7: 7, 8: 3 }, racha: 1, rachaMax: 3 }, camino: { f: [3, 2, 3, 1, 3, 2, 3, 3, 3, 2, 2], v: 1 }, ayudas: { n: {}, pin: {}, seco: 0, cal: 3, dia: '2099-01-01', debe: 0, lleva: [], mis: 99999, camino: 1 } };
const VISTAS = { movil: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5 }, tablet: { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 } };

module.exports = async function recorre(vista, FOTOS) {
  const srv = await sirve(), URL_ = `http://127.0.0.1:${srv.address().port}/?mock`, b = await PW.chromium.launch(process.env.CI ? { channel: 'chrome' } : {}), R = { vista, pasos: new Map(), datos: new Set(), fotos: {}, botones: {}, errores: [], fallos: [] }, T0 = Date.now(); fs.mkdirSync(FOTOS, { recursive: true });
  const taller = await b.newPage(), dorm = ms => new Promise(r => setTimeout(r, ms));
  /* ---------- herramientas ---------- */
  const ctx = async store => { const c = await b.newContext({ ...VISTAS[vista], hasTouch: true, isMobile: true, locale: 'es-ES', reducedMotion: 'reduce' }); c.setDefaultTimeout(15000); await c.addInitScript(espia); await c.addInitScript(s => { if (!localStorage.getItem('verbena.lista')) { for (const k in s) localStorage.setItem('verbena.' + k, JSON.stringify(s[k])); localStorage.setItem('verbena.lista', '1'); } window.__q.datos.length = 0; }, store); return c; };
  const abre = async c => { const p = await c.newPage(); p.on('pageerror', e => R.errores.push(e.message + ' ' + ((e.stack || '').split('\n')[1] || '').trim().replace(/http:\S+?\/(js\/)/, '$1'))); await p.goto(URL_); await p.waitForSelector('.home', { timeout: 40000 }); await p.evaluate(() => { window.CFG = structuredClone(VB.screens.cfg); const P = VB.round.play; VB.round.play = a => P({ ...a, dur: window.DUR || a.dur }); const B = VB.BoardView; VB.BoardView = class extends B { constructor(...a) { super(...a); if (!a[1] || !a[1].bare) window.BV = this; } }; }); return p; };
  const id = p => p.evaluate(() => __q.id());
  const hasta = async (p, i, ms = 20000) => { await p.waitForFunction(i => [].concat(i).includes(__q.id()), i, { timeout: ms, polling: 60 }).catch(async () => { throw Error(`no llega a ${i}; está en ${await id(p)}`); }); await dorm(120); return id(p); };
  /* Pulsa el botón que se llame así (los números cuentan como #). */
  const pulsa = async (p, n) => { const ok = await p.evaluate(n => { const b = __q.botones().find(b => __q.nombre(b).startsWith(n)); if (b) b.click(); return !!b; }, n); if (!ok) throw Error(`no hay botón «${n}» en ${await id(p)}: ${(await p.evaluate(() => __q.botones().map(__q.nombre))).join(', ')}`); };
  /* Tras el podio salen los logros y los premios, si los hay, antes de llegar a donde se iba. */
  const celebra = async (p, i) => {
    for (let k = 0; k < 6; k++) {
      const en = await hasta(p, [i, 'premios', 'regalo']); if (en === i) return; if (en === 'premios') { if (!R.fotos.premios) await foto(p, 'premios', '', 3000); if (await id(p) !== 'premios') continue; await pulsa(p, 'Listo'); await dorm(500); }
      else { await p.evaluate(() => { const v = [...document.querySelectorAll('.regalo:not(.bye) button')].pop(); if (v) v.click(); }); await dorm(500); }
    }
  };
  const foto = async (p, i, estado = '', ms = 900) => {
    const k = i + (estado ? ' · ' + estado : ''); if (R.fotos[k]) return; R.fotos[k] = '…'; await dorm(ms); await p.evaluate(() => { const t = document.querySelector('#toast'); if (t) t.style.display = 'none'; }); const png = (await p.screenshot()).toString('base64'), f = `${vista}-${k.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').toLowerCase().replace(/-+$/, '')}.webp`;
    const w = await taller.evaluate(async d => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', 0.8).split(',')[1]; }, png); fs.writeFileSync(path.join(FOTOS, f), Buffer.from(w, 'base64')); R.fotos[k] = f;
    if (!R.botones[i]) R.botones[i] = await p.evaluate(() => [...new Set(__q.botones().map(__q.nombre))]);
  };
  const recoge = async p => { const q = await p.evaluate(() => { const o = { pasos: __q.pasos, datos: __q.datos }; __q.pasos = []; __q.datos = []; return o; }).catch(() => null); if (!q) return; for (const s of q.pasos) { const k = [s.de, s.a, s.por].join('|'); if (!R.pasos.has(k)) R.pasos.set(k, s); } q.datos.forEach(d => R.datos.add(d)); };
  const casa = async p => { await recoge(p); await p.evaluate(() => { document.querySelectorAll('.veil').forEach(v => v.remove()); __q.corta(); Object.assign(VB.screens.cfg, structuredClone(window.CFG)); return VB.screens.home(); }); await hasta(p, 'home'); };
  const partida = (p, mode, mas = {}) => p.evaluate(([mode, mas]) => { __q.corta(); const c = (i, k) => ({ id: i ? 'bot' + i : 'yo', name: i ? VB.cast.CAST[k].name : 'Nora', char: k, acc: 'nada', kind: i ? 'bot' : 'me', color: VB.cast.CAST[k].color }), pl = [...['churri', 'faro', 'boti', 'croque'].map((k, i) => c(i, k))]; VB.screens.resume({ kind: 'solo', lang: 'es', players: pl, plan: [mode], i: 0, seed: 77, rounds: [], totals: Object.fromEntries(pl.map(p => [p.id, 0])), dur: 60, level: 'media', opt: { size: 16, dens: 'normal' }, esc: ['plaza'], tramp: true, ...mas }); }, [mode, mas]);
  const pasaRecuento = async (p, fin) => { await hasta(p, 'count', 30000); await p.evaluate(() => { const b = __q.botones().find(b => __q.nombre(b) === 'Saltar'); if (b) b.click(); __q.clic = null; }); await p.waitForFunction(() => __q.botones().some(b => /Seguir|Clasificación/.test(__q.nombre(b))), null, { timeout: 25000 }); if (fin) await pulsa(p, fin); };

  const pausa = async p => { for (let k = 0; k < 40 && await id(p) !== 'hoja:Pausa'; k++) { await pulsa(p, 'Pausa'); await dorm(250); } await hasta(p, 'hoja:Pausa'); };

  /* ---------- exploración: pulsa todos los botones de las pantallas fijas ---------- */
  const HONDAS = new Set(['intro', 'play', 'count', 'rank', 'podium', 'premios', 'hand0', 'lobby', 'fin', 'daily.end', 'regalo', 'hoja:Pausa', 'hoja:Repaso', 'hoja:piñata', 'hoja:botín']);
  const cola = [{ id: 'home', via: [] }], vistas = new Set(['home']); let ocupados = 0;
  const explora = async () => {
    const c = await ctx(YO), p = await abre(c); await foto(p, 'home');
    const ve = async via => { await casa(p); for (const [n, a] of via) { await pulsa(p, n); await hasta(p, a, 8000); } };
    for (;;) {
      const N = cola.shift(); if (!N) { if (!ocupados) break; await dorm(150); continue; } ocupados++;
      try {
        await ve(N.via); await foto(p, N.id); const L = await p.evaluate(() => [...new Set(__q.botones().filter(b => !b.matches('[role=radio],[role=switch],[role=tab],[lang],.w,.nueva') && !b.closest('.gana')).map(__q.nombre))]);
        for (const n of L) {
          if (await id(p) !== N.id) await ve(N.via); await pulsa(p, n).catch(() => {}); let a = N.id; for (let k = 0; k < 14 && a === N.id; k++) { await dorm(60); a = await id(p); } if (a === N.id) continue; await dorm(150); a = await id(p);
          if (!vistas.has(a) && !HONDAS.has(a)) { vistas.add(a); cola.push({ id: a, via: [...N.via, [n, a]] }); }
        }
      } catch (e) { R.fallos.push(`${N.id}: ${e.message.split('\n')[0]}`); }
      await recoge(p); ocupados--;
    }
    await c.close();
  };

  /* ---------- recorridos con guion: partidas enteras y casos especiales ---------- */
  const G = {
    async 'primera vez'() { const c = await ctx({ idioma: 'es', sound: YO.sound }), p = await abre(c); await pulsa(p, 'El camino'); await hasta(p, 'dress'); await foto(p, 'dress', 'primera vez'); await pulsa(p, 'A la verbena'); await hasta(p, 'learn'); await pulsa(p, 'Saltar la práctica'); await hasta(p, 'camino'); await recoge(p); await c.close(); },
    async 'fiesta con la peña'() {
      const c = await ctx(YO), p = await abre(c); await p.evaluate(() => { window.DUR = 3; }); await pulsa(p, 'Sin conexión'); await hasta(p, 'menu:Sin conexión'); await pulsa(p, 'Contra la peña'); await hasta(p, 'setup:Contra la peña'); await pulsa(p, 'Empezar la fiesta'); await hasta(p, 'intro'); await foto(p, 'intro'); await pulsa(p, 'Volver'); await hasta(p, 'setup:Contra la peña'); await pulsa(p, 'Empezar la fiesta'); await hasta(p, 'intro');
      await pulsa(p, 'Empezar'); await hasta(p, 'play'); await hasta(p, 'count', 30000); await foto(p, 'count', '', 2600); await pasaRecuento(p); await foto(p, 'count', 'al acabar'); await pulsa(p, 'Repasar palabras'); await hasta(p, 'hoja:Repaso'); await foto(p, 'hoja:Repaso'); await pulsa(p, 'Cerrar'); await hasta(p, 'count'); await pulsa(p, 'Clasificación'); await hasta(p, 'rank'); await foto(p, 'rank', '', 2600); await pulsa(p, 'Siguiente'); await hasta(p, 'intro');
      await pulsa(p, 'Volver'); await hasta(p, 'home'); await foto(p, 'home', 'con una fiesta a medias'); await pulsa(p, 'Seguir la fiesta'); await hasta(p, 'intro'); await pulsa(p, 'Empezar'); await pasaRecuento(p, 'Clasificación'); await hasta(p, 'rank'); await dorm(1200); await pulsa(p, 'Entrega de premios'); await hasta(p, 'podium'); await foto(p, 'podium', '', 5200); await recoge(p); await pulsa(p, 'Otra fiesta'); await celebra(p, 'intro'); await recoge(p); await c.close();
    },
    async 'tipos de ronda y trampas'() {
      const c = await ctx(YO), p = await abre(c); for (const m of ['plaza', 'tombola', 'traca', 'banderines', 'apagon']) { await partida(p, m); await hasta(p, 'intro'); const n = await p.evaluate(m => VB.rules.MODES[m].name, m); await foto(p, 'intro', n, 700); await pulsa(p, 'Empezar'); await hasta(p, 'play'); await foto(p, 'play', m === 'plaza' ? '' : n, m === 'apagon' ? 7600 : 4200); if (m === 'plaza') { for (const [k, t] of [['globos', 'trampa: globos'], ['tinta', 'trampa: tinta']]) { await p.evaluate(k => { const T = VB.trampas; if (T.TIPO[k]) window.BV.tramp = new T.Efecto(k, 5, window.BV); }, k); await foto(p, 'play', t, 1500); } } await pausa(p); await foto(p, 'hoja:Pausa'); if (m === 'plaza') { await pulsa(p, 'Seguir jugando'); await hasta(p, 'play'); await pausa(p); } await pulsa(p, 'Dejar la partida'); await hasta(p, 'home'); await recoge(p); }
      for (const [t, n] of [['Marco', 'marco'], ['Azulejos', 'azulejos'], ['Confeti', 'confeti']]) { if (await id(p) !== 'dress') { await pulsa(p, 'Tu perfil'); await hasta(p, 'perfil'); await pulsa(p, 'Vestirme'); await hasta(p, 'dress'); } await pulsa(p, t); await foto(p, 'dress', n); } await recoge(p); await c.close();
    },
    async 'pasar el móvil'() { const c = await ctx({ ...YO, cfg: { ...YO.cfg, plan: ['plaza'] } }), p = await abre(c); await p.evaluate(() => { window.DUR = 2; }); await pulsa(p, 'Sin conexión'); await hasta(p, 'menu:Sin conexión'); await pulsa(p, 'Pasar el móvil'); await hasta(p, 'setup:Pasar el móvil'); await pulsa(p, 'Empezar la fiesta'); await hasta(p, 'intro'); await pulsa(p, 'Vamos'); for (let k = 0; k < 2; k++) { await hasta(p, 'hand0', 30000); await foto(p, 'hand0'); await pulsa(p, 'Soy'); await hasta(p, 'play'); } await pasaRecuento(p, 'Clasificación'); await hasta(p, 'rank'); await dorm(1000); await pulsa(p, 'Entrega de premios'); await hasta(p, 'podium'); await recoge(p); await c.close(); },
    async 'reto del día'() { const c = await ctx(YO), p = await abre(c); await p.evaluate(() => { window.DUR = 3; }); await pulsa(p, 'Sin conexión'); await hasta(p, 'menu:Sin conexión'); await pulsa(p, 'Reto del día'); await hasta(p, 'daily'); await foto(p, 'daily', '', 1500); await p.locator('.diario').click(); await hasta(p, 'hoja:Premios de la racha'); await foto(p, 'hoja:Premios de la racha', '', 900); await pulsa(p, 'Listo'); await pulsa(p, 'Aceptar el reto'); await hasta(p, 'play'); await pasaRecuento(p, 'Seguir'); await hasta(p, 'daily.end'); await foto(p, 'daily.end', '', 2200); await pulsa(p, 'A la portada'); await hasta(p, 'home'); await recoge(p); await c.close(); },
    async 'un nivel del camino'() {
      const c = await ctx({ ...YO, camino: { f: [3, 3, 3, 3], v: 0 } }), p = await abre(c); await p.evaluate(() => { window.DUR = 9; }); await pulsa(p, 'El camino'); await hasta(p, 'camino'); await dorm(900); await pulsa(p, 'Jugar nivel'); await hasta(p, 'hoja:nivel'); await pulsa(p, 'Jugar'); await hasta(p, 'play'); await dorm(3400);
      for (let k = 0; k < 40 && await id(p) === 'play'; k++) { await p.evaluate(k => { const v = window.BV; if (v && v.G && !v.locked) { const w = [...VB.dict.solve(v.letters, v.G.nb, true)].sort((a, b) => b[0].length - a[0].length)[k]; if (w) v.on.word(w[1]); } }, k); await dorm(140); }
      await pasaRecuento(p, 'Seguir').catch(() => pasaRecuento(p, 'Clasificación')); await hasta(p, 'fin'); if (await p.waitForFunction(() => __q.id() === 'regalo', null, { timeout: 14000 }).then(() => 1, () => 0)) { await foto(p, 'regalo'); await pulsa(p, 'Ponérmelo'); await hasta(p, 'fin'); } else R.fallos.push('un nivel del camino: no ha salido el premio'); await foto(p, 'fin', '', 1500); await pulsa(p, 'Siguiente nivel'); await hasta(p, 'camino'); await hasta(p, 'hoja:nivel', 15000); await recoge(p); await c.close();
      const d = await ctx({ ...YO, camino: { f: Array(10).fill(1), v: 0 } }), q = await abre(d); await pulsa(q, 'El camino'); await hasta(q, 'camino'); await dorm(700); await q.evaluate(() => { const m = document.querySelector('.mapa'); if (m) m.scrollTop -= 260; }); await foto(q, 'camino', 'zona cerrada', 1500); await q.evaluate(() => { const n = document.querySelectorAll('.nodo')[10]; n.click(); }); await hasta(q, 'hoja:Faltan farolillos'); await foto(q, 'hoja:Faltan farolillos'); await pulsa(q, 'Ir a por ellos'); await hasta(q, 'hoja:nivel'); await recoge(q); await d.close();
    },
    async 'regalos y potenciadores'() {
      const { ayudas, ...sin } = YO, c = await ctx({ ...sin, camino: { f: [3, 3], v: 0 } }), p = await abre(c); await hasta(p, 'hoja:Regalo de hoy'); await foto(p, 'hoja:Regalo de hoy'); await pulsa(p, 'Recoger'); await hasta(p, 'hoja:botín'); await foto(p, 'hoja:botín', '', 1200); await pulsa(p, 'Seguir'); await hasta(p, 'hoja:piñata'); await foto(p, 'hoja:piñata'); await pulsa(p, 'Dale'); await dorm(400); await foto(p, 'hoja:piñata', 'rota', 1200); await pulsa(p, 'Seguir'); await hasta(p, 'home');
      await p.evaluate(() => { for (const k of VB.ayudas.IDS) VB.ayudas.S.n[k] = 2; VB.ayudas.S.pin.papel = 1; VB.ayudas.S.lleva = ['abanico', 'chivato']; window.DUR = 14; }); await pulsa(p, 'Regalos'); await hasta(p, 'regalia'); await foto(p, 'regalia', 'con cosas'); await pulsa(p, 'Listo'); await hasta(p, 'home');
      await pulsa(p, 'El camino'); await hasta(p, 'camino'); await dorm(900); await pulsa(p, 'Jugar nivel'); await hasta(p, 'hoja:nivel'); await foto(p, 'hoja:nivel', 'con potenciadores'); await pulsa(p, 'Jugar'); await hasta(p, 'play'); await dorm(3400); for (const n of ['Abanico', 'Chivato']) { await pulsa(p, n); await dorm(300); } await foto(p, 'play', 'potenciadores', 300);
      const S = await p.evaluate(() => VB.ayudas.S.n); if (S.abanico !== 1 || S.chivato !== 1) R.fallos.push('regalos y potenciadores: no se han gastado');
      for (let k = 0; k < 60 && await id(p) === 'play'; k++) { await p.evaluate(k => { const v = window.BV; if (v && v.G && !v.locked) { const w = [...VB.dict.solve(v.letters, v.G.nb, true)].sort((a, b) => b[0].length - a[0].length)[k]; if (w) v.on.word(w[1]); } }, k); await dorm(140); }
      await pasaRecuento(p, 'Seguir').catch(() => pasaRecuento(p, 'Clasificación')); await hasta(p, 'fin'); await hasta(p, 'hoja:piñata', 14000); await pulsa(p, 'Guardar para luego'); await hasta(p, 'fin'); await dorm(400); await pulsa(p, 'Repetir').catch(() => pulsa(p, 'Otra vez')); await hasta(p, 'camino'); await hasta(p, 'hoja:nivel'); await recoge(p); await c.close();
    },
    async 'sala de amigos'() {
      const c = await ctx({ ...YO, cfg: { ...YO.cfg, plan: ['plaza'] } }), p = await abre(c), q = await abre(c); await q.evaluate(() => { window.DUR = 3; Object.assign(VB.screens.me, { name: 'Quique', char: 'dina', uid: 'quique' }); }); await p.evaluate(() => { window.DUR = 3; });
      for (const x of [p, q]) { await x.bringToFront(); await pulsa(x, 'En línea'); await hasta(x, 'menu:En línea'); await pulsa(x, 'Sala de amigos'); await hasta(x, 'door'); } await p.bringToFront(); await pulsa(p, 'Abrir una sala'); await hasta(p, 'lobby'); const cod = (await p.locator('.plate b').textContent()).trim(); await q.bringToFront(); await q.fill('#codigo', cod); await pulsa(q, 'Entrar'); await hasta(q, 'lobby'); await dorm(1500); await foto(q, 'lobby', 'quien entra'); await p.bringToFront(); await foto(p, 'lobby');
      await pulsa(p, 'Empezar la fiesta'); await Promise.all([p, q].map(x => hasta(x, 'intro'))); await foto(p, 'intro', 'en línea, sin botón'); await Promise.all([p, q].map(x => hasta(x, 'play'))); await Promise.all([p, q].map(x => pasaRecuento(x))); await pulsa(q, 'Clasificación'); await pulsa(p, 'Clasificación'); await Promise.all([p, q].map(x => hasta(x, 'rank'))); await q.bringToFront(); await foto(q, 'rank', 'quien no lleva la sala', 1500); await p.bringToFront(); await p.waitForSelector('.rank .ticket:not([disabled])', { timeout: 30000 }); await pulsa(p, 'Entrega de premios'); await Promise.all([p, q].map(x => hasta(x, 'podium'))); await pulsa(p, 'Otra fiesta en la sala'); await celebra(p, 'lobby'); await recoge(p); await recoge(q); await c.close();
    },
    async 'partida rápida'() {
      const c = await ctx(YO), p = await abre(c); await pulsa(p, 'En línea'); await hasta(p, 'menu:En línea'); await pulsa(p, 'Partida rápida'); await hasta(p, 'rapida'); await p.waitForSelector('.nadie p', { timeout: 30000 }); await foto(p, 'rapida', 'sin nadie'); await recoge(p);
      const q = await abre(c); await q.evaluate(() => Object.assign(VB.screens.me, { name: 'Quique', char: 'dina', uid: 'quique' })); await pulsa(q, 'En línea'); await hasta(q, 'menu:En línea'); await pulsa(q, 'Partida rápida'); await hasta(q, 'rapida'); await p.bringToFront(); await p.waitForSelector('.silla.llena:nth-child(3)', { timeout: 12000 }).catch(() => {}); await foto(p, 'rapida', 'hay gente', 300); await Promise.all([p, q].map(x => hasta(x, 'intro', 40000))); await recoge(p); await c.close();
      const d = await ctx(YO), z = await abre(d); await z.evaluate(() => { VB.linea.busca = () => ({ p: Promise.reject(Error('sin red')), corta() {} }); }); await pulsa(z, 'En línea'); await hasta(z, 'menu:En línea'); await pulsa(z, 'Partida rápida'); await z.waitForSelector('.nadie p', { timeout: 9000 }); await foto(z, 'rapida', 'sin conexión'); await d.close();
    },
    /* La app de Android, con un puente de mentira: invitación a los avisos y versión nueva esperando. */
    async 'app de Android'() {
      const c = await ctx(YO); await c.addInitScript(() => { window.VerbenaApp = { estado: () => JSON.stringify({ version: VB.config.version, app: '2.1', lista: window.LISTA || 0, origen: true }), listo() {}, buscar() {}, aplicar() {}, despierto() {}, compartir() {}, avisosEstado: () => 'falta', textosAviso() {}, avisar() {} }; });
      const p = await abre(c); await p.evaluate(() => { VB.logros.stats.games = 1; return VB.screens.home(); }); await hasta(p, 'hoja:¿Te avisamos?'); await foto(p, 'hoja:¿Te avisamos?'); await pulsa(p, 'Ahora no'); await hasta(p, 'home'); await pulsa(p, 'Ajustes'); await hasta(p, 'hoja:Ajustes'); await foto(p, 'hoja:Ajustes', 'en la app de Android'); await pulsa(p, 'Listo'); await hasta(p, 'home');
      await p.evaluate(() => { window.LISTA = 99; VB.app.pinta(); }); await foto(p, 'home', 'hay versión nueva'); await recoge(p); await c.close();
    },
    async 'enlace de una sala en Android'() { const c = await ctx(YO), p = await abre(c); await p.evaluate(() => { Object.defineProperty(navigator, 'userAgent', { get: () => 'Android' }); history.replaceState(null, '', '?mock&sala=OLEE'); VB.screens.invitacion(); }); await hasta(p, 'hoja:Entrar a la sala {0}'); await foto(p, 'hoja:Entrar a la sala {0}'); await recoge(p); await c.close(); },
    async 'cambio de idioma'() { const c = await ctx(YO), p = await abre(c); await pulsa(p, 'Ajustes'); await hasta(p, 'hoja:Ajustes'); await pulsa(p, 'Español'); await hasta(p, 'hoja:Idioma'); await p.evaluate(() => document.querySelector('.lenguas [lang=ca]').click()); await hasta(p, 'home'); await recoge(p); await c.close(); },
  };
  const tareas = [explora, explora, ...Object.entries(G).map(([n, f]) => () => f().catch(e => R.fallos.push(`${n}: ${e.message.split('\n')[0]}`)))], N = +process.env.HILOS || 3; ocupados = 0;
  await Promise.all(Array.from({ length: N }, async () => { while (tareas.length) await tareas.shift()(); }));
  await b.close(); srv.close(); return { vista, segundos: Math.round((Date.now() - T0) / 1000), pasos: [...R.pasos.values()], datos: [...R.datos], fotos: R.fotos, botones: R.botones, errores: [...new Set(R.errores)], fallos: R.fallos };
};
if (require.main === module) module.exports(process.argv[2] || 'movil', process.argv[3]).then(r => fs.writeFileSync(path.join(process.argv[3], (process.argv[2] || 'movil') + '.json'), JSON.stringify(r, null, 1)) || console.log(r.segundos + ' s', Object.keys(r.fotos).length + ' fotos', r.pasos.length + ' pasos', r.fallos, r.errores));
