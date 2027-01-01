/* Estadísticas y logros por hitos. Cada logro sube doce niveles; la medalla, el dibujo y la tarjeta son del material del nivel: de bronce a uranio, y de ahí, de la tierra al cielo, hasta la traca final. */
{
  const { h, di, store, wait } = VB, U = VB.ui, A = VB.audio;
  const stats = Object.assign({ games: 0, wins: 0, words: 0, long: '', best: 0, streak: 0, day: '', pts: 0, rounds: 0, uni: 0, largas: 0, esp: 0, gente: 0, retos: 0, faros: 0, seg: 0, pseg: 0, ppm: 0, ronda: 0, jamones: 0, chorizos: 0, jam: [], top: null, len: {}, racha: 0, rachaMax: 0, seguidas: 0 }, store.get('stats', {}));
  /* Quien viene de la versión 3 conserva lo hecho: los retos se cuentan por lo guardado de cada día. */
  if (!stats.v) { try { stats.retos = new Set(Object.keys(localStorage).map(k => (k.match(/^verbena\.reto\.(\d{4}-\d\d-\d\d)/) || [])[1]).filter(Boolean)).size; } catch { /* sin guardado */ } stats.v = 4; }
  const guarda = () => store.set('stats', stats);
  /* Los farolillos y los chorizos acaban en el camino perfecto (tres y uno por nivel): al añadir pueblos, hay que subir sus últimas cifras. */
  const L = {
    palabras: { t: 'No calla ni debajo del agua', d: 'Palabras encontradas', v: 'words', h: [25, 50, 100, 300, 1000, 3000, 10000, 15000, 25000, 40000, 65000, 100000] },
    largas: { t: 'Pico de oro', d: 'Palabras de cinco letras o más', v: 'largas', h: [5, 15, 40, 100, 300, 1000, 3000, 5000, 8000, 13000, 20000, 30000] },
    unicas: { t: 'Va por libre', d: 'Palabras que nadie más vio', v: 'uni', h: [10, 25, 60, 150, 500, 1500, 5000, 7500, 12500, 20000, 32000, 50000] },
    pelotazo: { t: 'El pelotazo', d: 'Puntos ganados', v: 'pts', h: [100, 300, 1000, 3000, 10000, 30000, 100000, 150000, 250000, 400000, 650000, 1000000] },
    rondas: { t: 'De sol a sol', d: 'Rondas jugadas', v: 'rounds', h: [5, 15, 40, 100, 250, 600, 1500, 2000, 3000, 4500, 7000, 10000] },
    puestos: { t: 'De puesto en puesto', d: 'Rondas especiales', v: 'esp', h: [3, 10, 25, 60, 150, 400, 1000, 1500, 2200, 3200, 4800, 7000] },
    victorias: { t: 'Aquí hay arte', d: 'Fiestas ganadas', v: 'wins', h: [1, 3, 10, 25, 60, 150, 400, 600, 900, 1300, 1800, 2500] },
    gente: { t: 'Cuantos más, mejor', d: 'Fiestas con más gente', v: 'gente', h: [1, 3, 10, 25, 60, 150, 400, 600, 900, 1300, 1800, 2500] },
    farolillos: { t: 'Que se haga la luz', d: 'Farolillos del camino', v: 'faros', h: [3, 12, 30, 60, 100, 150, 210, 240, 270, 300, 330, 360] },
    retos: { t: 'Un día tras otro', d: 'Retos del día', v: 'retos', h: [1, 3, 7, 15, 30, 100, 365, 450, 550, 730, 900, 1095] },
    jamones: { t: 'Pata negra', d: 'Jamones ganados', v: 'jamones', h: [1, 3, 5, 10, 20, 35, 50, 65, 80, 100, 150, 200] },
    chorizos: { t: 'De picoteo', d: 'Chorizos del camino', v: 'chorizos', h: [1, 5, 10, 20, 35, 50, 70, 80, 90, 100, 110, 120] }
  };
  const CLASE = ['Por empezar', 'Bronce', 'Plata', 'Oro', 'Diamante', 'Platino', 'Rubí', 'Uranio', 'Magma', 'Ópalo negro', 'Tormenta', 'Galaxia', 'Traca final'], TOPE = CLASE.length - 1, VIVO = 7, ORDEN = Object.keys(L);
  const nivel = (id, n) => L[id].h.filter(x => n >= x).length, foto = () => Object.fromEntries(Object.keys(L).map(k => [k, stats[L[k].v] || 0]));

  /* Hasta qué nivel se ha celebrado cada logro. Quien ya había pasado del uranio cuando no había más verá subir los nuevos en su próximo desfile. */
  const visto = (k, n) => Math.min(nivel(k, n), (stats.niv || {})[k] || VIVO);
  /* ¿Ha subido algún logro desde «antes»? */
  const sube = antes => Object.keys(L).some(k => nivel(k, stats[L[k].v] || 0) > visto(k, antes[k] || 0));

  /* Apunta lo que ha pasado: suma en las estadísticas y en las misiones de la temporada. */
  function apunta(e) { for (const k in e) stats[k] = (stats[k] || 0) + e[k]; guarda(); VB.temporada && VB.temporada.suma(e); }
  /* Una ronda de quien juega: r es su fila del recuento. */
  function ronda(r, mode, dur) {
    const w = r.words, e = { words: w.length, largas: w.filter(x => x.w.length > 4).length, uni: w.filter(x => x.uni).length, pts: r.sum, rounds: 1, esp: mode === 'plaza' ? 0 : 1, seg: dur, pseg: w.length };
    for (const x of w) { const n = Math.min(8, x.w.length); stats.len[n] = (stats.len[n] || 0) + 1; if (x.w.length > stats.long.length) stats.long = x.w; if (!stats.top || x.tot > stats.top.n) stats.top = { w: x.w, n: x.tot }; }
    stats.ppm = Math.max(stats.ppm, Math.round(w.length / dur * 600) / 10); stats.ronda = Math.max(stats.ronda, r.sum); apunta(e);
  }
  /* La racha más larga: palabras encadenadas sin que se apagara el fuego. */
  function encadena(n) { if (n > (stats.seguidas || 0)) { stats.seguidas = n; guarda(); } }
  function partida({ puntos, gana, empata, rivales, gente }) { stats.best = Math.max(stats.best, puntos || 0); if (rivales && !empata) { stats.racha = gana ? stats.racha + 1 : 0; stats.rachaMax = Math.max(stats.rachaMax, stats.racha); } apunta({ games: 1, wins: gana && rivales ? 1 : 0, gente: gente ? 1 : 0 }); }

  /* Un jamón por cada tablero descubierto entero. De los diez últimos se guarda de cuántas palabras era y cuándo cayó. */
  function jamon({ n, m }) { stats.jam = [{ n, m, d: Date.now() }, ...(stats.jam || [])].slice(0, 10); apunta({ jamones: 1 }); }

  /* ---------- tarjeta ---------- */
  const F = n => n.toLocaleString(VB.idioma.loc);
  function tarjeta(id, n) {
    const l = L[id], im = h('img.med', { alt: '', draggable: 'false' }), ico = h('i.ico'), sitio = ORDEN.indexOf(id), med = h('div.medalla', {}, im, ico), bar = h('i'), num = h('b', {}); let magma = null, mat = 0; const e = h('li.logro.metal', {}, med, h('div.dice', {}, h('div.cab', {}, h('b', {}, di(l.t))), h('small', {}, di(l.d)), h('div.hito', {}, h('div.barra', {}, bar), num)));
    /* q: nivel que se enseña (en pleno desfile la barra llega al tope antes de subir). */
    const pon = (v, q = nivel(id, v)) => { const meta = l.h[Math.min(q, TOPE - 1)], fin = q >= TOPE; if (e.dataset.n !== String(q)) { e.dataset.n = q; const k = Math.max(1, q); im.src = `img/logros/log_${k}.webp`; ico.style.backgroundImage = `url(img/logros/ico_${k}.webp)`; if (magma && mat !== q) { VB.materiales.quita(magma); magma = null; } if (q >= VIVO && !magma) e.prepend(magma = VB.materiales.lienzo(mat = q)); } bar.style.transform = `scaleX(${fin ? 1 : Math.min(1, v / meta)})`; num.textContent = fin ? F(Math.round(v)) : `${F(Math.round(v))}/${F(meta)}`; e.setAttribute('aria-label', `${di(l.t)}. ${di(CLASE[q])}. ${di(l.d)}: ${num.textContent}`); };
    ico.style.backgroundPosition = `${sitio % 4 * 100 / 3}% ${(sitio >> 2) * 50}%`; pon(n); e.pon = pon; e.med = med; return e;
  }

  /* ---------- desfile de fin de partida ---------- */
  /* Salen uno a uno los logros que han crecido desde la foto. Los que suben de nivel, al final. Un toque lo termina todo de golpe. */
  async function desfile(box, antes, { extra } = {}) {
    const hoy = foto(), sube = k => nivel(k, hoy[k]) - visto(k, antes[k] || 0), ch = Object.keys(L).filter(k => hoy[k] > (antes[k] || 0) || sube(k) > 0).sort((a, b) => sube(a) - sube(b)); let prisa = VB.calm(); const rollo = box.closest('.rollo') || box, vivo = () => box.isConnected;
    const nap = async ms => { for (let t = 0; t < ms && !prisa && vivo(); t += 40) await wait(40); }, baja = e => { const r = rollo.getBoundingClientRect(), q = e.getBoundingClientRect(); if (q.bottom > r.bottom - 30) rollo.scrollBy({ top: (q.bottom - r.bottom) / VB.z + 34, behavior: prisa ? 'auto' : 'smooth' }); };
    const corre = async (e, a, b, q, ms) => { const t0 = performance.now(); A.play('tick'); for (let k = 0; k < 1 && !prisa && vivo();) { k = Math.min(1, (performance.now() - t0) / ms); e.pon(a + (b - a) * VB.ease.io(k), q); await new Promise(requestAnimationFrame); } e.pon(b, q); };
    const pronto = () => { prisa = true; }; box.addEventListener('pointerdown', pronto);
    for (const k of ch) {
      if (!vivo()) return; let v = antes[k] || 0, q = visto(k, v); if (q < nivel(k, v)) v = L[k].h[q - 1]; const fin = hoy[k], e = tarjeta(k, v); stats.niv = { ...stats.niv, [k]: nivel(k, fin) }; guarda(); e.classList.add('entra'); box.append(e); baja(e); A.play('count', ch.indexOf(k)); await nap(260);
      while (q < TOPE && fin >= L[k].h[q]) {
        const m = L[k].h[q]; await corre(e, v, m, q, 520); v = m; q++; e.classList.remove('sube', 'entra'); void e.offsetWidth; e.classList.add('sube'); if (!prisa) await wait(170); e.pon(v, q); A.play('level', Math.min(3, q)); A.buzz([20, 30, 40]);
        const r = e.med.getBoundingClientRect(); if (r.top > 0 && r.bottom < innerHeight) { if (q > VIVO) VB.fx.estalla(q, r, e.getBoundingClientRect()); else { VB.fx.confetti(r.left + r.width / 2, r.top + r.height / 2, prisa ? 8 : 14 + q * 5); VB.fx.sparks(r.left + r.width / 2, r.top + r.height / 2, 8 + q * 3, '#ffcf3b', 280); } } U.say(di('{0}: {1}', di(L[k].t), di(CLASE[q]))); await nap(q > VIVO ? 1300 : 620);
      }
      if (v < fin) await corre(e, v, fin, q, 460); await nap(170);
    }
    if (extra && vivo()) { const e = extra(); if (e) { e.classList.add('entra'); box.append(e); baja(e); await nap(300); e.llena && e.llena(); await nap(700); } }
    box.removeEventListener('pointerdown', pronto);
  }

  /* ---------- jamonero ---------- */
  /* Los jamones cuelgan de la vara con su etiqueta; cada diez se cambian por uno de oro. Al tocarlos se balancean y cuentan de dónde salieron. */
  function jamonero() {
    const N = stats.jamones || 0, oro = Math.floor(N / 10), resto = N % 10, J = [...Array(Math.min(oro, 10)).fill({ oro: true }), ...Array.from({ length: resto }, (_, i) => (stats.jam || [])[i] || {})], img = () => h('img', { src: 'img/ui/jamon.webp', alt: '', draggable: 'false' });
    const pieza = (j, i) => { const cu = j.d && new Date(j.d).toLocaleDateString(VB.idioma.loc, { day: 'numeric', month: 'long', year: 'numeric' }), txt = j.oro ? di('Jamón de oro: diez tableros enteros') : j.n ? di('Tablero entero: {0} palabras, {1}', j.n, cu) : di('Jamones ganados'), b = h('button' + (j.oro ? '.oro' : ''), { type: 'button', 'aria-label': txt, style: { '--i': i } }, img(), j.oro || j.n ? h('small', {}, j.oro ? '×10' : j.n) : null); b.onclick = U.tap(() => { b.classList.remove('toca'); void b.offsetWidth; b.classList.add('toca'); const r = b.getBoundingClientRect(); VB.fx.sparks(r.left + r.width / 2, r.top + r.height * 0.6, 12, '#ffcf3b', 220); U.toast(txt); }); return b; };
    const filas = []; for (let i = 0; i < J.length; i += 5) filas.push(h('div.vara', {}, J.slice(i, i + 5).map((j, q) => pieza(j, i + q)))); if (!N) filas.push(h('div.vara.vacia', {}, h('span', {}, img())));
    return h('section.jamonero', {}, h('div.line', {}, h('h2', {}, di('Tus jamones')), h('b.cuantos', {}, F(N))), filas, h('p.small', {}, di(N ? 'Uno por cada tablero descubierto entero.' : 'Descubrid entre todos las palabras de un tablero y os lleváis uno cada uno.')));
  }

  /* Los chorizos del camino: una sarta por pueblo abierto, con el hueco de los que faltan. */
  function sartas() {
    const K = VB.camino, c = K.S.c, N = c.filter(Boolean).length;
    return h('section.sartas', {}, h('div.line', {}, h('h2', {}, di('Tus chorizos')), h('b.cuantos', {}, `${N}/${K.TOT}`)), K.ZONAS.slice(0, K.S.v + 1).map((z, i) => { const L = Array.from({ length: K.POR }, (_, k) => !!c[i * K.POR + k]); return h('div', { role: 'img', 'aria-label': `${di(z.n)}: ${L.filter(Boolean).length}/${K.POR}` }, h('small', {}, di(z.n)), h('div.sarta', {}, L.map((si, k) => h('span' + (si ? '' : '.no'), { style: { '--i': k } }, h('img', { src: 'img/ui/chorizo.webp', alt: '', draggable: 'false' }), h('i', {}, i * K.POR + k + 1))))); }), h('p.small', {}, di('Uno por cada nivel del camino en el que encuentras la mitad de las palabras.')));
  }

  /* ---------- perfil ---------- */
  const LARGO = { 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8+' };
  function perfil(volver) {
    const S = VB.screens, { fija, top } = S.piezas, me = S.me, ficha = (n, t, x) => h('div.ficha', {}, h('b', {}, n), h('span', {}, di(t)), x ? h('small', {}, x) : null), tot = Object.values(stats.len).reduce((a, b) => a + b, 0), max = Math.max(1, ...Object.values(stats.len)), min = stats.seg / 60, dec = n => n.toLocaleString(VB.idioma.loc, { maximumFractionDigits: 1 });
    const cara = VB.cast.avatar(me.char, me.acc, 108, 130, 'dance'), foto0 = foto(), hechos = Object.keys(L).reduce((s, k) => s + nivel(k, foto0[k]), 0), abre = U.tap(() => S.piezas.dress(() => perfil(volver)));
    const letras = stats.long ? h('div.larga', { 'aria-label': stats.long }, stats.long.replace(/qu/g, 'Q').split('').map((c, i) => h('i', { style: { '--i': i } }, c === 'Q' ? 'Qu' : c.toUpperCase()))) : h('p.small', {}, di('Aún no hay ninguna. A por la primera.'));
    U.show(() => fija('perfil', top(di('Tu perfil'), volver), [
      h('div.yo', {}, h('button.pose', { type: 'button', onclick: abre, 'aria-label': di('Cambiar personaje') }, cara), h('div', {}, h('h2', {}, me.name || di('Tu personaje')), h('p', {}, di('{0} medallas de {1}', hechos, Object.keys(L).length * TOPE)), U.plain(di('Vestirme'), () => S.piezas.dress(() => perfil(volver))))),
      VB.fondo.selector(),
      h('section.record', {}, h('h2', {}, di('Tu palabra más larga')), letras, stats.long ? h('p.small', {}, di('{0} letras', stats.long.length)) : null),
      jamonero(),
      sartas(),
      h('section.mias', {}, h('h2', {}, di('Reto del día')), h('div.hoyva', {}, VB.dias.llama(VB.dias.racha()), h('p', {}, h('b', {}, VB.dias.racha()), ' ', di(VB.dias.racha() === 1 ? 'día seguido' : 'días seguidos')), h('p.small', {}, di('récord: {0}', F(stats.dmax || 0)))), VB.dias.vitrina()),
      h('section.cetro', {}, h('h2', {}, di('Tu corona')), VB.corona.dibuja(stats.racha), h('p', {}, h('b', {}, F(stats.racha)), ' ', di(stats.racha === 1 ? 'partida ganada seguida' : 'partidas ganadas seguidas')), h('p.small', {}, di('récord: {0}', F(stats.rachaMax)))),
      h('section', {}, h('h2', {}, di('Tus números')), h('div.fichas', {},
        h('div.ficha.ancha', {}, h('b', {}, F(stats.seguidas)), h('span', {}, di('racha más larga')), h('small', {}, di('palabras seguidas'))),
        ficha(min ? dec(stats.pseg / min) : '0', 'palabras por minuto', di('mejor ronda: {0}', dec(stats.ppm))), ficha(F(stats.words), 'palabras encontradas'), ficha(F(stats.best), 'puntos en una fiesta', di('récord')), ficha(F(stats.ronda), 'puntos en una ronda', di('récord')),
        ficha(stats.top ? F(stats.top.n) : '0', 'puntos con una palabra', stats.top ? stats.top.w : null), ficha(F(stats.uni), 'palabras únicas', tot ? di('{0} % de las tuyas', Math.round(stats.uni / tot * 100)) : null), ficha(F(stats.wins), 'fiestas ganadas', stats.games ? di('de {0}', F(stats.games)) : null), ficha(min < 60 ? Math.round(min) + ' min' : dec(min / 60) + ' h', 'de juego'))),
      tot ? h('section.largos', {}, h('h2', {}, di('Palabras por letras')), h('ul', {}, Object.keys(LARGO).map(k => h('li', { 'aria-label': di('{0} letras', LARGO[k]) + ': ' + (stats.len[k] || 0) }, h('b', {}, LARGO[k]), h('div', {}, h('i', { style: { '--w': VB.tint(Number(k)), width: Math.max(stats.len[k] ? 3 : 0, (stats.len[k] || 0) / max * 100) + '%' } })), h('span', {}, F(stats.len[k] || 0)))))) : null,
      h('h2.titulo', {}, di('Logros')), h('ul.logros', {}, Object.keys(L).map(k => tarjeta(k, foto0[k])))
    ], U.ticket(di('Listo'), volver)), { scene: 'home' });
  }
  VB.logros = { L, stats, guarda, foto, nivel, sube, apunta, encadena, ronda, partida, jamon, tarjeta, desfile, perfil };
}
