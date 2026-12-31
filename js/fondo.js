/* El fondo del menú: el pueblo por el que va cada cual en el camino o, si lo elige en su perfil, cualquiera de los que ya ha abierto.
   Los pueblos salen de ZONAS (js/camino.js): uno nuevo aparece solo. Su miniatura la hace tools/miniaturas.js. */
{
  const { h, di, store } = VB, U = VB.ui;
  /* '' es el predeterminado. Vale solo un pueblo abierto. */
  const elegido = () => { const k = store.get('fondo', ''); return VB.camino.abiertas().includes(k) ? k : ''; };
  const suyo = () => { const K = VB.camino, ab = K.abiertas(), n = K.actual(); return ab[Math.min(n === null ? K.pueblo() : Math.floor(n / K.POR), ab.length - 1)]; };
  const cual = () => elegido() || suyo();
  function selector() {
    const K = VB.camino, ab = K.abiertas(), caja = h('div.fondos', { role: 'radiogroup', 'aria-label': di('Fondo del menú') });
    const foto = z => h('span.foto', { style: { backgroundImage: `url(img/fondos/${z.k}.webp),linear-gradient(${(VB.scene.ZONA[z.k] || VB.scene.PAL.home).sky.join()})` } });
    const pon = (k, b) => { store.set('fondo', k); for (const c of caja.children) if (c.hasAttribute('aria-checked')) c.setAttribute('aria-checked', String(c === b)); VB.scene.set('home'); };
    const pieza = (k, z, t, marca) => { const b = h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === elegido()), onclick: U.tap(() => pon(k, b)) }, foto(z), h('small', {}, t)); if (marca) b.firstChild.append(h('img', { src: 'img/logros/lg_farolillos.webp', alt: '' })); return b; };
    const cerrada = (z, i) => { const b = h('button.cerrada', { type: 'button', 'aria-label': `${di(z.n)}. ${di('Cerrado')}`, onclick: U.tap(() => U.toast(di('Se abre en el nivel {0} del camino', i * K.POR + 1))) }, foto(z), h('small', {}, di(z.n))); b.append(h('img.cierra', { src: 'img/logros/lg_candado.webp', alt: '' })); return b; };
    caja.append(pieza('', K.ZONAS.find(z => z.k === suyo()), di('Predeterminado'), true), ...K.ZONAS.map((z, i) => (ab.includes(z.k) ? pieza(z.k, z, di(z.n)) : cerrada(z, i))));
    requestAnimationFrame(() => { const b = caja.querySelector('[aria-checked=true]'); if (b) caja.scrollLeft = b.offsetLeft - (caja.clientWidth - b.offsetWidth) / 2; });
    return h('section.fondo', {}, h('h2', {}, di('Fondo del menú')), caja);
  }
  VB.fondo = { cual, selector };
}
