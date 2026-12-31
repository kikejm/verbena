/* Una sala: el árbitro de una mesa de hasta ocho personas. Reparte el tablero, lleva el reloj, juzga cada palabra y cuenta los puntos.
   Los móviles solo dicen por dónde han pasado el dedo.
   Entre mensaje y mensaje la sala se duerme sin cortar las conexiones (así casi no cuesta): lo que hace falta para seguir va pegado a cada
   conexión («attachment», hasta 16 KB) y, lo de toda la mesa, en S. Por eso aquí no puede haber setTimeout: las esperas van con la alarma. */
import { DurableObject } from 'cloudflare:workers';
import { VB, lengua, limpia, ficha, entero, huella, alAzar, LENGUAS, MODOS, DURACIONES, TABLEROS } from './juego.js';

const TOPE = 8, ENTRADA = 9500, GRACIA = 3500, CAIDO = 60e3, AUSENTE = 300e3, RELEVO = 8e3, SIGUE = 180e3, MESA = 7e3;
const { Field, tablero, Compas, Bot, bandos, pack, unpack, tally, puesto } = VB.rules, igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export class Sala extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.S = ctx.storage.kv.get('S') || null; this.J = new Map(); this.visto = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'P'));
    for (const ws of ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a && ws.readyState === 1) this.J.set(a.id, { ...a, ws }); }
    /* Al despertar a media ronda hace falta el diccionario antes de juzgar nada. */
    if (this.S && this.S.g.ph === 'round') ctx.blockConcurrencyWhile(() => lengua(env, this.S.l));
  }

  /* ---------- entrar y salir ---------- */
  /* La cola de partida rápida deja la mesa lista antes de repartir su código. */
  async prepara({ l, n, plan }) { this.S = this.nueva(l); Object.assign(this.S, { r: n, mesa: Date.now() + MESA, plan }); this.guarda(); this.mira(); }
  nueva(l) { return { l: LENGUAS.includes(l) ? l : 'es', r: 0, jefe: '', co: null, tot: {}, pal: {}, quien: {}, caidos: {}, g: { ep: 0, ph: 'lobby', lang: LENGUAS.includes(l) ? l : 'es' } }; }

  async fetch(req) {
    const u = new URL(req.url), f = u.searchParams.get('f') || '', crea = u.searchParams.get('crea') === '1', [ido, ws] = Object.values(new WebSocketPair());
    const no = q => { ws.accept(); ws.send(JSON.stringify({ t: 'no', q })); ws.close(4004, q); return new Response(null, { status: 101, webSocket: ido }); };
    if (!/^[a-f0-9]{32}$/.test(f)) return no('ficha');
    const id = (await huella('verbena ' + f)).slice(0, 10), viejo = this.J.get(id), caido = this.S && this.S.caidos[id];
    if (!this.S || (!this.J.size && !Object.keys(this.S.caidos).length && !this.S.r)) { if (!crea) return no('vacia'); this.S = this.nueva(u.searchParams.get('l')); }
    else if (crea && !viejo && !caido) return no('ocupada');
    if (!viejo && !caido && this.J.size + Object.keys(this.S.caidos).length >= (this.S.r ? 4 : TOPE)) return no('llena');
    /* Quien vuelve recupera su sitio con todo lo que llevaba. */
    const a = viejo ? this.saca(viejo) : caido ? caido.a : { id, at: Date.now(), p: {}, cu: null, ep: 0, n: 0, s: 0, log: '', fin: 0 };
    if (viejo) { this.J.delete(id); try { viejo.ws.close(4000, 'otra'); } catch { /* ya cerrada */ } }
    delete this.S.caidos[id]; delete a.p.aus; a.cx = alAzar(6); this.ctx.acceptWebSocket(ws, [id, a.cx]); const j = { ...a, ws }; this.J.set(id, j); this.pega(j);
    if (!this.S.jefe) this.S.jefe = id; this.guarda(); this.di(j, this.estado(j)); this.todos({ t: 'j', j: this.pub(j) }, id); this.mira();
    return new Response(null, { status: 101, webSocket: ido });
  }
  async webSocketClose(ws, codigo) {
    const j = this.de(ws); try { ws.close(1000); } catch { /* ya cerrada */ } if (!j || !this.S) return; this.J.delete(j.id);
    if (j.adios || codigo === 4001) this.fuera(j.id, j); else { this.S.caidos[j.id] = { a: this.saca(j), t: Date.now() }; this.todos({ t: 'j', j: this.pub(this.S.caidos[j.id].a, true) }); }
    this.relevo(); this.quizaCierra(); this.guarda(); this.mira();
  }
  /* De quién es una conexión. Las de antes de volver a entrar ya no son de nadie. */
  de(ws) { const [id, cx] = this.ctx.getTags(ws), j = this.J.get(id); return j && j.cx === cx ? j : null; }
  webSocketError(ws) { return this.webSocketClose(ws, 1006); }
  fuera(id) { delete this.S.caidos[id]; this.todos({ t: 'x', id }); if (this.S.jefe === id) this.S.jefe = ''; }

  /* ---------- lo que se guarda ---------- */
  saca({ ws, F, K, kt, L, adios, ...a }) { return a; }
  pega(j) { j.ws.serializeAttachment(this.saca(j)); }
  guarda() { this.ctx.storage.kv.put('S', this.S); }
  /* Una sola alarma, la de lo primero que toque. */
  mira() {
    const S = this.S, T = []; if (!S) return; const g = S.g;
    if (g.ph === 'round') T.push(g.fin ? g.fin + SIGUE : g.t0 + g.dur * 1000 + GRACIA); if (S.r && g.ph === 'lobby') T.push(S.mesa);
    for (const c of Object.values(S.caidos)) T.push(c.t + (c.a.p.aus ? AUSENTE : CAIDO)); if (S.relevo) T.push(S.relevo);
    const t = T.length ? Math.min(...T) : this.J.size ? 0 : Date.now() + CAIDO; if (t !== (S.al || 0)) { S.al = t; this.guarda(); if (t) this.ctx.storage.setAlarm(Math.max(t, Date.now() + 5)); else this.ctx.storage.deleteAlarm(); }
  }
  async alarm() {
    const S = this.S, t = Date.now(); if (!S) return; S.al = 0; const g = S.g;
    for (const [id, c] of Object.entries(S.caidos)) if (t >= c.t + (c.a.p.aus ? AUSENTE : CAIDO)) this.fuera(id);
    if (!this.J.size && !Object.keys(S.caidos).length) { this.S = null; await this.ctx.storage.deleteAll(); return; }
    if (S.relevo && t >= S.relevo) { S.relevo = 0; const m = this.presentes()[0]; if (m && !this.lleva(S.jefe)) this.manda(m.id); }
    if (!S.jefe) this.relevo();
    if (g.ph === 'round' && !g.fin && t >= g.t0 + g.dur * 1000 + GRACIA) this.cierra(); else if (g.ph === 'round' && g.fin && t >= g.fin + SIGUE) await this.sigue();
    if (S.r && g.ph === 'lobby' && t >= S.mesa) { if (this.J.size > 1) await this.empieza({}); else { S.mesa = t + MESA; this.todos({ t: 'sola' }); } }
    this.guarda(); this.mira();
  }

  /* ---------- quién está y quién lleva la sala ---------- */
  presentes() { return [...this.J.values()].filter(j => j.p.n && !j.p.aus).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)); }
  lleva(id) { const j = this.J.get(id); return !!j && !j.p.aus; }
  manda(id) { this.S.jefe = id; this.S.relevo = 0; this.todos({ t: 'jefe', id }); }
  /* Si quien lleva la sala se va, la hereda quien antes llegó; si solo ha salido un momento, se le espera un poco. */
  relevo() { const S = this.S, m = this.presentes()[0]; if (this.lleva(S.jefe)) { S.relevo = 0; return; } if (!m) return; if (!S.jefe) this.manda(m.id); else if (!S.relevo) S.relevo = Date.now() + RELEVO; }
  pub(j, caido) {
    const g = this.S.g, va = j.ep === g.ep, L = va && j.log ? this.log(j) : []; return { id: j.id, at: j.at, p: { ...j.p, aus: caido || j.p.aus ? 1 : undefined }, ep: j.ep, np: L.length, pt: L.reduce((s, x) => s + x.pts, 0), ul: L.length ? L[L.length - 1].w.length : 0, fin: j.fin, ...(this.comun() && va ? { log: j.log } : {}) };
  }
  comun() { const g = this.S.g; return g.ph === 'round' && !!VB.rules.MODES[g.plan[g.i]].shared; }
  estado(j) { const S = this.S; return { t: 'estado', yo: j.id, jefe: S.jefe, h: Date.now(), co: S.co, g: S.g, J: [...[...this.J.values()].map(x => this.pub(x)), ...Object.values(S.caidos).map(c => this.pub(c.a, true))], n: j.ep === S.g.ep ? j.n : 0, mio: j.ep === S.g.ep ? j.log : '', ...(S.g.fin ? { logs: S.logs } : {}) }; }
  di(j, m) { try { j.ws.send(JSON.stringify(m)); } catch { /* se está yendo */ } }
  todos(m, menos) { const s = JSON.stringify(m); for (const j of this.J.values()) if (j.id !== menos) try { j.ws.send(s); } catch { /* se está yendo */ } }

  /* ---------- mensajes ---------- */
  async webSocketMessage(ws, texto) {
    const j = this.de(ws); if (!j || !this.S || typeof texto !== 'string' || texto.length > 2000) return;
    /* Nadie traza ni toca tan deprisa: quien pasa de aquí no es una persona. */
    const t = Date.now(), v = this.visto.get(j.id) || { t, n: 0 }; if (t - v.t > 10e3) { v.t = t; v.n = 0; } v.n++; this.visto.set(j.id, v); if (v.n > 400) return ws.close(4008, 'demasiado'); if (v.n > 120) return;
    let m; try { m = JSON.parse(texto); } catch { return; } if (!m || typeof m !== 'object') return; const S = this.S, jefe = S.jefe === j.id;
    if (m.t === 'h') return this.di(j, { t: 'h', c: m.c, s: Date.now() });
    if (m.t === 'w') return this.palabra(j, m);
    if (m.t === 'p') return this.presencia(j, m.p);
    if (m.t === 'fin') { if (m.ep === S.g.ep && j.fin !== m.ep) { j.fin = m.ep; this.pega(j); this.todos({ t: 'j', j: this.pub(j) }, j.id); this.quizaCierra(); this.mira(); } return; }
    if (m.t === 'adios') { j.adios = true; return ws.close(4001, 'adios'); }
    if (m.t === 'cuenta') { const [, clave] = String(m.c || '').split('.'); if (clave) { const f = await this.env.BD.prepare('SELECT jugador FROM llaves WHERE huella = ?').bind(await huella(clave)).first(); if (f) { j.cu = f.jugador; this.pega(j); } } return; }
    if (m.t === 'lobby') { if (S.g.ph === 'end' && !S.r) { S.g = { ep: S.g.ep, ph: 'lobby', lang: S.l }; this.guarda(); this.todos({ t: 'g', g: S.g }); } return; }
    if (m.t === 'empieza' && jefe && !S.r && (S.g.ph === 'lobby' || S.g.ph === 'end') && this.presentes().length > 1) return this.empieza(m);
    if (m.t === 'sigue' && jefe && m.ep === S.g.ep && S.g.ph === 'round' && S.g.fin) return this.sigue();
  }
  presencia(j, x) {
    if (!x || typeof x !== 'object') return; const p = { ...j.p }, S = this.S;
    if ('n' in x) p.n = limpia(x.n) || p.n || '·'; for (const k of ['c', 'a', 'm']) if (k in x) p[k] = ficha(x[k]) || undefined;
    if ('v' in x) p.v = entero(x.v, 0, 1e6); for (const k of ['aus', 'en']) if (k in x) p[k] = x[k] ? 1 : undefined; if ('ra' in x) p.ra = entero(x.ra, 0, 3) || undefined; if ('rd' in x) p.rd = entero(x.rd, 0, 1e9);
    /* Las trampas, solo en partidas con trampas y con un respiro entre una y otra. */
    if (Array.isArray(x.tr) && S.g.tramp && x.tr[0] === S.g.ep && ficha(x.tr[2]) && Date.now() - (j.utr || 0) > 5000) { j.utr = Date.now(); p.tr = [S.g.ep, entero(x.tr[1], 0, 999), x.tr[2]]; }
    if (igual(p, j.p)) return; const era = !!j.p.aus, nuevo = !j.p.n; j.p = p; this.pega(j); this.todos({ t: 'j', j: this.pub(j) }, j.id);
    if (nuevo && S.r && S.g.ph === 'lobby' && this.presentes().length >= S.r) { S.mesa = Date.now(); this.mira(); } if (era !== !!p.aus || !S.jefe) { const a = S.jefe, b = S.relevo; this.relevo(); if (a !== S.jefe || b !== S.relevo) { this.guarda(); this.mira(); } this.quizaCierra(); }
  }

  /* ---------- la partida ---------- */
  async empieza(m) {
    const S = this.S, plan = (S.r ? S.plan : Array.isArray(m.plan) ? m.plan : []).filter(k => MODOS.includes(k)).slice(0, 5);
    S.tot = {}; S.pal = {}; S.quien = {}; if (!S.r && LENGUAS.includes(m.lang)) S.l = m.lang;
    await this.ronda({ ep: S.g.ep, lang: S.l, plan: plan.length ? plan : ['plaza'], i: -1, dur: DURACIONES.includes(m.dur) || (this.env.PRUEBAS && m.dur >= 5) ? m.dur : 90, size: TABLEROS.includes(m.size) ? m.size : 16, tramp: !!m.tramp, esc: Array.isArray(m.esc) ? m.esc.slice(0, 5).map(k => ficha(k) || 'plaza') : null });
  }
  async ronda(c) {
    if (this.reparte) return; this.reparte = true;
    try {
      const S = this.S; await lengua(this.env, S.l); VB.dict.pon(S.l); const seed = crypto.getRandomValues(new Uint32Array(1))[0] >>> 1, mode = c.plan[c.i + 1], tab = tablero(mode, seed, { size: c.size }).letters; /* el espejo busca su tablero */
      const L = [...this.J.values(), ...Object.values(S.caidos).map(x => x.a)].filter(j => j.p.n).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)), ids = L.map(j => j.id), tot = {}, pal = {};
      for (const j of L) { tot[j.id] = S.tot[j.id] || 0; pal[j.id] = S.pal[j.id] || 0; S.quien[j.id] = { n: j.p.n, c: j.p.c, a: j.p.a, m: j.p.m }; }
      const fuera = Object.keys(S.tot).filter(id => !ids.includes(id)).slice(0, 8).map(id => ({ u: id, ...S.quien[id], t: S.tot[id], w: S.pal[id] || 0 }));
      const B = mode === 'banderines' ? this.bandos(ids, seed, tab, c.dur) : {};
      S.g = { ep: c.ep + 1, ph: 'round', lang: S.l, plan: c.plan, i: c.i + 1, dur: c.dur, size: c.size, tramp: c.tramp, esc: c.esc, seed, tab, t0: Date.now() + ENTRADA, ids, tot, pal, fuera, co: S.co, ...B }; S.logs = null; S.ini = S.ini && c.i >= 0 ? S.ini : Date.now();
      this.guarda(); this.todos({ t: 'g', g: S.g }); this.mira();
    } finally { this.reparte = false; }
  }
  /* Banderines con más de dos: ban, el bando de cada cual, y ref, las palabras del robot que completa el que se queda corto. Se deciden aquí de una vez
     para que en todos los móviles salga lo mismo. El robot marca azulejos para su bando, pero no entra en la clasificación. */
  bandos(ids, seed, tab, dur) {
    const P = ids.map(id => ({ id })); if (P.length < 3) return {}; if (P.length % 2 === 0) return { ban: bandos(P, seed) }; const yo = { id: 'refuerzo', char: 'robot' }, b = new Bot(yo, 'media', 'banderines', seed, null, { tab }), L = [];
    while (b.next < dur) { const r = b.puntual(dur, dur); if (r) L.push({ w: r.w, path: r.path, pts: r.pts, t: r.t }); } return { ban: bandos([...P, yo], seed), ref: pack(L, 300) };
  }
  /* Las palabras de una persona en esta ronda, y su tablero (en la traca cambia con cada palabra). */
  log(j) { if (!j.L || j.Lep !== j.ep) { VB.dict.pon(this.S.l); j.L = j.log ? unpack(j.log, 300) : []; j.Lep = j.ep; } return j.L; }
  campo(j) {
    const g = this.S.g; if (j.F && j.F.ep === g.ep) return j.F; const F = j.F = new Field(g.plan[g.i], g.seed, { tab: g.tab, ciego: true }); F.ep = g.ep; j.K = new Compas(); j.kt = 0;
    for (const x of this.log(j)) { if (F.mode === 'fuego') F.quema(j.id, x.t); F.apply(x.path, x.w, j.id, x.t); j.K.tick(x.t - j.kt); j.K.add(x.w.length); j.kt = x.t; } return F;
  }
  palabra(j, m) {
    const S = this.S, g = S.g; if (g.ph !== 'round' || m.ep !== g.ep || !g.ids.includes(j.id)) return; if (j.ep !== g.ep) { j.ep = g.ep; j.n = j.s = 0; j.log = ''; j.L = []; j.Lep = g.ep; }
    const n = entero(m.n, 0, 1000); if (n <= j.n) return this.di(j, { t: 'w', id: j.id, n }); j.n = n; const mal = q => { this.pega(j); this.di(j, { t: 'mal', n, q }); };
    /* El tiempo lo dice el móvil, pero tiene que cuadrar con el del árbitro: ni antes de su última palabra, ni en el futuro, ni con el reloj a cero. */
    const s = Math.round(Number(m.s)), van = Date.now() - g.t0; if (g.fin) return mal('tarde'); if (!(s >= 0) || s > van + 1500 || s > g.dur * 1000 + 300) return mal('hora'); if (this.log(j).length && s < j.s + 120) return mal('hora');
    const F = (VB.dict.pon(S.l), this.campo(j)), G = F.G, path = typeof m.c === 'string' ? [...m.c].map(x => parseInt(x, 36)) : [];
    if (path.length < 2 || path.length > 16 || path.some((i, k) => !(i >= 0 && i < G.n) || path.indexOf(i) !== k || (k && !G.nb[path[k - 1]].includes(i)))) return mal('camino');
    const t = s / 1000, K = j.K; K.tick(t - j.kt); j.kt = t; F.mueve(t); if (F.mode === 'fuego') F.quema(j.id, t); const r = F.judge(path, t, K.level, j.id); if (!r.ok) return mal(r.why); if (j.L.length >= 300) return mal('tope');
    K.add(r.n); const pts = r.pts + (F.apply(path, r.word, j.id, t).peaje || 0), x = { w: r.word, path, t: Math.floor(s / 100) / 10, pts }; j.L.push(x); j.s = s; j.log = pack(j.L, 300); this.pega(j);
    /* A los demás les llega que hay una palabra más, no cuál: esa se enseña en el recuento. En el tablero compartido sí hace falta el camino. */
    this.di(j, { t: 'w', id: j.id, n, k: pts }); this.todos({ t: 'w', id: j.id, ep: g.ep, l: r.n, k: pts, ...(this.comun() ? { x: pack([x]) } : {}) }, j.id);
  }
  quizaCierra() { const g = this.S.g; if (g.ph !== 'round' || g.fin || Date.now() < g.t0 + g.dur * 1000 - 1500) return; if (g.ids.every(id => { const j = this.J.get(id), c = this.S.caidos[id]; return j ? j.fin === g.ep || j.p.aus : !c || c.a.p.aus; })) this.cierra(); }
  /* Fin de la ronda: cuenta con las palabras que ha dado por buenas y se las enseña a todo el mundo. */
  cierra() {
    const S = this.S, g = S.g, logs = {}, P = g.ids.map(id => ({ id })); g.fin = Date.now(); VB.dict.pon(S.l);
    for (const id of g.ids) { const j = this.J.get(id) || (S.caidos[id] && S.caidos[id].a); logs[id] = j && j.ep === g.ep ? this.log(j) : []; }
    if (g.ref) logs.refuerzo = unpack(g.ref, 300); const mode = g.plan[g.i], F = new Field(mode, g.seed, { tab: g.tab, ciego: true, bando: g.ban }); if (mode === 'banderines') F.replay(logs);
    for (const r of tally(mode, P, logs, F)) { S.tot[r.id] = (S.tot[r.id] || 0) + r.sum; S.pal[r.id] = (S.pal[r.id] || 0) + r.words.length; }
    S.logs = Object.fromEntries(Object.entries(logs).map(([id, L]) => [id, pack(L, 300)])); this.todos({ t: 'cierra', ep: g.ep, logs: S.logs });
    if (g.i + 1 >= g.plan.length) { const ord = Object.keys(S.tot).map(id => ({ id, u: id })).sort((a, b) => S.tot[b.id] - S.tot[a.id]); S.co = VB.corona.sigue(S.co, ord, S.tot); this.ctx.waitUntil(this.apunta(ord).catch(e => console.error('sin apuntar', e.message))); } this.guarda(); this.mira();
  }
  async sigue() { const S = this.S, g = S.g; if (g.i + 1 < g.plan.length) return this.ronda(g); S.g = { ...g, ep: g.ep + 1, ph: 'end', i: g.i + 1, tot: S.tot, pal: S.pal, co: S.co }; this.guarda(); this.todos({ t: 'g', g: S.g, co: S.co }); this.mira(); }
  /* La partida terminada va a la base de datos. */
  async apunta(ord) {
    const S = this.S, g = S.g, id = alAzar(16), B = this.env.BD, v = Object.values(S.tot), cu = i => { const j = this.J.get(i) || (S.caidos[i] && S.caidos[i].a); return (j && j.cu) || null; };
    await B.batch([B.prepare('INSERT INTO partidas (id, fin, idioma, rapida, rondas, segundos, gente) VALUES (?,?,?,?,?,?,?)').bind(id, Date.now(), S.l, S.r ? 1 : 0, g.plan.length, Math.round((Date.now() - S.ini) / 1000), ord.length),
      ...ord.map((p, i) => B.prepare('INSERT INTO resultados (partida, silla, jugador, puntos, palabras, puesto) VALUES (?,?,?,?,?,?)').bind(id, i, cu(p.id), S.tot[p.id], S.pal[p.id] || 0, puesto(v, S.tot[p.id])))]);
  }
}
