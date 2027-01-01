/* Anuncios. El juego solo conoce tres cosas: pausa() entre partida y partida, boton() para los que se ven a cambio de un premio, y hay().
   Quién los sirve se decide en js/config.js («anuncios»). Sin nada configurado no hay anuncios ni botones.
   Reglas de la casa: nunca al abrir el juego, nunca durante una ronda ni entre las rondas de una fiesta, y quien acaba de ver uno a cambio
   de un premio no se encuentra otro después. */
{
  const { h, di, store, wait } = VB, cfg = (VB.config && VB.config.anuncios) || {}, N = window.VerbenaApp;
  /* ESTRENO: partidas sin anuncios para quien empieza. CADA: partidas acabadas entre uno y otro. AIRE: tiempo mínimo entre dos. */
  const ESTRENO = 5, CADA = 2, AIRE = 4 * 60e3;
  /* Cuántas veces al día se puede pedir cada premio. */
  const TOPE = { regalo: 1, pinata: 2, farolillo: 3, ayuda: 5, chispas: 3 };
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]anuncios=prueba/.test(location.search);
  const S = Object.assign({ d: '', n: {} }, store.get('anuncios', {})), hoy = () => new Date().toISOString().slice(0, 10), van = q => (S.d === hoy() ? S.n[q] || 0 : 0), apunta = q => { if (S.d !== hoy()) { S.d = hoy(); S.n = {}; } S.n[q] = van(q) + 1; store.set('anuncios', S); };
  let ultimo = Date.now(), jugadas = 0, viendo = false;
  const silencio = si => { VB.audio.callado(si); viendo = si; };

  /* ---------- quién los sirve ---------- */
  /* Cada uno cumple lo mismo: ofrece(sitio, f) llama a f(ver) cuando hay un anuncio con premio listo, y ver() dice si se ha visto entero;
     corte(sitio) enseña uno entre partidas, si lo hay, y acaba cuando se cierra. */
  const PROV = {
    /* De mentira, para probar dónde y cómo salen. */
    prueba: () => {
      const enseña = premio => new Promise(fin => { let s = 5; const n = h('b', {}, s), x = h('button.plain', { type: 'button', onclick: () => { clearInterval(tm); e.remove(); fin(s <= 0); } }, 'Cerrar'), e = h('div.anuncio', { role: 'dialog', 'aria-label': 'Anuncio de prueba' }, h('small', {}, premio ? 'Anuncio con premio (prueba)' : 'Anuncio entre partidas (prueba)'), h('p', {}, 'Aquí irá el anuncio de Google'), n, x), tm = setInterval(() => { n.textContent = Math.max(0, --s); }, window.PRISA || 1000); document.body.append(e); });
      return { ofrece: (_, f) => f(() => enseña(true)), corte: () => enseña(false) };
    },
    /* La web: anuncios para juegos de Google (Ad Placement API). El consentimiento lo pide el propio aviso de Google. */
    google: () => {
      const cola = (window.adsbygoogle = window.adsbygoogle || []), pide = o => cola.push(o), s = h('script', { async: true, src: 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + cfg.google, crossorigin: 'anonymous', 'data-ad-frequency-hint': '180s' }); if (cfg.prueba) s.setAttribute('data-adbreak-test', 'on'); document.head.append(s);
      pide({ preloadAdBreaks: 'on', sound: VB.audio.on.sfx || VB.audio.on.music ? 'on' : 'off' });
      return {
        ofrece: (sitio, f) => { let visto = false, fin = () => {}; pide({ type: 'reward', name: sitio, beforeAd: () => silencio(true), afterAd: () => silencio(false), beforeReward: ver => f(() => new Promise(r => { fin = r; ver(); })), adDismissed: () => { visto = false; }, adViewed: () => { visto = true; }, adBreakDone: () => fin(visto) }); },
        corte: sitio => new Promise(r => { const t = setTimeout(r, 1500); pide({ type: 'next', name: sitio, beforeAd: () => { clearTimeout(t); silencio(true); }, afterAd: () => silencio(false), adBreakDone: () => { clearTimeout(t); r(); } }); })
      };
    },
    /* La app de Google Play: los pone AdMob desde Android y avisa con VB.anuncios.fin(visto). */
    nativa: () => { const abre = (tipo, sitio) => new Promise(r => { avisa = r; N.anuncio(tipo, sitio); }); return { ofrece: (sitio, f) => { if (N.anuncioListo('premio')) f(() => abre('premio', sitio)); }, corte: sitio => (N.anuncioListo('corte') ? abre('corte', sitio) : null) }; }
  };
  let avisa = () => {}; const quien = local ? 'prueba' : N ? (N.anunciosHay && N.anunciosHay() ? 'nativa' : '') : cfg.google && !window.claude ? 'google' : ''; let prov = null; const P = () => prov || (prov = quien ? PROV[quien]() : null);

  /* ---------- lo que usa el juego ---------- */
  /* Entre una partida y la siguiente. Casi siempre no hace nada. */
  async function pausa(sitio) {
    jugadas++; if (!P() || viendo || (VB.logros.stats.games + VB.logros.stats.rounds) < ESTRENO) return;
    /* Ya no es su estreno: en la app, momento de pedir permiso (Android solo lo enseña si hace falta y no se ha dado). */
    if (quien === 'nativa') N.anunciosPide();
    if (jugadas < CADA || Date.now() - ultimo < AIRE) return;
    jugadas = 0; ultimo = Date.now(); silencio(true); try { await P().corte(sitio); } catch { /* sin anuncio, se sigue */ } silencio(false); ultimo = Date.now();
  }
  /* Botón de «mira un anuncio y llévate esto». Solo aparece si hay uno listo y queda cupo hoy. da() entrega el premio. */
  function boton(sitio, txt, da) {
    if (!quien || van(sitio) >= TOPE[sitio]) return null; const b = h('button.plain.anu', { type: 'button', hidden: true, 'aria-label': di('Ver un anuncio: {0}', txt) }); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>'; b.append(h('span', {}, txt));
    P().ofrece(sitio, ver => { b.hidden = false; b.onclick = VB.ui.tap(async () => { if (viendo) return; b.disabled = true; silencio(true); let ok = false; try { ok = await ver(); } catch { /* no ha podido ser */ } silencio(false); ultimo = Date.now(); jugadas = 0; if (!ok) { b.remove(); return; } apunta(sitio); b.remove(); da(); }); }); return b;
  }
  /* En Europa se puede cambiar de idea sobre el uso de datos. En la web, el aviso de Google trae su propio enlace. */
  const ajuste = () => (quien === 'nativa' && N.anunciosOpciones() ? h('div.version', {}, h('span', {}, di('Datos y anuncios')), h('button', { type: 'button', onclick: VB.ui.tap(() => N.anunciosAbreOpciones()) }, di('Cambiar'))) : null);
  VB.anuncios = { pausa, boton, ajuste, hay: () => !!quien, quien, fin: v => { const f = avisa; avisa = () => {}; f(!!v); } };
}
