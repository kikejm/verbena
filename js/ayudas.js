/* Potenciadores, ventajas, piñatas y regalo diario.
   Potenciadores: los que se tengan salen siempre en la partida y se tocan cuando se quiera, uno de cada por ronda.
   Ventajas: se eligen antes de empezar, las que se quieran, y actúan solas desde el primer segundo.
   Solo en el camino y contra la peña: en el reto del día, en las salas y al pasar el móvil todo el mundo juega con lo mismo.
   Se abren poco a poco: cada uno en su nivel del camino (EN), con un regalo y una clase corta en la que hay que usarlo. Hasta entonces no salen ni en las partidas ni en los premios.
   Piñatas: los cofres del juego. Salen del regalo diario, de las misiones y de los niveles 3, 7 y 10 de cada pueblo.
   Regalo diario: uno por día de calendario del móvil (cambia a medianoche, como el reto y las misiones). Faltar no quita nada: se sigue donde se dejó. */
{
  const { h, di, store, wait } = VB, U = VB.ui, A = VB.audio, D = VB.dias, stats = VB.logros.stats, img = (k, cls = '') => h('img' + cls, { src: `img/ayudas/${k}.webp`, alt: '', draggable: 'false' });
  /* En la partida hay dos clases: los que paran el reloj y los que chivan palabras, más largas cuanto mejor es el potenciador.
     frio: segundos con el reloj parado. ve: cuántas palabras enseña, y largo: de cuántas letras (99, la más larga del tablero). doble: esa palabra vale el doble. x, s: todo vale x veces durante s segundos.
     r: rareza. antes: es una ventaja. nec: cuándo sirve («pts», solo si cuentan los puntos).
     Lo que aporta cada uno, medido con partidas simuladas de 90 s de un jugador medio en tablero de 4×4, si no hubiera visto esas palabras: candil, un 20 % más de puntos; pandereta y chivato, un 30; ramo, un 55; pitonisa, casi el doble; duende, algo más del doble. */
  const RAREZA = ['Común', 'Raro', 'Épico', 'Legendario'];
  const TIPO = {
    abanico: { r: 0, n: 'Abanico', q: 'Para el reloj 8 segundos.', frio: 8 },
    botijo: { r: 1, n: 'Botijo', q: 'Para el reloj 18 segundos.', frio: 18 },
    catalejo: { r: 1, n: 'Catalejo', q: 'Te enseña tres palabras de cuatro letras, una detrás de otra.', ve: 3, largo: 4 },
    pandereta: { r: 1, n: 'Pandereta', q: 'Te enseña dos palabras de cinco letras, una detrás de otra.', ve: 2, largo: 5 },
    sombrilla: { r: 2, n: 'Sombrilla', q: 'Para el reloj 30 segundos.', frio: 30 },
    ramo: { r: 2, n: 'Ramo', q: 'Te enseña una palabra larga, y vale el doble.', ve: 1, largo: 7, doble: true },
    duende: { r: 3, n: 'Duende', q: 'Te enseña la palabra más larga y, durante 10 segundos, todo vale el triple.', ve: 1, largo: 99, x: 3, s: 10 },
    churro: { r: 0, antes: true, n: 'Churro', q: 'Tus 3 primeras palabras dan 1 punto más.', nec: 'pts', mas: 3 },
    candil: { r: 1, antes: true, n: 'Candil', q: 'Te enseña una palabra de seis letras nada más empezar.', ve: 1, largo: 6 },
    chivato: { r: 2, antes: true, n: 'Chivato', q: 'Te enseña la palabra más larga nada más empezar.', ve: 1, largo: 99 },
    pitonisa: { r: 3, antes: true, n: 'Pitonisa', q: 'Te enseña las tres palabras más largas, una detrás de otra.', ve: 3, largo: 99 }
  };
  /* Nivel del camino en el que se abre cada uno (contando desde 1) y cuántos se regalan entonces, según la rareza. Ninguno cae en un nivel con otro premio.
     El nivel tiene que servir para usarlo: con puntos, el churro. */
  const EN = { abanico: 2, churro: 6, candil: 8, pandereta: 12, botijo: 14, chivato: 22, ramo: 28, duende: 36, pitonisa: 44, catalejo: 72, sombrilla: 82 }, REGALA = [3, 2, 2, 2];
  const IDS = Object.keys(TIPO), DE = [0, 1, 2, 3].map(r => IDS.filter(k => TIPO[k].r === r));
  /* n: cuántos potenciadores trae. p: probabilidad de cada rareza, en %. fija: el primero es épico o mejor. */
  const PINATA = { barro: { n: 1, p: [74, 22, 4, 0], t: 'Piñata de barro' }, papel: { n: 2, p: [58, 30, 10, 2], t: 'Piñata de papel' }, estrella: { n: 3, p: [42, 36, 17, 5], fija: true, t: 'Piñata de estrella' } }, CLASES = Object.keys(PINATA);
  /* Tras doce potenciadores seguidos sin un épico, el siguiente lo es. */
  const SECO = 12, NIVELES = { 2: 'barro', 6: 'papel', 9: 'estrella' };
  /* Cuatro semanas, cada una mejor que la anterior y con lo mejor en el séptimo día. Después vuelve a empezar. */
  const CAL = [['abanico', 1], ['churro', 1], ['p_barro', 1], ['churro', 2], ['pandereta', 1], ['candil', 1], ['p_papel', 1],
    ['abanico', 2], ['p_barro', 1], ['botijo', 1], ['candil', 1], ['p_papel', 1], ['pandereta', 1], ['p_estrella', 1],
    ['churro', 2], ['p_papel', 1], ['botijo', 1], ['p_papel', 1], ['candil', 2], ['pandereta', 2], ['p_estrella', 1],
    ['botijo', 1], ['p_papel', 1], ['pandereta', 2], ['p_papel', 1], ['chivato', 1], ['botijo', 2], ['p_estrella', 1, 'duende']];

  /* n: potenciadores. pin: piñatas sin romper. seco: cuántos seguidos sin épico. cal: regalos diarios recogidos. dia: el último. debe: días de antes por recoger.
     ab: los abiertos sin haber superado su nivel. tu: por dónde va su clase (1, regalo dado; 2, clase hecha). */
  const viejo = store.get('ayudas', null), S = Object.assign({ n: {}, pin: {}, seco: 0, cal: 0, dia: '', debe: 0, mis: 0 }, viejo), guarda = () => store.set('ayudas', S), nuevas = []; S.tu = S.tu || {};
  const tiene = k => S.n[k] || 0, mete = (k, n = 1) => { S.n[k] = tiene(k) + n; }, pinatas = () => CLASES.reduce((s, k) => s + (S.pin[k] || 0), 0);
  const pasado = n => ((VB.camino ? VB.camino.S : store.get('camino', {})).f || [])[n - 1] > 0, abierto = k => !!S.ab[k] || pasado(EN[k]);
  /* Quien ya los tenía antes de que se abrieran por niveles los conserva abiertos. */
  if (!S.ab) { S.ab = {}; for (const k of IDS) if (tiene(k)) S.ab[k] = 1; if (viejo) guarda(); }
  /* Cambio de ventajas (v23). El mantón ya no existe: cada uno guardado pasa a ser un candil. Chivato y pitonisa se abren más tarde que antes, pero quien ya los tenía abiertos los conserva. */
  if (S.n.manton) { mete('candil', S.n.manton); S.ab.candil = 1; } if ('manton' in S.n) { delete S.n.manton; guarda(); }
  if (!S.v23) { S.v23 = 1; if (viejo) { for (const [k, n] of [['chivato', 8], ['pitonisa', 19]]) if (pasado(n) || S.tu[k]) S.ab[k] = 1; } guarda(); }
  /* Los que pueden salir de cada rareza. Antes de abrir ninguno, el abanico, que es el primero. */
  const hay = r => { const L = DE[r].filter(abierto); return L.length || r ? L : ['abanico']; };
  /* Lo que toca, o si aún no está abierto, otro de su rareza o de la más cercana por debajo. */
  const cambia = k => { if (!TIPO[k] || abierto(k)) return k; let r = TIPO[k].r; while (!hay(r).length) r--; return hay(r)[0]; };
  const clave = ms => { const d = new Date(ms); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };

  /* Quien ya jugaba: el juego no guardaba en qué días se entraba, pero dejó rastro. Cuentan los retos hechos en su día, la fecha de cada premio
     y jamón, y la última vez que se abrió. Lo que salga es un mínimo seguro. */
  function antes() {
    const hoy = D.hoy(), T = new Set(), K = new Set(), P = VB.premios.baul.tengo, t = store.get('temporada', {}).dia;
    for (const k in P) if (P[k] > 1e12) T.add(clave(P[k])); for (const j of stats.jam || []) if (j.d) T.add(clave(j.d)); if (t) T.add(new Date(t * 864e5).toISOString().slice(0, 10)); if (stats.day) T.add(stats.day);
    try { for (const k of Object.keys(localStorage)) { const m = k.match(/^verbena\.reto\.(\d{4}-\d\d-\d\d)/); if (m) K.add(m[1]); } } catch { /* sin guardado */ }
    /* Un reto de otro día jugado más tarde también deja su ficha: si hay más fichas que retos en su día, no se sabe cuáles sobran y no se suman. */
    if (K.size <= (stats.retos || 0)) K.forEach(k => T.add(k));
    return Math.min(CAL.length - 1, Math.max([...T].filter(k => k < hoy).length, (stats.retos || 0) - (stats.day === hoy ? 1 : 0)));
  }
  if (!viejo) {
    if (stats.rounds || stats.games) S.debe = antes();
    const f = store.get('camino', {}).f || []; let z = 0; for (let n = 9; n < f.length; n += 10) if (f[n]) z++; if (z) S.pin.estrella = z; S.camino = z; guarda();
  }

  /* Con el dedo quieto encima, sale qué hace; al soltar se va, y esa pulsación no cuenta como toque. */
  /* Cuelga un globo de algo: encima, o debajo si no cabe o se pide. En tableta todo va ampliado: se mide en pantalla y se coloca en la escala del juego. */
  function cuelga(g, b, abajo0) {
    if (!g.isConnected) document.querySelector('#app').append(g); g.style.animation = 'none'; const r = b.getBoundingClientRect(), m = g.getBoundingClientRect(), z = m.width / g.offsetWidth || 1, c = r.left + r.width / 2, x = Math.max(8, Math.min(innerWidth - m.width - 8, c - m.width / 2)), abajo = abajo0 || r.top - m.height - 14 < 8; g.style.animation = '';
    g.style.left = x / z + 'px'; g.style.top = (abajo ? r.bottom + (b.closest('.bolsillo') ? 25 : 12) : r.top - m.height - 12) / z + 'px'; g.style.setProperty('--x', (c - x) / z + 'px'); g.classList.toggle('abajo', abajo); return g;
  }
  function explica(b, k, abajo0) {
    let t = 0, g = null, larga = false; const T = TIPO[k], fuera = () => { clearTimeout(t); if (g) g.remove(); g = null; };
    const sale = () => {
      larga = true; A.buzz(12); g = h('div.globo.r' + T.r, { role: 'tooltip' }, h('b', {}, di(T.n)), h('small', {}, di(RAREZA[T.r])), h('p', {}, di(T.q))); cuelga(g, b, abajo0); U.say(`${di(T.n)}. ${di(T.q)}`);
      const mira = () => { if (!g) return; if (!b.isConnected) fuera(); else setTimeout(mira, 200); }; mira();
    };
    b.addEventListener('click', e => { if (larga) { larga = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    b.addEventListener('pointerdown', () => { fuera(); larga = false; t = setTimeout(sale, 380); }); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, fuera); b.addEventListener('contextmenu', e => e.preventDefault()); return b;
  }

  /* ---------- piñatas ---------- */
  function da(k) { S.pin[k] = (S.pin[k] || 0) + 1; nuevas.push(k); guarda(); }
  /* Las probabilidades de verdad: lo de una rareza sin nada abierto pasa a la de debajo. */
  const probs = k => { const p = PINATA[k].p.slice(); for (let r = 3; r; r--) if (!hay(r).length) { p[r - 1] += p[r]; p[r] = 0; } return p; };
  function sortea(p, min) { const q = p.map((v, i) => (i < min ? 0 : v)); let x = Math.random() * q.reduce((a, b) => a + b); const r = q.findIndex(v => (x -= v) < 0); return r < 0 ? min : r; }
  /* Lo que trae queda guardado antes de enseñarlo: cerrar el juego a medias ni lo pierde ni lo cambia. */
  function abre(k) {
    if (!S.pin[k]) return []; S.pin[k]--; const T = PINATA[k], P = probs(k), epico = hay(2).length > 0, mejor = [2, 3, 1, 0].find(r => hay(r).length), L = [];
    for (let i = 0; i < T.n; i++) { const r = sortea(P, (T.fija && !i) || (epico && S.seco >= SECO) ? mejor : 0); S.seco = r > 1 ? 0 : S.seco + (epico ? 1 : 0); const D = hay(r), O = D.filter(x => !L.includes(x)), B = O.length ? O : D, id = B[Math.floor(Math.random() * B.length)]; mete(id); L.push(id); }
    guarda(); return L;
  }
  /* Las tres misiones del día, hechas. */
  function mision(dia) { if (S.mis >= dia) return; S.mis = dia; da('barro'); }
  const nivel = i => NIVELES[i] && da(NIVELES[i]);

  /* ---------- regalo diario ---------- */
  const deHoy = () => S.dia < D.hoy(), pendientes = () => S.debe + (deHoy() ? 1 : 0), regalo = i => { const [k, n, mas] = CAL[i % CAL.length]; return mas ? [cambia(k), n, cambia(mas)] : [cambia(k), n]; };
  function recoge() { const L = []; for (let q = pendientes(), i = 0; i < q; i++) { const [k, n, mas] = regalo(S.cal++); L.push([k, n]); if (mas) L.push([mas, 1]); } S.debe = 0; S.dia = D.hoy(); for (const [k, n] of L) k.startsWith('p_') ? (S.pin[k.slice(2)] = (S.pin[k.slice(2)] || 0) + n) : mete(k, n); guarda(); return L; }
  const nombre = k => di(k.startsWith('p_') ? PINATA[k.slice(2)].t : TIPO[k].n);
  const falta = () => { const a = new Date(), b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 1), m = Math.max(1, Math.ceil((b - a) / 6e4)); return di('El siguiente, en {0} h y {1} min.', Math.floor(m / 60), m % 60); };
  /* Los siete días de la semana en la que se va. */
  function tira() {
    const q = pendientes(), base = Math.floor((q ? S.cal + q - 1 : Math.max(0, S.cal - 1)) / 7) * 7;
    return h('div.sietedias', {}, h('p.small', {}, h('b', {}, di('Semana {0} de 4', Math.floor(base / 7) % 4 + 1))), h('ol', {}, [0, 1, 2, 3, 4, 5, 6].map(j => { const i = base + j, [k, n, mas] = regalo(i), ya = i < S.cal, toca = !ya && i < S.cal + q; const li = h('li' + (ya ? '.ya' : toca ? '.toca' : '') + (j === 6 ? '.gordo' : ''), { 'aria-label': di('Día {0}', j + 1) + ': ' + nombre(k) + (n > 1 ? ' ×' + n : '') }, h('small', {}, di('Día {0}', j + 1)), h('span', {}, img(k), mas ? img(mas) : null), n > 1 ? h('b', {}, '×' + n) : null); return TIPO[k] ? explica(li, k) : li; })));
  }
  let visto = '';
  function hoja() {
    const q = pendientes(); if (!q || document.querySelector('.veil')) return; visto = D.hoy();
    const s = U.sheet(di('Regalo de hoy'), tira(),
      U.ticket(di(q > 1 ? 'Recoger los {0}' : 'Recoger', q), () => { s.end(); entregaDiaria(); }));
    s.el.classList.add('diaria');
  }
  async function entregaDiaria() { const L = recoge(); await botin(di('Para ti'), L, doble); for (const [k, n] of L) if (k.startsWith('p_')) for (let i = 0; i < n; i++) if (!(await rompe(k.slice(2)))) return refresca(); refresca(); }
  /* El regalo del día, otra vez, a cambio de un anuncio. */
  const doble = (L, pinta) => VB.anuncios.boton('regalo', di('Duplicar'), () => { for (const x of L) { const [k, n] = x; k.startsWith('p_') ? (S.pin[k.slice(2)] = (S.pin[k.slice(2)] || 0) + n) : mete(k, n); x[1] = n * 2; } guarda(); pinta(); });
  /* Un potenciador corriente o raro, para quien no ha podido con un nivel. */
  async function regala() { const O = [...hay(0), ...hay(1)], k = O[Math.floor(Math.random() * O.length)]; mete(k); guarda(); await botin(di('Para ti'), [[k, 1]]); }
  const refresca = () => { const b = document.querySelector('.home>.regalos'); if (b) b.replaceWith(boton()); if (document.querySelector('.screen.regalia')) pantalla(volver0); };
  /* Al abrir el juego, una vez al día. A quien estrena el juego se le deja jugar antes. */
  function saluda() { if (!stats.rounds || !pendientes() || visto === D.hoy()) return; VB.carga.abierta.then(() => setTimeout(() => { if (document.querySelector('.home') && !document.querySelector('.veil')) hoja(); }, 650)); }

  /* Si el juego se quedó abierto y se vuelve otro día, el regalo también sale: no hace falta cerrarlo y abrirlo. */
  document.addEventListener('visibilitychange', () => { if (!document.hidden && document.querySelector('.home') && !document.querySelector('.veil')) { refresca(); saluda(); } });

  /* ---------- enseñar lo ganado ---------- */
  const carta = (k, n, i = 0) => { const T = TIPO[k]; return h('li.carta' + (T ? '.r' + T.r : '.pi'), { style: { '--i': i } }, img(k), h('b', {}, nombre(k), n > 1 ? h('em', {}, ' ×' + n) : null), T ? h('small', {}, di(RAREZA[T.r])) : null, T ? h('p', {}, di(T.q)) : null); };
  function velo(cls, titulo, ...kids) { const el = h('div.veil.regalo.' + cls, { role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo }, h('div.rayos', { 'aria-hidden': 'true' }), h('div.caja', {}, h('h2', {}, titulo), kids)); document.querySelector('#app').append(el); return el; }
  const quita = async el => { el.classList.add('bye'); await wait(190); el.remove(); };
  async function botin(titulo, L, mas) {
    const junta = () => { const J = {}; for (const [k, n] of L) J[k] = (J[k] || 0) + n; const N = Object.entries(J); return h('ul.cartas' + (N.length > 3 ? '.muchas' : ''), {}, N.map(([k, n], i) => carta(k, n, i))); }; let fin, ul = junta(); const p = new Promise(r => (fin = r)), el = velo('botin', titulo, ul, U.ticket(di('Seguir'), () => fin()), mas && mas(L, () => { const n = junta(); ul.replaceWith(n); ul = n; A.play('level', 3); VB.fx.rain(40); })); el.cierra = () => fin(); el.querySelector('button').focus({ preventScroll: true });
    A.play('level', 3); VB.fx.rain(40); await p; await quita(el);
  }
  /* Tres golpes y revienta. Devuelve false si se guarda para luego. */
  async function rompe(k) {
    if (!S.pin[k]) return true; let fin, g = 0, rota = false; const p = new Promise(r => (fin = r)), T = PINATA[k], G = VB.calm() ? 1 : 3, dibujo = img('p_' + k), hucha = h('button.colgada', { type: 'button', 'aria-label': di('Dale un golpe') }, dibujo), pie = h('p.lema', { role: 'status' }, di(G > 1 ? 'Dale tres golpes' : 'Dale un golpe')), pies = h('div.pies', {}, U.plain(di('Guardar para luego'), () => fin(false)));
    const el = velo('pinata', di(T.t), h('div.obj', {}, hucha), pie, pies); el.cierra = () => fin(rota); hucha.focus({ preventScroll: true });
    hucha.onclick = async () => {
      if (rota) return; g++; A.boot(); A.buzz(g < G ? 25 : [30, 20, 70]); const b = hucha.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height * 0.58; hucha.classList.remove('golpe'); void hucha.offsetWidth; hucha.classList.add('golpe'); hucha.style.setProperty('--g', g);
      if (g < G) { A.play('claim'); VB.fx.confetti(x, y, 12 + g * 8, 320); pie.textContent = di(g === G - 1 ? '¡Una más!' : '¡Otra!'); return; }
      rota = true; const L = abre(k); A.play('boom'); for (const c of ['#ee1f35', '#ffc21f', '#2553dc']) VB.fx.shatter(x, y, b.width * 0.3, c); VB.fx.confetti(x, y, 90, 620); VB.fx.rain(60); hucha.classList.add('rota'); pies.replaceChildren(); pie.textContent = ''; await wait(VB.calm() ? 60 : 420); if (!el.isConnected) return;
      const mejor = Math.max(...L.map(i => TIPO[i].r)); A.play(mejor > 1 ? 'level' : 'lucky', 3); if (mejor > 1) VB.fx.confetti(innerWidth / 2, innerHeight * 0.35, 60, 560); el.querySelector('.obj').replaceWith(h('ul.cartas', {}, L.map((i, q) => carta(i, 1, q)))); el.classList.add('r' + mejor); U.say(L.map(nombre).join(', ')); const t = U.ticket(di('Seguir'), () => fin(true)); pies.replaceChildren(t); t.focus({ preventScroll: true });
    };
    const r = await p; await quita(el); return r;
  }
  /* Las que se acaban de ganar, después de los premios. */
  async function entrega() { while (nuevas.length) if (!(await rompe(nuevas.shift()))) nuevas.length = 0; }

  /* ---------- pantalla de regalos ---------- */
  function boton() { const n = pinatas() + (pendientes() ? 1 : 0); return h('button.regalos', { type: 'button', 'aria-label': di('Regalos') + (n ? ': ' + n : ''), onclick: U.tap(() => pantalla(VB.screens.home)) }, img('p_estrella'), n ? h('b', {}, n) : null); }
  let volver0 = null;
  function pantalla(volver) {
    volver0 = volver; const { fija, top } = VB.screens.piezas, q = pendientes(), info = h('p.small.info', { role: 'status' }, di('Toca uno para ver qué hace.'));
    const casilla = k => { const T = TIPO[k], n = tiene(k), ab = abierto(k), b = h('button.pote.r' + T.r + (n && ab ? '' : '.nada') + (ab ? '' : '.cerrado'), { type: 'button', 'aria-label': `${di(T.n)}. ${di(RAREZA[T.r])}. ` + (ab ? n : di('Se abre en el nivel {0} del camino.', EN[k])) }, img(k), ab ? null : h('img.candado', { src: 'img/logros/lg_candado.webp', alt: '' }), h('b', {}, n), h('small', {}, di(T.n))); b.onclick = U.tap(() => { info.replaceChildren(h('b', {}, `${di(T.n)} (${di(RAREZA[T.r]).toLowerCase()}). `), di(T.q), ab ? '' : ' ' + di('Se abre en el nivel {0} del camino.', EN[k])); document.querySelectorAll('.potes .pote').forEach(x => x.classList.toggle('sel', x === b)); }); return explica(b, k); };
    return U.show(() => fija('regalia', top(di('Regalos'), volver), [
      h('section', {}, h('h2', {}, di('Regalo diario')), tira(), q ? U.ticket(di(q > 1 ? 'Recoger los {0}' : 'Recoger', q), entregaDiaria) : h('p.small', {}, falta())),
      h('section', {}, h('h2', {}, di('Piñatas')), h('div.colgadas', {}, CLASES.map(k => { const n = S.pin[k] || 0; return h('button' + (n ? '' : '.nada'), { type: 'button', disabled: !n, 'aria-label': `${di(PINATA[k].t)}: ${n}`, onclick: U.tap(async () => { await rompe(k); refresca(); }) }, img('p_' + k), h('b', {}, n), h('small', {}, di(PINATA[k].t))); })), VB.anuncios.boton('pinata', di('Otra piñata'), async () => { S.pin.papel = (S.pin.papel || 0) + 1; guarda(); await rompe('papel'); refresca(); }), U.plain(di('Qué puede salir'), odds)),
      h('section', {}, h('h2', {}, di('Potenciadores')), h('h3', {}, di('Durante la partida')), h('div.potes', {}, IDS.filter(k => !TIPO[k].antes).map(casilla)), h('h3', {}, di('Ventajas al empezar')), h('div.potes', {}, IDS.filter(k => TIPO[k].antes).map(casilla)), info)
    ], U.ticket(di('Listo'), volver)), { scene: 'home', quick: !!document.querySelector('.regalia') });
  }
  /* Las probabilidades, a la vista. */
  function odds() {
    const s = U.sheet(di('Qué puede salir'), h('div.odds', {}, h('table', {}, h('tr', {}, h('th'), RAREZA.map((r, i) => h('th.r' + i, {}, di(r)))), CLASES.map(k => h('tr', {}, h('th', {}, img('p_' + k), h('small', {}, '×' + PINATA[k].n)), probs(k).map(p => h('td', {}, p + ' %')))))), hay(2).length ? [h('p.small', {}, di('En la de estrella, el primero siempre es épico o legendario.')), h('p.small', {}, di('Tras {0} potenciadores seguidos sin un épico ni un legendario, el siguiente lo es.', SECO))] : null, IDS.every(abierto) ? null : h('p.small', {}, di('Solo salen los que ya has abierto en el camino.')), U.ticket(di('Listo'), () => s.end()));
  }

  /* ---------- ventajas: se eligen antes de la ronda ---------- */
  const sirve = (k, c) => abierto(k) && (!TIPO[k].nec || !!c[TIPO[k].nec]);
  /* c: { pts }. Devuelve null si no hay ninguna que sirva. sel() da las elegidas. Nada viene marcado: se gastan al empezar.
     estrena: la ventaja que se abre en este nivel; hay que activarla, y falta() avisa si no lo está. */
  function mochila(c, estrena) {
    const L = IDS.filter(k => TIPO[k].antes && tiene(k) && sirve(k, c)); if (!L.length) return null; let sel = []; const info = h('p.small', { role: 'status' }, di(L.includes(estrena) ? 'Tócala y empiezas con ella.' : 'Actívalas y empiezas con ellas.'));
    const B = L.map(k => explica(h('button.pote.r' + TIPO[k].r, { type: 'button', 'data-k': k, 'aria-pressed': 'false', 'aria-label': `${di(TIPO[k].n)}: ${di(TIPO[k].q)}`, onclick: U.tap(() => { sel = sel.includes(k) ? sel.filter(x => x !== k) : [...sel, k]; B.forEach(b => b.setAttribute('aria-pressed', String(sel.includes(b.dataset.k)))); info.textContent = `${di(TIPO[k].n)}: ${di(TIPO[k].q)}`; }) }, img(k), h('b', {}, tiene(k)), h('small', {}, di(TIPO[k].n))), k));
    const el = h('div.mochila', {}, h('h3', {}, di('Ventajas')), h('div.fila', {}, B), info); el.sel = () => sel.slice();
    const N = B.find(b => b.dataset.k === estrena); if (N) { N.classList.add('estrena'); el.querySelector('.fila').prepend(N); }
    el.falta = () => { if (!N || sel.includes(estrena)) return false; N.classList.remove('no'); void N.offsetWidth; N.classList.add('no'); A.play('repe'); return true; }; return el;
  }

  /* ---------- durante la ronda ---------- */
  /* c: { antes: ventajas elegidas, pts }. op: { on(), larga(previa, letras), pista(camino), texto(t, color), reloj, act }.
     Los potenciadores que se tengan salen todos y se gastan al tocarlos; uno de cada por ronda: usado, queda en gris hasta la siguiente.
     El número de cada uno es siempre cuántos quedan; las palabras que le faltan por chivar las dice el aro.
     Lo que dura un rato lleva debajo una barra que se gasta.
     Las ventajas arrancan en empieza(), y ahí se gastan. */
  class Bolsillo {
    constructor(c, op) {
      this.op = op; this.hielo = []; this.frio = this.frio0 = this.xs = this.x = this.mas = 0; this.cola = []; this.pal = null; this.B = {};
      const L = IDS.filter(k => !TIPO[k].antes && tiene(k) && sirve(k, c)), V = (c.antes || []).filter(k => TIPO[k] && TIPO[k].antes && tiene(k) && sirve(k, c)), pon = (k, tag, mas) => explica((this.B[k] = h(`${tag}.pote.r${TIPO[k].r}`, { 'aria-label': `${di(TIPO[k].n)}: ${di(TIPO[k].q)}`, ...mas }, img(k), h('b'))), k, true);
      this.barras = h('div.gastos', { 'aria-hidden': 'true' }); this.el = L.length ? h('div.bolsillo', {}, L.map(k => pon(k, 'button', { type: 'button', onclick: () => this.usa(k) })), this.barras) : null; this.vent = V.length ? h('div.ventajas', {}, V.map(k => pon(k, 'span', { role: 'img' }))) : null; this.V = V; L.forEach(k => this.cuenta(k));
    }
    cuenta(k) { const b = this.B[k], n = tiene(k); b.lastChild.textContent = n; b.setAttribute('aria-label', `${di(TIPO[k].n)}: ${n}. ${di(TIPO[k].q)}`); }
    gasta(k) { S.n[k] = Math.max(0, tiene(k) - 1); guarda(); this.B[k].classList.add('usado'); if (!TIPO[k].antes) { this.B[k].setAttribute('aria-disabled', 'true'); this.cuenta(k); } }
    marca(k, q, n) { const b = this.B[k]; if (!b) return; b.classList.toggle('activo', q > 0); b.style.setProperty('--q', q); if (TIPO[k].antes) b.lastChild.textContent = q > 0 && n ? n : ''; }
    empieza() {
      for (const k of this.V) { const T = TIPO[k]; if (T.mas) { this.gasta(k); this.mas = T.mas; } }
      /* De la más larga a la más corta. */
      for (const k of ['chivato', 'pitonisa', 'candil']) if (this.V.includes(k)) this.cola.push(...Array(TIPO[k].ve).fill(k));
      if (this.cola.length) { const van = new Set(this.cola); if (this.enseña()) van.forEach(k => this.gasta(k)); else this.cola = []; }
      if (this.V.length) { A.play('lucky'); this.pinta(); }
    }
    usa(k) {
      const T = TIPO[k], b = this.B[k]; if (!this.op.on() || b.classList.contains('usado')) return; A.boot();
      /* La palabra que chiva pasa delante de las que hubiera pendientes. Si no queda ninguna, no se gasta. */
      if (T.ve) { const pal = this.pal; this.cola.unshift(...Array(T.ve).fill(k)); this.pal = null; if (!this.enseña()) { this.cola.splice(0, T.ve); this.pal = pal; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); A.play('repe'); return; } }
      this.gasta(k); A.play('lucky'); A.buzz([15, 30, 25]); this.op.act.play('ole', 1.2); this.op.texto(di('¡{0}!', di(T.n)), ['#fff8ef', '#8fe0ff', '#e3b0ff', '#ffd95e'][T.r]); U.say(`${di(T.n)}. ${di(T.q)}`); const r = b.getBoundingClientRect(); VB.fx.sparks(r.left + r.width / 2, r.top + r.height / 2, 18, '#ffcf3b', 280);
      if (T.frio) { this.frio0 = this.frio += T.frio; this.hielo.push([k, T.frio]); } if (T.x) { this.x = T.x; this.xs = T.s; } this.pinta();
    }
    pinta() {
      this.op.reloj.classList.toggle('helado', this.frio > 0);
      this.barra('frio', this.frio, this.frio0, this.hielo.length ? this.hielo[0][0] : 'abanico', ''); this.barra('x', this.xs, TIPO.duende.s, 'duende', '×' + this.x);
      for (const k in this.B) { const T = TIPO[k]; if (!this.B[k].classList.contains('usado') || !(T.mas || T.ve)) continue; const [v, tot] = T.mas ? [this.mas, T.mas] : [this.cola.filter(x => x === k).length, T.ve]; this.marca(k, v / tot, v); }
    }
    /* La barra de lo que dura un efecto: se va gastando y, al llegar al final, se quita. */
    barra(id, v, tot, k, txt) {
      let b = this.barras.querySelector('.' + id); if (v <= 0) { if (b) b.remove(); return; }
      if (!b) { b = h('div.gasto.' + id, {}, img(k), h('div', {}, h('i')), h('b')); this.barras.append(b); }
      if (b.dataset.k !== k) { b.dataset.k = k; b.firstChild.src = `img/ayudas/${k}.webp`; } b.children[1].firstChild.style.transform = `scaleX(${Math.min(1, v / tot)})`; b.classList.toggle('acaba', v < 3); const n = (txt ? txt + ' · ' : '') + Math.ceil(v) + ' s'; if (b.lastChild.textContent !== n) b.lastChild.textContent = n;
    }
    /* Si se para el reloj con varios, van uno detrás de otro. Cada cuadro. Devuelve true mientras el reloj está parado. */
    paso(dt) { if (!this.frio && !this.xs) return false; const quieto = this.frio > 0; this.frio = Math.max(0, this.frio - dt); if (this.hielo.length && (this.hielo[0][1] -= dt) <= 0) this.hielo.shift(); if (quieto && !this.frio) A.play('start'); this.xs = Math.max(0, this.xs - dt); this.pinta(); return quieto; }
    /* Los puntos de la palabra w. Los multiplicadores no se multiplican entre sí: manda el mayor. */
    puntos(pts, w) { const x = this.xs > 0 ? this.x : 1, q = Math.max(x, this.cola.length && w === this.pal && TIPO[this.cola[0]].doble ? 2 : 1); let m = 0; if (this.mas) { m = 1; this.mas--; } if (q > 1 || m) { this.pinta(); this.extra = [q > 1 && '×' + q, m && '+1'].filter(Boolean).join(' '); } else this.extra = ''; return pts * q + m; }
    /* Se ha formado una palabra: si era la señalada, a por la siguiente. Si era otra, la señal vuelve. */
    buena(w) { if (!this.cola.length) return; if (this.pal === w) { this.cola.shift(); this.pal = null; this.pinta(); } if (this.cola.length) setTimeout(() => { if (this.op.on() && this.cola.length && !this.enseña()) { this.cola = []; this.pinta(); } }, 520); }
    enseña() { const L = this.op.larga(this.pal, TIPO[this.cola[0]].largo); if (!L) return false; this.pal = L[0]; this.op.pista(L[1]); return true; }
    fin() { this.op.reloj.classList.remove('helado'); this.barras.replaceChildren(); if (this.el) this.el.inert = true; }
  }

  /* ---------- se abre uno: el regalo y la clase ---------- */
  /* El que se abre en el nivel n (desde 0), mientras no se haya dado su clase ni superado el nivel. */
  const estreno = n => IDS.find(k => EN[k] === n + 1 && S.tu[k] !== 2 && !pasado(n + 1)) || null;
  /* Antes de la ficha. El regalo se da una sola vez; si se dejó la clase a medias, que al menos quede uno. */
  async function presenta(k) {
    const T = TIPO[k], n = REGALA[T.r]; if (S.tu[k]) { if (!tiene(k)) { mete(k); guarda(); } return; }
    S.tu[k] = S.ab[k] = 1; mete(k, n); guarda(); let fin; const p = new Promise(r => (fin = r)), b = U.ticket(di('Seguir'), () => fin()), el = velo('estreno', di(T.antes ? 'Ventaja nueva' : 'Potenciador nuevo'), h('ul.cartas', {}, carta(k, n)), b); el.cierra = () => fin(); b.focus({ preventScroll: true });
    A.play('level', 3); VB.fx.rain(50); VB.fx.confetti(innerWidth / 2, innerHeight * 0.4, 60, 560); await p; await quita(el);
  }
  /* La clase, ya en la partida y con el reloj parado: hay que usarlo y ver qué hace. Después sigue el nivel.
     op: { el, para(sí), palabra(w) promesa, larga, pista(camino) }. */
  async function clase(k, bol, op) {
    const T = TIPO[k], b = bol.B[k], viva = () => op.el.isConnected; if (!b) return; op.para(true); let g = null, foco = null, ancla = b;
    const situa = () => { if (!viva()) return removeEventListener('resize', situa); if (foco) { const a = op.el.getBoundingClientRect(), r = b.getBoundingClientRect(), z = VB.z || 1; Object.assign(foco.firstChild.style, { left: (r.left - a.left) / z - 7 + 'px', top: (r.top - a.top) / z - 7 + 'px', width: r.width / z + 14 + 'px', height: r.height / z + 14 + 'px' }); } if (g) cuelga(g, ancla, true); };
    const dice = (donde, haz, q = di(T.q)) => { if (g) g.remove(); ancla = donde; g = h('div.globo.clase.r' + T.r, { role: 'status' }, h('b', {}, di(T.n)), q ? h('p', {}, q) : null, haz ? h('p.haz', {}, haz) : null); op.el.append(g); situa(); U.say([di(T.n), q, haz].filter(Boolean).join('. ')); }, calla = () => { if (g) g.remove(); g = null; };
    addEventListener('resize', situa); await wait(T.antes ? 700 : 450); if (!viva()) return;
    if (!T.antes) {
      await new Promise(r => { foco = h('div.foco', {}, h('button', { type: 'button', 'aria-label': `${di('Toca aquí')}: ${di(T.n)}`, onclick: () => { bol.usa(k); if (b.classList.contains('usado')) r(); } })); op.el.append(foco); dice(b, di('Toca aquí')); foco.firstChild.focus({ preventScroll: true }); }); foco.remove(); foco = null; calla(); await wait(500); if (!viva()) return;
    }
    if (!T.frio && !(op.sinTrazo && T.ve)) {
      /* Una palabra marcada en el tablero, y solo vale esa: así se ve el efecto. */
      if (!T.ve) { const L = op.larga(null, 5); if (L) { bol.guia = L[0]; op.pista(L[1]); } } const w = T.ve ? bol.pal : bol.guia;
      if (w) { dice(b, di('Traza {0}', w.toUpperCase()), null); await op.palabra(w, () => { if (g) { g.classList.remove('no'); void g.offsetWidth; g.classList.add('no'); } }); calla(); await wait(900); }
    }
    if (!viva()) return; calla(); S.tu[k] = 2; guarda(); op.para(false); op.sigue();
    if (T.frio) { dice(op.reloj, null, di('El reloj está parado hasta que se gaste la barra.')); await wait(2600); calla(); }
    else if (op.sinTrazo && T.ve) { dice(b, null); await wait(2600); calla(); }
    removeEventListener('resize', situa);
  }
  VB.ayudas = { regala, EN, abierto, estreno, presenta, clase, probs, TIPO, IDS, PINATA, CAL, NIVELES, S, da, abre, mision, nivel, nuevas, pendientes, recoge, hoja, saluda, rompe, entrega, boton, pantalla, mochila, Bolsillo, img };
  /* Quien estrena esto con las misiones de hoy ya hechas también se lleva la suya. */
  VB.temporada.repasa();
}
