/* Amigos (solo con servidor propio, carpeta servidor/). Cada cuenta tiene un ID que se comparte escrito, por enlace o con un QR; la amistad hay que
   aceptarla. Entre amigos se ven el personaje, el camino, las marcas y las estadísticas, y se invita a salas. */
{
  const { h, di, store, wait } = VB, U = VB.ui, A = VB.audio;
  const hay = () => !!(VB.casa && VB.casa.hay() && VB.casa.servidor) && !window.claude;
  /* Lo último que se supo: se enseña al momento y vale sin conexión. */
  const vacio = { id: '', amigos: [], piden: [], t: 0 };
  const datos = () => { const d = store.get('amigos', null); return d && Array.isArray(d.amigos) && VB.nube.cuenta() ? d : vacio; };
  const guarda = d => { store.set('amigos', d); punto(); };
  const bonito = id => (id ? id.slice(0, 4) + ' ' + id.slice(4) : '');
  const enlace = id => `${VB.config.origen}jugar/?amigo=${id}`;
  const limpio = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  /* Lo que llega de otra persona, con un personaje que este juego conozca. */
  const quien = f => ({ id: f.id, name: VB.net.clean(f.n) || di('Alguien'), char: VB.cast.CAST[f.c] ? f.c : VB.cast.IDS[0], acc: VB.cast.ACC[f.a] ? f.a : 'nada', marco: VB.premios.COSAS.marco[f.m] ? f.m : '' });
  const cara = (q, px, pose = 'idle') => { const c = VB.premios.cara(q, px, pose); c.style.width = c.style.height = px + 'px'; c.style.setProperty('--c', VB.cast.CAST[q.char].color); return c; };
  /* Por dónde va en el camino y cuántos farolillos lleva. */
  const nivelDe = f => { const T = VB.camino.TOT; let n = 0; while (n < T - 1 && f.f && f.f[n]) n++; return n; };
  const farolesDe = f => (f.f || []).reduce((a, b) => a + (b || 0), 0);
  const puebloDe = n => di(VB.camino.ZONAS[Math.floor(n / VB.camino.POR)].n);

  /* ---------- con el servidor ---------- */
  /* Devuelve [estado, cuerpo]; estado 0 si no hay red o no hay cuenta. */
  async function api(ruta, metodo = 'GET', b) {
    const c = await VB.nube.asegura(); if (!c) return [0, null];
    try { const [q, r] = await VB.nube.api(ruta, { metodo, b, c }); if (q === 401) { VB.nube.cae(); store.del('amigos'); } return [q, r]; } catch { return [0, null]; }
  }
  let pidiendo = null;
  function trae(vale = 0) {
    if (!hay()) return Promise.resolve(false); if (vale && Date.now() - datos().t < vale) return Promise.resolve(false);
    return pidiendo || (pidiendo = (async () => { const [q, r] = await api('amigos'); pidiendo = null; if (q !== 200) return false; guarda({ id: r.id, amigos: r.amigos, piden: r.piden, t: Date.now() }); return true; })());
  }
  const DICE = { 404: 'No hay nadie con ese ID.', 429: 'Demasiados intentos. Espera un minuto.', lleno: 'Ya tienes el máximo de amigos.', lleno_otro: 'Esa persona no admite más amigos ahora.', yo: 'Ese es tu propio ID.' };
  const falla = (q, r) => U.toast(di((r && DICE[r.error]) || DICE[q] || 'No se ha podido. Mira la conexión y prueba otra vez.'));
  async function pide(id) {
    const [q, r] = await api('amigos', 'POST', { id }); if (q !== 200 && q !== 201) { falla(q, r); return false; }
    A.play('pop', 1); U.toast(di(r.estado === 'amigo' ? '¡Ya sois amigos!' : 'Petición enviada. Falta que la acepte.')); await trae(); return true;
  }

  /* ---------- compartir ---------- */
  async function copia(t) { try { await navigator.clipboard.writeText(t); U.toast(di('Copiado. Pégalo donde quieras.')); } catch { U.toast(di('No se pudo copiar.')); } }
  const mensaje = id => di('Añádeme en Verbena, el juego de palabras. Mi ID es {0}: {1}', bonito(id), enlace(id));
  async function comparte(id) { if (!(await VB.app.compartir(mensaje(id)))) copia(mensaje(id)); }
  function miQR(id) {
    const q = qrcode(0, 'L'); q.addData(enlace(id)); q.make(); const n = q.getModuleCount(), k = 12, cv = h('canvas.qr', { role: 'img', 'aria-label': di('Mi QR') }); cv.width = cv.height = n * k; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#3b0a26'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect(x * k, y * k, k, k);
    const s = U.sheet(di('Mi QR'), h('div.miqr', {}, cv, h('p.small', {}, di('Que lo escanee con la cámara del móvil.')), h('b', {}, bonito(id))), U.ticket(di('Listo'), () => s.end()));
  }

  /* ---------- invitar a una sala ---------- */
  async function invita(f, sala) {
    if (!sala) return VB.screens.salaPara(f);
    const [q, r] = await api('amigos/invita', 'POST', { id: f.id, sala }); if (q !== 200) return falla(q, r);
    U.toast(di('Invitación enviada a {0}. Le llega si tiene el juego abierto.', quien(f).name));
  }
  /* En la sala: a quién invitar. */
  function botonSala(codigo) {
    if (!hay() || !datos().amigos.length) return null;
    return U.plain(di('Invitar amigos'), () => { const s = U.sheet(di('Invitar amigos'), h('ul.gente', {}, datos().amigos.map(f => fila(f, U.plain(di('Invitar'), e => { e.target.disabled = true; invita(f, codigo); })))), U.ticket(di('Listo'), () => s.end())); }, 'invitar');
  }
  const fila = (f, ...der) => { const q = quien(f); return h('li', {}, cara(q, 46), h('span.tx', {}, h('b', {}, q.name), f.f ? h('small', {}, f.visto < 90e3 ? di('Con el juego abierto') : di('Nivel {0}. {1}', nivelDe(f) + 1, puebloDe(nivelDe(f)))) : null), der); };

  /* ---------- la pantalla ---------- */
  let volver = null;
  async function pantalla(atras) {
    volver = atras || volver || VB.screens.home;
    const cuerpo = h('div.amigos-caja'), top = VB.screens.piezas.top(di('Amigos'), volver);
    const el = await U.show(() => h('main.screen.amigos.fija', {}, top, h('div.rollo', {}, cuerpo)), { scene: 'home' });
    let escrito = '';
    const pinta = () => {
      const me = VB.screens.me, d = datos(), c = VB.nube.cuenta();
      if (c && c.no) return cuerpo.replaceChildren(h('section', {}, h('p', {}, di('Para tener amigos hace falta guardar tu progreso en la nube.')), U.ticket(di('Guardar en la nube'), async () => { store.del('cuenta'); if (!(await trae())) falla(0); pinta(); })));
      if (!d.id) return cuerpo.replaceChildren(h('p.small.claro', {}, di('Conectando…')));
      const inp = h('input', { id: 'idamigo', maxlength: 9, placeholder: 'ABCD EFGH', value: escrito, autocomplete: 'off', autocapitalize: 'characters', 'aria-label': di('ID de tu amigo') });
      inp.addEventListener('input', () => { inp.value = escrito = inp.value.toUpperCase().replace(/[^A-Z0-9 ]/g, ''); });
      const anade = async () => { const id = limpio(inp.value); if (id.length !== 8) { inp.focus(); return U.toast(di('El ID tiene ocho letras o números.')); } if (await pide(id)) { escrito = ''; pinta(); } };
      inp.addEventListener('keydown', e => e.key === 'Enter' && anade());
      cuerpo.replaceChildren(...[
        h('section.tuid', {}, cara(quien({ id: d.id, n: me.name, c: me.char, a: me.acc, m: me.marco }), 70, 'wave'), h('div', {}, h('small', {}, di('Tu ID')), h('b', {}, bonito(d.id))),
          U.ticket(di('Compartir enlace'), () => comparte(d.id)), h('div.two', {}, U.plain(di('Mi QR'), () => miQR(d.id)), U.plain(di('Copiar'), () => copia(enlace(d.id))))),
        h('section', {}, h('h2', {}, di('Añadir por ID')), h('div.code', {}, inp, U.ticket(di('Añadir'), anade, { cls: 'blue' }))),
        d.piden.length ? h('section.piden', {}, h('h2', {}, di('Quieren ser tus amigos')), h('ul.gente', {}, d.piden.map(f => {
          const responde = async si => { const [q, r] = await api('amigos/responde', 'POST', { id: f.id, si }); if (q !== 200) return falla(q, r); if (si) { A.play('level', 1); U.toast(di('¡Ya sois amigos!')); } await trae(); pinta(); };
          return fila(f, U.plain(di('Aceptar'), () => responde(true), 'si'), U.icon('x', di('Rechazar'), () => responde(false)));
        }))) : null,
        h('section', {}, h('h2', {}, di('Tus amigos')), d.amigos.length ? h('ul.gente.toca', {}, d.amigos.map(f => { const li = fila(f); li.tabIndex = 0; li.setAttribute('role', 'button'); li.addEventListener('click', U.tap(() => carta(f))); return li; })) : h('p.small', {}, di('Aún no hay nadie. Comparte tu enlace.')),
          h('p.small', {}, di('Tus amigos ven tu personaje, tu nombre, tu camino, tus marcas y tus estadísticas.')))
      ].filter(Boolean));
    };
    pinta(); const ok = await trae(); if (!el.isConnected) return; if (!ok && !datos().id) { const c = VB.nube.cuenta(); if (!(c && c.no)) cuerpo.replaceChildren(h('p', {}, di('No se ha podido. Mira la conexión y prueba otra vez.')), U.plain(di('Reintentar'), () => pantalla())); else pinta(); return; } pinta();
  }
  /* La tarjeta de un amigo. */
  function carta(f) {
    const q = quien(f), n = nivelDe(f), s = U.sheet(q.name, h('div.carta-amigo', {}, cara(q, 96, 'wave'), h('p', {}, di('Nivel {0}. {1}', n + 1, puebloDe(n)))),
      U.ticket(di('Ver perfil'), () => { s.end(); perfil(f, () => pantalla()); }), U.plain(di('Invitar a una sala'), () => { s.end(); invita(f); }), U.plain(di('Cerrar'), () => s.end()));
  }
  function perfil(f, atras) {
    const S = VB.screens, { fija, top } = S.piezas, q = quien(f), n = nivelDe(f), st = f.stats || {}, F = v => (v || 0).toLocaleString(VB.idioma.loc), ficha = (v, t, x) => h('div.ficha', {}, h('b', {}, v), h('span', {}, di(t)), x ? h('small', {}, x) : null), hoy = f.reto && f.reto[clave(VB.dias.hoy())];
    const quita = () => { const s = U.sheet(di('Quitar a {0}', q.name), h('p.small', {}, di('Dejaréis de ver vuestras marcas.')), U.ticket(di('Quitar'), async () => { const [c, r] = await api('amigos/' + f.id, 'DELETE'); if (c !== 200) return falla(c, r); s.end(); await trae(); atras(); }), U.plain(di('Volver'), () => s.end())); };
    U.show(() => fija('perfil.deamigo', top(q.name, atras), [
      h('div.yo', {}, h('span.pose', {}, VB.cast.avatar(q.char, q.acc, 108, 130, 'dance')), h('div', {}, h('h2', {}, q.name), h('p', {}, di('Nivel {0}. {1}', n + 1, puebloDe(n))), h('p', {}, di('Farolillos: {0}', farolesDe(f))))),
      h('section', {}, h('h2', {}, di('Reto del día')), h('p', {}, hoy ? di('Hoy: {0} puntos', hoy.s) : di('Hoy aún no lo ha jugado.'))),
      h('section', {}, h('h2', {}, di('Estadísticas')), h('div.fichas', {}, ficha(F(st.words), 'palabras encontradas'), ficha(F(st.best), 'puntos en una fiesta', di('récord')), ficha(F(st.ronda), 'puntos en una ronda', di('récord')), ficha(F(st.uni), 'palabras únicas'), ficha(F(st.wins), 'fiestas ganadas', st.games ? di('de {0}', F(st.games)) : null), ficha(F(st.jamones), 'jamones'), st.long ? h('div.ficha.ancha', {}, h('b', {}, st.long), h('span', {}, di('su palabra más larga'))) : null)),
      U.plain(di('Quitar de amigos'), quita)
    ], U.ticket(di('Invitar a una sala'), () => invita(f))), { scene: 'home' });
  }

  /* ---------- marcadores ---------- */
  /* Cada tablero es de un idioma: en el reto solo se comparan quienes jugaron el mismo. */
  const clave = day => day + (VB.idioma.cur === 'es' ? '' : '.' + VB.idioma.cur);
  const yoF = () => { const me = VB.screens.me; return { id: 'yo', n: me.name, c: me.char, a: me.acc, m: me.marco }; };
  /* filas: {f, orden, que}. Puestos con empates 1, 1, 2. */
  function tabla(filas) {
    const L = filas.slice().sort((a, b) => b.orden - a.orden), v = L.map(x => x.orden);
    return h('ol.marcador', {}, L.map(x => { const q = x.f.id === 'yo' ? { ...quien(x.f), name: di('Tú') } : quien(x.f); return h('li' + (x.f.id === 'yo' ? '.yo' : ''), {}, h('em', {}, VB.idioma.orden(VB.rules.puesto(v, x.orden))), cara(q, 34), h('b', {}, q.name), h('span', {}, x.que)); }));
  }
  function filasNivel(n) {
    const S = VB.camino.S, mi = S.m && S.m[n], lamps = k => h('i.brillos', { 'aria-label': di('Farolillos: {0}', k) }, [0, 1, 2].map(j => h('i' + (j < k ? '.on' : ''))));
    const pon = (f, estrellas, m) => ({ f, orden: estrellas * 1e7 + ((m && m.p) || 0), que: [lamps(estrellas), m && m.p ? h('small', {}, di('{0} puntos', m.p) + (m.l && m.l !== VB.idioma.cur ? ' · ' + m.l.toUpperCase() : '')) : null] });
    const L = datos().amigos.filter(f => f.f && f.f[n]).map(f => pon(f, f.f[n], f.marcas && f.marcas[n])); if (!L.length) return [];
    if (S.f[n]) L.push(pon(yoF(), S.f[n], mi)); return L;
  }
  /* En la ficha del nivel: solo si algún amigo lo ha pasado. */
  function botonNivel(n) {
    if (!hay()) return null; const L = filasNivel(n); if (!L.length) return null;
    return U.plain(di('Marcas de tus amigos'), () => { const s = U.sheet(di('Nivel {0}', n + 1), tabla(filasNivel(n)), U.ticket(di('Listo'), () => s.end())); }, 'delosamigos');
  }
  /* En el reto del día. mio(): la marca propia de ese día. Se rellena sola al llegar los datos. */
  function marcadorReto(day, mio) {
    if (!hay()) return null; const el = h('div.cartela.deamigos');
    const pinta = () => {
      const L = datos().amigos.filter(f => f.reto && f.reto[clave(day)]).map(f => ({ f, orden: f.reto[clave(day)].s, que: di('{0} puntos', f.reto[clave(day)].s) })), yo = mio();
      if (yo) L.push({ f: yoF(), orden: yo.s, que: di('{0} puntos', yo.s) });
      el.hidden = !datos().amigos.length; if (el.hidden) return; el.replaceChildren(h('p.head', {}, di('Tus amigos')), L.length ? tabla(L) : h('p.small', {}, di('Nadie lo ha jugado todavía.')));
    };
    pinta(); trae(60e3).then(ok => { if (ok && el.isConnected) pinta(); }); return el;
  }

  /* ---------- en el camino ---------- */
  /* Sus personajes junto al nivel en el que van, hacia el lado del camino con más sitio. Varios en el mismo nivel: dos caras montadas y cuántos más. */
  function enCamino({ tierra, G, punto }) {
    if (!hay()) return; let capa = [], abierta = null;
    const cierra = () => { if (abierta) { abierta.remove(); abierta = null; } };
    const tarjeta = (f, x, y) => {
      cierra(); const q = quien(f), n = nivelDe(f), ancho = 230;
      abierta = h('div.tarjetita', { role: 'dialog', 'aria-label': q.name, style: { left: VB.clamp(x - ancho / 2, 8, G.W - ancho - 8) + 'px', top: y + 'px', width: ancho + 'px' } }, cara(q, 52, 'wave'), h('div.tx', {}, h('b', {}, q.name), h('small', {}, di('Nivel {0}. {1}', n + 1, puebloDe(n)))),
        h('div.two', {}, U.plain(di('Ver perfil'), () => perfil(f, () => VB.camino.mapa())), U.plain(di('Invitar'), () => { cierra(); invita(f); })));
      tierra.append(abierta);
    };
    const lista = (L, x, y) => { cierra(); const ancho = 230; abierta = h('div.tarjetita.varios', { role: 'dialog', style: { left: VB.clamp(x - ancho / 2, 8, G.W - ancho - 8) + 'px', top: y + 'px', width: ancho + 'px' } }, h('ul.gente.toca', {}, L.map(f => { const li = fila(f); li.tabIndex = 0; li.setAttribute('role', 'button'); li.addEventListener('click', U.tap(() => tarjeta(f, x, y))); return li; }))); tierra.append(abierta); };
    const pinta = () => {
      capa.forEach(e => e.remove()); capa = []; cierra(); const en = new Map(); for (const f of datos().amigos) { const n = nivelDe(f); if (!en.has(n)) en.set(n, []); en.get(n).push(f); }
      for (const [n, L] of en) {
        const [x, y] = punto(G, n), lado = x < G.W / 2 ? 1 : -1, px = Math.round(G.r * 1.15), ven = L.slice(0, 2), ancho = px + (ven.length - 1) * px * 0.55, cx = x + lado * (G.r * 1.05 + ancho / 2), cy = y - G.r * 0.35;
        const b = h('button.colega' + (lado < 0 ? '.izq' : ''), { type: 'button', style: { left: cx - ancho / 2 + 'px', top: cy - px / 2 + 'px', width: ancho + 'px', height: px + 'px' }, 'aria-label': L.length > 1 ? di('{0} amigos en el nivel {1}', L.length, n + 1) : di('{0}, en el nivel {1}', quien(L[0]).name, n + 1), onclick: U.tap(e => { e.stopPropagation(); if (abierta && abierta.de === n) return cierra(); const arriba = cy + px / 2 + 8; if (L.length > 1) lista(L, cx, arriba); else tarjeta(L[0], cx, arriba); abierta.de = n; }) },
          ven.map(f => cara(quien(f), px)), L.length > 2 ? h('b.mas', {}, '+' + (L.length - 2)) : null);
        tierra.append(b); capa.push(b);
      }
    };
    tierra.addEventListener('click', e => { if (abierta && !e.target.closest('.tarjetita,.colega')) cierra(); });
    pinta(); trae(30e3).then(ok => { if (ok && tierra.isConnected) pinta(); });
  }

  /* ---------- avisos con el juego abierto ---------- */
  let visto = 0;
  function punto() {
    const b = document.querySelector('.home .enlinea'); if (!b) return; const old = b.querySelector('.globo'), n = hay() ? datos().piden.length : 0; if (old) old.remove();
    if (n) b.append(h('i.globo', { 'aria-label': di('Peticiones de amistad: {0}', n) }, n));
  }
  const TRANQUILA = '.home,.menu,.camino,.amigos,.daily:not(.end),.perfil,.door';
  async function mira() {
    const c = VB.nube.cuenta(); if (!hay() || !c || c.no || document.hidden || !document.querySelector(TRANQUILA) || document.querySelector('.veil')) return;
    visto = Date.now(); const [q, r] = await api('amigos/avisos'); if (q !== 200) return;
    if (r.piden !== datos().piden.length) { await trae(); if (r.piden) U.toast(di('Tienes una petición de amistad.')); }
    const x = r.invitan && r.invitan[0]; if (!x || !document.querySelector(TRANQUILA) || document.querySelector('.veil')) return;
    const f = quien(x); A.play('level', 2); A.buzz([30, 40, 30]);
    const s = U.sheet(di('{0} te invita a su sala', f.name), h('div.carta-amigo', {}, cara(f, 96, 'wave')), U.ticket(di('Entrar'), () => { s.end(); VB.screens.entraSala(x.sala); }), U.plain(di('Ahora no'), () => s.end()));
  }
  /* Cada medio minuto, solo para quien tiene amigos o ha pedido alguno. */
  setInterval(() => { const d = datos(); if (d.id && Date.now() - visto > 29e3) mira(); }, 30e3);
  function portada() { punto(); if (hay() && VB.nube.cuenta() && Date.now() - visto > 60e3) mira(); }

  /* ---------- enlace o QR de alguien ---------- */
  function entrada() {
    const N = window.VerbenaApp; let c = '';
    if (N) c = N.amigoPendiente ? N.amigoPendiente() : ''; else { const u = new URL(location.href); c = u.searchParams.get('amigo') || ''; if (c) { u.searchParams.delete('amigo'); history.replaceState(null, '', u); } }
    c = limpio(c); if (c.length !== 8 || !hay()) return;
    if (document.querySelector('.play, .count, .rank, .intro, .lobby, .podium, .premios')) return U.toast(di('Sal de la partida y vuelve a abrir el enlace.'));
    const aqui = () => VB.screens.conNombre(() => anade(c));
    if (N || !/Android/i.test(navigator.userAgent)) return aqui();
    const app = `intent://amigo/${c}#Intent;scheme=verbena;package=es.verbena.juego;S.browser_fallback_url=${encodeURIComponent(VB.config.origen)};end`;
    const s = U.sheet(di('Añadir un amigo'), U.ticket(di('Abrir en la app'), () => { s.end(); location.href = app; }), U.plain(di('Jugar aquí'), () => { s.end(); aqui(); }));
  }
  async function anade(id) {
    await VB.carga.abierta; const [q, r] = await api('amigos/quien/' + id); if (q !== 200) return falla(q, r);
    if (r.estado === 'yo') return U.toast(di(DICE.yo)); if (r.estado === 'amigo') return U.toast(di('¡Ya sois amigos!'));
    /* En iPhone el enlace abre Safari, que no comparte cuenta con el icono de la pantalla de inicio. */
    const safari = !window.VerbenaApp && /iP(hone|ad|od)/.test(navigator.userAgent) && !navigator.standalone;
    const f = quien(r), s = U.sheet(di('¿Añadir a {0}?', f.name), h('div.carta-amigo', {}, cara(f, 96, 'wave'), safari ? h('p.small', {}, di('Si juegas desde el icono de tu pantalla de inicio, añade allí este ID: {0}', bonito(id))) : null),
      U.ticket(di('Añadir'), async () => { s.end(); if (await pide(id)) pantalla(VB.screens.home); }), U.plain(di('Ahora no'), () => s.end()));
  }
  VB.amigos = { hay, datos, trae, pantalla, invita, botonSala, botonNivel, marcadorReto, enCamino, portada, mira, entrada };
}
