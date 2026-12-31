/* Las bromas (en el código, trampas): al cabo de un rato cada cual recibe una, y antes quien va por detrás. Al lanzarla molesta a todos los demás
   unos segundos. Estorban a la vista, pero el tablero sigue funcionando siempre: nunca cambian letras ni bloquean el dedo. */
{
  const { h, di, rng, lerp, clamp } = VB, TAU = Math.PI * 2, U = VB.ui, A = VB.audio, D_ = () => VB.dpr;
  /* s: segundos que dura. f: fuerza; las de más fuerza le salen sobre todo a quien va perdiendo. */
  const TIPO = {
    globos: { n: 'Globos', q: 'Tapan casillas. Tócalos y explotan.', s: 9, f: 2 }, confeti: { n: 'Confeti', q: 'No para de caer.', s: 8, f: 1 }, remolino: { n: 'Remolino', q: 'Las letras dan vueltas.', s: 8, f: 2 }, espejo: { n: 'Espejo', q: 'Letras del revés.', s: 8, f: 2 },
    grietas: { n: 'Mazazo', q: 'Azulejos agrietados.', s: 9, f: 1 }, tinta: { n: 'Tinta de calamar', q: 'Manchurrones que se van borrando.', s: 8, f: 3 }, humo: { n: 'Humo', q: 'Una nube se pasea por el tablero.', s: 8, f: 2 }, meneo: { n: 'Meneo', q: 'El tablero no se está quieto.', s: 7, f: 1 }
  };
  const IDS = Object.keys(TIPO), IM = {}; const im = k => { if (IM[k]) return IM[k]; const i = IM[k] = new Image(); i.src = `img/trampas/${k}.webp`; return i; }, ok = i => i.complete && i.naturalWidth;
  const carga = () => { IDS.forEach(k => im('tr_' + k)); ['gl_rojo', 'gl_azul', 'gl_yema', 'gl_verde', 'mancha'].forEach(im); };

  /* ---------- reparto ---------- */
  /* Se llena con el tiempo: unos 13 s para quien va último y unos 26 para quien va primero. atras: 0 primero, 1 último. */
  class Reparto {
    constructor(seed) { this.r = rng(seed); this.v = this.r() * 0.18; this.k = null; }
    step(dt, atras) { if (this.k) return null; this.v += dt / lerp(26, 13, atras) * (0.85 + this.r() * 0.3); if (this.v < 1) return null; this.v = 0; const b = []; for (const k of IDS) for (let i = 0; i < 2 + Math.round(TIPO[k].f * atras * 2) + (TIPO[k].f === 1 ? Math.round((1 - atras) * 4) : 0); i++) if (k !== this.ult) b.push(k); return (this.k = this.ult = this.r.pick(b)); }
    usa() { const k = this.k; this.k = null; return k; }
  }
  /* Puesto de cada cual, de 0 (primero) a 1 (último). */
  const atras = (id, S) => { const v = Object.entries(S), n = v.length - 1; return n < 1 ? 0.5 : v.filter(([k, p]) => k !== id && p > S[id]).length / n; };

  /* ---------- lo que se ve en el tablero de quien la sufre ---------- */
  class Efecto {
    constructor(k, seed, view) { const n = view.G.n, r = rng(seed); this.k = VB.calm() && (k === 'meneo' || k === 'remolino') ? 'grietas' : k; this.t = 0; this.s = TIPO[k].s; this.r = r; const c = r.shuffle([...Array(n).keys()]);
      if (this.k === 'globos') this.G = [...Array(Math.min(6, Math.round(n * 0.32)))].map((_, i) => ({ i: c[i], x: 0, y: 0, k: ['gl_rojo', 'gl_azul', 'gl_yema', 'gl_verde'][i % 4], p: r() * 6, d: i * 0.13 }));
      if (this.k === 'grietas') { this.C = {}; for (const i of c.slice(0, Math.round(n * 0.62))) this.C[i] = grieta(r); }
      if (this.k === 'tinta') this.M = c.slice(0, n > 20 ? 4 : 3).map((i, j) => ({ i, s: 1.5 + r() * 0.55, a: r() * 6, d: j * 0.22 }));
      if (this.k === 'humo') this.H = [...Array(16)].map(() => ({ a: r() * 6, b: r() * 6, u: r(), v: r(), s: 0.75 + r() * 0.6 }));
      if (this.k === 'confeti') this.P = [...Array(90)].map(() => ({ x: r(), y: r(), v: 0.28 + r() * 0.3, w: 4 + r() * 6, p: r() * 6, s: 0.16 + r() * 0.12, c: VB.fx.COL[r.int(7)] }));
      if (this.k === 'remolino') this.W = [...Array(n)].map(() => (r() < 0.5 ? -1 : 1) * (1.5 + r() * 1.5));
      if (this.k === 'espejo') this.E = [...Array(n)].map(() => r.int(3)); }
    /* Entra y sale suave. */
    get e() { return clamp(this.t / 0.45, 0, 1) * clamp((this.s - this.t) / 0.7, 0, 1); }
    step(dt) { this.t += dt; return this.t < this.s; }
    /* Meneo: desplaza y ladea el tablero entero. Los toques siguen al dibujo porque view.pos usa lo mismo. */
    marco(R) { if (this.k !== 'meneo') return null; const e = this.e, t = this.t; return [Math.sin(t * 3.1) * R * 0.17 * e, Math.sin(t * 4.3 + 1) * R * 0.34 * e]; }
    /* Giro y espejo de la letra de la casilla i. */
    letra(i) { const e = this.e; if (this.k === 'remolino') return [this.t * this.W[i] * e + Math.sin(this.t * 2 + i) * 0.4 * e, 1, 1]; if (this.k === 'espejo') { const q = lerp(1, -1, VB.ease.io(clamp(e * 1.4, 0, 1))); return this.E[i] === 0 ? [0, q, 1] : this.E[i] === 1 ? [0, 1, q] : [0, q, q]; } if (this.k === 'meneo') return [Math.sin(this.t * 7 + i) * 0.2 * e, 1, 1]; return null; }
    /* Explota el globo que haya bajo el dedo. */
    toca(x, y, view) { if (this.k !== 'globos') return; const R = view.R; for (const g of this.G) if (!g.fin && g.y && Math.hypot(x - g.x, (y - g.y) * 0.85) < R * 0.95) { g.fin = 1; const b = view.cv.getBoundingClientRect(), c = { gl_rojo: '#f0243c', gl_azul: '#2f62f0', gl_yema: '#ffc21f', gl_verde: '#1fb060' }[g.k]; const X = b.left + g.x * VB.z, Y = b.top + g.y * VB.z; VB.fx.sparks(X, Y, 9, c, 300); VB.fx.ring(X, Y, R * VB.z, '#fff8ef', 5); A.play('pop', 2); A.buzz(12); return; } }
    /* Encima de los azulejos. */
    pinta(g, view, D) {
      const { R } = view, e = this.e, t = this.t, U_ = view.U;
      if (this.k === 'grietas') for (const i in this.C) { const [x, y] = view.pos(+i), z = clamp((t - (i % 5) * 0.06) / 0.16, 0, 1) * clamp((this.s - t) / 0.7, 0, 1); if (!z) continue; g.save(); g.translate(x, y); g.globalAlpha = z; raja(g, this.C[i], R * 0.8); g.restore(); }
      if (this.k === 'tinta') for (const m of this.M) { const I = im('mancha'), u = clamp((t - m.d) / 0.16, 0, 1); if (!ok(I) || !u) continue; const [x, y] = view.pos(m.i), S = R * 2 * m.s * VB.ease.back(u), cae = Math.max(0, t - 1.5) * R * 0.05; g.save(); g.translate(x, y + cae); g.rotate(m.a); g.globalAlpha = clamp((this.s - t) / (this.s - 2.4), 0, 1) * 0.96; g.drawImage(I, -S / 2, -S / 2, S, S); g.restore(); }
      if (this.k === 'globos') for (const b of this.G) { const I = im(b.k); if (!ok(I) || b.fin || t < b.d) continue; const [cx, cy] = view.pos(b.i), u = clamp((t - b.d) / 0.8, 0, 1), s = clamp((this.s - t) / 0.7, 0, 1), W = R * 1.72, H_ = W * I.naturalHeight / I.naturalWidth; b.x = cx + Math.sin(t * 1.1 + b.p) * R * 0.55; b.y = lerp(view.H + W, cy + Math.cos(t * 0.9 + b.p) * R * 0.35, VB.ease.out(u)) - (1 - s) * view.H * 0.9; g.save(); g.translate(b.x, b.y); g.rotate(Math.sin(t * 1.4 + b.p) * 0.09); g.globalAlpha = 0.97; g.drawImage(I, -W / 2, -H_ * 0.39, W, H_); g.restore(); }
      if (this.k === 'humo') { const N = nube(); g.save(); g.beginPath(); g.roundRect(view.cx - U_, view.cy - U_, U_ * 2, U_ * 2, U_ * 0.16); g.clip(); for (const p of this.H) { const x = view.cx + Math.sin(t * 0.55 + p.a * 0.35) * U_ * 0.62 + (p.u - 0.5) * U_ * 0.95, y = view.cy + Math.cos(t * 0.43 + p.a * 0.2) * U_ * 0.5 + (p.v - 0.5) * U_ * 0.85, S = U_ * p.s * (0.9 + 0.1 * Math.sin(t * 1.5 + p.b)); g.globalAlpha = 0.62 * e; g.drawImage(N, x - S / 2, y - S / 2, S, S); } g.restore(); }
      if (this.k === 'confeti') { g.save(); g.beginPath(); g.roundRect(view.cx - U_, view.cy - U_, U_ * 2, U_ * 2, U_ * 0.16); g.clip(); for (const p of this.P) { const y = ((p.y + t * p.v) % 1.1 - 0.05) * U_ * 2 + view.cy - U_, x = view.cx - U_ + ((p.x + Math.sin(t * 1.3 + p.p) * 0.05 + 1) % 1) * U_ * 2, f = Math.cos(t * p.w + p.p), S = U_ * p.s; g.save(); g.translate(x, y); g.rotate(p.p + t * 0.8); g.scale(1, f); g.globalAlpha = e; g.fillStyle = f > 0 ? p.c : VB.mix(p.c, '#3b0a26', 0.34); g.fillRect(-S / 2, -S * 0.32, S, S * 0.64); g.restore(); } g.restore(); }
    }
  }
  /* Grieta: un golpe con ramas que llegan al canto y esquirlas sueltas. */
  function grieta(r) { const c = [(r() - 0.5) * 0.7, (r() - 0.5) * 0.7], L = []; const n = 5 + r.int(3), a0 = r() * TAU; for (let i = 0; i < n; i++) { let a = a0 + i / n * TAU + (r() - 0.5) * 0.5, x = c[0], y = c[1]; const P = [[x, y]]; for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 0.3; y += Math.sin(a) * 0.3; P.push([clamp(x, -0.98, 0.98), clamp(y, -0.98, 0.98)]); if (Math.abs(x) > 0.98 || Math.abs(y) > 0.98) break; } L.push(P); } const E = [...Array(3)].map(() => { const x = (r() - 0.5) * 1.5, y = (r() - 0.5) * 1.5, s = 0.12 + r() * 0.16, b = r() * TAU; return [0, 1.9, 4.1].map(q => [x + Math.cos(q + b) * s, y + Math.sin(q + b) * s]); }); return { L, E }; }
  function raja(g, c, a) {
    g.lineJoin = g.lineCap = 'round'; const tr = (w, col, d) => { g.lineWidth = a * w; g.strokeStyle = col; for (const P of c.L) { g.beginPath(); P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * a + d, y * a + d)); g.stroke(); } };
    tr(0.11, 'rgba(255,255,255,.85)', a * 0.04); tr(0.1, '#7a3c22', 0); tr(0.045, '#24100c', 0); for (const E of c.E) { g.beginPath(); E.forEach(([x, y]) => g.lineTo(x * a, y * a)); g.closePath(); g.fillStyle = '#c98a5a'; g.fill(); g.lineWidth = a * 0.04; g.strokeStyle = '#5a2a18'; g.stroke(); }
  }
  let nb; function nube() { if (nb) return nb; nb = document.createElement('canvas'); nb.width = nb.height = 128; const g = nb.getContext('2d'), q = g.createRadialGradient(64, 60, 4, 64, 64, 64); q.addColorStop(0, 'rgba(252,248,255,.98)'); q.addColorStop(0.5, 'rgba(226,218,240,.86)'); q.addColorStop(1, 'rgba(206,196,226,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return nb; }

  /* ---------- botón para lanzarla ---------- */
  function boton(k, lanza) {
    const T = TIPO[k], b = h('button.trampa', { type: 'button', 'aria-label': di('Lanzar broma: {0}', di(T.n)) }, h('img', { src: `img/trampas/tr_${k}.webp`, alt: '', draggable: 'false' }), h('span', {}, di(T.n))); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (b.usada) return; b.usada = true; b.classList.add('sale'); lanza(k); setTimeout(() => b.remove(), 420); }); b.addEventListener('click', e => { if (!e.detail && !b.usada) { b.usada = true; lanza(k); b.remove(); } }); return b;
  }
  /* Aviso a quien la recibe. */
  function aviso(el, k, quien) { const a = h('div.aviso', { role: 'status' }, h('img', { src: `img/trampas/tr_${k}.webp`, alt: '' }), h('div', {}, h('b', {}, di(TIPO[k].n)), h('small', {}, di('De parte de {0}', quien)))); el.append(a); setTimeout(() => a.classList.add('bye'), 1700); setTimeout(() => a.remove(), 2100); }
  VB.trampas = { TIPO, IDS, Reparto, Efecto, atras, boton, aviso, carga };
}
