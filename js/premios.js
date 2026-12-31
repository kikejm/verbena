/* Premios: lo que se gana en el camino y en las temporadas, lo que se lleva puesto y cómo se enseña.
   Todo entra por da(): si algún día hay monedas o más formas de conseguir cosas, pasan por ahí. */
{
  const { h, di, store, wait } = VB, C = VB.cast, U = VB.ui, A = VB.audio;
  /* tipo → clave → nombre. «char» y «acc» son los personajes y complementos que no vienen de serie. */
  const COSAS = {
    char: { bere: 'Bere', flan: 'Flan', poma: 'Poma' },
    acc: { verbenera: 'Gorro de fiesta', corona: 'Corona', gorro: 'Gorro de lana', antifaz: 'Antifaz', flores: 'Corona de flores', estrellas: 'Gafas de estrellas', paja: 'Sombrero de paja', hojas: 'Corona de hojas' },
    azul: { verde: 'Azulejos verdes', barro: 'Azulejos de barro', noche: 'Azulejos de noche', hielo: 'Azulejos de hielo', carnaval: 'Azulejos de carnaval', rosa: 'Azulejos rosas', fuego: 'Azulejos de fuego', uva: 'Azulejos de uva', otono: 'Azulejos de otoño', pino: 'Azulejos de pino', gala: 'Azulejos de gala', prado: 'Azulejos de prado', lana: 'Azulejos de lana', barraca: 'Azulejos de barraca', piedra: 'Azulejos de piedra', ceramica: 'Azulejos de cerámica', comparsa: 'Azulejos de comparsa', polvora: 'Azulejos de pólvora', alcazar: 'Azulejos de palacio' },
    marco: { cuerda: 'Marco de cuerda', bombillas: 'Marco de bombillas', loza: 'Marco de loza', copos: 'Marco de hielo', serpentina: 'Marco de serpentinas', rosas: 'Marco de rosas', hoguera: 'Marco de hoguera', racimo: 'Marco de uvas', castana: 'Marco de castañas', forja: 'Marco de reja', triana: 'Marco de azulejos', caretas: 'Marco de caretas', traca: 'Marco de petardos', mosaico: 'Marco de mosaico', farolillos: 'Marco de farolillos', abanicos: 'Marco de abanicos', plumas: 'Marco de plumas', cohetes: 'Marco de cohetes', celosia: 'Marco de celosía' },
    conf: { estrellas: 'Confeti de estrellas', corazones: 'Confeti de corazones', copos: 'Confeti de copos', serpentinas: 'Confeti de serpentinas', petalos: 'Confeti de pétalos', chispas: 'Confeti de chispas', uvas: 'Confeti de uvas', hojas: 'Confeti de hojas', cascabeles: 'Confeti de cascabeles', aceitunas: 'Confeti de aceitunas', azahar: 'Confeti de azahar', antifaces: 'Confeti de antifaces', naranjas: 'Confeti de naranjas', lunas: 'Confeti de lunas', farolillos: 'Confeti de farolillos', banderines: 'Confeti de banderines', fresas: 'Confeti de fresas', peces: 'Confeti de peces', molinillos: 'Confeti de molinillos', bellotas: 'Confeti de bellotas', abetos: 'Confeti de abetos', globos: 'Confeti de globos', golondrinas: 'Confeti de golondrinas', abanicos: 'Confeti de abanicos', notas: 'Confeti de notas', cohetes: 'Confeti de cohetes', granadas: 'Confeti de granadas' }
  };
  const SERIE = { char: ['churri', 'boti', 'faro', 'croque', 'dina', 'casta', 'sandi', 'pimi'], acc: ['nada', 'cordobes', 'clavel', 'peineta', 'parpusa', 'gafas', 'bigote', 'pajarita'], azul: [''], marco: [''], conf: [''] };
  const baul = Object.assign({ tengo: {} }, store.get('baul', {})), ORIGEN = {}, cola = [];
  const lista = t => [...SERIE[t], ...Object.keys(COSAS[t])], tengo = (t, k) => SERIE[t].includes(k) || !!baul.tengo[t + ':' + k];
  const nombre = (t, k) => (t === 'char' && C.CAST[k] ? C.CAST[k].name : di(COSAS[t][k] || (t === 'acc' ? C.ACC[k].name : 'De siempre')));
  const abiertos = t => lista(t).filter(k => tengo(t, k));
  /* Guarda un premio. Si es nuevo, espera en la cola a que haya un buen momento para enseñarlo. */
  function da(id) { const [t, k] = id.split(':'); if (!COSAS[t] || !COSAS[t][k] || baul.tengo[id]) return false; baul.tengo[id] = Date.now(); store.set('baul', baul); cola.push(id); return true; }
  /* De dónde sale cada premio, para poder decirlo cuando aún no se tiene. */
  const origen = (id, f) => { ORIGEN[id] = f; }, pista = id => (ORIGEN[id] ? ORIGEN[id]() : '');

  /* ---------- muestras ---------- */
  const cara = (p, px, move = 'idle') => { const c = C.avatar(p.char, p.acc, px, px, move, { bust: true }), e = h('div.face', {}, c); viste(e, p.marco); e.actor = c.actor; e.cv = c; return e; };
  const viste = (e, m) => { const si = !!(m && COSAS.marco[m]); e.classList.toggle('marco', si); if (si) e.style.setProperty('--m', `url(${new URL(`img/marcos/${m}.webp`, document.baseURI).href})`); else e.style.removeProperty('--m'); return e; };
  function vista(t, k, px, yo) {
    if (t === 'char') return C.avatar(k, 'nada', px, px * 1.2, 'idle', { shadow: false });
    if (t === 'acc') return C.avatar(yo.char, k, px, px * 1.2, 'idle', { shadow: false, justo: true });
    if (t === 'marco') { const f = cara({ ...yo, marco: k }, Math.round(px * 0.74)); f.style.width = f.style.height = Math.round(px * 0.74) + 'px'; f.style.setProperty('--c', C.CAST[yo.char].color); return h('div.muestra', { style: { width: px + 'px', height: px + 'px' } }, f); }
    const D = VB.dpr, cv = h('canvas', { style: { width: px + 'px', height: px + 'px' } }), g = cv.getContext('2d'); cv.width = cv.height = Math.round(px * D); g.setTransform(D, 0, 0, D, 0, 0); g.translate(px / 2, px / 2);
    if (t === 'azul') { VB.art.muestra(g, k, px * 0.86, D); return cv; }
    const R = VB.rng(VB.hash(k) + 3); for (let i = 0; i < 13; i++) { g.save(); const a = i * 2.4, r = Math.sqrt(i / 13) * px * 0.42; g.translate(Math.cos(a) * r, Math.sin(a) * r); g.rotate(R() * 6); VB.fx.forma(g, k, px * 0.17, i); g.restore(); } return cv;
  }

  /* ---------- lo que se lleva puesto ---------- */
  function aplica(yo) { if (!tengo('azul', yo.azul)) yo.azul = ''; if (!tengo('conf', yo.conf)) yo.conf = ''; if (!tengo('marco', yo.marco)) yo.marco = ''; VB.art.piel(yo.azul); VB.fx.usa(yo.conf); }

  /* ---------- la entrega: un premio cada vez, a toda pantalla ---------- */
  async function entrega() {
    while (cola.length) {
      const id = cola.shift(), [t, k] = id.split(':'), yo = VB.screens.me, w = Math.min(VB.W * 0.5, 210); let fin; const p = new Promise(r => (fin = r));
      const v = vista(t, k, w, yo), pon = () => { yo[{ char: 'char', acc: 'acc', azul: 'azul', marco: 'marco', conf: 'conf' }[t]] = k; VB.screens.guarda(); aplica(yo); fin(); };
      const el = h('div.veil.regalo', { role: 'dialog', 'aria-modal': 'true', 'aria-label': di('Premio nuevo') }, h('div.rayos', { 'aria-hidden': 'true' }), h('div.caja', {}, h('h2', {}, di('Premio nuevo')), h('div.obj', {}, v), h('p.lema', {}, nombre(t, k)), U.ticket(di(t === 'char' ? 'Jugar con este personaje' : 'Ponérmelo'), pon), U.plain(di('Guardar en el baúl'), () => fin())));
      el.cierra = () => fin(); document.querySelector('#app').append(el); el.querySelector('button').focus({ preventScroll: true }); A.play('level', 3); setTimeout(() => A.play('lucky'), 260); VB.fx.rain(46); VB.fx.confetti(innerWidth / 2, innerHeight * 0.4, 40, 520); if (t === 'conf') { const antes = yo.conf; VB.fx.usa(k); await wait(300); VB.fx.rain(50); VB.fx.usa(antes); }
      if (v.actor) v.actor.play('dance', 9); await p; el.classList.add('bye'); await wait(190); el.remove();
    }
    await VB.ayudas.entrega();
  }
  VB.premios = { COSAS, SERIE, lista, tengo, abiertos, nombre, da, origen, pista, vista, cara, viste, aplica, entrega, cola, baul };
}
