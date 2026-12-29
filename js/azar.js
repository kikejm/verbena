/* Azar con semilla y cuentas sin pantalla: lo usan el juego y el servidor (servidor/src/juego.js). */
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

  Object.assign(VB, { clamp, lerp, rng, hash });
}
