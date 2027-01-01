/* Partículas a pantalla completa: papelillos, chispas, cascotes, cohetes y textos que saltan. */
{
  const TAU = Math.PI * 2, COL = ['#e0263a', '#ffcf3b', '#2f55d4', '#fff8ef', '#129a5b', '#ee4a8b', '#2ba3d4'];
  let cv, g, W, H, D, on = false, last = 0; let L = [];
  /* Halo suave por color, dibujado una vez; y cara oscura del papelillo. */
  const HAL = {}, halo = c => { if (HAL[c]) return HAL[c]; const k = document.createElement('canvas'); k.width = k.height = 64; const q = k.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.16, VB.mix(c, '#ffffff', 0.5)); r.addColorStop(0.4, VB.rgba(c, 0.45)); r.addColorStop(1, VB.rgba(c, 0)); q.fillStyle = r; q.fillRect(0, 0, 64, 64); return (HAL[c] = k); };
  const DOR = {}, back = c => DOR[c] || (DOR[c] = VB.mix(c, '#3b0a26', 0.34));
  /* Formas de confeti que se ganan. s: tamaño; i: para variar el color. */
  const TON = { banderines: ['#e0263a', '#ffc21f', '#12a05a', '#2f6af0'], fresas: ['#f0243c', '#ff5a5a', '#c4122c'], peces: ['#1f8fc4', '#4ac0e8', '#ff8a1e'], molinillos: ['#e0263a', '#2f6af0', '#ffc21f', '#12a05a'], bellotas: ['#8a5a2a', '#b07a3a', '#5a8a2a'], abetos: ['#1f7a4a', '#2f9a64', '#ffffff'], globos: ['#e0263a', '#7a3aa8', '#ffc21f', '#1f9ddb'], golondrinas: ['#1c2a58', '#35406a', '#c4683a'], abanicos: ['#e0263a', '#ff5aa0', '#d8861c', '#2f6af0'], notas: ['#e0337a', '#7a34d8', '#ffc21f', '#12a05a'], cohetes: ['#e8562a', '#ffc21f', '#2f6af0'], granadas: ['#b81c3c', '#e0405a', '#d89a14'], estrellas: ['#ffc21f', '#ffe48a', '#ff8a1e'], corazones: ['#f0243c', '#ff5aa0', '#ffb0c8'], copos: ['#ffffff', '#c4ecff', '#8fd4ff'], petalos: ['#ff8ab8', '#ffc2dc', '#ffffff'], chispas: ['#ff5a1e', '#ffb02e', '#ffe08a'], uvas: ['#7a2a9a', '#a85ad0', '#b8d040'], hojas: ['#e8561a', '#ffb21e', '#b8261e'], cascabeles: ['#ffc21f', '#f0243c', '#ffd95e', '#12a05a'], farolillos: ['#f0243c', '#ffc21f', '#12a05a', '#2f6af0', '#ff4a90'], serpentinas: ['#8a2be0', '#12a05a', '#ffc21f', '#ff3f8a'], aceitunas: ['#6f8a2c', '#98ac3a', '#4a3a4a', '#b8c060'], azahar: ['#ffffff', '#fff4d0', '#ffe27a'], antifaces: ['#ee1f35', '#7a34d8', '#2553dc', '#12a05a', '#ffc21f'], naranjas: ['#ff8a14', '#ffa62e', '#ff7410'], lunas: ['#ffe9a8', '#ffffff', '#bfd4ff'] };
  const SENDA = {
    antifaces: new Path2D('M0-.3C.4-.75 1-.7 1.05-.2 1.05 .35 .6 .6 .3 .45 .15 .35 .1 .15 0 .15-.1 .15-.15 .35-.3 .45-.6 .6-1.05 .35-1.05-.2-1-.7-.4-.75 0-.3ZM.25-.02C.35 .2 .68 .15 .74-.08 .6-.28 .36-.24 .25-.02ZM-.25-.02C-.36-.24-.6-.28-.74-.08-.68 .15-.35 .2-.25-.02Z'), naranjas: new Path2D('M0-.62A.8 .8 0 1 0 .01-.62ZM.03-.66C.1-1.05 .5-1.15 .85-1 .7-.62 .35-.52 .03-.66Z'), lunas: new Path2D('M.45-.85A.95 .95 0 1 0 .45 .85 .75 .75 0 1 1 .45-.85Z'),
    aceitunas: new Path2D('M0-.55C.5-.55 .72-.1 .72 .25S.45 1 0 1-.72 .6-.72 .25-.5-.55 0-.55ZM.05-.55C.1-.95 .5-1.1 .85-1 .7-.65 .4-.5 .05-.55Z'), azahar: new Path2D(Array.from({ length: 5 }, (_, k) => { const a = k * Math.PI * 2 / 5, p = (d, r) => (Math.sin(a + d) * r).toFixed(3) + ' ' + (-Math.cos(a + d) * r).toFixed(3); return 'M0 0C' + p(-0.75, 0.85) + ' ' + p(-0.35, 1.1) + ' ' + p(0, 1) + 'C' + p(0.35, 1.1) + ' ' + p(0.75, 0.85) + ' 0 0Z'; }).join('')),
    estrellas: new Path2D(Array.from({ length: 10 }, (_, k) => { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 0.44 : 1; return (k ? 'L' : 'M') + (Math.cos(a) * r).toFixed(3) + ' ' + (Math.sin(a) * r).toFixed(3); }).join('') + 'Z'),
    corazones: new Path2D('M0 .9C-1.1 .1-1-.8-.45-.8-.15-.8 0-.55 0-.4 0-.55 .15-.8 .45-.8 1-.8 1.1 .1 0 .9Z'), petalos: new Path2D('M0 1C-.9 .3-.7-.8-.2-1L0-.75.2-1C.7-.8 .9 .3 0 1Z'),
    farolillos: new Path2D('M-.35-1H.35V-.74H-.35ZM0-.7C.55-.7 .82-.35 .82 0S.55.7 0 .7-.82.35-.82 0-.55-.7 0-.7ZM-.35.74H.35V1H-.35Z'), cascabeles: new Path2D('M0-1C.2-1 .2-.7 .12-.68 .6-.6 .7-.1 .72 .3 .74 .5 .9 .55 .9 .7L-.9 .7C-.9 .55-.74 .5-.72 .3-.7-.1-.6-.6-.12-.68-.2-.7-.2-1 0-1ZM.22 .78A.22 .22 0 0 1-.22 .78Z'), chispas: new Path2D('M0 1C-.8 .9-.8 .1-.35-.3-.3 0-.1 0-.1-.2-.1-.6 .1-.8 .3-1 .2-.5 .8-.1 .7 .4 .6 .8 .3 1 0 1Z'), hojas: new Path2D('M0 1L-.08 .5-.7 .62-.5 .2-1 .0-.55-.2-.7-.65-.25-.45 0-1 .25-.45 .7-.65 .55-.2 1 .0 .5 .2 .7 .62 .08 .5Z')
  };
  /* Los de entrenamiento: banderines, fresas, peces, molinillos, bellotas, abetos, globos, golondrinas, abanicos, notas, cohetes y granadas. */
  const circulo = (x, y, r) => `M${x - r} ${y}A${r} ${r} 0 1 0 ${x + r} ${y}A${r} ${r} 0 1 0 ${x - r} ${y}Z`;
  Object.assign(SENDA, Object.fromEntries(Object.entries({
    banderines: 'M-.75-.8H.75L0 .95Z',
    fresas: 'M0 1C-.55.7-.95.1-.85-.35-.75-.75-.3-.7 0-.5 .3-.7.75-.75.85-.35.95.1.55.7 0 1ZM-.55-.95L0-.62.55-.95.2-.5H-.2Z',
    peces: 'M-1 0C-.55-.75.25-.7.55-.15L1-.6V.6L.55.15C.25.7-.55.75-1 0Z',
    molinillos: 'M0 0L0-1 .75-.75ZM0 0L1 0 .75.75ZM0 0L0 1-.75.75ZM0 0L-1 0-.75-.75Z',
    bellotas: 'M-.7-.35C-.7-.8.7-.8.7-.35ZM-.62-.22H.62C.62.45.3.85 0 1-.3.85-.62.45-.62-.22ZM-.08-.7L.05-1 .18-.95.1-.68Z',
    abetos: 'M0-1L.55-.3H.3L.75.3H.45L.9.8H.15V1H-.15V.8H-.9L-.45.3H-.75L-.3-.3H-.55Z',
    globos: 'M0-1C.95-1 .95.35 0 .55-.95.35-.95-1 0-1ZM0 .5L-.18.75H.18ZM0 .75C.2.85-.2.9 0 1.05L.1 1C-.1.9.3.85.06.75Z',
    golondrinas: 'M-1-.5C-.55-.55-.2-.35 0-.1.2-.35.55-.55 1-.5.6-.3.4 0 .25.2L.45.95 0 .45-.45.95-.25.2C-.4 0-.6-.3-1-.5Z',
    abanicos: 'M0 .8L-1-.1C-.55-.8.55-.8 1-.1Z' + circulo(0, .8, .17),
    notas: 'M-.12-.95L.75-.7V-.3L.12-.48V.55C.12 1.05-.75 1.1-.75.65-.75.3-.4.15-.12.28Z',
    cohetes: 'M0-1C.35-.7.45-.3.4.1H-.4C-.45-.3-.35-.7 0-1ZM-.4.18H.4V.5H-.4ZM-.04.5H.08V1.05H-.04Z',
    granadas: 'M0-.5C.55-.65.95-.2.9.3.85.8.45 1 0 1S-.85.8-.9.3C-.95-.2-.55-.65 0-.5ZM-.38-1L-.14-.75 0-1 .14-.75.38-1 .26-.5H-.26Z'
  }).map(([k, d]) => [k, new Path2D(d)])));
  function forma(q, k, s, i = 0, col = null) {
    const T = TON[k] || COL, c = col || T[i % T.length]; q.fillStyle = q.strokeStyle = c; q.lineCap = 'round'; const R = s * 0.72;
    if (SENDA[k]) { q.save(); q.scale(R, R); q.fill(SENDA[k]); q.restore(); }
    else if (k === 'copos') { q.lineWidth = Math.max(1, s * 0.16); q.beginPath(); for (let a = 0; a < 6; a++) { const x = Math.cos(a * TAU / 6), y = Math.sin(a * TAU / 6); q.moveTo(0, 0); q.lineTo(x * R, y * R); q.moveTo(x * R * 0.55 - y * R * 0.3, y * R * 0.55 + x * R * 0.3); q.lineTo(x * R * 0.45, y * R * 0.45); q.lineTo(x * R * 0.55 + y * R * 0.3, y * R * 0.55 - x * R * 0.3); } q.stroke(); }
    else if (k === 'serpentinas') { q.lineWidth = Math.max(1.4, s * 0.2); q.beginPath(); for (let u = 0; u <= 14; u++) { const x = (u / 14 - 0.5) * s * 2, y = Math.sin(u * 1.25) * s * 0.4; u ? q.lineTo(x, y) : q.moveTo(x, y); } q.stroke(); }
    else if (k === 'uvas') { for (const [x, y] of [[-0.5, -0.5], [0.05, -0.55], [0.55, -0.45], [-0.25, -0.02], [0.3, 0.02], [0.02, 0.5]]) { q.beginPath(); q.arc(x * R, y * R, R * 0.36, 0, TAU); q.fill(); } }
    else q.fillRect(-s / 2, -s * 0.32, s, s * 0.64);
  }
  let uso = '';
  const rnd = (a, b) => a + Math.random() * (b - a);
  function size() { W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1); cv.width = W * D; cv.height = H * D; }
  function add(p) { if (p.k === 'conf' && uso && !p.f3) { p.f3 = uso; p.n = Math.floor(Math.random() * 12); } if (L.length > 520) L.splice(0, 40); p = Object.assign({ t: 0, life: 1, vx: 0, vy: 0, gr: 0, r: 0, vr: 0, s: 4 }, p); p.s *= VB.z; L.push(p); if (!on) { on = true; last = performance.now(); VB.ritmo.pon(tick); } }
  function tick(now) {
    const dt = Math.min(0.04, (now - last) / 1000); last = now; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    L = L.filter(p => (p.t += dt) < p.life && p.y < H + 60);
    for (const p of L) {
      if (p.t < 0) continue; const k = p.t / p.life; p.vy += p.gr * dt; if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; } p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; g.save(); g.translate(p.x, p.y);
      if (p.k === 'conf') { g.rotate(p.r); const f = Math.cos(p.t * p.w + p.o); g.scale(1, f); g.globalAlpha = Math.min(1, (1 - k) * 4); g.fillStyle = f > 0 ? p.c : back(p.c); if (p.f3) { forma(g, p.f3, p.s * 1.25, p.n, f > 0 ? null : back(TON[p.f3][p.n % TON[p.f3].length])); g.restore(); continue; } p.sh ? (g.beginPath(), g.arc(0, 0, p.s * 0.62, 0, TAU), g.fill()) : g.fillRect(-p.s / 2, -p.s * 0.32, p.s, p.s * 0.64); if (f > 0.75) { g.globalAlpha *= (f - 0.75) * 2.6; g.fillStyle = '#fff'; g.fillRect(-p.s / 2, -p.s * 0.32, p.s, p.s * 0.3); } }
      else if (p.k === 'spark') { g.globalAlpha = 1 - k; g.strokeStyle = p.c; g.lineWidth = p.s * (1 - k * 0.7); g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-p.vx * 0.035, -p.vy * 0.035); g.stroke(); g.globalCompositeOperation = 'lighter'; const q = p.s * 7 * (1 - k * 0.5); g.globalAlpha = (1 - k) * 0.8; g.drawImage(halo(p.c), -q / 2, -q / 2, q, q); }
      else if (p.k === 'puff') { g.globalAlpha = (1 - k) * (p.a || 0.5); const q = p.s * 1.5 * (0.5 + VB.ease.out(k)); g.drawImage(halo(p.c), -q, -q, q * 2, q * 2); }
      else if (p.k === 'shard') { g.rotate(p.r); g.globalAlpha = Math.min(1, (1 - k) * 3); g.fillStyle = '#8a4b2c'; g.beginPath(); p.pts.forEach(q => g.lineTo(q[0], q[1] + p.R * 0.1)); g.fill(); g.beginPath(); p.pts.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.clip(); g.translate(-p.ox, -p.oy); if (!VB.art.put(g, p.tile, p.R * 1.63, D)) { g.fillStyle = p.c; g.fillRect(-99, -99, 198, 198); } }
      else if (p.k === 'ring') { g.globalAlpha = 1 - k; g.strokeStyle = p.c; g.lineWidth = p.s * (1 - k); g.beginPath(); g.arc(0, 0, p.R * VB.ease.out(k), 0, TAU); g.stroke(); }
      else if (p.k === 'text') { const q = p.t < 0.28 ? VB.ease.back(p.t / 0.28) : 1; g.globalAlpha = k > 0.72 ? (1 - k) / 0.28 : 1; g.rotate(p.r); g.scale(q, q); g.font = `${p.s}px ${p.f || 'Shrikhand'}, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = p.s * 0.24; g.strokeStyle = 'rgba(40,4,26,.35)'; g.strokeText(p.txt, 0, p.s * 0.09); g.strokeStyle = p.b || '#3b0a26'; g.strokeText(p.txt, 0, 0); const gr = g.createLinearGradient(0, -p.s * 0.5, 0, p.s * 0.45); gr.addColorStop(0, VB.mix(p.c, '#ffffff', 0.62)); gr.addColorStop(0.5, p.c); gr.addColorStop(1, VB.mix(p.c, '#c2390a', 0.3)); g.fillStyle = gr; g.fillText(p.txt, 0, 0); }
      else if (p.k === 'tesela') { g.rotate(p.r); g.scale(1, Math.abs(Math.cos(p.t * p.w + p.o))); g.globalAlpha = Math.min(1, (1 - k) * 3); g.fillStyle = p.c; g.beginPath(); g.moveTo(-p.s, 0); g.lineTo(0, -p.s * 0.8); g.lineTo(p.s, 0); g.lineTo(0, p.s * 0.8); g.fill(); g.globalAlpha *= 0.45; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-p.s, 0); g.lineTo(0, -p.s * 0.8); g.lineTo(p.s * 0.1, 0); g.fill(); }
      else if (p.k === 'rayo') { g.globalCompositeOperation = 'lighter'; g.strokeStyle = p.c; g.lineCap = g.lineJoin = 'round'; for (const [w, a] of [[3.6, 0.22], [1, 1]]) { g.globalAlpha = (1 - k * k) * a; g.lineWidth = p.s * w; g.beginPath(); g.moveTo(0, 0); p.q.forEach((s, j) => { const d = p.R * (j + 1) / p.q.length, z = j === p.q.length - 1 ? 0 : s; g.lineTo(Math.cos(p.a) * d - Math.sin(p.a) * z, Math.sin(p.a) * d + Math.cos(p.a) * z); }); g.stroke(); } }
      else if (p.k === 'astro') { let q = p.s * (1 - k * k); if (p.R) { const d = p.R * (1 - k) * (1 - k), a = p.a + k * k * 7; g.translate(Math.cos(a) * d, Math.sin(a) * d * 0.8); q = p.s * Math.min(1, k * 4); } g.globalAlpha = p.R ? Math.min(1, k * 4) : 1 - k * k; g.fillStyle = p.c; g.beginPath(); for (let j = 0; j < 8; j++) { const a = j * TAU / 8, d = j % 2 ? q * 0.3 : q * 1.6; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.fill(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= 0.5; g.drawImage(halo(p.c), -q * 2.4, -q * 2.4, q * 4.8, q * 4.8); }
      else if (p.k === 'rocket') { if (Math.random() < 0.8) add({ k: 'spark', x: p.x, y: p.y, vx: rnd(-30, 30), vy: rnd(40, 160), c: '#ffcf3b', s: 2.5, life: 0.4 }); g.fillStyle = '#fff8ef'; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill(); if (p.t + dt >= p.life) { bloom(p.x, p.y, p.c); if (p.snd) VB.audio.play('fire'); } }
      g.restore();
    }
    if (!L.length) { on = false; g.clearRect(0, 0, W, H); return false; }
  }
  function confetti(x, y, n = 40, pow = 420) { if (VB.calm()) n = Math.min(n, 8); for (let i = 0; i < n; i++) { const a = rnd(-Math.PI * 0.92, -Math.PI * 0.08), v = rnd(0.35, 1) * pow; add({ k: 'conf', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 1.25, gr: 620, drag: 1.5, vr: rnd(-6, 6), w: rnd(6, 14), o: rnd(0, 6), s: rnd(7, 12), sh: Math.random() < 0.3, c: COL[i % 7], life: rnd(1.4, 2.6) }); } }
  function rain(n = 70) { if (VB.calm()) return; for (let i = 0; i < n; i++) add({ k: 'conf', t: -rnd(0, 1.6), x: rnd(0, W), y: -14, vx: rnd(-30, 30), vy: rnd(90, 190), gr: 20, vr: rnd(-4, 4), w: rnd(4, 10), o: rnd(0, 6), s: rnd(7, 12), sh: Math.random() < 0.3, c: COL[i % 7], life: 6 }); }
  function sparks(x, y, n = 12, c = '#ffcf3b', v = 260) { if (VB.calm()) n = Math.min(4, n); for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(0.4, 1) * v; add({ k: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, gr: 420, c, s: rnd(2, 3.6), life: rnd(0.3, 0.65) }); } }
  function bloom(x, y, c) { const n = 46; for (let r = 0; r < 2; r++) for (let i = 0; i < n / (r + 1); i++) { const a = i / (n / (r + 1)) * TAU, v = (r ? 130 : 250) * rnd(0.88, 1.08); add({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gr: 120, drag: 1.7, c: r ? '#fff8ef' : c, s: 3.2, life: rnd(0.8, 1.25) }); } add({ k: 'puff', x, y, c, a: 0.35, s: 60, life: 0.4 }); }
  function rocket(x, y, snd = true, tx = x + rnd(-60, 60), ty = H * rnd(0.12, 0.34)) { const T = 0.62; add({ k: 'rocket', x, y, vx: (tx - x) / T, vy: (ty - y) / T, life: T, c: COL[Math.floor(rnd(0, 7))], snd }); if (snd) VB.audio.play('rocket'); }
  /* El azulejo se rompe en sus propios trozos: cada cascote enseña la parte que le toca del esmalte. */
  function shatter(x, y, R, c) {
    R *= VB.z;
    const a = R * 0.8, tile = c === '#ff8a4a' ? 'az_bomb' : 'az_' + VB.art.norma[0], cx = rnd(-0.2, 0.2) * a, cy = rnd(-0.2, 0.2) * a, E = [[-1, -1], [rnd(-0.3, 0.3), -1], [1, -1], [1, rnd(-0.3, 0.3)], [1, 1], [rnd(-0.3, 0.3), 1], [-1, 1], [-1, rnd(-0.3, 0.3)]].map(q => [q[0] * a, q[1] * a]);
    for (let i = 0; i < 8; i++) { const P = [[cx, cy], E[i], E[(i + 1) % 8]], ox = (P[0][0] + P[1][0] + P[2][0]) / 3, oy = (P[0][1] + P[1][1] + P[2][1]) / 3, b = Math.atan2(oy, ox), v = rnd(130, 300); add({ k: 'shard', tile, R, ox, oy, x: x + ox, y: y + oy, vx: Math.cos(b) * v, vy: Math.sin(b) * v - 170, gr: 1050, vr: rnd(-9, 9), c, pts: P.map(q => [q[0] - ox, q[1] - oy]), life: rnd(0.55, 0.9) }); }
    add({ k: 'puff', x, y, c: '#ffcf3b', a: 0.8, s: R * 0.95 / VB.z, life: 0.26 }); add({ k: 'puff', x, y, c: '#fff8ef', a: 0.4, s: R * 1.1 / VB.z, life: 0.5 }); sparks(x, y, 5, '#ffcf3b', 200);
  }
  /* o.solo: una exclamación nueva quita la anterior, para que no se pisen. */
  const text = (txt, x, y, o = {}) => { if (o.solo) for (const p of L) if (p.solo) p.t = Math.max(p.t, p.life * 0.86); return add({ k: 'text', txt, x: VB.clamp(x, 46, W - 46), y, vy: -46, s: 30, c: '#ffcf3b', r: rnd(-0.07, 0.07), life: 1.05, ...o }); };
  /* Los niveles altos de los logros estallan cada uno a su manera: m es el sitio de la medalla y c, el de su tarjeta. */
  function estalla(n, m, c) {
    const z = VB.z, x = m.left + m.width / 2, y = m.top + m.height * 0.44, uno = a => a[Math.floor(Math.random() * a.length)], radial = (i, n, v) => { const a = i / n * TAU + rnd(-0.06, 0.06); return { vx: Math.cos(a) * v * z, vy: Math.sin(a) * v * z }; }, echa = (n, f) => { if (VB.calm()) n = Math.min(6, n); for (let i = 0; i < n; i++) add({ x, y, ...f(i, n) }); };
    add({ k: 'puff', x, y, c: ['#ff7a14', '#c8a0ff', '#a8a0ff', '#ff8ae0', '#ffcf3b'][n - 8], a: 0.9, s: 90, life: 0.5 });
    if (n === 8) { /* un volcán: chorro de lava que cae, y brasas por toda la tarjeta */ echa(70, () => ({ k: 'spark', vx: rnd(-330, 330) * z, vy: rnd(-820, -180) * z, gr: 1150, c: uno(['#ffe07a', '#ffb01e', '#ff5a08', '#e02a04']), s: rnd(2.6, 6), life: rnd(0.8, 1.5) })); echa(30, () => ({ k: 'spark', x: rnd(c.left, c.right), y: c.bottom, vx: rnd(-30, 30), vy: rnd(-260, -70), gr: -40, c: uno(['#ffc040', '#ff6a10']), s: rnd(1.6, 3), life: rnd(0.9, 1.9) })); }
    else if (n === 9) echa(80, (i, n) => ({ k: 'tesela', ...radial(i, n, rnd(240, 760)), gr: 190, drag: 2.1, vr: rnd(-7, 7), w: rnd(4, 9), o: rnd(0, 6), c: `hsl(${i / n * 720 % 360} 95% 66%)`, s: rnd(4, 10), life: rnd(1, 1.9) }));
    else if (n === 10) { echa(9, (i, n) => ({ k: 'rayo', t: -i * 0.05, a: i / n * TAU + rnd(-0.2, 0.2), R: rnd(120, 250) * z, q: Array.from({ length: 10 }, () => rnd(-15, 15) * z), c: '#cfc4ff', s: 3, life: 0.34 })); echa(44, (i, n) => ({ k: 'spark', ...radial(i, n, rnd(260, 800)), drag: 3, c: uno(['#ffffff', '#b8a8ff', '#6a8cff']), s: rnd(2, 3.6), life: rnd(0.3, 0.8) })); }
    else if (n === 11) { /* las estrellas caen en espiral al centro y salen despedidas */ echa(64, () => ({ k: 'astro', a: rnd(0, TAU), R: rnd(120, 240) * z, c: uno(['#ffffff', '#ffb0ec', '#a88cff', '#7ad8ff', '#ffe0a0']), s: rnd(2, 4), life: rnd(0.6, 0.8) })); echa(64, (i, n) => ({ k: 'astro', t: -0.7, ...radial(i, n, rnd(300, 760)), drag: 2.6, c: uno(['#ffffff', '#ff8ae0', '#8a6aff', '#6ad0ff']), s: rnd(3, 7), life: rnd(0.8, 1.5) })); }
    else if (VB.calm()) sparks(x, y, 4); else { bloom(x, y, '#ff2a44'); [[0.55, 0.20], [0.86, 0.32], [0.28, 0.14], [0.70, 0.10], [0.45, 0.26]].forEach(([u, v], i) => setTimeout(() => cv.isConnected && rocket(c.left + c.width * u, c.top + 10, true, c.left + c.width * u + rnd(-30, 30), Math.max(H * 0.08, c.top - H * v)), 120 + i * 190)); }
  }
  const ring = (x, y, R, c, s = 8) => add({ k: 'ring', x, y, R, c, s, life: 0.5 });
  function start(c) { cv = c; g = cv.getContext('2d'); size(); addEventListener('resize', size); }
  VB.fx = { start, forma, usa: k => { uso = TON[k] ? k : ''; }, confetti, rain, sparks, estalla, rocket, shatter, text, ring, add, clear: () => { L = []; }, COL };
}
