/* Reglas: puntos, compás, los cinco puestos y los rivales. Sin dibujo: todo lo de aquí se puede probar en Node. */
{
  const { rng, clamp } = VB;
  /* Tres letras, un punto; cada letra de más, uno más. Las palabras únicas valen el doble (se decide en el recuento). */
  const base = n => Math.max(0, n - 2);

  const MODES = {
    plaza: { name: 'La plaza', sub: 'El juego de siempre', unique: true,
      how: ['Une letras vecinas y forma palabras de tres o más.', 'Tres letras dan un punto; cada letra de más, otro.', 'Si una palabra solo la ves tú, vale el doble.'] },
    traca: { name: 'La traca', sub: 'Las letras usadas revientan', compas: true,
      how: ['Los azulejos que usas explotan y caen letras nuevas.', 'Un petardo dentro de la palabra dobla los puntos y revienta a sus vecinas.', 'Encadena sin parar: el compás suma puntos extra.'] },
    banderines: { name: 'Banderines', sub: 'Conquista el tablero', shared: true, compas: true,
      how: ['Cada palabra pinta sus azulejos de tu color.', 'Para robar un azulejo necesitas una palabra igual o más larga que la que lo pintó.', 'Al acabar, cada azulejo tuyo vale dos puntos.'] },
    tombola: { name: 'La tómbola', sub: 'El azulejo premiado', unique: true, compas: true,
      how: ['Hay un azulejo premiado que cambia de sitio cada doce segundos.', 'Si tu palabra pasa por él, vale el triple.', 'Las palabras que solo ves tú valen el doble.'] },
    apagon: { name: 'El apagón', sub: 'Se ha ido la luz', unique: true, compas: true,
      how: ['Memoriza el tablero antes de que se apague.', 'Un farolillo se pasea y alumbra unas pocas letras.', 'Cada palabra deja encendidos sus azulejos.'] }
  };
  const LUCKY = 12, TILE = 2;

  /* Compás (solo en los puestos especiales): cada palabra lo sube, el tiempo lo baja. Suma 0, 1 o 2 puntos por palabra. */
  class Compas {
    constructor() { this.v = 0; }
    get level() { return this.v >= 66 ? 3 : this.v >= 33 ? 2 : 1; }
    tick(dt) { this.v = Math.max(0, this.v - dt * (this.level === 3 ? 6.5 : this.level === 2 ? 5 : 3.6)); }
    add(n) { this.v = Math.min(100, this.v + 13 + n * 3.5); }
  }

  /* Azulejo premiado en el segundo t: sale de la semilla, así coincide en todos los móviles. */
  function lucky(seed, t, n) { const k = Math.floor(t / LUCKY); let prev = -1, cur = -1; for (let i = 0; i <= k; i++) { const R = rng(seed + 977 * i); do cur = R.int(n); while (cur === prev); prev = cur; } return cur; }
  /* Zona que alumbra el farolillo errante. */
  function lantern(seed, t, G) { const a = t * 0.42 + (seed % 628) / 100; return { x: Math.cos(a) * Math.cos(a * 0.37) * (G.hw - 1.5), y: Math.sin(a * 1.31) * (G.hh - 1.2), r: 1.95 }; }

  /* Estado de tablero de un jugador durante la ronda. */
  class Field {
    constructor(mode, seed, opt = {}) {
      const b = VB.board.make(seed, { size: opt.size, dens: opt.dens, min: mode === 'banderines' ? 45 : mode === 'traca' ? 26 : 0 }), n = b.letters.length;
      this.mode = mode; this.seed = seed; this.letters = b.letters; this.words = b.words; this.star = b.star; this.G = VB.board.layout(n); this.first = b.letters.slice(); this.total = b.words.size;
      this.n = 0; this.by = {}; this.owner = Array(n).fill(null); this.lit = new Set(); this.bombs = new Set(); if (mode === 'traca') this.arm(rng(seed + 5));
    }
    arm(R) { while (this.bombs.size < 2) this.bombs.add(R.int(this.G.n)); }
    read(path) { return path.map(i => this.letters[i]).join(''); }
    used(who) { return this.by[who] || (this.by[who] = new Set()); }

    /* ¿Vale? Devuelve {ok, why, word, pts…} sin tocar nada. */
    judge(path, t, level, who) {
      const word = this.read(path), n = word.length;
      if (n < 3) return { ok: false, why: 'corta', word };
      if (this.used(who).has(word)) return { ok: false, why: 'repe', word };
      if (!VB.dict.has(word)) return { ok: false, why: 'no', word };
      let mult = 1, extra = ''; const bonus = MODES[this.mode].compas ? level - 1 : 0;
      if (this.mode === 'tombola' && path.includes(lucky(this.seed, t, this.G.n))) { mult = 3; extra = 'premio'; }
      if (this.mode === 'traca' && path.some(i => this.bombs.has(i))) { mult = 2; extra = 'petardo'; }
      return { ok: true, word, n, extra, bonus, pts: base(n) * mult + bonus };
    }
    /* Aplica la palabra. Devuelve lo que cambia para poder animarlo. */
    apply(path, word, who) {
      this.used(who).add(word); const out = { holes: [], won: [] };
      if (this.mode === 'traca') {
        const holes = new Set(path);
        for (const i of path) if (this.bombs.has(i)) { this.bombs.delete(i); this.G.side[i].forEach(j => holes.add(j)); }
        for (const i of holes) this.bombs.delete(i);
        const r = VB.board.refill(this.letters, [...holes], this.seed + 31 * ++this.n);
        this.letters = r.letters; this.words = r.words; this.arm(rng(this.seed + 57 * this.n)); out.holes = [...holes];
      }
      if (this.mode === 'banderines') out.won = this.claim(path, word.length, who);
      if (this.mode === 'apagon') path.forEach(i => this.lit.add(i));
      return out;
    }
    claim(path, n, who) {
      const won = [];
      for (const i of path) { const o = this.owner[i]; if (!o || o.n <= n || o.who === who) { if (!o || o.who !== who) won.push(i); this.owner[i] = { who, n: o && o.who === who ? Math.max(o.n, n) : n }; } }
      return won;
    }
    /* En sala, el tablero se rehace repitiendo las palabras de todos por orden de tiempo: cada móvil llega a lo mismo. */
    replay(logs) {
      const old = this.owner; this.owner = Array(this.G.n).fill(null); const all = [];
      for (const id in logs) for (const x of logs[id]) all.push([x.t, id, x]);
      all.sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)); for (const [, id, x] of all) this.claim(x.path.filter(i => i < this.G.n), x.w.length, id);
      return this.owner.map((o, i) => ((o && o.who) !== (old[i] && old[i].who) ? i : -1)).filter(i => i >= 0);
    }
    tiles(who) { return this.owner.filter(o => o && o.who === who).length; }
  }

  /* Tres niveles de rival. rank: hasta dónde llega su vocabulario; gap: segundos entre palabras. */
  const LEVELS = {
    suave: { name: 'Tranqui', rank: 2200, gap: [9, 17], long: 0.15 },
    media: { name: 'Con salsa', rank: 5200, gap: [6, 11.5], long: 0.35 },
    fuego: { name: 'A fuego', rank: 13000, gap: [3.4, 7], long: 0.6 }
  };
  class Bot {
    /* quirk: cada personaje juega a su manera (rapidez y gusto por las largas). */
    constructor(player, level, mode, seed, field, opt) {
      const L = LEVELS[level], q = VB.cast.CAST[player.char].quirk;
      this.p = player; this.R = rng(seed ^ VB.hash(player.id + player.char)); this.L = L; this.q = q; this.field = field || new Field(mode, seed, opt);
      this.seen = new Set(); this.c = new Compas(); this.last = 0; this.next = this.gap() * 0.7; this.rank = L.rank * (0.7 + this.R() * 0.6);
    }
    gap() { const [a, b] = this.L.gap; return (a + this.R() * (b - a)) * this.q.pace; }
    step(t, left) {
      if (t < this.next || left < 1.2) return null;
      this.c.tick(t - this.last); this.last = t; this.next = t + this.gap();
      const F = this.field, pool = [], L = lucky(F.seed, t, F.G.n);
      for (const [w, path] of F.words) {
        const r = VB.dict.rank(w); if (r > this.rank || this.seen.has(w)) continue;
        let s = 1 / (1 + Math.abs(w.length - (3.4 + this.L.long * 3 * this.q.long)) * 1.6) * (1.4 - r / this.rank);
        if (F.mode === 'banderines') s *= 0.2 + path.filter(i => { const o = F.owner[i]; return !o || (o.who !== this.p.id && o.n <= w.length); }).length;
        if (F.mode === 'tombola' && path.includes(L)) s *= 1 + this.L.long * 5;
        if (F.mode === 'traca' && path.some(i => F.bombs.has(i))) s *= 1.5;
        pool.push([w, path, s]);
      }
      if (!pool.length) return null;
      let k = this.R() * pool.reduce((s, x) => s + x[2], 0), pick = pool[0]; for (const x of pool) if ((k -= x[2]) <= 0) { pick = x; break; }
      const [w, path] = pick; this.seen.add(w); const j = F.judge(path, t, this.c.level, this.p.id); if (!j.ok) return null;
      this.c.add(w.length); return { w, path, pts: j.pts, t, ...F.apply(path, w, this.p.id) };
    }
  }

  /* Recuento de una ronda. logs: {id: [{w, pts, path, t}]} */
  function tally(mode, players, logs, field) {
    const count = {}; for (const p of players) for (const x of logs[p.id] || []) count[x.w] = (count[x.w] || 0) + 1;
    return players.map(p => {
      const words = (logs[p.id] || []).map(x => { const uni = !!MODES[mode].unique && players.length > 1 && count[x.w] === 1; return { ...x, uni, tot: x.pts * (uni ? 2 : 1) }; });
      const tiles = mode === 'banderines' && field ? field.tiles(p.id) : 0;
      return { id: p.id, words, tiles, sum: words.reduce((s, x) => s + x.tot, 0) + tiles * TILE };
    });
  }
  /* Guion del recuento: todas las palabras encontradas, de cortas a largas; en cada longitud, primero las compartidas. */
  function script(mode, res, letters) {
    const m = new Map(); for (const r of res) for (const x of r.words) { const e = m.get(x.w) || { w: x.w, path: x.path, who: [] }; e.who.push({ id: r.id, tot: x.tot, uni: x.uni }); m.set(x.w, e); }
    const rk = w => { const r = VB.dict.rank(w); return r === undefined ? 1e6 : r; };
    const list = [...m.values()].sort((a, b) => a.w.length - b.w.length || b.who.length - a.who.length || rk(a.w) - rk(b.w));
    const all = mode === 'traca' ? new Map() : VB.dict.solve(letters, VB.board.layout(letters.length).nb, true);
    let long = null; for (const [w, path] of all) if (!long || w.length > long.w.length || (w.length === long.w.length && !m.has(long.w) && (m.has(w) || rk(w) < rk(long.w)))) long = { w, path };
    for (const e of list) if (!long || e.w.length > long.w.length) long = { w: e.w, path: e.path };
    const total = new Set([...all.keys(), ...m.keys()]).size;
    return { list, total, long: long && { ...long, who: m.has(long.w) ? m.get(long.w).who.map(x => x.id) : [] }, missed: [...all].filter(([w]) => !m.has(w)).sort((a, b) => b[0].length - a[0].length || rk(a[0]) - rk(b[0])) };
  }

  /* Premios de fin de fiesta: a quien le toque, no siempre al que gana. */
  function awards(players, rounds) {
    const st = players.map(p => { const w = rounds.flatMap(r => (r.res.find(x => x.id === p.id) || { words: [] }).words), long = w.reduce((a, x) => (x.w.length > a.length ? x.w : a), ''), top = w.reduce((a, x) => (x.tot > a.tot ? x : a), { tot: 0, w: '' }); return { p, n: w.length, long, top, uni: w.filter(x => x.uni).length }; });
    const best = (f, ok) => { const s = st.slice().sort((a, b) => f(b) - f(a))[0]; return s && ok(s) ? s : null; }, out = []; let s;
    if ((s = best(x => x.long.length, x => x.long.length > 3))) out.push({ id: s.p.id, t: VB.di('Pico de oro'), d: VB.di('La palabra más larga: {0}', s.long) });
    if ((s = best(x => x.n, x => x.n > 2))) out.push({ id: s.p.id, t: VB.di('No calla ni debajo del agua'), d: VB.di('{0} palabras', s.n) });
    if ((s = best(x => x.uni, x => x.uni > 1))) out.push({ id: s.p.id, t: VB.di('Va por libre'), d: VB.di('{0} palabras únicas', s.uni) });
    if ((s = best(x => x.top.tot, x => x.top.tot > 2))) out.push({ id: s.p.id, t: VB.di('El pelotazo'), d: VB.di('{0}, {1} puntos de golpe', s.top.w, s.top.tot) });
    return out;
  }
  VB.rules = { base, MODES, LUCKY, TILE, Compas, lucky, lantern, Field, LEVELS, Bot, tally, script, awards, clamp };
}
