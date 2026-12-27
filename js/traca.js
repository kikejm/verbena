/* Final de la partida: el cohete del reloj prende, despega, hace un rizo y revienta en fuegos por toda la pantalla,
   con el grito en medio. Devuelve { minimo: promesa de cuándo se puede seguir, fin() }. */
{
  const { h } = VB, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), suave = k => k * k * (3 - 2 * k);
  const ORO = '#ffc22e', ROJO = '#ff2e4a', CAL = '#fff3d6', AGUA = '#2fd0e8', ROSA = '#ff4f9e', VERDE = '#3fe07a';
  const PRENDE = 0.42, VUELA = 1.05, BOOM = PRENDE + VUELA + 0.12, DURA = BOOM + 1.65;
  let img;
  const cohete = () => img || (img = Object.assign(new Image(), { src: 'img/ui/cohete_g.webp' }));
  const HAL = {}, halo = c => { if (HAL[c]) return HAL[c]; const k = document.createElement('canvas'); k.width = k.height = 64; const q = k.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.14, VB.mix(c, '#ffffff', 0.45)); r.addColorStop(0.42, VB.rgba(c, 0.38)); r.addColorStop(1, VB.rgba(c, 0)); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return (HAL[c] = k); };

  /* Curva suave que pasa por los puntos, medida por longitud para que la velocidad la ponga el reloj y no la forma. */
  function curva(P) {
    const S = [];
    for (let i = 0; i < P.length - 1; i++) {
      const [a, b, c, d] = [P[i - 1] || P[i], P[i], P[i + 1], P[i + 2] || P[i + 1]];
      for (let q = i ? 1 : 0; q <= 24; q++) { const t = q / 24, t2 = t * t, t3 = t2 * t; S.push([0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); }
    }
    let L = 0; const D = S.map((p, i) => (L += i ? Math.hypot(p[0] - S[i - 1][0], p[1] - S[i - 1][1]) : 0));
    return u => { const s = VB.clamp(u, 0, 1) * L; let a = 0, z = D.length - 1; while (z - a > 1) { const m = (a + z) >> 1; D[m] < s ? (a = m) : (z = m); } const k = (s - D[a]) / (D[z] - D[a] || 1); return [VB.lerp(S[a][0], S[z][0], k), VB.lerp(S[a][1], S[z][1], k)]; };
  }

  function lanza(el, reloj, texto) {
    const quieto = VB.calm(), W = innerWidth, H = innerHeight, D = Math.min(1.6, devicePixelRatio || 1), poco = 1 - 0.16 * (VB.nivel || 0), m = Math.min(W, H);
    const cv = h('canvas'), grito = h('b.end', {}, texto), capa = h('div.despegue', { 'aria-hidden': 'true' }, cv, h('div.big', {}, grito)), g = cv.getContext('2d');
    cv.width = W * D; cv.height = H * D; document.body.append(capa);
    const R = reloj.el.getBoundingClientRect(), S = R.width, q = S * 0.46, x0 = R.left + S / 2, y0 = R.top + S / 2 - S * 0.3864 - q * 0.17;
    const cx = W / 2, cy = H * 0.38, alto = Math.min(H * 0.27, W * 0.58);
    const via = curva([[x0, y0], [x0 - W * 0.02, y0 + H * 0.015], [W * 0.17, H * 0.38], [W * 0.36, H * 0.69], [W * 0.82, H * 0.6], [W * 0.72, H * 0.3], [W * 0.37, H * 0.34], [W * 0.36, H * 0.54], [cx, H * 0.56], [cx, cy]]);
    const pos = t => via(suave(VB.clamp((t - PRENDE) / VUELA, 0, 1)));
    let chispas = [], humo = [], cola = [], fuegos = [], brillos = [], t = 0, antes = performance.now(), reventado = false, muerto = false;

    /* Una palmera de fuegos: cada luz sigue su camino con rozamiento y peso, así que la estela se calcula sin guardar nada. */
    function palmera(x, y, radio, n, color, t0, vida, grueso = 3, anillo = false) {
      n = Math.round(n * poco);
      for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-0.06, 0.06), v = radio * 3.1 * (anillo ? rnd(0.97, 1.02) : rnd(0.72, 1.05)); fuegos.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: color, t0, vida: vida * rnd(0.8, 1.15), w: grueso * rnd(0.8, 1.15), chisp: Math.random() < 0.3 }); }
    }
    const en = (p, s) => { const k = 3.1, e = (1 - Math.exp(-k * s)) / k; return [p.x + p.vx * e, p.y + p.vy * e + 210 * (s - e) / k]; };

    function revienta() {
      reventado = true; const G = Math.min(W * 0.66, H * 0.4);
      palmera(cx, cy, G, 84, ORO, 0, 1.55, 4.2); palmera(cx, cy, G * 0.86, 52, AGUA, 0.02, 1.3, 3, true); palmera(cx, cy, G * 0.62, 56, ROJO, 0, 1.3, 4); palmera(cx, cy, G * 0.32, 30, CAL, 0, 1, 3.4); palmera(cx, cy - H * 0.05, G * 1.05, 46, ORO, 0.75, 1.35, 3); palmera(cx, cy - H * 0.05, G * 0.55, 26, ROSA, 0.78, 1.2, 3);
      [[0.2, 0.17, 0.26, ROSA, 0.2], [0.83, 0.2, 0.3, VERDE, 0.33], [0.14, 0.66, 0.3, AGUA, 0.47], [0.86, 0.62, 0.27, ORO, 0.58], [0.52, 0.76, 0.34, ROJO, 0.72]].forEach(([x, y, r, c, d]) => { palmera(W * x, H * y, m * r, 30, c, d, 0.95, 3); palmera(W * x, H * y, m * r * 0.45, 12, CAL, d, 0.7, 2.4); });
      for (let i = 0; i < 80 * poco; i++) brillos.push({ x: cx + rnd(-G, G) * 1.15, y: cy + rnd(-G, G * 1.3), t0: rnd(0.45, 1.3), s: rnd(10, 26), c: Math.random() < 0.6 ? ORO : CAL });
      VB.audio.play('traca'); VB.audio.play('end'); VB.audio.buzz([70, 40, 160]); grito.classList.add('ya');
      const W2 = grito.scrollWidth; if (W2 > W * 0.92) grito.style.fontSize = parseFloat(getComputedStyle(grito).fontSize) * W * 0.92 / W2 + 'px';
      el.animate([{ translate: '0 0' }, { translate: '-9px 6px' }, { translate: '8px -5px' }, { translate: '-6px -3px' }, { translate: '4px 3px' }, { translate: '0 0' }], { duration: 420 });
      VB.fx.confetti(cx, cy, 70, 620); VB.fx.rain(60);
    }

    function paso(dt) {
      g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
      g.fillStyle = `rgba(30,4,38,${0.66 * Math.min(1, t / 0.5) * (t > BOOM + 1 ? Math.max(0.6, 1 - (t - BOOM - 1) * 0.8) : 1)})`; g.fillRect(0, 0, W, H);
      const vuela = !reventado && !quieto, p = vuela ? pos(t) : null;
      let ang = -0.16, talla = q, sx = 1, sy = 1, cola0 = null;
      if (vuela) {
        const u = VB.clamp((t - PRENDE) / VUELA, 0, 1), antes2 = pos(t - 0.025), luego = pos(t + 0.025), dx = luego[0] - antes2[0], dy = luego[1] - antes2[1];
        if (Math.hypot(dx, dy) > 0.5) { let a = Math.atan2(dy, dx) + Math.PI / 2 + 0.16; a = Math.atan2(Math.sin(a), Math.cos(a)); ang = -0.16 + a * VB.clamp(u / 0.14, 0, 1); }
        talla = VB.lerp(q, alto, suave(VB.clamp(u * 1.15, 0, 1)));
        if (t < PRENDE) { const k = t / PRENDE; ang += Math.sin(t * 90) * 0.16 * k; sy = 1 - 0.13 * k; sx = 1 + 0.1 * k; talla = q * (1 + 0.5 * k); }
        else if (t > PRENDE + VUELA) { const k = (t - PRENDE - VUELA) / (BOOM - PRENDE - VUELA); ang = Math.sin(t * 110) * 0.14; sx = sy = 1 + 0.2 * k; }
        const dir = [Math.sin(ang), -Math.cos(ang)]; cola0 = [p[0] - dir[0] * talla * 0.34, p[1] - dir[1] * talla * 0.34];
        const n = Math.round((t < PRENDE ? 5 : 9) * poco);
        for (let i = 0; i < n; i++) { const a = Math.atan2(-dir[1], -dir[0]) + rnd(-0.55, 0.55), v = rnd(60, 330) * (talla / alto + 0.4); chispas.push({ x: cola0[0], y: cola0[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: rnd(0.2, 0.6), c: Math.random() < 0.55 ? ORO : Math.random() < 0.5 ? '#ff7a2a' : CAL, w: rnd(1.6, 3.4) }); }
        if (Math.random() < 0.8) humo.push({ x: cola0[0] + rnd(-6, 6), y: cola0[1] + rnd(-6, 6), t: 0, l: rnd(0.7, 1.2), s: talla * rnd(0.16, 0.3) });
        if (t > PRENDE) cola.push(cola0); if (cola.length > 22) cola.shift();
      } else if (cola.length) cola.splice(0, 3);

      for (const o of humo) { o.t += dt; const k = o.t / o.l; if (k >= 1) continue; const s = o.s * (1 + k * 2.6); g.globalAlpha = (1 - k) * 0.34; g.drawImage(halo('#c9a9d8'), o.x - s, o.y - s - k * 16, s * 2, s * 2); }
      g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      /* la estela que dibuja el rizo */
      for (let i = 1; i < cola.length; i++) { const k = i / cola.length; g.globalAlpha = k * 0.75; g.strokeStyle = k > 0.75 ? '#ffe9a8' : k > 0.4 ? '#ffac2a' : '#ff4a3a'; g.lineWidth = 2 + k * k * talla * 0.11; g.beginPath(); g.moveTo(cola[i - 1][0], cola[i - 1][1]); g.lineTo(cola[i][0], cola[i][1]); g.stroke(); }
      for (const o of chispas) { o.t += dt; const k = o.t / o.l; if (k >= 1) continue; o.vy += 320 * dt; o.x += o.vx * dt; o.y += o.vy * dt; g.globalAlpha = 1 - k; g.strokeStyle = o.c; g.lineWidth = o.w * (1 - k * 0.6); g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(o.x - o.vx * 0.03, o.y - o.vy * 0.03); g.stroke(); const s = o.w * 4; g.globalAlpha *= 0.55; g.drawImage(halo(o.c), o.x - s, o.y - s, s * 2, s * 2); }
      chispas = chispas.filter(o => o.t < o.l); humo = humo.filter(o => o.t < o.l);
      if (vuela) { const s = talla * (0.34 + 0.05 * Math.sin(t * 60)); g.globalAlpha = 0.95; g.drawImage(halo(ORO), cola0[0] - s, cola0[1] - s, s * 2, s * 2); if (t > PRENDE + VUELA) { const r = talla * (0.5 + 2.4 * (t - PRENDE - VUELA)); g.globalAlpha = 0.8; g.drawImage(halo(CAL), p[0] - r, p[1] - r, r * 2, r * 2); } }

      if (reventado) {
        const b = t - BOOM;
        if (b < 0.45) { const r = Math.max(W, H) * (0.45 + b * 1.6); g.globalAlpha = Math.pow(1 - b / 0.45, 1.6); g.drawImage(halo('#ffd25a'), cx - r, cy - r, r * 2, r * 2); }
        if (b < 0.6) { const k = b / 0.6; g.globalAlpha = (1 - k) * 0.9; g.strokeStyle = CAL; g.lineWidth = 16 * (1 - k) + 1; g.beginPath(); g.arc(cx, cy, Math.max(W, H) * 0.72 * VB.ease.out(k), 0, TAU); g.stroke(); }
        for (const o of fuegos) {
          const s = quieto ? 0.35 : b - o.t0; if (s <= 0 || s >= o.vida) continue; const k = s / o.vida, a = k < 0.55 ? 1 : (1 - k) / 0.45, [x, y] = en(o, s), [ax, ay] = en(o, Math.max(0, s - 0.19));
          g.globalAlpha = a; g.strokeStyle = o.c; g.lineWidth = o.w * (1 - k * 0.55); g.beginPath(); g.moveTo(ax, ay); g.lineTo(x, y); g.stroke();
          const r = o.w * (3.4 - k * 1.6) * (o.chisp && k > 0.4 ? (Math.sin(s * 46 + o.vx) > 0 ? 1.7 : 0.4) : 1); g.globalAlpha = a * 0.85; g.drawImage(halo(o.c), x - r, y - r, r * 2, r * 2);
        }
        for (const o of brillos) { const s = (b - o.t0) / 0.3; if (s <= 0 || s >= 1) continue; const r = o.s * Math.sin(s * Math.PI); g.globalAlpha = 1; g.drawImage(halo(o.c), o.x - r, o.y - r, r * 2, r * 2); }
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';

      const c = cohete();
      if (vuela && c.complete && c.naturalWidth) { const an = talla * c.naturalWidth / c.naturalHeight; g.save(); g.translate(p[0], p[1]); g.rotate(ang); g.scale(sx, sy); g.drawImage(c, -an / 2, -talla / 2, an, talla); g.restore(); }
    }

    const fuera = () => { if (muerto) return; muerto = true; if (tarea) VB.ritmo.quita(tarea); capa.remove(); };
    let tarea = null;
    function tick(now) {
      if (muerto) return false; if (!el.isConnected) { fuera(); return false; }
      const dt = Math.min(0.05, Math.max(0, (now - antes) / 1000)); antes = now; t += dt;
      if (!reventado && (quieto || t >= BOOM)) { if (quieto) t = BOOM; revienta(); }
      paso(dt);
      return t < DURA + 0.4;
    }
    reloj.sin(); VB.audio.play('despega'); paso(0); tarea = VB.ritmo.pon(tick);
    return { minimo: VB.wait((quieto ? 1.1 : DURA) * 1000), fin() { capa.classList.add('va'); setTimeout(fuera, 420); } };
  }
  VB.traca = { lanza, carga: cohete };
}
