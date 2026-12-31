/* Puente con la app instalada: actualizaciones, pantalla encendida, compartir y botón «atrás». En el navegador hace lo mismo con el service worker. */
{
  const N = window.VerbenaApp, { h, di } = VB; let sw = null, fila = null, inter = null, interReto = null;
  const estado = () => { try { return N ? JSON.parse(N.estado()) : { version: VB.config.version, lista: sw ? 1 : 0, origen: !!navigator.serviceWorker }; } catch { return {}; } };
  const DICE = { 'al-dia': 'Ya tienes la última versión.', error: 'No se ha podido comprobar. Mira la conexión y prueba otra vez.', 'sin-origen': 'Esta copia no tiene de dónde actualizarse.', permiso: 'Permite instalar apps de esta fuente y vuelve a pulsar Actualizar.' };
  const hay = () => { const e = estado(); return !!(e.lista || e.apk); };
  /* Llega desde Android cuando termina una búsqueda o hay algo listo. */
  function aviso(q) { if (q === 'avisos') return ajusta(); if (DICE[q]) VB.ui.toast(di(DICE[q])); pinta(); }
  function aplicar() { if (N) { VB.ui.toast(di('Preparando la versión nueva…')); N.aplicar(); } else if (sw) sw.postMessage('ya'); }
  function pinta() {
    /* Se ha abierto tocando la notificación: se actualiza sin preguntar, salvo a media partida. */
    if (N && estado().ya && document.querySelector('.home')) return aplicar();
    if (fila && fila.isConnected) fila.replaceWith(ajustes()); const home = document.querySelector('.home nav'), old = document.querySelector('.nueva'); if (!hay()) { old && old.remove(); return; }
    if (home && !old) home.prepend(h('button.nueva', { type: 'button', onclick: VB.ui.tap(aplicar) }, h('b', {}, di('Hay una versión nueva')), h('span', {}, di('Actualizar'))));
  }
  function ajustes() { const e = estado(); fila = h('div.version', {}, h('span', {}, di('Versión {0}', (e.app ? e.app + '.' : '') + (e.version || VB.config.version))), hay() ? h('button', { type: 'button', onclick: VB.ui.tap(aplicar) }, di('Actualizar')) : e.origen ? h('button', { type: 'button', onclick: VB.ui.tap(() => { if (N) N.buscar(); else busca(true); }) }, di('Buscar novedades')) : null); return fila; }
  /* Notificación de versión nueva (solo en la app de Android 2.1 o posterior). */
  const avisa = !!(N && N.avisosEstado), quiere = () => avisa && N.avisosEstado() === 'si';
  /* Recordatorio del reto del día (app 2.3 o posterior): por la mañana y, si no se ha jugado, por la noche. Lo pone Android, sin internet. */
  const recuerdaApp = !!(N && N.retoEstado), quiereReto = () => recuerdaApp && N.retoEstado() === 'si';
  function ajusta() { if (inter) inter.setAttribute('aria-checked', String(quiere())); if (interReto) interReto.setAttribute('aria-checked', String(quiereReto())); }
  function recuerda() {
    if (!recuerdaApp) return; const D = VB.dias, n = D.racha();
    N.retoDatos(JSON.stringify({ jugado: VB.logros.stats.day || '', racha: n, canal: di('Reto del día'), textos: {
      manana: [di('El reto de hoy ya está aquí'), di('Dos minutos y tres farolillos por encender.')],
      noche: [di('Última oportunidad para el reto de hoy'), di('Se acaba a medianoche.')],
      racha: [n === 1 ? di('No pierdas tu racha') : di('No pierdas tu racha de {0} días', n), di('El reto de hoy se acaba a medianoche.')] } }));
  }
  /* Se ha tocado el recordatorio: derecho al reto, salvo a media partida. */
  function alReto() { if (recuerdaApp && N.retoPendiente() && !document.querySelector('.play, .count, .rank, .intro, .lobby, .podium, .premios, .daily')) VB.screens.alReto(); }
  const interruptor = () => { if (!avisa) return null; interReto = recuerdaApp ? h('button.switch', { type: 'button', role: 'switch', 'aria-checked': String(quiereReto()), onclick: VB.ui.tap(() => { N.retoRecordar(!quiereReto()); setTimeout(ajusta, 150); }) }, h('span', {}, di('Recordar el reto del día')), h('i')) : null; inter = h('button.switch', { type: 'button', role: 'switch', 'aria-checked': String(quiere()), onclick: VB.ui.tap(() => { N.avisar(!quiere()); setTimeout(ajusta, 150); }) }, h('span', {}, di('Avisar de versiones nuevas')), h('i')); return h('div.toggles', {}, interReto, inter); };
  function textos() { if (avisa) N.textosAviso(di('Hay una versión nueva'), di('Toca para actualizar.'), di('Versiones nuevas'), VB.idioma.cur === 'es'); }
  /* Android 13 pide permiso para notificar. Se pregunta una vez, ya jugada la primera partida y explicando para qué. */
  function invita() {
    textos(); recuerda(); if (recuerdaApp) return invitaReto(); if (!avisa || N.avisosEstado() !== 'falta' || VB.store.get('avisos', 0) || !VB.logros.stats.games) return;
    setTimeout(() => { if (!document.querySelector('.home') || document.querySelector('.veil')) return; VB.store.set('avisos', 1); const s = VB.ui.sheet(di('¿Te avisamos?'), h('p', {}, di('Cuando haya una versión nueva te llegará una notificación. Nada más.')), VB.ui.ticket(di('Sí, avísame'), () => { s.end(); N.avisar(true); }), VB.ui.plain(di('Ahora no'), () => s.end())); }, 1400);
  }
  /* Con recordatorio, una sola pregunta para todo. Quien ya lo haya encendido en Ajustes no la ve. */
  function invitaReto() {
    if (N.retoEstado() !== 'no' || VB.store.get('avisoreto', 0) || !VB.logros.stats.rounds) return;
    setTimeout(() => { if (!document.querySelector('.home') || document.querySelector('.veil')) return; VB.store.set('avisoreto', 1); const s = VB.ui.sheet(di('¿Te recordamos el reto?'), h('p', {}, di('Un aviso por la mañana y otro por la noche si aún no lo has jugado.')), N.avisosEstado() === 'falta' ? h('p.small', {}, di('También te avisaremos de las versiones nuevas.')) : null, VB.ui.ticket(di('Sí, avísame'), () => { s.end(); N.retoRecordar(true); }), VB.ui.plain(di('Ahora no'), () => s.end())); }, 1400);
  }
  /* Versión web instalada: el service worker descarga lo nuevo y espera permiso para entrar. */
  function busca(pedida) { navigator.serviceWorker && navigator.serviceWorker.getRegistration().then(r => (r ? r.update().then(() => { if (pedida && !r.installing && !r.waiting) aviso('al-dia'); }) : pedida && aviso('error'))).catch(() => pedida && aviso('error')); }
  function web() {
    if (N || window.claude || !('serviceWorker' in navigator) || !(location.protocol === 'https:' || location.hostname === 'localhost') || /[?&]mock/.test(location.search)) return;
    navigator.serviceWorker.register('sw.js').then(r => { const ojo = w => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { sw = w; pinta(); } }); if (r.waiting && navigator.serviceWorker.controller) { sw = r.waiting; pinta(); } ojo(r.installing); r.addEventListener('updatefound', () => ojo(r.installing)); }).catch(() => {});
    let una = false; const antes = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (antes && !una) { una = true; location.reload(); } }); document.addEventListener('visibilitychange', () => { if (!document.hidden) busca(false); });
  }
  /* «Atrás»: cierra la hoja abierta, pulsa el botón de volver o, en plena ronda, la pausa. */
  function atras() { const v = [...document.querySelectorAll('.veil:not(.bye)')].pop(); if (v) { v.cierra && v.cierra(); return true; } const b = document.querySelector('.screen .volver, .play .pausa'); if (b) { b.click(); return true; } return !document.querySelector('.home'); }
  const compartir = async t => { if (N) return N.compartir(t), true; if (navigator.share) try { await navigator.share({ text: t }); return true; } catch (e) { if (e.name === 'AbortError') return true; } return false; };
  let bloqueo = null; const despierto = async si => { if (N) return N.despierto(si); try { if (si && navigator.wakeLock) bloqueo = await navigator.wakeLock.request('screen'); else if (bloqueo) { bloqueo.release(); bloqueo = null; } } catch { /* sin permiso */ } };
  VB.app = { nativa: !!N, estado, aviso, pinta, ajustes, interruptor, invita, recuerda, alReto, atras, compartir, despierto, listo: () => { if (N) N.listo(); web(); pinta(); } };
}
