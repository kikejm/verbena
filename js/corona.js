/* La corona de las fiestas ganadas seguidas. En la sala solo la lleva una persona; cuantas más encadena, más se engalana:
   1 cobre, 2 plata, 3 oro, 4 con piedras, 5 con laurel, 7 con rayos de sol y 10 envuelta en fuego. */
{
  const { h, di } = VB;
  const ESCALON = n => (n >= 10 ? 7 : n >= 7 ? 6 : n >= 5 ? 5 : Math.max(0, Math.min(4, n | 0)));
  /* Modelada en 3D (arte/corona.py). Los rayos y el fuego van en capas aparte para poder moverlos; el número lo pone el juego en el escudo. */
  function corona(n) {
    const t = ESCALON(n), img = (k, c) => h('img', { class: c, src: `img/final/${k}.webp`, alt: '', draggable: 'false' }), cifra = String(n | 0), num = h('span.n');
    num.innerHTML = `<svg viewBox="0 0 150 136" aria-hidden="true"><text x="75" y="${[0, 112, 110, 108][cifra.length]}" font-size="${[0, 31, 25, 18][cifra.length]}">${cifra}</text></svg>`;
    return h('span.corona', { 'data-t': t, role: 'img', 'aria-label': di('Corona: {0} seguidas', n) }, t >= 6 ? img('corona_rayos', 'rayos') : null, t >= 7 ? img('corona_fuego', 'fuego') : null, img('corona_' + Math.max(1, t), 'aro'), num);
  }

  /* Cómo queda la corona de la sala tras una fiesta. «antes» es la que había al empezar: quien la lleva la conserva si vuelve a ganar
     (un empate en cabeza no se la quita ni le suma); si gana otra persona, pasa a ella. Da igual quién entre o salga de la sala. */
  function sigue(antes, ord, totals) {
    const s = ((antes && antes.s) || 0) + 1, lleva = antes && antes.u ? antes : null;
    if (ord.length < 2) return antes || null;
    const tope = totals[ord[0].id] || 0, primeros = ord.filter(p => (totals[p.id] || 0) === tope);
    if (tope <= 0) return antes || null;
    if (lleva && primeros.some(p => llave(p) === lleva.u)) return { u: lleva.u, n: lleva.n + (primeros.length === 1 ? 1 : 0), s };
    return primeros.length === 1 ? { u: llave(primeros[0]), n: 1, s } : { u: '', n: 0, s };
  }
  const llave = p => p.u || p.id;
  /* La que llega de otro móvil, saneada. */
  const limpia = c => (c && Number(c.s) > 0 ? { u: String(c.u || '').slice(0, 16), n: Math.max(0, Math.min(999, c.n | 0)), s: Math.min(1e6, c.s | 0) } : null);

  VB.corona = { dibuja: corona, sigue, llave, limpia, ESCALON };
}
