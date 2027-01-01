/* Tableros cuadriculados de azulejos: 4×4, 5×5 o 6×6. Cada azulejo toca a sus ocho vecinos, diagonales incluidas. */
{
  const PASO = 1.74, CACHE = {};
  function layout(n) {
    if (CACHE[n]) return CACHE[n]; const k = Math.round(Math.sqrt(n)), cells = [];
    for (let r = 0; r < k; r++) for (let c = 0; c < k; c++) cells.push({ x: (c - (k - 1) / 2) * PASO, y: (r - (k - 1) / 2) * PASO, r, c });
    const near = f => cells.map((a, i) => cells.map((_, j) => j).filter(j => j !== i && f(Math.abs(a.r - cells[j].r), Math.abs(a.c - cells[j].c))));
    return (CACHE[n] = { n, k, cells, nb: near((y, x) => y < 2 && x < 2), side: near((y, x) => y + x === 1), hw: k * PASO / 2, hh: k * PASO / 2, mid: (n - (k % 2 ? 1 : k)) / 2 });
  }
  const SIZES = [16, 25, 36];

  /* Reparto propio, ajustado sobre partidas simuladas. */
  const BAG_ES = Object.entries({ a: 13, e: 12, o: 9, i: 7, u: 4, s: 7, r: 8, n: 7, l: 6, t: 5, d: 5, c: 5, m: 4, p: 3.5, b: 2.4, g: 1.8, v: 1.6, h: 1.3, f: 1.2, z: 1.1, j: 1, 'ñ': 0.7, y: 0.7, qu: 0.6, x: 0.15 });
  /* Bolsa dura: más consonantes raras, para los tableros con pocas palabras. */
  const HARD_ES = Object.entries({ a: 7, e: 6, o: 6, i: 5, u: 5, s: 2, r: 4, n: 4, l: 4, t: 4, d: 4, c: 5, m: 4, p: 5, b: 5, g: 5, v: 4, h: 4, f: 4, z: 4, j: 4, 'ñ': 2, y: 2, qu: 1.5, x: 1 });
  const draw = (R, bag) => { let t = R() * bag.reduce((s, x) => s + x[1], 0); for (const [l, w] of bag) if ((t -= w) < 0) return l; return 'a'; };
  const isV = l => 'aeiouäöü'.includes(l);
  /* Los demás idiomas salen de contar sus palabras corrientes: aquí se equilibran las vocales y se aplana la bolsa dura. */
  const mezcla = q => BAG_ES.map(([l, w]) => [l, w + (HARD_ES.find(x => x[0] === l)[1] - w) * q]), ESCALA_ES = [BAG_ES, mezcla(0.5), HARD_ES, mezcla(1.35).map(([l, w]) => [l, Math.max(0.3, w)])];
  let BAG = BAG_ES, HARD = HARD_ES, ESCALA = ESCALA_ES; const VOCAL = { en: 0.42, fr: 0.44, de: 0.42, it: 0.46, pt: 0.46, ca: 0.45 };
  function reparto(l, bolsa) {
    if (l === 'es') { BAG = BAG_ES; HARD = HARD_ES; ESCALA = ESCALA_ES; return; }
    const pesa = (p, voc) => { const L = Object.entries(bolsa).filter(x => x[1] > 0.12 || x[0] === 'qu').map(([k, v]) => [k, Math.max(v, 0.25) ** p]), t = f => L.reduce((s, x) => s + (f(x[0]) ? x[1] : 0), 0), v = t(isV), c = t(k => !isV(k)); return L.map(([k, w]) => [k, isV(k) ? w / v * voc * 100 : w / c * (1 - voc) * 100]); };
    BAG = pesa(1, VOCAL[l] || 0.44); HARD = pesa(0.45, 0.3); ESCALA = [BAG, pesa(0.75, 0.37), HARD, pesa(0.25, 0.24), pesa(0.1, 0.19)];
  }
  const split = w => w.replace(/qu/g, 'Q').split('').map(c => (c === 'Q' ? 'qu' : c));

  function plant(R, word, G) {
    const L = split(word), g = Array(G.n).fill(null); if (L.includes('q')) return null;
    const go = (i, k) => { g[i] = L[k]; if (k === L.length - 1) return true; for (const j of R.shuffle(G.nb[i])) if (!g[j] && go(j, k + 1)) return true; g[i] = null; return false; };
    return go(R.int(G.n), 0) ? g : null;
  }
  function fill(R, g, G, bag = BAG) {
    const fijas = new Set([...g.keys()].filter(i => g[i])); g = g.slice(); const hard = ESCALA.indexOf(bag) > 0;
    for (const i of R.shuffle([...g.keys()].filter(i => !g[i]))) {
      const near = G.nb[i].filter(j => g[j]), v = near.filter(j => isV(g[j])).length; let l, n = 0;
      do { l = draw(R, bag); n++; } while (n < 8 && ((!hard && near.length > 1 && v === 0 && !isV(l)) || (v >= near.length * 0.6 && near.length > 1 && isV(l)) || (l.length > 1 && g.includes('qu'))));
      g[i] = l;
    }
    return riega(R, g, G, bag, fijas);
  }
  /* Ninguna consonante se queda sin una vocal al lado y ninguna esquina del tablero sin las suyas. Cada vocal que falta se trae de donde sobra; si no sobra,
     entra una nueva en el sitio de una consonante. Las fichas que ya estaban puestas no se tocan. */
  function esquinas(G) { const m = (G.k - 1) / 2; return G.esq || (G.esq = [0, 1, 2, 3].map(z => [...G.cells.keys()].filter(i => { const { r, c } = G.cells[i]; return (z > 1 ? r >= m : r <= m) && (z % 2 ? c >= m : c <= m); }))); }
  const secas = (g, G) => { let n = 0; for (let i = 0; i < G.n; i++) if (!isV(g[i]) && !G.nb[i].some(j => isV(g[j]))) n++; return n; };
  function riega(R, g, G, bag, fijas) {
    const E = esquinas(G), pide = G.k > 4 ? 2 : 1, voc = bag.filter(x => isV(x[0])), cerca = i => G.nb[i].filter(j => isV(g[j])).length, hay = e => e.filter(i => isV(g[i])).length, libres = R.shuffle([...g.keys()].filter(i => !fijas.has(i)));
    for (let v = 0; v < g.length; v++) {
      const sed = new Set([...g.keys()].filter(i => !isV(g[i]) && !cerca(i))), flojas = E.filter(e => hay(e) < pide); if (!sed.size && !flojas.length) break;
      let a = -1, mas = 0; for (const i of libres) if (!isV(g[i])) { const s = (sed.has(i) ? 1 : 0) + G.nb[i].filter(j => sed.has(j)).length + 3 * flojas.filter(e => e.includes(i)).length - cerca(i) / 9; if (s > mas) { mas = s; a = i; } } if (a < 0) break;
      const b = libres.find(i => isV(g[i]) && cerca(i) && G.nb[i].every(j => isV(g[j]) || cerca(j) > 1) && E.every(e => !e.includes(i) || hay(e) > pide));
      if (b === undefined) g[a] = draw(R, voc); else [g[a], g[b]] = [g[b], g[a]];
    }
    return g;
  }
  /* Lo cojo que está un tablero: palabras que le faltan a cada esquina para llegar a su parte y fichas de más que no entran en ninguna. Cero, bien repartido. */
  const PARTE = 0.18, MUERTAS = 0.2;
  function cojo(words, G) {
    const E = esquinas(G), q = [0, 0, 0, 0], vivas = new Set(), pide = Math.round(words.size * PARTE);
    for (const p of words.values()) { p.forEach(i => vivas.add(i)); E.forEach((e, k) => { if (p.some(i => e.includes(i))) q[k]++; }); }
    return q.reduce((s, n) => s + Math.max(0, pide - n), 0) + Math.max(0, G.n - vivas.size - Math.round(G.n * MUERTAS));
  }

  /* Cuántas palabras comunes esconde el tablero. Lo sortea la semilla con una campana estirada hacia arriba (log-normal):
     en 4×4 lo más probable es de 20 a 30, y pasar de 40 es tan raro como quedarse por debajo de 20 (un 15 % cada cosa).
     En los tableros grandes crece con el lado. */
  const DENS = { media: Math.sqrt(19.5 * 39.5), sd: 0.34, lo: 10, hi: 70 };
  function cuantas(seed, size) {
    const D = DENS, k = (size / 16) ** 0.85, R = VB.rng(seed ^ 0x51ab); let n;
    do n = Math.round(D.media * Math.exp(D.sd * Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R())) * k); while (n < D.lo * k || n > D.hi * k); return n;
  }

  /* «igual»: el mismo reparto que en 4×4 sea cual sea el tamaño (los niveles del camino). */
  function make(seed, { size = 16, igual = false } = {}) {
    const R = VB.rng(seed), G = layout(size), quiere = cuantas(seed, igual ? 16 : size), margen = Math.max(1, Math.round(quiere * 0.06)), lo = quiere - margen, hi = quiere + margen; let best = null, b = lo < 28 * Math.sqrt(size / 16) ? 2 : 0, sobra = 0, buenos = 0;
    for (let k = 0; k < 70; k++) {
      const star = R.pick(VB.dict.long), g0 = plant(R, star, G); if (!g0) continue;
      const letters = fill(R, g0, G, ESCALA[b]), words = VB.dict.solve(letters, G.nb, true), n = words.size, off = n < lo ? lo - n : n > hi ? n - hi : 0;
      const mal = cojo(words, G), nota = off * 3 + mal; if (!best || nota < best.nota) best = { letters, words, star, off, nota }; if (!nota || (!off && ++buenos > 5)) break; if (!off) continue;
      sobra += n > hi ? 1 : -1; if (Math.abs(sobra) > (size > 16 ? 2 : 5)) { b = VB.clamp(b + Math.sign(sobra), 0, ESCALA.length - 1); sobra = 0; }
    }
    return best;
  }
  /* Tablero de entrenamiento: n palabras justas de «min» letras o más, contando todas las que el juego acepta. Se parte de letras al azar y se van
     cambiando o permutando fichas hasta que el total cuadra; entre los que cuadran gana el que lleva menos palabras raras y menos consonantes sin una vocal al lado. Las vueltas son fijas (no van por
     reloj) para que un nivel sea el mismo en todos los móviles, y se cede el paso en cada una para poder animar mientras tanto. */
  function* justo(seed, { size = 16, min = 3, n = 20 } = {}) {
    const R = VB.rng(seed), G = layout(size), ficha = () => draw(R, BAG);
    const mide = letters => { let total = 0, raras = 0; for (const w of VB.dict.solve(letters, G.nb, false).keys()) if (w.length >= min) { total++; if (VB.dict.rank(w) === undefined) raras++; } raras += secas(letters, G) * 12; return { letters, total, nota: Math.abs(total - n) * 3 + raras, off: Math.abs(total - n), raras }; };
    let best = null, cur = null, quieto = 0;
    for (let k = 0; k < 1200 || (best.off && k < 8000); k++) {
      if (!cur || quieto > 250) { cur = mide(Array.from({ length: size }, ficha)); quieto = 0; } else {
        const L = cur.letters.slice(), i = R.int(size); if (R() < 0.6) L[i] = ficha(); else { const j = R.int(size); [L[i], L[j]] = [L[j], L[i]]; }
        const e = mide(L); quieto = e.nota < cur.nota ? 0 : quieto + 1; if (e.nota <= cur.nota) cur = e;
      }
      if (!best || cur.off < best.off || (cur.off === best.off && cur.raras < best.raras)) best = cur;
      yield;
    }
    return { letters: best.letters, palabras: [...VB.dict.solve(best.letters, G.nb, false).keys()].filter(w => w.length >= min) };
  }
  /* Rellena huecos (la traca) sin dejar nunca un tablero muerto. */
  function refill(letters, holes, seed) {
    const R = VB.rng(seed), G = layout(letters.length), min = 20, g = letters.map((l, i) => (holes.includes(i) ? null : l)); let best = null;
    for (let k = 0; k < 8; k++) { const l = fill(R, g, G), words = VB.dict.solve(l, G.nb, true); if (!best || words.size > best.words.size) best = { letters: l, words }; if (words.size >= min) break; }
    return best;
  }
  /* Camino para una palabra tecleada. */
  function trace(letters, word) {
    const { nb } = layout(letters.length);
    const go = (i, rest, used) => { if (!rest.startsWith(letters[i])) return null; const r = rest.slice(letters[i].length); if (!r) return [i]; for (const j of nb[i]) if (!used.includes(j)) { const p = go(j, r, [...used, j]); if (p) return [i, ...p]; } return null; };
    for (let i = 0; i < letters.length; i++) { const p = go(i, word, [i]); if (p) return p; } return null;
  }
  VB.board = { reparto, cuantas, layout, SIZES, DENS, make, justo, refill, trace, secas, isV };
}
