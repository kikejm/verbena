/* El reparto. Cuerpos, manos, zapatos y complementos son renders 3D (carpeta arte/) en 9 giros de cabeza; aquí se
   montan por piezas y los mueven muelles, así cualquier gesto enlaza con el siguiente sin cortes.
   Origen: suelo entre los pies. Alto: unas 200 unidades. */
{
  const INK = '#3b0a26', { clamp, lerp, mix } = VB, TAU = Math.PI * 2, ART = VB.ARTE_CAST;
  const P = f => { const p = new Path2D(); f(p); return p; };

  /* ---- quién es quién. face: centro de la cara (para los retratos). iris: tono de ojos ---- */
  const CAST = {
    churri: { name: 'Churri', color: '#b8621f', bio: 'Va con prisa y con chocolate.', quirk: { pace: 0.82, long: 0.5 }, face: { y: -112 }, iris: '#8a4a1c', brow: '#4a1d12' },
    boti: { name: 'Boti', color: '#2f55d4', bio: 'Fresco por dentro. Bebe a chorro.', quirk: { pace: 1.15, long: 1.3 }, face: { y: -96 }, iris: '#2f62e0', brow: '#23409f' },
    faro: { name: 'Lola', color: '#e0263a', bio: 'Farolillo de primera fila. Se enciende sola.', quirk: { pace: 1, long: 0.9 }, face: { y: -96 }, iris: '#c2571a', brow: '#6e0c20' },
    croque: { name: 'Croque', color: '#f2951b', bio: 'De jamón. No la metas prisa, quema.', quirk: { pace: 1.25, long: 1.15 }, face: { y: -86 }, iris: '#a3521a', brow: '#7a3a0c' },
    dina: { name: 'Dina', color: '#1f9ddb', bio: 'Sardina de espeto. Se le da bien nadar entre letras.', quirk: { pace: 0.9, long: 0.75 }, face: { y: -116 }, iris: '#16a39a', brow: '#0b4a86', fish: true },
    casta: { name: 'Casta', color: '#ee4a8b', bio: 'Castañuela. Habla por los codos y lleva el ritmo.', quirk: { pace: 0.75, long: 0.35 }, face: { y: -88 }, iris: '#8a3fc4', brow: '#7d1246' },
    sandi: { name: 'Sandi', color: '#129a5b', bio: 'Tajada de sandía. Fresca y con pepitas.', quirk: { pace: 1.05, long: 1 }, face: { y: -96 }, iris: '#2c9a44', brow: '#7a0f22' },
    pimi: { name: 'Pimi', color: '#8aba1c', bio: 'De Padrón. Unas veces pica y otras no.', quirk: { pace: 0.95, long: 0.85 }, face: { y: -106 }, iris: '#c98a12', brow: '#3f6208' },
    bere: { name: 'Bere', color: '#7a3cc8', bio: 'Berenjena de Almagro. Tierna, pero con genio.', quirk: { pace: 0.92, long: 1.2 }, face: { y: -98 }, iris: '#2f9e6a', brow: '#3a1466' },
    flan: { name: 'Flan', color: '#e8a81c', bio: 'Tiembla de nervios y luego gana.', quirk: { pace: 1.1, long: 1.05 }, face: { y: -88 }, iris: '#8a4212', brow: '#7a3a0c' },
    poma: { name: 'Poma', color: '#b3123f', bio: 'Manzana de feria. Solo sale con quien no falla un día.', quirk: { pace: 0.95, long: 1.15 }, face: { y: -92 }, iris: '#3a9a2c', brow: '#6e0a1c' }
  };
  const IDS = Object.keys(CAST);
  const ACC = { nada: { name: 'Sin nada' }, cordobes: { name: 'Cordobés' }, clavel: { name: 'Clavel' }, peineta: { name: 'Peineta' }, parpusa: { name: 'Parpusa' }, gafas: { name: 'Gafas' }, bigote: { name: 'Bigote' }, pajarita: { name: 'Pajarita' }, verbenera: { name: 'Gorro de fiesta' }, corona: { name: 'Corona' }, gorro: { name: 'Gorro de lana' }, antifaz: { name: 'Antifaz' }, flores: { name: 'Corona de flores' }, estrellas: { name: 'Gafas de estrellas' }, paja: { name: 'Sombrero de paja' }, hojas: { name: 'Corona de hojas' } };
  /* Complementos de cabeza que se ganan: subida sobre la coronilla, ancho de cabeza de referencia y ladeo. */
  const GORRO = { verbenera: [8, 74, 0.1], corona: [9, 70, 0.04], gorro: [16, 62, 0], paja: [13, 64, 0.04], flores: [13, 64, 0], hojas: [13, 64, 0] };

  /* ---- hojas de imágenes: la mediana siempre en memoria; la grande, solo cuando se ve de cerca ---- */
  const img = src => { const i = new Image(); i.decoding = 'async'; i.src = src; i.ok = false; i.done = new Promise(r => { i.onload = () => { i.ok = true; r(); }; i.onerror = r; }); return i; };
  const NAMES = [...Object.keys(ART.cast), ...Object.keys(ART.acc), 'piezas'], half = {}, full = new Map();
  const load = (paso = () => {}) => Promise.all(NAMES.map(n => (half[n] = half[n] || img(`img/cast/${n}-m.webp`)).done.then(() => paso(NAMES.length))));
  function sheet(n, px) {
    if (px > 1.75 || full.has(n)) { let f = full.get(n); if (f) { full.delete(n); full.set(n, f); } else if (px > 1.75) { f = img(`img/cast/${n}.webp`); full.set(n, f); if (full.size > 9) full.delete(full.keys().next().value); } if (f && f.ok && px > 1.2) return [f, 1]; }
    const m = half[n]; return m && m.ok ? [m, 0.5] : null;
  }
  /* Fotograma i de una hoja 3×3 (3 píxeles por unidad). */
  function cell(g, S, A, i) { const [im, k] = S; g.drawImage(im, (i % 3) * A.w * k, Math.floor(i / 3) * A.h * k, A.w * k, A.h * k, A.x, A.y, A.w / 3, A.h / 3); }
  /* Giro continuo: la foto más cercana por debajo y, encima, la siguiente vista con el resto. Entre foto y foto las calcula giro.js. */
  function turn(g, n, A, f, px, al = 1) {
    const S = sheet(n, px); if (!S) return; const a = g.globalAlpha, G = VB.giro, u = f * G.PASO, j = Math.floor(u), t = u - j, k = Math.min(S[1] * 3, Math.max(0.5, Math.ceil(px * 0.9 * 4) / 4)), put = c => g.drawImage(c, A.x, A.y, A.w / 3, A.h / 3), v = G.vista(n, A, j, k, S[0], S[1]), w = v && t > 0.06 ? G.vista(n, A, j + 1, k, S[0], S[1]) : null;
    g.globalAlpha = a * al; if (v) { put(v); if (w) { g.globalAlpha = a * al * t; put(w); } } else { const i = Math.floor(f), q = f - i; cell(g, S, A, i); if (q > 0.04) { g.globalAlpha = a * al * q; cell(g, S, A, i + 1); } } g.globalAlpha = a;
  }
  function piece(g, k, px) { const S = sheet('piezas', px / 1.4), p = ART.pieza[k]; if (S && p) g.drawImage(S[0], p[0] * S[1], p[1] * S[1], p[2] * S[1], p[3] * S[1], p[4], p[5], p[2] / p[6], p[3] / p[6]); }

  /* Iris pintado una vez por color: aro oscuro, fibras, pupila y luz baja. */
  const irises = {};
  function iris(c) {
    if (irises[c]) return irises[c]; const n = 160, v = document.createElement('canvas'); v.width = v.height = n; const g = v.getContext('2d'); g.translate(n / 2, n / 2); const R = n * 0.48;
    let q = g.createRadialGradient(0, R * 0.35, R * 0.1, 0, 0, R); q.addColorStop(0, mix(c, '#fff2c8', 0.55)); q.addColorStop(0.55, c); q.addColorStop(0.86, mix(c, '#1a0410', 0.45)); q.addColorStop(1, mix(c, '#1a0410', 0.85)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
    for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, r0 = R * (0.42 + (i * 7 % 5) * 0.02), r1 = R * (0.74 + (i * 11 % 7) * 0.025); g.strokeStyle = i % 2 ? 'rgba(255,245,210,.22)' : 'rgba(30,4,18,.2)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke(); }
    q = g.createRadialGradient(0, 0, R * 0.42, 0, 0, R * 0.62); q.addColorStop(0, '#12030b'); q.addColorStop(0.8, '#12030b'); q.addColorStop(1, 'rgba(18,3,11,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, R * 0.62, 0, TAU); g.fill(); return (irises[c] = v);
  }
  let blushC; function blush() { if (blushC) return blushC; blushC = document.createElement('canvas'); blushC.width = blushC.height = 64; const g = blushC.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(255,58,92,.62)'); q.addColorStop(0.5, 'rgba(255,58,92,.32)'); q.addColorStop(1, 'rgba(255,58,92,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return blushC; }

  /* Brazo o pierna: tubo con sombra, cuerpo y brillo. */
  function limb(g, p, w, c) {
    g.lineCap = 'round'; const s = (lw, col, dx, dy) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(p[0] + dx, p[1] + dy); g.quadraticCurveTo(p[2] + dx, p[3] + dy, p[4] + dx, p[5] + dy); g.stroke(); };
    s(w, mix(c, '#2a0418', 0.42), 0, 0); s(w * 0.78, mix(c, '#2a0418', 0.12), -w * 0.07, -w * 0.05); s(w * 0.5, mix(c, '#ffffff', 0.1), -w * 0.13, -w * 0.1); s(w * 0.17, mix(c, '#ffffff', 0.55), -w * 0.2, -w * 0.16);
  }

  /* ---- pose neutra y gestos ---- */
  const REST = { hop: 0, sq: 0, lean: 0, aL: 0.5, aR: 0.5, bL: 0.25, bR: 0.25, fL: 0, fR: 0, eye: 1, gx: 0, gy: 0, brow: 0, smile: 0.7, open: 0, ext: 0, tilt: 0, yaw: 0 };
  const MOVES = {
    idle: (t, o) => ({ sq: Math.sin(t * 2.1) * 0.018, aL: 0.45 + Math.sin(t * 2.1) * 0.06, aR: 0.45 - Math.sin(t * 2.1) * 0.06, gx: Math.sin(t * 0.7 + o) * 0.7, tilt: Math.sin(t * 0.9 + o) * 0.02 }),
    wave: t => ({ aR: 2.5 + Math.sin(t * 11) * 0.35, bR: 0.1, aL: 0.5, smile: 1, open: 0.5, tilt: 0.06, sq: Math.sin(t * 5) * 0.02 }),
    dance: t => { const b = t * 5.6, s = Math.sin(b), c = Math.sin(b / 2); return { hop: Math.abs(s) * 9, sq: -Math.abs(s) * 0.05 + 0.04, lean: c * 0.09, tilt: -c * 0.05, aL: c > 0 ? 2.75 : 1.25, aR: c > 0 ? 1.25 : 2.75, bL: 0.75, bR: 0.75, fL: Math.max(0, s) * 13, fR: Math.max(0, -s) * 13, smile: 1, open: 0.4, eye: 1, gx: c, ext: Math.max(0, Math.sin(b * 2)) }; },
    happy: t => { const s = Math.abs(Math.sin(t * 7)); return { hop: s * 22, sq: 0.07 - s * 0.13, aL: 2.6 + Math.sin(t * 14) * 0.2, aR: 2.6 - Math.sin(t * 14) * 0.2, bL: 0.2, bR: 0.2, smile: 1, open: 0.9, eye: 0.15, brow: 0.6, fL: s * 9, fR: s * 9, ext: s }; },
    ole: t => { const k = Math.min(1, t * 2.2), j = Math.sin(k * Math.PI); return { hop: j * 60, sq: k < 1 ? -0.12 * j : 0.05, aL: 2.95, aR: 1.5 + j * 1.4, bL: 0.5, bR: 0.9, smile: 1, open: 1, eye: 1.2, brow: 1, lean: Math.sin(t * 5) * 0.1, ext: 1, fL: j * 16, fR: j * 5 }; },
    think: (t, o) => ({ aR: 2.05, bR: -1.15, aL: 0.75, bL: 0.9, gx: Math.sin(t * 0.8 + o) * 0.9, gy: -0.9, brow: 0.5, smile: 0.1, tilt: 0.07 + Math.sin(t * 1.4) * 0.03, sq: Math.sin(t * 2.4) * 0.015 }),
    sad: t => ({ sq: 0.09 + Math.sin(t * 1.6) * 0.015, lean: -0.05, aL: 0.12, aR: 0.12, gy: 0.9, eye: 0.62, brow: -0.9, smile: -0.7, tilt: -0.07 }),
    shock: t => ({ hop: Math.max(0, 0.25 - t) * 60, sq: -0.08, aL: 1.9, aR: 1.9, bL: 0.9, bR: 0.9, eye: 1.4, brow: 1.2, smile: 0, open: 0.8, lean: Math.sin(t * 40) * 0.02 }),
    hot: t => ({ lean: Math.sin(t * 34) * 0.03, aL: 1.6, aR: 1.6, bL: 0.9, bR: 0.9, eye: 0.85, brow: -1.1, smile: 0.3, open: 0.55, ext: 1, sq: Math.sin(t * 17) * 0.02 }),
    clap: t => { const s = Math.sin(t * 13); return { aL: 0.62, aR: 0.62, bL: -2.75 + s * 0.42, bR: -2.75 + s * 0.42, smile: 1, open: 0.35, sq: Math.max(0, s) * 0.03, lean: Math.sin(t * 3.2) * 0.06, ext: Math.max(0, s) }; }
  };

  /* ---- dibujo ---- */
  function draw(g, id, acc, q) {
    const C = CAST[id], A = ART.cast[id], m = g.getTransform(), px = Math.hypot(m.a, m.b); if (!A) return;
    const yaw = clamp(q.yaw + q.gx * 9, -24, 24), f = clamp((yaw + 24) / 6, 0, 7.999), i0 = Math.floor(f), t = f - i0, a0 = A.a[i0], a1 = A.a[i0 + 1], at = k => [lerp(a0[k][0], a1[k][0], t), lerp(a0[k][1], a1[k][1], t)];
    const sx = 1 + q.sq * 0.9, sy = 1 - q.sq, hop = -q.hop, L = A.limb; g.save(); g.lineJoin = 'round'; g.imageSmoothingQuality = 'high';
    /* piernas y alpargatas */
    if (!C.fish) for (const s of [-1, 1]) {
      const lift = s < 0 ? q.fL : q.fR, hx = s * 18 * sx, hy = hop - 38 * sy, x = s * 21, y = hop * (q.hop > 26 ? 0.94 : 0.8) - lift;
      limb(g, [hx, hy, x + s * 5, (hy + y) / 2, x - s * 2, y - 13], 11.5, L); g.save(); g.translate(x, y - 2); g.rotate(s * lift * 0.014); g.scale(s, 1); piece(g, 'zapato_' + id, px); g.restore();
    }
    g.translate(0, hop); g.rotate(q.lean); g.scale(sx, sy);
    const H = at('hat'), hw = A.hatw;
    if (id === 'casta') { g.save(); g.translate(H[0], -152); g.rotate(-0.09 - 0.48 * q.ext); g.translate(0, 152); piece(g, 'dorso', px); g.restore(); }
    if (id === 'dina') { g.save(); g.translate(0, -36); g.rotate(q.fL * 0.012 - q.fR * 0.012 + q.lean * 0.6); g.translate(0, 36); piece(g, 'cola', px); g.restore(); }
    const wear = (n, x, y, s, r = 0) => { const Z = ART.acc[n]; if (!Z) return; g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); turn(g, n, Z, f, px * s); g.restore(); };
    if (acc === 'peineta') wear('peineta', H[0], H[1] + 9, Math.max(0.86, hw / 70), q.tilt * 0.5);
    const arm = (s, a, b) => {
      const S = at(s < 0 ? 'sL' : 'sR'), x = S[0], y = S[1], N = 48, hx = x + s * Math.sin(a) * N + (b < 0 ? s * b * 26 : 0), hy = y + Math.cos(a) * N * (a > 1.6 ? 1.12 : 1), mx = (x + hx) / 2 + s * Math.cos(a) * 20 * b + (b < 0 ? s * 24 : 0), my = (y + hy) / 2 + Math.abs(b) * 11;
      limb(g, [x - s * 5, y, mx, my, hx, hy], 12, L); const d = Math.atan2(hx - mx, my - hy), up = Math.abs(d) < 1.75; g.save(); g.translate(hx, hy); g.rotate(d); g.scale(up ? -s : s, 1); g.translate(0, 3); piece(g, (up && b >= 0 ? 'mano_' : 'puno_') + id, px); g.restore();
    };
    const fr = b => b < 0; if (!fr(q.bL)) arm(-1, q.aL, q.bL); if (!fr(q.bR)) arm(1, q.aR, q.bR);
    if (id === 'boti' && q.ext > 0.05) water(g, q.ext);
    turn(g, id, A, f, px);
    if (id === 'pimi' && q.ext > 0.03 && ART.cast.pimi_rojo) turn(g, 'pimi_rojo', ART.cast.pimi_rojo, f, px, clamp(q.ext, 0, 1));
    if (id === 'faro' && q.ext > 0.03) { g.save(); g.globalCompositeOperation = 'lighter'; turn(g, id, A, f, px, 0.34 * q.ext); const r = g.createRadialGradient(0, -98, 8, 0, -98, 104); r.addColorStop(0, `rgba(255,196,80,${0.42 * q.ext})`); r.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = r; g.fillRect(-110, -206, 220, 216); g.restore(); }
    face(g, C, A, id, acc, q, at, px, f, i0, t);
    if (acc === 'pajarita') { const n = at('nk'); wear('pajarita', n[0], n[1], 1, q.tilt); }
    if (acc === 'cordobes') wear('cordobes', H[0], H[1] + 7, hw / 66, q.tilt * 0.8 + 0.05); else if (acc === 'parpusa') wear('parpusa', H[0], H[1] + 9, hw / 74, q.tilt * 0.8 - 0.05); else if (acc === 'clavel') wear('clavel', H[0] - hw * 0.36, H[1] + 13, 0.86, -0.25 + q.tilt);
    if (GORRO[acc]) { const [up, ref, lad] = GORRO[acc]; wear(acc, H[0], H[1] + up, hw / ref, q.tilt * 0.8 + lad); }
    if (fr(q.bL)) arm(-1, q.aL, q.bL); if (fr(q.bR)) arm(1, q.aR, q.bR);
    g.restore();
  }
  /* Chorro del botijo: sale del pitorro, se afina y rompe en gotas que caen. */
  function water(g, e) {
    const at = u => [57 + 62 * e * u, -166 - 74 * e * u + 98 * u * u * (0.35 + 0.65 * e)], T = performance.now() / 1000, N = 18, up = [], dn = [];
    for (let i = 0; i <= N; i++) { const u = i / N, a = at(u), b = at(u + 0.02), k = Math.atan2(b[1] - a[1], b[0] - a[0]), w = (5.6 * (1 - u * 0.62) + Math.sin(u * 15 - T * 22) * 0.55) * Math.min(1, e * 1.6) * 0.5; up.push([a[0] + Math.sin(k) * w, a[1] - Math.cos(k) * w]); dn.unshift([a[0] - Math.sin(k) * w, a[1] + Math.cos(k) * w]); }
    const q = g.createLinearGradient(57, -190, 120, -120); q.addColorStop(0, 'rgba(150,226,250,.95)'); q.addColorStop(1, 'rgba(70,176,226,.8)'); g.fillStyle = q; g.strokeStyle = 'rgba(24,110,170,.55)'; g.lineWidth = 0.9; g.beginPath(); [...up, ...dn].forEach((v, i) => (i ? g.lineTo(...v) : g.moveTo(...v))); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.3 * e; g.lineCap = 'round'; g.beginPath(); up.slice(1, 14).forEach((v, i) => (i ? g.lineTo(v[0], v[1] + 1.5) : g.moveTo(v[0], v[1] + 1.5))); g.stroke();
    for (let i = 0; i < 5; i++) { const u = (T * 1.7 + i / 5) % 1, a = at(1 + u * 0.3), r = (2.9 - i * 0.3) * (1 - u * 0.5) * e, x = a[0] + (i - 2) * 3.4 * u; g.globalAlpha = 1 - u; g.fillStyle = '#7fd4f2'; g.beginPath(); g.arc(x, a[1], r, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * 0.3, a[1] - r * 0.35, r * 0.32, 0, TAU); g.fill(); } g.globalAlpha = 1;
  }

  function face(g, C, A, id, acc, q, at, px, f, i0, t) {
    const eL = at('eL'), eR = at('eR'), M = at('m'), [rx, ry] = A.er, side = x => clamp(1 - Math.abs(x) * 0.0016, 0.8, 1), red = id === 'pimi' && q.ext > 0.5, atlas = red ? 'pimi_rojo' : id, B = ART.cast[atlas];
    const bl = blush(); for (const k of ['cL', 'cR']) { const c = at(k); g.drawImage(bl, c[0] - 11.5, c[1] - 8.5, 23, 17); }
    const lentes = (n, k0) => { const cx = (eL[0] + eR[0]) / 2, cy = (eL[1] + eR[1]) / 2, k = Math.hypot(eR[0] - eL[0], eR[1] - eL[1]) / 39 * k0, Z = ART.acc[n]; if (!Z) return; g.save(); g.translate(cx, cy + 1); g.rotate(q.tilt * 0.6); g.scale(k, k); turn(g, n, Z, f, px); g.restore(); };
    if (acc === 'antifaz') lentes('antifaz', 1.06); if (acc === 'estrellas') lentes('estrellas', 1.06); else if (acc === 'gafas') { const cx = (eL[0] + eR[0]) / 2, cy = (eL[1] + eR[1]) / 2, k = Math.hypot(eR[0] - eL[0], eR[1] - eL[1]) / 39, Z = ART.acc.gafas; g.save(); g.translate(cx, cy + 1); g.rotate(q.tilt * 0.6); g.scale(k * 1.06, k * 1.06); turn(g, 'gafas', Z, f, px); g.restore(); }
    else {
      const I = iris(C.iris), S = sheet(atlas, px), happy = q.eye < 0.28 && q.smile > 0.8, big = px > 0.9;
      for (const s of [-1, 1]) {
        const [x, y] = s < 0 ? eL : eR, cover = clamp(1.02 - q.eye * 0.95, 0, 1), W = rx * side(x), px2 = x + q.gx * rx * 0.30, py = y + q.gy * ry * 0.26 + ry * 0.04, ir = Math.min(rx, ry) * 0.76;
        if (cover < 0.9) {
          g.save(); g.beginPath(); g.ellipse(x, y, W * 0.985, ry * 0.985, 0, 0, TAU); g.clip(); g.drawImage(I, px2 - ir * side(x), py - ir, ir * 2 * side(x), ir * 2);
          if (big) { const sh = g.createLinearGradient(0, y - ry, 0, y - ry * 0.15); sh.addColorStop(0, 'rgba(50,8,40,.42)'); sh.addColorStop(1, 'rgba(50,8,40,0)'); g.fillStyle = sh; g.fillRect(x - rx, y - ry, rx * 2, ry); }
          g.fillStyle = '#fff'; g.beginPath(); g.ellipse(px2 - ir * 0.34, py - ir * 0.42, ir * 0.30, ir * 0.34, 0.5, 0, TAU); g.fill(); g.globalAlpha = 0.75; g.beginPath(); g.arc(px2 + ir * 0.36, py + ir * 0.42, ir * 0.15, 0, TAU); g.fill(); g.restore();
        }
        /* párpado: recorte del render con los ojos cerrados que baja con el borde curvo */
        if (S) {
          const l = B.a[i0 + (t > 0.5 ? 1 : 0)].l, [im, k] = S, E = B.a[i0 + (t > 0.5 ? 1 : 0)][s < 0 ? 'eL' : 'eR'], ox = x - E[0], oy = y - E[1], put = () => g.drawImage(im, l[0] * k, l[1] * k, l[2] * k, l[3] * k, l[4] + ox, l[5] + oy, l[2] / 3, l[3] / 3), top = y - ry * 1.22;
          const ang = q.brow < -0.12 ? (q.smile < 0 ? -1 : 1) * -q.brow * 0.24 * ry * s : 0, yy = y - ry + cover * ry * 2, bow = (cover - 0.5) * ry * 0.62 + ry * 0.1;
          if (cover >= 0.9) { g.save(); g.beginPath(); g.ellipse(x, y, rx * 1.12, ry * 1.12, 0, 0, TAU); g.clip(); if (happy) { g.translate(0, 2 * y - ry * 0.08); g.scale(1, -1); } put(); g.restore(); }
          else {
            g.save(); g.beginPath(); g.moveTo(x - rx * 1.18, top); g.lineTo(x + rx * 1.18, top); g.lineTo(x + rx * 1.18, yy - ang); g.quadraticCurveTo(x, yy + bow * 2, x - rx * 1.18, yy + ang); g.closePath(); g.clip(); g.beginPath(); g.ellipse(x, y, rx * 1.12, ry * 1.12, 0, 0, TAU); g.clip(); put(); g.restore();
            const u = clamp(1 - ((yy - y) / ry) ** 2, 0.06, 1), wx = W * Math.sqrt(u) * 0.99; g.strokeStyle = 'rgba(44,8,26,.86)'; g.lineWidth = big ? 1.9 : 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - wx, yy + ang * 0.85 + bow * 0.2); g.quadraticCurveTo(x, yy + bow * 1.75, x + wx, yy - ang * 0.85 + bow * 0.2); g.stroke();
          }
        }
        if (Math.abs(q.brow) > 0.1) { const by = y - ry * 1.32 - Math.max(0, q.brow) * 5, r = (q.brow < 0 ? (q.smile < 0 ? 1 : -1) * -q.brow * 4.4 : 0) * s, w = rx * 0.74, o = clamp((Math.abs(q.brow) - 0.1) * 4, 0, 1); g.save(); g.globalAlpha *= o; g.translate(x, by); g.beginPath(); g.moveTo(-w, -r + 1.6); g.quadraticCurveTo(0, -5.4, w, r + 1.6); g.quadraticCurveTo(w * 1.12, r + 0.2, w * 0.98, r - 1.4); g.quadraticCurveTo(0, -9.4, -w * 0.98, -r - 1.4); g.quadraticCurveTo(-w * 1.12, -r + 0.2, -w, -r + 1.6); const bg = g.createLinearGradient(0, -10, 0, 3); bg.addColorStop(0, mix(C.brow, '#ffffff', 0.22)); bg.addColorStop(1, C.brow); g.fillStyle = bg; g.fill(); g.restore(); }
      }
    }
    /* boca: hueco con dientes y lengua, o sonrisa con comisuras */
    g.save(); g.translate(M[0], M[1]); g.rotate(q.tilt); g.scale(side(M[0]) * 1.12, 1.12); const o = clamp(q.open, 0, 1), w = 10 + o * 4.5, c = q.smile * 7.4;
    if (o > 0.12) {
      const up = q.smile > 0.3 ? 2.4 : -9 * o, dn = 7 + o * 15, m = P(p => { p.moveTo(-w, -1.5); p.quadraticCurveTo(0, up, w, -1.5); p.bezierCurveTo(w * 1.04, dn, -w * 1.04, dn, -w, -1.5); });
      g.strokeStyle = 'rgba(40,2,18,.55)'; g.lineWidth = 3; g.stroke(m); const mg = g.createLinearGradient(0, -2, 0, dn * 0.8); mg.addColorStop(0, '#3a0418'); mg.addColorStop(1, '#8c1436'); g.fillStyle = mg; g.fill(m); g.save(); g.clip(m);
      g.fillStyle = '#ff6a80'; g.beginPath(); g.ellipse(0, dn * 0.80, w * 0.72, dn * 0.36, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,190,200,.55)'; g.beginPath(); g.ellipse(-w * 0.2, dn * 0.62, w * 0.26, dn * 0.07, -0.1, 0, TAU); g.fill();
      if (o > 0.3 && q.smile > 0.2) { g.fillStyle = '#fffaf2'; g.beginPath(); g.moveTo(-w, -3); g.lineTo(w, -3); g.quadraticCurveTo(w * 0.86, 3.4 + o * 1.8, 0, 4 + o * 2.2); g.quadraticCurveTo(-w * 0.86, 3.4 + o * 1.8, -w, -3); g.fill(); } g.restore();
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-w * 0.45, dn * 0.80); g.quadraticCurveTo(0, dn * 0.93, w * 0.45, dn * 0.80); g.stroke();
    } else {
      const ln = (lw, col, dy) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(-9.5, -c * 0.36 + dy); g.quadraticCurveTo(0, c + dy, 9.5, -c * 0.36 + dy); g.stroke(); }; g.lineCap = 'round'; ln(3.4, 'rgba(255,255,255,.3)', 1.5); ln(3.8, '#3a0418', 0);
      if (c > 2) { g.lineWidth = 2.6; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 11.4, -c * 0.36 - 1.6); g.quadraticCurveTo(s * 9.6, -c * 0.36 + 1.4, s * 8.2, -c * 0.36 + 0.4); g.stroke(); } }
    }
    g.restore(); if (acc === 'bigote') { g.save(); g.translate(M[0], M[1] - 5); g.rotate(q.tilt); g.scale(0.92, 0.92); turn(g, 'bigote', ART.acc.bigote, f, px); g.restore(); }
  }

  /* Actor: guarda muelles, parpadeo, mirada y gesto actual. */
  const KEYS = Object.keys(REST), SOFT = { eye: 26, gx: 11, gy: 11, hop: 60, sq: 40, fL: 40, fR: 40, ext: 22, yaw: 7, tilt: 9 };
  class Actor {
    constructor(id, acc = 'nada', move = 'idle') { this.id = id; this.acc = acc; this.q = { ...REST }; this.move = move; this.base = move; this.t = Math.random() * 6; this.o = Math.random() * 6; this.until = 0; this.blink = 1 + Math.random() * 3; this.look = [0, 0]; this.lookT = Math.random() * 2; }
    play(move, secs = 0) { if (secs) this.until = secs; else { this.base = move; this.until = 0; } this.move = move; this.mt = 0; }
    step(dt) {
      this.t += dt; this.mt = (this.mt || 0) + dt;
      if (this.until && (this.until -= dt) <= 0) { this.until = 0; this.move = this.base; this.mt = 0; }
      const m = MOVES[this.move] || MOVES.idle, to = m(this.move === 'ole' || this.move === 'shock' ? this.mt : this.t, this.o);
      this.blink -= dt; if (this.blink < -0.13) this.blink = Math.random() < 0.16 ? 0.12 : 1.6 + Math.random() * 3.6;
      /* mirada viva: salta de un sitio a otro y la cabeza la sigue un poco después */
      if ((this.lookT -= dt) <= 0) { this.lookT = 0.9 + Math.random() * 2.6; this.look = Math.random() < 0.4 ? [0, 0] : [(Math.random() * 2 - 1) * 0.95, (Math.random() - 0.45) * 0.6]; }
      if (this.move === 'idle') { to.gx = this.look[0]; to.gy = this.look[1]; to.yaw = this.look[0] * 9; } else if (to.yaw === undefined) to.yaw = (to.gx || 0) * 8 + (this.move === 'dance' ? Math.sin(this.t * 2.8) * 13 : this.move === 'happy' ? Math.sin(this.t * 3.5) * 9 : this.move === 'wave' ? -9 : 0);
      for (const k of KEYS) { let v = to[k] === undefined ? REST[k] : to[k]; if (k === 'eye' && this.blink < 0 && v > 0.3) v = 0.05; this.q[k] = lerp(this.q[k], v, 1 - Math.exp(-dt * (SOFT[k] || 15))); }
    }
    /* Encaja el personaje en una caja w×h con los pies en la base. */
    draw(g, w, h, pad = 0.07) { const s = Math.min(w / 210, h / 262) * (1 - pad); g.save(); g.translate(w / 2, h - h * 0.045); g.scale(s, s); draw(g, this.id, this.acc, this.q); g.restore(); }
  }

  /* ---- lienzos vivos: <canvas class="av"> se anima solo mientras está en pantalla ---- */
  const live = new Set(), ojo = window.IntersectionObserver ? new IntersectionObserver(L => L.forEach(e => { e.target.fuera = !e.isIntersecting; }), { rootMargin: '8%' }) : null;
  function avatar(id, acc, w, h, move = 'idle', opt = {}) {
    const c = document.createElement('canvas'); c.className = 'av ' + (opt.cls || ''); const d = VB.dpr;
    /* Los de cuerpo entero llevan margen alrededor para que los brazos, el sombrero y los saltos no se corten; en la página ocupan w×h. */
    const ex = opt.bust || opt.justo ? 0 : Math.ceil(w * 0.24), et = opt.bust || opt.justo ? 0 : Math.ceil(h * 0.26);
    c.width = Math.round((w + ex * 2) * d); c.height = Math.round((h + et) * d); c.style.width = w + ex * 2 + 'px'; c.style.height = h + et + 'px'; c.setAttribute('aria-hidden', 'true');
    if (ex) c.style.margin = `calc(var(--mt,0px) - ${et}px) calc(var(--mx,0px) - ${ex}px) var(--mb,0px)`;
    if (!CAST[id]) id = 'churri'; if (!ACC[acc]) acc = 'nada'; c.actor = new Actor(id, acc, move); c.opt = opt; c.dim = [w, h, d, ex, et]; c.age = 0; c.antes = 0; live.add(c); ojo && ojo.observe(c); return c;
  }
  function paint(c, dt) { c.actor.step(dt); pinta(c, c.getContext('2d')); }
  function pinta(c, g) {
    const [w, h, d, ex, et] = c.dim, a = c.actor; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w + ex * 2, h + et); g.translate(ex, et);
    if (c.opt.bust) { const C = CAST[a.id], s = w / 122; g.translate(w / 2, h / 2 + (-C.face.y - 2) * s); g.scale(s, s); draw(g, a.id, a.acc, { ...a.q, hop: a.q.hop * 0.16, lean: a.q.lean * 0.6 }); }
    else { if (c.opt.shadow !== false) { const s = Math.min(w / 210, h / 262); const k = s * (1 - a.q.hop / 160); g.save(); g.translate(w / 2 + 3 * s, h - h * 0.045); g.scale(1, 0.17); const r = g.createRadialGradient(0, 0, 4 * k, 0, 0, 66 * k); r.addColorStop(0, 'rgba(40,4,30,.5)'); r.addColorStop(0.55, 'rgba(40,4,30,.24)'); r.addColorStop(1, 'rgba(40,4,30,0)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 66 * k, 0, TAU); g.fill(); g.restore(); } a.draw(g, w, h); }
  }
  /* Los de cuerpo entero van a 60 y los retratos pequeños, a 30. Los que no se ven no se pintan. */
  function loop(now, busto) {
    const calm = VB.calm();
    for (const c of live) {
      if (!!c.opt.bust !== busto) continue; const dt = Math.min(0.05, (now - (c.antes || now)) / 1000); c.antes = now; c.age += dt; if (!c.isConnected) { if (c.age > 3) { live.delete(c); ojo && ojo.unobserve(c); } continue; }
      if (c.fuera) continue; paint(c, calm ? (c.done ? 0 : 1) : dt); c.done = 1;
    }
  }
  /* Deja calculados todos los giros de quienes salen en una pantalla, para que no den tirones al empezar a moverse. */
  async function templa(raiz, fin, paso = () => {}) {
    const L = [...raiz.querySelectorAll('canvas.av')], v = document.createElement('canvas'), g = v.getContext('2d'), G = VB.giro, N = G.PASO * 8, cuadro = () => Promise.race([new Promise(requestAnimationFrame), VB.wait(120)]), queda = () => performance.now() < fin;
    const de = (c, j) => { const a = c.actor, q = a.q; a.q = { ...REST, yaw: (j + 0.5) * 6 / G.PASO - 24 }; if (v.width !== c.width || v.height !== c.height) { v.width = c.width; v.height = c.height; } try { pinta(c, g); } finally { a.q = q; } };
    do { L.forEach(c => de(c, 0)); await cuadro(); } while (queda() && (G.falta() || [...full.values()].some(i => !i.ok && !i.complete)));
    G.libre = true; try { let t = performance.now(), n = 0; for (const c of L) for (let j = 0; j < N && queda(); j++) { de(c, j); paso(++n / (L.length * N)); if (performance.now() - t > 9) { await cuadro(); t = performance.now(); } } } finally { G.libre = false; v.width = v.height = 1; }
  }
  VB.cast = { templa, CAST, IDS, ACC, ACCS: Object.keys(ACC), Actor, avatar, draw, load, start: () => { VB.ritmo.pon(n => loop(n, false), 1); VB.ritmo.pon(n => loop(n, true), 2); }, INK };
}
