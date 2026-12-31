/* Un solo reloj para toda la app. Antes cada pieza tenía el suyo y todas trabajaban en todos los cuadros de la pantalla, fueran
   60, 90 o 120 por segundo. Aquí se reparten: lo que se toca va a 60, los personajes a 60 y el decorado a 30, en cuadros alternos
   para que ninguno cargue con todo. Si el móvil no llega, baja la definición del decorado y, en último caso, todo a 30 fijos,
   que se ve mejor que un 45 a tirones. Lo aprendido se guarda para el siguiente arranque. */
{
  const T = []; let cargando = true, prueba = false, conforme = false, peor = 0, per = 16.67, div = 1, prev = 0, ult = 0, golpe = 0, corre = false, toque = 0, M = [], suma = 0, llevo = -900, vistos = 0, antes = 0, fijo = false, gasto = 0;
  const G = VB.store.get('ritmo', {}), hoy = new Date().toDateString(), vale = G.v === VB.config.version;
  /* cada día se prueba un escalón más arriba: quizá aquella vez el móvil andaba liado con otra cosa */
  VB.nivel = vale ? Math.max(0, (G.nivel || 0) - (G.dia === hoy ? 0 : 1)) : 0; let treinta = vale && G.dia === hoy && !!G.treinta;
  const cambios = [], guarda = () => VB.store.set('ritmo', { v: VB.config.version, nivel: VB.nivel, treinta, dia: hoy });
  /* pantallas de más de 100 Hz: uno de cada dos (o tres) cuadros, para no pasar de unos 60 */
  const reparte = () => { const hz = 1000 / per, b = hz > 100 ? Math.round(hz / 60) : 1; div = b * (treinta ? Math.max(1, Math.round(hz / b / 30)) : 1); };
  /* cada cuántos golpes le toca a cada clase: 0 lo que se toca, 1 personajes, 2 decorado. Tras un rato sin tocar nada, los personajes van también a 30. */
  const cada = c => { if (!c) return 1; const hz = 1000 / (per * div); return Math.max(1, Math.round(hz / (c === 1 && performance.now() - toque < 25000 ? 60 : 30))); };
  function pon(f, c = 0) { const t = { f, c, fase: T.filter(x => x.c === c).length, antes: performance.now() }; T.push(t); if (!corre) { corre = true; prev = 0; requestAnimationFrame(paso); } return t; }
  const quita = t => { const i = T.indexOf(t); if (i >= 0) T.splice(i, 1); };

  function paso(now) {
    if (!T.length) { corre = false; return; } requestAnimationFrame(paso); const d = prev ? now - prev : 0; prev = now; if (d > 1 && d < 250) periodo(d);
    const e = now - ult; if (e < per * (div - 0.5)) return; if (e < 400) vigila(e, e / (per * div)); ult = now; golpe++; const t0 = performance.now();
    for (const t of [...T]) { if ((golpe + t.fase) % cada(t.c)) continue; const dt = Math.max(0, (now - t.antes) / 1000); t.antes = now; let sigue; try { sigue = t.f(now, dt); } catch (e) { console.error(e); } if (sigue === false) quita(t); }
    gasto += (performance.now() - t0 - gasto) * 0.05;
  }
  /* El periodo de la pantalla es el del cuadro rápido, no la media: así una mala racha no lo engaña. */
  function periodo(d) { M.push(d); if (M.length < 24) return; const s = M.sort((a, b) => a - b)[5]; M = []; if (s < per * 0.9 || (s > per * 1.2 && llevo < 0)) { per = VB.clamp(s, 6, 34); reparte(); } }
  /* r: lo que ha tardado el golpe respecto a lo que debía. Cada dos segundos de reloj (no de cuadros: el que va lento tardaría el triple en notarlo) se hace balance: si va justo, se baja un escalón y se mira si ha servido. */
  function vigila(ms, r) {
    if (cargando || fijo || (llevo += ms) <= 0) return; suma += r; vistos++; peor = Math.max(peor, r); if (llevo < (prueba ? 700 : 2000)) return; /* en la prueba, que es corta, un tropiezo suelto no cuenta */ const m = prueba && vistos > 2 ? (suma - peor) / (vistos - 1) : suma / vistos; suma = vistos = peor = 0; llevo = prueba ? -150 : -350; if ((conforme = m < 1.15)) return;
    if (VB.nivel < 2) { if (!VB.nivel) antes = m; VB.nivel++; } else if (!treinta) { treinta = true; if (antes && m > antes * 0.9) VB.nivel = 0; /* bajar definición no servía: se devuelve */ } else if (VB.nivel < 3) VB.nivel++; else fijo = true; reparte(); avisa();
  }
  function avisa() { guarda(); cambios.forEach(f => f()); }
  addEventListener('pointerdown', () => { toque = performance.now(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { VB.ritmo.vuelta++; prev = 0; llevo = -900; vistos = 0; M = []; suma = 0; });
  reparte(); VB.ritmo = { pon, quita, /* Mientras se carga no se juzga al móvil. Al final, aún tapado, se le prueba (true) para que el cambio de definición no se vea; luego sigue como siempre (false). */ juzga: v => { cargando = false; prueba = v; conforme = false; llevo = v ? -100 : -900; vistos = suma = peor = 0; toque = performance.now(); }, get cargando() { return cargando; }, get conforme() { return conforme || fijo; }, vuelta: 0, get golpe() { return golpe; }, alCambiar: f => cambios.push(f), get estado() { return { hz: Math.round(1000 / per), div, nivel: VB.nivel, treinta, tareas: T.length, gasto: +gasto.toFixed(1) }; } };
}
