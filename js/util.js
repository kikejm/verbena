/* Utilidades compartidas: azar con semilla, curvas, muelles, DOM y guardado. */
window.VB = window.VB || {};
{
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  /* Azar reproducible: la misma semilla da el mismo tablero en todos los móviles. */
  function rng(seed) {
    let a = seed >>> 0;
    const f = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.int = n => Math.floor(f() * n);
    f.pick = l => l[Math.floor(f() * l.length)];
    f.shuffle = l => {
      const r = l.slice();
      for (let i = r.length - 1; i > 0; i--) { const j = f.int(i + 1); [r[i], r[j]] = [r[j], r[i]]; }
      return r;
    };
    return f;
  }
  function hash(s) {
    let h = 2166136261;
    for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  /* Tamaño de trabajo. En tablet la interfaz se dibuja como en un móvil grande y se amplía z veces, así todo guarda la proporción.
     VB.W y VB.H son el sitio disponible ya descontado ese aumento. */
  function ajusta() {
    const w = innerWidth, k = innerHeight, r = document.documentElement, ap = Math.min(w, k) >= 520, hor = ap && w > k, z = !ap ? 1 : clamp(hor ? Math.min(w / 940, k / 660) : Math.min(w / 590, k / 860), 1, 2);
    VB.z = z; VB.W = w / z; VB.H = k / z; VB.ap = ap; VB.hor = hor; VB.dpr = Math.min(3, (window.devicePixelRatio || 1) * z);
    if (ap) { r.removeAttribute('data-gira'); r.dataset.ap = hor ? 'hor' : 'ver'; r.style.setProperty('--z', z); r.style.setProperty('--vw', VB.W / 100 + 'px'); r.style.setProperty('--vh', VB.H / 100 + 'px'); } else { delete r.dataset.ap; r.toggleAttribute('data-gira', w > k && k < 480 && matchMedia('(pointer: coarse)').matches && !!screen.orientation && screen.orientation.type.startsWith('landscape')); for (const p of ['--z', '--vw', '--vh']) r.style.removeProperty(p); }
  }
  ajusta(); addEventListener('resize', ajusta);
  /* En móvil se juega en vertical; en tablet, como se quiera. La app de Android hace lo mismo por su cuenta. */
  if (!VB.ap && matchMedia('(display-mode: standalone)').matches && screen.orientation && screen.orientation.lock) screen.orientation.lock('portrait').catch(() => {});

  const ease = {
    out: t => 1 - (1 - t) ** 3,
    in: t => t * t * t,
    io: t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
    back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
    elastic: t => (t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1),
    bounce: t => {
      const n = 7.5625, d = 2.75;
      if (t < 1 / d) return n * t * t;
      if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
      if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
      return n * (t -= 2.625 / d) * t + 0.984375;
    }
  };

  /* Muelle amortiguado: casi todo lo que se mueve en el tablero pasa por aquí. */
  class Spring {
    constructor(v = 0, k = 320, c = 20) { this.v = v; this.to = v; this.k = k; this.c = c; this.d = 0; }
    step(dt) {
      let n = Math.max(1, Math.ceil(dt / 0.008)); const h = dt / n;
      while (n--) { this.d += ((this.to - this.v) * this.k - this.d * this.c) * h; this.v += this.d * h; }
      return this.v;
    }
    kick(d) { this.d += d; return this; }
    set(v) { this.v = this.to = v; this.d = 0; return this; }
  }

  const $ = (s, r = document) => r.querySelector(s);
  /* h('div.clase', {attrs}, hijos...) — el texto siempre entra como texto, nunca como HTML. */
  function h(tag, props, ...kids) {
    const [name, ...cls] = tag.split('.');
    const e = document.createElement(name || 'div');
    if (cls.length) e.className = cls.join(' ');
    for (const k in props || {}) {
      const v = props[k];
      if (v == null || v === false) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'style') { for (const s in v) s.startsWith('--') ? e.style.setProperty(s, v[s]) : (e.style[s] = v[s]); }
      else if (k === 'html') e.innerHTML = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat(3)) if (c != null && c !== false) e.append(c.nodeType ? c : String(c));
    return e;
  }

  const store = {
    get(k, d) { try { const v = localStorage.getItem('verbena.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('verbena.' + k, JSON.stringify(v)); } catch { /* sin guardado: se juega igual */ } },
    del(k) { try { localStorage.removeItem('verbena.' + k); } catch { /* nada */ } }
  };

  const wait = ms => new Promise(r => setTimeout(r, ms));
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function mix(a, b, t) {
    const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const x = p(a), y = p(b);
    return '#' + x.map((v, i) => Math.round(lerp(v, y[i], t)).toString(16).padStart(2, '0')).join('');
  }
  const rgba = (c, a) => `rgba(${[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).join(',')},${a})`;

  /* Color por longitud: cuanto más larga la palabra, más fiesta. */
  const tint = n => ({ 3: '#fff8ef', 4: '#8fdcf2', 5: '#7be0a0', 6: '#2f55d4', 7: '#ffcf3b' }[n] || (n > 7 ? '#e0263a' : '#fff8ef'));

  Object.assign(VB, { tint, clamp, lerp, rng, hash, ease, Spring, $, h, store, wait, calm, mix, rgba });
}
