/* Vista del tablero: azulejos con muelles que se encienden al tocarlos y la palabra en curso colgada en banderines. */
{
  const { Spring, clamp, lerp } = VB, { layout } = VB.board, TAU = Math.PI * 2;
  const ART = VB.art, UD = 1.63;          /* lado del azulejo en radios de trabajo */
  const HUECO = 0.885;                    /* hueco del marco respecto a su medio lado */
  /* estado → [azulejo, tinta de la letra] */
  const FACE = { norm: ['norm', 'azul'], sel: ['sel', 'vino'], good: ['good', 'blanco'], bad: ['bad', 'blanco'], repe: ['repe', 'blanco'], gold: ['gold', 'vino'], bomb: ['bomb', 'blanco'], dark: ['dark', null], warm: ['warm', 'miel'], carbon: ['dark', null], ascua: ['bomb', 'blanco'] };
  /* Caretas que tapan letras. */
  const CARAS = [0, 1, 2].map(k => { const i = new Image(); i.dataset.k = k; return i; }), cargaCaras = () => CARAS.forEach((i, k) => { if (!i.src) i.src = `img/ui/careta_${k}.webp`; });
  const SOM = new Map();
  /* Sombra blanda del azulejo sobre el fondo. */
  function shade(R, D) {
    const k = Math.round(R * D); let c = SOM.get(k); if (c) return c; if (SOM.size > 12) SOM.clear(); const a = R * UD / 2, m = R * 0.5, s = a * 2 + m * 2; c = document.createElement('canvas'); c.width = c.height = Math.ceil(s * D); const g = c.getContext('2d'); g.scale(D, D);
    g.shadowColor = 'rgba(24,0,18,.62)'; g.shadowBlur = R * 0.26 * D; g.shadowOffsetX = 0; g.shadowOffsetY = s * D; g.fillStyle = '#000'; g.beginPath(); g.roundRect(m, m - s, a * 2, a * 2, R * 0.24); g.fill(); c.s = s; SOM.set(k, c); return c;
  }

  /* Luz del azulejo encendido: el resplandor que derrama alrededor y el brillo de dentro. */
  const LUZ = new Map();
  function luz(R, D) {
    const k = Math.round(R * D); let c = LUZ.get(k); if (c) return c; if (LUZ.size > 12) LUZ.clear(); const a = R * UD / 2, m = R * 0.75, s = (a + m) * 2, mk = (z, f) => { const v = document.createElement('canvas'); v.width = v.height = Math.ceil(z * D); const g = v.getContext('2d'); g.scale(D, D); f(g); v.s = z; return v; };
    c = { fuera: mk(s, g => { g.shadowOffsetY = s * D; g.fillStyle = '#000'; for (const [b, col] of [[0.62, 'rgba(255,158,20,.75)'], [0.2, 'rgba(255,214,84,.95)']]) { g.shadowColor = col; g.shadowBlur = R * b * D; g.beginPath(); g.roundRect(m, m - s, a * 2, a * 2, R * 0.26); g.fill(); } }),
      dentro: mk(a * 2, g => { const q = g.createRadialGradient(a, a * 0.92, 0, a, a, a * 1.12); q.addColorStop(0, 'rgba(255,253,222,1)'); q.addColorStop(0.42, 'rgba(255,243,150,.8)'); q.addColorStop(0.8, 'rgba(255,226,92,.52)'); q.addColorStop(1, 'rgba(255,216,70,.25)'); g.fillStyle = q; g.beginPath(); g.roundRect(a * 0.04, a * 0.04, a * 1.92, a * 1.86, R * 0.22); g.fill(); }) };
    LUZ.set(k, c); return c;
  }

  class BoardView {
    /* on: {word(path), step(n)} */
    constructor(cv, on = {}) {
      this.cv = cv; this.g = cv.getContext('2d'); this.on = on; this.letters = null; this.path = []; this.live = false; this.t = 0; this.run = true; this.mode = 'plaza'; this.owner = null; this.colorOf = () => '#2f55d4';
      this.G = layout(16); this.mk = () => this.G.cells.map(() => ({ y: new Spring(0, 420, 21), s: new Spring(1, 460, 20), x: new Spring(0, 700, 15), r: new Spring(0, 260, 14), fall: null, st: 'norm', until: 0, lit: new Spring(1, 90, 17), flip: 1, luz: 0, ola: 0 })); this.T = this.mk();
      this.pen = []; this.sagK = new Spring(0, 160, 9); this.msg = null; this.locked = true; this.saltan = []; this.puestas = 0; this.bind(); this.size(); this.last = performance.now(); VB.ritmo.pon(n => { if (!this.run) return false; this.frame(n); });
      this.ro = new ResizeObserver(() => this.size()); this.ro.observe(cv);
    }
    kill() { this.run = false; this.ro.disconnect(); }
    size() { const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w) return; this.quieto = 0; this.W = w; this.H = h; this.nv = VB.nivel; this.D = Math.min(this.nv ? 2 : 3, VB.dpr); this.cv.width = Math.round(w * this.D); this.cv.height = Math.round(h * this.D); this.top = this.on.bare ? 0 : clamp(h * 0.19, 62, 92); const av = h - this.top; const hw = this.G.hw + 0.1; this.R = Math.min((w - 4) * HUECO / (hw * 2), (av - 6) * HUECO / (hw * 2.03), VB.ap ? 90 : 62); this.U = this.R * hw / HUECO; this.cx = w / 2; this.cy = this.top + av / 2; }
    pos(i) { const c = this.G.cells[i], o = this.off; return [this.cx + c.x * this.R + (o ? o[0] : 0), this.cy + c.y * this.R + (o ? o[1] : 0)]; }
    /* Posición en la ventana, para lanzar partículas desde ahí. */
    abs(i) { const r = this.cv.getBoundingClientRect(), p = this.pos(i); return [r.left + p[0] * VB.z, r.top + p[1] * VB.z]; }

    /* Borde inferior del marco: ahí van los gritos, para no tapar ni la palabra ni las letras. */
    bajo() { return this.cv.getBoundingClientRect().top + (this.cy + this.U * 1.02) * VB.z; }

    bind() {
      const c = this.cv, at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / VB.z, (e.clientY - r.top) / VB.z]; };
      const hit = (p, k) => { let b = -1, d = this.R * k; for (let i = 0; i < this.G.n; i++) { const q = this.pos(i), e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < d) { d = e; b = i; } } return b; };
      c.addEventListener('pointerdown', e => {
        if (this.locked || !this.letters || this.live) return; VB.audio.boot(); if (this.tramp) this.tramp.toca(...at(e), this); const i = hit(at(e), 0.95); if (i < 0) return; e.preventDefault(); if (this.vedada(i)) { this.niega(i); return; } try { c.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
        this.pid = e.pointerId; this.live = true; clearTimeout(this.suelta); this.drop(); this.push(i);
      });
      c.addEventListener('pointermove', e => {
        if (!this.live || e.pointerId !== this.pid) return; const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        for (const q of ev.length ? ev : [e]) { const p = at(q); if (this.tramp) this.tramp.toca(p[0], p[1], this); const i = hit(p, 0.74), L = this.path; if (i < 0) continue; if (i === L[L.length - 1]) continue; const k = L.indexOf(i);
          if (k >= 0) { if (k === L.length - 2) { this.release(L.pop()); this.words(); VB.audio.play('back', L.length); VB.audio.buzz('letra'); } } else if (this.G.nb[L[L.length - 1]].includes(i)) { if (this.vedada(i)) this.niega(i); else this.push(i); } }
      });
      /* La palabra se forma sin levantar el dedo. Un toque suelto enciende la letra un instante y se apaga solo. */
      const up = e => { if (!this.live || e.pointerId !== this.pid) return; this.live = false; if (this.path.length > 1) this.send(); else this.suelta = setTimeout(() => { if (!this.live && this.path.length === 1) this.drop(); }, 280); };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', e => { if (this.live && e.pointerId === this.pid) { this.live = false; this.drop(); } });
    }
    /* Azulejo que ahora mismo no se puede usar: lleva careta o es carbón. */
    vedada(i) { return !!(this.tapas && this.tapas.has(i)) || !!(this.fuego && this.fuego.carbon.has(i)); }
    niega(i) { const t = this.T[i]; if (this.t < (this.nega || 0)) return; this.nega = this.t + 0.35; t.x.kick(this.R * 9); VB.audio.play('back', 1); VB.audio.buzz(12); }
    /* Se quitan las caretas de unos azulejos: saltan, giran y caen fuera del marco. */
    destapa(L, nuevas) {
      const t0 = this.t; L.forEach((i, k) => { const [x, y] = this.pos(i); this.saltan.push({ k: this.cara(i), x, y, t: -0.12 - k * 0.07, vx: (x - this.cx) * 0.9 + (k % 2 ? 60 : -60), vr: k % 2 ? 5 : -5 }); setTimeout(() => { if (this.T[i]) { this.T[i].flip = 0; this.T[i].s.kick(5); } }, 120 + k * 70); }); if (nuevas) { this.tanda = (this.tanda || 0) + 1; this.puestas = t0 + 0.75; }
    }
    cara(i) { return Math.floor(Math.abs(Math.sin(i * 12.9 + (this.tanda || 0) * 7.7 + 1)) * 43758) % 3; }
    push(i) { this.path.push(i); const t = this.T[i]; t.y.to = -this.R * 0.17; t.s.to = 1.07; t.s.kick(3.4); t.st = 'sel'; t.until = 0; t.ola = 1; const n = this.path.length; VB.audio.play('letter', n); VB.audio.buzz('letra'); this.words(); this.on.step && this.on.step(n); }
    release(i) { const t = this.T[i]; t.y.to = 0; t.s.to = 1; if (t.st === 'sel') t.st = 'norm'; }
    drop() { this.path.forEach(i => this.release(i)); this.path = []; this.words(); }
    send() { const p = this.path.slice(); this.path = []; p.forEach(i => this.release(i)); if (p.length) this.on.word && this.on.word(p); }
    /* Banderines de la palabra en curso. */
    words() { const L = this.path.map(i => this.letters[i]); while (this.pen.length > L.length) this.pen.pop(); L.forEach((l, i) => { if (!this.pen[i]) this.pen[i] = { l, s: new Spring(0, 300, 15), a: new Spring((Math.random() - 0.5) * 0.9, 90, 6.5), x: null }; else this.pen[i].l = l; this.pen[i].s.to = 1; }); this.sagK.kick(5); this.msg = null; }
    say(kind, txt) { this.msg = { kind, txt, t: 0 }; this.pen.forEach((p, i) => { p.a.kick(kind === 'good' ? (i % 2 ? 9 : -9) : 14); }); }
    set(letters, drop = true) { if (letters.length !== this.G.n) { this.G = layout(letters.length); this.T = this.mk(); this.size(); } this.letters = letters.slice(); if (drop) this.T.forEach((t, i) => { t.fall = { t: -0.05 - this.G.cells[i].r * 0.055 - Math.random() * 0.12, h: 1 }; }); }
    mark(path, st, secs) { path.forEach((i, k) => { const t = this.T[i]; t.st = st; t.until = this.t + secs + k * 0.03; if (st === 'good') setTimeout(() => { t.y.kick(-this.R * 9); t.s.kick(4); }, k * 38); else t.x.kick(st === 'bad' ? this.R * 24 * (k % 2 ? 1 : -1) : this.R * 9); }); }
    blast(holes, letters, bombed) { const col = '#fdfbff'; holes.forEach((i, k) => { const [x, y] = this.abs(i); setTimeout(() => { VB.fx.shatter(x, y, this.R, bombed ? '#ff8a4a' : col); if (k % 2 === 0) VB.audio.play('pop', k); }, k * 34); this.T[i].fall = { t: -0.3 - k * 0.03, h: 1, gone: true }; }); this.G.nb.forEach((nb, i) => { if (!holes.includes(i) && nb.some(j => holes.includes(j))) this.T[i].x.kick((Math.random() - 0.5) * this.R * 14); }); this.letters = letters.slice(); }
    /* El tranvía: la fila corre un sitio y los azulejos llegan rodando desde donde estaban. Solo suelta la palabra (o apaga la pista)
       que pise esa fila; lo que se esté trazando en las demás sigue igual. */
    corre(letters, v) { const k = this.G.k, paso = (this.G.cells[1].x - this.G.cells[0].x) * this.R, pisa = i => Math.floor(i / k) === v.fila; if (this.path.some(pisa)) { this.drop(); this.live = false; } if (this.guia && this.guia.path.some(pisa)) this.sinPista(); this.letters = letters.slice(); for (let c = 0; c < k; c++) { const t = this.T[v.fila * k + c]; t.x.v = -v.dir * paso; t.x.d = 0; } }
    flip(won) { won.forEach((i, k) => { this.T[i].flip = -k * 0.05; }); }

    face(i) {
      const t = this.T[i]; if (t.until && this.t > t.until) { t.until = 0; if (t.st !== 'sel') t.st = 'norm'; } if (t.st !== 'norm') return FACE[t.st]; if (this.lucky === i) return FACE.gold; if (this.piedras && this.piedras.has(i)) return FACE.warm; if (this.bombs && this.bombs.has(i)) return FACE.bomb; if (this.fuego) { if (this.fuego.carbon.has(i)) return FACE.carbon; if (this.fuego.arde.has(i)) return FACE.ascua; }
      if (this.owner && this.owner[i]) { const c = this.colorOf(this.owner[i].who); if (!c) return ART.norma; const k = 'own' + c; return FACE[k] || (FACE[k] = [VB.ARTE.tablero['az_own' + c.slice(1)] ? 'own' + c.slice(1) : 'good', 'blanco']); } return ART.norma;
    }
    /* ¿Hay algo que se mueva? 2: sí, y rápido. 1: solo luces y mechas, que van a la mitad de cuadros. 0: nada, y entonces no se
       vuelve a pintar. Es lo que más ahorra durante la partida. */
    vivo() {
      if (this.live || this.path.length || this.tramp || this.msg || this.saltan.length || this.t < this.puestas + 0.8) return 2;
      const q = s => Math.abs(s.v - s.to) > 0.002 || Math.abs(s.d) > 0.02; if (Math.abs(this.sagK.v) > 0.02 || Math.abs(this.sagK.d) > 0.1 || this.pen.length) return 2;
      let f = this.G.n + VB.ritmo.vuelta * 13 + (VB.scene.amb.dark ? 7 : 0) + (ART.norma[0] === 'norm' ? 0 : 3) + (this.piedras ? this.piedras.size * 101 : 0) + (this.tapas ? [...this.tapas].reduce((a, i) => a + 1 + i * 37, 0) : 0) + (this.fuego ? [...this.fuego.carbon].reduce((a, i) => a + 1 + i * 41, 0) : 0); for (let i = 0; i < this.T.length; i++) { const t = this.T[i]; if (t.fall || t.until || t.flip < 1 || t.ola > 0.001 || t.luz > 0.003 || q(t.y) || q(t.s) || q(t.x)) return 2; const o = this.owner && this.owner[i], l = this.letters[i]; f = (f * 31 + l.charCodeAt(0) + (o ? o.n * 7 + VB.hash(String(o.who)) % 9973 : 0) + t.st.charCodeAt(0)) | 0; }
      if (f !== this.firma) { this.firma = f; return 2; } return this.guia || this.mode === 'apagon' || (this.bombs && this.bombs.size) || this.lucky >= 0 || (this.fuego && (this.fuego.arde.size || this.fuego.carbon.size)) ? 1 : 0;
    }
    frame(now) {
      if (this.nv !== VB.nivel) this.size(); const { g, D, W, H, R } = this, v = W && this.letters ? this.vivo() : 0; if (v) this.quieto = 0; if (v === 1 && (this.par ^= 1)) return;
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt; if (!W || !this.letters || (!v && ++this.quieto > 3)) return; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
      /* marco de madera lacada con el fondo forrado */
      if (this.tramp && !this.tramp.step(dt)) this.tramp = null; this.off = this.tramp ? this.tramp.marco(R) : null; const dk = this.mode === 'apagon'; g.save(); g.translate(this.cx + (this.off ? this.off[0] : 0), this.cy + (this.off ? this.off[1] : 0)); if (this.G.n) ART.put(g, dk ? 'marco_noche' : 'marco', this.U, D); g.restore();
      /* orden de pintado: por filas, y las levantadas al final */
      const ord = [...this.T.keys()].sort((a, b) => (this.path.indexOf(a) >= 0) - (this.path.indexOf(b) >= 0) || a - b), P = [], dark = this.mode === 'apagon' && this.lights;
      const lz = luz(R, D), n = this.path.length; let sueltas = false;
      for (const i of ord) {
        const t = this.T[i], k = this.path.indexOf(i); t.luz += ((k >= 0 ? 1 : 0) - t.luz) * (1 - Math.exp(-dt * (k >= 0 ? 22 : 7))); t.ola = Math.max(0, t.ola - dt * 3.2);
        /* antes de la primera letra encendida, el resplandor de todas: cae sobre las vecinas y no sobre la propia palabra */
        if (k >= 0 && !sueltas) { sueltas = true; for (const j of this.path) { const [x, y] = this.pos(j), q = this.T[j], z = lz.fuera.s * (1 + q.ola * 0.12); g.globalAlpha = q.luz * (0.88 + q.ola * 0.12); g.drawImage(lz.fuera, x + q.x.v - z / 2, y + q.y.v - z / 2, z, z); } g.globalAlpha = 1; }
        t.y.step(dt); t.s.step(dt); t.x.step(dt); let [x, y] = this.pos(i), sc = t.s.v, al = 1, sq = 1, rot = 0;
        if (t.fall) { t.fall.t += dt * 1.9; const u = t.fall.t; if (u >= 1) { t.fall = null; } else if (u < 0) { P[i] = null; continue; } else { const e = VB.ease.bounce(u); y -= (1 - e) * (this.cy + R * 2) * 0.9; al = clamp(u * 6, 0, 1); rot = (1 - e) * (i % 2 ? 0.5 : -0.5); } }
        if (t.flip < 1) { t.flip = Math.min(1, t.flip + dt * 3.4); sq = Math.abs(Math.cos(clamp(t.flip, 0, 1) * Math.PI)); sq = Math.max(0.06, sq); }
        let f = this.face(i), li = 1; if (dark) { t.lit.to = this.lights(i) || t.st !== 'norm' ? 1 : 0; li = clamp(t.lit.step(dt), 0, 1); if (t.st === 'norm') f = FACE.warm; }
        const px = x + t.x.v, py = y + t.y.v; P[i] = [px, py, sc, sq, f, al, li, rot]; g.save(); g.globalAlpha = al; g.translate(px, py); g.rotate(rot); g.scale(sc * sq, sc); const S = R * UD, sd = shade(R, D), up = -t.y.v / R; g.globalAlpha = al * (1 - up); g.drawImage(sd, -sd.s / 2 - R * 0.02, -sd.s / 2 + R * 0.12 - t.y.v * 1.3, sd.s, sd.s); g.globalAlpha = al;
        if (li < 1) ART.put(g, 'az_dark', S, D); if (li > 0.01) { g.globalAlpha = al * li; ART.put(g, 'az_' + f[0], S, D); }
        /* la letra que arde se va tostando hasta hacerse carbón */
        if (f === FACE.ascua) { g.globalAlpha = al * clamp(this.edad(i), 0, 1) * 0.72; ART.put(g, 'az_dark', S, D); }
        /* una ola de luz recorre la palabra en el orden de las letras */
        if (t.luz > 0.02 && t.st === 'sel') { const u = k < 0 ? 9 : (this.t * 7 - k) % (n + 7), o = Math.exp(-u * u * 0.9) * (n > 1 ? 0.5 : 0); g.globalAlpha = al * t.luz * Math.min(1, 0.66 + o * 0.7 + t.ola * 0.34); g.drawImage(lz.dentro, -S / 2, -S / 2, S, S); }
        g.restore();
      }
      g.textAlign = 'center'; g.textBaseline = 'alphabetic'; if (this.fuego) for (const i of [...this.fuego.arde.keys()].sort((a, b) => a - b)) if (P[i] && !this.T[i].fall) this.llamas(P[i][0], P[i][1], i);
      for (const i of ord) {
        const p = P[i]; if (!p) continue; if (this.tapas && this.tapas.has(i) && this.careta(p, i)) continue; if (p[4] === FACE.carbon) { this.rescoldo(p, i); continue; } const [x, y, sc, sq, f, al, li, rot] = p, l = this.letters[i]; g.save(); g.globalAlpha = al * li; g.translate(x, y); g.rotate(rot); g.scale(sc * sq, sc); if (this.owner && this.owner[i] && this.owner[i].fijo && this.T[i].st === 'norm') this.filete(); const tr = this.tramp && this.tramp.letra(i); if (tr) { g.rotate(tr[0]); g.scale(tr[1], tr[2]); } const alto = 'ñäöü'.includes(l); if (alto) g.translate(0, R * 0.09); if (f[1]) ART.put(g, `let_${f[1]}_${ART.letter(l)}`, R * UD * (l.length > 1 ? 0.55 : alto ? 0.56 : 0.63), D); if (alto) g.translate(0, -R * 0.09);
        if (this.owner && this.owner[i] && this.T[i].st === 'norm') { const n = Math.min(8, this.owner[i].n); g.fillStyle = 'rgba(255,255,255,.92)'; for (let k = 0; k < n && !this.owner[i].fijo; k++) { g.beginPath(); g.arc((k - (n - 1) / 2) * R * 0.135, R * 0.6, R * 0.045, 0, TAU); g.fill(); } }
        g.restore();
        if (this.lucky === i) this.ticket(x, y); if (this.bombs && this.bombs.has(i) && !this.T[i].fall) this.fuse(x, y, i);
      }
      if (this.saltan.length) this.vuelan(dt);
      this.estela(dt);
      if (this.tramp) this.tramp.pinta(g, this, D);
      if (!this.on.bare) this.pennants(dt);
    }
    /* La careta puesta en su azulejo. Devuelve si ya tapa la letra. Las de una tanda nueva caen una a una. */
    careta(p, i) {
      const { g, R } = this, im = CARAS[this.cara(i)], u = clamp((this.t - this.puestas - (i % 5) * 0.06) / 0.34, 0, 1); if (u <= 0) return false; const e = VB.ease.back(u), s = R * 1.62 * (1.7 - 0.7 * e); if (!im.complete || !im.naturalWidth) return true;
      g.save(); g.globalAlpha = p[5] * Math.min(1, u * 3); g.translate(p[0], p[1] - (1 - e) * R * 0.7); g.rotate(p[7] + Math.sin(i * 5) * 0.09); g.scale(p[2] * p[3], p[2]); g.save(); g.globalAlpha *= 0.3; g.fillStyle = '#2a0a30'; g.beginPath(); g.ellipse(R * 0.05, R * 0.14, R * 0.56, R * 0.5, 0, 0, TAU); g.filter = 'none'; g.fill(); g.restore(); g.drawImage(im, -s / 2, -s / 2, s, s); g.restore(); return u > 0.5;
    }
    vuelan(dt) {
      const { g, R } = this; this.saltan = this.saltan.filter(c => c.t < 1.05); for (const c of this.saltan) { c.t += dt; const u = Math.max(0, c.t), im = CARAS[c.k], s = R * 1.62 * (1 + Math.min(u, 0.4) * 0.8); if (!im.naturalWidth) continue; g.save(); g.globalAlpha = clamp((1.05 - u) * 4, 0, 1); g.translate(c.x + c.vx * u, c.y - R * 6.2 * u + R * 9.5 * u * u); g.rotate(c.vr * u); g.drawImage(im, -s / 2, -s / 2, s, s); g.restore(); }
    }
    /* Cuánto lleva ardiendo un azulejo: de 0, recién prendido, a 1, carbón. La pone la partida. */
    edad() { return 0; }
    /* Fuego: las mismas lenguas de la racha, plantadas en la base del azulejo. Van por debajo de la letra, que se sigue leyendo. */
    llamas(x, y, i) {
      const { g, R } = this, t = VB.calm() ? 3 : this.t, nace = clamp(this.edad(i) * 14, 0.3, 1), n = 5; g.save(); g.translate(x, y);
      const r = g.createRadialGradient(0, R * 0.1, 0, 0, R * 0.1, R * 1.25); r.addColorStop(0, 'rgba(255,150,30,.55)'); r.addColorStop(1, 'rgba(255,110,20,0)'); g.fillStyle = r; g.fillRect(-R * 1.3, -R * 1.2, R * 2.6, R * 2.6);
      for (const k of [0, 4, 2, 1, 3]) { const u = (k / (n - 1) - 0.5) * 2, late = 0.8 + 0.13 * Math.sin(t * (6 + (k + i) % 4) + k * 2.3 + i) + 0.1 * Math.sin(t * (11 + k % 3 * 2) + k * 5.1 + i * 3), alto = R * (k % 2 ? 1.25 : 1.78 - Math.abs(u) * 0.35) * late * nace; VB.racha.llama(g, u * R * 0.56, R * 0.8, R * (0.62 - Math.abs(u) * 0.1), alto, Math.sin(t * 3.1 + k * 1.7 + i) * 0.16); }
      if (!VB.calm()) for (let k = 0; k < 4; k++) { const q = (t * (0.7 + k * 0.13) + k * 0.37 + i * 0.21) % 1; g.globalAlpha = 1 - q; g.fillStyle = k % 2 ? '#ffd75a' : '#ff9a2e'; g.beginPath(); g.arc(Math.sin(k * 9.7 + i + t * 1.6) * R * 0.6, R * 0.2 - q * R * 1.7, R * 0.045 * (1.2 - q * 0.6), 0, TAU); g.fill(); }
      g.restore();
    }
    /* Carbón: grietas con el rescoldo todavía vivo. */
    rescoldo(p, i) {
      const { g, R } = this, a = 0.5 + 0.35 * Math.sin((VB.calm() ? 1 : this.t) * 1.6 + i * 2); g.save(); g.translate(p[0], p[1]); g.rotate(i * 1.57 + 0.2); g.scale(p[2], p[2]); g.lineCap = g.lineJoin = 'round';
      const G = [[[-0.5, -0.12], [-0.24, 0.02], [-0.1, -0.16], [0.16, -0.05], [0.28, -0.3], [0.5, -0.36]], [[0.16, -0.05], [0.24, 0.2], [0.1, 0.36], [0.2, 0.54]], [[-0.24, 0.02], [-0.34, 0.26], [-0.2, 0.46]]];
      for (const [w, c, al] of [[0.17, '255,90,20', 0.22], [0.075, '255,120,30', 0.6], [0.03, '255,214,120', 0.95]]) { g.lineWidth = R * w; g.strokeStyle = `rgba(${c},${al * a * p[5]})`; for (const L of G) { g.beginPath(); L.forEach(([x, y]) => g.lineTo(x * R, y * R)); g.stroke(); } } g.restore();
    }
    /* Pista: las fichas de la palabra se encienden en orden, en bucle. */
    pista(path) { this.guia = { path: path.slice(), t: 0, a: 0, fin: false }; }
    sinPista() { if (this.guia) this.guia.fin = true; }
    estela(dt) {
      const G = this.guia; if (!G) return; G.t += dt; G.a += ((G.fin ? 0 : this.live ? 0.2 : 1) - G.a) * Math.min(1, dt * 6); if (G.fin && G.a < 0.02) { this.guia = null; return; }
      const { g } = this, quieto = VB.calm(), n = G.path.length, P = G.path.map(i => this.pos(i)), paso = 0.6, ciclo = (n - 1) * paso + 1.5, en = G.t % ciclo;
      const u = quieto ? n : en / paso, fin = quieto ? 1 : clamp((ciclo - en) / 0.55, 0, 1) * clamp(en / 0.15, 0, 1), alfa = G.a * fin, lado = Math.hypot(this.pos(1)[0] - this.pos(0)[0], this.pos(1)[1] - this.pos(0)[1]);
      g.save();
      /* cada ficha se enciende con un golpe de luz y se queda dorada */
      for (let k = 0; k < n; k++) {
        const llega = clamp((u - k + 0.3) * 2.6, 0, 1); if (!llega) continue; const brillo = llega * (0.5 + 0.45 * clamp(1 - (u - k) / 1.6, 0, 1)) * alfa, [x, y] = P[k], l = lado * 0.86;
        g.globalCompositeOperation = 'multiply'; g.globalAlpha = brillo; g.fillStyle = '#ffd23a'; g.beginPath(); g.roundRect(x - l / 2, y - l / 2, l, l, l * 0.17); g.fill();
        g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#ffb300'; g.lineWidth = lado * 0.06; g.stroke();
      }
      g.restore();
    }
    /* Azulejo cerrado: un filete dorado cocido en el esmalte, por dentro del borde. */
    filete() { const { g, R } = this, a = R * UD * 0.385, q = g.createLinearGradient(-a, -a, a, a); q.addColorStop(0, '#fff0b0'); q.addColorStop(0.45, '#e9b63a'); q.addColorStop(0.6, '#ffe28a'); q.addColorStop(1, '#b97f1c'); g.lineWidth = R * 0.085; g.strokeStyle = 'rgba(40,5,20,.28)'; g.beginPath(); g.roundRect(-a, -a + R * 0.03, a * 2, a * 2, R * 0.17); g.stroke(); g.strokeStyle = q; g.beginPath(); g.roundRect(-a, -a, a * 2, a * 2, R * 0.17); g.stroke(); }
    ticket(x, y) { const { g, R } = this, a = this.t * 2.2; g.save(); g.translate(x, y); for (let i = 0; i < 16; i++) { const q = (i / 16 + a * 0.03) % 1 * 4, e = q % 1 * 2 - 1, m = R * 0.8, [bx, by] = [[e, -1], [1, e], [-e, 1], [-1, -e]][Math.floor(q)]; g.fillStyle = (i + Math.floor(this.t * 6)) % 2 ? '#fff8ef' : '#e0263a'; g.beginPath(); g.arc(bx * m, by * m, R * 0.075, 0, TAU); g.fill(); } g.translate(R * 0.5, -R * 0.62); g.rotate(0.16 + Math.sin(this.t * 4) * 0.08); g.fillStyle = '#e0263a'; g.beginPath(); g.roundRect(-R * 0.36, -R * 0.23, R * 0.72, R * 0.46, R * 0.12); g.fill(); g.fillStyle = '#fff8ef'; g.font = `800 ${R * 0.36}px Gabarito, sans-serif`; g.textAlign = 'center'; g.fillText('×3', 0, R * 0.125); g.restore(); }
    fuse(x, y, i) { const { g, R } = this, a = this.t * 9 + i; g.save(); g.translate(x + R * 0.42, y - R * 0.5); g.strokeStyle = '#5e1236'; g.lineWidth = R * 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(-R * 0.12, R * 0.16); g.quadraticCurveTo(R * 0.02, -R * 0.02, R * 0.14, -R * 0.12); g.stroke(); g.translate(R * 0.16, -R * 0.15); for (let k = 0; k < 7; k++) { const b = k / 7 * TAU + a, r = R * (0.12 + 0.1 * Math.abs(Math.sin(a * 1.7 + k * 2))); g.strokeStyle = k % 2 ? '#fff8ef' : '#ffcf3b'; g.lineWidth = R * 0.045; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(b) * r, Math.sin(b) * r); g.stroke(); } g.restore(); }
    /* Marca un camino sin sonido (recuento y repaso). */
    show(path) { this.path.forEach(i => this.release(i)); this.path = path.slice(); path.forEach(i => { const t = this.T[i]; if (t.luz < 0.3) t.ola = 1; t.st = 'sel'; t.y.to = -this.R * 0.12; }); }
    pennants(dt) {
      const { g, W, D } = this; if (this.on.bare) return; const n = this.pen.length, y0 = 9, sag = 11 + this.sagK.step(dt) * 1.2, Q = u => [lerp(6, W - 6, u), y0 + Math.sin(u * Math.PI) * sag], ink = VB.scene.amb.dark ? 'rgba(255,240,210,.65)' : 'rgba(59,10,38,.6)';
      g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 20; i++) g.lineTo(...Q(i / 20)); g.stroke(); const m = this.msg; if (m) m.t += dt; const fade = m && m.t > 0.75 ? clamp(1 - (m.t - 0.75) * 5, 0, 1) : 1; if (m && fade <= 0) { this.pen = []; this.msg = null; return; }
      const hh = this.top * 0.8, w = Math.min(hh * 0.76, (W - 26) / Math.max(n, 1)), bg = m ? { good: 'verde', bad: 'mal', repe: 'repe' }[m.kind] : 'yema';
      this.penIzq = W / 2 - n * w / 2;
      this.pen.forEach((p, i) => { const x = W / 2 + (i - (n - 1) / 2) * w; p.x = p.x === null ? x + w / 2 : lerp(p.x, x, 1 - Math.exp(-dt * 18)); const s = p.s.step(dt), a = p.a.step(dt), y = Q(p.x / W)[1], c = bg, lt = c === 'yema', up = m && m.kind === 'good' ? -Math.sin(clamp(m.t * 5 - i * 0.22, 0, 1) * Math.PI) * 9 : 0;
        g.save(); g.globalAlpha = fade; g.translate(p.x, y + up); g.rotate(a * 0.24); g.scale(s, s); const u = hh / 1.36, kx = Math.min(1, w / (u * 0.98)); ART.put(g, 'pano_' + c, u, D, kx, 1); g.translate(0, hh * 0.41); ART.put(g, `let_${lt ? 'vino' : 'blanco'}_${ART.letter(p.l)}`, Math.min(w * 0.68, hh * 0.52), D); g.restore(); });
    }
  }
  BoardView.cargaCaras = cargaCaras; VB.BoardView = BoardView;
}
