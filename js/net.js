/* Mesas y cola, sin saber quién las transporta (eso es js/sala.js). Las pantallas solo tratan con Table y cola().
   Todo viaja como estado de presencia (absoluto, nunca incrementos): quien llega tarde o pierde
   la conexión un momento se pone al día solo. Sin sala disponible, el juego sigue entero en solitario y pasando el móvil. */
{
  const clean = (v, n = 14) => String(v == null ? '' : v).replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, n);
  let room = null, tried = null;
  /* Sube cuando cambia cómo se reparten los tableros: la misma semilla daría otro tablero, así que no deben coincidir en mesa ni en cola. */
  const GEN = 2;
  /* Banco de pruebas en local (?mock): varias pestañas hacen de móviles. */
  function mock() {
    return { join: async name => { const me = 'p' + Math.random().toString(36).slice(2, 10); addEventListener('pagehide', () => { try { bc.postMessage({ me, bye: 1 }); } catch {} }); const bc = new BroadcastChannel('vb-' + name), P = new Map([[me, {}]]); let cb = () => {}, seen = {};
      const say = () => bc.postMessage({ me, p: P.get(me) }); const fire = () => cb();
      bc.onmessage = e => { const m = e.data; if (m.bye) P.delete(m.me); else { if (!P.has(m.me)) setTimeout(say, 5); P.set(m.me, m.p); seen[m.me] = 1; } fire(); };
      const mk = () => [...P].map(([peer, presence]) => ({ peer, presence, isMe: peer === me, sameTab: peer === me, kind: 'viewer' }));
      return { presence: async x => { const o = { ...P.get(me), ...x }; for (const k in o) if (o[k] === null) delete o[k]; P.set(me, o); say(); fire(); }, peers: mk, onPeers: f => { cb = f; setTimeout(f, 0); return () => { cb = () => {}; }; }, leave: async () => { bc.postMessage({ me, bye: 1 }); bc.close(); } }; } };
  }
  function ready() {
    return tried || (tried = (async () => {
      if (/[?&]mock/.test(location.search)) return (room = mock());
      try { const c = window.claude; if (c && c.use) return (room = await c.use('room')); } catch { return null; }
      return !window.claude && VB.sala.disponible() ? (room = VB.sala) : null;
    })());
  }
  const code = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTUVZ'[Math.floor(Math.random() * 20)]).join('');

  /* «v»: la versión del juego. «u»: distingue a este móvil dentro de una sala (cambia de una sala a otra), para
     reconocer a quien sale y vuelve. */
  const yo = sala => ({ v: VB.config.version, u: VB.hash(((VB.screens && VB.screens.me.uid) || '') + sala.toUpperCase()).toString(36) });
  class Table {
    static async open(name) { if (!(await ready())) throw Error('sin sala'); const t = new Table(); t.code = name; t.r = await room.join(`mesa${GEN}-${name.toLowerCase()}`); await t.set(yo(name)); t.subs = new Set(); t.off = t.r.onPeers(() => t.subs.forEach(f => f()), () => { t.dead = true; t.subs.forEach(f => f()); }); vivas.add(t); return t; }
    set(o) { return this.r.presence(o).catch(() => {}); }
    /* Lista saneada: nada de lo que llega se usa sin pasar por aquí. */
    list(tope = 8) {
      const { CAST, IDS, ACC } = VB.cast;
      const todos = this.r.peers().filter(p => p.kind !== 'agent' && p.presence && p.presence.n).map(p => { const q = p.presence; return { id: p.peer, me: !!p.sameTab, name: clean(q.n) || VB.di('Alguien'), char: CAST[q.c] ? q.c : IDS[0], acc: ACC[q.a] ? q.a : 'nada', marco: VB.premios.COSAS.marco[q.m] ? q.m : '', at: Number(q.at) || 0, host: !!q.host, g: q.g && typeof q.g === 'object' ? q.g : null, ep: Number(q.ep) || 0, s: Math.max(0, Math.min(99999, Number(q.s) || 0)), done: Number(q.done) || 0, rd: Number(q.rd) || 0, log: typeof q.log === 'string' ? q.log : '', u: typeof q.u === 'string' ? q.u.slice(0, 16) : '', v: Number(q.v) || 0, en: !!q.en, aus: !!q.aus, pide: !!q.host, ra: Math.max(0, Math.min(3, Number(q.ra) | 0)), va: q.host && q.g ? Number(q.g.ep) || 0 : -1, tr: Array.isArray(q.tr) && typeof q.tr[2] === 'string' && VB.trampas.IDS.includes(q.tr[2]) ? [Number(q.tr[0]) || 0, Number(q.tr[1]) || 0, q.tr[2]] : null }; });
      /* Un móvil ocupa un solo sitio: si aún queda su rastro de antes, vale la entrada más reciente. */
      const sitio = {}; for (const p of todos) { const a = sitio[p.u]; if (p.u && (!a || p.me || (!a.me && p.at > a.at))) sitio[p.u] = p; }
      const L = todos.filter(p => !p.u || sitio[p.u] === p).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
      /* La sala la lleva una sola persona: quien va más adelantado en la partida y, a igualdad, quien llegó antes. */
      L.forEach(p => { const q = this.r.peers().find(x => x.peer === p.id); p.co = VB.corona.limpia(q && q.presence.co); });
      const jefe = L.filter(p => p.host).sort((a, b) => a.aus - b.aus || b.va - a.va)[0]; L.forEach(p => (p.host = p === jefe));
      return L.slice(0, tope);
    }
    on(f) { this.subs.add(f); return () => this.subs.delete(f); }
    leave() { vivas.delete(this); try { this.off(); this.r.leave(); } catch { /* ya fuera */ } this.subs.clear(); }
  }
  /* Cola de la partida rápida: caben más personas y cada ficha puede llevar la mesa que propone. */
  class Cola extends Table {
    list() { return super.list(40).filter(p => p.me || !p.aus).map(p => { const m = (this.r.peers().find(q => q.peer === p.id) || { presence: {} }).presence.mesa; return { ...p, mesa: m && /^q[a-z]{8}$/.test(m.c) && Array.isArray(m.ids) ? { c: m.c, ids: m.ids.slice(0, 4).map(String) } : null }; }); }
  }
  async function cola(lang) { if (!(await ready())) throw Error('sin sala'); const t = new Cola(); t.r = await room.join(`cola${GEN}-${lang}`, 60); t.subs = new Set(); t.off = t.r.onPeers(() => {}, () => { t.dead = true; }); vivas.add(t); return t; }
  /* El juego pasa a segundo plano o vuelve: se avisa a las salas abiertas. */
  const vivas = new Set(), fondo = si => vivas.forEach(t => t.set({ aus: si ? 1 : null }));
  document.addEventListener('visibilitychange', () => fondo(document.hidden));
  /* Palabras de la ronda en una cadena corta: palabra:camino:décimas:puntos */
  const pack = log => log.slice(-105).map(x => [x.w, x.path.map(i => i.toString(36)).join(''), Math.round(x.t * 10).toString(36), x.pts.toString(36)].join(':')).join(',');
  function unpack(s) { return s.split(',').filter(Boolean).slice(0, 110).map(e => { const [w, p, t, k] = e.split(':'); return { w: String(w).replace(/[^a-zñäöüç]/g, '').slice(0, 14), path: [...(p || '')].map(c => parseInt(c, 36)).filter(i => i >= 0 && i < 36), t: (parseInt(t, 36) || 0) / 10, pts: Math.min(6000, parseInt(k, 36) || 0) }; }).filter(x => x.w.length > 2 && VB.dict.has(x.w)); }
  VB.net = { ready, fondo, Table, cola, code, pack, unpack, clean };
}
