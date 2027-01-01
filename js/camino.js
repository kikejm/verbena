/* El camino: doce pueblos de diez niveles que se suben de abajo arriba. Cada nivel enciende de uno a tres farolillos.
   Los pueblos cerrados están bajo un mar de nubes: se ven los niveles, no el pueblo. Al abrirse uno, las nubes se apartan.
   Los niveles salen de la semilla de su número: son los mismos en todos los móviles y siempre. */
{
  const { h, di, store, rng, hash, clamp, lerp, wait, ease } = VB, U = VB.ui, A = VB.audio, C = VB.cast, P = VB.premios, R = VB.rules, TAU = Math.PI * 2;
  /* f: número del dibujo en img/mapa (de abajo arriba). da: premios de los niveles 5 y 10. t: tinte de sus nubes. m: modo de juego que se abre al superar su nivel 10; hasta entonces no sale en los niveles ni contra la peña. */
  const ZONAS = [
    { k: 'plaza', f: 1, n: 'La plaza mayor', c: '#e0563c', t: [1, 1, 1], da: ['marco:cuerda', 'azul:verde'], m: 'tombola', g: ['pts', 'pal', 'pts', 'lar4', 'pts', 'riv', 'pal', 'lar4', 'pts', 'jefe'] },
    { k: 'huerto', f: 2, n: 'El huerto', c: '#3f9a3a', t: [1, 0.99, 0.94], da: ['conf:estrellas', 'acc:verbenera'], m: 'traca', g: ['tombola', 'pts', 'pal', 'lar4', 'tombola', 'riv:tombola', 'pts', 'pal', 'lar4', 'jefe'] },
    { k: 'puerto', f: 3, n: 'El puerto', c: '#1f8fc4', t: [0.94, 0.98, 1], da: ['marco:bombillas', 'char:bere'], m: 'banderines', g: ['traca', 'riv', 'pts', 'tombola', 'lar4', 'riv:tombola*', 'traca', 'pts', 'pal', 'jefe:traca'] },
    { k: 'molinos', f: 4, n: 'Los molinos', c: '#c98a1e', t: [1, 0.95, 0.86], da: ['conf:corazones', 'azul:barro'], m: 'apagon', g: ['riv:banderines', 'lar5', 'riv:tombola*', 'pal', 'traca', 'pts', 'riv:banderines', 'tombola', 'lar4', 'jefe*'] },
    { k: 'sierra', f: 5, n: 'La sierra', c: '#2f7d5a', t: [0.93, 0.97, 1], da: ['marco:loza', 'char:flan'], g: ['apagon', 'traca', 'riv*', 'lar5', 'tombola', 'pts', 'riv:apagon', 'pal', 'riv:banderines', 'jefe:tombola*'] },
    { k: 'nevada', f: 7, n: 'El pueblo nevado', c: '#5a7fc8', t: [0.96, 0.97, 1.0], da: ['conf:cascabeles', 'azul:pino'], g: ['pts', 'riv*', 'lar5', 'apagon', 'pal', 'riv:traca', 'pts', 'tombola', 'riv:banderines*', 'jefe:apagon'] },
    { k: 'feria', f: 6, n: 'La feria', c: '#7a3aa8', t: [0.80, 0.76, 0.98], da: ['azul:noche', 'acc:corona'], g: ['traca', 'riv:tombola*', 'lar5', 'pal', 'riv:banderines', 'apagon', 'pts', 'riv*', 'traca', 'jefe:tombola*'] },
    { k: 'ronda', f: 8, n: 'El tajo', c: '#b4642c', t: [1, 0.97, 0.92], da: ['conf:aceitunas', 'marco:forja'], m: 'puente', g: ['puente', 'riv:puente', 'lar5', 'puente', 'traca', 'riv:apagon', 'pal', 'puente', 'riv:puente*', 'jefe:puente*'] },
    { k: 'sevilla', f: 9, n: 'La ciudad', c: '#d8861c', t: [1, 0.96, 0.9], da: ['conf:azahar', 'marco:triana'], m: 'tranvia', g: ['tranvia', 'riv:tranvia', 'puente', 'tranvia', 'lar5', 'riv:banderines*', 'tranvia', 'riv:puente*', 'tranvia*', 'jefe:tranvia*'] },
    { k: 'carnaval', f: 10, n: 'El carnaval', c: '#e0337a', t: [1, 0.97, 0.98], da: ['conf:antifaces', 'marco:caretas'], m: 'caretas', g: ['caretas', 'riv:caretas', 'lar5', 'caretas', 'traca', 'riv:tranvia', 'pal', 'caretas', 'riv:caretas*', 'jefe:caretas*'] },
    { k: 'hogueras', f: 11, n: 'Las hogueras', c: '#e8562a', t: [0.92, 0.80, 0.94], da: ['conf:naranjas', 'marco:traca'], m: 'fuego', g: ['fuego', 'riv:fuego', 'caretas', 'fuego', 'lar5', 'riv:traca*', 'fuego', 'riv:caretas', 'fuego*', 'jefe:fuego*'] },
    { k: 'palacio', f: 12, n: 'El palacio', c: '#a8432e', t: [0.76, 0.80, 0.99], da: ['conf:lunas', 'marco:mosaico'], m: 'espejo', g: ['espejo', 'riv:espejo', 'apagon', 'espejo', 'riv:fuego*', 'lar5', 'espejo', 'riv:caretas*', 'espejo*', 'jefe:espejo*'] }
  ];
  /* Farolillos que hacen falta, además de superar el nivel 10, para abrir cada pueblo. */
  const PUERTA = [0, 12, 26, 42, 58, 75, 93, 112, 133, 155, 178, 202], POR = 10, TOT = ZONAS.length * POR, JEFE = ['faro', 'dina', 'sandi', 'croque', 'casta', 'boti', 'pimi', 'churri', 'poma', 'bere', 'flan', 'faro'], ALTO = 1.8;
  const S = Object.assign({ f: [], v: 0, c: [], j: [], m: {} }, store.get('camino', {})); if (!Array.isArray(S.f)) S.f = []; if (!Array.isArray(S.c)) S.c = []; if (!Array.isArray(S.j)) S.j = []; const guarda = () => store.set('camino', S);
  /* Las bromas (js/trampas.js): los niveles con asterisco. Se presentan una vez, en el primero que se juegue, y hasta entonces no están contra la peña.
     S.b: 0 cerradas, 1 abiertas sin presentar (quien ya las había jugado, que antes salían en el nivel 22), 2 presentadas. */
  const BROMA = ZONAS.flatMap(z => z.g).findIndex(g => g.endsWith('*')); if (S.b === undefined) S.b = S.f[21] > 0 ? 1 : 0; const bromas = () => S.b > 0 || S.f[BROMA] > 0;
  /* x: los que se han conseguido viendo anuncios. Cuentan para abrir pueblos, no para completar niveles. */
  const luces = () => S.f.reduce((a, b) => a + (b || 0), 0), suma = () => luces() + (S.x || 0), falta = z => Math.max(0, PUERTA[z] - suma());
  const abierto = n => n === 0 || (n < TOT && S.f[n - 1] > 0 && (n % POR > 0 || !falta(n / POR))), pueblo = () => { let z = 0; while (z + 1 < ZONAS.length && abierto((z + 1) * POR)) z++; return z; };
  const trasDe = m => ZONAS.find(z => z.m === m), modo = m => { const z = ZONAS.findIndex(z => z.m === m); return z < 0 || S.f[z * POR + POR - 1] > 0; };
  /* Nivel por el que va: el primero abierto y sin farolillos. Si no hay (toca juntar farolillos, o todo superado), null. */
  const actual = () => { for (let n = 0; n < TOT; n++) if (!S.f[n]) return abierto(n) ? n : null; return null; };
  const ultimo = () => { let n = 0; while (n + 1 < TOT && S.f[n + 1]) n++; return S.f[n] ? n : 0; }, flojo = () => { for (let n = 0; n < TOT; n++) if (S.f[n] && S.f[n] < 3) return n; return 0; };
  const abiertas = () => ZONAS.slice(0, Math.max(S.v, 0) + 1).map(z => z.k);
  ZONAS.forEach((z, i) => z.da.forEach((id, k) => P.origen(id, () => di('Camino: nivel {0}, {1}', i * POR + (k ? 10 : 5), di(z.n)))));

  /* ---------- niveles ---------- */
  function nivel(n) {
    const z = Math.floor(n / POR), i = n % POR, zona = ZONAS[z], m = zona.g[i].match(/^(pts|pal|lar|riv|jefe|\w+?)(\d?)(?::(\w+))?(\*?)$/), esp = R.MODES[m[1]] ? m[1] : m[3] || 'plaza', tipo = R.MODES[m[1]] ? 'pts' : m[1], duelo = tipo === 'riv' || tipo === 'jefe', /* La dificultad de los siete primeros no cambia al añadir pueblos; los nuevos aprietan un poco más, sin irse. */
      d = n < 70 ? n / 69 : 1 + (n - 69) * 0.006, Q = rng(hash('nivel' + n));
    const size = z < 2 ? 16 : z < 4 ? (i % 3 === 2 ? 25 : 16) : z < 5 ? (i % 2 ? 25 : 16) : i % 4 === 3 ? 36 : 25, dur = tipo === 'jefe' ? 120 : i === 8 && esp !== 'tranvia' ? 60 : size === 36 ? 120 : 90, bot = z < 1 || (z < 2 && tipo === 'riv') ? 'suave' : z < 4 || (z < 5 && tipo === 'riv') ? 'media' : 'fuego';
    const N = { n, z, i, zona, mode: esp, tipo, duelo, size, dur, bot, min: tipo === 'lar' ? Number(m[2]) : 3, tramp: !!m[4], k: tipo === 'pal' || tipo === 'lar' ? 'num' : 'pts', d };
    if (duelo) { const yo = VB.screens.me.char, L = P.SERIE.char.filter(c => c !== yo); let c = tipo === 'jefe' ? JEFE[z] : Q.pick(L); if (c === yo) c = L[n % L.length]; N.rival = { id: 'rival', kind: 'bot', name: C.CAST[c].name, char: c, acc: tipo === 'jefe' ? Q.pick(['corona', 'cordobes', 'peineta']) : Q.pick(P.SERIE.acc), marco: tipo === 'jefe' ? 'bombillas' : '', level: n >= 49 ? R.entre('media', 'fuego', Math.max(0, fuerza(n, tipo === 'jefe') - (esp === 'banderines' ? 0.3 : 0))) : bot }; }
    return N;
  }
  /* Desde el nivel 50 los rivales irían «a fuego», que encuentra el doble que «con salsa». Se quedan entre los dos y aprietan poco a poco hasta el final; los jefes, algo más. */
  /* En los banderines quien va por delante lo tiene más fácil para cerrar azulejos: ahí el rival afloja (0,3) y cuesta lo mismo que en el resto. */
  const fuerza = (n, jefe) => lerp(0.35, 0.65, Math.min(1, (n - 49) / 20)) + Math.max(0, n - 69) * 0.004 + (jefe ? 0.1 : 0);
  /* Tablero y metas. Las metas salen de lo que da de sí el tablero en ese idioma, así que ninguna es imposible. */
  function prepara(n) {
    const N = nivel(n), opt = { size: N.size, igual: true }; let F, seed; for (let k = 0; k < 10; k++) { seed = hash(`camino${n}:${k}`); F = new R.Field(N.mode, seed, opt); const largas = N.min > 3 ? [...F.words.keys()].filter(w => w.length >= N.min).length : 0; if (N.min > 3 ? largas >= (N.min > 4 ? 5 : 9) : F.total >= 14) break; }
    const W = [...F.words.keys()], tot = W.reduce((s, w) => s + R.base(w.length), 0), t = N.dur, d = N.d; let v, x;
    if (N.k === 'pts') { x = { plaza: 1, tombola: 1.3, traca: 1.45, apagon: 0.75, banderines: 1.42, puente: 1.2, tranvia: 1, caretas: 1.15, fuego: 1.1, espejo: 1.15 }[N.mode] * (N.duelo ? 0.9 : 1); const r = lerp(0.07, 0.19, d) * x * t, c = N.mode === 'traca' ? 9 : 1; v = [Math.min(r, tot * 0.18 * c), Math.min(r * 1.7, tot * 0.3 * c), Math.min(r * 2.6, tot * 0.45 * c)]; }
    else { const L = N.min > 3 ? W.filter(w => w.length >= N.min).length : W.length, r = (N.min > 4 ? lerp(0.012, 0.026, d) : N.min > 3 ? lerp(0.022, 0.05, d) : lerp(0.045, 0.11, d)) * t; v = [Math.min(r, L * 0.15), Math.min(r * 1.65, L * 0.27), Math.min(r * 2.4, L * 0.4)]; }
    v = v.map(Math.round); v[0] = Math.max(N.k === 'pts' ? 3 : N.min > 3 ? 1 : 3, v[0]); v[1] = Math.max(v[0] + 1, v[1]); v[2] = Math.max(v[1] + 1, v[2]); return Object.assign(N, { opt, seed, v, total: F.total, medio: Math.ceil(F.total / 2) });
  }
  /* El chorizo: uno por nivel, para quien encuentra la mitad de las palabras del tablero (las corrientes, que son las que se saben antes de jugar), gane o no.
     En la traca, que cambia de letras, la mitad es la del primer tablero. */
  const CHISPAS = 3;
  const lema = N => (N.duelo ? di('Gana a {0}', N.rival.name) : N.tipo === 'pal' ? di('Encuentra palabras') : N.tipo === 'lar' ? di('Palabras de {0} letras o más', N.min) : di('Suma puntos'));

  /* ---------- geometría: la misma curva que arte/mapa.py ---------- */
  const DESV = [[0.10, 0], [0.09, 1.6], [0.11, 3.1], [0.10, 4.4], [0.12, 0.8], [0.08, 2.4], [0.10, 5.2], [0.07, 1.1], [0.09, 3.7], [0.08, 0.5], [0.10, 2.1], [0.07, 4.8]];
  const curva = (f, t) => { const [a, q] = DESV[f - 1]; return 0.5 + 0.255 * Math.sin(4 * Math.PI * t) + a * Math.sin(Math.PI * t) ** 2 * Math.sin(6 * Math.PI * t + q); };
  /* En apaisado el pueblo llega de lado a lado: se le suman unas tiras pintadas aparte (arte/mapa.py, lados). */
  const LADO = 0.28, RIBETE = 0.045;
  function medidas() {
    const ap = VB.W > VB.H, W = Math.round(ap ? Math.min(VB.W, Math.max(VB.H * 1.05, VB.W / (1 + LADO * 2 - 0.02))) : VB.W), Hz = W * ALTO, cima = Math.max(W * 0.8, 260), base = 132; return { W, Hz, cima, base, alto: Math.round(cima + Hz * ZONAS.length + base), r: clamp(W * 0.076, 27, 46), ap, X: Math.max(0, (VB.W - W) / 2) };
  }
  /* q: por dónde va, en niveles con decimales. */
  const punto = (G, q) => { const u = (q + 0.5) / POR, z = clamp(Math.floor(u), 0, ZONAS.length - 1), t = u - z; return [curva(ZONAS[z].f, t) * G.W, G.cima + (ZONAS.length - u) * G.Hz]; };

  /* ---------- el dibujo del mapa ---------- */
  class Lienzo {
    constructor(cv, G, rollo) {
      this.cv = cv; this.G = G; this.rollo = rollo; this.m = 150; this.t = 0; this.last = 0; this.g = this.gr = this.v = 0; this.D = Math.min([2, 1.5, 1.2, 0.9][VB.nivel], VB.dpr); this.H = Math.min(G.alto, rollo.clientHeight + this.m * 2 || VB.H + this.m * 2);
      const an = G.W + G.X * 2; cv.style.width = an + 'px'; cv.style.left = -G.X + 'px'; cv.style.height = this.H + 'px'; cv.width = Math.round(an * this.D); cv.height = Math.round(this.H * this.D); this.pin = VB.pincel(cv); this.pin.W = an; this.pin.ox = G.X; this.pin.H = this.H; this.pin.gl.viewport(0, 0, cv.width, cv.height);
      /* p: cuánto se han apartado las nubes de cada pueblo (0 cerrado, 1 despejado). */
      this.p = ZONAS.map(() => 0); this.a = ZONAS.map((_, z) => z <= S.v); this.lento = -1; this.B = [...ZONAS, { f: 9, t: [0.93, 0.95, 1] }].map((z, i) => this.banco(i, i < ZONAS.length ? ALTO : G.cima / G.W)); this.vivo = true; this.fin = null; VB.ritmo.pon(n => this.paso(n));
    }
    /* Un mar de nubes: filas que se pisan, de atrás adelante. */
    banco(z, alto) { const Q = rng(hash('nubes' + z)), L = []; for (let y = -0.02, k = 0; y < alto + 0.09; y += 0.128, k++) for (let c = this.G.X ? -1 : 0; c < (this.G.X ? 4 : 3); c++) { const x = (c + (k % 2 ? 0.05 : 0.45) + Q() * 0.3) / 3; L.push({ x, y: y + (Q() - 0.5) * 0.06, s: 0.56 + Q() * 0.2, k: Q.int(4), l: x < 0.5 ? -1 : 1, d: Math.abs(x - 0.5) * 0.7 + (1 - y / alto) * 0.55, f: Q() * 6, e: Q() < 0.5 ? -1 : 1, b: 0.94 + Q() * 0.06 }); } return L; }
    nubes(z, yz, p) {
      const { pin: G, G: M, t } = this, W = M.W, B = this.B[z], c = (ZONAS[z] || { t: [0.93, 0.95, 1] }).t, A_ = G.need('img/vivas.webp'), alto = z < ZONAS.length ? M.Hz : M.cima, a0 = 1 - clamp(p * 2.4, 0, 1); if (p >= 1) return;
      if (a0 > 0) { G.quad(G.dot.sq, -M.X, yz - 1, W + M.X * 2, alto - W * 0.03, { c: [c[0] * 0.86, c[1] * 0.91, c[2] * 0.99], a: a0 }); if (z > 0) G.quad(G.dot, -W * 0.2 - M.X * 1.3, yz + alto - W * 0.10, W * 1.4 + M.X * 2.6, W * 0.30, { c: [0.10, 0.07, 0.25], a: 0.34 * a0 }); } if (!A_.ok) return;
      for (const n of B) { const u = ease.io(clamp(p * 1.75 - n.d * 0.6, 0, 1)); if (u >= 1) continue; const y = yz + n.y * W - u * W * 0.12 + Math.sin(t * 0.33 + n.f) * W * 0.008; if (y < -W * 0.4 || y > G.H + W * 0.4) continue; const s = n.s * W * (1 + u * 0.35) / 5.2, x = n.x * W + n.l * u * (W * 1.05 + M.X) + Math.sin(t * 0.21 + n.f * 2) * W * 0.022; G.pieza(A_, VB.ARTE.vivas['nube_' + n.k], x, y, s, { c: c.map(v => v * n.b), a: 1 - ease.in(u) }); }
    }
    paso(now) {
      if (!this.vivo) return false; if (!this.cv.isConnected) { this.mata(); return false; } const mueve = this.rollo.scrollTop !== this.tope; this.tope = this.rollo.scrollTop; if (!mueve && (this.par ^= 1)) return; const dt = Math.min(0.05, (now - this.last) / 1000 || 0); this.last = now; const calm = VB.calm(); if (!calm) this.t += dt; this.gr *= Math.exp(-dt * 1.4); this.g += (this.gr - this.g) * (1 - Math.exp(-dt * 5)); this.v += dt * this.g; if (Math.random() < dt * 0.1) this.gr = 0.6;
      const M = this.G, { W, Hz } = M, G = this.pin, t = this.t, y0 = Math.round(clamp(this.rollo.scrollTop - this.m, 0, Math.max(0, M.alto - this.H))); this.cv.style.transform = `translateY(${y0}px)`; const gl = G.gl; if (gl.isContextLost()) return;
      gl.clearColor(0.86, 0.91, 0.99, 1); gl.clear(gl.COLOR_BUFFER_BIT); const cerca = new Set(['img/vivas.webp']), V = VB.ARTE.vivas;
      for (let z = 0; z < ZONAS.length; z++) {
        const yz = M.cima + (ZONAS.length - 1 - z) * Hz - y0; if (yz > this.H + Hz * 0.5 || yz + Hz < -Hz * 0.5) continue; const f = ZONAS[z].f, u = `img/mapa/z${f}.webp`, v = `img/mapa/v${f}.webp`; if (!this.a[z]) continue; const an = M.X > 0, T = an ? G.ancha(u, `img/mapa/l${f}.webp`, LADO) : G.need(u), Mk = an ? G.ancha(v, `img/mapa/w${f}.webp`, LADO) : G.need(v), fx = an ? -LADO * W : 0, fw = an ? W * (1 + LADO * 2) : W; for (const q of [u, v]) cerca.add(an ? q + '+' : q);
        if (T.ok && z !== this.lento) this.p[z] = Math.min(1, this.p[z] + dt * (calm ? 9 : 1.5)); if (!T.ok || this.p[z] <= 0 || yz > this.H || yz + Hz < 0) continue;
        if (z < ZONAS.length - 1) G.fondo(T, Mk, fx, yz - Hz * RIBETE, fw, Hz * RIBETE + 1, { T: t, uv: [0, RIBETE, 1, 0] }); if (!z) G.fondo(T, Mk, fx, yz + Hz - 1, fw, M.base + 2, { T: t, uv: [0, 1, 1, 1 - M.base / Hz] });
        G.fondo(T, Mk, fx, yz, fw, Hz + (z ? 0 : 0.5), { T: t, g: this.g, o1: z ? RIBETE : 0 }); G.vivas(V['z' + f], 0, 0, yz, W, t, { v: this.v, clave: 'z' + f }); G.vivas(V['z' + f], 1, 0, yz, W, t, { v: this.v, clave: 'z' + f }); if (!calm) this.aire(ZONAS[z].k, yz, W, Hz, t);
      }
      /* arcos de entrada y nubes, encima de los pueblos */
      const A_ = G.need('img/vivas.webp'); for (let z = 0; z < ZONAS.length; z++) if (this.a[z] && (!z || this.p[z] > 0.5) && V.arco) { const y = M.cima + (ZONAS.length - z) * Hz - y0; if (y > -W * 0.1 && y < this.H + W * 0.5) { const s = W * 0.122; G.quad(G.dot, W * 0.5 - s * 2.6, y - s * 0.35, s * 5.2, s * 0.9, { c: [0.12, 0.05, 0.2], a: 0.3 }); G.pieza(A_, V.arco, W * 0.5, y - s * 1.45, s, { a: z ? clamp(this.p[z] * 2 - 1, 0, 1) : 1 }); for (let k = 0; k < 9; k++) { const on = 0.5 + 0.5 * Math.sin(t * 5 - k * 0.8), q = (k - 4) / 4; G.glow(W * 0.5 + q * s * 1.6, y - s * (2.16 - q * q * 0.2), s * 0.26, [1, 0.8, 0.45], 0.12 + 0.34 * on); } } }
      for (let z = ZONAS.length; z >= 0; z--) { const yz = z === ZONAS.length ? -y0 : M.cima + (ZONAS.length - 1 - z) * Hz - y0, al = z === ZONAS.length ? M.cima : Hz; if (yz > this.H + W * 0.2 || yz + al < -W * 0.3) continue; this.nubes(z, yz, z === ZONAS.length ? 0 : this.p[z]); }
      G.flush(); if ((this.nt = (this.nt || 0) + 1) % 90 === 0) G.trim(cerca);
    }
    /* Lo que vuela sobre cada pueblo. Todo sale del reloj: no hay nada que guardar. */
    aire(k, y0, W, Hz, t) {
      const G = this.pin, A_ = G.need('img/vivas.webp'), V = VB.ARTE.vivas, fr = v => v - Math.floor(v), az = i => fr(Math.sin(i * 127.1 + k.length * 31.7) * 43758.5453), dentro = y => y > -60 && y < this.H + 60;
      for (let i = 0; i < 2; i++) { const x = fr(az(i) + t * 0.008) * W * 2 - W * 0.7, y = y0 + (0.2 + i * 0.5) * Hz; if (y > -W && y < this.H + W) G.quad(G.dot, x, y, W * 0.95, W * 0.5, { c: k === 'feria' || k === 'hogueras' || k === 'palacio' ? [0.02, 0, 0.1] : [0.10, 0.06, 0.25], a: 0.17 }); }
      const pajaro = (i, vel, s, c, som) => { const u = fr(az(i + 9) + t * vel), dir = i % 2 ? 1 : -1, x = (dir > 0 ? u : 1 - u) * (W * 1.3 + this.G.X * 2) - W * 0.15 - this.G.X, y = y0 + (0.08 + az(i + 3) * 0.84) * Hz + Math.sin(t * 0.7 + i) * W * 0.04, f = Math.sin(t * (7 + az(i) * 3) + i * 2) * 0.55 * (Math.sin(t * 0.6 + i) > -0.3 ? 1 : 0.15); if (!dentro(y)) return; for (const [ox, oy, col, a] of [[W * 0.05, W * 0.09, [0.1, 0.05, 0.2], som], [0, 0, c, 1]]) for (const q of [-1, 1]) G.quad(G.dot.ln, x + ox, y + oy, s, s * 0.3, { ox: q < 0 ? s : 0, oy: s * 0.15, rot: q * (-0.25 - f), c: col, a }); };
      const vuela = (e, i, vel, s, som) => { const u = fr(az(i + 21) + t * vel), x = (0.12 + az(i) * 0.76) * W + Math.sin(t * 0.3 + i) * W * 0.06, y = y0 + (1.08 - u * 1.16) * Hz; if (!dentro(y)) return; if (som) G.quad(G.dot, x + W * 0.04, y + W * 0.10, s * 2.4, s * 1.2, { c: [0.1, 0.05, 0.2], a: 0.2 }); G.pieza(A_, V[e], x, y, s, { rot: Math.sin(t * 0.9 + i) * 0.07 }); return [x, y]; };
      if (k === 'plaza') { for (let i = 0; i < 4; i++) pajaro(i, 0.022, W * 0.026, [1, 1, 1], 0.2); for (let i = 0; i < 4; i++) vuela('fvol_' + i, i, 0.014, W * 0.13); }
      else if (k === 'huerto') { for (let i = 0; i < 14; i++) { const x = (0.08 + az(i) * 0.84) * W + Math.sin(t * 0.8 + i * 2) * W * 0.05, y = y0 + (0.03 + az(i + 40) * 0.94) * Hz + Math.cos(t * 1.1 + i) * W * 0.035; if (!dentro(y)) continue; const f = Math.abs(Math.sin(t * 9 + i * 2)), s = W * 0.014, c = [[1, 0.8, 0.2], [1, 1, 1], [1, 0.5, 0.3], [0.5, 0.75, 1]][i % 4]; for (const q of [-1, 1]) { G.quad(G.dot.di, x, y, s * 1.2 * (0.25 + f * 0.75), s * 1.7, { ox: q < 0 ? s * 1.2 * (0.25 + f * 0.75) : 0, oy: s, rot: q * 0.35 + 0.3, c }); } } pajaro(1, 0.02, W * 0.024, [0.25, 0.16, 0.3], 0.16); }
      else if (k === 'puerto') for (let i = 0; i < 8; i++) pajaro(i, 0.018 + az(i) * 0.012, W * 0.034, [1, 1, 1], 0.24);
      else if (k === 'molinos') { for (let i = 0; i < 34; i++) { const x = fr(az(i) + t * (0.02 + az(i + 5) * 0.03)) * W * 1.1 - W * 0.05, y = y0 + fr(az(i + 60) + Math.sin(t * 0.4 + i) * 0.01) * Hz; if (dentro(y)) G.quad(G.dot, x, y, W * 0.02, W * 0.02, { c: [1, 0.92, 0.6], a: 0.5 + 0.4 * Math.sin(t * 2 + i) }); } for (let i = 0; i < 3; i++) pajaro(i, 0.016, W * 0.03, [0.28, 0.16, 0.22], 0.18); }
      else if (k === 'ronda') { for (let i = 0; i < 7; i++) pajaro(i, 0.012 + az(i) * 0.008, W * 0.03, [0.3, 0.2, 0.24], 0.18); for (let i = 0; i < 2; i++) vuela('globo', i, 0.006, W * 0.07, true); }
      else if (k === 'sevilla') { for (let i = 0; i < 6; i++) pajaro(i, 0.02 + az(i) * 0.01, W * 0.028, [1, 1, 1], 0.2); for (let i = 0; i < 40; i++) { const y = y0 + fr(az(i + 80) + t * (0.012 + az(i) * 0.01)) * Hz, x = fr(az(i) + Math.sin(t * 0.5 + i) * 0.03) * W; if (dentro(y)) G.quad(G.dot.di, x, y, W * 0.016, W * 0.011, { c: [1, 1, 0.94], a: 0.9 }); } }
      else if (k === 'carnaval') { for (let i = 0; i < 6; i++) pajaro(i, 0.018 + az(i) * 0.012, W * 0.032, [1, 1, 1], 0.24); const C = [[0.93, 0.12, 0.21], [1, 0.76, 0.12], [0.18, 0.6, 0.94], [1, 0.29, 0.58], [0.07, 0.66, 0.36], [1, 0.97, 0.9]]; for (let i = 0; i < 90; i++) { const y = y0 + fr(az(i + 80) + t * (0.014 + az(i) * 0.014)) * Hz; if (dentro(y)) G.quad(G.dot.sq, fr(az(i) + Math.sin(t * 0.5 + i) * 0.03) * W, y, W * 0.013 * (0.15 + Math.abs(Math.cos(t * 2 + i))), W * 0.009, { rot: t * (0.6 + az(i)) + i, c: C[i % 6], a: 0.95 }); } }
      else if (k === 'hogueras') {
        for (let i = 0; i < 34; i++) { const y = y0 + fr(az(i + 50) - t * (0.012 + az(i) * 0.012)) * Hz; if (dentro(y)) G.glow(az(i) * W + Math.sin(t * 0.8 + i) * W * 0.03, y, W * 0.013, [1, 0.6, 0.25], 0.35 + 0.4 * Math.abs(Math.sin(t * 3 + i))); }
        for (let i = 0; i < 7; i++) { const v = t * 0.3 + az(i) * 9, u = fr(v), q = i + Math.floor(v) * 13, x = (0.12 + az(q) * 0.76) * W, y = y0 + (0.05 + (i + az(q + 5) * 0.8) / 7 * 0.9) * Hz; if (!dentro(y)) continue; const c = [[1, 0.35, 0.3], [1, 0.8, 0.3], [0.4, 0.75, 1], [1, 0.5, 0.8], [0.5, 1, 0.6]][Math.abs(q) % 5], r = W * (0.11 + az(q + 2) * 0.06) * (1 - (1 - u) ** 3); if (u < 0.25) G.glow(x, y, W * 0.12 * (1 - u * 4), c, 0.7 * (1 - u * 4)); for (let j = 0; j < 30; j++) { const a = j * 2.399, d = r * (0.4 + 0.6 * ((j * 7 % 10) / 10)); G.glow(x + Math.cos(a) * d, y + Math.sin(a) * d + u * u * W * 0.03, W * 0.012 * (1.2 - u), j % 3 ? c : [1, 0.95, 0.8], (1 - u) * 0.95); } }
      }
      else if (k === 'palacio') { for (let i = 0; i < 46; i++) { const y = y0 + az(i + 50) * Hz + Math.sin(t * 0.5 + i) * W * 0.02, on = Math.max(0, Math.sin(t * (0.8 + az(i)) + i * 2)); if (dentro(y)) G.glow(az(i) * W + Math.sin(t * 0.37 + i * 3) * W * 0.03, y, W * 0.013, i % 3 ? [0.85, 1, 0.5] : [1, 0.85, 0.55], on * 0.75); } for (let i = 0; i < 3; i++) pajaro(i, 0.024, W * 0.022, [0.06, 0.05, 0.16], 0.14); }
      else if (k === 'sierra') { for (let i = 0; i < 3; i++) vuela('globo', i, 0.007, W * 0.085, true); for (let i = 0; i < 4; i++) pajaro(i, 0.014, W * 0.034, [0.2, 0.16, 0.3], 0.18); }
      else if (k === 'nevada') for (let i = 0; i < 120; i++) { const y = y0 + fr(az(i + 80) + t * (0.018 + az(i) * 0.02)) * Hz; if (!dentro(y)) continue; const s = W * (0.008 + az(i + 7) * 0.016); G.quad(G.dot.di, fr(az(i) + Math.sin(t * 0.5 + i) * 0.03) * (W + this.G.X * 2) - this.G.X, y, s, s, { c: [1, 1, 1], a: 0.92 }); }
      else { for (let i = 0; i < 9; i++) { const q = vuela('fvol_' + i % 4, i, 0.012 + az(i) * 0.01, W * 0.15); if (q) G.glow(q[0], q[1], W * 0.06, [1, 0.62, 0.3], 0.35); } for (let i = 0; i < 26; i++) { const y = y0 + az(i + 50) * Hz, on = Math.max(0, Math.sin(t * (1 + az(i)) + i * 2)); if (dentro(y)) G.glow(az(i) * W, y, W * 0.014, [1, 0.85, 0.6], on * 0.7); } }
    }
    /* Las nubes de un pueblo se apartan despacio. */
    async abre(z) { this.lento = z; this.a[z] = true; this.p[z] = 0; const f = ZONAS[z].f, P = this.pin, T = this.G.X ? P.ancha(`img/mapa/z${f}.webp`, `img/mapa/l${f}.webp`, LADO) : P.need(`img/mapa/z${f}.webp`); if (!this.G.X) P.need(`img/mapa/v${f}.webp`); for (let i = 0; i < 60 && !T.ok && this.vivo; i++) await wait(100); const t0 = performance.now(), D = VB.calm() ? 10 : 3000; A.play('drop'); A.play('slide'); for (let k = 0; k < 1 && this.vivo;) { k = Math.min(1, (performance.now() - t0) / D); this.p[z] = k; await new Promise(requestAnimationFrame); } this.p[z] = 1; this.lento = -1; }
    mata() { if (!this.vivo) return; this.vivo = false; VB.scene.pausa(false); const x = this.pin.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
  }

  /* ---------- la pantalla del mapa ---------- */
  let lienzo = null;
  /* de: nivel que se acaba de superar; el personaje camina desde él hasta el siguiente. */
  async function mapa(o = {}) {
    const S_ = VB.screens, { top } = S_.piezas, me = S_.me, G = medidas(), de = o && o.de >= 0 ? o.de : null, act = actual(), en = de !== null ? de : o && o.abre >= 0 ? o.abre : act !== null ? act : ultimo(), nuevo = pueblo() > S.v ? pueblo() : 0; A.music('home', 2, ZONAS[Math.min(pueblo(), Math.floor(en / POR))].k);
    const cv = h('canvas.lona', { 'aria-hidden': 'true' }), tierra = h('div.tierra', { style: { width: G.W + 'px', height: G.alto + 'px', '--r': G.r + 'px' } }, cv), rollo = h('div.mapa', { tabindex: '-1' }, tierra), nodos = [], tit = h('h1', {}, ''), cuenta = h('div.cuantos', { 'aria-label': di('Farolillos: {0}', suma()) }, h('img', { src: 'img/ui/farol_yema.webp', alt: '' }), h('b', {}, suma())), pie = h('div.pie');
    const pinta = n => { const [x, y] = punto(G, n), z = Math.floor(n / POR), i = n % POR, f = S.f[n] || 0, ok = abierto(n), b = h('button.nodo' + (ok ? '' : '.cerrado') + (f ? '.hecho' : ok ? '.toca' : '') + (i === 9 ? '.jefe' : '') + (z > S.v ? '.nube' : ''), { type: 'button', style: { left: x + 'px', top: y + 'px' }, 'aria-label': di('Nivel {0}', n + 1) + (ok ? '' : '. ' + di('Cerrado')), onclick: U.tap(() => (abierto(n) ? ficha(n) : porque(n))) }, h('span.num', {}, ok ? n + 1 : h('img', { src: 'img/logros/lg_candado.webp', alt: '' })), ok ? h('span.faros', { 'aria-hidden': 'true' }, [0, 1, 2].map(k => h('i' + (k < f ? '.on' : '')))) : null, !f && (i === 4 || i === 9) ? h('img.regalito', { src: 'img/logros/lg_regalo.webp', alt: '' }) : !f && VB.ayudas.NIVELES[i] ? h('img.regalito', { src: `img/ayudas/p_${VB.ayudas.NIVELES[i]}.webp`, alt: '' }) : VB.ayudas.estreno(n) ? h('img.regalito.pot', { src: `img/ayudas/${VB.ayudas.estreno(n)}.webp`, alt: '' }) : null); return b; };
    for (let n = 0; n < TOT; n++) nodos.push(pinta(n)); tierra.append(...nodos);
    /* nombre en el arco si está abierto; si no, lo que falta para abrirlo */
    const rotulos = ZONAS.map((z, i) => { const y = G.cima + (ZONAS.length - i) * G.Hz, ab = i <= S.v, e = h('div.rotulo' + (ab ? '' : '.niebla'), { style: { top: y - G.W * (ab ? 0.215 : 0.15) + 'px', '--w': G.W + 'px' } }, h('b', {}, di(z.n)), ab ? null : h('span', {}, h('img', { src: 'img/ui/farol_yema.webp', alt: '' }), PUERTA[i])); tierra.append(e); return e; });
    tierra.append(h('p.finmapa', { style: { top: G.cima * 0.42 + 'px' } }, di('Aquí acaba el camino, de momento.')));
    const yo = h('div.yo', {}, C.avatar(me.char, me.acc, G.r * 1.9, G.r * 2.4, 'idle')), pon = q => { const [x, y] = punto(G, q); yo.style.transform = `translate(${x}px,${y - G.r * 0.72}px)`; }; tierra.append(yo); pon(en); VB.amigos.enCamino({ tierra, G, punto });
    const va = (n, suave) => { const y = punto(G, n)[1] - rollo.clientHeight * 0.56; rollo.scrollTo({ top: y, behavior: suave && !VB.calm() ? 'smooth' : 'auto' }); };
    const boton = () => { const n = actual(); pie.replaceChildren(n !== null ? U.ticket(di('Jugar nivel {0}', n + 1), () => { va(n, true); ficha(n); }) : luces() >= TOT * 3 ? U.ticket(di('Camino completo'), () => {}, { off: true }) : S.f[TOT - 1] ? U.ticket(di('Encender los que faltan'), () => { const k = flojo(); va(k, true); ficha(k); }) : U.ticket(di('Buscar farolillos'), () => { const k = flojo(); va(k, true); ficha(k); }, { sub: di('Faltan {0} para {1}', falta(pueblo() + 1), di(ZONAS[pueblo() + 1].n)) })); U.encaja(pie); }; boton();
    /* Al detenerse en un pueblo abierto, suena su melodía. */
    let zv = -1, tz = 0; const tema = () => { clearTimeout(tz); const z = zv; tz = setTimeout(() => { if (z === zv && rollo.isConnected && z <= pueblo()) A.music('home', 2, ZONAS[z].k); }, 700); }, mira = () => { const u = clamp(ZONAS.length - (rollo.scrollTop + rollo.clientHeight * 0.5 - G.cima) / G.Hz, 0, ZONAS.length - 0.01), z = Math.floor(u); if (z !== zv) { zv = z; tit.textContent = di(ZONAS[z].n); U.encaja(cab.parentNode || cab); tema(); } }; rollo.addEventListener('scroll', mira, { passive: true });
    const cab = h('header.top', {}, U.icon('back', di('Volver'), S_.home, 'volver'), tit, cuenta);
    /* Si tu nivel queda fuera de la vista, una gota con tu cara señala hacia dónde está; al tocarla se centra y se abre su ficha. */
    const mio = () => actual() ?? ultimo(), gota = h('button.gota', { type: 'button', onclick: U.tap(async () => { const n = mio(); va(n, true); for (let i = 0, antes = -1; i < 40 && antes !== rollo.scrollTop; i++) { antes = rollo.scrollTop; await wait(90); } if (el.isConnected && !document.querySelector('.veil')) ficha(n); }) }, h('span', { 'aria-hidden': 'true' }, C.avatar(me.char, me.acc, 40, 40, 'idle', { bust: true }))), guia = () => { const n = mio(), y = punto(G, n)[1] - rollo.scrollTop, arriba = y < 44, abajo = y > rollo.clientHeight - 74; gota.classList.toggle('on', arriba || abajo); if (arriba || abajo) { gota.classList.toggle('abajo', abajo); gota.setAttribute('aria-label', di('Nivel {0}', n + 1)); } }; rollo.addEventListener('scroll', guia, { passive: true });
    const el = await U.show(() => { requestAnimationFrame(() => { va(en); mira(); guia(); try { lienzo = new Lienzo(cv, G, rollo); VB.scene.pausa(true); } catch (e) { console.warn(e); lienzo = null; plano(tierra, cv, G); } }); return h('main.screen.camino' + (G.ap ? '.ancho' : ''), {}, rollo, cab, pie, gota); }, { scene: 'home' });
    let ta, W0 = innerWidth, H0 = innerHeight; const gira = () => { clearTimeout(ta); ta = setTimeout(() => { if (!el.isConnected) return removeEventListener('resize', gira); if (Math.abs(innerWidth - W0) > 40 || Math.abs(innerHeight - H0) > 160) { removeEventListener('resize', gira); if (!document.querySelector('.veil')) mapa(); } }, 220); }; addEventListener('resize', gira);
    const anda = async (a, b) => { yo.firstChild.actor.play('happy'); const D = 520 + Math.abs(b - a) * 620, t0 = performance.now(); let paso = 0; for (let k = 0; k < 1 && el.isConnected;) { k = Math.min(1, (performance.now() - t0) / D); pon(lerp(a, b, ease.io(k))); if (Math.floor(k * 5) > paso) { paso++; A.play('tap'); } await new Promise(requestAnimationFrame); } yo.firstChild.actor.play('idle'); };
    await wait(350); if (!el.isConnected) return;
    if (nuevo) {
      const z = nuevo; va(z * POR - 0.4, true); await wait(750); if (!el.isConnected) return; const r = rotulos[z]; r.classList.add('sale'); if (lienzo) await lienzo.abre(z); S.v = z; guarda(); if (!el.isConnected) return; r.classList.remove('niebla', 'sale'); r.replaceChildren(h('b', {}, di(ZONAS[z].n))); r.style.top = G.cima + (ZONAS.length - z) * G.Hz - G.W * 0.215 + 'px';
      for (let i = 0; i < POR; i++) { const n = z * POR + i, b = pinta(n); b.classList.add('brota'); b.style.setProperty('--i', i); nodos[n].replaceWith(b); nodos[n] = b; } A.play('level', 3); VB.fx.rain(46); const b = r.getBoundingClientRect(); VB.fx.confetti(b.left + b.width / 2, b.top, 40, 520); U.say(di('Se abre {0}', di(ZONAS[z].n))); await wait(700); if (!el.isConnected) return;
    }
    if (o && o.abre >= 0 && !nuevo) return ficha(o.abre);
    if (de !== null && act !== null && act !== de) { va(act, true); await anda(de, act); if (!el.isConnected || document.querySelector('.veil')) return; await wait(260); if (el.isConnected && !document.querySelector('.veil')) ficha(act); }
    else if (de !== null && act === null && !S.f[TOT - 1] && falta(pueblo() + 1)) porque((pueblo() + 1) * POR);
  }
  /* Sin WebGL: las mismas estampas, quietas. */
  function plano(tierra, cv, G) { cv.remove(); ZONAS.forEach((z, i) => tierra.prepend(h('div.estampa', { style: { '--x': -G.X + 'px', top: G.cima + (ZONAS.length - 1 - i) * G.Hz + 'px', height: G.Hz + (i ? 0 : G.base) + 'px', background: i <= S.v ? `url(img/mapa/z${z.f}.webp) 0 0/100% ${G.Hz}px` : '#dfe8fb' } }))); }
  function porque(n) {
    const z = Math.floor(n / POR), dz = pueblo() + 1; if (z >= dz && dz < ZONAS.length && S.f[dz * POR - 1] && falta(dz)) { const s = U.sheet(di('Faltan farolillos'), h('p.small', {}, di('Para abrir {0} necesitas {1} farolillos y tienes {2}. Repite niveles y enciende los que se te escaparon.', di(ZONAS[dz].n), PUERTA[dz], suma())), U.ticket(di('Ir a por ellos'), () => { s.end(); ficha(flojo()); }), VB.anuncios.boton('farolillo', di('Un farolillo más'), async () => { S.x = (S.x || 0) + 1; guarda(); s.end(); A.play('level', 1); VB.fx.confetti(innerWidth / 2, innerHeight * 0.5, 40, 480); await mapa(); if (falta(dz)) porque(n); }), U.plain(di('Cerrar'), () => s.end())); return; }
    let k = 0; while (k < TOT && S.f[k]) k++; U.toast(di('Antes hay que superar el nivel {0}', k + 1));
  }

  /* La primera vez que toca un nivel con bromas: qué hacer con la tuya y qué pasa con las del rival. */
  async function presentaBromas() {
    S.b = 2; guarda(); let fin; const p = new Promise(r => (fin = r)), b = U.ticket(di('Seguir'), () => fin()), carta = (k, t, q, i) => h('li.carta.r1', { style: { '--i': i } }, h('img', { src: `img/trampas/tr_${k}.webp`, alt: '' }), h('b', {}, t), h('p', {}, q));
    const el = h('div.veil.regalo.bromas', { role: 'dialog', 'aria-modal': 'true', 'aria-label': di('¡Llegan las bromas!') }, h('div.rayos', { 'aria-hidden': 'true' }), h('div.caja', {}, h('h2', {}, di('¡Llegan las bromas!')), h('ul.cartas', {}, carta('globos', di('Las tuyas'), di('Al rato te sale una. Tócala y se la gastas a tu rival.'), 0), carta('tinta', di('Las suyas'), di('Tu rival también te las gasta. Se pasan en unos segundos.'), 1)), b));
    el.cierra = () => fin(); document.querySelector('#app').append(el); b.focus({ preventScroll: true }); A.play('level', 3); VB.fx.confetti(innerWidth / 2, innerHeight * 0.4, 60, 560); await p; el.classList.add('bye'); await wait(190); el.remove();
  }

  /* ---------- ficha del nivel ---------- */
  async function ficha(n) {
    const { dicc, emblem, lamp } = VB.screens.piezas; if (!(await dicc(VB.idioma.cur)) || document.querySelector('.veil.nivel,.veil.regalo')) return; const nuevo = VB.ayudas.estreno(n); if (nuevo) { await VB.ayudas.presenta(nuevo); if (!document.querySelector('.camino')) return; } if (nivel(n).tramp && S.b !== 2) { await presentaBromas(); if (!document.querySelector('.camino')) return; } const N = prepara(n), f = S.f[n] || 0, V = VB.ayudas, pin = !f && V.NIVELES[N.i], moch = V.mochila({ pts: N.duelo || N.k === 'pts' }, nuevo), m = R.MODES[N.mode], id = N.i === 4 ? N.zona.da[0] : N.i === 9 ? N.zona.da[1] : null, [tp, k] = id ? id.split(':') : [], me = VB.screens.me;
    const faroles = () => h('ol.goals', { 'aria-label': di('Metas') }, N.v.map((v, i) => h('li' + (i < f ? '.lit' : ''), {}, lamp(), h('b', {}, v))));
    /* El último paso del «?»: qué hace falta para cada farolillo y para el chorizo. */
    const meta = () => [faroles(), h('p.paso', {}, N.duelo ? di('Si ganas, los puntos deciden cuántos farolillos enciendes.') : N.k === 'pts' ? di('Puntos para cada farolillo.') : di('Palabras para cada farolillo.')), h('p.chori', {}, h('img', { src: 'img/ui/chorizo.webp', alt: '' }), di('Encuentra al menos la mitad de las palabras y te llevas un chorizo'))];
    /* El icono del modo es el botón de su explicación. En un duelo, ahí va la cara del rival y el modo pasa al otro lado. */
    const ayuda = h('button.modo-ayuda' + (N.duelo ? '.chico' : ''), { type: 'button', 'aria-label': `${di(m.name)}. ${di('Cómo se juega')}`, onclick: U.tap(() => VB.demo.abre(N.mode, meta)) }, emblem(N.mode), h('i', { 'aria-hidden': 'true' }, '?'));
    const s = U.sheet(di('Nivel {0}', n + 1), h('div.puesto', {}, N.duelo ? P.cara({ ...N.rival }, 84, 'happy') : ayuda, h('div.que', {}, h('h3', {}, lema(N)), h('p.datos', {}, h('span.tiempo', {}, h('img', { src: 'img/ui/reloj.webp', alt: '' }), h('b', {}, `${N.dur} s`)), N.mode === 'plaza' ? h('span.talla', {}, `${Math.sqrt(N.size)}×${Math.sqrt(N.size)}`) : null)), N.duelo ? ayuda : null),
      faroles(),
      /* Lo ya ganado en el nivel se ve con sus sellos; el chorizo que falta, con lo que pide. */
      S.c[n] || S.j[n] ? h('div.ganados', {}, S.c[n] ? h('img.chico', { src: 'img/ui/sello_chorizo.webp', alt: di('Chorizo conseguido') }) : null, S.j[n] ? h('img', { src: 'img/ui/sello.webp', alt: di('Jamón conseguido') }) : null) : null,
      S.c[n] ? null : h('p.chori', {}, h('img', { src: 'img/ui/chorizo.webp', alt: '' }), di('Chorizo sin conseguir')),
      N.tramp ? h('p.aviso2', {}, h('img', { src: 'img/trampas/tr_globos.webp', alt: '' }), di('Bromas activas')) : null, id ? h('div.premio', {}, P.vista(tp, k, 58, me), h('span', {}, h('small', {}, di(P.tengo(tp, k) ? 'Premio conseguido' : 'Premio de este nivel')), h('b', {}, P.nombre(tp, k)))) : null, pin ? h('p.aviso2', {}, V.img('p_' + pin), di('Premio por superarlo: {0}', di(V.PINATA[pin].t))) : null, N.i === 9 && N.zona.m && !f ? h('p.aviso2', {}, h('img', { src: `img/ui/ico_${N.zona.m}.webp`, alt: '' }), di('Abre un modo nuevo: {0}', di(R.MODES[N.zona.m].name))) : null, moch, VB.amigos.botonNivel(n), U.ticket(di(f ? 'Jugar otra vez' : 'Jugar'), () => { if (moch && moch.falta()) return; s.end(); juega(n, moch ? moch.sel() : []); }));
    s.el.classList.add('nivel'); s.el.querySelector('.ticket').focus({ preventScroll: true }); s.el.addEventListener('pointerdown', e => { if (e.target === s.el) s.end(); }); s.el.querySelectorAll('.face').forEach(e => e.style.setProperty('--c', C.CAST[(N.rival || me).char].color));
  }

  /* ---------- jugar y resultado ---------- */
  async function juega(n, ayudas) {
    const { dicc, paint, recount } = VB.screens.piezas, LG = VB.logros, me = VB.screens.me; if (!(await dicc(VB.idioma.cur))) return mapa(); const N = prepara(n), M = { kind: 'camino', players: paint([{ ...me, id: 'yo', kind: 'me' }, ...(N.duelo ? [N.rival] : [])]), plan: [N.mode], i: 0, esc: [N.zona.k], dur: N.dur }, antes = LG.foto(), chis = VB.temporada.puntos(), es = VB.ayudas.estreno(n), clase = es && (!VB.ayudas.TIPO[es].antes || (ayudas || []).includes(es)) ? es : null; let fuera = false;
    const r = await VB.round.play({ mode: N.mode, seed: N.seed, dur: N.dur, me: M.players[0], others: M.players.slice(1), level: N.bot, opt: N.opt, zona: N.zona.k, tramp: N.tramp, ayudas: { clase, antes: ayudas || [], pts: N.duelo || N.k === 'pts' }, meta: { k: N.k, v: N.v, min: N.min, medio: S.c[n] ? 0 : N.medio, txt: N.duelo ? lema(N) : N.tipo === 'pal' ? di('Palabras') : N.tipo === 'lar' ? di('De {0} letras o más', N.min) : di('Puntos') }, onQuit: () => { fuera = true; mapa(); } }); if (fuera) return;
    const res = R.tally(N.mode, M.players, r.logs, r.field), yo = res.find(x => x.id === 'yo'), el = res.find(x => x.id === 'rival'), hecho = N.k === 'pts' ? yo.sum : yo.words.filter(x => x.w.length >= N.min).length, gana = !el || yo.sum > el.sum, faros = gana ? Math.max(el ? 1 : 0, N.v.filter(v => hecho >= v).length) : 0, eran = S.f[n] || 0, mas = Math.max(0, faros - eran), medio = yo.words.length >= N.medio, ya = !!S.c[n], teniaJ = !!S.j[n]; M.medio = { n: N.medio, nuevo: medio && !ya, ya }; /* El jamón, como el chorizo: uno por nivel. */ M.jamon = { ya: teniaJ, da() { S.j[n] = 1; guarda(); } };
    /* La mejor marca de cada nivel superado, para compararla con los amigos; con su idioma, que cambia el tablero. */ if (faros && !(S.m[n] && S.m[n].p >= yo.sum)) { S.m[n] = { p: yo.sum, l: VB.idioma.cur }; guarda(); }
    LG.ronda(yo, N.mode, N.dur); if (el) LG.partida({ puntos: yo.sum, gana, rivales: 1 }); if (mas) { S.f[n] = faros; guarda(); LG.apunta({ faros: mas }); VB.temporada.chispas(mas); if (N.i === 4) P.da(N.zona.da[0]); if (N.i === 9) P.da(N.zona.da[1]); if (!eran) VB.ayudas.nivel(N.i); }
    if (M.medio.nuevo) { S.c[n] = 1; guarda(); LG.apunta({ chorizos: 1 }); VB.temporada.chispas(CHISPAS); }
    await recount(M, { mode: N.mode, letters: r.letters, res }, r.field); fin(N, { sello: S.j[n] ? (teniaJ ? 'ya' : 'nuevo') : '', chori: S.c[n] ? (ya ? 'ya' : 'nuevo') : '', nuevo: !eran && S.f[n] && N.i === 9 ? N.zona.m : null, faltan: S.c[n] ? 0 : N.medio - yo.words.length, hecho, gana, faros, yo, el, antes, chis });
  }
  /* Se abre un modo: se presenta al acabar los premios. */
  async function estrena(m) {
    const { emblem } = VB.screens.piezas, M = R.MODES[m]; let fin; const p = new Promise(r => (fin = r)), b = U.ticket(di('Seguir'), () => fin()), el = h('div.veil.regalo.modo', { role: 'dialog', 'aria-modal': 'true', 'aria-label': di('Modo nuevo') }, h('div.rayos', { 'aria-hidden': 'true' }), h('div.caja', {}, h('h2', {}, di('Modo nuevo')), h('div.obj', {}, emblem(m)), h('b.nom', {}, di(M.name)), h('p.lema', {}, di(M.sub)), h('p.small', {}, di('Ya puedes jugarlo también contra la peña.')), b));
    el.cierra = () => fin(); document.querySelector('#app').append(el); b.focus({ preventScroll: true }); A.play('level', 3); VB.fx.rain(60); VB.fx.confetti(innerWidth / 2, innerHeight * 0.4, 70, 600); await p; el.classList.add('bye'); await wait(190); el.remove();
  }
  /* Si quedan ventajas que activar, se pasa por la ficha; si no, directo a jugar. */
  const repite = n => { const N = nivel(n); return VB.ayudas.mochila({ pts: N.duelo || N.k === 'pts' }) ? mapa({ abre: n }) : juega(n); };
  /* Los sellos de la tarjeta: «pata negra» por el tablero entero y, más pequeño, el del chorizo. El del chorizo va en el mismo sitio si está solo; con los dos, primero el chorizo, a la izquierda (espejo: el tampón viene desde ese lado), y luego el jamón.
     El tampón baja de frente a la tarjeta, apoya un canto, bascula hasta quedar plano justo sobre la huella y se despega por el otro canto.
     Son 28 cuadros (arte/sello.py), 500 px por cuadro y 7 por fila. La goma mide lo que el sello: 1,22 de los 4,2 que abarca el cuadro. */
  const SELLO = { n: 28, col: 7, ms: 38, toca: 8, plano: 11, u: 0.765, ancho: 4.2, centro: 0.8 }; let tampon = null;
  async function estampa(el, s, espejo) {
    const K = SELLO, carta = s.closest('.cartela'), marca = () => { s.classList.add('on'); A.play('boom'); A.buzz([45, 30, 20]); }; if (VB.calm()) return marca();
    try { await tampon.decode(); } catch { return marca(); } if (!el.isConnected) return;
    const z = VB.z, r = s.getBoundingClientRect(), c = carta.getBoundingClientRect(), u = s.offsetWidth * K.u, L = u * K.ancho, x = r.left + r.width / 2, y = r.top + r.height / 2, t = h('div.tampon', { 'aria-hidden': 'true', style: { width: L + 'px', height: L + 'px', left: x / z + (espejo ? -1 : 1) * u * K.centro - L / 2 + 'px', top: y / z - u * K.centro - L / 2 + 'px', backgroundSize: `${K.col * 100}% auto`, transform: espejo ? 'scaleX(-1)' : '' } });
    carta.style.transformOrigin = `${(x - c.left) / z}px ${(y - c.top) / z}px`; let q = -1; const t0 = performance.now(), pon = n => { t.style.backgroundPosition = `${-(n % K.col) * L}px ${-Math.floor(n / K.col) * L}px`; }; pon(0); el.append(t); A.play('slide');
    while (el.isConnected) { const n = Math.floor((performance.now() - t0) / K.ms); if (n >= K.n) break; if (n !== q) { pon(n); if (q < K.toca && n >= K.toca) A.play('tick'); if (q < K.plano && n >= K.plano) { marca(); carta.classList.add('golpe'); } q = n; } await new Promise(requestAnimationFrame); }
    t.remove(); if (q < K.plano) marca(); carta.classList.remove('golpe');
  }
  async function fin(N, q) {
    const { fija, lamp } = VB.screens.piezas, me = VB.screens.me, w = Math.min(VB.W, 460) * 0.3, n = h('b.sum', { 'data-v': 0 }, '0'), L = N.v.map(v => h('li', {}, lamp(), h('b', {}, v))), logros = h('ul.logros.desfile'), a = C.avatar(me.char, me.acc, w, w * 1.2, q.faros ? 'dance' : 'sad'), sig = q.faros && N.n + 1 < TOT;
    const que = N.duelo ? di('{0}: {1}', N.rival.name, q.el.sum) : N.k === 'pts' ? di('puntos') : N.min > 3 ? di('de {0} letras o más', N.min) : di('palabras');
    let ido = false; const va = f => async () => { if (ido) return; ido = true; await VB.anuncios.pausa('nivel'); f(); };
    const pie = q.faros ? [U.ticket(di(sig ? 'Siguiente nivel' : 'Al mapa'), va(() => mapa({ de: N.n }))), h('div.two', {}, U.plain(di('Repetir'), va(() => repite(N.n))), U.plain(di('Al mapa'), va(() => mapa())))] : [U.ticket(di('Otra vez'), va(() => repite(N.n))), VB.anuncios.boton('ayuda', di('Un potenciador'), () => VB.ayudas.regala()), U.plain(di('Al mapa'), va(() => mapa()))].filter(Boolean); A.music('fin', 3); if (q.sello === 'nuevo' || q.chori === 'nuevo') { tampon = new Image(); tampon.src = 'img/ui/tampon.webp'; }
    const el = await U.show(() => fija('fin', h('h1', {}, q.faros ? di('¡Nivel superado!') : N.duelo && !q.gana ? di('Esta vez gana {0}', N.rival.name) : di('¡Casi, casi!')), [h('div.cartela' + (q.sello ? '.consello' : '') + (q.chori ? '.conchori' : ''), {}, q.chori ? h('img.sello.chico' + (q.chori === 'ya' ? '.on' : ''), { src: 'img/ui/sello_chorizo.webp', alt: di('Chorizo conseguido') }) : null, q.sello ? h('img.sello.pata' + (q.sello === 'ya' ? '.on' : ''), { src: 'img/ui/sello.webp', alt: di('Pata negra') }) : null, a, h('div', {}, n, h('p', {}, que), h('ol.goals', {}, L), q.chori ? null : h('p.chori', {}, h('img', { src: 'img/ui/chorizo.webp', alt: '' }), di(q.faltan === 1 ? 'Te ha faltado una palabra' : 'Te han faltado {0} palabras', q.faltan)))), logros], pie), { scene: (N.mode === 'apagon' ? 'apagon' : 'plaza') + (N.zona.k === 'plaza' ? '' : '@' + N.zona.k) });
    U.count(n, q.hecho, 900); if (!q.faros) A.play('repe'); for (let i = 0; i < q.faros; i++) { await wait(430); if (!el.isConnected) return; L[i].classList.add('lit'); A.play('level', i + 1); A.buzz([20, 30, 40]); const b = L[i].getBoundingClientRect(); VB.fx.confetti(b.left + b.width / 2, b.top + 12, 18 + i * 12, 380 + i * 60); } if (q.faros === 3) VB.fx.rain(60);
    for (const [k, c, espejo] of [[q.chori, '.chico', !!q.sello], [q.sello, '.pata', false]]) if (k === 'nuevo') { await wait(420); if (!el.isConnected) return; await estampa(el, el.querySelector('.cartela .sello' + c), espejo); if (!el.isConnected) return; }
    if (q.sello === 'nuevo' || q.chori === 'nuevo') await wait(400);
    await wait(500); if (el.isConnected) await VB.logros.desfile(logros, q.antes, { extra: () => VB.temporada.cierre(q.chis) }); if (el.isConnected) await P.entrega(); if (q.nuevo && el.isConnected) await estrena(q.nuevo);
  }
  VB.camino = { ZONAS, PUERTA, POR, TOT, S, guarda, suma, abierto, actual, pueblo, abiertas, modo, bromas, BROMA, trasDe, estrena, nivel, prepara, mapa, ficha, juega, curva };
}
