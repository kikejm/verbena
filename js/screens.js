/* Pantallas y flujo: portada, avatar, práctica, programa, sala, recuento, podio y reto del día. */
{
  const { h, wait, store, rng, hash, di } = VB, U = VB.ui, A = VB.audio, C = VB.cast, P = VB.premios, LG = VB.logros, { MODES, LEVELS, TILE } = VB.rules, KEYS = Object.keys(MODES);
  const me = Object.assign({ name: '', char: P.SERIE.char[Math.floor(Math.random() * 8)], acc: 'nada', marco: '', azul: '', conf: '', ready: false }, store.get('yo', {})); if (!me.uid) { me.uid = Math.random().toString(36).slice(2, 12); store.set('yo', me); } if (!P.tengo('char', me.char)) me.char = 'churri'; if (!P.tengo('acc', me.acc)) me.acc = 'nada'; P.aplica(me);
  /* Tiempos que se pueden elegir por ronda, en segundos. */
  const DUR = [60, 90, 120, 150, 180, 240, 300];
  const cfg = Object.assign({ n: 3, level: 'media', dur: 90, size: 16, plan: ['plaza', 'tombola', 'plaza'] }, store.get('cfg', {})); cfg.plan = cfg.plan.filter(m => MODES[m]); if (!cfg.plan.length || cfg.plan.length > 5) cfg.plan = ['plaza', 'tombola', 'plaza']; if (!VB.rules.LEVELS[cfg.level]) cfg.level = 'media'; if (cfg.vel !== 2) cfg.vel = 1; cfg.tramp = !!cfg.tramp; if (!VB.board.SIZES.includes(cfg.size)) cfg.size = 16; if (!DUR.includes(cfg.dur)) cfg.dur = 90; delete cfg.dens; delete cfg.esc;
  const stats = LG.stats, save = () => { store.set('yo', me); store.set('cfg', cfg); LG.guarda(); };
  const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
  const top = (title, back, ...r) => h('header.top', {}, back ? U.icon('back', di('Volver'), back, 'volver') : h('i'), h('h1', {}, title), r.length ? r : h('i'));
  /* Pantallas con botón principal: el contenido se desplaza y el botón se queda siempre a la vista. */
  const fija = (cls, head, body, foot) => h(`main.screen.${cls}.fija`, {}, head, h('div.rollo', {}, body), h('div.pie', {}, foot));
  /* El reto de cada idioma es otro tablero; el español conserva su nombre de siempre. */
  const reto = day => 'reto.' + day + (VB.idioma.cur === 'es' ? '' : '.' + VB.idioma.cur);
  /* Lo que ya se tiene antes de empezar, para enseñar al final lo que ha crecido. */
  const foto = () => ({ foto: LG.foto(), chis: VB.temporada.puntos() });
  /* Colores sin repetir: cada cual conserva el suyo si está libre. */
  function paint(ps) { const used = new Set(), all = C.IDS.map(i => C.CAST[i].color); for (const p of ps) { let c = C.CAST[p.char].color; if (used.has(c)) c = all.find(x => !used.has(x)); used.add(c); p.color = c; } return ps; }

  /* ---------- portada ---------- */
  function home() {
    A.music('home', 2); const saved = store.get('fiesta', null), day = today(), R = rng(hash(day)), two = R.shuffle(P.abiertos('char').filter(i => i !== me.char)).slice(0, 2), w = Math.min(VB.hor ? VB.W * 0.5 : VB.W, VB.ap ? 540 : 460), H = VB.H, big = Math.min(w * 0.42, H * (VB.hor ? 0.27 : H < 620 ? 0.13 : H < 720 ? 0.15 : 0.21)), sm = big * 0.78;
    const mine = C.avatar(me.char, me.acc, big, big * 1.25, 'dance'), l = C.avatar(two[0], 'nada', sm, sm * 1.25, 'dance'), r = C.avatar(two[1], 'nada', sm, sm * 1.25, 'dance'); r.actor.t += 0.56; l.actor.t += 0.28; const poke = c => c.addEventListener('pointerdown', () => { A.boot(); A.play('ole', Math.floor(Math.random() * 5)); c.actor.play('ole', 1.5); VB.scene.gust(0.5); const b = c.getBoundingClientRect(); VB.fx.confetti(b.left + b.width / 2, b.top + b.height * 0.3, 14, 300); }); [mine, l, r].forEach(poke);
    const niv = VB.camino.actual(), pueblo = VB.camino.ZONAS[niv === null ? VB.camino.pueblo() : Math.floor(niv / VB.camino.POR)]; VB.scene.epoca(VB.temporada.hoy().aire);
    return U.show(() => h('main.screen.home', {}, VB.ayudas.boton(), VB.dias.marca(() => first(() => daily(home))), h('button.entrenar', { type: 'button', 'aria-label': di('Entrenamiento'), onclick: U.tap(() => first(() => VB.calma.entra(home))) }, h('span.cal', {}, h('img', { src: 'img/logros/lg_unicas.webp', alt: '', draggable: 'false' }))), h('div.logo', {}, h('h1', { 'aria-label': 'Verbena' }, pic('rotulo_a'), pic('rotulo_b')), h('p', {}, di('La fiesta de las palabras'))), h('div.stage', {}, l, mine, r),
      h('nav', {}, VB.temporada.franja(() => VB.temporada.pantalla(home)), saved ? U.ticket(di('Seguir la fiesta'), () => resume(saved), { cls: 'blue', sub: di('Ronda {0} de {1}', saved.i + 1, saved.plan.length) }) : null,
        U.ticket(di('El camino'), () => first(VB.camino.mapa), { sub: niv === null ? di(pueblo.n) : di('Nivel {0}. {1}', niv + 1, di(pueblo.n)) }),
        h('div.two', {}, U.plain(di('En línea'), () => first(enLinea), 'enlinea'), U.plain(di('Sin conexión'), () => first(sinConexion))),
        h('div.row', {}, U.icon('help', di('Cómo se juega'), () => learn(home)), h('button.me', { type: 'button', onclick: U.tap(() => first(() => LG.perfil(home))), 'aria-label': di('Tu perfil') }, P.cara(me, 40), h('span', {}, me.name || di('Tu perfil'))), U.icon('gear', di('Ajustes'), settings)))), { scene: 'home' }).then(el => { VB.app.pinta(); VB.nube.portada(); VB.amigos.portada(); VB.ayudas.saluda(); VB.app.invita(); nombra(); return el; });
  }
  /* Los dos botones redondos de la derecha dicen su nombre al llegar a la portada y al volver al juego: sale de detrás del icono, se deja leer y se esconde en él.
     Si hay una hoja delante (el regalo del día, un aviso), espera a que se cierre. */
  let turno = 0;
  async function nombra() {
    const yo = ++turno, el = document.querySelector('.home'); if (!el) return; const sigue = () => yo === turno && el.isConnected && !document.hidden;
    el.querySelectorAll('.nombre').forEach(n => n.remove()); await VB.carga.abierta; await VB.wait(800); while (sigue() && document.querySelector('.veil')) await VB.wait(250); if (!sigue()) return;
    const L = [['.delreto', 'Reto del día'], ['.entrenar', 'Entrenamiento']].map(([q, t]) => { const n = h('span.nombre', { 'aria-hidden': 'true' }, h('span', {}, di(t))); el.querySelector(q).append(n); return n; });
    await VB.wait(3400); L.forEach(n => n.remove());
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) nombra(); });
  /* Tarjetas grandes para elegir cómo se juega. */
  const opcion = (img, t, sub, f) => h('button.opcion', { type: 'button', onclick: U.tap(f) }, h('img', { src: `img/logros/lg_${img}.webp`, alt: '', draggable: 'false' }), h('span', {}, h('b', {}, t), h('small', {}, sub)));
  const menu = (t, ops, nota) => U.show(() => h('main.screen.menu', {}, top(t, home), h('div.opciones', {}, ops), nota ? h('p.small.claro', {}, nota) : null, h('div.peek', {}, P.abiertos('char').filter(i => i !== me.char).slice(0, 3).concat(me.char).map(i => C.avatar(i, i === me.char ? me.acc : 'nada', 72, 90, 'dance')))), { scene: 'home' });
  function sinConexion() {
    const dd = store.get(reto(today()), null);
    return menu(di('Sin conexión'), [opcion('victorias', di('Contra la peña'), di('Una fiesta con rivales que lleva el juego'), setup), opcion('movil', di('Pasar el móvil'), di('Todos con el mismo móvil, por turnos'), passSetup), opcion('retos', di('Reto del día'), dd ? (VB.dias.racha() > 1 ? di('Hoy: {0} puntos, racha de {1}', dd.s, VB.dias.racha()) : di('Hoy: {0} puntos', dd.s)) : di('Un tablero para todo el mundo'), daily), opcion('unicas', di('Entrenamiento'), VB.calma.resumen(), () => VB.calma.entra(sinConexion))]);
  }
  function enLinea() { return menu(di('En línea'), [opcion('rapida', di('Partida rápida'), di('Con quien esté buscando partida ahora mismo'), rapida), opcion('gente', di('Sala de amigos'), di('Abre una sala o entra con un código'), lobbyDoor), ...(VB.amigos.hay() ? [opcion('gente', di('Amigos'), di('Añádelos, mira sus marcas e invítalos'), () => VB.amigos.pantalla(enLinea))] : [])], di('Hace falta internet. Se juega con palabras en: {0}', VB.idioma.IDIOMAS[VB.idioma.cur].n)); }
  /* La primera vez: elegir personaje y una práctica corta. */
  function first(go) { if (me.ready) return go(); dress(() => { if (!me.ready) return home(); go(); }, true); }
  function settings() {
    const s = U.sheet(di('Ajustes'), h('button.lengua', { type: 'button', onclick: U.tap(() => lenguas(s)) }, h('span', {}, di('Idioma')), h('b', {}, VB.idioma.IDIOMAS[VB.idioma.cur].n)), VB.nube.fila(), U.toggles(), VB.app.interruptor(), VB.anuncios.ajuste(), VB.app.ajustes(), U.ticket(di('Listo'), () => s.end()));
  }
  /* Cambia los textos y las palabras del juego. */
  function lenguas(padre) {
    const s = U.sheet(di('Idioma'), h('p.small', {}, di('Cambia los textos y las palabras que valen.')), h('div.lenguas', {}, Object.entries(VB.idioma.IDIOMAS).map(([k, v]) => h('button', { type: 'button', lang: k, 'aria-pressed': String(k === VB.idioma.cur), onclick: U.tap(async () => {
      if (k === VB.idioma.cur) return s.end(); try { await VB.dict.use(k); await VB.idioma.elige(k); } catch { return U.toast(di('No se ha podido cargar. Mira la conexión y prueba otra vez.')); } s.end(); padre.end(); home();
    }) }, v.n))));
  }

  /* ---------- vestidor: personaje, complemento, marco, azulejos y confeti ---------- */
  const TIPOS = { char: 'Personaje', acc: 'Complemento', marco: 'Marco', azul: 'Azulejos', conf: 'Confeti' };
  function dress(back, isFirst) {
    const el0 = { char: me.char, acc: me.acc, marco: me.marco, azul: me.azul, conf: me.conf }; let t = isFirst ? 'acc' : 'char', ver = null; const w = Math.min(VB.W * 0.5, VB.H * (VB.hor ? 0.34 : VB.H < 700 ? 0.2 : 0.25), 270), cv = C.avatar(el0.char, el0.acc, w, w * 1.2, 'dance'), nm = h('h2.who'), bio = h('p.bio'), inp = h('input', { id: 'nombre', maxlength: 14, placeholder: di('Tu nombre'), value: me.name, autocomplete: 'off', 'aria-label': di('Tu nombre'), enterkeyhint: 'done' }); inp.addEventListener('keydown', e => e.key === 'Enter' && inp.blur());
    const disc = h('div.disc'), caja = h('div.on'), rej = h('div.accs', { role: 'radiogroup' }), tabs = h('div.pestañas', { role: 'tablist' }), pista = h('p.pista'), suyos = P.abiertos('char');
    /* Muestra en grande de lo que se está mirando, se tenga o no. */
    const pose = () => {
      const q = { ...el0, ...(ver || {}) }, c = C.CAST[q.char]; disc.style.setProperty('--c', c.color); cv.actor.id = q.char; cv.actor.acc = q.acc; nm.textContent = t === 'char' || t === 'acc' ? c.name : P.nombre(t, q[t]); bio.textContent = t === 'char' ? di(c.bio) : t === 'acc' ? P.nombre('acc', q.acc) : '';
      if (t === 'marco') { const f = P.cara(q, Math.round(w * 0.86), 'happy'); f.style.width = f.style.height = Math.round(w * 0.86) + 'px'; f.style.setProperty('--c', c.color); caja.replaceChildren(h('div.gran', { style: { height: w * 1.2 + 'px' } }, f)); }
      else if (t === 'azul') { const L = [...VB.idioma.IDIOMAS[VB.idioma.cur].practica[1]].slice(0, 4), D = VB.dpr, S = w * 0.62, k = h('canvas', { style: { width: S * 2 + 'px', height: S * 2 + 'px' } }), g = k.getContext('2d'); k.width = k.height = Math.round(S * 2 * D); g.setTransform(D, 0, 0, D, 0, 0); L.forEach((l, i) => { g.save(); g.translate(S * (0.5 + i % 2), S * (0.5 + (i >> 1))); VB.art.muestra(g, q.azul, S * 0.95, D, l); g.restore(); }); caja.replaceChildren(k); }
      else if (!cv.isConnected || caja.firstChild !== disc) caja.replaceChildren(disc, cv);
    };
    const lanza = () => { VB.fx.usa((ver || el0).conf); const b = caja.getBoundingClientRect(); VB.fx.confetti(b.left + b.width / 2, b.top + b.height * 0.4, 44, 460); setTimeout(() => VB.fx.usa(el0.conf), 60); };
    const elige = k => { const id = t + ':' + k, ya = P.tengo(t, k); ver = ya ? null : { [t]: k, conf: t === 'conf' ? k : el0.conf }; if (ya) { el0[t] = k; pista.textContent = ''; } else pista.replaceChildren(h('b', {}, P.nombre(t, k)), ' ', P.pista(id)); pose(); if (t === 'conf') lanza(); cv.actor.play(ya ? 'happy' : 'think', 1); marca(); };
    const marca = () => [...rej.children].forEach(b => b.setAttribute('aria-checked', String(b.dataset.k === String(el0[t])))), llena = () => {
      ver = null; pista.textContent = ''; rej.setAttribute('aria-label', di(TIPOS[t])); rej.className = 'accs t-' + t; const px = t === 'char' || t === 'acc' ? 62 : 64; rej.replaceChildren(...(isFirst ? P.SERIE[t] : P.lista(t)).map(k => { const ya = P.tengo(t, k); return h('button' + (ya ? '' : '.falta'), { type: 'button', role: 'radio', 'data-k': k, 'aria-label': P.nombre(t, k) + (ya ? '' : '. ' + di('Sin conseguir')), onclick: U.tap(() => elige(k)) }, t === 'conf' && !k ? confDe(px) : t === 'marco' && !k ? P.vista('marco', '', px, { ...me, ...el0 }) : P.vista(t, k, px, { ...me, ...el0 }), ya ? null : h('img.cierra', { src: 'img/logros/lg_candado.webp', alt: '' })); }));
      [...tabs.children].forEach(b => b.setAttribute('aria-selected', String(b.dataset.t === t))); marca(); pose();
    };
    const confDe = px => { const D = VB.dpr, k = h('canvas', { style: { width: px + 'px', height: px + 'px' } }), g = k.getContext('2d'), Q = rng(9); k.width = k.height = px * D; g.scale(D, D); g.translate(px / 2, px / 2); for (let i = 0; i < 13; i++) { const a = i * 2.4, q = Math.sqrt(i / 13) * px * 0.42; g.save(); g.translate(Math.cos(a) * q, Math.sin(a) * q); g.rotate(Q() * 6); VB.fx.forma(g, '', px * 0.15, i); g.restore(); } return k; };
    const move = d => { const i = suyos.indexOf(el0.char); el0.char = suyos[(i + d + suyos.length) % suyos.length]; ver = null; cv.classList.remove('l', 'r'); void cv.offsetWidth; cv.classList.add(d > 0 ? 'r' : 'l'); cv.actor.play('ole', 1.1); if (isFirst) llena(); else { pose(); marca(); } };
    let sx = null; const flecha = d => U.icon(d < 0 ? 'left' : 'right', di(d < 0 ? 'Personaje anterior' : 'Personaje siguiente'), () => move(d)), stage = h('div.wear', { onpointerdown: e => { sx = e.clientX; }, onpointerup: e => { if (sx !== null && Math.abs(e.clientX - sx) > 34) move(e.clientX < sx ? 1 : -1); sx = null; } }, flecha(-1), caja, flecha(1));
    if (!isFirst) tabs.append(...Object.keys(TIPOS).map(k => h('button', { type: 'button', role: 'tab', 'data-t': k, onclick: U.tap(() => { t = k; llena(); }) }, di(TIPOS[k])))); llena();
    const ok = () => { Object.assign(me, el0); me.name = VB.net.clean(inp.value) || C.CAST[me.char].name; const was = me.ready; me.ready = true; save(); P.aplica(me); isFirst && !was ? learn(back) : back(); };
    U.show(() => fija('dress', top(di('Tu personaje'), back), [stage, h('div.quien', {}, nm, bio), isFirst ? null : tabs, rej, pista, h('label.name', { for: 'nombre' }, inp)], U.ticket(di(isFirst ? 'A la verbena' : 'Guardar'), ok)), { scene: 'home' });
  }

  /* ---------- práctica: un tablero preparado y una mano que enseña el trazo ---------- */
  async function learn(back) {
    await dicc(VB.idioma.cur); const [cua, voz] = VB.idioma.IDIOMAS[VB.idioma.cur].practica, L = [...cua], P = [4, 1, 5, 6, 10, 9].slice(0, voz.length), tip = h('p.tip', {}, di('Arrastra el dedo por las letras vecinas y suéltalo al acabar.')), hand = h('div.hand', { 'aria-hidden': 'true' }), cv = h('canvas.board'), C0 = C.avatar(me.char, me.acc, 104, 128, 'wave'); let step = 0, view, stop = false;
    const goal = h('h2.goal', {}, di('Forma {0}', voz.toUpperCase())), end = () => { stop = true; view && view.kill(); back(); };
    U.show(() => h('main.screen.learn', {}, top(di('Cómo se juega'), end), h('div.teach', {}, C0, h('div.say', {}, goal, tip)), h('div.wrap', {}, cv, hand), U.plain(di('Saltar la práctica'), end)), { scene: 'plaza' }).then(async el => {
      view = new VB.BoardView(cv, { word: async p => {
        const w = p.map(i => L[i]).join(''), ok = w.length > 2 && VB.dict.has(w); if (!ok) { view.mark(p, 'bad', 0.4); view.say('bad'); A.play('bad'); C0.actor.play('think', 1); return; } view.mark(p, 'good', 0.5); view.say('good'); A.play('good', w.length, 1); const [x, y] = view.abs(p[p.length >> 1]); VB.fx.confetti(x, y, 26); C0.actor.play('ole', 1.4); step++; stop = true; hand.remove();
        if (step === 1) { goal.textContent = di('¡Olé! Más largas, más puntos'); tip.textContent = di('Tres letras valen un punto y cada letra de más, otro. Prueba con otra que veas.'); }
        else if (step === 2) { goal.textContent = di('Busca las que nadie ve'); tip.textContent = di('Si eres la única persona que encuentra una palabra, sus puntos se doblan. Una más y listo.'); }
        else { goal.textContent = di('Ya sabes'); tip.textContent = di('Mantén el dedo puesto hasta la última letra: la palabra cuenta al soltarlo.'); view.locked = true; el.querySelector('.plain').replaceWith(U.ticket(di('A jugar'), end)); }
      } }); view.set(L); view.locked = false; await wait(900);
      while (!stop && el.isConnected) { for (let k = 0; k < P.length && !stop; k++) { if (view.live || view.path.length) { hand.style.opacity = 0; await wait(500); k = -1; continue; } const q = view.pos(P[k]); hand.style.opacity = 1; hand.style.transform = `translate(${q[0]}px,${q[1]}px)`; view.T[P[k]].s.kick(2.6); await wait(k ? 330 : 620); } hand.style.opacity = 0; await wait(900); }
      if (!el.isConnected) view.kill();
    });
  }

  /* ---------- programa de fiestas ---------- */
  const EMB = { plaza: '#ff7d5c', traca: '#0c6670', banderines: '#1c8f9a', tombola: '#e0263a', apagon: '#7a3aa8', puente: '#b4642c', tranvia: '#d8861c', caretas: '#e0337a', fuego: '#c8321e', espejo: '#2f6ab8' };
  const pic = (k, cls = '') => h('img' + cls, { src: `img/ui/${k}.webp`, alt: '', draggable: 'false' }), emblem = m => h('span.emb', {}, pic('ico_' + m));
  function program(list, only, libre) {
    const box = h('div.program', {}), draw = () => { const L = list(); box.replaceChildren(h('div.line', {}, h('p', {}, di('Cuántas rondas')), h('div.step', {}, U.icon('minus', di('Quitar una ronda'), () => { if (L.length > 1) L.pop(); save(); draw(); }), h('b', { 'aria-label': di('Rondas') }, L.length), U.icon('plus', di('Añadir una ronda'), () => { if (L.length < 5) L.push('plaza'); save(); draw(); }))), h('ol', {}, L.map((m, i) => h('li', {}, h('button', { type: 'button', onclick: U.tap(() => choose(m, k => { L[i] = k; save(); draw(); }, only, libre)), 'aria-label': di('Ronda {0}: {1}. Cambiar', i + 1, di(MODES[m].name)) }, emblem(m), h('span', {}, h('b', {}, di(MODES[m].name)), h('small', {}, di(MODES[m].sub))), h('em', {}, di('Cambiar'))))))); };
    draw(); return box;
  }
  const inter = (t, on, f) => { const b = h('button.switch', { type: 'button', role: 'switch', 'aria-checked': String(on), onclick: U.tap(() => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); f(v); }) }, h('span', {}, t), h('i')); return b; };
  /* Escenario de cada ronda: primero el último pueblo abierto en el camino y luego otros ya abiertos, sin repetir hasta agotarlos. */
  const lugares = plan => { const ab = VB.camino.abiertas(), ult = ab[ab.length - 1], R = rng((Math.random() * 1e9) | 0); let q = R.shuffle(ab.slice(0, -1)); return plan.map((m, i) => { if (!i) return ult; if (!q.length) q = R.shuffle(ab.slice()); return q.shift(); }); };
  /* Los tres ajustes de la partida: tamaño, tiempo por tramos y bromas (si hay contra quién). Las palabras que esconde cada tablero las pone el azar. */
  const tiempo = s => { const m = Math.floor(s / 60), r = s % 60; return r ? di('{0} min {1} s', m, r) : di('{0} min', m); };
  function reloj() { return tramos(di('Tiempo por ronda'), DUR, cfg.dur, tiempo, v => { cfg.dur = v; save(); }); }
  /* Barra con paradas: se arrastra el farolillo de una a otra. */
  function tramos(txt, V, ahora, dice, f) {
    const N = V.length - 1, val = h('output', {}, dice(ahora)), marcas = h('div.marcas', { 'aria-hidden': 'true' }, V.map(() => h('i'))), r = h('input', { type: 'range', min: 0, max: N, step: 1, 'aria-label': txt }), w = h('div.tramos', {}, marcas, r);
    const pon = () => { const i = Number(r.value); w.style.setProperty('--p', i / N); val.textContent = dice(V[i]); r.setAttribute('aria-valuetext', val.textContent); [...marcas.children].forEach((m, k) => m.classList.toggle('on', k <= i)); };
    r.value = Math.max(0, V.indexOf(ahora)); pon(); let ult = r.value; r.addEventListener('input', () => { if (r.value === ult) return; ult = r.value; pon(); A.play('letter', 1 + Number(ult)); A.buzz(12); f(V[ult]); });
    return [h('div.line.mide', {}, h('label.lab', {}, txt), val), w];
  }
  const partida = (rivales, bromas = true) => h('section.partida', {}, h('h2', {}, di('La partida')), h('label.lab', {}, di('Tamaño del tablero')), U.pick('tam', di('Tamaño del tablero'), [[16, '4×4'], [25, '5×5'], [36, '6×6']], cfg.size, v => { cfg.size = v; save(); }), reloj(), !rivales ? null : bromas ? inter(di('Bromas'), cfg.tramp, v => { cfg.tramp = v; save(); }) : h('p.switch.cerrado', {}, h('span', {}, di('Bromas'), h('small', {}, di('Se abren en el nivel {0} del camino.', VB.camino.BROMA + 1))), pic('../logros/lg_candado', '.candado')));
  /* Las rondas van en una línea; al tocarla se abre el programa. */
  function rondas(list, only, libre) {
    const fila = h('span.fila'), n = h('b'), b = h('button.rondas', { type: 'button' }, h('span.tx', {}, n, h('small', {}, di('Cambiar'))), fila), pon = () => { const L = list(); n.textContent = di(L.length === 1 ? '{0} ronda' : '{0} rondas', L.length); fila.replaceChildren(...L.map(m => emblem(m))); b.setAttribute('aria-label', n.textContent + ': ' + L.map(m => di(MODES[m].name)).join(', ') + '. ' + di('Cambiar')); };
    b.onclick = U.tap(async () => { const s = U.sheet(di('Rondas'), program(list, only, libre), U.ticket(di('Listo'), () => s.end())); await s.p; pon(); }); pon(); return b;
  }
  /* Los modos sin abrir en el camino salen con candado. */
  function choose(cur, f, only = KEYS, libre = () => true) { const s = U.sheet(di('Elige la ronda'), h('div.modes', {}, only.map(m => { const ab = libre(m); return h('button' + (ab ? '' : '.cerrado'), { type: 'button', 'aria-pressed': String(m === cur), 'aria-disabled': ab ? null : 'true', onclick: ab ? U.tap(() => { s.end(); f(m); }) : null }, emblem(m), h('span', {}, h('b', {}, di(MODES[m].name)), h('small', {}, ab ? di(MODES[m].how[1]) : di('Se abre al acabar {0}', di(VB.camino.trasDe(m).n)))), ab ? null : pic('../logros/lg_candado', '.candado')); }))); }
  function crew(n) { const R = rng(hash(me.char + n)), ids = P.SERIE.char.filter(i => i !== me.char), accs = P.SERIE.acc; return R.shuffle(ids).slice(0, n).map((c, i) => ({ id: 'bot' + i, kind: 'bot', name: C.CAST[c].name, char: c, acc: R() < 0.6 ? accs[1 + R.int(accs.length - 1)] : 'nada' })); }

  function setup() {
    const row = h('div.crew'), num = h('b', {}, cfg.n); let bots; const draw = () => { bots = crew(cfg.n); num.textContent = cfg.n; row.replaceChildren(...bots.map((b, i) => { const a = C.avatar(b.char, b.acc, 64, 80, 'idle'); setTimeout(() => a.actor.play('wave', 1), 150 + i * 90); return a; })); };
    const add = d => { cfg.n = VB.clamp(cfg.n + d, 1, 5); save(); draw(); }; draw();
    /* A solas solo valen los modos ya abiertos en el camino; con más gente, todos. */
    cfg.solo = (Array.isArray(cfg.solo) && cfg.solo.length && cfg.solo.length < 6 ? cfg.solo : cfg.plan).map(m => (MODES[m] && VB.camino.modo(m) ? m : 'plaza'));
    U.show(() => fija('setup', top(di('Contra la peña'), sinConexion), [h('section', {}, h('div.line', {}, h('h2', {}, di('Rivales')), h('div.step', {}, U.icon('minus', di('Menos rivales'), () => add(-1)), num, U.icon('plus', di('Más rivales'), () => add(1)))), row, U.pick('nivel', di('Nivel'), Object.entries(LEVELS).map(([k, v]) => [k, di(v.name)]), cfg.level, v => { cfg.level = v; save(); })), partida(true, VB.camino.bromas()), rondas(() => cfg.solo, KEYS, VB.camino.modo)], U.ticket(di('Empezar la fiesta'), () => begin({ kind: 'solo', tramp: cfg.tramp && VB.camino.bromas(), esc: lugares(cfg.solo), opt: { size: cfg.size }, players: [{ ...me, id: 'yo', kind: 'me' }, ...bots], plan: cfg.solo.slice(), dur: cfg.dur, level: cfg.level }))), { scene: 'home' });
  }

  /* ---------- pasar el móvil ---------- */
  function passSetup() {
    const okModes = KEYS.filter(k => k !== 'banderines'); let ps = store.get('peña', null); if (!Array.isArray(ps) || ps.length < 2) ps = [{ name: me.name, char: me.char, acc: me.acc }, { name: di('Jugador {0}', 2), char: C.IDS.find(i => i !== me.char), acc: 'nada' }]; ps = ps.filter(p => C.CAST[p.char]).slice(0, 6); const plan = cfg.plan.map(m => (m === 'banderines' ? 'tombola' : m));
    const box = h('div.folk'); const keep = () => store.set('peña', ps), draw = () => box.replaceChildren(...ps.map((p, i) => { const a = C.avatar(p.char, p.acc, 52, 52, 'idle', { bust: true }), inp = h('input', { id: 'j' + i, value: p.name, maxlength: 14, 'aria-label': di('Nombre del jugador {0}', i + 1), autocomplete: 'off', oninput: e => { p.name = e.target.value; keep(); } }); return h('div.person', { style: { '--c': C.CAST[p.char].color } }, h('button.face', { type: 'button', 'aria-label': di('Cambiar personaje'), onclick: U.tap(() => { const ab = P.abiertos('char'); let k = ab.indexOf(p.char); do k = (k + 1) % ab.length; while (ps.some(q => q !== p && q.char === ab[k])); p.char = ab[k]; keep(); draw(); }) }, a), inp, ps.length > 2 ? U.icon('x', di('Quitar jugador'), () => { ps.splice(i, 1); keep(); draw(); }) : null); }), ps.length < 6 ? U.plain(di('Añadir jugador'), () => { ps.push({ name: di('Jugador {0}', ps.length + 1), char: C.IDS.find(i => !ps.some(q => q.char === i)), acc: 'nada' }); keep(); draw(); }) : ''); draw();
    U.show(() => fija('setup', top(di('Pasar el móvil'), sinConexion), [h('section', {}, h('h2', {}, di('Quién juega')), box), partida(false), rondas(() => plan, okModes)], U.ticket(di('Empezar la fiesta'), () => begin({ kind: 'pass', esc: lugares(plan), opt: { size: cfg.size }, players: ps.map((p, i) => ({ id: 'j' + i, kind: 'local', name: VB.net.clean(p.name) || di('Jugador {0}', i + 1), char: p.char, acc: p.acc })), plan, dur: cfg.dur, level: 'media' }))), { scene: 'home' });
  }

  /* ---------- partida ---------- */
  /* Diccionario de la partida: si no se puede cargar, se avisa y se vuelve a la portada. */
  async function dicc(l) { try { await VB.dict.use(l); return true; } catch { U.toast(di('No se ha podido cargar. Mira la conexión y prueba otra vez.')); return false; } }
  function begin(o) { const M = { lang: VB.idioma.cur, ...o, ...foto(), players: paint(o.players), i: 0, seed: o.seed || (Math.random() * 1e9) | 0, rounds: [], words: {}, totals: Object.fromEntries(o.players.map(p => [p.id, 0])) }; return run(M); }
  function resume(M) { try { if (!M.players.length || !MODES[M.plan[M.i]]) throw 0; return run(M); } catch { store.del('fiesta'); return home(); } }
  const quit = () => { store.del('fiesta'); home(); };
  /* Flecha del cartel: antes de la primera ronda, a los ajustes de la partida; después, a la portada con la fiesta guardada. */
  function vuelve(M) { if (M.i) return home(); store.del('fiesta'); A.music('home', 2); return M.kind === 'pass' ? passSetup() : setup(); }
  async function run(M) {
    for (; M.i < M.plan.length; M.i++) { if (M.kind !== 'net') store.set('fiesta', M); if (M.entran && M.entran() === 'fin') break; if (!(await oneRound(M))) return; }
    if (M.cuadra) M.cuadra(); store.del('fiesta'); podium(M);
  }
  /* Quién juega esta ronda. En los banderines, con más de dos, van por bandos: cada cual lleva el color del suyo, los compañeros van delante y,
     si son impares, un personaje completa el que falta (solo en esa ronda: no entra en la clasificación). En una sala se llama Robot, para que nadie
     lo tome por una persona. R: lo que ha repartido el árbitro, bandos y palabras del refuerzo incluidos. */
  function gentio(M, mode, seed, R) {
    if (mode !== 'banderines') return M.players; let L = M.players.filter(p => (R ? R.ids.includes(p.id) : !p.fuera)); const mio = L.find(p => p.kind === 'me'), net = M.kind === 'net'; if ((R ? !R.ban : L.length < 3) || !mio) return L;
    if (R ? R.ref : L.length % 2) { const c = rng(seed ^ 0x51f).pick(P.SERIE.char.filter(k => !L.some(p => p.char === k))); L = [...L, { id: 'refuerzo', kind: 'bot', name: net ? di('Robot') : C.CAST[c].name, char: c, acc: 'nada', puntual: net, guion: R && VB.rules.unpack(R.ref, 300) }]; }
    const B = R ? R.ban : VB.rules.bandos(L, seed), yo = B[mio.id]; return L.map(p => ({ ...p, bando: B[p.id], color: VB.rules.BANDO[B[p.id]] })).sort((a, b) => (b.kind === 'me') - (a.kind === 'me') || (b.bando === yo) - (a.bando === yo));
  }
  async function oneRound(M) {
    if (!(await dicc(M.lang || 'es'))) { if (M.table) M.table.leave(); home(); return false; }
    const R = M.ronda && M.ronda(), mode = M.plan[M.i], seed = R ? R.seed : hash(M.seed + ':' + M.i), T = M.table, opt = R ? { ...M.opt, tab: R.tab, bando: R.ban } : M.opt || {}, info = new VB.rules.Field(mode, seed, opt), gente = gentio(M, mode, seed, R); if (!(await intro(M, mode, info, gente))) { vuelve(M); return false; } let logs = {}, field, letters, gone = false; const onQuit = () => { gone = true; if (T) T.leave(); quit(); };
    if (M.kind === 'pass') for (const p of M.players) { await handoff(p, M.players.length); const r = await VB.round.play({ mode, seed, dur: M.dur, me: p, others: [], onQuit, opt, zona: M.esc && M.esc[M.i] }); logs[p.id] = r.logs[p.id]; field = r.field; letters = r.letters; }
    else { const mine = gente.find(p => p.kind === 'me'); const r = await VB.round.play({ mode, seed, dur: M.dur, me: mine, others: gente.filter(p => p !== mine), level: M.level, table: T, ep: M.ep, onQuit, opt, zona: M.esc && M.esc[M.i], tramp: M.tramp, ayudas: M.kind === 'solo' ? { antes: M.lleva, pts: true } : null, t0: R && R.t0 }); if (r.salto) return !gone && !T.dead; ({ logs, field, letters } = r); }
    if (gone) return false; const res = VB.rules.tally(mode, gente, logs, field), round = { mode, letters, res, gente }; M.rounds.push(round); const before = { ...M.totals }; M.words = M.words || {}; for (const r of res) if (r.id !== 'refuerzo') { M.totals[r.id] += r.sum; M.words[r.id] = (M.words[r.id] || 0) + r.words.length; } const mio = M.players.find(p => p.kind === 'me'); if (mio) LG.ronda(res.find(x => x.id === mio.id), mode, M.dur);
    if (M.kind !== 'net') store.set('fiesta', { ...M, i: M.i + 1 }); if (M.i + 1 >= M.plan.length) store.del('fiesta'); await recount(M, round, field); await ranking(M, res, before, M.i + 1 >= M.plan.length); return true;
  }
  /* El cartel, la ronda y el recuento van en el mismo pueblo. */
  const enZona = M => { const z = M.esc && M.esc[M.i]; return z && z !== 'plaza' ? '@' + z : ''; };
  async function intro(M, mode, info, gente) {
    const asoma = (q, i) => { const a = C.avatar(q.char, q.acc, 70, 88, 'idle'); setTimeout(() => a.actor.play(i % 2 ? 'wave' : 'happy', 1.4), 300 + i * 130); return a; };
    const m = MODES[mode], who = M.players.find(p => p.kind === 'me') || M.players[0]; A.hush(); let go; const p = new Promise(r => (go = r)), auto = M.kind === 'net', moch = M.kind === 'solo' ? VB.ayudas.mochila({ pts: true }) : null;
    await U.show(() => h('main.screen.intro', {}, auto ? null : U.icon('back', di('Volver'), () => go('atras'), 'volver'), h('div.poster', { style: { '--c': EMB[mode] } }, h('div.strip', {}, emblem(mode)), h('h1', {}, di(m.name)), h('p.lead', {}, di(m.sub)), h('ul', {}, m.how.map(t => h('li', {}, di(t)))), h('div.facts', {}, h('span', {}, h('b', {}, `${info.G.k}×${info.G.k}`), di('tablero')), h('span', {}, h('b', {}, M.dur), di('segundos'))), M.tramp ? h('p.aviso2', {}, h('img', { src: 'img/trampas/tr_globos.webp', alt: '' }), di('Bromas activas')) : null, moch), gente[0].bando === undefined ? h('div.peek', {}, gente.slice(0, 6).map(asoma)) : h('div.peek.bandos', {}, [true, false].map(mio => { const L = gente.filter(q => (q.bando === gente[0].bando) === mio); return h('div', { style: { '--c': (L[0] || {}).color } }, h('div', {}, L.map(asoma)), h('b', {}, di(mio ? 'Tu bando' : 'El otro bando'))); })), auto ? h('p.small', {}, di('Empieza en un momento')) : U.ticket(di(M.kind === 'pass' ? 'Vamos' : 'Empezar'), go, { sub: di('Ronda {0} de {1}', M.i + 1, M.plan.length) })), { scene: mode + enZona(M) }); if (auto) setTimeout(go, M.ronda ? Math.max(0, M.ronda().t0 - M.table.arb.ahora() - 2300) : 6500); const r = await p; M.lleva = moch ? moch.sel() : null; return r !== 'atras';
  }
  function handoff(p) { return new Promise(r => { const w = Math.min(VB.W * 0.6, 230); U.show(() => h('main.screen.hand0', { style: { '--c': p.color } }, h('div.on', {}, h('div.disc', { style: { '--c': p.color } }), C.avatar(p.char, p.acc, w, w * 1.2, 'wave')), h('h1', {}, di('Turno de {0}', p.name)), h('p', {}, di('Que nadie más mire la pantalla.')), U.ticket(di('Soy {0}', p.name), r, { sub: di('Listo para empezar') }))); }); }

  /* ---------- recuento: de la palabra más corta a la más larga ---------- */
  async function recount(M, round, field) {
    const { mode, res, letters } = round, gente = round.gente || M.players, S = VB.rules.script(mode, res, letters), traca = mode === 'traca' || mode === 'tranvia', md = M.medio, jam = M.jamon, nob = traca && (!md || md.ya), solo = gente.length === 1; let fast = cfg.vel, skip = false, tarde = false, go; const next = new Promise(r => (go = r));
    /* La cucaña: un poste con el jamón arriba, que se forra de cinta con las palabras. Abajo las palabras que vieron varios, arriba las de uno solo y lo que quedó sin ver. */
    /* En el camino (M.medio) la barra dice además de quién es cada palabra, y de un brazo a media altura cuelga el chorizo. El chorizo y el jamón que ya se ganaron en ese nivel no salen. La traca no tiene un total:
       su barra mide el doble de lo que pide el chorizo, y solo cuenta lo de quien juega. */
    const mini = h('canvas.mini'), J = md && traca ? 0 : S.junt, R = md && traca ? md.n * 2 : S.total - J, bar = (cls, k, tot) => { const i = h('i'); return { i, el: h('div.tramo.' + cls, { style: { '--k': k } }, i), pon: q => i.style.setProperty('--q', Math.min(1, q / Math.max(1, tot))) }; }, kJ = J ? J / Math.max(1, S.total) : 0, baja = bar('junt', kJ, J), alta = bar('sola', 1, R), otro = md && !solo && !traca ? h('i.otro', { style: { '--c': gente[1].color } }) : null; if (otro) alta.el.append(otro);
    const raya = md && !md.ya ? h('div.medio', { style: { '--m': md.n <= J ? kJ * md.n / J : kJ + (1 - kJ) * (md.n - J) / R } }, pic('brazo'), h('div.cho', {}, pic('chorizo'))) : null;
    const ham = h('div.ham', {}, pic('jamon')), barras = h('div.barras' + (jam && jam.ya ? '.sinjam' : ''), { role: 'img', 'aria-label': di('Palabras encontradas del total') }, (md && traca) || (jam && jam.ya) ? null : ham, R || !J ? alta.el : null, J ? baja.el : null, h('div.peana', {}, pic('peana')), raya), cifras = h('div.cifras', {}, md && traca ? null : h('p', {}, h('small', {}, di('Palabras totales')), h('b', {}, S.total)), h('p', {}, h('small', {}, di('Palabras encontradas')), h('b', {}, md && traca ? res[0].words.length : S.list.length))), tag = h('p.tag', {}, ' '), bunt = h('div.bunt'), vale = h('div.vale', { 'aria-hidden': 'true' }), voz = h('div.voz', {}, h('div.ristra', {}, bunt, vale));
    /* Columnas: la altura sigue a los puntos. El tope es la puntuación más alta de la ronda, así que nadie se sale de la pantalla. */
    const N = gente.length, ancho = Math.min(VB.W, VB.hor ? 510 : VB.ap ? 620 : 470) - 32, w = Math.min(92, ancho / N - 2, VB.H * 0.105), tope = Math.max(1, ...res.map(r => r.sum)), P = {}, crowd = h('div.crowd' + (N > 4 ? '.muchos' : ''), { style: { '--av': Math.round(w * 1.12) + 'px' } }, gente.map(p => { const a = C.avatar(p.char, p.acc, w, w * 1.2, 'idle'), s = h('b', { 'data-v': 0 }, '0'), c = res.find(r => r.id === p.id).words.length, o = P[p.id] = { a, s, v: 0, p, n: h('small', {}, di(c === 1 ? '{0} palabra' : '{0} palabras', c)), l: h('i.orden') }; o.alza = h('div.alza', {}, a, h('div.col', {}, s, h('span', {}, p.name), o.n, solo ? null : o.l)); o.el = h('div', { style: { '--c': p.color } }, o.alza); return o.el; })), foot = h('div.foot', {}, h('div.ritmo', {}, U.pick('vel', di('Velocidad'), [[1, '×1'], [2, '×2']], fast, v => { fast = cfg.vel = v; save(); }), U.plain(di('Saltar'), () => { skip = true; })));
    /* En sala, si quien la lleva sigue adelante, el recuento no deja a nadie atrás. */
    if (M.kind === 'net') M.onTarde = () => { M.onTarde = null; skip = tarde = true; go(); };
    A.music('home', 1); const el = await U.show(() => h('main.screen.count' + (nob ? '.nob' : ''), {}, h('h1', {}, di('Recuento')), h('div.show' + (md && traca ? '.sin' : ''), {}, traca ? null : mini, nob ? null : barras, nob ? null : cifras), tag, voz, crowd, foot), { scene: mode === 'apagon' ? 'apagon' + enZona(M) : enZona(M) ? 'plaza' + enZona(M) : 'home@plaza' });
    let mv = null; if (!traca) { mv = new VB.BoardView(mini, { bare: true }); mv.mode = mode; if (mode === 'banderines') { const col = Object.fromEntries(gente.map(q => [field.lado(q.id), q.color])); mv.colorOf = i => col[i]; } mv.set(letters, false); }
    /* Espera al ritmo elegido, aunque se cambie a mitad. */
    const nap = async ms => { let a = performance.now(); while (ms > 0 && !skip && el.isConnected) { await wait(Math.min(40, ms / fast)); const b = performance.now(); ms -= (b - a) * fast; a = b; } };
    /* La fila de banderines se queda puesta: cambian las letras, y solo se añade uno cuando las palabras crecen. Una letra por banderín
       (la «qu», dos), para que la fila mida siempre lo que la palabra. */
    const cuerda = new VB.Cordel(voz, bunt, vale);
    const fila = () => [...bunt.children].filter(s => !s.dataset.fuera);
    const banderas = (n, cls = '') => {
      const ya = fila(), antes = ya.map(s => s.offsetLeft), quieto = VB.calm(); bunt.className = `bunt n${Math.min(9, n)} ${cls}`; bunt.style.setProperty('--n', n); bunt.style.setProperty('--w', VB.tint(n)); bunt.style.setProperty('--wi', n === 6 || n > 7 ? '#fff' : 'var(--ink)');
      /* los que sobran se recogen donde están */
      ya.slice(n).map((s, k) => [s, antes[n + k], s.offsetTop]).forEach(([s, x, y]) => { if (quieto) return s.remove(); s.dataset.fuera = 1; Object.assign(s.style, { position: 'absolute', left: x + 'px', top: y + 'px' }); s.animate([{ scale: '1 1', opacity: 1 }, { scale: '1 0', opacity: 0 }], { duration: 220, fill: 'forwards' }).onfinish = () => s.remove(); });
      for (let q = ya.length; q < n; q++) bunt.append(h('span', { style: { '--i': q - ya.length } }, h('b')));
      if (!quieto) ya.slice(0, n).forEach((s, q) => { const d = antes[q] - s.offsetLeft; if (d) s.animate([{ translate: d + 'px 0' }, { translate: '0 0' }], { duration: 280, easing: 'cubic-bezier(.3,1.4,.5,1)' }); });
      const F = fila(); F.forEach((s, q) => { s.style.setProperty('--i', q); s.firstChild.getAnimations().forEach(a => a.cancel()); s.firstChild.textContent = ''; }); return F;
    };
    const flags = (word, cls = '', paso = 0) => {
      const F = banderas(word.length, cls); vale.replaceChildren(); cuerda.tira(Math.min(1, (word.length - 3) / 5)); bunt.setAttribute('aria-label', word);
      [...word].forEach((c, q) => { const b = F[q].firstChild; b.textContent = c.toUpperCase(); if (!VB.calm()) b.animate([{ opacity: 0, transform: 'translateY(-40%) scale(.4)' }, { opacity: 1, transform: 'none' }], { duration: 200, delay: q * paso, easing: 'cubic-bezier(.3,1.8,.5,1)', fill: 'backwards' }); });
    };
    /* Los puntos de la palabra: un sello que cuelga de la fila sin moverla. Cuanto más vale, más fuerte entra. */
    const sella = (pts, base, uni) => {
      const g = Math.max(1, Math.min(5, base)), s = h('div.sello.g' + g, {}, g > 2 ? h('i.aura') : null, h('b', {}, '+' + pts), uni ? h('em', {}, '×2') : null); vale.replaceChildren(s);
      if (g < 3 || VB.calm()) return;
      const r = s.querySelector('b').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      VB.fx.ring(x, y, g > 4 ? '#ffe08a' : '#fff8ef', 40 + g * 14); if (g > 3) VB.fx.sparks(x, y, 10 + (g - 3) * 14, '#ffd95e'); if (g > 4) VB.fx.confetti(x, y, 34, 420);
    };
    let mias = 0, suyas = 0; const rise = (k, e) => {
      if (!md) { baja.pon(k); alta.pon(Math.max(0, k - J)); return; }
      if (e.who.some(x => x.id === 'yo')) mias++; else suyas++; const q = Math.max(0, mias - J); baja.pon(mias); alta.pon(q); if (otro) { otro.style.setProperty('--p', q / Math.max(1, R)); otro.style.setProperty('--q', suyas / Math.max(1, R)); }
      if (raya && mias === md.n) { raya.classList.add('on'); if (!skip) { A.play('level', 1); A.buzz(25); const b = raya.querySelector('.cho').getBoundingClientRect(); VB.fx.sparks(b.left + b.width / 2, b.top + b.height / 2, 18, '#ffcf3b', 260); VB.fx.ring(b.left + b.width / 2, b.top + b.height / 2, 46, '#ffe08a'); } }
    };
    const escala = () => { const L = Object.values(P); for (const o of L) { o.alza.style.setProperty('--f', Math.min(1, o.v / tope)); const k = VB.rules.puesto(L.map(q => q.v), o.v); o.l.textContent = o.v ? VB.idioma.orden(k) : ''; o.el.classList.toggle('va1', !solo && k === 1 && o.v > 0); } };
    const add = (id, pts, up) => { const o = P[id]; o.v += pts; U.count(o.s, o.v, 260); escala(); if (skip) return; const b = o.n.getBoundingClientRect(); VB.fx.text('+' + pts, b.left + b.width / 2, b.bottom + 20, { s: up ? 34 : 26, c: up ? '#ffcf3b' : '#fff8ef', life: 0.9 }); o.a.actor.play(up ? 'ole' : 'happy', up ? 1.1 : 0.5); o.el.classList.remove('da'); void o.el.offsetWidth; o.el.classList.add('da'); };
    const D = { 3: 850, 4: 1000, 5: 1300, 6: 1700, 7: 2100 }, dur = e => (D[e.w.length] || 2500) * (e.who[0].uni ? 1.12 : 1), sumD = S.list.reduce((s, e) => s + dur(e), 0), k = Math.max(0.78, Math.min(1, 60000 / Math.max(1, sumD))); let len = 0, gr = null, i = 0; escala(); await wait(350);
    for (const e of S.list) {
      if (!el.isConnected) return new Promise(() => {}); const L = e.w.length, ms = dur(e) * k, uni = e.who[0].uni; const jun = e.who.length > 1; /* Se avisa con un golpe al cambiar de largo; el rótulo dice solo de quién son las palabras. */
      if (L !== len || jun !== gr) { const otro = jun !== gr; len = L; gr = jun; if (!skip) { if (otro) { tag.replaceChildren(...(solo ? [] : [h('b' + (jun ? '.junt' : '.sola'), {}, di(jun ? 'Compartidas' : 'Únicas') + (uni ? ' ×2' : ''))])); tag.classList.remove('hit'); void tag.offsetWidth; tag.classList.add('hit'); } A.play('tick'); } }
      i++; rise(i, e); if (skip) { e.who.forEach(x => add(x.id, x.tot, uni)); continue; }
      const st = Math.min(150, ms * 0.42 / L), lento = ms / fast > 380; flags(e.w, uni ? 'uni' : '', lento ? st * e.path.length / L / fast : 0); if (mv) { mv.now = e; if (lento) { mv.show([]); (async () => { for (let q = 1; q <= e.path.length; q++) { if (mv.now !== e) return; mv.show(e.path.slice(0, q)); await wait(st / fast); } })(); } else mv.show(e.path); }
      if (L < 5) A.play('count', i); else A.play('good', L, L > 6 ? 3 : 1); if (L > 5) { const b = bunt.getBoundingClientRect(); VB.fx.confetti(b.left + b.width / 2, b.top + b.height / 2, 8 + L * 4); A.buzz(20); if (L > 7) VB.fx.rocket(innerWidth / 2, innerHeight * 0.7); }
      await nap(ms * 0.3); if (!skip) { const t = e.who.map(x => x.tot); sella(t.every(x => x === t[0]) ? t[0] : VB.rules.base(L), VB.rules.base(L), uni); } e.who.forEach(x => add(x.id, x.tot, uni)); if (uni && !skip && (L > 3 || ms > 300)) A.play('ole', i); await nap(ms * 0.7);
    }
    if (!S.list.length) { tag.textContent = di('Ni una palabra. La próxima será.'); }
    if (mode === 'banderines') { if (mv) { mv.now = null; mv.show([]); mv.owner = field.owner; mv.flip(field.owner.map((_, q) => q)); } bunt.replaceChildren(); vale.replaceChildren(); tag.textContent = di('Azulejos conquistados: tres puntos cada uno'); A.play('claim'); await nap(700); for (const r of res) if (r.tiles) { add(r.id, r.tiles * TILE, true); await nap(420); } await nap(500); }
    vale.replaceChildren(); for (const r of res) { P[r.id].v = r.sum; U.count(P[r.id].s, r.sum, 200); } escala();
    if (md && md.nuevo) await chorizo(el, raya, P.yo, tag);
    if (S.total && i >= S.total && !traca) { const dato = { n: S.total, m: mode }; if (M.gusto || (jam && jam.ya)) { barras.classList.add('llena'); jam && await nap(700); } else if (jam && jam.da(), tarde) LG.jamon(dato); else { bunt.replaceChildren(); await pleno(el, barras, ham, P, dato); } }
    /* la más larga */
    if (S.long) {
      const was = skip; skip = tarde; banderas(S.long.w.length, 'long'); vale.replaceChildren(); bunt.removeAttribute('aria-label'); if (mv) { mv.now = null; mv.show([]); if (mode === 'banderines') mv.owner = null; } tag.textContent = di(traca ? 'La palabra más larga de la ronda' : 'La palabra más larga del tablero era…'); tag.classList.remove('hit'); void tag.offsetWidth; tag.classList.add('hit'); Object.values(P).forEach(o => o.a.actor.play('think'));
      if (!was) for (let q = 0; q < 7; q++) { A.play('tick'); await nap(120 - q * 8); } flags(S.long.w, 'long', mv ? 180 * S.long.path.length / S.long.w.length / fast : 90); if (mv) { mv.now = S.long; for (let q = 1; q <= S.long.path.length; q++) { mv.show(S.long.path.slice(0, q)); A.play('letter', q); await nap(180); } } const who = S.long.who.map(id => P[id]).filter(Boolean), names = who.map(o => o.p.name), end = h('span', {}, solo ? di(who.length ? '¡Y la encontraste!' : 'Se te escapó por poco.') : who.length ? di('¡Enhorabuena, {0}!', VB.idioma.lista(names)) : di('No la encontró nadie.')); tag.replaceChildren(end); tag.className = 'tag res'; void tag.offsetWidth; U.say(di('La palabra más larga: {0}.', S.long.w) + ' ' + end.textContent);
      if (who.length) { A.play('level', 3); VB.fx.rain(36); who.forEach(o => { o.a.actor.play('ole', 1.4); setTimeout(() => o.a.actor.play('dance'), 1400); o.el.classList.add('star'); }); Object.values(P).filter(o => !who.includes(o)).forEach(o => o.a.actor.play('clap')); } else { A.play('repe'); Object.values(P).forEach(o => { o.a.actor.play('shock', 0.9); setTimeout(() => o.a.actor.play('idle'), 950); }); }
    } else Object.values(P).forEach(o => o.a.actor.play('idle'));
    foot.replaceChildren(h('div.two', {}, U.plain(di('Repasar palabras'), () => review(M, round, S)), U.ticket(di(solo ? 'Seguir' : 'Clasificación'), go))); U.encaja(el); if (M.rapida) setTimeout(go, 11000); await next; M.onTarde = null; mv && mv.kill();
  }
  /* Medio tablero en el camino: el chorizo se descuelga de la marca y se lo queda quien juega. */
  async function chorizo(el, raya, o, tag) {
    const calm = VB.calm(), z = VB.z, de = raya.querySelector('.cho'), mio = h('div.jamoncito.chori', {}, pic('chorizo')); await wait(calm ? 0 : 250); if (!el.isConnected) return;
    tag.className = 'tag res'; tag.replaceChildren(h('span', {}, di('¡Te llevas un chorizo!'))); U.say(di('¡Te llevas un chorizo!')); (o.alza || o.a.parentNode).append(mio); const a = de.getBoundingClientRect(), d = mio.getBoundingClientRect(), dx = (a.left + a.width / 2 - d.left - d.width / 2) / z, dy = (a.top + a.height / 2 - d.top - d.height / 2) / z, v = h('div.vuela', { style: { width: d.width / z + 'px', left: d.left / z + 'px', top: d.top / z + 'px' } }, pic('chorizo')); el.append(v); mio.style.visibility = de.style.visibility = 'hidden'; A.play('slide');
    await v.animate([{ transform: `translate(${dx}px,${dy}px) scale(1)` }, { transform: `translate(${dx}px,${dy - 26}px) scale(2.2) rotate(-14deg)`, offset: 0.3 }, { transform: `translate(${dx * 0.45}px,${dy * 0.55 - 40}px) scale(2.4) rotate(160deg)`, offset: 0.65 }, { transform: 'translate(0,0) scale(1) rotate(360deg)' }], { duration: calm ? 1 : 950, easing: 'cubic-bezier(.45,.05,.55,.95)' }).finished.catch(() => {}); v.remove(); if (!el.isConnected) return;
    mio.style.visibility = ''; mio.classList.add('cae'); const r = mio.getBoundingClientRect(); VB.fx.sparks(r.left + r.width / 2, r.top + r.height / 2, 14, '#ffcf3b', 260); VB.fx.confetti(r.left + r.width / 2, r.top, 26, 380); A.play('good', 2, 3); A.buzz(18); o.a.actor.play('ole', 1.3); await wait(1300); tag.className = 'tag'; tag.replaceChildren(' ');
  }
  /* Tablero entero: la barra se enciende, el jamón se descuelga y cae gigante al centro; luego se reparte, uno para cada cual. */
  async function pleno(el, barras, ham, P, dato) {
    LG.jamon(dato); const calm = VB.calm(), z = VB.z, gente = Object.values(P), uno = gente.length === 1, vivo = () => el.isConnected; if (barras) barras.classList.add('llena'); A.play('level', 2); A.buzz(40); await wait(650); if (!vivo()) return;
    const cart = h('div.pleno', { role: 'status' }, h('i.rayos'), h('div', {}, h('b', {}, di('¡Pleno!')), h('span', {}, di('Todas las palabras del tablero')))); el.append(cart); if (!ham) { ham = h('div.ham.solo', {}, pic('jamon')); el.append(ham); } ham.classList.add('suelto');
    const a = ham.getBoundingClientRect(), k = Math.min(VB.W * 0.62, VB.H * 0.32, 300) / (a.width / z), x = innerWidth / 2 - a.left - a.width / 2, y = innerHeight * 0.36 - a.top - a.height / 2, en = `translate(${x / z}px,${y / z}px)`, anda = (e, q, o) => e.animate(q, { fill: 'forwards', ...o, duration: calm ? 1 : o.duration }).finished.catch(() => {});
    A.play('slide'); await anda(ham, [{ transform: 'none' }, { transform: 'translateY(-14px) rotate(-14deg)', offset: 0.14 }, { transform: `translate(${x * 0.5 / z}px,${(y * 0.5 - 90) / z}px) scale(${k * 0.55}) rotate(200deg)`, offset: 0.5 }, { transform: `${en} scale(${k * 1.12}) rotate(368deg)`, offset: 0.82 }, { transform: `${en} scale(${k}) rotate(360deg)` }], { duration: 1100, easing: 'cubic-bezier(.4,.1,.4,1)' }); if (!vivo()) return;
    cart.classList.add('ya'); A.play('level', 3); A.play('ole', 3); A.buzz([30, 40, 60]); VB.fx.rain(110); for (const q of [0.25, 0.75]) VB.fx.confetti(innerWidth * q, innerHeight * 0.4, 60);
    for (let i = 0; i < 4; i++) { if (!vivo()) return; VB.fx.rocket(innerWidth * (0.15 + 0.7 * Math.random()), innerHeight * 0.72); await wait(400); }
    /* el reparto: el jamón sube y mengua para dejar ver a la gente */
    const k2 = k * 0.6, x2 = innerWidth * (VB.hor ? 0.27 : 0.5) - a.left - a.width / 2, y2 = innerHeight * (VB.hor ? 0.32 : 0.235) - a.top - a.height / 2, en2 = `translate(${x2 / z}px,${y2 / z}px)`; anda(ham, [{ transform: `${en} scale(${k})` }, { transform: `${en2} scale(${k2})` }], { duration: 520, easing: 'cubic-bezier(.3,1.3,.5,1)' });
    const t = cart.querySelector('div'); t.replaceChildren(h('b', {}, di(uno ? '¡Te llevas un jamón!' : '¡Jamón para todos!'))); cart.classList.add('reparto'); t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; gente.forEach(o => o.a.actor.play('happy', 2)); await wait(calm ? 200 : 750); if (!vivo()) return;
    await Promise.all(gente.map(async (o, i) => {
      await wait(calm ? 0 : i * 240); if (!vivo()) return; const mio = h('div.jamoncito', {}, pic('jamon')); (o.alza || o.a.parentNode).append(mio); const m = ham.getBoundingClientRect(), d = mio.getBoundingClientRect(), v = h('div.vuela', { style: { width: d.width / z + 'px', left: d.left / z + 'px', top: d.top / z + 'px' } }, pic('jamon')), dx = (m.left + m.width / 2 - d.left - d.width / 2) / z, dy = (m.top + m.height * 0.6 - d.top - d.height / 2) / z; cart.after(v); mio.style.visibility = 'hidden'; A.play('tick');
      ham.animate([{ filter: 'brightness(1.6)' }, { filter: 'none' }], 200); await anda(v, [{ transform: `translate(${dx}px,${dy}px) scale(2.6) rotate(0)` }, { transform: `translate(${dx * 0.45}px,${dy * 0.55 - 110}px) scale(2.1) rotate(${i % 2 ? -200 : 200}deg)`, offset: 0.5 }, { transform: `translate(0,0) scale(1) rotate(${i % 2 ? -360 : 360}deg)` }], { duration: 780, easing: 'cubic-bezier(.45,.05,.55,.95)' }); v.remove(); if (!vivo()) return;
      mio.style.visibility = ''; mio.classList.add('cae'); const r = mio.getBoundingClientRect(); VB.fx.sparks(r.left + r.width / 2, r.top + r.height / 2, 14, '#ffcf3b', 260); A.play('good', i, 3); A.buzz(18); o.a.actor.play('ole', 1.4); setTimeout(() => o.a.actor.play('dance'), 1300);
    })); if (!vivo()) return; await wait(700); cart.classList.add('va'); await anda(ham, [{ transform: `${en2} scale(${k2})`, opacity: 1 }, { transform: `${en2} scale(${k2 * 1.3})`, opacity: 0 }], { duration: 300 }); cart.remove(); ham.style.visibility = 'hidden'; await wait(500);
  }
  /* Repaso libre: las palabras de cada cual y las que nadie vio, con su camino. */
  function review(M, round, S) {
    const { mode, res, letters } = round, gente = round.gente || M.players, mini = h('canvas.mini'), head = h('p.head'), list = h('div.words'), tabs = h('div.tabs', { role: 'tablist' }), traca = mode === 'traca' || mode === 'tranvia'; let mv; const see = p => mv && mv.show(p);
    const chip = (w, path, pts, uni) => h('button.w' + (uni ? '.uni' : ''), { type: 'button', style: { '--w': VB.tint(w.length), '--wi': w.length === 6 || w.length > 7 ? '#fff' : 'var(--ink)' }, onclick: U.tap(() => see(path)) }, w, h('small', {}, pts), uni ? h('i', {}, '×2') : null);
    const fill = id => { [...tabs.children].forEach(b => b.setAttribute('aria-selected', String(b.dataset.id === id))); if (id === 'miss') { head.textContent = di('{0} sin encontrar', S.missed.length); list.replaceChildren(...S.missed.slice(0, 40).map(([w, p]) => chip(w, p, VB.rules.base(w.length)))); if (S.missed[0]) see(S.missed[0][1]); return; } const r = res.find(x => x.id === id), ws = r.words.slice().sort((a, b) => b.w.length - a.w.length); head.textContent = di(ws.length === 1 ? '{0}: {1} palabra, {2} puntos' : '{0}: {1} palabras, {2} puntos', gente.find(p => p.id === id).name, ws.length, r.sum); list.replaceChildren(...ws.map(x => chip(x.w, x.path, x.tot, x.uni))); see(ws[0] ? ws[0].path : []); };
    gente.forEach(q => tabs.append(h('button', { type: 'button', role: 'tab', 'data-id': q.id, 'aria-label': q.name, style: { '--c': q.color }, onclick: U.tap(() => fill(q.id)) }, C.avatar(q.char, q.acc, 42, 42, 'idle', { bust: true })))); if (!traca) tabs.append(h('button.txt', { type: 'button', role: 'tab', 'data-id': 'miss', onclick: U.tap(() => fill('miss')) }, di('Sin ver')));
    const s = U.sheet(di('Repaso'), h('div.tally', {}, traca ? null : mini, head), tabs, list, U.ticket(di('Cerrar'), () => { mv && mv.kill(); s.end(); })); if (!traca) { mv = new VB.BoardView(mini, { bare: true }); mv.set(letters, false); } fill((gente.find(p => p.kind === 'me') || gente[0]).id);
  }
  async function ranking(M, res, before, last) {
    let go; const over = new Promise(r => (go = r)); if (M.players.length < 2) return;
    const rows = M.players.map(p => ({ p, a: before[p.id], b: M.totals[p.id], sum: (res.find(r => r.id === p.id) || { sum: 0 }).sum })), max = Math.max(1, ...rows.map(r => r.b)), byA = rows.slice().sort((x, y) => y.a - x.a), byB = rows.slice().sort((x, y) => y.b - x.b), hgt = Math.min(84, (VB.H - 270) / rows.length), T = M.table, isHost = () => T.list().find(p => p.me)?.host;
    const puesto = (r, k) => { const q = VB.rules.puesto(rows.map(x => x[k]), r[k]); r.el.dataset.n = [3, 2, 1][q - 1] || 'm'; r.lugar.replaceChildren(q <= 8 ? h('img', { src: `img/final/puesto_${q}.webp`, alt: String(q), draggable: 'false' }) : String(q)); };
    for (const r of rows) { const f = P.cara(r.p, 54, 'think'); f.style.setProperty('--c', r.p.color); r.av = f.cv; r.bar = h('i'); r.n = h('b', { 'data-v': r.a }, r.a); r.lugar = h('em.lugar'); r.el = h('li.metal', { style: { '--p': r.p.color, height: hgt - 8 + 'px', transform: `translateY(${byA.indexOf(r) * hgt}px)` } }, r.lugar, f, h('span.dice', {}, h('span.cab', {}, h('b', {}, r.p.name), h('small', {}, `+${r.sum}`)), h('span.barra', {}, r.bar)), r.n); puesto(r, 'a'); r.bar.style.transform = `scaleX(${0.06 + 0.94 * r.a / max})`; }
    const next = last ? di('Entrega de premios') : di('Siguiente: {0}', di(MODES[M.plan[M.i + 1]].name)); let btn, off = () => {}, was = '';
    if (T) {
      /* Se sigue cuando han llegado todos (o a los veinte segundos). Si quien lleva la sala se va, el botón pasa a quien hereda. */
      btn = h('div'); const t0 = Date.now(), draw = () => { const L = T.list().filter(q => M.players.some(p => p.id === q.id)), miss = L.filter(q => !q.aus && q.rd !== M.ep).length, late = Date.now() - t0 > 20000, st = isHost() ? (miss && !late ? 'wait' + miss : 'go') : 'guest'; if (st === was) return; was = st; btn.replaceChildren(st === 'guest' ? h('p.small.note', {}, di('Esperando a quien lleva la sala')) : U.ticket(next, () => nudge(T, M), { off: st !== 'go', sub: st === 'go' ? null : di('Faltan {0} por acabar el recuento', miss) })); };
      T.set({ rd: M.ep }); off = T.on(draw); const tm = setInterval(draw, 1000), un = off; off = () => { un(); clearInterval(tm); }; draw(); M.onNext = go; M.check && M.check(); if (M.rapida) setTimeout(() => { if (btn.isConnected && isHost()) nudge(T, M); }, 9000);
    } else btn = U.ticket(next, go);
    const el = await U.show(() => h('main.screen.rank', {}, h('h1', {}, di(last ? 'Así acaba' : 'Así va la cosa')), h('ol' + (hgt < 62 ? '.baja' : ''), { style: { height: rows.length * hgt + 'px' } }, rows.map(r => r.el)), btn)); await wait(420); rows.forEach(r => { U.count(r.n, r.b, 900); r.bar.style.transform = `scaleX(${0.06 + 0.94 * r.b / max})`; }); for (let i = 0; i < 7; i++) { A.play('count', i); await wait(100); } await wait(250); byB.forEach((r, i) => { r.el.style.transform = `translateY(${i * hgt}px)`; puesto(r, 'b'); const up = byA.indexOf(r) - i; r.av.actor.play(i === 0 ? 'dance' : up > 0 ? 'happy' : up < 0 ? 'sad' : 'idle'); }); if (byA[0] !== byB[0]) A.play('level', 2); await wait(520); if (el.isConnected) { const b = byB[0].el.getBoundingClientRect(); byB[0].el.classList.add('lead'); VB.fx.confetti(b.left + 40, b.top + 20, 24); } await over; off();
  }

  /* ---------- podio ---------- */
  /* El puesto, como se dice en cada idioma. */
  const SUFIJO = n => { const l = VB.idioma.cur; if (l === 'en') return [null, 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th'; if (l === 'ca') return [null, 'r', 'n', 'r', 't'][n] || 'è'; if (l === 'fr') return n === 1 ? 'er' : 'e'; return l === 'de' ? '.' : 'º'; };
  /* La pantalla final: por persona, su cara, sus puntos, cuántas palabras encontró y en qué puesto queda. La corona, solo quien la lleva. */
  function podium(M) {
    const ord = M.players.slice().sort((a, b) => M.totals[b.id] - M.totals[a.id]), mine = M.players.find(p => p.kind === 'me'), top = M.totals[ord[0].id], empate = ord.length > 1 && M.totals[ord[1].id] === top, won = mine && ord[0] === mine && !empate, T = M.table, host = T && T.list().find(p => p.me)?.host, antes = M.foto || LG.foto(), chis = M.chis === undefined ? VB.temporada.puntos() : M.chis;
    LG.partida({ puntos: mine ? M.totals[mine.id] : 0, gana: won, empata: empate && mine && M.totals[mine.id] === top, rivales: mine ? ord.length - 1 : 0, gente: M.kind === 'net' || M.kind === 'pass' }); A.music('fin', 3); const fuera = () => { if (T) T.leave(); };
    M.co = T && T.arb ? VB.corona.limpia(T.arb.co()) : VB.corona.sigue(M.co, ord, M.totals); if (T && !T.arb && M.co) T.set({ co: M.co });
    /* Tres columnas escalonadas y, si hay más gente, el resto en fichas debajo. Las medidas salen del hueco que queda en la pantalla. */
    const n = ord.length, puestoDe = p => VB.rules.puesto(ord.map(x => M.totals[x.id]), M.totals[p.id]), ancho = Math.min(VB.W - 28, VB.hor ? 620 : 520), parte = n === 1 ? [0.54] : n === 2 ? [0.51, 0.46] : [0.37, 0.31, 0.31], resto = Math.max(0, n - 3);
    const corona = !!(M.co && M.co.n), alto = Math.max(184, Math.min(VB.H - 304 - (corona ? 90 : 40) - resto * 46 - (resto ? 14 : 0), ancho * parte[0] * 1.9, 390)), lado = Math.round(Math.min(ancho * parte[0] * 0.46, alto * 0.27, 82)), altura = q => Math.round(Math.max(180, alto * [1, 0.88, 0.78][Math.min(2, q - 1)]));
    /* El número del puesto mide lo mismo en todas las columnas; solo el del primero crece. */
    const tope = Math.min(...ord.slice(0, 3).map((p, i) => Math.min(ancho * parte[i] * 0.5, altura(puestoDe(p)) - lado * 0.5 - 100 - ancho * parte[i] * 0.15))), cifra = q => Math.round(Math.min(q === 1 ? tope * 1.4 : tope, altura(q) - lado * 0.5 - 100 - ancho * parte[0] * 0.15, 118));
    const datos = p => { const k = (M.words || {})[p.id] || 0; return { puntos: h('b.tantos', {}, '0'), pals: h('small', {}, k === 1 ? di('1 palabra') : di('{0} palabras', k)), nom: h('span.nom', {}, p.name), lleva: M.co && M.co.n && M.co.u === VB.corona.llave(p), puesto: puestoDe(p) }; };
    const cara = (p, lado, i) => { const c = P.cara(p, lado, i ? 'clap' : 'dance'); c.style.width = c.style.height = lado + 'px'; c.addEventListener('click', () => { c.actor.play('ole', 1.5); A.play('ole', i % 3); }); return c; };
    const orden = q => h('strong', {}, h('span', {}, h('img', { src: `img/final/puesto_${q}.webp`, alt: String(q), draggable: 'false' }), h('sup' + (VB.idioma.cur === 'de' ? '.punto' : ''), {}, SUFIJO(q))));
    const columna = (p, i) => {
      const d = datos(p), w = Math.round(ancho * parte[i]);
      return h('li.columna.p' + d.puesto, { style: { '--c': p.color, '--d': (Math.min(n, 3) - 1 - i) * 0.24 + 's', '--k': w / 440 + 'px', '--bt': Math.round(w * 0.352) + 'px', '--bl': Math.round(w * 0.386) + 'px', '--bb': Math.round(w * 0.17) + 'px', '--l': lado + 'px', '--h': cifra(d.puesto) + 'px', '--s': Math.round(Math.min(w * 0.25, 40)) + 'px', width: w + 'px', height: altura(d.puesto) + 'px' } },
        cara(p, lado, i), d.lleva ? VB.corona.dibuja(M.co.n) : null, h('div.cinta', {}, d.nom), d.puntos, d.pals, orden(d.puesto));
    };
    const ficha = (p, i) => { const d = datos(p); const c = cara(p, 32, i + 3); c.style.setProperty('--c', p.color); return h('li.puesto-ficha.metal.p' + d.puesto, { 'data-n': 'm', style: { '--d': 0.7 + i * 0.09 + 's' } }, orden(d.puesto), c, d.nom, d.pals, d.puntos); };
    const lista = h('div.final', { style: { 'padding-top': Math.round(lado * (corona ? 1.46 : 0.62)) + 'px' } }, h('ol.columnas', {}, ord.slice(0, 3).map(columna)), n > 3 ? h('ol.resto', { start: 4 }, ord.slice(3).map(ficha)) : null);
    /* Las medallas y los premios van en su propia pantalla, solo cuando hay algo que celebrar. */
    let ido = false; const sigue = fn => async () => { if (ido) return; ido = true; await VB.anuncios.pausa('fiesta'); fn(); }, tras = fn => () => (VB.premios.cola.length || VB.ayudas.nuevas.length || LG.sube(antes) ? premios(antes, chis, sigue(fn)) : sigue(fn)());
    U.show(() => fija('podium', h('h1', {}, empate ? di('¡Empate!') : won ? di('¡Has ganado!') : di('¡Gana {0}!', ord[0].name)), [lista], [
      M.rapida ? U.ticket(di('Buscar otra partida'), tras(() => { fuera(); rapida(); })) : T ? U.ticket(di(host ? 'Otra fiesta en la sala' : 'Volver a la sala'), tras(() => lobby(T))) : U.ticket(di('Otra fiesta'), tras(() => begin({ ...M, seed: 0, lang: VB.idioma.cur, players: M.players.map(({ color, ...p }) => p) }))), U.plain(di('A la portada'), tras(() => { fuera(); home(); }))]), { scene: 'traca' }).then(async el => {
      VB.fx.rain(80); (async () => { for (let i = 0; i < 7 && el.isConnected; i++) { VB.fx.rocket(innerWidth * (0.2 + Math.random() * 0.6), innerHeight * 0.75); await wait(520 + Math.random() * 500); } })();
      /* cada marcador sube cuando su columna ha llegado, de la última a la primera */
      lista.querySelectorAll('.tantos').forEach((b, i) => { const fin = M.totals[ord[i].id], t0 = performance.now() + Math.max(0, 2 - i) * 240 + 450; const paso = t => { if (!b.isConnected) return; const k = VB.calm() ? 1 : Math.max(0, Math.min(1, (t - t0) / 900)); b.textContent = Math.round(fin * VB.ease.io(k)); if (k < 1) requestAnimationFrame(paso); else if (!i) A.play('level', 2); }; requestAnimationFrame(paso); });
    });
  }
  function premios(antes, chis, luego) {
    const logros = h('ul.logros.desfile'); let ya = false;
    U.show(() => fija('premios', h('h1', {}, di('Logros')), [logros], U.ticket(di('Listo'), () => { if (!ya) { ya = true; luego(); } })), { scene: 'traca' }).then(async el => { await wait(350); if (!el.isConnected) return; await LG.desfile(logros, antes, { extra: () => VB.temporada.cierre(chis) }); if (el.isConnected) await P.entrega(); });
  }

  /* ---------- reto del día ---------- */
  const marcas = day => { const tot = [...tablero(day).words.keys()].reduce((s, w) => s + VB.rules.base(w.length), 0); return [0.1, 0.24, 0.42].map(k => Math.max(2, Math.round(tot * k))); };
  const semilla = day => hash(reto(day).replace('.', ''));
  let hechos = {}; const tablero = day => hechos[reto(day)] || (hechos[reto(day)] = VB.board.make(semilla(day)));
  const fechaLarga = day => VB.dias.fecha(day).toLocaleDateString(VB.idioma.loc, { weekday: 'long', day: 'numeric', month: 'long' });
  async function daily(volver) {
    if (!(await dicc(VB.idioma.cur))) return;
    const D = VB.dias, atras = typeof volver === 'function' ? volver : sinConexion, carta = h('div.cartela.reto.dia'), boton = h('div.boton'); let day = today(), go; const p = new Promise(r => (go = r)); hechos = {};
    const pinta = () => {
      const done = store.get(reto(day), null), luz = done ? Math.max(done.lit, done.ml || 0) : 0, es = day === today();
      carta.replaceChildren(h('div', {}, h('p.lead', {}, fechaLarga(day)), h('ol.goals', {}, marcas(day).map((g, i) => h('li' + (i < luz ? '.lit' : ''), {}, lamp(), h('b', {}, g)))),
        h('p.small', {}, done ? di(es ? 'Tu marca de hoy: {0} puntos. Lo que juegues ahora es por gusto.' : 'Tu marca: {0} puntos. Lo que juegues ahora es por gusto.', done.s) : es ? di('Dos minutos y tres farolillos por encender.') : di('Solo el reto de hoy cuenta para la racha.'))));
      const tabla = VB.amigos.marcadorReto(day, () => store.get(reto(day), null)); carta.parentNode && carta.parentNode.querySelector('.deamigos')?.remove(); if (tabla) requestAnimationFrame(() => carta.after(tabla));
      boton.replaceChildren(U.ticket(di(done ? 'Jugar otra vez' : es ? 'Aceptar el reto' : 'Jugar este día'), go));
    };
    const sem = D.semana(k => { const x = store.get(reto(k), null); return x ? Math.max(x.lit, x.ml || 0) : null; }, k => { day = k; pinta(); });
    pinta(); await U.show(() => fija('daily', top(di('Reto del día'), atras), [D.franja(), sem, carta], boton), { scene: 'plaza' }); await p; return jugar(day);
  }
  async function jugar(day) {
    const D = VB.dias, seed = semilla(day), done0 = store.get(reto(day), null), esHoy = day === today(), M = { kind: 'daily', gusto: !!done0, players: paint([{ ...me, id: 'yo', kind: 'me' }]), plan: ['plaza'], i: 0 }, b = tablero(day), goals = marcas(day); let gone = false; const { foto: antes, chis } = foto();
    const r = await VB.round.play({ mode: 'plaza', seed, dur: 120, me: M.players[0], others: [], onQuit: () => { gone = true; home(); } }); if (gone) return; const all = VB.rules.tally('plaza', M.players, r.logs, r.field), res = all[0], lit = goals.filter(g => res.sum >= g).length, long = res.words.reduce((s, x) => (x.w.length > s.length ? x.w : s), '');
    if (!done0) store.set(reto(day), { s: res.sum, n: res.words.length, lit }); else if (lit > Math.max(done0.lit, done0.ml || 0)) store.set(reto(day), { ...done0, ml: lit });
    const sube = esHoy ? D.apunta(day) : null; LG.ronda(res, 'plaza', 120); if (sube) LG.apunta({ retos: 1 }); save(); VB.app.recuerda(); await recount(M, { mode: 'plaza', letters: r.letters, res: all }, r.field); A.music('home', 2);
    const n = h('b.sum', { 'data-v': 0 }, '0'), ls = goals.map(g => h('li', {}, lamp(), h('b', {}, g))), miss = [...b.words].filter(([w]) => !res.words.some(x => x.w === w)).sort((x, y) => y[0].length - x[0].length).slice(0, 8), mini = h('canvas.mini'), logros = h('ul.logros.desfile'), txt = di('Verbena, reto del {0}: {1} puntos, {2} palabras y {3} de 3 farolillos.', D.fecha(day).toLocaleDateString(VB.idioma.loc), res.sum, res.words.length, lit) + (long ? ' ' + di('La más larga, de {0} letras.', long.length) : ''); let mv; const see = path => mv.show(path);
    const racha = sube ? h('div.diario.sube', {}, D.llama(sube.n - 1), h('span.nd', {}, h('b', {}, sube.n - 1), h('small', {}, di(sube.n === 1 ? 'día seguido' : 'días seguidos'))), h('span.sig', {}, sube.meta ? h('small.meta', {}, di('¡Medalla de {0} días!', sube.meta)) : null, h('small', {}, di('+{0} chispas', sube.chispas)))) : null;
    const comparte = async () => { if (await VB.app.compartir(txt)) return; try { await navigator.clipboard.writeText(txt); U.toast(di('Copiado. Pégalo donde quieras.')); } catch { U.toast(di('No se pudo copiar.')); } };
    const el = await U.show(() => fija('daily.end', h('div.cabeza', {}, h('h1', {}, di(['Mañana, más', '¡Bien!', '¡Muy bien!', '¡Olé, olé y olé!'][lit])), racha), [h('div.cartela.reto', {}, h('div', {}, esHoy ? null : h('p.lead', {}, fechaLarga(day)), n, h('p', {}, long ? di('{0} palabras. La más larga, {1}', res.words.length, long) : di('{0} palabras', res.words.length)), h('ol.goals', {}, ls))), VB.amigos.marcadorReto(day, () => store.get(reto(day), null)), h('div.tally', {}, h('div', {}, h('p.head', {}, di('Estaban ahí')), h('div.words', {}, miss.map(([w, path]) => h('button.w.miss', { type: 'button', onclick: U.tap(() => see(path)) }, w)))), mini), logros], [U.ticket(di('Volver a jugar'), () => { mv.kill(); jugar(day); }), h('div.two', {}, U.plain(di('Compartir'), comparte), U.plain(di('A la portada'), async () => { await VB.anuncios.pausa('reto'); mv.kill(); home(); }))]), { scene: 'plaza' }); mv = new VB.BoardView(mini, { bare: true }); mv.set(b.letters, false); if (miss[0]) see(miss[0][1]); U.count(n, res.sum, 1100);
    if (racha) { await wait(380); if (!el.isConnected) return; racha.querySelector('.llama').replaceWith(D.llama(sube.n)); racha.querySelector('.nd b').textContent = sube.n; racha.classList.add('ya'); A.play('level', 3); const q = racha.getBoundingClientRect(); VB.fx.confetti(q.left + q.width / 2, q.top + q.height / 2, sube.meta ? 60 : 26); }
    for (let i = 0; i < lit; i++) { await wait(420); if (!el.isConnected) return; ls[i].classList.add('lit'); A.play('lucky'); const q = ls[i].getBoundingClientRect(); VB.fx.confetti(q.left + q.width / 2, q.top + 10, 22); }
    await wait(900); if (el.isConnected) await LG.desfile(logros, antes, { extra: () => VB.temporada.cierre(chis) }); if (el.isConnected) await P.entrega();
  }
  const lamp = () => h('span.lamp', {}, pic('farol_yema'));

  /* ---------- sala de amigos ---------- */
  async function lobbyDoor(invitado, para) {
    if (typeof invitado !== 'string') invitado = ''; // desde el menú llega el toque, no un código
    const inp = h('input', { id: 'codigo', maxlength: 4, placeholder: 'ABCD', autocomplete: 'off', autocapitalize: 'characters', 'aria-label': di('Código de la sala') }), msg = h('p.small', {}, di('Cada persona abre este mismo juego en su móvil y escribe el código.')); inp.addEventListener('input', () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z]/g, ''); });
    let entrando = false; const enter = async (code, host) => { if (entrando) return; entrando = true; msg.textContent = di('Buscando mesa…'); try { const abre = VB.net.Table.open(code, { crea: !!host }); let t = null; t = await Promise.race([abre, wait(12000).then(() => { if (t) return t; abre.then(x => x.leave(), () => {}); throw Error(); })]); if (!msg.isConnected) return t.leave(); t.mia = !!host; if (host && para) VB.amigos.invita(para, code); await t.set({ n: me.name, c: me.char, a: me.acc, m: me.marco || null, at: Date.now(), host: host || null, s: 0, ep: 0, done: 0, log: '', g: host ? { ep: 0, ph: 'lobby', lang: VB.idioma.cur } : null }); lobby(t); } catch (e) { entrando = false; if (e.q === 'ocupada') return enter(VB.net.code(), true); msg.textContent = e.q === 'vacia' ? di('No se ve a nadie en la sala {0}. Comprueba el código.', code) : e.q === 'llena' ? di('La sala está llena.') : di('No se puede abrir la sala ahora. Mirad la conexión y probad otra vez, o jugad pasando el móvil.'); } };
    await U.show(() => h('main.screen.door', {}, top(di('Sala de amigos'), enLinea), h('div.poster', { style: { '--c': '#129a5b' } }, h('h2', {}, di('Cada uno con su móvil')), msg, U.ticket(di('Abrir una sala'), () => enter(VB.net.code(), true)), h('div.or', {}, di('o entra en una')), h('div.code', {}, inp, U.ticket(di('Entrar'), () => { if (inp.value.length === 4) enter(inp.value, false); else { msg.textContent = di('El código tiene cuatro letras.'); inp.focus(); } }, { cls: 'blue' }))), h('div.peek', {}, C.IDS.slice(0, 4).map(i => C.avatar(i, 'nada', 72, 90, 'dance')))), { scene: 'home' });
    if (invitado) { inp.value = invitado; enter(invitado, false); } else if (para) enter(VB.net.code(), true);
  }
  /* ---------- invitar ---------- */
  const enlace = code => `${VB.config.origen}jugar/?sala=${code}`;
  /* El QR va siempre a la vista, junto al código: se escanea sin abrir nada. Sin corrección de sobra, para que los cuadros salgan grandes. */
  function invita(code) {
    const q = qrcode(0, 'L'); q.addData(enlace(code)); q.make(); const n = q.getModuleCount(), k = 12, cv = h('canvas.qr', { role: 'img', 'aria-label': di('Código de la sala') }); cv.width = cv.height = (n + 8) * k;
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#1d0a14'; for (let f = 0; f < n; f++) for (let c = 0; c < n; c++) if (q.isDark(f, c)) g.fillRect((c + 4) * k, (f + 4) * k, k, k);
    const comparte = async () => { const txt = `${di('Entra en mi sala de Verbena: {0}', code)} ${enlace(code)}`; if (await VB.app.compartir(txt)) return; try { await navigator.clipboard.writeText(txt); U.toast(di('Copiado. Pégalo donde quieras.')); } catch { U.toast(di('No se pudo copiar.')); } };
    return h('section.invita', {}, cv, h('div.datos', {}, h('div.plate', {}, h('small', {}, di('Código')), h('b', {}, code)), U.plain(di('Compartir enlace'), comparte)), h('p.small', {}, di('Escanéalo con la cámara del móvil.')));
  }
  /* Se ha abierto el enlace de una sala (desde el QR o un mensaje). */
  function invitacion() {
    VB.amigos.entrada();
    const N = window.VerbenaApp; let c = '';
    if (N) c = N.salaPendiente ? N.salaPendiente() : ''; else { const u = new URL(location.href); c = u.searchParams.get('sala') || ''; if (c) { u.searchParams.delete('sala'); history.replaceState(null, '', u); } }
    c = String(c).toUpperCase(); if (!/^[A-Z]{4}$/.test(c)) return;
    if (document.querySelector('.play, .count, .rank, .intro, .lobby, .podium, .premios')) return U.toast(di('Sal de la partida y vuelve a escanear el código.'));
    const entrar = () => first(() => lobbyDoor(c));
    if (N || !/Android/i.test(navigator.userAgent)) return entrar();
    const app = `intent://sala/${c}#Intent;scheme=verbena;package=es.verbena.juego;S.browser_fallback_url=${encodeURIComponent(VB.config.origen)};end`;
    const s = U.sheet(di('Entrar a la sala {0}', c), U.ticket(di('Abrir en la app'), () => { s.end(); location.href = app; }), U.plain(di('Jugar aquí'), () => { s.end(); entrar(); }));
  }
  /* ---------- partida rápida ---------- */
  function rapida() {
    const plan = ['plaza', ['tombola', 'traca', 'apagon'][Math.floor(Math.random() * 3)], 'plaza'], est = h('h2.estado', { role: 'status' }, di('Buscando gente…')), sub = h('p.small', {}, ''), sillas = [0, 1, 2, 3].map(i => h('div.silla' + (i ? '' : '.llena'), {}, i ? h('span', {}, '?') : P.cara(me, 74, 'think'))), nadie = h('div.nadie'), t0 = Date.now(); let B = null, el = null, ido = false, cuantos = 1;
    sillas[0].firstChild.style.setProperty('--c', C.CAST[me.char].color); const sal = f => () => { ido = true; if (B) B.corta(); f(); };
    const dice = (e, n, L = []) => { cuantos = n; sillas.forEach((s, i) => { if (!i) return; const q = L[i - 1], k = q ? q.id : ''; if (s.dataset.q === k) return; s.dataset.q = k; s.classList.toggle('llena', !!q); if (q) { const f = P.cara(q, 74, 'happy'); f.style.setProperty('--c', C.CAST[q.char].color); s.replaceChildren(f); A.play('pop', i); } else s.replaceChildren(h('span', {}, '?')); }); est.textContent = e === 'mesa' ? di('¡Ya hay partida!') : di(n > 1 ? 'Ya sois {0}. Un momento…' : 'Buscando gente…', n); if (e === 'mesa' || n > 1) nadie.replaceChildren(); };
    /* Si no hay nadie se dice tal cual, y se ofrece otra cosa. Aquí no juegan máquinas haciéndose pasar por gente. */
    const vacio = () => nadie.replaceChildren(h('p', {}, h('b', {}, di('Ahora mismo no hay nadie más buscando.')), ' ', di('Seguimos mirando por si llega alguien.')), h('div.two', {}, U.plain(di('Contra la peña'), sal(setup)), U.plain(di('Abrir una sala'), sal(lobbyDoor))));
    const falla = () => { est.textContent = di('No hay conexión'); sub.textContent = ''; nadie.replaceChildren(h('p', {}, di('No se ha podido entrar en la cola. Mira la conexión y prueba otra vez.')), h('div.two', {}, U.plain(di('Reintentar'), sal(rapida)), U.plain(di('Contra la peña'), sal(setup)))); };
    U.show(() => h('main.screen.rapida', {}, top(di('Partida rápida'), sal(enLinea)), h('div.poster', { style: { '--c': '#2f55d4' } }, h('div.mesa', {}, h('div.radar', { 'aria-hidden': 'true' }), sillas), est, sub, nadie), h('p.small.claro', {}, di('Al resto le sale tu personaje como {0}, no tu nombre.', VB.linea.mote(me))), U.plain(di('Dejar de buscar'), sal(enLinea))), { scene: 'home' }).then(async e => {
      el = e; if (ido) return; const tm = setInterval(() => { if (!el.isConnected || ido) return clearInterval(tm); const s = Math.round((Date.now() - t0) / 1000); if (est.textContent !== di('No hay conexión')) sub.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s >= 20 && cuantos < 2 && !nadie.firstChild) { vacio(); U.encaja(el); } }, 500);
      try { B = VB.linea.busca(me, plan, dice); const q = await B.p; clearInterval(tm); if (!q || ido) return; A.play('level', 3); A.buzz([30, 40, 60]); await wait(500); if (ido || !el.isConnected) { q.T.leave(); return; } netMatch(q.T, q.g, true); } catch { clearInterval(tm); if (!ido && el.isConnected) { falla(); U.encaja(el); } }
    });
  }
  /* Al pasar de ronda entra quien esté en la sala, también quien llegó (o volvió) a mitad. «tot» son los puntos de
     quien está; «fuera», quien jugó y se fue (así todos los móviles enseñan la misma clasificación). */
  const sentado = q => ({ id: q.id, u: q.u, kind: q.me ? 'me' : 'net', name: q.name, char: q.char, acc: q.acc, marco: q.marco });
  const ausente = (x, i) => ({ id: 'x' + i, u: String((x && x.u) || '').slice(0, 16), kind: 'net', name: VB.net.clean(x && x.n) || di('Alguien'), char: C.CAST[x && x.c] ? x.c : C.IDS[0], acc: C.ACC[x && x.a] ? x.a : 'nada', marco: P.COSAS.marco[x && x.m] ? x.m : '', tot: Math.max(0, Number(x && x.t) || 0), pal: Math.max(0, Number(x && x.w) || 0) });
  const sitio = (M, q, L) => M.players.findIndex(p => p.u && p.u === q.u && !L.some(x => x.id === p.id));
  const nudge = (T, M) => {
    if (T.arb) return T.arb.sigue(M.ep);
    const L = T.list(), g = L.find(p => p.me).g, tot = {}, pal = {}, w = M.words || {}; for (const q of L) { const p = M.players.find(x => x.id === q.id) || M.players[sitio(M, q, L)]; tot[q.id] = p ? M.totals[p.id] || 0 : 0; pal[q.id] = p ? w[p.id] || 0 : 0; }
    const fuera = M.players.filter(p => !L.some(x => x.id === p.id || (p.u && x.u === p.u))).slice(0, 8).map(p => ({ u: p.u, n: p.name, c: p.char, a: p.acc, m: p.marco, t: M.totals[p.id] || 0, w: w[p.id] || 0 }));
    T.set({ g: { ...g, ep: g.ep + 1, i: M.i + 1, ph: M.i + 1 >= M.plan.length ? 'end' : 'round', ids: L.map(p => p.id), tot, pal, fuera } });
  };
  /* La corona más reciente que alguien de la sala conozca. */
  const coronaDe = L => L.map(p => p.co).filter(Boolean).sort((a, b) => b.s - a.s)[0] || null;
  function lobby(T) {
    let sabida = 0;
    A.music('home', 2); const folk = h('div.guests'), foot = h('div.foot'), t0 = Date.now(); let started = false, seen = '', off = () => {}, tm = 0, base = T.list().find(p => p.host)?.g?.ep || 0; T.set({ s: 0, log: '', en: null }); const isHost = () => T.list().find(p => p.me)?.host; if (T.arb) T.arb.aLobby(); else if (isHost()) T.set({ g: { ep: base, ph: 'lobby', lang: VB.idioma.cur } });
    const conf = h('div.conf'), habla = h('p.small.habla'), falta = h('p.small.habla');
    const sale = () => off();
    const draw = () => {
      if (T.dead) { sale(); T.leave(); U.toast(di('Se ha perdido la sala')); return home(); } const L = T.list(), hst = L.find(p => p.host), mine = L.find(p => p.me); if (L.length > 1) T.visto = true;
      /* la corona se pasa de móvil en móvil: así sigue aunque quien estaba al principio se haya ido */
      const co = !T.arb && coronaDe(L); if (mine && co && co.s > Math.max(sabida, (mine.co && mine.co.s) || 0)) { sabida = co.s; T.set({ co }); }
      /* Nadie lleva la sala: la toma quien llegó antes. No si hay una partida en marcha (eligen quienes juegan) ni con un código en el que no se ha visto a nadie. */
      const puedo = M => { const P0 = M.find(p => p.me); return P0 && M[0] === P0 && (T.mia || T.visto) && !M.some(p => p.host || p.en); };
      if (!T.arb && puedo(L)) setTimeout(() => { if (puedo(T.list())) T.set({ host: true, g: { ep: base, ph: 'lobby', lang: VB.idioma.cur } }); }, 1500);
      if (mine && mine.pide && !mine.host) T.set({ host: null }); const H = !!(mine && mine.host), hay = T.arb ? L.filter(p => !p.aus).length : L.length, key = L.map(p => p.id + p.name + p.char + p.acc + p.host + p.aus).join() + H; if (key !== seen) { const had = seen; seen = key; folk.replaceChildren(...L.map(p => h('div', { style: { '--c': C.CAST[p.char].color } }, C.avatar(p.char, p.acc, 78, 96, 'dance'), h('b', {}, p.name), h('small', {}, p.me ? di('Tú') : p.aus ? di('Ha salido un momento') : p.host ? di('Lleva la sala') : ' ')))); if (had) A.play('ole', L.length); foot.replaceChildren(H ? U.ticket(di(hay > 1 ? 'Empezar la fiesta' : 'Esperando gente'), () => { if (T.arb) return T.arb.empieza({ plan: cfg.plan, dur: cfg.dur, size: cfg.size, tramp: cfg.tramp, esc: lugares(cfg.plan), lang: VB.idioma.cur }); const me0 = T.list().find(p => p.me); T.set({ g: { ...me0.g, ep: ((me0.g && me0.g.ep) || 0) + 1, ph: 'round', i: 0, seed: (Math.random() * 1e9) | 0, lang: VB.idioma.cur, plan: cfg.plan.slice(), dur: cfg.dur, size: cfg.size, tramp: cfg.tramp, esc: lugares(cfg.plan), ids: T.list().map(p => p.id), tot: {}, pal: {}, fuera: [], co: coronaDe(T.list()) } }); }, { off: hay < 2, sub: di('{0} en la sala', L.length) }) : h('p.small', {})); conf.replaceChildren(...(H ? [partida(true), rondas(() => cfg.plan)] : [])); }
      const g = T.arb ? T.arb.g() : hst && hst.g, lg = g && VB.idioma.IDIOMAS[g.lang]; habla.textContent = lg && g.lang !== VB.idioma.cur ? di('Se juega con palabras en: {0}', lg.n) : '';
      const v = VB.config.version, viejos = L.filter(p => !p.me && p.v < v); falta.textContent = L.some(p => p.v > v) ? di('Hay una versión nueva del juego: actualízalo para jugar con el resto.') : viejos.length ? di('Falta actualizar el juego: {0}', viejos.map(p => p.name).join(', ')) : '';
      if (!H) { const p = foot.querySelector('p'); if (p) p.textContent = !mine ? di('La sala está llena.') : !T.arb && !T.mia && !T.visto && Date.now() - t0 > 6000 ? di('No se ve a nadie en la sala {0}. Comprueba el código.', T.code) : !g || g.ph !== 'round' ? di('Empieza cuando quiera quien lleva la sala.') : g.i + 1 < (g.plan || []).length ? di('Hay una partida en marcha. Entras en la siguiente ronda.') : di('Hay una partida en marcha. Entras en la próxima.'); }
      if (mine && g && g.ph === 'round' && !started && Array.isArray(g.ids) && g.ids.includes(mine.id) && (T.arb ? !g.fin && g.t0 + g.dur * 1000 - T.arb.ahora() > 8000 : g.ep > base)) { started = true; sale(); netMatch(T, g); }
    };
    const un = T.on(draw); off = () => { un(); clearInterval(tm); };
    U.show(() => fija('lobby', top(di('Sala'), () => { sale(); T.leave(); enLinea(); }), [invita(T.code), VB.amigos.botonSala(T.code), folk, habla, falta, conf].filter(Boolean), foot), { scene: 'home' }).then(el => { if (started) return; draw(); tm = setInterval(() => (el.isConnected ? draw() : clearInterval(tm)), 1000); });
  }
  async function netMatch(T, g, rapida = false) {
    const L = T.list(), plan = (Array.isArray(g.plan) ? g.plan : []).filter(m => MODES[m]).slice(0, 5), M = { kind: 'net', rapida, tramp: !!g.tramp, esc: Array.isArray(g.esc) ? g.esc.slice(0, 5).map(k => (VB.camino.ZONAS.some(z => z.k === k) ? k : 'plaza')) : null, ...foto(), lang: VB.idioma.IDIOMAS[g.lang] ? g.lang : 'es', table: T, players: paint(L.filter(p => g.ids.includes(p.id)).map(sentado).concat((Array.isArray(g.fuera) ? g.fuera : []).slice(0, 8).map(ausente).filter(x => !L.some(p => p.u && p.u === x.u)))), plan: plan.length ? plan : ['plaza'], dur: g.dur >= 5 && g.dur <= 300 ? g.dur | 0 : 90, opt: { size: VB.board.SIZES.includes(g.size) ? g.size : 16 }, seed: Number(g.seed) || 1, i: Math.max(0, Math.min(4, g.i | 0)), ep: g.ep, rounds: [], totals: {}, words: {}, co: VB.corona.limpia(g.co), ronda: T.arb ? () => lastG : null }; const lleva = (G, id, k = 'tot') => Math.max(0, Number(G[k] && G[k][id]) || 0); M.players.forEach(p => { M.totals[p.id] = p.tot !== undefined ? p.tot : lleva(g, p.id); M.words[p.id] = p.pal !== undefined ? p.pal : lleva(g, p.id, 'pal'); }); T.set({ en: 1 });
    /* Quien lleva la sala marca el paso; si se va, hereda la siguiente persona. */
    let ep = g.ep, lastG = g; M.check = () => { if (T.arb && T.dead) return cae(); const Q = T.list(), hh = Q.find(p => p.host), mio = Q.find(p => p.me), J = Q.filter(p => (p.me || p.en) && !p.aus); if (mio && mio.pide && !mio.host) T.set({ host: null }); if (T.arb) lastG = T.arb.g(); else if (hh && hh.g) lastG = hh.g;
      /* Sin nadie que lleve la sala, o si ha salido y tarda en volver, la toma quien sigue jugando. */
      if (!T.arb && (!hh || hh.aus) && J[0] && J[0].me && !M.heir) { M.heir = 1; setTimeout(() => { const x = T.list().find(p => p.host); if (!x || x.aus) T.set({ host: true, g: lastG }); M.heir = 0; }, hh ? 8000 : 2500); } if (lastG.ep > ep && M.onNext) { ep = M.ep = lastG.ep; const f = M.onNext; M.onNext = null; f(); } else if (lastG.ep > ep && M.onTarde) M.onTarde(); }; const off = T.on(M.check);
    /* La sala se ha perdido del todo: a la portada, sin dejar nada a medias. */
    let roto = false; const cae = () => { if (roto) return; roto = true; off(); T.leave(); U.toast(di('Se ha perdido la sala')); home(); };
    /* Antes de cada ronda se sienta quien se haya incorporado. Quien vuelve recupera su sitio y sus puntos. */
    M.entran = () => {
      const L = T.list(), ids = Array.isArray(lastG.ids) ? lastG.ids : [];
      /* Quien se quedó atrás salta a la ronda en la que va la sala, para no jugar otro tablero. */
      if (lastG.ph === 'round' && lastG.i > M.i && lastG.i < M.plan.length) M.i = lastG.i; ep = M.ep = Math.max(ep, lastG.ep);
      if (T.arb && lastG.ph !== 'round') { cuadra(); return 'fin'; }
      for (const q of L) { if (!ids.includes(q.id) || M.players.some(p => p.id === q.id)) continue; const k = sitio(M, q, L), p = sentado(q); if (k >= 0) { const antes = M.players[k].id; M.totals[p.id] = M.totals[antes]; delete M.totals[antes]; M.words[p.id] = M.words[antes]; delete M.words[antes]; M.players[k] = p; } else { M.totals[p.id] = lleva(lastG, p.id); M.words[p.id] = lleva(lastG, p.id, 'pal'); M.players.push(p); } } if (T.arb) cuadra(); if (ids.length) M.players.forEach(p => (p.fuera = !ids.includes(p.id))); paint(M.players);
    };
    /* Con árbitro, la cuenta buena es la suya. */
    const cuadra = M.cuadra = () => { if (!T.arb) return; for (const p of M.players) { const x = (lastG.fuera || []).find(q => q.u === p.u); if (lastG.tot && p.id in lastG.tot) { M.totals[p.id] = lleva(lastG, p.id); M.words[p.id] = lleva(lastG, p.id, 'pal'); } else if (x) { M.totals[p.id] = x.t; M.words[p.id] = x.w; } } };
    await run(M); off();
  }
  VB.screens = { home, conNombre: first, salaPara: f => first(() => lobbyDoor('', f)), entraSala: c => first(() => lobbyDoor(c)), sinConexion, daily, alReto: () => first(() => daily(home)), invitacion, learn, me, cfg, stats, resume, guarda: save, piezas: { podium, fija, top, dress, pic, emblem, lamp, paint, dicc, recount, tramos } };
}
