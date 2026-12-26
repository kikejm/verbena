/* Sonido sintetizado al vuelo: guitarra (cuerda pulsada), palmas, cajón y bajo. Ni un archivo de audio.
   La música es generativa: cadencia y motivos salen de un sorteo sobre una escala, y gana capas con el compás. */
{
  let ac, master, mus, sfx, noise, on = { music: true, sfx: true, buzz: true };
  let timer = 0, step = 0, next = 0, level = 0, mood = 'plaza', R = VB.rng(1), motif = [];
  const plucks = {};
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  /* Escala de mi con el segundo grado bemol y la tercera cambiante. */
  const SCALE = [52, 53, 56, 57, 59, 60, 62, 64, 65, 68, 69, 71, 72, 74, 76, 77, 80, 81];

  function boot() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(ac.destination);
    master = ac.createGain(); master.gain.value = 0.9; master.connect(comp);
    mus = ac.createGain(); mus.gain.value = on.music ? 0.5 : 0; mus.connect(master);
    sfx = ac.createGain(); sfx.gain.value = on.sfx ? 1 : 0; sfx.connect(master);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (const m of [40, 52, 64, 76]) plucks[m] = string(hz(m));
    if (ac.state === 'suspended') ac.resume();
  }
  /* Cuerda de nailon: Karplus-Strong precalculado. */
  function string(f) {
    const sr = ac.sampleRate, n = Math.floor(sr * 1.6), b = ac.createBuffer(1, n, sr), o = b.getChannelData(0), N = sr / f, L = Math.floor(N), buf = new Float32Array(L);
    let lp = 0; for (let i = 0; i < L; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.55; buf[i] = lp; }
    for (let i = 0, k = 0; i < n; i++) { const a = buf[k], c = buf[(k + 1) % L]; o[i] = a; buf[k] = (a * 0.52 + c * 0.476); k = (k + 1) % L; }
    b.rate = sr / L / f; return b;
  }
  function pluck(m, t, v = 0.5, out = sfx) {
    if (!ac) return;
    const k = Object.keys(plucks).reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a));
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = plucks[k]; s.playbackRate.value = 2 ** ((m - k) / 12) / plucks[k].rate;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.3); s.connect(g).connect(out); s.start(t); s.stop(t + 1.4);
  }
  function hit(t, { f = 1200, q = 1, v = 0.4, d = 0.08, type = 'bandpass', to }, out = sfx) {
    if (!ac) return;
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  }
  function tone(t, f, { to, d = 0.15, v = 0.3, type = 'sine' }, out = sfx) {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.03);
  }
  const palma = (t, v = 0.3, out = sfx) => { for (const o of [0, 0.011, 0.019]) hit(t + o, { f: 1500 + Math.random() * 500, q: 1.4, v: v * (o ? 0.55 : 1), d: 0.07 }, out); };
  const cajon = (t, low, v = 0.5, out = sfx) => { tone(t, low ? 96 : 190, { to: low ? 52 : 130, d: low ? 0.18 : 0.07, v }, out); hit(t, { f: low ? 500 : 2600, v: v * (low ? 0.2 : 0.45), d: 0.05 }, out); };

  /* ---- música ---- */
  const BPM = { home: 96, plaza: 108, traca: 126, banderines: 112, tombola: 118, apagon: 88, fin: 120 };
  const CH = [[45, 57, 60, 64], [43, 55, 59, 62], [41, 53, 57, 60], [40, 52, 56, 59]];
  function newMotif() { let p = 6 + R.int(6); motif = Array.from({ length: 8 }, (_, i) => { if (R() < (i % 2 ? 0.55 : 0.2)) return null; p = VB.clamp(p + R.int(5) - 2, 3, 15); return SCALE[p]; }); }
  function beat(t, s) {
    const d = 60 / BPM[mood] / 4, bar = Math.floor(s / 16) % 4, k = s % 16, c = CH[bar];
    if (s % 32 === 0) newMotif();
    if (k === 0 || k === 6 || k === 10) tone(t, hz(c[0] - (k === 10 ? 5 : 0)), { d: 0.26, v: 0.34, type: 'triangle' }, mus);
    const arp = [1, null, 2, 3, null, 2, 1, null, 3, null, 2, 1, null, 3, 2, null][k];
    if (arp) pluck(c[arp] + (mood === 'apagon' ? 12 : 0), t, 0.22, mus);
    if (level >= 1) { if ([2, 5, 8, 11, 14].includes(k)) palma(t, k === 8 ? 0.2 : 0.13, mus); if (k === 0 || k === 7) cajon(t, true, 0.4, mus); if (k === 4 || k === 12) cajon(t, false, 0.24, mus); }
    if (level >= 2) { const m = motif[(k >> 1) % 8]; if (k % 2 === 0 && m && bar % 2 === 0) pluck(m + 12, t, 0.26, mus); if (k % 4 === 0) c.slice(1).forEach((m, i) => pluck(m + 12, t + i * 0.014, 0.11, mus)); }
    if (level >= 3) { if (k % 2) palma(t, 0.09, mus); const m = motif[(k >> 1) % 8]; if (k % 2 === 0 && m) { tone(t, hz(m + 12), { d: d * 2.2, v: 0.06, type: 'square' }, mus); tone(t, hz(m + 12) * 1.005, { d: d * 2.2, v: 0.05, type: 'sawtooth' }, mus); } }
  }
  function pump() { if (!ac || ac.state !== 'running') return; if (next < ac.currentTime - 0.3) next = ac.currentTime + 0.05; while (next < ac.currentTime + 0.18) { beat(next, step++); next += 60 / BPM[mood] / 4; } }
  function music(m, l = 1) { mood = m; level = l; R = VB.rng(VB.hash(m) + (Date.now() & 1023)); step = 0; newMotif(); if (!timer) timer = setInterval(pump, 60); }
  function hush() { clearInterval(timer); timer = 0; }

  const now = () => (ac ? ac.currentTime : 0);
  const FX = {
    tap: () => { cajon(now(), false, 0.3); },
    /* Cada letra trazada sube un peldaño de la escala: la palabra suena a falseta. */
    letter: n => pluck(SCALE[Math.min(4 + n, 17)] + 12, now(), 0.5),
    back: n => pluck(SCALE[Math.min(4 + n, 17)] + 12, now(), 0.22),
    good: (n, lv) => { const t = now(); [0, 1, 2, 3].slice(0, Math.min(4, n - 1)).forEach(i => pluck([64, 68, 71, 76][i] + (lv - 1) * (lv > 2 ? 2.5 : 1), t + i * 0.045, 0.5)); palma(t, 0.45); if (n > 4) palma(t + 0.12, 0.4); if (n > 5) { palma(t + 0.24, 0.45); cajon(t + 0.24, true, 0.6); } },
    bad: () => { const t = now(); cajon(t, true, 0.5); cajon(t + 0.09, true, 0.35); pluck(41, t, 0.3); },
    repe: () => { const t = now(); pluck(60, t, 0.35); pluck(60, t + 0.1, 0.25); },
    level: l => { const t = now(); [64, 68, 71, 74, 76].forEach((m, i) => pluck(m + (l - 2) * 3, t + i * 0.05, 0.42)); palma(t + 0.25, 0.5); },
    boom: () => { const t = now(); tone(t, 150, { to: 38, d: 0.42, v: 0.6 }); hit(t, { f: 3000, to: 220, v: 0.5, d: 0.35, type: 'lowpass' }); },
    pop: i => { const t = now() + i * 0.03; hit(t, { f: 2400, v: 0.3, d: 0.05 }); tone(t, 420 + i * 40, { to: 160, d: 0.07, v: 0.2 }); },
    drop: () => { const t = now(); [0, 0.05, 0.1].forEach(o => cajon(t + o, false, 0.2)); },
    claim: () => { const t = now(); hit(t, { f: 700, to: 2600, v: 0.22, d: 0.16 }); },
    steal: () => { const t = now(); pluck(53, t, 0.35); pluck(47, t + 0.07, 0.3); },
    tick: () => { const t = now(); cajon(t, false, 0.34); },
    lucky: () => { const t = now(); [76, 81, 88].forEach((m, i) => tone(t + i * 0.06, hz(m), { d: 0.25, v: 0.12 })); },
    dark: () => { const t = now(); tone(t, 320, { to: 40, d: 0.8, v: 0.3, type: 'sawtooth' }); hit(t, { f: 900, to: 80, v: 0.3, d: 0.7, type: 'lowpass' }); },
    rocket: () => { const t = now(); tone(t, 500, { to: 2200, d: 0.55, v: 0.12 }); hit(t, { f: 900, to: 5000, v: 0.2, d: 0.55 }); },
    /* la racha: prende, chisporrotea con cada palabra y se apaga */
    arde: lv => { const t = now(); hit(t, { f: 400, to: 3600, v: 0.34, d: 0.45 }); tone(t, hz(50 + lv * 4), { to: hz(62 + lv * 4), d: 0.34, v: 0.14, type: 'triangle' }); for (let i = 0; i < 8; i++) hit(t + 0.08 + Math.random() * 0.55, { f: 4600, v: 0.09, d: 0.025 }); },
    chispa: n => { const t = now() + 0.1; tone(t, hz(74 + Math.min(n, 12)), { d: 0.2, v: 0.1 }); tone(t + 0.06, hz(81 + Math.min(n, 12)), { d: 0.16, v: 0.07 }); },
    apaga: () => { const t = now() + 0.12; hit(t, { f: 6500, to: 700, v: 0.26, d: 0.6 }); tone(t, 260, { to: 90, d: 0.3, v: 0.09 }); },
    fire: () => { const t = now(); tone(t, 110, { to: 34, d: 0.6, v: 0.5 }); hit(t, { f: 4200, to: 300, v: 0.4, d: 0.5, type: 'lowpass' }); for (let i = 0; i < 9; i++) hit(t + 0.18 + Math.random() * 0.5, { f: 5200, v: 0.08, d: 0.03 }); },
    ole: i => { const t = now(); [64, 68, 71].forEach((m, k) => pluck(m + (i % 5) * 2, t + k * 0.02, 0.3)); palma(t, 0.4); },
    count: i => pluck(64 + (i % 12), now(), 0.24),
    start: () => { const t = now(); [52, 56, 59, 64, 68, 71, 76].forEach((m, i) => pluck(m, t + i * 0.022, 0.42)); palma(t + 0.16, 0.6); cajon(t + 0.16, true, 0.7); },
    end: () => { const t = now(); for (let i = 0; i < 5; i++) palma(t + i * 0.09, 0.4); [76, 71, 68, 64, 59, 56, 52].forEach((m, i) => pluck(m, t + 0.1 + i * 0.03, 0.4)); cajon(t + 0.45, true, 0.8); },
    slide: () => hit(now(), { f: 600, to: 2400, v: 0.12, d: 0.14 })
  };
  const play = (k, ...a) => { if (ac && on.sfx && ac.state === 'running') FX[k](...a); };
  const buzz = p => { if (on.buzz && navigator.vibrate) try { navigator.vibrate(p); } catch { /* sin vibración */ } };
  function set(o) { Object.assign(on, o); if (ac) { mus.gain.setTargetAtTime(on.music ? 0.5 : 0, ac.currentTime, 0.05); sfx.gain.value = on.sfx ? 1 : 0; } }
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  VB.audio = { boot, play, buzz, music, hush, set, on, level: l => { level = l; }, duck: d => { if (ac && on.music) mus.gain.setTargetAtTime(d ? 0.18 : 0.5, ac.currentTime, 0.1); } };
}
