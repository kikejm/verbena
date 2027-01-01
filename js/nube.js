/* El progreso en la nube: una cuenta de invitado sin correo ni contraseña. El móvil manda siempre: se juega igual sin conexión, y lo que
   haya cambiado se sube al acabar. Si se ha jugado en dos móviles a la vez, se juntan sin perder nada de ninguno. */
{
  const { store, hash, h, di, wait } = VB, CLAVES = /^verbena\.(yo|stats|camino|temporada|ayudas|baul|entreno|lecciones|fondo|reto\.[\w.-]+)$/, CALMA = 20000;
  const vale = () => !!(VB.casa && VB.casa.servidor) && !window.claude, cuenta = () => store.get('cuenta', null), activa = () => { const c = cuenta(); return c && c.id ? c : null; };
  let tm = 0, ocupada = null, pendiente = null, cerrado = false; const pone = store.set;
  store.set = (k, v) => { if (cerrado) return; pone(k, v); if (CLAVES.test('verbena.' + k)) { clearTimeout(tm); tm = setTimeout(sube, CALMA); } };

  /* ---------- qué se guarda y cómo se junta ---------- */
  /* El identificador del móvil (uid) no viaja: cada aparato tiene el suyo. */
  function recoge() { const d = {}; try { for (const k of Object.keys(localStorage).filter(k => CLAVES.test(k)).sort()) d[k.slice(8)] = JSON.parse(localStorage.getItem(k)); } catch { return null; } if (d.yo) { d.yo = { ...d.yo }; delete d.yo.uid; } return d; }
  const obj = x => x && typeof x === 'object' && !Array.isArray(x);
  /* De dos versiones de lo mismo: de los números, el mayor; de las listas y las fichas, la unión. En lo demás manda y, la de la nube. */
  function mezcla(x, y) {
    if (x == null) return y; if (y == null) return x; if (typeof x === 'number' && typeof y === 'number') return Math.max(x, y);
    if (Array.isArray(x) && Array.isArray(y)) { if (![...x, ...y].some(v => v != null && typeof v !== 'number')) return Array.from({ length: Math.max(x.length, y.length) }, (_, i) => mezcla(x[i], y[i]) ?? null); const ya = new Set(), L = []; for (const v of [...y, ...x]) { const k = JSON.stringify(v); if (!ya.has(k)) { ya.add(k); L.push(v); } } return L; }
    if (obj(x) && obj(y)) { const o = {}; for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) o[k] = mezcla(x[k], y[k]); return o; } return y;
  }
  const JUNTA = {
    yo: (x, y) => (y.ready ? { ...x, ...y } : { ...y, ...x }),
    stats: (x, y) => { const o = mezcla(x, y), u = (x.day || '') > (y.day || '') ? x : y; if ((x.day || '') !== (y.day || '')) { o.day = u.day; o.streak = u.streak; } o.long = String(x.long || '').length > String(y.long || '').length ? x.long : y.long; o.top = !x.top || (y.top && y.top.n >= x.top.n) ? y.top : x.top; return o; },
    /* Otra temporada u otro día: valen las misiones del más reciente. */
    temporada: (x, y) => { const [v, n] = (x.dia || 0) > (y.dia || 0) ? [y, x] : [x, y]; if (v.clave !== n.clave) return n; return { ...n, p: Math.max(v.p || 0, n.p || 0), dados: Math.max(v.dados || 0, n.dados || 0), mis: v.dia === n.dia && Array.isArray(v.mis) && Array.isArray(n.mis) ? n.mis.map((m, i) => ({ ...m, n: Math.max(m.n, (v.mis[i] || m).n) })) : n.mis }; },
    /* Entrenamiento: un tablero a medias no se puede mezclar letra a letra. Si es el mismo, se juntan las palabras; si no, queda el que más lleve. */
    entreno: (x, y) => { const o = mezcla({ ok: x.ok || {}, premio: x.premio || {} }, { ok: y.ok || {}, premio: y.premio || {} }), p = { ...x.p }; for (const [k, b] of Object.entries(y.p || {})) { const a = p[k]; p[k] = !a ? b : String(a.letras) === String(b.letras) ? { ...b, hechas: [...new Set([...b.hechas, ...a.hechas])] } : b.hechas.length >= a.hechas.length ? b : a; } return { ...o, p }; },
    ayudas: (x, y) => { const o = mezcla(x, y); o.dia = (x.dia || '') > (y.dia || '') ? x.dia : y.dia; o.debe = Math.min(x.debe || 0, y.debe || 0); o.lleva = y.lleva; return o; }
  };
  const junta = (a, b) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = !(k in a) ? b[k] : !(k in b) ? a[k] : (JUNTA[k] || mezcla)(a[k], b[k]); return o; };
  const sello = d => hash(JSON.stringify(d)).toString(36);

  /* ---------- con el servidor ---------- */
  async function api(ruta, { metodo = 'GET', b, c, ya } = {}) { const s = b === undefined ? undefined : JSON.stringify(b), r = await fetch(`${VB.casa.servidor}/api/${ruta}`, { method: metodo, body: s, keepalive: !!ya && (!s || s.length < 60000), headers: { ...(s ? { 'Content-Type': 'application/json' } : {}), ...(c ? { Authorization: `Bearer ${c.id}.${c.clave}` } : {}) } }); let d = null; try { d = await r.json(); } catch { /* sin cuerpo */ } return [r.status, d]; }
  /* La cuenta se ha borrado desde otro móvil: aquí deja de subirse nada hasta que se pida. */
  const cae = () => { pone('cuenta', { no: 1 }); };
  /* Llega progreso de otro móvil: se escribe y se vuelve a abrir el juego, para que todo lo lea. Nunca a media partida. */
  function entra(datos, rev, solo) {
    const mio = recoge(); if (!mio) return false; const d = solo ? { ...datos } : junta(mio, datos), igual = sello(d) === sello(mio), c = activa(); if (!c) return false;
    pone('cuenta', { ...c, rev, h: sello(datos) }); if (igual) return false; const uid = (store.get('yo', null) || {}).uid; if (d.yo) d.yo = { ...d.yo, uid };
    for (const k in d) if (CLAVES.test('verbena.' + k)) pone(k, d[k]); cerrado = true; location.reload(); return true;
  }
  async function sube(ya, aunque) {
    clearTimeout(tm); if (!vale() || cerrado || pendiente) return; if (ocupada) { tm = setTimeout(sube, 2000); return; } const d = recoge(); let c = cuenta(); if (!d || (c && c.no)) return; const s = sello(d); if (c && c.h === s) return;
    /* La cuenta se crea sola cuando hay algo que guardar: tras la primera partida. */
    if (!c && !aunque && !((d.stats && d.stats.rounds) || (d.camino && (d.camino.f || []).length))) return;
    ocupada = (async () => {
      try {
        if (!c) { const [q, n] = await api('cuenta', { metodo: 'POST', b: { l: VB.idioma.cur } }); if (q !== 201) return; c = { ...n, rev: 0 }; pone('cuenta', c); }
        const [q, r] = await api('progreso', { metodo: 'PUT', b: { rev: c.rev, datos: d }, c, ya: ya === true }); if (q === 200) pone('cuenta', { ...c, rev: r.rev, h: s }); else if (q === 409) { pendiente = r; llega(); } else if (q === 401) cae();
      } catch { /* sin red: se sube la próxima vez */ }
    })(); await ocupada; ocupada = null;
  }
  /* Para los amigos hace falta cuenta aunque no se haya jugado nada. Quien borró su copia tiene que volver a pedirla. */
  async function asegura() { if (!vale() || cerrado) return null; if (ocupada) await ocupada; if (!cuenta()) await sube(false, true); return activa(); }
  const llega = () => { if (!pendiente || !document.querySelector('.home') || document.querySelector('.veil')) return; const r = pendiente; pendiente = null; if (r.datos && !entra(r.datos, r.rev)) sube(); };
  /* Al abrir el juego: si otro móvil ha guardado algo, se trae antes de enseñar la portada. */
  async function arranca() {
    const c = activa(); if (!vale() || !c) return; try { const [q, r] = await Promise.race([api('progreso', { c }), wait(2500).then(() => [0])]); if (q === 401) return cae(); if (q !== 200 || !r.datos || r.rev === c.rev) return; if (entra(r.datos, r.rev, c.h === sello(recoge()))) await new Promise(() => {}); } catch { /* sin red */ }
  }
  /* En la portada, y al salir del juego, se sube lo que quede. */
  const portada = () => { llega(); sube(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) sube(true); });

  /* ---------- ajustes ---------- */
  const fila = () => (vale() ? h('button.lengua', { type: 'button', onclick: VB.ui.tap(hoja) }, h('span', {}, di('Tu progreso')), h('b', {}, di(activa() ? 'En la nube' : 'Solo aquí'))) : null);
  function hoja() {
    const U = VB.ui, cuerpo = h('div.nube'), s = U.sheet(di('Tu progreso'), cuerpo), falla = () => U.toast(di('No se ha podido. Mira la conexión y prueba otra vez.')), pinta = (...x) => cuerpo.replaceChildren(...x.filter(Boolean));
    const inicio = () => { const c = activa(); pinta(U.ticket(di(c ? 'Pasarlo a otro móvil' : 'Guardar en la nube'), c ? da : async () => { store.del('cuenta'); await sube(); if (activa()) inicio(); else falla(); }), U.plain(di('Tengo un código'), pide), c ? U.plain(di('Borrar la copia de la nube'), borra) : null, U.plain(di('Cerrar'), () => s.end())); };
    async function da() { await sube(); const c = activa(); let r; try { r = c && await api('traspaso', { metodo: 'POST', c }); } catch { r = null; } if (!r || r[0] !== 200) return falla(); const k = r[1].codigo; pinta(h('div.plate', {}, h('small', {}, di('Código')), h('b', {}, k.slice(0, 4) + ' ' + k.slice(4))), h('p.small', {}, di('Escríbelo en el otro móvil: Ajustes, Tu progreso. Vale {0} minutos.', r[1].minutos)), U.ticket(di('Listo'), () => s.end())); }
    function pide() {
      const inp = h('input', { maxlength: 9, placeholder: 'ABCD EFGH', autocomplete: 'off', autocapitalize: 'characters', 'aria-label': di('Código') }), msg = h('p.small', {}, ''); inp.addEventListener('input', () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z0-9 ]/g, ''); });
      const usa = async () => { let r; try { r = await api('traspaso/usar', { metodo: 'POST', b: { codigo: inp.value } }); } catch { return falla(); } if (r[0] !== 200) { msg.textContent = di('Ese código no vale o ha caducado.'); return; } const c = { ...r[1], rev: 0 }; let p; try { p = await api('progreso', { c }); } catch { return falla(); } if (p[0] !== 200) return falla(); pone('cuenta', c); if (p[1].datos && entra(p[1].datos, p[1].rev)) return; s.end(); U.toast(di('Ya tienes aquí tu progreso.')); };
      pinta(h('div.code', {}, inp, U.ticket(di('Entrar'), usa, { cls: 'blue' })), msg, U.plain(di('Volver'), inicio)); inp.focus();
    }
    function borra() { pinta(h('p', {}, di('Se borran la copia de la nube y tus amigos. Lo que llevas en este móvil se queda.')), U.ticket(di('Borrar'), async () => { let r; try { r = await api('cuenta', { metodo: 'DELETE', c: activa() }); } catch { return falla(); } if (r[0] !== 200 && r[0] !== 401) return falla(); cae(); store.del('amigos'); s.end(); U.toast(di('Copia borrada.')); }), U.plain(di('Volver'), inicio)); }
    inicio();
  }
  VB.nube = { arranca, portada, sube, fila, junta, api, asegura, cae, cuenta, clave: () => { const c = activa(); return c ? `${c.id}.${c.clave}` : ''; } };
}
