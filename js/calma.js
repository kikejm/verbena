/* Entrenamiento: tableros sin reloj ni puntos. Hay niveles (cinco por pueblo abierto; los cinco juntos dan premios de su tema,
   mejores cuanto más lejos) y un nivel personalizado, sin premios. Todo se guarda a cada palabra y se puede dejar a medias. */
{
  const { h, di, store, wait, hash } = VB, U = VB.ui, A = VB.audio, C = VB.cast, P = VB.premios;
  const POR = 5;
  /* Premios de cada pueblo: confeti en todos; desde el quinto, también azulejos; desde el noveno, además marco. La piñata, de barro a estrella. */
  const PREMIOS = {
    plaza: ['barro', 'conf:banderines'], huerto: ['barro', 'conf:fresas'], puerto: ['barro', 'conf:peces'], molinos: ['barro', 'conf:molinillos'],
    sierra: ['papel', 'conf:bellotas', 'azul:prado'], nevada: ['papel', 'conf:abetos', 'azul:lana'], feria: ['papel', 'conf:globos', 'azul:barraca'], ronda: ['papel', 'conf:golondrinas', 'azul:piedra'],
    sevilla: ['estrella', 'conf:abanicos', 'azul:ceramica', 'marco:abanicos'], carnaval: ['estrella', 'conf:notas', 'azul:comparsa', 'marco:plumas'], hogueras: ['estrella', 'conf:cohetes', 'azul:polvora', 'marco:cohetes'], palacio: ['estrella', 'conf:granadas', 'azul:alcazar', 'marco:celosia']
  };
  const zonas = () => VB.camino.ZONAS;
  /* El nivel i (de 0 a 4) del pueblo z: el tablero crece y pide más palabras, y más largas, según se avanza. */
  function medidas(z, i) { const size = z < 2 ? 16 : z < 5 ? (i < 3 ? 16 : 25) : z < 8 ? 25 : i < 3 ? 25 : 36, min = z < 4 ? 3 : z < 8 ? (i < 3 ? 3 : 4) : 4; /* Las palabras van cerca de lo que da un tablero de ese tamaño: pedir muchas menos obliga a llenarlo de letras raras. */
    return { size, min, n: { 163: 9, 164: 10, 253: 22, 254: 20, 364: 28 }[size * 10 + min] + (z >> 1) + i * 3 }; }

  /* Lo guardado: partidas a medias (por nivel, y «libre» para el personalizado), niveles superados y pueblos ya premiados. */
  const S = Object.assign({ p: {}, ok: {}, premio: {} }, store.get('entreno', {})), guardaS = () => store.set('entreno', S);
  function guardada(id) { const p = S.p[id]; return p && VB.idioma.IDIOMAS[p.lang] && Array.isArray(p.letras) && VB.board.SIZES.includes(p.letras.length) && Array.isArray(p.meta) && Array.isArray(p.hechas) && p.hechas.length ? p : null; }
  const llevo = p => { const M = new Set(p.meta); return p.hechas.filter(w => M.has(w)).length; };
  const clave = (z, i) => `${zonas()[z].k}.${i}`, hecho = (z, i) => !!S.ok[clave(z, i)], superados = z => Array.from({ length: POR }, (_, i) => hecho(z, i)).filter(Boolean).length;
  const abierto = (z, i) => z < VB.camino.abiertas().length && (!i || hecho(z, i - 1));
  zonas().forEach(z => (PREMIOS[z.k] || []).slice(1).forEach(id => P.origen(id, () => di('Entrenamiento: los {0} niveles de {1}', POR, di(z.n)))));
  const resumen = () => (Object.keys(S.p).some(guardada) ? di('Tienes un tablero a medias') : di('Tableros sin reloj, a tu ritmo'));

  /* ---------- la portada del entrenamiento ---------- */
  const miniatura = k => h('img.foto', { src: `img/fondos/${k}.webp`, alt: '', draggable: 'false' });
  function premio(z) {
    const [pin, ...ids] = PREMIOS[zonas()[z].k];
    return h('div.premios-e', {}, ids.map(id => { const [t, k] = id.split(':'), ya = P.tengo(t, k); return h('button' + (ya ? '.ya' : ''), { type: 'button', 'aria-label': P.nombre(t, k), onclick: U.tap(() => U.toast(P.nombre(t, k))) }, P.vista(t, k, 46, VB.screens.me)); }), h('button', { type: 'button', 'aria-label': di(VB.ayudas.PINATA[pin].t), onclick: U.tap(() => U.toast(di(VB.ayudas.PINATA[pin].t))) }, VB.ayudas.img('p_' + pin)));
  }
  /* Se entra desde la portada o desde «Sin conexión»: la flecha vuelve a donde se vino. */
  let salida = null;
  function entra(desde) {
    if (typeof desde === 'function') salida = desde;
    const { fija, top } = VB.screens.piezas, n = VB.camino.abiertas().length, libre = guardada('libre');
    const nivel = (z, i) => { const ok = hecho(z, i), ab = abierto(z, i), p = guardada(clave(z, i)); return h('button.nv' + (ok ? '.ok' : '') + (p ? '.medio' : '') + (ab ? '' : '.no'), { type: 'button', disabled: !ab, 'aria-label': di('Nivel {0}', i + 1) + (ok ? '. ' + di('Superado') : p ? '. ' + di('A medias') : ''), onclick: U.tap(() => abre(z, i)) }, ab ? h('b', {}, i + 1) : h('img', { src: 'img/logros/lg_candado.webp', alt: '' }), p ? h('small', {}, `${llevo(p)}/${p.meta.length}`) : null); };
    const pueblo = (z, k) => h('section.pueblo-e', {}, h('div.cab', {}, miniatura(z.k), h('div', {}, h('h2', {}, di(z.n)), h('small', {}, superados(k) === POR ? di('Completado') : di('{0} de {1} niveles', superados(k), POR)))), h('div.nvs', {}, Array.from({ length: POR }, (_, i) => nivel(k, i))), premio(k));
    const L = zonas().slice(0, n).map(pueblo);
    return U.show(() => fija('setup.entreno', top(di('Entrenamiento'), salida || VB.screens.home), [
      h('button.opcion.libre', { type: 'button', onclick: U.tap(() => (libre ? aMedias('libre', libre) : prepara())) }, h('img', { src: 'img/logros/lg_unicas.webp', alt: '', draggable: 'false' }), h('span', {}, h('b', {}, di('Nivel personalizado')), h('small', {}, libre ? di('A medias: {0} de {1} palabras', llevo(libre), libre.meta.length) : di('Tú eliges el tablero')))),
      L, n < zonas().length ? h('p.small.claro', {}, di('Hay más pueblos según avanzas en el camino.')) : null], null), { scene: 'home' }).then(el => {
      /* se abre por el primer pueblo que quede por completar */
      const k = L.findIndex((_, i) => superados(i) < POR); if (k > 0) { const r = el.querySelector('.rollo'); r.scrollTop = L[k].offsetTop - r.offsetTop - 8; }
    });
  }
  const abre = (z, i) => { const id = clave(z, i), p = guardada(id); return p ? aMedias(id, p) : deNivel(z, i); };

  /* ---------- a medias ---------- */
  function aMedias(id, p) {
    const { fija, top } = VB.screens.piezas, mini = h('canvas.mini'), n = llevo(p), lleno = h('i', { style: { transform: `scaleX(${n / p.meta.length})` } }); let mv = null; const sal = f => () => { if (mv) mv.kill(); f(); };
    const otra = () => { delete S.p[id]; guardaS(); if (p.z === undefined) prepara(); else deNivel(p.z, p.i); };
    return U.show(() => fija('setup.calma', top(titulo(p), sal(() => entra())), [h('section.medias', {}, mini, h('p', {}, h('b', {}, n), ' ', di('de {0} palabras', p.meta.length)), h('div.barra', {}, lleno))], [U.ticket(di('Continuar'), sal(() => juega(id, p))), U.plain(di('Empezar de nuevo'), sal(otra))]), { scene: 'home' }).then(() => { mv = new VB.BoardView(mini, { bare: true }); mv.set(p.letras, false); });
  }
  const titulo = p => (p.z === undefined ? di('Nivel personalizado') : di('Nivel {0}', p.i + 1));

  /* ---------- nivel personalizado ---------- */
  /* Cuántas palabras se pueden pedir, según el tablero y las letras que lleve cada una: de ahí para arriba casi no salen tableros. */
  const PASOS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100], TOPE = { 16: { 3: 50, 4: 40, 5: 20 }, 25: { 3: 80, 4: 60, 5: 30 }, 36: { 3: 100, 4: 80, 5: 40 } };
  const BASE = { 16: { 3: 5, 4: 5, 5: 5 }, 25: { 3: 20, 4: 15, 5: 5 }, 36: { 3: 30, 4: 20, 5: 5 } };
  const pasos = c => PASOS.filter(n => n >= BASE[c.size][c.min] && n <= TOPE[c.size][c.min]);
  function ajustes() { const g = VB.screens.cfg, c = Object.assign({ size: 16, min: 3, n: 20 }, g.calma); if (!TOPE[c.size]) c.size = 16; if (!TOPE[c.size][c.min]) c.min = 3; const Q = pasos(c); if (!Q.includes(c.n)) c.n = Q.filter(n => n <= c.n).pop() || Q[0]; return (g.calma = c); }
  function prepara() {
    const { fija, top, tramos } = VB.screens.piezas, c = ajustes(), guarda = VB.screens.guarda, cuantas = h('div.cuantas'), pinta = () => { ajustes(); cuantas.replaceChildren(...tramos(di('Palabras por encontrar'), pasos(c), c.n, n => String(n), n => { c.n = n; guarda(); })); };
    pinta(); const cambia = k => v => { c[k] = v; pinta(); guarda(); };
    return U.show(() => fija('setup.calma', top(di('Nivel personalizado'), () => entra()), [h('section.partida', {}, h('label.lab', {}, di('Tamaño del tablero')), U.pick('tam', di('Tamaño del tablero'), [[16, '4×4'], [25, '5×5'], [36, '6×6']], c.size, cambia('size')), h('label.lab', {}, di('Letras por palabra')), U.pick('min', di('Letras por palabra'), [3, 4, 5].map(n => [n, di('{0} o más', n)]), c.min, cambia('min')), cuantas), h('div.peek', {}, C.avatar(VB.screens.me.char, VB.screens.me.acc, 120, 150, 'idle'))], U.ticket(di('Empezar'), libre)), { scene: 'home' });
  }
  /* Buscar el tablero lleva un momento: si se nota, unos azulejos bailan mientras tanto. La hoja no se cierra con «atrás». */
  function generando() {
    const el = h('div.veil.generando', { role: 'alertdialog', 'aria-modal': 'true', 'aria-label': di('Generando tablero') }, h('div', {}, h('div.fichas', { 'aria-hidden': 'true' }, Array.from({ length: 9 }, (_, i) => h('i', { style: { '--d': (i % 3) + Math.floor(i / 3) } }))), h('p', {}, di('Generando tablero'))));
    document.querySelector('#app').append(el); U.say(di('Generando tablero')); return el;
  }
  let generandose = false;
  async function crea(seed, m, mas) {
    if (generandose) return null; generandose = true; let velo = null, desde = 0;
    try {
      const lang = VB.idioma.cur; if (!(await VB.screens.piezas.dicc(lang))) return null;
      const busca = VB.board.justo(seed === null ? (Math.random() * 1e9) | 0 : hash(`${seed}.${lang}`), m); let r = busca.next();
      while (!r.done) {
        const t = performance.now(); while (!r.done && performance.now() - t < 90) r = busca.next(); if (r.done) break;
        /* tandas largas: el baile va por CSS y sigue suelto; cediendo más a menudo, dibujar el fondo se come la espera */
        if (!velo) { velo = generando(); desde = performance.now(); } await wait(16);
      }
      /* si ya ha salido, que se llegue a leer */
      if (velo) await wait(Math.max(0, 600 - (performance.now() - desde)));
      return { lang, min: m.min, todas: 1, letras: r.value.letters, meta: r.value.palabras, hechas: [], ...mas };
    } finally { generandose = false; if (velo) velo.remove(); }
  }
  async function libre() { const Z = VB.camino.abiertas(), p = await crea(null, ajustes(), { zona: Z[Math.floor(Math.random() * Z.length)] }); if (p) return juega('libre', p); }
  async function deNivel(z, i) { const p = await crea('entreno.' + clave(z, i), medidas(z, i), { zona: zonas()[z].k, z, i }); if (p) return juega(clave(z, i), p); }

  /* ---------- la partida ---------- */
  async function juega(id, p) {
    const { dicc, paint } = VB.screens.piezas; if (!(await dicc(p.lang))) return;
    /* Cuentan todas las palabras que hay, aunque una versión nueva cambie el diccionario. Los tableros empezados antes se acaban con la meta que tenían. */
    const todas = VB.dict.solve(p.letras, VB.board.layout(p.letras.length).nb, false), words = new Map((p.todas ? [...todas.keys()].filter(w => w.length >= p.min) : p.meta.filter(w => todas.has(w))).map(w => [w, todas.get(w)])); p.meta = [...words.keys()];
    if (p.meta.every(w => p.hechas.includes(w))) return completo(id, p);
    const yo = paint([{ ...VB.screens.me, id: 'yo', kind: 'me' }])[0], zona = VB.camino.abiertas().includes(p.zona) ? p.zona : 'plaza'; let fuera = false;
    await VB.round.play({ mode: 'plaza', seed: 1, dur: Infinity, me: yo, others: [], zona, opt: { puesto: { letters: p.letras, words, star: '' }, min: p.min }, onQuit: () => { fuera = true; entra(); }, calma: { hechas: p.hechas.slice(), guarda: L => { p.hechas = L; S.p[id] = p; guardaS(); }, fiesta } });
    if (!fuera) return completo(id, p);
  }
  /* Debajo del tablero: un apartado por largo, con un hueco por cada palabra que hay que encontrar. Se rellenan por orden de hallazgo; las de más van aparte. */
  function huecos(words) {
    /* Sin tarjeta, sobre el fondo: la lista se desvanece por donde sigue y una barrita a la derecha dice por dónde va. */
    const lista = h('div.lista', { role: 'list', 'aria-label': di('Palabras encontradas') }), barra = h('i'), el = h('div.huecos', {}, lista, h('div.corredera', { 'aria-hidden': 'true' }, barra)), G = {};
    function mide() {
      const { scrollTop: y, scrollHeight: H, clientHeight: v } = lista, hay = H > v + 2;
      el.classList.toggle('corre', hay); el.classList.toggle('mas-arriba', hay && y > 2); el.classList.toggle('mas-abajo', hay && y < H - v - 2);
      if (hay) { barra.style.height = `${(v / H) * 100}%`; barra.style.top = `${(y / H) * 100}%`; }
    }
    lista.addEventListener('scroll', mide, { passive: true }); const vigila = new ResizeObserver(mide); vigila.observe(lista);
    const grupo = (k, titulo) => { const n = h('b'), caja = h('div'), e = h('div.grupo' + (k ? '' : '.de-mas'), { role: 'listitem' }, h('p', {}, h('span', {}, titulo), n), caja); lista.append(e); vigila.observe(e); return (G[k] = { e, n, caja, libres: [], van: 0, tot: 0 }); };
    const largos = [...words.keys()].map(w => w.length);
    for (const L of [...new Set(largos)].sort((a, b) => a - b)) { const g = grupo(L, di('{0} letras', L)); g.tot = largos.filter(x => x === L).length; for (let i = 0; i < g.tot; i++) { const c = h('span.hueco', { style: { '--l': L } }, '·'.repeat(L)); g.libres.push(c); g.caja.append(c); } g.n.textContent = `0/${g.tot}`; }
    function pon(w, ahora) {
      const meta = words.has(w), g = meta ? G[w.length] : G[0] || grupo(0, di('Extras')), c = h('span.word', { style: { '--w': VB.tint(w.length), '--wi': w.length > 5 && w.length !== 7 ? '#fff' : 'var(--ink)' } }, w);
      if (meta) g.libres.shift().replaceWith(c); else g.caja.append(c);
      g.van++; g.n.textContent = meta ? `${g.van}/${g.tot}` : String(g.van); g.e.classList.toggle('lleno', meta && g.van === g.tot);
      if (meta && g.van === g.tot) { if (ahora) despide(g.e); else g.e.remove(); }
      /* la lista se corre hasta dejar a la vista la palabra recién puesta */
      if (ahora) requestAnimationFrame(() => { const a = lista.getBoundingClientRect(), b = c.getBoundingClientRect(), d = b.bottom > a.bottom ? b.bottom - a.bottom + 26 : b.top < a.top ? b.top - a.top - 26 : 0; if (d) lista.scrollBy({ top: d / VB.z, behavior: VB.calm() ? 'auto' : 'smooth' }); });
    }
    /* El grupo completo se celebra un momento, salta en chispas y se pliega: solo queda lo que falta. */
    async function despide(e) {
      await wait(650); if (!e.isConnected) return;
      if (VB.calm() || !e.animate) { e.remove(); mide(); return; }
      const r = e.getBoundingClientRect(), a = lista.getBoundingClientRect(), y = r.top + r.height / 2;
      if (y > a.top && y < a.bottom) for (let k = 0; k < 4; k++) VB.fx.sparks(r.left + r.width * (0.14 + k * 0.24), y, 9, k % 2 ? '#ffffff' : '#ffd95e', 230);
      A.play('level', 2);
      const alto = e.offsetHeight; e.style.overflow = 'hidden';
      await e.animate([{ transform: 'scale(1)', opacity: 1, height: alto + 'px', marginBottom: '0px' }, { transform: 'scale(1.05)', opacity: 1, height: alto + 'px', marginBottom: '0px', offset: 0.3 }, { transform: 'scale(.6)', opacity: 0, height: alto + 'px', marginBottom: '0px', offset: 0.6 }, { transform: 'scale(.6)', opacity: 0, height: '0px', marginBottom: '-9px' }], { duration: 750, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {});
      e.remove(); mide();
    }
    return { el, pon };
  }
  function fiesta() {
    A.play('level', 3); A.buzz([30, 40, 60]); VB.fx.rain(70); VB.fx.text(di('¡Todas!'), innerWidth / 2, innerHeight * 0.4, { s: 64, c: '#ffd95e', life: 1.8 }); let sigue = true;
    (async () => { for (let k = 0; k < 4 && sigue; k++) { VB.fx.rocket(innerWidth * (0.2 + Math.random() * 0.6), innerHeight * 0.75); await wait(420); } })(); return { minimo: wait(2000), fin() { sigue = false; } };
  }

  /* ---------- tablero completo ---------- */
  async function completo(id, p) {
    const { fija } = VB.screens.piezas, me = VB.screens.me, larga = p.meta.reduce((s, w) => (w.length > s.length ? w : s), ''), extra = p.hechas.length - p.meta.length, deZona = p.z !== undefined; delete S.p[id];
    let premiado = null; if (deZona) { S.ok[id] = 1; const k = zonas()[p.z].k; if (superados(p.z) === POR && !S.premio[k]) { S.premio[k] = 1; premiado = PREMIOS[k]; } }
    guardaS(); if (premiado) { const [pin, ...ids] = premiado; ids.forEach(x => P.da(x)); if (VB.ayudas.IDS.some(VB.ayudas.abierto)) VB.ayudas.da(pin); }
    A.music('home', 2); const sigue = deZona && p.i + 1 < POR ? p.i + 1 : null;
    await U.show(() => fija('fin.calma', h('h1', {}, premiado ? di('¡Pueblo completado!') : di('¡Tablero completo!')), [h('div.peek', {}, C.avatar(me.char, me.acc, 170, 212, 'dance')), h('section.medias', {}, h('p', {}, h('b', {}, p.meta.length), ' ', di('palabras')), extra > 0 ? h('p.small', {}, di(extra === 1 ? 'Y {0} extra' : 'Y {0} extras', extra)) : null, h('p.small', {}, di('La más larga: {0}', larga)), deZona && !premiado && superados(p.z) < POR ? h('p.small', {}, di('{0} de {1} niveles', superados(p.z), POR)) : null)],
      [sigue !== null ? U.ticket(di('Siguiente nivel'), () => abre(p.z, sigue)) : deZona ? U.ticket(di('Seguir'), () => entra()) : U.ticket(di('Otro tablero'), libre), h('div.two', {}, deZona ? U.plain(di('Niveles'), () => entra()) : U.plain(di('Cambiar ajustes'), prepara), U.plain(di('A la portada'), () => VB.screens.home()))]), { scene: 'plaza' });
    if (premiado) { await wait(700); await P.entrega(); }
  }
  VB.calma = { entra, resumen, huecos, PREMIOS };
}
