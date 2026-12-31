/* El reto del día: días seguidos jugados, sus medallas y premios, y la semana para jugar los de otros días. */
{
  const { h, di, store } = VB, U = VB.ui, P = VB.premios, LG = VB.logros, stats = LG.stats;
  const METAS = [3, 7, 14, 30, 60, 100, 365], PREMIOS = { 3: 'conf:farolillos', 7: 'marco:farolillos', 14: 'azul:gala', 30: 'char:poma' }, DESDE = '2026-12-01';
  const clave = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  const fecha = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const mas = (k, n) => { const d = fecha(k); d.setDate(d.getDate() + n); return clave(d); };
  const hoy = () => clave(new Date()), nivel = n => METAS.filter(m => n >= m).length;

  /* Quien ya jugaba: la racha y el récord salen de los días guardados. */
  if (!stats.dv) {
    const dias = new Set(); try { for (const k of Object.keys(localStorage)) { const m = k.match(/^verbena\.reto\.(\d{4}-\d\d-\d\d)/); if (m) dias.add(m[1]); } } catch { /* sin guardado */ }
    let run = 0, max = 0, prev = ''; for (const d of [...dias].sort()) { run = prev && mas(prev, 1) === d ? run + 1 : 1; max = Math.max(max, run); prev = d; if (d === stats.day) stats.streak = Math.max(stats.streak, run); }
    stats.dmax = Math.max(max, stats.streak); stats.dv = 1; LG.guarda();
  }
  /* La racha sigue viva si se jugó hoy o ayer. */
  const racha = () => (stats.day && stats.day >= mas(hoy(), -1) ? stats.streak : 0);
  const premia = () => { for (const m in PREMIOS) if (stats.dmax >= Number(m)) P.da(PREMIOS[m]); };
  for (const m in PREMIOS) P.origen(PREMIOS[m], () => di('Reto del día: {0} días seguidos', Number(m)));
  premia();
  /* Se ha jugado el reto de hoy. Devuelve lo ganado, o null si hoy ya contaba. */
  function apunta(day) {
    if (stats.day >= day) return null;
    stats.streak = stats.day === mas(day, -1) ? stats.streak + 1 : 1; stats.day = day;
    const meta = METAS.includes(stats.streak) && stats.streak > stats.dmax ? stats.streak : 0, chispas = Math.min(20, stats.streak * 2);
    stats.dmax = Math.max(stats.dmax, stats.streak); LG.guarda(); premia(); VB.temporada.chispas(chispas);
    return { n: stats.streak, meta, chispas };
  }

  /* ---------- piezas ---------- */
  const llama = n => h('img.llama' + (n ? '' : '.off'), { src: `img/racha/r${nivel(n)}.webp`, alt: '', draggable: 'false' });
  const medalla = (m, ya) => h('span.medallon' + (ya ? '' : '.no'), {}, h('img', { src: `img/logros/log_${METAS.indexOf(m) + 1}.webp`, alt: '', draggable: 'false' }), h('b', {}, m));
  const premio = (m, px) => { const id = PREMIOS[m]; if (!id) return medalla(m, true); const [t, k] = id.split(':'); return P.vista(t, k, t === 'char' ? px * 1.3 : px, VB.screens.me); };
  const queNombre = m => { const id = PREMIOS[m]; if (!id) return di('Medalla'); const [t, k] = id.split(':'); return P.nombre(t, k); };
  const faltan = n => (n === 1 ? di('Falta 1 día') : di('Faltan {0} días', n));

  /* La franja de la racha: el icono, los días y lo siguiente que se gana. Al tocarla, todo el recorrido. */
  function franja() {
    const n = racha(), sig = METAS.find(m => m > n), de = [...METAS].reverse().find(m => m <= n) || 0;
    return h('button.diario', { type: 'button', onclick: U.tap(recorrido) }, llama(n), h('span.nd', {}, h('b', {}, n), h('small', {}, di(n === 1 ? 'día seguido' : 'días seguidos'))),
      sig ? h('span.sig', {}, h('span.cosa', {}, premio(sig, 46)), h('small', {}, faltan(sig - n)), h('span.barra', {}, h('i', { style: { transform: `scaleX(${(n - de) / (sig - de)})` } }))) : h('span.sig', {}, h('small', {}, di('Todas las medallas'))));
  }
  function recorrido() {
    const s = U.sheet(di('Premios de la racha'), h('p.small', {}, di('Juega el reto de hoy cada día. Si fallas uno, la racha vuelve a empezar.')),
      h('ol.hitos', {}, METAS.map((m, i) => { const ya = stats.dmax >= m; return h('li' + (ya ? '.ya' : ''), {}, medalla(m, ya), h('img.llama', { src: `img/racha/r${i + 1}.webp`, alt: '' }), h('span.tx', {}, h('b', {}, di('{0} días', m)), h('small', {}, queNombre(m))), PREMIOS[m] ? h('span.cosa', {}, premio(m, 46)) : h('span')); })),
      U.ticket(di('Listo'), () => s.end()));
  }
  /* Las siete medallas en fila, para el perfil. */
  const vitrina = () => h('div.vitrina', {}, METAS.map(m => medalla(m, stats.dmax >= m)));
  /* El reto en la portada: el calendario, siempre a la vista, y la racha asomando a su lado. El 1 dice que el de hoy está por jugar. */
  const jugado = () => (stats.day || '') >= hoy(); let abre = null;
  function marca(f) {
    if (f) abre = f; const n = racha(), ya = jugado();
    return h('button.delreto' + (ya ? '.ya' : ''), { type: 'button', 'aria-label': n > 1 ? di('Reto del día: {0} días seguidos', n) : di('Reto del día'), onclick: U.tap(abre) }, n ? h('span.enracha', {}, h('b', {}, n), llama(n)) : null, h('span.cal', {}, h('img', { src: 'img/logros/lg_retos.webp', alt: '', draggable: 'false' })), h('b.nota', {}, ya ? '✓' : 1));
  }
  /* El juego se quedó abierto y ya es otro día. */
  document.addEventListener('visibilitychange', () => { const b = !document.hidden && document.querySelector('.home>.delreto'); if (b) b.replaceWith(marca()); });

  /* Una semana, de lunes a domingo. luces(día) da los farolillos encendidos, o null si no se ha jugado. */
  function semana(luces, elige) {
    let sel = hoy(), lunes = mas(sel, -((fecha(sel).getDay() + 6) % 7)); const el = h('div.semana');
    const pinta = () => {
      const loc = VB.idioma.loc, t = hoy(), corto = k => fecha(k).toLocaleDateString(loc, { day: 'numeric', month: 'short' });
      const ir = (n, cls, txt, off) => { const b = U.icon(cls, di(txt), () => { lunes = mas(lunes, n); pinta(); }, 'ir'); b.disabled = off; return b; };
      el.replaceChildren(h('div.mes', {}, ir(-7, 'left', 'Semana anterior', lunes <= DESDE), h('b', {}, corto(lunes) + ' – ' + corto(mas(lunes, 6))), ir(7, 'right', 'Semana siguiente', mas(lunes, 7) > t)),
        h('div.dias', {}, [0, 1, 2, 3, 4, 5, 6].map(i => { const k = mas(lunes, i), n = k > t || k < DESDE ? null : luces(k), d = fecha(k);
          return h('button' + (n === null ? '' : '.hecho') + (k === t ? '.hoy' : ''), { type: 'button', disabled: k > t || k < DESDE, 'aria-pressed': String(k === sel), 'aria-label': d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' }), onclick: U.tap(() => { sel = k; elige(k); pinta(); }) },
            h('small', {}, d.toLocaleDateString(loc, { weekday: 'narrow' })), h('b', {}, d.getDate()), h('span', { 'aria-hidden': 'true' }, [0, 1, 2].map(j => h('i' + (n > j ? '.lit' : ''))))); })));
    };
    pinta(); return el;
  }
  VB.dias = { METAS, PREMIOS, hoy, fecha, mas, racha, nivel, apunta, llama, medalla, franja, vitrina, marca, jugado, semana };
}
