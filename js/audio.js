/* Sonido sintetizado al vuelo: guitarra (cuerda pulsada), palmas, cajón y bajo. Ni un archivo de audio.
   La música la toca la orquestina de musica.js; los efectos con nota se afinan con el acorde que esté sonando. */
{
  let ac, master, mus, sfx, noise, on = { music: true, sfx: true, buzz: true };
  let timer = 0, next = 0, orq = null, suena = '', listo = '', pedido = null;
  const plucks = {};
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  /* Sin música se juega en mi mayor. Con música, en el acorde y la escala del compás que suena. */
  const MI = [0, { son: [4, 8, 11], bajo: 40 }, 4], MAYOR = [0, 2, 4, 5, 7, 9, 11], CROMA = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];
  const aqui = () => (orq && suena && orq.ahora()) || MI;
  /* n-ésima nota del acorde desde mi agudo, y n-ésimo peldaño de su escala. */
  function arpegio(n) { const s = aqui()[1].son; let m = 63, k = Math.max(0, n) + 1; while (k) if (s.includes(++m % 12)) k--; return m; }
  function peldano(n) { const [, A, arm] = aqui(), ton = CROMA[(arm + 12) % 12], S = MAYOR.map(i => (ton + i) % 12), vale = p => A.son.includes(p) || (S.includes(p) && !A.son.includes((p + 1) % 12)); let m = 70; while (!A.son.includes(++m % 12)); for (let k = Math.max(0, n - 1); k; k--) while (!vale(++m % 12)); return Math.min(m, 95); }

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
    if (ac.state === 'suspended') ac.resume(); if (pedido) music(...pedido);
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
  function pump() { if (!ac || ac.state !== 'running' || !orq || !orq.lista) return; if (next < ac.currentTime + 0.02) next = ac.currentTime + 0.12; while (next < ac.currentTime + 0.42) next += orq.toca(next); }
  /* Pide lo que toca en este sitio. Si ya está sonando, sigue por donde va y solo cambia el número de capas. */
  function music(modo, nivel = 1, zona) {
    pedido = [modo, nivel, zona]; if (!ac || !on.music) return; const [k, arr] = VB.musica.donde(modo, zona), id = k + JSON.stringify(arr); orq = orq || new VB.Orquesta(ac, mus);
    orq.nivel = nivel; if (id === suena) return; if (suena) orq.calla(); suena = id; if (listo !== id) orq.pide(k, arr); listo = ''; if (!timer) timer = setInterval(pump, 120);
  }
  /* Durante la cuenta atrás se van fabricando los instrumentos, para entrar a tiempo. */
  function alista(modo, zona) { if (!ac || !on.music || suena) return; const [k, arr] = VB.musica.donde(modo, zona); orq = orq || new VB.Orquesta(ac, mus); listo = k + JSON.stringify(arr); orq.pide(k, arr); }
  function para() { clearInterval(timer); timer = 0; if (suena || listo) orq.calla(0.35); suena = listo = ''; }
  function hush() { pedido = null; para(); }

  const now = () => (ac ? ac.currentTime : 0);
  const FX = {
    tap: () => { cajon(now(), false, 0.3); },
    /* Cada letra trazada sube un peldaño de la escala: la palabra suena a falseta. */
    letter: n => pluck(peldano(n), now(), 0.5),
    back: n => pluck(peldano(n), now(), 0.22),
    good: (n, lv) => { const t = now(); [0, 1, 2, 3].slice(0, Math.min(4, n - 1)).forEach(i => pluck(arpegio(i + lv - 1), t + i * 0.045, 0.5)); palma(t, 0.45); if (n > 4) palma(t + 0.12, 0.4); if (n > 5) { palma(t + 0.24, 0.45); cajon(t + 0.24, true, 0.6); } },
    bad: () => { const t = now(); cajon(t, true, 0.5); cajon(t + 0.09, true, 0.35); pluck(aqui()[1].bajo, t, 0.3); },
    repe: () => { const t = now(); const m = arpegio(0) - 12; pluck(m, t, 0.35); pluck(m, t + 0.1, 0.25); },
    level: l => { const t = now(); for (let i = 0; i < 5; i++) pluck(arpegio(i + l - 2), t + i * 0.05, 0.42); palma(t + 0.25, 0.5); },
    boom: () => { const t = now(); tone(t, 150, { to: 38, d: 0.42, v: 0.6 }); hit(t, { f: 3000, to: 220, v: 0.5, d: 0.35, type: 'lowpass' }); },
    pop: i => { const t = now() + i * 0.03; hit(t, { f: 2400, v: 0.3, d: 0.05 }); tone(t, 420 + i * 40, { to: 160, d: 0.07, v: 0.2 }); },
    drop: () => { const t = now(); [0, 0.05, 0.1].forEach(o => cajon(t + o, false, 0.2)); },
    claim: () => { const t = now(); hit(t, { f: 700, to: 2600, v: 0.22, d: 0.16 }); },
    steal: () => { const t = now(); pluck(53, t, 0.35); pluck(47, t + 0.07, 0.3); },
    tick: () => { const t = now(); cajon(t, false, 0.34); },
    lucky: () => { const t = now(); [0, 1, 2].forEach(i => tone(t + i * 0.06, hz(arpegio(i + 3)), { d: 0.25, v: 0.12 })); },
    dark: () => { const t = now(); tone(t, 320, { to: 40, d: 0.8, v: 0.3, type: 'sawtooth' }); hit(t, { f: 900, to: 80, v: 0.3, d: 0.7, type: 'lowpass' }); },
    /* el cohete que cierra la partida: mecha, silbido que sube y estallido con su traca */
    despega: () => { const t = now(); hit(t, { f: 6000, to: 3200, v: 0.16, d: 0.42, type: 'highpass' }); tone(t + 0.4, 420, { to: 2400, d: 1.1, v: 0.13 }); tone(t + 0.4, 434, { to: 2460, d: 1.1, v: 0.07, type: 'triangle' }); hit(t + 0.4, { f: 700, to: 5200, v: 0.22, d: 1.1 }); },
    traca: () => { const t = now(); tone(t, 140, { to: 30, d: 0.9, v: 0.7 }); hit(t, { f: 5200, to: 180, v: 0.6, d: 0.8, type: 'lowpass' }); for (const d of [0.22, 0.34, 0.48, 0.6, 0.74]) { tone(t + d, 120, { to: 40, d: 0.35, v: 0.28 }); hit(t + d, { f: 2600, to: 300, v: 0.22, d: 0.3, type: 'lowpass' }); } for (let i = 0; i < 34; i++) hit(t + 0.3 + Math.random() * 1.2, { f: 4200 + Math.random() * 3000, v: 0.09, d: 0.03 }); },
    rocket: () => { const t = now(); tone(t, 500, { to: 2200, d: 0.55, v: 0.12 }); hit(t, { f: 900, to: 5000, v: 0.2, d: 0.55 }); },
    /* la racha: prende, chisporrotea con cada palabra y se apaga */
    arde: lv => { const t = now(); hit(t, { f: 400, to: 3600, v: 0.34, d: 0.45 }); tone(t, hz(50 + lv * 4), { to: hz(62 + lv * 4), d: 0.34, v: 0.14, type: 'triangle' }); for (let i = 0; i < 8; i++) hit(t + 0.08 + Math.random() * 0.55, { f: 4600, v: 0.09, d: 0.025 }); },
    chispa: n => { const t = now() + 0.1; tone(t, hz(arpegio(2 + Math.min(n >> 1, 4))), { d: 0.2, v: 0.1 }); tone(t + 0.06, hz(arpegio(4 + Math.min(n >> 1, 4))), { d: 0.16, v: 0.07 }); },
    apaga: () => { const t = now() + 0.12; hit(t, { f: 6500, to: 700, v: 0.26, d: 0.6 }); tone(t, 260, { to: 90, d: 0.3, v: 0.09 }); },
    fire: () => { const t = now(); tone(t, 110, { to: 34, d: 0.6, v: 0.5 }); hit(t, { f: 4200, to: 300, v: 0.4, d: 0.5, type: 'lowpass' }); for (let i = 0; i < 9; i++) hit(t + 0.18 + Math.random() * 0.5, { f: 5200, v: 0.08, d: 0.03 }); },
    ole: i => { const t = now(); [0, 1, 2].forEach(k => pluck(arpegio(i % 5 + k), t + k * 0.02, 0.3)); palma(t, 0.4); },
    count: i => pluck(peldano(1 + i % 9) - 12, now(), 0.24),
    start: () => { const t = now(); for (let i = 0; i < 7; i++) pluck(arpegio(i) - 12, t + i * 0.022, 0.42); palma(t + 0.16, 0.6); cajon(t + 0.16, true, 0.7); },
    end: () => { const t = now(); for (let i = 0; i < 5; i++) palma(t + i * 0.09, 0.4); for (let i = 0; i < 7; i++) pluck(arpegio(6 - i) - 12, t + 0.1 + i * 0.03, 0.4); cajon(t + 0.45, true, 0.8); },
    slide: () => hit(now(), { f: 600, to: 2400, v: 0.12, d: 0.14 })
  };
  const play = (k, ...a) => { if (ac && on.sfx && ac.state === 'running') FX[k](...a); };
  /* Vibración. Va aparte de la música y los efectos. En la app la pone Android con los efectos afinados de cada móvil (y también en silencio); en el navegador, o con una app antigua, navigator.vibrate.
     iPhone no deja vibrar a una web. «p» es un nombre de VIBRA, unos milisegundos sueltos o un dibujo [vibra, calla, vibra…]. Por debajo de 12 ms muchos motores ni arrancan. */
  const VIBRA = { letra: 14, palabra: 35, larga: [35, 45, 60] };
  const puedeVibrar = () => !!((window.VerbenaApp && window.VerbenaApp.vibra) || navigator.vibrate);
  const buzz = p => {
    if (!on.buzz) return; const N = window.VerbenaApp, nombre = typeof p === 'number' ? (p <= 12 ? 'letra' : p <= 20 ? 'palabra' : 'fuerte') : typeof p === 'string' ? p : '';
    try { if (N && N.vibra) N.vibra(nombre || p.join()); else if (navigator.vibrate) navigator.vibrate(VIBRA[nombre] || (nombre ? Math.max(p, 14) || 40 : p)); } catch { /* sin vibración */ }
  };
  function set(o) { Object.assign(on, o); if (ac) { if (o.music === false) para(); else if (o.music && pedido) music(...pedido); mus.gain.setTargetAtTime(on.music ? 0.5 : 0, ac.currentTime, 0.05); sfx.gain.value = on.sfx ? 1 : 0; } }
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  VB.audio = { get suena() { return suena && { id: suena, nivel: orq.nivel, lista: orq.lista, muestras: Object.keys(orq.muestras).length }; }, boot, play, buzz, puedeVibrar, music, alista, hush, set, on, callado: si => { if (ac) si ? ac.suspend() : ac.resume(); }, level: l => { if (pedido) pedido[1] = l; if (orq) orq.nivel = l; }, duck: d => { if (ac && on.music) mus.gain.setTargetAtTime(d ? 0.18 : 0.5, ac.currentTime, 0.1); } };
}
