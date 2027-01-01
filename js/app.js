/* Puente con la app instalada: actualizaciones, pantalla encendida, compartir y botón «atrás». En el navegador hace lo mismo con el service worker. */
{
  const N = window.VerbenaApp, { h, di } = VB; let sw = null, fila = null, inter = null;
  const estado = () => { try { return N ? JSON.parse(N.estado()) : { version: VB.config.version, lista: sw ? 1 : 0, origen: !!navigator.serviceWorker }; } catch { return {}; } };
  const DICE = { 'al-dia': 'Ya tienes la última versión.', error: 'No se ha podido comprobar. Mira la conexión y prueba otra vez.', 'sin-origen': 'Esta copia no tiene de dónde actualizarse.', permiso: 'Permite instalar apps de esta fuente y vuelve a pulsar Actualizar.' };
  const hay = () => { const e = estado(); return !!(e.lista || e.apk); };
  /* Instalada con el APK de la web y ya está en Google Play: un toque abre su ficha y se actualiza encima, con el progreso puesto. */
  const muda = () => !!(N && VB.config.tienda && !estado().play), sale = u => { if (N) location.href = u; else window.open(u, '_blank', 'noopener'); };
  /* Llega desde Android cuando termina una búsqueda o hay algo listo. */
  function aviso(q) { if (q === 'avisos') return ajusta(); if (DICE[q]) VB.ui.toast(di(DICE[q])); pinta(); }
  function aplicar() { if (N) { VB.ui.toast(di('Preparando la versión nueva…')); N.aplicar(); } else if (sw) sw.postMessage('ya'); }
  function pinta() {
    /* Se ha abierto tocando la notificación: se actualiza sin preguntar, salvo a media partida. */
    if (N && estado().ya && document.querySelector('.home')) return aplicar();
    if (fila && fila.isConnected) fila.replaceWith(ajustes()); const home = document.querySelector('.home nav'), old = document.querySelector('.nueva'), nueva = hay(); if (old) old.remove(); if (!home || !(nueva || muda())) return;
    home.prepend(nueva ? h('button.nueva', { type: 'button', onclick: VB.ui.tap(aplicar) }, h('b', {}, di('Hay una versión nueva')), h('span', {}, di('Actualizar'))) : h('button.nueva', { type: 'button', onclick: VB.ui.tap(() => sale(VB.config.tienda)) }, h('b', {}, di('Verbena ya está en Google Play')), h('span', {}, di('Pasar'))));
  }
  function ajustes() { const e = estado(); fila = h('div.version', {}, h('span', {}, di('Versión {0}', (e.app ? e.app + '.' : '') + (e.version || VB.config.version))), hay() ? h('button', { type: 'button', onclick: VB.ui.tap(aplicar) }, di('Actualizar')) : e.origen ? h('button', { type: 'button', onclick: VB.ui.tap(() => { if (N) N.buscar(); else busca(true); }) }, di('Buscar novedades')) : null, h('button', { type: 'button', onclick: VB.ui.tap(() => sale(VB.config.origen + 'privacidad.html')) }, di('Privacidad'))); return fila; }
  /* Notificaciones, todas o ninguna: versión nueva (app de Android 2.1 o posterior) y reto del día (2.3). */
  const avisa = !!(N && N.avisosEstado), quiere = () => avisa && N.avisosEstado() === 'si';
  /* Recordatorio del reto del día (app 2.3 o posterior): por la mañana y, si no se ha jugado, por la noche. Lo pone Android, sin internet. */
  const recuerdaApp = !!(N && N.retoDatos);
  function ajusta() { if (inter) inter.setAttribute('aria-checked', String(quiere())); }
  function recuerda() {
    if (!recuerdaApp) return; const D = VB.dias, n = D.racha();
    N.retoDatos(JSON.stringify({ jugado: VB.logros.stats.day || '', racha: n, textos: {
      manana: [di('El reto de hoy ya está aquí'), di('Dos minutos y tres farolillos por encender.')],
      noche: [di('Última oportunidad para el reto de hoy'), di('Se acaba a medianoche.')],
      racha: [n === 1 ? di('No pierdas tu racha') : di('No pierdas tu racha de {0} días', n), di('El reto de hoy se acaba a medianoche.')] } }));
  }
  /* Se ha tocado el recordatorio: derecho al reto, salvo a media partida. */
  function alReto() { if (recuerdaApp && N.retoPendiente() && !document.querySelector('.play, .count, .rank, .intro, .lobby, .podium, .premios, .daily')) VB.screens.alReto(); }
  const interruptor = () => { if (!avisa) return null; inter = h('button.switch', { type: 'button', role: 'switch', 'aria-checked': String(quiere()), onclick: VB.ui.tap(() => { N.avisar(!quiere()); setTimeout(ajusta, 150); }) }, h('span', {}, di('Notificaciones')), h('i')); return h('div.toggles', {}, inter); };
  function textos() { if (avisa) N.textosAviso(di('Hay una versión nueva'), di('Toca para actualizar.'), di('Notificaciones'), VB.idioma.cur === 'es'); }
  /* Android 13 pide permiso para notificar. Se pregunta una vez, ya jugada la primera partida y explicando para qué. */
  function invita() {
    textos(); recuerda(); const k = recuerdaApp ? 'avisoreto' : 'avisos'; if (!avisa || N.avisosEstado() !== 'falta' || VB.store.get(k, 0) || !VB.logros.stats.games) return;
    VB.carga.abierta.then(() => setTimeout(() => { if (!document.querySelector('.home') || document.querySelector('.veil')) return; VB.store.set(k, 1); const s = VB.ui.sheet(di('¿Te avisamos?'), h('p', {}, recuerdaApp ? di('Por la mañana, del reto del día, y por la noche si aún no lo has jugado. También de las versiones nuevas.') : di('Cuando haya una versión nueva te llegará una notificación. Nada más.')), VB.ui.ticket(di('Sí, avísame'), () => { s.end(); N.avisar(true); }), VB.ui.plain(di('Ahora no'), () => s.end())); }, 1400));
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
