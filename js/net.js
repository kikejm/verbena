/* Sala entre móviles. Todo viaja como estado de presencia (absoluto, nunca incrementos): quien llega tarde o pierde
   la conexión un momento se pone al día solo. Sin sala disponible, el juego sigue entero en solitario y pasando el móvil. */
{
  const clean = (v, n = 14) => String(v == null ? '' : v).replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, n);
  let room = null, tried = null;
  /* Banco de pruebas en local (?mock): varias pestañas hacen de móviles. */
  function mock() {
    const me = 'p' + Math.random().toString(36).slice(2, 10);
    return { join: async name => { addEventListener('pagehide', () => bc.postMessage({ me, bye: 1 })); const bc = new BroadcastChannel('vb-' + name), P = new Map([[me, {}]]); let cb = () => {}, seen = {};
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

  class Table {
    static async open(name) { if (!(await ready())) throw Error('sin sala'); const t = new Table(); t.code = name; t.r = await room.join('mesa-' + name.toLowerCase()); t.subs = new Set(); t.off = t.r.onPeers(() => t.subs.forEach(f => f()), () => { t.dead = true; t.subs.forEach(f => f()); }); return t; }
    set(o) { return this.r.presence(o).catch(() => {}); }
    /* Lista saneada: nada de lo que llega se usa sin pasar por aquí. */
    list() {
      const { CAST, IDS, ACC } = VB.cast;
      return this.r.peers().filter(p => p.kind !== 'agent' && p.presence && p.presence.n).map(p => { const q = p.presence; return { id: p.peer, me: !!p.sameTab, name: clean(q.n) || VB.di('Alguien'), char: CAST[q.c] ? q.c : IDS[0], acc: ACC[q.a] ? q.a : 'nada', at: Number(q.at) || 0, host: !!q.host, g: q.g && typeof q.g === 'object' ? q.g : null, ep: Number(q.ep) || 0, s: Math.max(0, Math.min(99999, Number(q.s) || 0)), done: Number(q.done) || 0, rd: Number(q.rd) || 0, log: typeof q.log === 'string' ? q.log : '' }; }).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)).slice(0, 8);
    }
    on(f) { this.subs.add(f); return () => this.subs.delete(f); }
    leave() { try { this.off(); this.r.leave(); } catch { /* ya fuera */ } this.subs.clear(); }
  }
  /* Palabras de la ronda en una cadena corta: palabra:camino:décimas:puntos */
  const pack = log => log.slice(-105).map(x => [x.w, x.path.map(i => i.toString(36)).join(''), Math.round(x.t * 10).toString(36), x.pts.toString(36)].join(':')).join(',');
  function unpack(s) { return s.split(',').filter(Boolean).slice(0, 110).map(e => { const [w, p, t, k] = e.split(':'); return { w: String(w).replace(/[^a-zñäöüç]/g, '').slice(0, 14), path: [...(p || '')].map(c => parseInt(c, 36)).filter(i => i >= 0 && i < 36), t: (parseInt(t, 36) || 0) / 10, pts: Math.min(6000, parseInt(k, 36) || 0) }; }).filter(x => x.w.length > 2 && VB.dict.has(x.w)); }
  VB.net = { ready, Table, code, pack, unpack, clean };
}
