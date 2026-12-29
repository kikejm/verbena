/* Carga el guion y deja window.pinta(n): pinta el fotograma n. */
import { Motor } from './motor.js';
const q = new URLSearchParams(location.search), g = q.get('guion');
try {
  const T = await (await fetch(`/voz/${g}/tiempos.json`)).json(), M = new Motor(T, +(q.get('esc') || 1)); await M.arranca();
  const G = (await import(`/videos/guiones/${g}.js`)).default; await G(M); await M.prepara(); window.M = M; window.dur = M.dur; window.sonidos = M.sonidos; window.listo = 1;
} catch (e) { window.fallo = String(e && e.stack || e); console.error(e); }
