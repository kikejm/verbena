/* La racha: palabras seguidas, cada una antes de que se apague la anterior. Tres niveles: a la 3.ª el tablero prende,
   a la 6.ª arde y a la 10.ª se desata (el fuego va cambiando entre
   naranja, rojo y verde, con cohetes y la pantalla encendida). Las llamas van por detrás del marco, así nunca tapan las letras. No da puntos: es fiesta. */
{
  const { h, di, clamp } = VB, A = VB.audio, TAU = Math.PI * 2;
  /* Segundos que hay para encadenar la siguiente palabra. */
  const VENTANA = 10;
  const NIVEL = n => (n >= 10 ? 3 : n >= 6 ? 2 : n >= 3 ? 1 : 0);
  const NOMBRE = [null, '¡Racha!', '¡Que arde!', '¡Fuego!'];
  /* Por nivel: llama de fuera, de dentro y corazón (cada una, abajo y punta), y resplandor. */
  const TINTA = [null,
    { c: [['#f0451c', '#ff7a1a'], ['#ff9d1f', '#ffc21f'], ['#ffe36b', '#fff6c2']], luz: '255,140,30', chispa: '#ffc21f' },
    { c: [['#c9141f', '#ff4a1a'], ['#ff6a1a', '#ffb01f'], ['#ffd23a', '#fff1a8']], luz: '255,80,20', chispa: '#ff7a1a' },
    { c: [['#0b8a37', '#1fc44f'], ['#38d455', '#93f06a'], ['#dcffb0', '#f8ffe6']], luz: '60,220,90', chispa: '#8cf06a' }];
  /* En el tercer nivel el color no se queda quieto: rojo, verde y naranja, fundiéndose uno en otro. */
  const CICLO = [TINTA[2], TINTA[3], TINTA[1]], DURA = 1.1;
  const tono = (lv, desde) => {
    if (lv !== 3 || VB.calm()) return { A: TINTA[lv], B: null, f: 0 };
    const u = ((performance.now() - desde) / 1000 / DURA) % 3, k = Math.floor(u), f = clamp((u - k - 0.35) / 0.65, 0, 1);
    return { A: CICLO[k], B: CICLO[(k + 1) % 3], f: f * f * (3 - 2 * f) };
  };
  const manda = M => (M.B && M.f > 0.5 ? M.B : M.A);
  const luz = M => (M.B ? M.A.luz.split(',').map((x, i) => Math.round(+x + (M.B.luz.split(',')[i] - x) * M.f)).join(',') : M.A.luz);
  /* Pinta con el color vigente; si está cambiando, el siguiente encima, cada vez más presente. */
  const fundido = (g, M, pinta) => { const a = g.globalAlpha; pinta(M.A); if (M.B && M.f > 0.01) { g.globalAlpha = a * M.f; pinta(M.B); g.globalAlpha = a; } };
  /* Cada lengua de fuego se dibuja una vez y luego solo se estira y se mece. */
  const HECHAS = {}, lengua = (abajo, punta) => HECHAS[abajo + punta] || (HECHAS[abajo + punta] = (() => {
    const k = document.createElement('canvas'); k.width = 64; k.height = 128; const g = k.getContext('2d'), r = g.createLinearGradient(0, 128, 0, 0); r.addColorStop(0, abajo); r.addColorStop(0.45, abajo); r.addColorStop(1, punta); g.fillStyle = r;
    g.beginPath(); g.moveTo(32, 127); g.bezierCurveTo(1, 124, 0, 86, 17, 63); g.bezierCurveTo(31, 45, 27, 27, 41, 1); g.bezierCurveTo(43, 31, 63, 49, 61, 85); g.bezierCurveTo(61, 111, 52, 126, 32, 127); g.fill(); return k;
  })());
  /* Una llama de tres capas con el pie en (x, y). */
  function llama(g, x, y, ancho, alto, M, sesgo) {
    fundido(g, M, P => P.c.forEach(([a, b], i) => { const e = [1, 0.66, 0.38][i], w = ancho * e, hh = alto * e; g.save(); g.translate(x, y); g.transform(1, 0, -sesgo * (1 + i * 0.4), 1, 0, 0); g.drawImage(lengua(a, b), -w / 2, -hh, w, hh); g.restore(); }));
  }
  /* El fuego de un icono: lo lleva tu cara y es lo que ven los demás en tu ficha. Prende y se apaga poco a poco,
     por detrás de la cara. Todas las auras comparten el mismo reloj, que se para cuando no arde ninguna. */
  const VIVAS = new Set(); let girando = false, antes = 0, reloj = 0;
  const gira = ahora => { const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora; if (!VB.calm()) reloj += dt; for (const a of VIVAS) a.paso(dt); if (!VIVAS.size) return (girando = false); };
  class Aura {
    constructor(caja, cara) { this.caja = caja; this.cara = cara; this.lv = 0; this.tinta = 1; this.i = 0; this.empuje = 0; this.k = h('canvas.aura', { 'aria-hidden': 'true' }); this.g = this.k.getContext('2d'); caja.insertBefore(this.k, caja.firstChild);
      /* la caja del conteo de palabras, si la ficha la tiene: le salen púas de fuego de su mismo color */
      this.marca = caja.classList.contains('chip') ? caja.querySelector(':scope > b') : null; if (this.marca) { this.p = h('canvas.puas', { 'aria-hidden': 'true' }); this.pg = this.p.getContext('2d'); caja.insertBefore(this.p, this.marca); }
    }
    /* Púas alrededor de la caja, de lado a lado: largas hacia los costados, cortas por arriba. */
    puas() {
      const { marca: b, p, pg: g, D = 2, lv } = this, bw = b.offsetWidth, bh = b.offsetHeight, L = 24, A = 18; if (!bw) return;
      const W = bw + L * 2, H = bh + A * 2; if (p.width !== Math.round(W * D) || p.height !== Math.round(H * D)) { p.width = Math.round(W * D); p.height = Math.round(H * D); p.style.width = W + 'px'; p.style.height = H + 'px'; }
      p.style.left = b.offsetLeft - L + 'px'; p.style.top = b.offsetTop - A + 'px'; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); if (this.i <= 0) return;
      const color = this.caja.style.getPropertyValue('--c').trim() || '#e4572e', claro = VB.mix(color, '#ffffff', 0.55), t = reloj, brio = (0.45 + 0.55 * this.i) * (1 + this.empuje * 0.45) * [0, 0.72, 0.9, 1.1][lv];
      const pua = (x, y, giro, ancho, largo, k) => { const late = 0.74 + 0.26 * Math.sin(t * (9 + k % 4) + k * 2.7) + 0.14 * Math.sin(t * 15 + k * 1.3), l = largo * brio * late; g.save(); g.translate(x, y); g.rotate(giro + Math.sin(t * 6 + k) * 0.08); g.drawImage(lengua(color, claro), -ancho / 2, -l, ancho, l); g.restore(); };
      g.globalAlpha = Math.min(1, this.i * 1.3); const x0 = L, x1 = L + bw, y0 = A, y1 = A + bh, ym = (y0 + y1) / 2, q = Math.PI / 2;
      /* costados: abanico que sale hacia fuera y algo hacia arriba */
      [[-q + 0.75, y0 + 3, 16], [-q + 0.2, ym, 22], [-q - 0.35, y1 - 3, 17]].forEach(([a, y, l], k) => { pua(x0 + 4, y, a, 10, l, k); pua(x1 - 4, y, -a, 10, l, k + 5); });
      /* por arriba, de izquierda a derecha */
      const n = 5; for (let k = 0; k < n; k++) { const u = k / (n - 1); pua(x0 + 5 + u * (bw - 10), y0 + 4, (u - 0.5) * 1.1, 9, 13 + (k % 2) * 4, k + 11); }
      /* la caja se ensancha con su propio color, para que las púas nazcan de ella */
      g.fillStyle = color; g.beginPath(); g.roundRect ? g.roundRect(x0 - 3, y0 - 2, bw + 6, bh + 4, 11) : g.rect(x0 - 3, y0 - 2, bw + 6, bh + 4); g.fill(); g.globalAlpha = 1;
    }
    pon(lv) {
      if (lv === this.lv) return; if (lv === 3) this.desde = performance.now(); if (lv > this.lv) this.empuje = 1; this.lv = lv; if (lv) this.tinta = lv;
      const S = this.cara.offsetWidth; if (!S) return; const D = Math.min(2, VB.dpr || 1); this.S = S; this.W = S * 2.5;
      /* el fuego rodea el marco: su radio depende de si lleva uno puesto */
      this.R = this.cara.classList.contains('marco') ? S * 0.68 : S * 0.5 + 4;
      if (this.k.width !== Math.round(this.W * D)) { this.k.width = this.k.height = Math.round(this.W * D); this.D = D; this.k.style.width = this.k.style.height = this.W + 'px'; }
      this.k.style.left = this.cara.offsetLeft + S / 2 - this.W / 2 + 'px'; this.k.style.top = this.cara.offsetTop + S / 2 - this.W / 2 + 'px';
      VIVAS.add(this); if (!girando) { girando = true; antes = performance.now(); VB.ritmo.pon(gira, 2); }
    }
    paso(dt) {
      this.i += ((this.lv ? 1 : 0) - this.i) * Math.min(1, dt * (this.lv ? 6 : 2.6)); this.empuje *= Math.exp(-dt * 2.6);
      const { g, S, W, D, R, tinta: lv } = this; if (!this.k.isConnected) { VIVAS.delete(this); return; }
      g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, W);
      if (!this.lv && this.i < 0.015) { this.i = 0; if (this.marca) this.puas(); VIVAS.delete(this); return; }
      if (this.marca) this.puas();
      const c = W / 2, brio = (0.4 + 0.6 * this.i) * (1 + this.empuje * 0.5), largo = S * [0, 0.27, 0.37, 0.52][lv] * brio, t = reloj, M = tono(lv, this.desde);
      g.globalAlpha = Math.min(1, this.i * 1.25);
      const r = g.createRadialGradient(c, c, R * 0.8, c, c, R * 1.65); r.addColorStop(0, `rgba(${luz(M)},.8)`); r.addColorStop(1, `rgba(${luz(M)},0)`); g.fillStyle = r; g.fillRect(0, 0, W, W);
      /* corona de lenguas: salen del marco hacia fuera y se van hacia arriba; abajo son más cortas */
      const m = [0, 16, 19, 23][lv];
      for (let k = 0; k < m; k++) {
        const a = k / m * TAU + t * 0.35, ox = Math.cos(a), oy = Math.sin(a), dx = ox * 0.75, dy = oy * 0.75 - 0.7, arriba = (1 - oy) / 2;
        const late = 0.72 + 0.2 * Math.sin(t * (8 + k % 3) + k * 2.1) + 0.18 * Math.sin(t * 13 + k * 4.7);
        g.save(); g.translate(c + ox * (R - 3), c + oy * (R - 3)); g.rotate(Math.atan2(dx, -dy)); llama(g, 0, 2, S * 0.3, largo * (0.45 + 0.75 * arriba) * late, M, Math.sin(t * 5 + k) * 0.14); g.restore();
      }
      /* aro incandescente pegado al marco */
      fundido(g, M, P => { for (const [ancho, color] of [[7, P.c[0][0]], [4, P.c[1][1]], [1.6, P.c[2][1]]]) { g.strokeStyle = color; g.lineWidth = ancho * (1 + this.empuje * 0.5) * (S / 52); g.beginPath(); g.arc(c, c, R + 1, 0, TAU); g.stroke(); } });
      if (!VB.calm()) for (let k = 0; k < lv + 2; k++) { const q = (t * (0.85 + k * 0.17) + k * 0.41) % 1; g.fillStyle = manda(M).chispa; g.globalAlpha = (1 - q) * this.i; g.beginPath(); g.arc(c + Math.sin(k * 9.7 + t) * R, c - R * 0.4 - q * S * 0.7, 1.7 * (1 - q * 0.5), 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }
  }
  class Hoguera {
    /* «avisa(nivel)» se llama cada vez que cambia el fuego, para contárselo al resto de la sala. */
    constructor(el, view, cv, avisa) {
      const fila = el.querySelector('.mine'); this.aura = new Aura(fila, fila.querySelector('.face')); this.avisa = avisa || (() => {});
      this.el = el; this.view = view; this.cv = cv; this.n = 0; this.lv = 0; this.tinta = 1; this.queda = 0; this.i = 0; this.empuje = 0; this.t = 0; this.ascuas = []; this.humo = []; this.run = false; this.acum = 0;
      this.lienzo = h('canvas.hoguera', { 'aria-hidden': 'true' }); this.g = this.lienzo.getContext('2d'); el.insertBefore(this.lienzo, cv);
      /* la penumbra va al fondo del todo: el fuego, que alumbra, queda por delante */
      this.sombra = h('div.sombra', { 'aria-hidden': 'true' }); el.insertBefore(this.sombra, el.firstChild);
      this.icono = h('canvas', { width: 72, height: 90 }); this.num = h('b', {}); this.nombre = h('span', {}); this.mecha = h('i');
      this.cartel = h('div.racha', { 'aria-hidden': 'true' }, this.icono, this.num, this.nombre, this.mecha); this.incendio = h('div.incendio', { 'aria-hidden': 'true' }); el.append(this.cartel, this.incendio); this.cohete = 0;
    }
    /* Palabra buena. Devuelve el nivel de fuego que queda encendido (0 si todavía no hay racha). */
    palabra(path) {
      this.n++; this.queda = VENTANA; const antes = this.lv; this.lv = NIVEL(this.n); if (this.n === 2) this.chispazo(path, '#ffc21f', 3);
      if (!this.lv) return 0;
      if (this.lv === 3 && antes < 3) this.desde = performance.now(); const T = manda(tono(this.lv, this.desde)); this.tinta = this.lv; this.empuje = 1; this.num.textContent = '×' + this.n; this.nombre.textContent = di(NOMBRE[this.lv]);
      this.cartel.dataset.lv = this.lv; this.cartel.classList.add('on'); this.cartel.classList.remove('pum'); void this.cartel.offsetWidth; this.cartel.classList.add('pum'); this.el.dataset.racha = this.lv;
      this.chispazo(path, T.chispa, 4 + this.lv * 2); this.coloca(); A.play('chispa', this.n);
      if (this.lv > antes) {
        A.play('arde', this.lv); A.buzz([20, 40, 20, 40, 60]); VB.ui.say(di('Racha de {0}', this.n)); this.aura.pon(this.lv); this.avisa(this.lv); this.grita(T);
        const [x, y] = this.arriba(); VB.fx.ring(x, y, this.view.U * VB.z, T.chispa); if (!VB.calm()) for (let k = 0; k < 34 + (this.lv === 3 ? 50 : 0); k++) this.ascua(this.lv === 3 ? 2.8 : 1.9);
        if (this.lv === 3) this.desata();
      }
      this.anda(); return this.lv;
    }
    /* El nombre del nivel, entre los puntos y el tablero. */
    grita(T) {
      const arriba = this.el.querySelector('.mine').getBoundingClientRect().bottom, abajo = this.arriba()[1] - 24 * VB.z;
      VB.fx.text(di(NOMBRE[this.lv]), innerWidth / 2, (arriba + abajo) / 2 + 12, { s: 32 + this.lv * 6, solo: 1, c: T.chispa, vy: -8, life: 1.35 });
    }
    /* El tercer nivel entra a lo grande: trueno, sacudida y cohetes. */
    desata() {
      A.play('boom'); A.buzz([60, 40, 60, 40, 140]); this.incendio.classList.add('on'); if (VB.calm()) return;
      this.el.classList.remove('shake'); void this.el.offsetWidth; this.el.classList.add('shake');
      for (let k = 0; k < 4; k++) setTimeout(() => { if (this.lv === 3) VB.fx.rocket(innerWidth * (k % 2 ? 0.92 : 0.08), innerHeight * 0.7, k < 2, innerWidth * (0.18 + 0.64 * Math.random()), innerHeight * (0.14 + 0.2 * Math.random())); }, k * 230);
    }
    /* Palabra que no vale, o se acabó el tiempo para encadenar. */
    falla() {
      const habia = this.lv; this.n = 0; this.lv = 0; this.queda = 0; if (!habia) return;
      this.aura.pon(0); this.avisa(0); this.incendio.classList.remove('on');
      this.cartel.classList.remove('on', 'urge'); delete this.el.dataset.racha; A.play('apaga');
      const { cx, cy, U } = this.view; if (!VB.calm()) for (let k = 0; k < 16; k++) this.humo.push({ x: cx + (Math.random() - 0.5) * U * 1.9, y: cy - U + 6, r: U * (0.05 + Math.random() * 0.07), vy: -22 - Math.random() * 30, vx: (Math.random() - 0.5) * 16, t: -Math.random() * 0.15, life: 0.8 + Math.random() * 0.5 });
    }
    paso(dt) {
      if (!this.n) return; this.queda -= dt; const f = clamp(this.queda / VENTANA, 0, 1); this.mecha.style.transform = `scaleX(${f})`; this.cartel.classList.toggle('urge', !!this.lv && this.queda < 3);
      if (this.queda <= 0) this.falla();
    }
    /* Fin de la ronda: se apaga sin reproche. */
    fin() { if (this.lv) { this.aura.pon(0); this.avisa(0); } this.incendio.classList.remove('on'); this.n = 0; this.lv = 0; this.cartel.classList.remove('on', 'urge'); delete this.el.dataset.racha; }
    quita() { this.fin(); this.run = false; this.i = 0; this.lienzo.remove(); this.cartel.remove(); this.incendio.remove(); this.sombra.remove(); }
    /* Prende las fichas de la palabra, por delante. */
    chispazo(path, c, n) {
      if (!path) return; const R = this.view.R * VB.z;
      path.forEach((i, k) => setTimeout(() => { const [x, y] = this.view.abs(i); VB.fx.sparks(x, y - R * 0.3, n, c, 190); if (this.n >= 3 && !VB.calm()) VB.fx.add({ k: 'puff', x, y: y - R * 0.2, c, a: 0.75, vy: -75, s: R * 0.42, life: 0.5 }); }, k * 45));
    }
    arriba() { const r = this.cv.getBoundingClientRect(), v = this.view; return [r.left + v.cx * VB.z, r.top + (v.cy - v.U) * VB.z]; }
    coloca() { this.cartel.style.top = this.cv.offsetTop + this.view.cy - this.view.U + 3 + 'px'; this.cartel.style.left = this.cv.offsetLeft + this.view.cx + 'px'; }
    ascua(brio = 1) { const { cx, cy, U } = this.view; this.ascuas.push({ x: cx + (Math.random() - 0.5) * U * 2, y: cy - U + 4, vx: (Math.random() - 0.5) * 40 * brio, vy: -(30 + Math.random() * 70) * brio, t: 0, life: 0.6 + Math.random() * 0.8, r: 1.2 + Math.random() * 2.2, c: (this.tinta === 3 ? CICLO[Math.floor(Math.random() * 3)] : TINTA[this.tinta]).chispa }); }
    anda() {
      if (this.run) return; this.run = true; let antes = performance.now();
      const f = ahora => { if (!this.run || !this.lienzo.isConnected) { this.run = false; return false; } const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora; this.pinta(dt); if (this.lv || this.i > 0.01 || this.ascuas.length || this.humo.length) return; this.run = false; this.i = 0; this.g.clearRect(0, 0, this.lienzo.width, this.lienzo.height); return false; };
      VB.ritmo.pon(f, 2);
    }
    pinta(dt) {
      const L = this.lienzo, v = this.view, W = this.el.clientWidth, H = this.cv.offsetHeight, D = Math.min(2, VB.dpr || 1), quieto = VB.calm(); if (!H) return;
      if (L.width !== Math.round(W * D) || L.height !== Math.round(H * D)) { L.width = Math.round(W * D); L.height = Math.round(H * D); L.style.width = W + 'px'; L.style.height = H + 'px'; }
      L.style.top = this.cv.offsetTop + 'px'; L.style.left = '0px'; this.coloca();
      if (!quieto) this.t += dt; this.i += ((this.lv ? 1 : 0) - this.i) * Math.min(1, dt * (this.lv ? 6 : 2.8)); this.empuje *= Math.exp(-dt * 3);
      const g = this.g, x0 = this.cv.offsetLeft, { cx, cy, U } = v, lv = this.tinta, M = tono(lv, this.desde), t = this.t;
      g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.translate(x0, 0);
      if (this.i > 0.01) {
        /* cuando queda poco para perderla, el fuego flaquea */
        const flojo = this.lv && this.queda < 3 ? 0.5 + 0.5 * this.queda / 3 : 1, alto = U * [0, 0.22, 0.34, 0.56][lv] * this.i * flojo * (1 + this.empuje * 0.55), top = cy - U;
        const r = g.createRadialGradient(cx, top + 10, 0, cx, top + 10, U * 1.25); r.addColorStop(0, `rgba(${luz(M)},${0.55 * this.i * flojo})`); r.addColorStop(1, `rgba(${luz(M)},0)`); g.fillStyle = r; g.fillRect(cx - U * 1.3, top - U * 1.3, U * 2.6, U * 2.6);
        const late = (k, a) => 0.62 + 0.24 * Math.sin(t * (7 + (k % 5)) + k * 2.3) + 0.2 * Math.sin(t * (11 + (k % 3) * 2) + k * 5.1) + a;
        const n = Math.max(8, Math.round(U * 2 / 21));
        for (let k = 0; k < n; k++) { const u = k / (n - 1); llama(g, cx - U + 12 + u * (U * 2 - 24), top + 13, 34 + (k % 3) * 5, 13 + alto * late(k, (k % 2) * 0.16), M, Math.sin(t * 3.1 + k * 1.7) * 0.2); }
        for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const y = top + 34 + k * (U * 2 - 50) / 6; llama(g, cx + s * (U - 3), y, 24, (10 + alto * 0.9) * late(k * 3 + s, 0) * (1 - k * 0.07), M, -s * (0.18 + 0.08 * Math.sin(t * 4 + k))); }
        /* en el tercer nivel saltan chispazos de las esquinas sin parar */
        if (lv === 3 && this.lv === 3 && !quieto && (this.cohete -= dt) <= 0) { this.cohete = 0.4 + Math.random() * 0.35; const r = this.cv.getBoundingClientRect(), s = Math.random() < 0.5 ? -1 : 1; VB.fx.sparks(r.left + (cx + s * U * (0.75 + Math.random() * 0.25)) * VB.z, r.top + (cy - U) * VB.z, 14, CICLO[Math.floor(Math.random() * 3)].chispa, 280); }
        /* lenguas sueltas que suben y se deshacen */
        if (!quieto) for (let k = 0; k < [0, 3, 6, 12][lv]; k++) { const q = (t * (0.9 + (k % 3) * 0.25) + k * 0.37) % 1, x = cx + Math.sin(k * 12.9) * U * 0.88 + Math.sin(t * 2 + k) * 7; g.globalAlpha = (1 - q) * this.i; llama(g, x, top - alto * (0.5 + q * 1.1), 14 * (1 - q * 0.6), 22 * (1 - q * 0.5), M, Math.sin(t * 5 + k) * 0.25); g.globalAlpha = 1; }
        if (this.lv && !quieto) { this.acum += dt * (6 + lv * 9); while (this.acum > 1) { this.acum--; this.ascua(); } }
      }
      this.ascuas = this.ascuas.filter(p => (p.t += dt) < p.life);
      for (const p of this.ascuas) { p.x += p.vx * dt + Math.sin(t * 6 + p.life * 20) * 0.3; p.y += p.vy * dt; g.globalAlpha = 1 - p.t / p.life; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); }
      this.humo = this.humo.filter(p => (p.t += dt) < p.life);
      for (const p of this.humo) { if (p.t < 0) continue; const q = p.t / p.life; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = (1 - q) * 0.55; g.fillStyle = '#8d7b83'; g.beginPath(); g.arc(p.x, p.y, p.r * (0.7 + q * 1.6), 0, TAU); g.fill(); }
      g.globalAlpha = 1;
      const ic = this.icono.getContext('2d'); ic.clearRect(0, 0, 72, 90); if (this.lv) llama(ic, 36, 88, 62 + Math.sin(this.t * 13) * 4, 80 + Math.sin(this.t * 9) * 7, M, Math.sin(this.t * 6) * 0.09);
    }
  }
  VB.Hoguera = Hoguera; VB.racha = { VENTANA, nivel: NIVEL, Aura, llama: (g, x, y, ancho, alto, sesgo) => llama(g, x, y, ancho, alto, { A: TINTA[1], B: null, f: 0 }, sesgo) };
}
