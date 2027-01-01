/* Diccionario: descomprime el grafo de palabras y resuelve tableros. */
{
  const AL = 'abcdefghijklmnñopqrstuvwxyzäöüç';
  const CODE = {}; [...AL].forEach((c, i) => (CODE[c] = i));

  /* Descompresor DEFLATE mínimo: evita depender de APIs que faltan en móviles antiguos. */
  function inflate(src, size) {
    const out = new Uint8Array(size); let o = 0, p = 2, bit = 0, buf = 0;
    const bits = n => { while (bit < n) { buf |= src[p++] << bit; bit += 8; } const v = buf & ((1 << n) - 1); buf >>>= n; bit -= n; return v; };
    const table = lens => {
      const cnt = new Uint16Array(16), off = new Uint16Array(16), sym = new Uint16Array(lens.length);
      for (const l of lens) cnt[l]++; cnt[0] = 0;
      for (let i = 1; i < 16; i++) off[i] = off[i - 1] + cnt[i - 1];
      lens.forEach((l, i) => { if (l) sym[off[l]++] = i; });
      return { cnt, sym };
    };
    const read = t => { let code = 0, first = 0, idx = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = t.cnt[l]; if (code - c < first) return t.sym[idx + (code - first)]; idx += c; first = (first + c) << 1; code <<= 1; } throw Error('deflate'); };
    const LB = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], LE = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
    const DB = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], DE = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
    let last;
    do {
      last = bits(1); const type = bits(2);
      if (type === 0) { buf = bit = 0; const n = src[p] | src[p + 1] << 8; p += 4; out.set(src.subarray(p, p + n), o); p += n; o += n; continue; }
      let L, D;
      if (type === 1) { const l = []; for (let i = 0; i < 288; i++) l.push(i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8); L = table(l); D = table(Array(30).fill(5)); }
      else {
        const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, cl = Array(19).fill(0);
        [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15].slice(0, nc).forEach(i => (cl[i] = bits(3)));
        const C = table(cl), l = [];
        while (l.length < nl + nd) { const s = read(C); if (s < 16) l.push(s); else { const v = s === 16 ? l[l.length - 1] : 0; let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) l.push(v); } }
        L = table(l.slice(0, nl)); D = table(l.slice(nl));
      }
      for (;;) {
        const s = read(L);
        if (s < 256) out[o++] = s;
        else if (s === 256) break;
        else { let n = LB[s - 257] + bits(LE[s - 257]); const d = read(D), dist = DB[d] + bits(DE[d]); while (n--) { out[o] = out[o - dist]; o++; } }
      }
    } while (!last);
    return out;
  }

  let E = null, RANK = null, LONG = null, cur = ''; const ABIERTOS = {};
  function abre(l) {
    const d = VB.DIC[l], s = atob(d.z), z = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) z[i] = s.charCodeAt(i);
    const n = d.n, b = inflate(z, n * 4), e = new Uint32Array(n), rank = new Map();
    for (let i = 0; i < n; i++) e[i] = (b[i] | b[n + i] << 8 | b[2 * n + i] << 16 | b[3 * n + i] << 24) >>> 0;
    d.c.split(' ').forEach((w, i) => rank.set(w, i));
    ABIERTOS[l] = { e, rank, long: [...rank.keys()].filter((w, i) => w.length >= 7 && w.length <= 9 && i < 9000), bolsa: d.bolsa }; VB.DIC[l] = {};
  }
  /* Cambia a un idioma ya abierto, sin esperar: el servidor lleva a la vez salas en varios. */
  function pon(l) { const d = ABIERTOS[l]; if (!d) return false; if (l !== cur) { E = d.e; RANK = d.rank; LONG = d.long; cur = l; VB.board.reparto(l, d.bolsa); } return true; }
  /* Pone en juego el diccionario de un idioma; la primera vez lo carga. */
  async function use(l) {
    if (l === cur) return; if (!ABIERTOS[l]) { if (!VB.DIC || !VB.DIC[l]) await VB.idioma.script(`js/dic/${l}.js`); if (!ABIERTOS[l]) abre(l); }
    pon(l);
  }

  /* Devuelve la arista de una letra desde un nodo, o 0. */
  function edge(node, code) {
    if (!node) return 0;
    for (let i = node; ; i++) { const e = E[i]; if ((e & 31) === code) return e; if (e & 64) return 0; }
  }
  function has(word) {
    let n = 1, e = 0;
    for (const c of word) { e = edge(n, CODE[c]); if (!e) return false; n = e >>> 7; }
    return !!(e & 32);
  }

  /* Todas las palabras del tablero con uno de sus caminos. letters: array de 'a'..'qu'. */
  function solve(letters, nb, onlyCommon) {
    const found = new Map(), path = [];
    const codes = letters.map(l => [...l].map(c => CODE[c]));
    const used = new Uint8Array(letters.length), go = (i, node, w) => {
      let e = 0, n = node;
      for (const c of codes[i]) { e = edge(n, c); if (!e) return; n = e >>> 7; }
      const word = w + letters[i]; path.push(i); used[i] = 1;
      if ((e & 32) && word.length >= 3 && !found.has(word) && (!onlyCommon || RANK.has(word))) found.set(word, path.slice());
      if (n) for (const j of nb[i]) if (!used[j]) go(j, n, word);
      path.pop(); used[i] = 0;
    };
    for (let i = 0; i < letters.length; i++) go(i, 1, '');
    return found;
  }

  Object.assign(VB, { dict: { use, abre, pon, has, solve, rank: w => RANK.get(w), get long() { return LONG; }, get cur() { return cur; } } });
}
