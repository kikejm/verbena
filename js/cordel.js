/* El cordel de los banderines del recuento. Va de lado a lado de la pantalla, cuelga por su peso y cede donde están los banderines:
   cuantos más hay, más baja. Cada palabra le da un tirón y se queda meciéndose. Los banderines van cosidos: siguen su curva. */
{
  const NS = 'http://www.w3.org/2000/svg', nudo = (t, a, d) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (d) d.append(e); return e; };
  class Cordel {
    constructor(voz, bunt, vale) {
      this.voz = voz; this.bunt = bunt; this.vale = vale; this.svg = nudo('svg', { class: 'cordel', 'aria-hidden': 'true' });
      /* de atrás adelante: sombra, borde oscuro, cuerda, luz de arriba y las vueltas del trenzado */
      this.L = [['som', 5], ['fil', 5.2], ['cue', 3.8], ['luz', 1.2], ['tre', 3.4]].map(([c, w]) => nudo('path', { class: c, fill: 'none', 'stroke-width': w }, this.svg)); voz.prepend(this.svg);
      this.m = this.v = this.o = this.w = this.t = 0; this.a = this.b = null; VB.ritmo.pon((_, dt) => this.paso(Math.min(0.04, dt)), 0);
    }
    /* Un tirón: f, de 0 a 1. */
    tira(f = 0.5) { if (VB.calm()) return; this.v += 1.6 + f * 3.2; this.w += (Math.random() < 0.5 ? -1 : 1) * (14 + f * 34); }
    paso(dt) {
      if (!this.voz.isConnected) return false; const S = [...this.bunt.children].filter(s => !s.dataset.fuera), an = this.svg.clientWidth, calm = VB.calm(); if (!an) return;
      const x0 = this.svg.getBoundingClientRect().left, X = (this.bunt.getBoundingClientRect().left - x0) / VB.z, ini = S.length ? X + S[0].offsetLeft : an / 2, fin = S.length ? X + S[S.length - 1].offsetLeft + S[S.length - 1].offsetWidth : an / 2, meta = S.length ? 1 : 0;
      /* el peso va con un muelle; la onda que recorre la cuerda, con otro */
      if (calm || this.a === null) { this.a = ini; this.b = fin; this.m = meta; } else { const q = 1 - Math.exp(-dt * 14); this.a += (ini - this.a) * q; this.b += (fin - this.b) * q; this.v += ((meta - this.m) * 120 - this.v * 5.5) * dt; this.m += this.v * dt; this.w += (-this.o * 210 - this.w * 3.2) * dt; this.o += this.w * dt; this.t += dt; }
      const { a, b, m, t } = this, l = Math.min(an, 620), p0 = 0.02 * l * 8 / an ** 2, p1 = 0.058 * l * 8 / an ** 2 * m, R0 = (p0 * an * an / 2 + p1 * (b - a) * (an - (a + b) / 2)) / an, brisa = calm ? 0 : this.bunt.classList.contains('long') ? 1.7 : 0.7;
      /* cuerda tensa con su propio peso y el de los banderines repartido entre a y b */
      const y = x => -12 + R0 * x - p0 * x * x / 2 - (x <= a ? 0 : x < b ? p1 * (x - a) ** 2 / 2 : p1 * (b - a) * (x - (a + b) / 2)) + this.o * Math.sin(x / an * Math.PI * 2) + brisa * Math.sin(x / an * Math.PI) * Math.sin(x / 62 - t * 2.3);
      let d = ''; const N = Math.ceil(an / 14); for (let i = 0; i <= N; i++) { const x = an * i / N; d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y(x).toFixed(2); } for (const e of this.L) e.setAttribute('d', d);
      S.forEach((s, i) => { const w = s.offsetWidth, x = X + s.offsetLeft + w / 2, g = Math.atan2(y(x + w / 2) - y(x - w / 2), w); s.style.setProperty('--y', y(x).toFixed(2) + 'px'); s.style.setProperty('--r', g.toFixed(4) + 'rad'); s.style.setProperty('--v', calm ? '0deg' : ((1.3 + brisa) * Math.sin(t * 2.1 - i * 0.8) - this.w * 0.06).toFixed(2) + 'deg'); });
      this.vale.style.setProperty('--y', y((a + b) / 2).toFixed(2) + 'px');
    }
  }
  VB.Cordel = Cordel;
}
