/* Idiomas. El español está en el propio código y hace de clave: di('Ronda {0} de {1}', 2, 3). Los demás, en js/textos/. */
{
  const IDIOMAS = {
    es: { n: 'Español', loc: 'es-ES', abre: 'Colgando los farolillos', practica: ['mirofesalatocenu', 'fiesta'] },
    ca: { n: 'Català', loc: 'ca-ES', abre: 'Pengem els fanalets', practica: ['senofstrerannpic', 'festa'] },
    en: { n: 'English', loc: 'en-GB', abre: 'Hanging the lanterns', practica: ['eaeeprthetyesala', 'party'] },
    fr: { n: 'Français', loc: 'fr-FR', abre: 'On accroche les lampions', practica: ['catednstetecrram', 'danse'] },
    de: { n: 'Deutsch', loc: 'de-DE', abre: 'Wir hängen die Lampions auf', practica: ['mennfiedenrhhsei', 'feiern'] },
    it: { n: 'Italiano', loc: 'it-IT', abre: 'Appendiamo le lanterne', practica: ['dealfstnetaoorrl', 'festa'] },
    pt: { n: 'Português', loc: 'pt-PT', abre: 'A pendurar os lampiões', practica: ['peiofstnaraoeltu', 'festa'] }
  };
  const CARGA = {}, script = src => CARGA[src] || (CARGA[src] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete CARGA[src]; s.remove(); no(Error(src)); }; document.head.append(s); }));
  /* El elegido en Ajustes; si no, el del móvil, que se guarda al abrir por primera vez. Quien ya jugaba antes de haber idiomas sigue en español. */
  function primero() {
    if (falta() > 2) return 'es'; const g = VB.store.get('idioma', null); if (IDIOMAS[g]) return g; if (VB.store.get('yo', null)) return 'es';
    const l = delMovil(); VB.store.set('idioma', l); return l;
  }
  function delMovil() {
    for (const l of navigator.languages || [navigator.language || 'es']) { const k = l.slice(0, 2).toLowerCase(); if (IDIOMAS[k]) return k; if (k === 'gl' || k === 'eu') return 'es'; }
    return 'en';
  }
  /* Veces seguidas que no se ha podido cargar el idioma: se vuelve a intentar y, a la tercera, se abre en español sin cambiar el guardado. */
  function falta(n) { try { if (n !== undefined) sessionStorage.setItem('verbena-falta', n); return +sessionStorage.getItem('verbena-falta') || 0; } catch { return 0; } }
  const O = { cur: 'es', T: null };
  const di = (s, ...v) => { const t = (O.T && O.T[s]) || s; return v.length ? t.replace(/\{(\d)\}/g, (_, i) => v[i]) : t; };
  const pon = l => { O.cur = l; O.T = l === 'es' ? null : VB.TEXTOS[l]; document.documentElement.lang = l; };
  async function usa(l) { if (l !== 'es') await script(`js/textos/${l}.js`); pon(l); }
  /* Listas a la manera de cada idioma: «Ana, Boti e Inés». */
  const lista = a => { try { return new Intl.ListFormat(IDIOMAS[O.cur].loc).format(a); } catch { return a.join(', '); } };
  /* Puestos: 1º, 1st, 1er, 1. */
  const ORD = { ca: n => n + (['r', 'n', 'r', 't'][n - 1] || 'è'), en: n => n + (['st', 'nd', 'rd'][n - 1] || 'th'), fr: n => n + (n === 1 ? 'er' : 'e'), de: n => n + '.' }, orden = n => (ORD[O.cur] || (k => k + 'º'))(n);
  VB.TEXTOS = {}; VB.di = di;
  VB.idioma = { IDIOMAS, falta, usa, script, lista, orden, get cur() { return O.cur; }, get loc() { return IDIOMAS[O.cur].loc; }, elige: async l => { await usa(l); VB.store.set('idioma', l); }, inicio: primero() };
  const b = document.querySelector('#boot p'); if (b) b.textContent = IDIOMAS[VB.idioma.inicio].abre;
}
