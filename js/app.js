/* Puente con la app instalada: actualizaciones, pantalla encendida, compartir y botón «atrás». En el navegador hace lo mismo con el service worker. */
{
  const N = window.VerbenaApp, { h, di } = VB; let sw = null, fila = null;
  const estado = () => { try { return N ? JSON.parse(N.estado()) : { version: VB.config.version, lista: sw ? 1 : 0, origen: !!navigator.serviceWorker }; } catch { return {}; } };
  const DICE = { 'al-dia': 'Ya tienes la última versión.', error: 'No se ha podido comprobar. Mira la conexión y prueba otra vez.', 'sin-origen': 'Esta copia no tiene de dónde actualizarse.', permiso: 'Permite instalar apps de esta fuente y vuelve a pulsar Actualizar.' };
  const hay = () => { const e = estado(); return !!(e.lista || e.apk); };
  /* Llega desde Android cuando termina una búsqueda o hay algo listo. */
  function aviso(q) { if (DICE[q]) VB.ui.toast(di(DICE[q])); pinta(); }
  function aplicar() { if (N) { VB.ui.toast(di('Preparando la versión nueva…')); N.aplicar(); } else if (sw) sw.postMessage('ya'); }
  function pinta() {
    if (fila && fila.isConnected) fila.replaceWith(ajustes()); const home = document.querySelector('.home nav'), old = document.querySelector('.nueva'); if (!hay()) { old && old.remove(); return; }
    if (home && !old) home.prepend(h('button.nueva', { type: 'button', onclick: VB.ui.tap(aplicar) }, h('b', {}, di('Hay una versión nueva')), h('span', {}, di('Actualizar'))));
  }
  function ajustes() { const e = estado(); fila = h('div.version', {}, h('span', {}, di('Versión {0}', (e.app ? e.app + '.' : '') + (e.version || VB.config.version))), hay() ? h('button', { type: 'button', onclick: VB.ui.tap(aplicar) }, di('Actualizar')) : e.origen ? h('button', { type: 'button', onclick: VB.ui.tap(() => { if (N) N.buscar(); else busca(true); }) }, di('Buscar novedades')) : null); return fila; }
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
  VB.app = { nativa: !!N, estado, aviso, pinta, ajustes, atras, compartir, despierto, listo: () => { if (N) N.listo(); web(); pinta(); } };
}
