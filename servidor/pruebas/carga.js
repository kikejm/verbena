/* Carga: muchas mesas de cuatro jugando a la vez. Mide lo que tarda el árbitro y cuántos mensajes gasta cada persona, que es lo que se paga.
   node pruebas/carga.js [mesas] [segundos] */
import { Movil, VB, espera } from './cliente.js';
const MESAS = +process.argv[2] || 100, DUR = +process.argv[3] || 25, cod = () => Array.from({ length: 4 }, () => 'abcdefghjklmnprstuvz'[Math.floor(Math.random() * 20)]).join('');
const T = [], malas = {}; let pal = 0, env = 0, rec = 0, fallos = 0, acaban = 0;
async function mesa(k) {
  const c = cod(), L = []; try {
    for (let i = 0; i < 4; i++) { const m = new Movil('J' + i); await m.entra(c, { crea: i ? 0 : 1 }); await m.hasta(x => x.yo, 9000, 'entrar'); L.push(m); } await espera(300); L[0].di({ t: 'empieza', plan: ['plaza'], dur: DUR, size: 16, lang: 'es' });
    await Promise.all(L.map(async m => {
      await m.hasta(x => x.g && x.g.ph === 'round', 15000, 'la ronda'); const W = [...VB.dict.solve(m.g.tab, VB.board.layout(16).nb, true)].sort(() => Math.random() - 0.5); await espera(m.g.t0 - Date.now()); let i = 0;
      /* Una persona rápida: una palabra cada tres segundos y pico. */
      while (m.ahora() < DUR * 1000 - 600 && i < W.length) { await espera(1500 + Math.random() * 3600); if (m.ahora() > DUR * 1000 - 300) break; const t = performance.now(), n = m.palabra(W[i++][1]); pal++; await new Promise(ok => { const f = x => { if ((x.t === 'mal' || (x.t === 'w' && x.id === m.yo)) && x.n === n) { m.oye.delete(f); T.push(performance.now() - t); if (x.t === 'mal') malas[x.q] = (malas[x.q] || 0) + 1; ok(); } }; m.oye.add(f); setTimeout(ok, 5000); }); }
      await espera(DUR * 1000 - m.ahora()); m.di({ t: 'fin', ep: m.g.ep }); await m.hasta(x => x.logs, 9000, 'el cierre'); acaban++;
    })); for (const m of L) { env += m.env; rec += m.rec; m.sale(); }
  } catch (e) { fallos++; if (fallos < 4) console.log(e.message); }
}
const t0 = Date.now(); await Promise.all(Array.from({ length: MESAS }, async (_, k) => { await espera(k * 8000 / MESAS); await mesa(k); })); T.sort((a, b) => a - b); const q = p => T[Math.floor(T.length * p)]?.toFixed(0);
console.log(`${MESAS} mesas, ${MESAS * 4} personas, ${((Date.now() - t0) / 1000).toFixed(0)} s. Acaban ${acaban}. Fallan ${fallos} mesas.`); console.log(`Palabras ${pal}. Respuesta: mediana ${q(0.5)} ms, 95 % ${q(0.95)} ms, 99 % ${q(0.99)} ms. Rechazadas: ${JSON.stringify(malas)}`); console.log(`Por persona en una ronda de ${DUR} s: ${(env / MESAS / 4).toFixed(1)} mensajes enviados, ${(rec / MESAS / 4).toFixed(1)} recibidos.`); process.exit(fallos ? 1 : 0);
