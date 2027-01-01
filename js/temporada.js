/* Temporadas: seis al año, de dos meses, por la fecha del móvil. Jugar da chispas; las chispas llenan la senda de premios.
   Los premios de una temporada vuelven cuando vuelve la temporada. */
{
  const { h, di, store, rng, hash } = VB, U = VB.ui, A = VB.audio, P = VB.premios;
  const HITOS = [50, 130, 250, 400], MISION = 10;
  const T = [
    { id: 'invierno', n: 'Luces de invierno', m: 11, c: '#2f7fd4', c2: '#8fdcff', aire: 'copos', da: ['conf:copos', 'marco:copos', 'azul:hielo', 'acc:gorro'] },
    { id: 'carnaval', n: 'Carnaval', m: 1, c: '#8a2be0', c2: '#ff7ad0', aire: 'serpentinas', da: ['conf:serpentinas', 'marco:serpentina', 'azul:carnaval', 'acc:antifaz'] },
    { id: 'primavera', n: 'Feria de primavera', m: 3, c: '#e0457e', c2: '#ffc2dc', aire: 'petalos', da: ['conf:petalos', 'marco:rosas', 'azul:rosa', 'acc:flores'] },
    { id: 'sanjuan', n: 'Noche de San Juan', m: 5, c: '#d8401a', c2: '#ffc23a', aire: 'chispas', da: ['conf:chispas', 'marco:hoguera', 'azul:fuego', 'acc:estrellas'] },
    { id: 'vendimia', n: 'La vendimia', m: 7, c: '#7a2a9a', c2: '#d9a0f0', aire: 'uvas', da: ['conf:uvas', 'marco:racimo', 'azul:uva', 'acc:paja'] },
    { id: 'castanada', n: 'La castañada', m: 9, c: '#b0521a', c2: '#ffc26a', aire: 'hojas', da: ['conf:hojas', 'marco:castana', 'azul:otono', 'acc:hojas'] }
  ];
  /* Las cuentas en días completos y con Date.UTC, para que el cambio de hora no quite ni ponga uno. */
  const dia = (d = new Date()) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
  function hoy(d = new Date()) { const k = Math.floor(((d.getMonth() + 1) % 12) / 2), t = T[k], y = d.getFullYear() - (d.getMonth() === 0 ? 1 : 0), fin = Date.UTC(y, t.m + 2, 1) / 864e5; return { ...t, clave: t.id + '-' + y, quedan: fin - dia(d) }; }
  /* Tres misiones al día, las mismas para todo el mundo. k: qué se cuenta. */
  const MIS = [['words', 30, 'Encuentra {0} palabras'], ['largas', 4, 'Encuentra {0} palabras de cinco letras o más'], ['rounds', 3, 'Juega {0} rondas'], ['uni', 6, 'Encuentra {0} palabras únicas'], ['esp', 2, 'Juega {0} rondas especiales'], ['pts', 60, 'Suma {0} puntos'], ['faros', 2, 'Enciende {0} farolillos del camino'], ['wins', 1, 'Gana una fiesta'], ['retos', 1, 'Haz el reto del día']];
  /* Las rondas especiales no se piden a quien aún no ha abierto ningún modo en el camino. */
  const especial = () => ((store.get('camino', {}) || {}).f || [])[9] > 0;
  function lee() {
    const t = hoy(), s = store.get('temporada', {}); if (s.clave !== t.clave) Object.assign(s, { clave: t.clave, p: 0, dados: 0 }); const d = dia(); if (s.dia !== d) { s.dia = d; s.mis = rng(hash('mision' + d)).shuffle(MIS.map((_, i) => i)).filter(i => MIS[i][0] !== 'esp' || especial()).slice(0, 3).map(i => ({ i, n: 0 })); }
    return [t, s];
  }
  const escribe = s => store.set('temporada', s);
  function chispas(n) { if (!n) return; const [t, s] = lee(); s.p += n; while (s.dados < HITOS.length && s.p >= HITOS[s.dados]) P.da(t.da[s.dados++]); escribe(s); }
  /* Llega todo lo que se apunta en las estadísticas. */
  function suma(e) {
    const [, s] = lee(); let g = (e.rounds || 0) * 2, algo = false; for (const m of s.mis) { const [k, meta] = MIS[m.i]; if (m.n >= meta || !e[k]) continue; m.n = Math.min(meta, m.n + e[k]); algo = true; if (m.n >= meta) g += MISION; } if (algo) escribe(s); chispas(g); if (algo) repasa();
  }
  /* Las tres misiones hechas dan una piñata, una vez al día. */
  function repasa() { const [, s] = lee(); if (VB.ayudas && s.mis.every(m => m.n >= MIS[m.i][1])) VB.ayudas.mision(s.dia); }
  T.forEach(t => t.da.forEach((id, i) => P.origen(id, () => di('{0}: {1} chispas', di(t.n), HITOS[i]))));
  const puntos = () => lee()[1].p, tramo = p => { const i = HITOS.findIndex(x => p < x); return i < 0 ? null : { i, de: i ? HITOS[i - 1] : 0, a: HITOS[i] }; };
  const textoMis = m => di(MIS[m.i][2], MIS[m.i][1]), queda = t => di(t.quedan === 1 ? 'Último día' : 'Quedan {0} días', t.quedan);

  /* Franja de la portada. */
  function franja(go) {
    const [t, s] = lee(), q = tramo(s.p), yo = VB.screens.me, id = q ? t.da[q.i] : t.da[3], [tp, k] = id.split(':');
    return h('button.franja', { type: 'button', style: { '--c': t.c, '--c2': t.c2 }, onclick: U.tap(go) }, h('span.pre', { 'aria-hidden': 'true' }, P.vista(tp, k, 40, yo)), h('span.tx', {}, h('b', {}, di(t.n)), h('span.barra', {}, h('i', { style: { transform: `scaleX(${q ? (s.p - q.de) / (q.a - q.de) : 1})` } }))), h('small', {}, queda(t)));
  }
  /* Tarjeta del final de partida: chispas ganadas desde la foto. */
  function cierre(antes) {
    const [t, s] = lee(), b = s.p, a = Math.min(antes, b); if (b <= a) return null; const q = tramo(a) || { de: HITOS[3], a: HITOS[3], fin: 1 }, bar = h('i'), num = h('b', {}), pon = v => { const z = tramo(v) || { de: 0, a: 1, fin: 1 }; bar.style.transform = `scaleX(${z.fin ? 1 : (v - z.de) / (z.a - z.de)})`; num.textContent = z.fin ? Math.round(v) : `${Math.round(v)}/${z.a}`; };
    const e = h('li.logro.chispas', { style: { '--c': t.c, '--c2': t.c2 } }, h('div.medalla', {}, h('img.med', { src: 'img/logros/log_3.webp', alt: '' }), h('img.ico', { src: 'img/logros/lg_regalo.webp', alt: '' })), h('div.dice', {}, h('div.cab', {}, h('b', {}, di(t.n)), h('em', {}, '+' + (b - a))), h('small', {}, di('Chispas de la temporada')), h('div.hito', {}, h('div.barra', {}, bar), num), b - a < 5 ? null : VB.anuncios.boton('chispas', di('Duplicar'), async () => { chispas(b - a); e.querySelector('em').textContent = '+' + 2 * (b - a); A.play('level', 2); const c = puntos(), t0 = performance.now(); for (let k = 0; k < 1 && e.isConnected;) { k = Math.min(1, (performance.now() - t0) / 650); pon(VB.lerp(b, c, VB.ease.io(k))); await new Promise(requestAnimationFrame); } })));  pon(a); e.llena = async () => { const t0 = performance.now(); for (let k = 0; k < 1 && e.isConnected;) { k = Math.min(1, (performance.now() - t0) / 650); pon(VB.lerp(a, b, VB.ease.io(k))); await new Promise(requestAnimationFrame); } pon(b); }; return e;
  }

  /* Pantalla de la temporada. */
  function pantalla(volver) {
    const [t, s] = lee(), { fija, top } = VB.screens.piezas, yo = VB.screens.me, fin = HITOS[3], paso = i => (i ? HITOS[i - 1] : 0), lleno = i => VB.clamp((s.p - paso(i)) / (HITOS[i] - paso(i)), 0, 1);
    const senda = h('ol.senda', {}, t.da.map((id, i) => { const [tp, k] = id.split(':'), ya = P.tengo(tp, k), puesto = () => yo[tp] === k; const li = h('li' + (ya ? '.ya' : ''), {}, h('div.tubo', { 'aria-hidden': 'true' }, h('i', { style: { transform: `scaleY(${lleno(i)})` } })), h('div.obj', {}, P.vista(tp, k, 74, yo)), h('div.que', {}, h('b', {}, P.nombre(tp, k)), ya ? null : h('small', {}, di('{0} chispas', HITOS[i]))), ya ? h('button.pon', { type: 'button', 'aria-pressed': String(puesto()), onclick: U.tap(() => { yo[tp] = puesto() ? P.SERIE[tp][0] : k; VB.screens.guarda(); P.aplica(yo); pantalla(volver); }) }, di(puesto() ? 'Puesto' : 'Poner')) : h('img.cierra', { src: 'img/logros/lg_candado.webp', alt: di('Sin conseguir') })); return li; }));
    U.show(() => fija('temporada', top(di('Temporada'), volver), [
      h('div.cartel', { style: { '--c': t.c, '--c2': t.c2 } }, h('h2', {}, di(t.n)), h('p', {}, queda(t)), h('div.cuenta', {}, h('b', {}, s.p), h('span', {}, s.p >= fin ? di('chispas. Senda completa') : di('chispas de {0}', fin)))),
      h('section', {}, h('h2', {}, di('Misiones de hoy')), h('ul.mision', {}, s.mis.map(m => { const meta = MIS[m.i][1], ok = m.n >= meta; return h('li' + (ok ? '.ok' : ''), {}, h('span', {}, textoMis(m)), h('b', {}, ok ? '✓' : '+' + MISION), h('div.barra', {}, h('i', { style: { transform: `scaleX(${m.n / meta})` } })), h('small', {}, `${m.n}/${meta}`)); })), h('p.aviso2', {}, VB.ayudas.img('p_barro'), di('Haz las tres y te llevas una piñata de barro.')), h('p.small', {}, di('Cada ronda da 2 chispas; en el camino, cada farolillo nuevo da 1 y cada chorizo, 3.'))),
      h('section', {}, h('h2', {}, di('Senda de premios')), senda)
    ], U.ticket(di('Listo'), volver)), { scene: 'home', quick: !!document.querySelector('.temporada') });
  }
  VB.temporada = { T, HITOS, hoy, suma, repasa, chispas, puntos, franja, cierre, pantalla };
}
