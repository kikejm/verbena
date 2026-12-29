/* Salas con servidor propio (carpeta servidor/). Cumple lo mismo que js/sala.js y además trae árbitro: el servidor reparte el tablero,
   lleva la hora, juzga cada palabra y cuenta los puntos. Aquí solo se habla con él; qué se pinta lo deciden las pantallas. */
{
  /* PULSO: cada cuánto se comprueba que la conexión sigue viva. MUDO: lo que se espera una respuesta antes de rehacerla. RINDE: cuándo se da la sala por perdida. */
  const PULSO = 20000, MUDO = 6000, RINDE = 60000, SUBE = ['n', 'c', 'a', 'm', 'v', 'aus', 'en', 'ra', 'rd', 'tr'];
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('servidor');
  const servidor = local ? new URL(local, location.origin).origin : (VB.config && VB.config.servidor) || '', ws = r => servidor.replace(/^http/, 'ws') + r;
  const rotulo = si => { document.body.dataset.red = VB.di('Sin conexión. Volviendo a entrar…'); document.body.classList.toggle('sinred', si); };

  /* Una conexión que se rehace sola: abre() al conectar, msg(m) por cada mensaje, cae() al cortarse. */
  class Hilo {
    constructor(dir, on) { Object.assign(this, { dir, on, vivo: true, up: false, n: 0, oido: 0, espera: 0 }); this.ojo = () => this.ya(); addEventListener('online', this.ojo); document.addEventListener('visibilitychange', this.ojo); this.tm = setInterval(() => this.mira(), 1000); this.abre(); }
    abre() {
      clearTimeout(this.otra); this.otra = 0; if (!this.vivo) return; let w; this.desde = Date.now(); this.espera = 0; try { w = this.w = new WebSocket(this.dir()); } catch { this.w = null; return this.luego(); }
      w.onopen = () => { if (w === this.w && this.on.abre) this.on.abre(); };
      w.onmessage = e => { if (w !== this.w) return; this.oido = Date.now(); this.espera = 0; if (e.data === 'P') return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t !== 'no') { this.up = true; this.n = 0; } this.on.msg(m); };
      w.onclose = () => { if (w === this.w) this.cae(); }; w.onerror = () => {};
    }
    cae(ya) { const era = this.up, w = this.w; this.w = null; this.up = false; try { if (w) w.close(); } catch { /* ya cerrada */ } if (era && this.vivo) this.on.cae && this.on.cae(); if (ya) this.abre(); else this.luego(); }
    /* Cada intento espera el doble que el anterior, con algo de azar para que no vuelvan todos a la vez. */
    luego() { if (this.vivo && !this.otra) this.otra = setTimeout(() => this.abre(), Math.min(8000, 300 * 2 ** this.n++) * (0.7 + Math.random() * 0.6)); }
    mira() { const t = Date.now(); if (!this.w) return; if (!this.up && this.w.readyState !== 1 ? t - this.desde > 9000 : this.espera && t - this.espera > MUDO) this.cae(true); else if (this.w.readyState === 1 && !this.espera && t - Math.max(this.oido, this.desde) > PULSO) this.pide('p'); }
    /* Vuelve la red o se vuelve al juego: se comprueba en el acto. */
    ya() { if (document.hidden || !this.vivo) return; if (!this.w) { this.n = 0; this.abre(); } else if (this.up) { this.pide('p'); this.espera = Date.now() - MUDO + 2500; } }
    manda(o) { if (!this.w || this.w.readyState !== 1) return false; this.w.send(typeof o === 'string' ? o : JSON.stringify(o)); return true; }
    pide(o) { if (this.manda(o) && !this.espera) this.espera = Date.now(); }
    fin(adios) { this.vivo = false; clearTimeout(this.otra); clearInterval(this.tm); removeEventListener('online', this.ojo); document.removeEventListener('visibilitychange', this.ojo); const w = this.w; this.w = null; if (!w) return; if (adios && w.readyState === 1) { w.send(JSON.stringify(adios)); setTimeout(() => w.close(), 300); } else w.close(); }
  }

  /* La ficha con la que se entra en una sala: sale del móvil y del código, así quien se cae recupera su sitio y nadie puede seguirle de una sala a otra. */
  const ficha = async code => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`verbena ${VB.screens.me.uid} ${code}`)))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');

  async function join(code, { crea = false } = {}) {
    const f = await ficha(code); let yo = '', jefe = '', co = null, g = { ep: 0, ph: 'lobby' }, logs = null, J = new Map(), mio = {}, n = 0, cola = [], quiero = null, finEp = 0, previas = '', abro = crea, dentro = false, sola = 0, perdida = 0, aviso = 0;
    let des = null, mejor = 1e9, cb = () => {}, mal = () => {}, ok, no; const listo = new Promise((a, b) => { ok = a; no = b; });
    const ahora = () => Date.now() + (des || 0), reloj = () => { mejor = 1e9; for (let i = 0; i < 4; i++) setTimeout(() => H.manda({ t: 'h', c: Date.now() }), i * 220); };
    const acaba = q => { const e = Object.assign(Error(q), { q }); clearInterval(tm); clearTimeout(aviso); rotulo(false); H.fin(); dentro ? mal(e) : no(e); };
    const nueva = (x, c) => { const otra = x.ep !== g.ep; g = x; if (c !== undefined) co = c; if (otra || x.ph === 'lobby') { n = 0; cola = []; logs = null; previas = ''; quiero = null; for (const j of J.values()) { j.np = j.pt = j.ul = 0; j.log = ''; } } };
    const en = {
      no(m) { if (m.q === 'vacia' && dentro && crea) { abro = true; return; } acaba(m.q); },
      estado(m) {
        yo = m.yo; jefe = m.jefe; J = new Map(m.J.map(j => [j.id, j])); if (m.g.ep !== g.ep || !dentro) { nueva(m.g, m.co); n = m.n; } else { g = m.g; co = m.co; } logs = m.logs || null; previas = m.mio || ''; if (des === null) des = m.h - Date.now(); reloj(); abro = false; perdida = 0; clearTimeout(aviso); rotulo(false);
        H.manda({ t: 'p', p: { aus: null, ...mio } }); if (VB.nube.clave()) H.manda({ t: 'cuenta', c: VB.nube.clave() }); cola = cola.filter(x => x.n > m.n && x.ep === g.ep); n = Math.max(n, m.n); cola.forEach(x => H.pide(x)); if (finEp && finEp === g.ep) H.manda({ t: 'fin', ep: finEp }); if (quiero) H.manda(quiero); if (!dentro) { dentro = true; ok(); }
      },
      j(m) { J.set(m.j.id, m.j); }, x(m) { J.delete(m.id); }, jefe(m) { jefe = m.id; }, g(m) { nueva(m.g, m.co); }, sola() { sola = 1; }, cierra(m) { if (m.ep === g.ep) { logs = m.logs; g = { ...g, fin: 1 }; } },
      w(m) { if (m.id === yo) { cola = cola.filter(x => x.n > m.n); return; } const j = J.get(m.id); if (!j) return; if (j.ep !== m.ep) { j.ep = m.ep; j.np = j.pt = 0; j.log = ''; } j.np++; j.pt += m.k; j.ul = m.l; if (m.x) j.log = (j.log ? j.log + ',' : '') + m.x; },
      mal(m) { cola = cola.filter(x => x.n > m.n); if (R.onMal) R.onMal(m.n, m.q); },
      h(m) { const t = Date.now(), v = t - m.c; if (v >= 0 && v < mejor) { mejor = v; des = m.s - (m.c + v / 2); } return true; }
    };
    const H = new Hilo(() => ws(`/ws/sala/${code}?f=${f}&crea=${abro ? 1 : 0}&l=${VB.idioma.cur}`), { msg: m => { if (en[m.t] && !en[m.t](m)) cb(); }, cae: () => { perdida = Date.now(); clearTimeout(aviso); aviso = setTimeout(() => { if (perdida && H.vivo && !document.hidden) rotulo(true); }, 1500); cb(); } });
    /* Mientras el juego está en segundo plano no corre la cuenta de dar la sala por perdida. */
    const T0 = Date.now(), tm = setInterval(() => { if (!dentro) { if (Date.now() - T0 > 11000) acaba('red'); } else if (!perdida || H.up) perdida = 0; else if (document.hidden) perdida = Date.now(); else if (Date.now() - perdida > RINDE) acaba('red'); }, 1000);
    const vuelve = () => { if (!document.hidden && H.up) reloj(); }; document.addEventListener('visibilitychange', vuelve);
    const R = {
      arbitro: true, onMal: null, g: () => g, co: () => co, ahora, sola: () => sola, conectada: () => H.up, onPeers: (a, b) => { cb = a; mal = b || mal; setTimeout(a, 0); return () => { cb = mal = () => {}; }; },
      presence: async x => { const p = {}; for (const k of SUBE) if (k in x && JSON.stringify(mio[k]) !== JSON.stringify(x[k]) && !(x[k] == null && mio[k] == null)) p[k] = mio[k] = x[k]; if (Object.keys(p).length) H.manda({ t: 'p', p }); cb(); },
      peers: () => [...J.values()].map(j => { const p = { ...j.p, ...(j.id === yo ? mio : {}) }; for (const k in p) if (p[k] == null) delete p[k]; return { peer: j.id, isMe: j.id === yo, sameTab: j.id === yo, kind: 'viewer', presence: { ...p, at: j.at, u: j.id, host: j.id === jefe, g: j.id === jefe ? g : null, ep: j.ep, np: j.np, pt: j.pt, ul: j.ul, done: j.fin, log: j.log || '' } }; }),
      empieza: c => { quiero = { t: 'empieza', ...c }; return H.manda(quiero); }, sigue: ep => { quiero = { t: 'sigue', ep }; return H.manda(quiero); }, aLobby: () => H.manda({ t: 'lobby' }),
      /* Las palabras van numeradas: si se corta la conexión, al volver se mandan otra vez las que no llegaron. */
      palabra: (ep, path, s) => { const x = { t: 'w', ep, n: ++n, c: path.map(i => i.toString(36)).join(''), s }; cola.push(x); H.pide(x); return x.n; },
      /* Las que ya tenía dadas por buenas quien vuelve a media ronda. */
      mias: () => previas, fin: ep => { finEp = ep; H.manda({ t: 'fin', ep }); },
      /* Las palabras de todos según el árbitro. null: la sala se ha perdido; false: los demás ya van por otra ronda. */
      cierre: async ep => { for (;;) { if (!H.vivo) return null; if (g.ep !== ep) return false; if (logs) return logs; await VB.wait(80); } },
      leave: async () => { clearInterval(tm); clearTimeout(aviso); document.removeEventListener('visibilitychange', vuelve); rotulo(false); H.fin({ t: 'adios' }); }
    };
    await listo; return R;
  }

  /* La cola de la partida rápida. dice(cuántos, quiénes) cada vez que cambia. p da la mesa: {c: código, L: quiénes}. */
  function cola(lang, yo, dice) {
    let H, ok, no, desde = Date.now(); const p = new Promise((a, b) => { ok = a; no = b; }), fin = () => { clearInterval(tm); document.removeEventListener('visibilitychange', ojo); H.fin(); };
    /* Con el juego en segundo plano no se guarda turno: nadie quiere sentarse con quien no está. */
    const ojo = () => { if (document.hidden) { H.vivo = false; clearTimeout(H.otra); H.otra = 0; const w = H.w; H.w = null; H.up = false; if (w) w.close(); } else if (!H.vivo) { H.vivo = true; desde = Date.now(); H.abre(); } };
    const tm = setInterval(() => { if (H.up || document.hidden) desde = Date.now(); else if (Date.now() - desde > 12000) { fin(); no(Error('red')); } }, 1000);
    H = new Hilo(() => ws('/ws/cola/' + lang), { abre: () => H.manda({ t: 'busca', ...yo }), msg: m => { if (m.t === 'cola') dice(m.n, m.L); if (m.t === 'mesa') { fin(); ok(m); } } }); document.addEventListener('visibilitychange', ojo);
    return { p, corta: () => { fin(); ok(null); } };
  }
  VB.casa = { servidor, hay: () => !!servidor && 'WebSocket' in window && !!(window.crypto && crypto.subtle), join, cola, arbitro: true };
}
