/* El «?» de la ficha de un nivel: el modo explicado paso a paso, con un tablero de verdad que juega solo,
   y al final qué hace falta para cada farolillo. Las palabras salen del diccionario del idioma, así que vale para todos. */
{
  const { h, wait, di, hash } = VB, U = VB.ui, R = VB.rules, YO = 'yo', EL = 'rival';

  /* ---------- el tablero de ejemplo ---------- */
  const resuelve = (l, G) => [...VB.dict.solve(l, G.nb, true)].sort((a, b) => VB.dict.rank(a[0]) - VB.dict.rank(b[0]));   /* las más corrientes, delante */
  const reves = (F, p) => p.map(i => F.letters[i]).reverse().join('');
  /* Las que al revés dicen otra cosa, primero las que se conocen por los dos lados. */
  const espejos = (F, T) => { const peor = ([w, p]) => Math.max(VB.dict.rank(w), VB.dict.rank(reves(F, p))); return T.filter(([w, p]) => reves(F, p) !== w && VB.dict.has(reves(F, p))).sort((a, b) => peor(a) - peor(b)); };
  const deLargo = (T, n, salvo = []) => T.filter(([w]) => !salvo.includes(w)).sort((a, b) => Math.abs(a[0].length - n) - Math.abs(b[0].length - n))[0] || T[0];
  /* El puente: dos palabras que, juntando sus piedras, llevan de la orilla izquierda a la derecha. */
  function cruce(F, T) {
    const llega = p => { const S = new Set(p), k = F.G.k, van = p.filter(i => !F.G.cells[i].c), visto = new Set(van); for (let q = 0; q < van.length; q++) for (const j of F.G.nb[van[q]]) if (S.has(j) && !visto.has(j)) { visto.add(j); van.push(j); } return van.some(i => F.G.cells[i].c === k - 1); };
    const L = T.filter(([w]) => w.length >= 3 && w.length <= 5);
    for (const a of L.filter(([, p]) => p.some(i => !F.G.cells[i].c) && !llega(p))) { const b = L.find(b => b[0] !== a[0] && !llega(b[1]) && llega([...a[1], ...b[1]])); if (b) return [a, b]; }
    return null;
  }
  /* El primer tablero que sirve para enseñar el modo. */
  function tablero(mode) {
    let F, T;
    for (let k = 0; k < 40; k++) {
      F = new R.Field(mode, hash(`demo:${mode}:${k}`), { size: 16 }); T = resuelve(F.letters, F.G); if (T.length < 15) continue;
      if (mode === 'puente') { const c = cruce(F, T); if (c) return { F, T, c }; } else if (mode === 'espejo') { const e = espejos(F, T)[0]; if (e) return { F, T, e }; } else return { F, T };
    }
    return { F, T };
  }

  /* Lo que hace cada paso. K: traza(camino), espera(ms), dice(texto, azulejo) y el tablero. Se repite hasta cambiar de paso. */
  const GUION = {
    plaza: [
      async K => { await K.traza(deLargo(K.T, 4)[1]); },
      async K => { for (const n of [3, 5]) { const [w, p] = deLargo(K.T, n); await K.traza(p); K.dice('+' + R.base(w.length)); await K.espera(700); } },
      async K => { const [w, p] = deLargo(K.T, 4); await K.traza(p); K.dice('×2 · +' + R.base(w.length) * 2); }
    ],
    traca: [
      async K => { const p = deLargo(K.T, 4)[1]; await K.traza(p); await K.espera(300); K.revienta(p); },
      async K => { const [w, p] = deLargo(K.T, 4); K.v.bombs = new Set([p[1]]); await K.espera(900); await K.traza(p); K.dice('×2', p[1]); await K.espera(300); K.revienta([...new Set([...p, ...K.F.G.side[p[1]]])]); },
      async K => { let visto = []; for (let k = 0; k < 3; k++) { const [w, p] = deLargo(K.T, 3, visto); visto.push(w); await K.traza(p, 110); K.dice('+' + (1 + k)); await K.espera(250); } }
    ],
    banderines: [
      async K => { const a = deLargo(K.T, 4), b = deLargo(K.T, 4, [a[0]]); for (const [, p] of [a, b]) { await K.traza(p); K.marca(p, YO); await K.espera(600); } },
      async K => { const [, p] = deLargo(K.T, 4); for (const q of [EL, YO, YO]) { await K.traza(p, 120); K.marca(p, q); await K.espera(500); } },
      async K => { const a = deLargo(K.T, 5); K.marca(a[1], YO); K.marca(deLargo(K.T, 4, [a[0]])[1], EL); await K.espera(900); for (let i = 0; i < 16; i++) if (K.v.owner[i] && K.v.owner[i].who === YO) { K.v.T[i].s.kick(5); K.dice('+3', i); await K.espera(260); } }
    ],
    tombola: [
      async K => { for (const i of [5, 10, 3, 12]) { K.v.lucky = i; K.v.T[i].s.kick(5); await K.espera(1100); } },
      async K => { const [w, p] = deLargo(K.T, 4), i = p[p.length - 1]; K.v.lucky = i; await K.espera(900); await K.traza(p); K.dice('×3 · +' + R.base(w.length) * 3, i); },
      async K => { K.v.lucky = 5; const [w, p] = deLargo(K.T.filter(x => !x[1].includes(5)), 4); await K.traza(p); K.dice('×2 · +' + R.base(w.length) * 2); }
    ],
    apagon: [
      async K => { K.v.mode = 'apagon'; K.v.lights = () => true; await K.espera(1800); K.v.lights = () => false; await K.espera(1400); },
      async K => { let t = 0; K.v.mode = 'apagon'; K.v.lights = i => { const c = K.F.G.cells[i], L = R.lantern(K.F.seed, t, K.F.G); return Math.hypot(c.x - L.x, c.y - L.y) < L.r; }; for (let k = 0; k < 60; k++) { t += 0.25; await K.espera(90); } },
      async K => { const S = new Set(); K.v.mode = 'apagon'; K.v.lights = i => S.has(i); await K.espera(600); let visto = []; for (let k = 0; k < 2; k++) { const [w, p] = deLargo(K.T, 4, visto); visto.push(w); await K.traza(p); p.forEach(i => S.add(i)); await K.espera(600); } }
    ],
    puente: [
      async K => { const [a] = K.c || [deLargo(K.T, 4)]; K.v.piedras = new Set(); await K.traza(a[1]); a[1].forEach(i => K.v.piedras.add(i)); },
      async K => { if (!K.c) return; K.v.piedras = new Set(); for (const [, p] of K.c) { await K.traza(p); p.forEach(i => K.v.piedras.add(i)); await K.espera(500); } const S = [...K.v.piedras]; S.forEach(i => K.v.T[i].s.kick(5)); K.dice('+' + K.F.G.k); },
      async K => { if (!K.c) return; K.v.piedras = new Set(K.c.flatMap(x => x[1])); await K.espera(900); K.v.piedras.forEach(i => K.v.T[i].s.kick(4)); K.v.piedras = new Set(); await K.espera(600); const [, p] = deLargo(K.T, 3); await K.traza(p); p.forEach(i => K.v.piedras.add(i)); }
    ],
    tranvia: [
      /* Con el dedo en otra fila se sigue trazando; en la del tranvía, se corta. */
      async K => { const [, p] = deLargo(K.T.filter(x => x[1].every(i => i < 4 || i >= 8)), 4) || deLargo(K.T, 4); for (let k = 1; k <= 2; k++) { K.v.show(p.slice(0, k)); await K.espera(260); } K.tranvia(1, 1); await K.espera(800); await K.traza(p, 210, 3); await K.espera(700); const q = deLargo(K.T.filter(x => x[1].some(i => i >= 8 && i < 12)), 4)[1]; K.v.show(q); await K.espera(600); K.tranvia(2, -1); },
      async K => { await K.espera(500); const T = K.v.T; T[7].st = 'gold'; await K.espera(700); K.tranvia(1, 1); T[7].st = 'norm'; T[4].st = 'gold'; await K.espera(1500); T[4].st = 'norm'; },
      async K => { await K.espera(400); K.tranvia(1, 1); await K.espera(900); const [w, p] = deLargo(resuelve(K.v.letters, K.F.G).filter(x => x[1].some(i => i >= 4 && i < 8)), 4) || deLargo(K.T, 4); await K.traza(p); K.dice('×2 · +' + R.base(w.length) * 2); }
    ],
    caretas: [
      async K => { const S = K.caretas(); await K.espera(900); const i = [...S][0]; for (let k = 0; k < 2; k++) { K.tiembla(i); await K.espera(700); } },
      async K => { const S = K.caretas(), [, p] = deLargo(resuelve(K.F.letters.map((l, i) => (S.has(i) ? '#' : l)), K.F.G).filter(x => x[1].some(i => K.F.G.side[i].some(j => S.has(j)))), 4) || deLargo(K.T, 4); await K.traza(p); const caen = [...new Set(p.flatMap(i => K.F.G.side[i].filter(j => S.has(j))))]; K.v.destapa(caen); caen.forEach(i => S.delete(i)); K.dice('+' + caen.length); },
      async K => { const S = K.caretas(); await K.espera(800); K.v.destapa([...S]); S.clear(); await K.espera(1200); K.F.disfraza(1).forEach(i => S.add(i)); K.v.destapa([], [...S]); await K.espera(800); }
    ],
    fuego: [
      async K => { const [, p] = deLargo(K.T, 4); for (const i of [p[1], p[2], K.F.G.side[p[2]][0]]) { K.prende(i); await K.espera(900); } },
      async K => { const [, p] = deLargo(K.T, 4); K.prende(p[1]); K.prende(p[2]); await K.espera(1100); await K.traza(p); K.v.fuego.arde.delete(p[1]); K.v.fuego.arde.delete(p[2]); K.dice('+2', p[1]); },
      async K => { K.prende(5); for (let k = 0; k <= 20; k++) { K.edad = k / 20; await K.espera(110); } K.v.fuego.arde.delete(5); K.v.fuego.carbon.add(5); K.tiembla(5); }
    ],
    espejo: [
      async K => { await K.traza(deLargo(K.T, 4)[1]); },
      async K => { const [w, p] = K.e || deLargo(K.T, 3); await K.traza(p); K.dice('×2 · ' + reves(K.F, p).toUpperCase()); await K.espera(900); await K.traza(p.slice().reverse()); },
      async K => { const L = espejos(K.F, K.T).slice(0, 3); for (const [, p] of L) { await K.traza(p, 130); K.dice('×2'); await K.espera(500); } }
    ]
  };

  /* Pone el tablero en marcha en «caja» y devuelve cómo cambiar de paso y cómo pararlo. */
  function monta(mode, caja) {
    const cv = h('canvas.demo-cv', { 'aria-hidden': 'true' }), marcas = h('div.demo-dice', { 'aria-hidden': 'true' }); caja.append(cv, marcas);
    const { F, T, c, e } = tablero(mode), base = F.letters.slice(), v = new VB.BoardView(cv, { bare: true }), yo = VB.screens.me.char; let turno = 0, fin = false;
    if (mode === 'caretas') VB.BoardView.cargaCaras();
    const limpia = () => {
      v.drop(); v.sinPista(); v.guia = null; v.owner = null; v.lucky = -1; v.piedras = v.bombs = v.fuego = v.tapas = v.lights = null; v.mode = 'plaza'; v.saltan = []; v.puestas = 0; F.letters = base.slice(); F.caras = {};
      v.set(base, false); v.T.forEach(t => { t.st = 'norm'; t.until = 0; t.fall = null; t.flip = 1; t.lit.to = t.lit.v = 1; }); marcas.replaceChildren(); v.firma = null; v.quieto = 0;
      if (mode === 'fuego') v.fuego = { arde: new Map(), carbon: new Set() };
    };
    const juega = async paso => {
      const mio = ++turno, vale = () => mio === turno && !fin && cv.isConnected, espera = async ms => { await wait(ms); if (!vale()) throw 0; };
      const K = {
        F, T, c, e, v, espera, edad: 0,
        async traza(p, ms = 210, desde = 1) { for (let k = desde; k <= p.length; k++) { v.show(p.slice(0, k)); await espera(ms); } await espera(ms); const q = p.slice(); v.drop(); v.mark(q, 'good', 0.8); await espera(450); },
        dice(t, i) { const [x, y] = i === undefined ? [v.cx, v.H - 26] : v.pos(i), el = h('b' + (i === undefined ? '.grande' : ''), { style: { left: x + 'px', top: y + 'px' } }, t); marcas.append(el); setTimeout(() => el.remove(), 1200); },
        revienta(p) { const r = VB.board.refill(F.letters, p, F.seed + 31); F.letters = r.letters; v.letters = r.letters.slice(); p.forEach((i, k) => { v.T[i].fall = { t: -k * 0.04, h: 1 }; }); if (v.bombs) v.bombs = null; },
        marca(p, q) { if (!v.owner) { v.owner = Array(16).fill(null); const C = VB.cast.CAST, otro = yo === 'faro' ? 'boti' : 'faro'; v.colorOf = w => C[w === YO ? yo : otro].color; K.marcas = Array.from({ length: 16 }, () => ({})); } for (const i of p) { const o = v.owner[i], m = K.marcas[i]; if (o && o.fijo) continue; m[q] = (m[q] || 0) + 1; if (o && o.who !== q && m[q] <= m[o.who]) { v.T[i].s.kick(3); continue; } v.owner[i] = { who: q, n: m[q], fijo: m[q] >= 3 }; v.T[i].s.kick(4); } },
        tranvia(fila, dir) { v.corre(R.corre(v.letters, F.G.k, { fila, dir }), { fila, dir }); },
        caretas() { v.tapas = new Set(F.disfraza(0)); return v.tapas; },
        /* como al tocar una letra que no vale, pero sin sonido ni vibración: aquí no toca nadie */
        tiembla(i) { v.T[i].x.kick(v.R * 9); },
        prende(i) { v.fuego.arde.set(i, 0); v.T[i].s.kick(7); }
      };
      v.edad = () => K.edad;
      try { for (;;) { limpia(); await espera(350); await GUION[mode][paso](K); await espera(2400); } } catch (x) { if (x) throw x; }
    };
    return { paso: juega, para() { turno++; }, fin() { fin = true; v.kill(); } };
  }

  /* modo, y «meta»: el contenido del último paso, el de los farolillos. */
  function abre(mode, meta) {
    const M = R.MODES[mode], N = M.how.length + 1; let i = 0, tv = null;
    const caja = h('div.demo'), fin = h('div.demo-meta'), txt = h('p.paso', { 'aria-live': 'polite' }), puntos = h('div.puntos', { 'aria-hidden': 'true' }, Array.from({ length: N }, () => h('i')));
    const atras = U.plain(di('Atrás'), () => va(i - 1)), sigue = U.plain('', () => (i < N - 1 ? va(i + 1) : s.end()));
    const s = U.sheet(di(M.name), caja, fin, txt, puntos, h('div.two', {}, atras, sigue));
    const va = k => {
      i = Math.max(0, Math.min(N - 1, k)); const ult = i === N - 1; atras.disabled = i === 0; sigue.textContent = di(ult ? 'Entendido' : 'Siguiente'); [...puntos.children].forEach((p, j) => p.classList.toggle('on', j === i));
      caja.hidden = ult; fin.hidden = !ult; txt.hidden = ult; if (ult) { fin.replaceChildren(...meta()); if (tv) tv.para(); return; }
      txt.textContent = di(M.how[i]); if (tv) tv.paso(i);
    };
    s.el.classList.add('ayudamodo'); s.el.addEventListener('pointerdown', e => { if (e.target === s.el) s.end(); });
    s.p.then(() => tv && tv.fin()); va(0); tv = monta(mode, caja); tv.paso(0); sigue.focus({ preventScroll: true });
    return s;
  }
  VB.demo = { abre };
}
