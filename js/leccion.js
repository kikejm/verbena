/* La primera vez que se juega cada modo: con el reloj parado, se traza una palabra marcada y se ve lo que hace.
   Solo en el camino y contra la peña (en una sala el reloj no se puede parar). En «lecciones» queda cuáles se han visto. */
{
  const { h, wait, di } = VB, U = VB.ui, A = VB.audio, { MODES, LUCKY, lucky } = VB.rules;
  /* antes: qué se le pide; luego: lo que conviene saber una vez visto. */
  const L = {
    traca: { antes: 'Las letras que usas revientan y caen otras.', luego: 'Con un petardo en la palabra: el doble, y revienta a sus vecinas.' },
    banderines: { antes: 'Si dices primero una palabra, marcas sus azulejos.', luego: 'Con tres marcas se cierra. Al acabar, cada azulejo tuyo vale tres puntos.' },
    tombola: { antes: 'Pasa por el azulejo premiado: vale el triple.', luego: 'El premio cambia de sitio cada doce segundos.' },
    apagon: { antes: 'Se va la luz. Lo que uses se queda encendido.', luego: 'Memoriza antes de que se apague. El farolillo alumbra un poco.' },
    puente: { antes: 'Conecta los dos lados del tablero con las piedras que dejan tus palabras, sea una o varias.', luego: 'Al cruzar ganas puntos extra y se empieza otro puente.' },
    tranvia: { antes: 'El tranvía mueve una fila. La primera palabra después vale el doble.', luego: 'Pasa cada pocos segundos.' },
    caretas: { antes: 'Una letra con careta no se puede usar. Forma una palabra a su lado.', luego: 'Un punto por cada careta. Si caen todas, llegan otras.' },
    fuego: { antes: 'Apaga el fuego pasando una palabra por encima.', luego: 'Si arde demasiado, la letra se vuelve carbón.' },
    espejo: { antes: 'Si al revés también es palabra, vale el doble.', luego: 'Cada tablero esconde unas cuantas.' }
  };
  const vistas = () => VB.store.get('lecciones', {});
  const falta = m => !!L[m] && !vistas()[m];
  const apunta = m => VB.store.set('lecciones', { ...vistas(), [m]: 1 });

  /* La palabra que se marca: corta, corriente y que de verdad enseñe el modo. Devuelve [palabra, camino] o null. */
  function elige(mode, field, yo) {
    const { G } = field, T = [...VB.dict.solve(field.libres(yo), G.nb, true)].sort((a, b) => Math.abs(a[0].length - 4) - Math.abs(b[0].length - 4) || (a[0] < b[0] ? -1 : 1));
    const col = c => i => G.cells[i].c === c;
    const sirve = {
      traca: (w, p) => p.some(i => field.bombs.has(i)),
      tombola: (w, p) => p.includes(lucky(field.seed, 0, G.n)),
      puente: (w, p) => p.some(col(0)) && p.some(col(G.k - 1)),
      caretas: (w, p) => field.destapa(p, yo).length > 0,
      espejo: (w, p) => VB.dict.has(p.map(i => field.letters[i]).reverse().join(''))
    }[mode];
    if (!sirve) return T[0] || null;
    /* El puente puede no cruzarse de una: entonces basta con salir de una orilla. */
    return T.find(([w, p]) => sirve(w, p)) || (mode === 'puente' && T.find(([, p]) => p.some(col(0)))) || T[0] || null;
  }

  /* op: { el, view, field, yo, para(sí), palabra(w, camino, no, t) promesa, tranvia(t), oscuro(sí) }. Se resuelve al acabar o al saltarla. */
  async function da(mode, op) {
    const { el, view, field, yo } = op, T = L[mode], M = MODES[mode], viva = () => el.isConnected; let g = null, salta;
    const saltada = new Promise(r => (salta = () => r(true)));
    /* Encima del tablero, sin taparlo. */
    const situa = () => { if (!viva()) return removeEventListener('resize', situa); if (!g) return; const z = VB.z || 1, c = view.cv.getBoundingClientRect(), a = el.getBoundingClientRect(); g.style.top = Math.max(8, (c.top - a.top) / z + view.cy - view.U - g.offsetHeight - 52) + 'px'; };
    const dice = (...hijos) => { if (g) g.remove(); g = h('div.leccion', { role: 'status' }, h('b', {}, di(M.name)), ...hijos); el.append(g); situa(); U.say(g.textContent); };
    /* Mientras dura, el marcador y los potenciadores se apartan: la explicación ocupa su sitio. */
    const fin = () => { el.classList.remove('dando'); removeEventListener('resize', situa); if (g) g.remove(); g = null; view.sinPista(); op.oscuro(false); if (viva()) { apunta(mode); op.para(false); } };
    addEventListener('resize', situa); op.para(true); el.classList.add('dando'); await wait(450); if (!viva()) return fin();

    if (mode === 'tombola') view.lucky = lucky(field.seed, 0, field.G.n);
    if (mode === 'apagon') { op.oscuro(true); A.play('dark'); }
    if (mode === 'tranvia') { op.tranvia(10); await wait(1100); }
    let par = elige(mode, field, yo); if (!par || !viva()) return fin();
    if (mode === 'fuego') { const F = field.llama(yo), i = par[1][par[1].length >> 1]; F.arde.set(i, 0); F.k = Math.max(F.k, 1); view.T[i].s.kick(7); A.play('arde', 1); }

    const [w, camino] = par, saltar = h('button.salta', { type: 'button', onclick: salta }, di('Saltar'));
    dice(h('p', {}, di(T.antes)), h('p.haz', {}, di('Traza {0}', w.toUpperCase())), saltar); view.pista(camino);
    const hecho = op.palabra(w, camino, () => { if (g) { g.classList.remove('no'); void g.offsetWidth; g.classList.add('no'); } }, mode === 'tranvia' ? 10 : undefined);
    if (await Promise.race([hecho.then(() => false), saltada])) { op.palabra(null); fin(); return true; }
    await wait(mode === 'traca' || mode === 'puente' ? 1300 : 700); if (!viva()) return fin();
    const listo = h('button.listo', { type: 'button', onclick: salta }, di('A jugar'));
    dice(h('p', {}, di(T.luego)), listo); listo.focus({ preventScroll: true }); await saltada; fin(); return true;
  }
  VB.leccion = { falta, da, apunta, MODOS: Object.keys(L) };
}
