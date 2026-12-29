/* Partidas de verdad en el navegador contra el servidor: varias personas, cada una en su móvil. node pruebas/juego.js [parte del nombre]
   Hace falta tener el servidor en marcha (npm run dev). */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import assert from 'node:assert/strict';
const req = createRequire(import.meta.url); let PW; try { PW = req('playwright'); } catch { PW = req('playwright-core'); }
const RAIZ = path.resolve(import.meta.dirname, '../..'), SRV = process.env.SERVIDOR || 'http://127.0.0.1:8787', FOTOS = process.env.FOTOS || '', dorm = ms => new Promise(r => setTimeout(r, ms));
const TIPO = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', png: 'image/png' };
const web = await new Promise(r => { const s = http.createServer((q, a) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e || !f.startsWith(RAIZ)) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': TIPO[f.split('.').pop()] || 'application/octet-stream' }); a.end(d); }); }).listen(+process.env.PUERTO || 8123, '127.0.0.1', () => r(s)); });
const b = await PW.chromium.launch(), errores = [];
if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
class Persona {
  static async abre(name, char, cfg = {}) {
    const p = new Persona(); p.name = name; p.c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, locale: 'es-ES', reducedMotion: 'reduce' }); p.c.setDefaultTimeout(20000);
    await p.c.addInitScript(([yo, cfg]) => { if (localStorage.getItem('verbena.yo')) return; const S = { yo, idioma: 'es', sound: { music: false, sfx: false, buzz: false }, cfg, ayudas: { n: {}, pin: {}, seco: 0, cal: 3, dia: '2099-01-01', debe: 0, lleva: [], mis: 99999, camino: 1 }, stats: { games: 3, v: 4 } }; for (const k in S) localStorage.setItem('verbena.' + k, JSON.stringify(S[k])); }, [{ char, name, acc: 'nada', ready: true, uid: name + Math.random().toString(36).slice(2, 9) }, { n: 3, plan: ['plaza'], dur: 60, vel: 2, size: 16, tramp: false, ...cfg }]);
    await p.carga(); return p;
  }
  async carga() {
    const p = this.p = await this.c.newPage(); p.on('pageerror', e => errores.push(this.name + ': ' + e.message + ' ' + ((e.stack || '').split('\n')[1] || '').trim())); p.on('console', m => m.type() === 'error' && !/Failed to load|WebSocket/.test(m.text()) && errores.push(this.name + ': ' + m.text()));
    await p.addInitScript(() => { const W = window.WebSocket; window.WS = []; window.WebSocket = class extends W { constructor(...a) { if (window.SINRED) a[0] = 'ws://127.0.0.1:9'; super(...a); window.WS.push(this); const s = this.send; this.send = x => { window.ENV = (window.ENV || 0) + 1; return s.call(this, x); }; } }; });
    await p.goto(`http://127.0.0.1:${web.address().port}/?servidor=${encodeURIComponent(SRV)}`); await p.waitForSelector('.home', { timeout: 40000 });
    await p.evaluate(() => { const B = VB.BoardView; VB.BoardView = class extends B { constructor(...a) { super(...a); if (!a[1] || !a[1].bare) window.BV = this; } }; const o = VB.casa.join; VB.casa.join = async (...a) => { window.SALA = await o(...a); const e = SALA.empieza; SALA.empieza = c => e({ ...c, dur: window.DUR || c.dur }); return SALA; }; });
  }
  async pulsa(t) { await this.p.waitForFunction(t => { const v = [...document.querySelectorAll('.veil:not(.bye)')].pop() || document.querySelector('#app .screen'), x = v && [...v.querySelectorAll('button')].find(q => q.offsetParent && !q.disabled && (q.getAttribute('aria-label') || q.textContent).trim().startsWith(t)); if (x) x.click(); return !!x; }, t, { polling: 80 }).catch(async () => { throw Error(`${this.name}: no hay botón «${t}» en ${await this.donde()}`); }); }
  donde() { return this.p.evaluate(() => { const s = document.querySelector('#app .screen'); return s ? s.className + ' | ' + s.innerText.slice(0, 160).replace(/\s+/g, ' ') : '-'; }); }
  async en(cls, ms = 20000) { await this.p.waitForSelector('#app .screen.' + cls, { timeout: ms }).catch(async () => { throw Error(`${this.name}: no llega a ${cls}; está en ${await this.donde()}`); }); }
  async puerta() { await this.pulsa('En línea'); await this.en('menu'); await this.pulsa('Sala de amigos'); await this.en('door'); }
  async abreSala() { await this.puerta(); await this.pulsa('Abrir una sala'); await this.en('lobby'); return (await this.p.locator('.plate b').textContent()).trim(); }
  async entra(c) { await this.puerta(); await this.p.fill('#codigo', c); await this.pulsa('Entrar'); }
  /* Juega palabras que valen, cada cierto rato, mientras dure la ronda. */
  async juega(cada = 700, desde = 0, tope = 99) { return this.p.evaluate(async ([cada, desde, tope]) => { let n = 0; const W = ms => new Promise(r => setTimeout(r, ms)); while (!window.BV || BV.locked) { if (document.querySelector('.count')) return 0; await W(50); } const v = BV, ya = new Set(); while (!v.locked && v.cv.isConnected && n < tope) { const L = [...VB.dict.solve(v.letters, v.G.nb, true)].filter(x => !ya.has(x[0])), w = L[(desde + n) % Math.max(1, L.length)]; if (!w) break; ya.add(w[0]); v.on.word(w[1]); n++; await W(cada); } return n; }, [cada, desde, tope]); }
  async foto(n) { if (FOTOS) await this.p.screenshot({ path: path.join(FOTOS, `${n}-${this.name}.png`) }); }
  async recuento() { await this.en('count', 40000); await this.p.evaluate(() => { const q = [...document.querySelectorAll('.count button')].find(x => x.textContent === 'Saltar'); if (q) q.click(); }); await this.pulsa('Clasificación'); await this.en('rank'); }
  async sinRed(si) { await this.p.evaluate(si => { window.SINRED = si; if (si) window.WS.forEach(w => w.readyState < 2 && w.close()); else dispatchEvent(new Event('online')); }, si); }
  puntos() { return this.p.evaluate(() => [...document.querySelectorAll('.rank li, .podium .columna, .podium .puesto-ficha')].map(x => (x.querySelector('.cab b, .nom') || {}).textContent + ':' + (x.querySelector(':scope > b, .tantos') || {}).textContent).sort().join(' ')); }
  vars(f) { return this.p.evaluate(f); }
  sale() { return this.c.close(); }
}
const todos = (L, f) => Promise.all(L.map(f));
const P = {
  async 'sala de amigos: dos rondas, podio y otra partida'() {
    const [a, c] = await todos([['Nora', 'churri', { plan: ['plaza', 'tombola'], tramp: true }], ['Quique', 'dina']], x => Persona.abre(...x)); const cod = await a.abreSala(); await a.p.evaluate(() => { window.DUR = 12; }); await c.entra(cod); await c.en('lobby'); await c.foto('1-sala'); await a.pulsa('Empezar la fiesta'); await todos([a, c], x => x.en('intro')); const t0 = await a.vars(() => SALA.g().t0), t1 = await c.vars(() => SALA.g().t0); assert.equal(t0, t1);
    for (let r = 0; r < 2; r++) { await todos([a, c], x => x.en('play')); const N = await todos([a, c], (x, i) => x.juega(600, i * 3)); assert.ok(N[0] > 5, 'pocas palabras: ' + N); if (!r) await a.foto('2-fin'); await todos([a, c], x => x.recuento()); await dorm(1700); const L = await todos([a, c], x => x.puntos()); assert.equal(L[0], L[1], 'misma clasificación'); await a.foto('3-rank'); await a.pulsa(r ? 'Entrega de premios' : 'Siguiente'); if (!r) await todos([a, c], x => x.en('intro')); }
    await todos([a, c], x => x.en('podium')); await dorm(2500); const L = await todos([a, c], x => x.puntos()); assert.equal(L[0], L[1], 'mismo podio'); await a.foto('4-podio'); const env = await todos([a, c], x => x.vars(() => window.ENV)); console.log('   mensajes enviados por móvil en dos rondas de 12 s:', env.join(', '));
    const vuelve = async (x, t) => { await x.pulsa(t); for (let i = 0; i < 6 && !(await x.p.$('.lobby')); i++) { await dorm(600); if (await x.p.$('.premios, .veil.regalo')) await x.p.evaluate(() => { const q = [...document.querySelectorAll('.veil.regalo:not(.bye) button, .premios .pie button')].pop(); if (q) q.click(); }); } await x.en('lobby'); }; await vuelve(a, 'Otra fiesta en la sala'); await vuelve(c, 'Volver a la sala'); await a.pulsa('Empezar la fiesta'); await todos([a, c], x => x.en('play')); await todos([a, c], x => x.sale());
  },
  async 'corte de red a media ronda y recarga de la página'() {
    const [a, c] = await todos([['Ana', 'churri'], ['Beto', 'dina']], x => Persona.abre(...x)); const cod = await a.abreSala(); await a.p.evaluate(() => { window.DUR = 26; }); await c.entra(cod); await c.en('lobby'); await a.pulsa('Empezar la fiesta'); await todos([a, c], x => x.en('play')); const ja = a.juega(1500).catch(() => 0);
    let n = await c.juega(500, 5, 4); await c.sinRed(true); n += await c.juega(500, 9, 4); await dorm(900); assert.ok(await c.vars(() => document.body.classList.contains('sinred')), 'avisa de que no hay red'); await c.foto('5-sin-red'); await a.p.waitForSelector('.chip.ausente'); await c.sinRed(false); await c.p.waitForFunction(() => SALA.conectada()); await dorm(500); assert.ok(!(await c.vars(() => document.body.classList.contains('sinred')))); n = await c.vars(() => +document.querySelector('.pts').textContent); assert.ok(n > 4, 'también juega sin red'); await a.p.waitForFunction(n => +document.querySelector('.chip b').textContent === n, n, { timeout: 5000 });
    /* Se recarga la página entera: al volver a entrar con el código recupera lo que llevaba. */
    await c.p.close(); await c.carga(); await c.entra(cod); await c.en('play'); await c.p.waitForFunction(n => +document.querySelector('.pts').textContent === n, n, { timeout: 8000 }); await c.foto('6-vuelve'); await ja; await todos([a, c], x => x.recuento()); await dorm(1500); const L = await todos([a, c], x => x.puntos()); assert.equal(L[0], L[1]); assert.match(L[0], /Beto:[1-9]/); await todos([a, c], x => x.sale());
  },
  async 'traca y banderines: el árbitro y los móviles ven lo mismo'() {
    const [a, c, d] = await todos([['Uno', 'churri', { plan: ['traca', 'banderines'] }], ['Dos', 'dina'], ['Tres', 'boti']], x => Persona.abre(...x)); const cod = await a.abreSala(); await a.p.evaluate(() => { window.DUR = 14; }); for (const x of [c, d]) { await x.entra(cod); await x.en('lobby'); } await a.p.waitForFunction(() => document.querySelectorAll('.guests > div').length === 3); await a.pulsa('Empezar la fiesta');
    for (let r = 0; r < 2; r++) { await todos([a, c, d], x => x.en('play')); const N = await todos([a, c, d], (x, i) => x.juega(450, i * 4)); const pub = await todos([a, c, d], x => x.vars(async () => { while (!SALA.g().fin) await new Promise(r => setTimeout(r, 30)); return 1; })); const L0 = await a.vars(async () => { const l = await SALA.cierre(SALA.g().ep); return Object.values(l).map(s => s.split(',').filter(Boolean).length); }); assert.deepEqual(L0.sort(), N.sort(), 'todas las palabras dadas por buenas'); await todos([a, c, d], x => x.recuento()); await dorm(1700); const L = await todos([a, c, d], x => x.puntos()); assert.equal(L[0], L[1]); assert.equal(L[1], L[2]); if (!r) await a.pulsa('Siguiente'); } await todos([a, c, d], x => x.sale());
  },
  async 'partida rápida y código equivocado'() {
    const [a, c] = await todos([['Eva', 'churri'], ['Leo', 'dina']], x => Persona.abre(...x)); await a.entra('ZZZZ'); await a.p.waitForFunction(() => /No se ve a nadie/.test(document.querySelector('.door').innerText)); await a.foto('7-codigo'); await a.pulsa('Volver'); await a.en('menu'); await a.pulsa('Partida rápida'); await a.en('rapida'); await c.pulsa('En línea'); await c.pulsa('Partida rápida'); await a.p.waitForSelector('.silla.llena:nth-child(2)'); await a.foto('8-rapida'); await todos([a, c], x => x.en('intro', 25000)); await todos([a, c], x => x.en('play'));
    /* Quien lleva la mesa se va: la hereda la otra persona y la partida sigue. */
    const jefe = await a.vars(() => VB.net && SALA.peers().find(p => p.isMe).presence.host) ? a : c, otro = jefe === a ? c : a; await jefe.sale(); await otro.p.waitForFunction(() => SALA.peers().find(p => p.isMe).presence.host, null, { timeout: 15000 }); await otro.sale();
  }
};
let mal = 0; const N = Object.entries(P).filter(([n]) => n.includes(process.argv[2] || ''));
await Promise.all(N.map(async ([n, f]) => { const t = Date.now(); try { await f(); console.log('✓', n, `(${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { mal++; console.log('✗', n, '\n  ', e.stack.split('\n').slice(0, 8).join('\n   ')); } }));
if (errores.length) { mal++; console.log('Errores en la página:\n ' + [...new Set(errores)].join('\n ')); } console.log(mal ? `${mal} fallan` : 'Todo bien'); await b.close(); web.close(); process.exit(mal ? 1 : 0);
