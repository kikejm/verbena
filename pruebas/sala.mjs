/* Prueba de verdad de la sala: dos navegadores separados abren la web publicada y juegan una ronda por los repetidores públicos.
   Uso: node pruebas/sala.mjs [dirección del juego] */
import { chromium } from 'playwright';
const U = process.argv[2] || 'https://kikejm.github.io/verbena/jugar/'; const ir = async (p, i) => { await p.locator('.home .two .plain').first().click(); await p.waitForSelector('.menu .opcion'); await p.waitForTimeout(500); await p.locator('.menu .opcion').nth(i).click(); }; let mal = 0; const ok = (c, t) => { console.log((c ? 'BIEN  ' : 'MAL   ') + t); if (!c) mal++; };
const CASAS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://broker-cn.emqx.io:8084/mqtt'];
async function movil(nombre, char, casas) {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-ES' }), p = await c.newPage(); p.err = []; p.on('pageerror', e => p.err.push(e.message)); c.setDefaultTimeout(25000);
  await p.addInitScript(({ nombre, char }) => { localStorage.setItem('verbena.yo', JSON.stringify({ name: nombre, char, acc: 'nada', ready: true })); localStorage.setItem('verbena.idioma', '"es"'); localStorage.setItem('verbena.cfg', JSON.stringify({ plan: ['plaza', 'banderines'], dur: 60, size: 16, vel: 2 }));
    const O = window.WebSocket; window.__ws = {}; window.WebSocket = class extends O { constructor(u, x) { super(u, x); const t0 = performance.now(), r = window.__ws[u] = { abre: null, msgs: 0, cierra: null }; this.addEventListener('open', () => (r.abre = Math.round(performance.now() - t0))); this.addEventListener('message', () => r.msgs++); this.addEventListener('close', e => (r.cierra = e.code)); } }; }, { nombre, char });
  await p.goto(U); await p.waitForSelector('.home'); await p.evaluate(casas => { if (casas) VB.config.casas = casas; const o = VB.BoardView; VB.BoardView = class extends o { constructor(...a) { super(...a); window.__v = this; } }; const P = VB.round.play; VB.round.play = a => P({ ...a, dur: 16 }); }, casas); return { b, p };
}
async function mesa(casas) {
  const [A, B] = await Promise.all([movil('Nora', 'faro', casas), movil('Quique', 'dina', casas)]), a = A.p, b = B.p; let code = null;
  try {
    const t0 = Date.now(); await ir(a, 1); await a.waitForSelector('.door'); await a.locator('.door .ticket').first().click(); await a.waitForSelector('.lobby .plate'); code = (await a.locator('.plate b').textContent()).trim(); const t1 = Date.now();
    await ir(b, 1); await b.waitForSelector('.door'); await b.fill('#codigo', code); await b.locator('.code .ticket').click(); await b.waitForSelector('.lobby .plate'); await Promise.all([a, b].map(x => x.waitForFunction(() => document.querySelectorAll('.guests>div').length === 2))); return { A, B, a, b, code, abrir: t1 - t0, entrar: Date.now() - t1 };
  } catch (e) { return { A, B, a, b, code, error: e.message.split('\n')[0], ws: await a.evaluate(() => window.__ws).catch(() => null) }; }
}
/* 1. Cada repetidor por separado */
await Promise.all(CASAS.map(async u => { const m = await mesa([u]); console.log(m.error ? `REPETIDOR ${u}: no sirve (${m.error}) ${JSON.stringify(m.ws)}` : `REPETIDOR ${u}: funciona. Abrir ${m.abrir} ms, entrar ${m.entrar} ms`); await Promise.all([m.A.b.close(), m.B.b.close()]); }));
/* 2. Partida entera con todos a la vez, como en el móvil */
const m = await mesa(null); ok(!m.error, `sala ${m.code} abierta y los dos dentro` + (m.error ? ': ' + m.error : ` (abrir ${m.abrir} ms, entrar ${m.entrar} ms)`)); if (m.error) process.exit(1);
const { a, b } = m; await a.locator('.pie .ticket').click(); const t = Date.now(); await Promise.all([a, b].map(x => x.waitForSelector('.play', { timeout: 30000 }))); await a.waitForTimeout(4500);
const L = await Promise.all([a, b].map(x => x.evaluate(() => __v.letters.join('')))); ok(L[0] === L[1], 'mismo tablero en los dos: ' + L.join(' / '));
const di = async (x, k) => { const w = await x.evaluate(k => [...VB.dict.solve(__v.letters, __v.G.nb, true).keys()].filter(w => !w.includes('qu')).sort((p, q) => q.length - p.length)[k], k); await x.evaluate(async w => { for (const k of [...w, 'Enter']) { dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); await new Promise(r => setTimeout(r, 25)); } }, w); await x.waitForTimeout(400); return w; };
console.log('      palabras:', await di(a, 0), await di(a, 2), '|', await di(b, 1), await di(b, 2));
await a.waitForTimeout(1500); const v = await Promise.all([a, b].map(x => x.evaluate(() => [...document.querySelectorAll('.play .chip')].map(c => c.textContent).join(' ')))); console.log('      marcador del rival visto por cada uno:', v.join(' / '));
await Promise.all([a, b].map(async x => { await x.waitForSelector('.count', { timeout: 40000 }); await x.locator('.ritmo .plain').click().catch(() => {}); await x.waitForSelector('.count .foot .ticket'); }));
const S = await Promise.all([a, b].map(x => x.evaluate(() => [...document.querySelectorAll('.crowd>div')].map(d => d.querySelector('.col').textContent).sort().join(', ')))); ok(S[0] === S[1], 'mismos puntos en los dos: ' + S.join(' / '));
await Promise.all([a, b].map(async x => { await x.locator('.count .foot .ticket').click(); await x.waitForSelector('.rank'); })); await a.waitForSelector('.rank .ticket:not([disabled])'); await a.waitForTimeout(800); await a.locator('.rank .ticket').click(); await Promise.all([a, b].map(x => x.waitForSelector('.intro', { timeout: 15000 }))); ok(true, 'la segunda ronda arranca en los dos');
await a.context().close(); await b.waitForSelector('.play', { timeout: 20000 }); await b.waitForSelector('.count', { timeout: 60000 }); ok(true, 'si se va quien abrió la sala, el otro sigue jugando'); ok(!a.err.length && !b.err.length, 'sin errores ' + [...a.err, ...b.err].join());
console.log('      conexiones:', JSON.stringify(await b.evaluate(() => window.__ws))); await Promise.all([m.A.b.close(), m.B.b.close()]);
/* 3. Partida rápida: dos móviles que no se conocen se encuentran por el idioma */
{
  const [A, B] = await Promise.all([movil('Nora', 'faro', null), movil('Quique', 'dina', null)]), a = A.p, b = B.p, t0 = Date.now(); await ir(a, 0); await a.waitForSelector('.rapida'); await a.waitForTimeout(2500); await ir(b, 0);
  try {
    await Promise.all([a, b].map(x => x.waitForSelector('.intro', { timeout: 60000 }))); ok(true, `emparejados en ${((Date.now() - t0) / 1000).toFixed(1)} s`); await Promise.all([a, b].map(x => x.waitForSelector('.play', { timeout: 30000 }))); await a.waitForTimeout(5000);
    const L = await Promise.all([a, b].map(x => x.evaluate(() => __v.letters.join('')))); ok(L[0] === L[1], 'partida rápida, mismo tablero: ' + L.join(' / ')); await di(a, 0); await di(b, 1); await Promise.all([a, b].map(x => x.waitForSelector('.count', { timeout: 60000 }))); ok(!a.err.length && !b.err.length, 'llegan los dos al recuento, sin errores ' + [...a.err, ...b.err].join());
  } catch (e) { ok(false, 'partida rápida: ' + e.message.split('\n')[0]); }
  await Promise.all([A.b.close(), B.b.close()]);
}
process.exit(mal ? 1 : 0);
