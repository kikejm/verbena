/* Arranque. */
{
  const { $, store } = VB;
  const start = async state => {
    const nube = VB.nube.arranca(), lengua = Promise.all([VB.idioma.usa(VB.idioma.inicio), VB.dict.use(VB.idioma.inicio)]); lengua.catch(() => {}); VB.audio.set(store.get('sound', {})); VB.scene.start($('#bg')); VB.carga.asoma(); VB.fx.start($('#fx')); VB.cast.start();
    try { await Promise.race([Promise.all(['40px Shrikhand', '800 40px Gabarito'].map(f => document.fonts.load(f, 'AñQ'))), VB.wait(2500)]); } catch { /* letra de reserva */ } VB.carga.pon(0.08);
    try { await Promise.race([Promise.all([VB.art.load(VB.carga.tramo(0.08, 0.6)), VB.cast.load(VB.carga.tramo(0.08, 0.6))]), VB.wait(12000)]); } catch (e) { console.warn('Falta arte: ' + e.message); }
    await VB.wait(30); await nube; try { await lengua; } catch { const n = VB.idioma.falta() + 1; VB.idioma.falta(n); await VB.wait(1500 * Math.min(n, 6)); location.reload(); return; } VB.idioma.falta(0); VB.carga.pon(0.64); $('#gira b').textContent = VB.di('Gira el móvil para jugar en vertical'); if (state && state.fiesta) store.set('fiesta', state.fiesta); const home = await VB.screens.home(); home.classList.add('primera'); VB.net.ready(); VB.app.listo(); await VB.carga.termina(home); VB.screens.invitacion(); VB.app.alReto();
  };
  addEventListener('pointerdown', () => VB.audio.boot(), { capture: true });
  addEventListener('contextmenu', e => { if (e.target.tagName === 'CANVAS') e.preventDefault(); });
  document.addEventListener('gesturestart', e => e.preventDefault());
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ fiesta: store.get('fiesta', null) }));
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
  /* Fuera de claude.ai se instala como app y funciona sin conexión. */
  if (!window.claude && !window.VerbenaApp && /^http/.test(location.protocol)) for (const [rel, href] of [['manifest', 'manifest.webmanifest'], ['icon', 'icons/icon-192.png'], ['apple-touch-icon', 'icons/icon-180.png']]) document.head.append(VB.h('link', { rel, href }));
}
