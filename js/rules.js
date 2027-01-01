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
      how: ['Estrena palabras: cada una deja una marca tuya en sus azulejos. Las que ya se han dicho valen la mitad y no marcan.', 'El azulejo es de quien más marcas lleva. Con tres se cierra y nadie lo roba.', 'Al acabar, cada azulejo tuyo vale tres puntos.'] },
    tombola: { name: 'La tómbola', sub: 'El azulejo premiado', unique: true, compas: true,
      how: ['Hay un azulejo premiado que cambia de sitio cada doce segundos.', 'Si tu palabra pasa por él, vale el triple.', 'Las palabras que solo ves tú valen el doble.'] },
    apagon: { name: 'El apagón', sub: 'Se ha ido la luz', unique: true, compas: true,
      how: ['Memoriza el tablero antes de que se apague.', 'Un farolillo se pasea y alumbra unas pocas letras.', 'Cada palabra deja encendidos sus azulejos.'] },
    puente: { name: 'El puente', sub: 'De orilla a orilla', unique: true, compas: true,
      how: ['Cada palabra deja piedra en sus azulejos.', 'Une las piedras de la orilla izquierda con la derecha y cruzas el puente: puntos extra.', 'El puente se vacía y a construir otro.'] },
    tranvia: { name: 'El tranvía', sub: 'Las filas no paran quietas', unique: true, compas: true,
      how: ['Cada pocos segundos pasa el tranvía y mueve una fila. Solo te corta la palabra si pisa esa fila.', 'La letra que sale por un lado entra por el otro.', 'La primera palabra después de cada tranvía vale el doble.'] },
    caretas: { name: 'Las caretas', sub: 'Letras disfrazadas', unique: true, compas: true,
      how: ['Algunas letras llevan careta y no se pueden usar.', 'Forma palabras a su lado y se la quitas: un punto por careta.', 'Cuando todas dan la cara, se disfrazan otras.'] },
    fuego: { name: 'El fuego', sub: 'Que no se queme el tablero', unique: true, compas: true,
      how: ['El fuego salta de un azulejo a otro.', 'Pasa una palabra por las letras que arden y las apagas: un punto por cada una.', 'La que arde demasiado se vuelve carbón y se pierde.'] },
    espejo: { name: 'El espejo', sub: 'Del derecho y del revés', unique: true, compas: true,
      how: ['Forma palabras como siempre.', 'Si al revés también es una palabra, vale el doble: «sal» y «las».', 'Cada tablero esconde unas cuantas.'] }
  };
  /* El tranvía: cada cuántos segundos pasa. La fila y el sentido salen de la semilla, así coinciden en todos los móviles. */
  const VIA = 10;
  /* Cada viaje mueve una fila distinta de la anterior. De las que puede, la que deja menos consonantes sin una vocal al lado; los empates los sortea la semilla. */
  function via(seed, n, letters, G, antes) {
    const V = []; for (let fila = 0; fila < G.k; fila++) if (fila !== antes) V.push({ fila, dir: -1 }, { fila, dir: 1 });
    let mejor = null, min = 1e9; for (const v of rng(seed + 6151 * n).shuffle(V)) { const s = VB.board.secas(corre(letters, G.k, v), G); if (s < min) { min = s; mejor = v; } } return mejor;
  }
  function corre(letters, k, v) { const L = letters.slice(); for (let c = 0; c < k; c++) L[v.fila * k + (c + v.dir + k) % k] = letters[v.fila * k + c]; return L; }
  /* El fuego: cuándo prende el primer azulejo, cada cuántos segundos salta a otro y cuánto aguanta una letra antes de hacerse carbón. */
  const LUMBRE = { sale: 4, cada: 6, dura: 15 }, NADA = new Set();
  /* El espejo: palabras corrientes del tablero que también se leen al revés. */
  const reves = (letters, path) => path.map(i => letters[i]).reverse().join('');
  const espejos = b => { let n = 0; for (const [, p] of b.words) if (VB.dict.has(reves(b.letters, p))) n++; return n; };
  /* El puente: cuántas palabras corrientes tocan la orilla más pobre; cero si con las de todo el tablero no hay paso de un lado al otro. */
  function orillas(b) {
    const { k, nb, cells } = VB.board.layout(b.letters.length), S = new Set(); let izq = 0, der = 0;
    for (const [, p] of b.words) { p.forEach(i => S.add(i)); if (p.some(i => !cells[i].c)) izq++; if (p.some(i => cells[i].c === k - 1)) der++; }
    const van = [...S].filter(i => !cells[i].c), visto = new Set(van); for (let q = 0; q < van.length; q++) for (const j of nb[van[q]]) if (S.has(j) && !visto.has(j)) { visto.add(j); van.push(j); }
    return van.some(i => cells[i].c === k - 1) ? Math.min(izq, der) : 0;
  }
  /* Tablero de cada modo. El puente busca uno que se pueda cruzar, con varias palabras en cada orilla. El espejo busca uno con bastantes palabras de ida y vuelta: prueba semillas en orden, así sale el mismo en todos los móviles. */
  const VISTOS = new Map();
  function tablero(mode, seed, opt) {
    /* En las salas con árbitro el tablero llega ya hecho (tab). «ciego»: sin buscar qué palabras esconde, que quien arbitra no lo necesita. */
    if (opt.tab) return { letters: opt.tab.slice(), words: opt.ciego ? new Map() : VB.dict.solve(opt.tab, VB.board.layout(opt.tab.length).nb, true), star: '' };
    const o = { size: opt.size, igual: opt.igual }; if (mode !== 'espejo' && mode !== 'puente') return VB.board.make(seed, o); const id = [mode, seed, o.size, o.igual, VB.dict.cur].join(); if (VISTOS.has(id)) return VISTOS.get(id); if (VISTOS.size > 7) VISTOS.clear(); const b = VB.board.make(seed, o), puente = mode === 'puente', cuenta = puente ? orillas : espejos; let mejor = b, n = cuenta(b); const quiere = puente ? 5 : Math.round(8 * Math.sqrt(b.letters.length / 16));
    for (let k = 1; k < (puente ? 40 : 10) && n < quiere; k++) { const c = VB.board.make(seed + 7393 * k, o), m = cuenta(c); if (m > n) { mejor = c; n = m; } } VISTOS.set(id, mejor); return mejor;
  }
  const LUCKY = 12, TILE = 3, CIERRE = 3;
  /* Banderines con más de dos: dos bandos iguales. Los sortea la semilla sobre una clave que es la misma en todos los móviles. Con impares falta uno. */
  const BANDO = ['#e0263a', '#2f55d4'], mitad = p => Math.ceil(p / 2);
  function bandos(ps, seed) { if (ps.length < 3) return null; const k = p => String(p.u || p.id), L = rng(seed ^ 0x6ba1).shuffle(ps.slice().sort((a, b) => (k(a) < k(b) ? -1 : 1))), B = {}; L.forEach((p, i) => (B[p.id] = i % 2)); return B; }

  /* Compás (solo en los puestos especiales): cada palabra lo sube, el tiempo lo baja. Suma 0, 1 o 2 puntos por palabra. */
  class Compas {
    constructor() { this.v = 0; }
    get level() { return this.v >= 66 ? 3 : this.v >= 33 ? 2 : 1; }
    /* Baja a un ritmo en cada tramo. Sale lo mismo cuadro a cuadro que de una vez: así el servidor llega al mismo nivel que el móvil. */
    tick(dt) { while (dt > 0 && this.v > 0) { const l = this.level, r = [3.6, 5, 6.5][l - 1], suelo = [0, 33, 66][l - 1], s = (this.v - suelo) / r; if (s >= dt) { this.v -= dt * r; return; } dt -= s; this.v = suelo ? suelo - 1e-9 : 0; } }
    add(n) { this.v = Math.min(100, this.v + 13 + n * 3.5); }
  }

  /* Azulejo premiado en el segundo t: sale de la semilla, así coincide en todos los móviles. */
  function lucky(seed, t, n) { const k = Math.floor(t / LUCKY); let prev = -1, cur = -1; for (let i = 0; i <= k; i++) { const R = rng(seed + 977 * i); do cur = R.int(n); while (cur === prev); prev = cur; } return cur; }
  /* Zona que alumbra el farolillo errante. */
  function lantern(seed, t, G) { const a = t * 0.42 + (seed % 628) / 100; return { x: Math.cos(a) * Math.cos(a * 0.37) * (G.hw - 1.5), y: Math.sin(a * 1.31) * (G.hh - 1.2), r: 1.95 }; }

  /* Estado de tablero de un jugador durante la ronda. */
  class Field {
    constructor(mode, seed, opt = {}) {
      const b = opt.puesto || tablero(mode, seed, opt), n = b.letters.length; this.min = opt.min || 3;
      this.mode = mode; this.seed = seed; this.ciego = !!opt.ciego; this.letters = b.letters; this.words = b.words; this.star = b.star; this.G = VB.board.layout(n); this.first = b.letters.slice(); this.total = b.words.size;
      this.n = 0; this.by = {}; this.limpia(); this.bando = opt.bando || null; this.lit = new Set(); this.piedras = {}; this.viaje = 0; this.cobrado = {}; this.caras = {}; this.lumbre = {}; this.sabe = {}; this.bombs = new Set(); if (mode === 'traca') this.arm(rng(seed + 5));
    }
    /* Banderines: de quién es cada azulejo, cuántas marcas lleva de cada lado y quién estrenó cada palabra. */
    limpia() { const n = this.G.n; this.owner = Array(n).fill(null); this.marcas = Array.from({ length: n }, () => ({})); this.dicha = new Map(); }
    /* El lado de cada cual: su bando o, en un duelo, su propia persona. */
    lado(who) { return this.bando && this.bando[who] !== undefined ? 'bando' + this.bando[who] : who; }
    arm(R) { while (this.bombs.size < 2) this.bombs.add(R.int(this.G.n)); }
    /* El tranvía: pone el tablero como toca en el segundo t. Devuelve las filas que se han movido desde la última vez. */
    mueve(t) {
      const L = [], k = this.G.k; if (this.mode !== 'tranvia') return L; while (this.viaje < Math.floor(t / VIA)) { const v = this.via = via(this.seed, ++this.viaje, this.letters, this.G, this.via && this.via.fila); this.letters = corre(this.letters, k, v); L.push(v); }
      if (L.length && !this.ciego) this.words = VB.dict.solve(this.letters, this.G.nb, true); return L;
    }
    /* El puente: las piedras de cada cual. Devuelve las que cierran el paso de la orilla izquierda a la derecha, o null. */
    piedra(path, who) {
      const S = this.piedras[who] || (this.piedras[who] = new Set()), { k, nb, cells } = this.G; path.forEach(i => S.add(i));
      const van = [...S].filter(i => !cells[i].c), visto = new Set(van); for (let q = 0; q < van.length; q++) for (const j of nb[van[q]]) if (S.has(j) && !visto.has(j)) { visto.add(j); van.push(j); }
      if (!van.some(i => cells[i].c === k - 1)) return null; const L = [...S]; S.clear(); return L;
    }
    /* Las caretas: qué azulejos van tapados para cada cual. Salen de la semilla y siempre dejan palabras a la vista y una vecina libre junto a cada careta. */
    careta(who) { return this.caras[who] || (this.caras[who] = { k: 0, on: this.disfraza(0) }); }
    disfraza(k) {
      const { n, side } = this.G, R = rng(this.seed + 4421 * k + 17); let mejor = NADA, m = -1;
      for (let q = 0; q < 6; q++) { const S = new Set(), cuantas = Math.round(n * 0.31) - (q > 3 ? 1 : 0); for (const i of R.shuffle([...Array(n).keys()])) { if (S.size >= cuantas) break; S.add(i); if ([...S].some(j => side[j].every(x => S.has(x)))) S.delete(i); } const v = VB.dict.solve(this.letters.map((l, i) => (S.has(i) ? '#' : l)), this.G.nb, true).size; if (v > m) { m = v; mejor = S; } if (v >= 8) break; }
      return new Set(mejor);
    }
    destapa(path, who) { const S = this.careta(who).on, L = new Set(); for (const i of path) for (const j of this.G.side[i]) if (S.has(j)) L.add(j); return [...L]; }
    /* El fuego: pone las llamas de cada cual como tocan en el segundo t. Devuelve lo que ha prendido y lo que se ha hecho carbón. */
    llama(who) { return this.lumbre[who] || (this.lumbre[who] = { arde: new Map(), carbon: new Set(), k: 0 }); }
    quema(who, t) {
      const F = this.llama(who), out = { prende: [], carbon: [] }, { n, nb, side } = this.G, tope = Math.floor(n / 4);
      for (;;) {
        const salta = LUMBRE.sale + F.k * LUMBRE.cada; let q = -1, tq = Infinity; for (const [i, t0] of F.arde) if (t0 + LUMBRE.dura < tq) { tq = t0 + LUMBRE.dura; q = i; } if (Math.min(salta, tq) > t) break;
        if (tq <= salta) { /* nunca se queman tantas que el tablero se quede sin palabras: esa letra sigue ardiendo */
          const queda = this.letters.map((l, i) => (F.carbon.has(i) || i === q ? '#' : l)); if (F.carbon.size < tope && VB.dict.solve(queda, nb, true).size >= 10) { F.arde.delete(q); F.carbon.add(q); out.carbon.push(q); } else F.arde.set(q, Infinity);
        } else {
          const R = rng(this.seed + 7919 * ++F.k), sana = i => !F.arde.has(i) && !F.carbon.has(i); if (F.arde.size >= tope + 1) continue;
          let C = [...new Set([...F.arde.keys()].flatMap(i => side[i]))].filter(sana); if (!C.length) C = [...Array(n).keys()].filter(sana); if (C.length) { const i = R.pick(C.sort((a, b) => a - b)); F.arde.set(i, salta); out.prende.push(i); }
        }
      }
      return out;
    }
    /* Azulejos que no se pueden usar ahora mismo, y las letras del tablero sin ellos. */
    vedadas(who) { return this.mode === 'caretas' ? this.careta(who).on : this.mode === 'fuego' ? this.llama(who).carbon : NADA; }
    libres(who) { const V = this.vedadas(who); return V.size ? this.letters.map((l, i) => (V.has(i) ? '#' : l)) : this.letters; }
    /* Palabras corrientes que cada cual tiene a su alcance. */
    alcance(who) { const V = this.vedadas(who); if (!V.size) return this.words; const k = [...V].join(), s = this.sabe[who]; return (s && s.k === k ? s : (this.sabe[who] = { k, w: VB.dict.solve(this.libres(who), this.G.nb, true) })).w; }
    read(path) { return path.map(i => this.letters[i]).join(''); }
    used(who) { return this.by[who] || (this.by[who] = new Set()); }

    /* ¿Vale? Devuelve {ok, why, word, pts…} sin tocar nada. */
    judge(path, t, level, who) {
      const word = this.read(path), n = word.length;
      if (n < this.min) return { ok: false, why: 'corta', word };
      if (this.used(who).has(word)) return { ok: false, why: 'repe', word };
      const V = this.vedadas(who); if (V.size && path.some(i => V.has(i))) return { ok: false, why: this.mode === 'fuego' ? 'carbon' : 'careta', word };
      if (!VB.dict.has(word)) return { ok: false, why: 'no', word };
      let mult = 1, extra = '', suma = 0, rev = ''; const bonus = MODES[this.mode].compas ? level - 1 : 0;
      if (this.mode === 'tombola' && path.includes(lucky(this.seed, t, this.G.n))) { mult = 3; extra = 'premio'; }
      if (this.mode === 'traca' && path.some(i => this.bombs.has(i))) { mult = 2; extra = 'petardo'; }
      if (this.mode === 'tranvia') { const k = Math.floor(t / VIA); if (k > 0 && this.cobrado[who] !== k) { mult = 2; extra = 'via'; } }
      if (this.mode === 'caretas' && (suma = this.destapa(path, who).length)) extra = 'careta';
      if (this.mode === 'fuego') { const A = this.llama(who).arde; if ((suma = path.filter(i => A.has(i)).length)) extra = 'agua'; }
      if (this.mode === 'espejo' && VB.dict.has(reves(this.letters, path))) { mult = 2; extra = 'espejo'; rev = reves(this.letters, path); }
      return { ok: true, word, n, extra, bonus, suma, rev, pts: base(n) * mult + bonus + suma };
    }
    /* Aplica la palabra. Devuelve lo que cambia para poder animarlo. */
    apply(path, word, who, t = 0) {
      this.used(who).add(word); const out = { holes: [], won: [] };
      if (this.mode === 'tranvia') this.cobrado[who] = Math.floor(t / VIA);
      if (this.mode === 'caretas') { const c = this.careta(who); out.caras = this.destapa(path, who); out.caras.forEach(i => c.on.delete(i)); if (!c.on.size) { c.on = this.disfraza(++c.k); out.nuevas = [...c.on]; } }
      if (this.mode === 'fuego') { const A = this.llama(who).arde; out.agua = path.filter(i => A.delete(i)); }
      if (this.mode === 'puente') { out.cruce = this.piedra(path, who); if (out.cruce) out.peaje = this.G.k; }
      if (this.mode === 'traca') {
        const holes = new Set(path);
        for (const i of path) if (this.bombs.has(i)) { this.bombs.delete(i); this.G.side[i].forEach(j => holes.add(j)); }
        for (const i of holes) this.bombs.delete(i);
        const r = VB.board.refill(this.letters, [...holes], this.seed + 31 * ++this.n);
        this.letters = r.letters; this.words = r.words; this.arm(rng(this.seed + 57 * this.n)); out.holes = [...holes];
      }
      if (this.mode === 'banderines') { out.rep = this.dicha.has(word); out.won = this.claim(path, word, who); }
      if (this.mode === 'apagon') path.forEach(i => this.lit.add(i));
      return out;
    }
    /* Solo marca quien estrena la palabra. Un azulejo cambia de manos cuando el otro lado lleva más marcas, y con CIERRE queda fijo. */
    claim(path, word, who) {
      const won = [], s = this.lado(who); if (this.dicha.has(word)) return won; this.dicha.set(word, who);
      for (const i of path) { const o = this.owner[i], m = this.marcas[i]; if (o && o.fijo) continue; m[s] = (m[s] || 0) + 1; if (o && o.who !== s && m[s] <= m[o.who]) continue; if (!o || o.who !== s) won.push(i); this.owner[i] = { who: s, n: m[s], fijo: m[s] >= CIERRE }; }
      return won;
    }
    /* En sala, el tablero se rehace repitiendo las palabras de todos por orden de tiempo: cada móvil llega a lo mismo. */
    replay(logs) {
      const old = this.owner; this.limpia(); const all = [];
      for (const id in logs) for (const x of logs[id]) all.push([x.t, id, x]);
      all.sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)); for (const [, id, x] of all) this.claim(x.path.filter(i => i < this.G.n), x.w, id);
      return this.owner.map((o, i) => ((o && o.who) !== (old[i] && old[i].who) ? i : -1)).filter(i => i >= 0);
    }
    tiles(who) { const s = this.lado(who); return this.owner.filter(o => o && o.who === s).length; }
  }

  /* Tres niveles de rival. rank: hasta dónde llega su vocabulario; gap: segundos entre palabras. */
  const LEVELS = {
    suave: { name: 'Tranqui', rank: 2200, gap: [9, 17], long: 0.15 },
    media: { name: 'Con salsa', rank: 5200, gap: [6, 11.5], long: 0.35 },
    fuego: { name: 'A fuego', rank: 13000, gap: [3.4, 7], long: 0.6 }
  };
  /* Rival a medio camino entre dos niveles: w = 0 es el primero; w = 1, el segundo. */
  function entre(a, b, w) { const A = LEVELS[a], B = LEVELS[b], l = (x, y) => x + (y - x) * w; return { rank: l(A.rank, B.rank), gap: [l(A.gap[0], B.gap[0]), l(A.gap[1], B.gap[1])], long: l(A.long, B.long) }; }
  class Bot {
    /* quirk: cada personaje juega a su manera (rapidez y gusto por las largas). */
    constructor(player, level, mode, seed, field, opt) {
      const L = typeof level === 'object' ? level : LEVELS[level], q = VB.cast.CAST[player.char].quirk;
      this.p = player; this.R = rng(seed ^ VB.hash(player.id + player.char)); this.L = L; this.q = q; this.field = field || new Field(mode, seed, opt);
      this.seen = new Set(); this.c = new Compas(); this.last = 0; this.next = this.gap() * 0.7; this.rank = L.rank * (0.7 + this.R() * 0.6);
    }
    gap() { const [a, b] = this.L.gap; return (a + this.R() * (b - a)) * this.q.pace; }
    /* El refuerzo de un bando en una sala: cada móvil lo calcula por su cuenta, así que va por su propio horario y no mira lo que hace el resto. */
    puntual(t, dur) { const q = this.next; if (t < q) return null; const r = this.step(q, dur - q); if (!r) { if (this.next === q) this.next = Infinity; return null; } r.t = +q.toFixed(1); return r; }
    step(t, left) {
      this.field.mueve(t); if (this.field.mode === 'fuego') this.field.quema(this.p.id, t); if (t < this.next || left < 1.2) return null;
      this.c.tick(t - this.last); this.last = t; this.next = t + this.gap();
      const F = this.field, pool = [], L = lucky(F.seed, t, F.G.n);
      for (const [w, path] of F.alcance(this.p.id)) {
        const r = VB.dict.rank(w); if (r > this.rank || this.seen.has(w)) continue;
        let s = 1 / (1 + Math.abs(w.length - (3.4 + this.L.long * 3 * this.q.long)) * 1.6) * (1.4 - r / this.rank);
        if (F.mode === 'banderines') s *= (0.2 + path.filter(i => !F.owner[i] || !F.owner[i].fijo).length) * (F.dicha.has(w) ? 0.05 : 1);
        if (F.mode === 'tombola' && path.includes(L)) s *= 1 + this.L.long * 5;
        if (F.mode === 'traca' && path.some(i => F.bombs.has(i))) s *= 1.5;
        if (F.mode === 'puente') s *= 1 + path.filter(i => !(F.piedras[this.p.id] && F.piedras[this.p.id].has(i))).length * 0.3;
        if (F.mode === 'caretas') s *= 1 + F.destapa(path, this.p.id).length * 0.3;
        if (F.mode === 'fuego') s *= 1 + path.filter(i => F.llama(this.p.id).arde.has(i)).length * 0.5;
        if (F.mode === 'espejo' && VB.dict.has(reves(F.letters, path))) s *= 1 + this.L.long;
        pool.push([w, path, s]);
      }
      if (!pool.length) return null;
      let k = this.R() * pool.reduce((s, x) => s + x[2], 0), pick = pool[0]; for (const x of pool) if ((k -= x[2]) <= 0) { pick = x; break; }
      const [w, path] = pick; this.seen.add(w); const j = F.judge(path, t, this.c.level, this.p.id); if (!j.ok) return null;
      this.c.add(w.length); const a = F.apply(path, w, this.p.id, t); return { w, path, pts: j.pts + (a.peaje || 0), t, ...a };
    }
  }

  /* Recuento de una ronda. logs: {id: [{w, pts, path, t}]} */
  function tally(mode, players, logs, field) {
    const count = {}; for (const p of players) for (const x of logs[p.id] || []) count[x.w] = (count[x.w] || 0) + 1;
    return players.map(p => {
      const words = (logs[p.id] || []).map(x => { const uni = !!MODES[mode].unique && players.length > 1 && count[x.w] === 1; const rep = mode === 'banderines' && !!field && field.dicha.get(x.w) !== p.id; return { ...x, uni, tot: rep ? mitad(x.pts) : x.pts * (uni ? 2 : 1) }; });
      const tiles = mode === 'banderines' && field ? field.tiles(p.id) : 0;
      return { id: p.id, words, tiles, sum: words.reduce((s, x) => s + x.tot, 0) + tiles * TILE };
    });
  }
  /* Puesto de quien tiene v puntos: los empatados comparten número y el siguiente es el que viene detrás (1, 1, 2). */
  const puesto = (todos, v) => 1 + new Set(todos.filter(x => x > v)).size;
  /* Guion del recuento: todas las palabras encontradas, primero las compartidas y luego las de uno solo, de cortas a largas. */
  function script(mode, res, letters) {
    const m = new Map(); for (const r of res) for (const x of r.words) { const e = m.get(x.w) || { w: x.w, path: x.path, who: [] }; e.who.push({ id: r.id, tot: x.tot, uni: x.uni }); m.set(x.w, e); }
    const rk = w => { const r = VB.dict.rank(w); return r === undefined ? 1e6 : r; };
    const list = [...m.values()].sort((a, b) => (b.who.length > 1) - (a.who.length > 1) || a.w.length - b.w.length || b.who.length - a.who.length || rk(a.w) - rk(b.w));
    const all = mode === 'traca' || mode === 'tranvia' ? new Map() : VB.dict.solve(letters, VB.board.layout(letters.length).nb, true);
    let long = null; for (const [w, path] of all) if (!long || w.length > long.w.length || (w.length === long.w.length && !m.has(long.w) && (m.has(w) || rk(w) < rk(long.w)))) long = { w, path };
    for (const e of list) if (!long || e.w.length > long.w.length) long = { w: e.w, path: e.path };
    const total = new Set([...all.keys(), ...m.keys()]).size;
    return { list, total, junt: list.filter(e => e.who.length > 1).length, long: long && { ...long, who: m.has(long.w) ? m.get(long.w).who.map(x => x.id) : [] }, missed: [...all].filter(([w]) => !m.has(w)).sort((a, b) => b[0].length - a[0].length || rk(a[0]) - rk(b[0])) };
  }

  /* Palabras de la ronda en una cadena corta: palabra:camino:décimas:puntos */
  const pack = (log, tope = 105) => log.slice(-tope).map(x => [x.w, x.path.map(i => i.toString(36)).join(''), Math.round(x.t * 10).toString(36), x.pts.toString(36)].join(':')).join(',');
  function unpack(s, tope = 110) { return s.split(',').filter(Boolean).slice(0, tope).map(e => { const [w, p, t, k] = e.split(':'); return { w: String(w).replace(/[^a-zñäöüç]/g, '').slice(0, 14), path: [...(p || '')].map(c => parseInt(c, 36)).filter(i => i >= 0 && i < 36), t: (parseInt(t, 36) || 0) / 10, pts: Math.min(6000, parseInt(k, 36) || 0) }; }).filter(x => x.w.length > 2 && VB.dict.has(x.w)); }

  VB.rules = { pack, unpack, base, MODES, LUMBRE, VIA, via, corre, LUCKY, TILE, BANDO, bandos, mitad, Compas, lucky, lantern, tablero, Field, LEVELS, entre, Bot, tally, puesto, script, clamp };
}
