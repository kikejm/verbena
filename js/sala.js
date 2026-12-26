/* Transporte de las salas en la app instalada. Es la única pieza que sabe cómo viajan los datos: para cambiar de servidor basta
   con otro objeto que cumpla lo mismo (disponible() y join(nombre, tope) → {presence, peers, onPeers, leave}) y ponerlo en js/net.js.
   Hoy: Un cliente MQTT mínimo sobre WebSocket reparte el estado de cada jugador por
   varios repetidores públicos a la vez (si uno cae, siguen los otros). Todo va cifrado con una clave que sale del código de la sala. */
{
  const CASAS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker-cn.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  /* A quien ha avisado de que sale un momento (otra app, pantalla apagada) se le guarda el sitio AUSENTE. */
  const LATIDO = 4000, OLVIDO = 15000, AUSENTE = 300000, T = new TextEncoder(), DT = new TextDecoder();
  const str = s => { const b = T.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const pkt = (type, body) => { let n = body.length; const len = []; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; len.push(d); } while (n); const o = new Uint8Array(1 + len.length + body.length); o[0] = type; o.set(len, 1); o.set(body, 1 + len.length); return o; };

  /* Una conexión con reintento: on.up(), on.msg(tema, bytes). */
  class Hilo {
    constructor(url, id, tema, will, on) { Object.assign(this, { url, id, tema, will, on, up: false, vivo: true, n: 0 }); this.abre(); }
    abre() {
      if (!this.vivo) return; let w, buf = new Uint8Array(0); try { w = this.w = new WebSocket(this.url, 'mqtt'); } catch { return; } w.binaryType = 'arraybuffer';
      const tope = setTimeout(() => { if (!this.up) w.close(); }, 9000);
      w.onopen = () => { const wt = T.encode(this.will[0]); w.send(pkt(0x10, [...str('MQTT'), 4, 0x06, 0, 30, ...str(this.id), wt.length >> 8, wt.length & 255, ...wt, this.will[1].length >> 8, this.will[1].length & 255, ...this.will[1]])); };
      w.onmessage = e => { const a = new Uint8Array(e.data), j = new Uint8Array(buf.length + a.length); j.set(buf); j.set(a, buf.length); buf = j;
        for (;;) { let i = 1, m = 1, len = 0, b; if (buf.length < 2) return; do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * m; m *= 128; } while (b & 128 && i < 5); if (len > 262144) return w.close(); if (buf.length < i + len) return; const k = buf[0] >> 4, d = buf.subarray(i, i + len); buf = buf.slice(i + len); this.lee(k, d); } };
      w.onclose = () => { clearTimeout(tope); clearInterval(this.ping); this.up = false; if (this.vivo) this.otra = setTimeout(() => this.abre(), Math.min(20000, 800 * 2 ** this.n++)); }; w.onerror = () => {};
    }
    lee(k, d) {
      if (k === 2) { if (d[1]) return this.w.close(); this.w.send(pkt(0x82, [0, 1, ...str(this.tema), 0])); this.ping = setInterval(() => this.manda(new Uint8Array([0xc0, 0])), 20000); }
      else if (k === 9) { this.up = true; this.n = 0; this.on.up(this); }
      else if (k === 3) { const n = d[0] << 8 | d[1]; this.on.msg(DT.decode(d.subarray(2, 2 + n)), d.slice(2 + n)); }
    }
    manda(b) { try { if (this.w.readyState === 1) this.w.send(b); } catch { /* se reintenta en el próximo latido */ } }
    publica(tema, datos) { if (this.up) this.manda(pkt(0x30, [...str(tema), ...datos])); }
    fin() { this.vivo = false; clearTimeout(this.otra); clearInterval(this.ping); if (this.up) this.manda(new Uint8Array([0xe0, 0])); setTimeout(() => { try { this.w.close(); } catch { /* cerrada */ } }, 120); }
  }

  async function join(nombre, tope = 12) {
    const S = crypto.subtle, raw = T.encode('verbena/2/' + nombre), h = new Uint8Array(await S.digest('SHA-256', raw)), hexa = b => [...b].map(x => x.toString(16).padStart(2, '0')).join(''), base = 'verbena/2/' + hexa(h.subarray(0, 9)) + '/';
    const key = await S.deriveKey({ name: 'PBKDF2', salt: T.encode('la fiesta de las palabras'), iterations: 60000, hash: 'SHA-256' }, await S.importKey('raw', raw, 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const cifra = async o => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, key, T.encode(JSON.stringify(o)))), r = new Uint8Array(12 + c.length); r.set(iv); r.set(c, 12); return r; };
    const abre = async b => JSON.parse(DT.decode(await S.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12))));
    const yo = hexa(crypto.getRandomValues(new Uint8Array(8))), P = new Map(), adios = await cifra({ yo, bye: 1 }), corte = await cifra({ yo, bye: 2 }), casas = VB.config && VB.config.casas || CASAS; let mio = {}, n = 0, cb = () => {}, mal = () => {}, cola = Promise.resolve(), vivo = true, sola = null, dicho = 0, listo;
    const dentro = new Promise((ok, no) => { listo = ok; setTimeout(() => no(Error('sin repetidor')), 11000); });
    const di = () => { dicho = Date.now(); const q = ++n, o = { yo, q, p: mio }; cola = cola.then(async () => { const b = await cifra(o); if (vivo) H.forEach(c => c.publica(base + yo, b)); }).catch(() => {}); return cola; };
    const msg = async (tema, b) => {
      if (!tema.startsWith(base) || b.length > 60000) return; let m; try { m = await abre(b); } catch { return; } if (!m || typeof m.yo !== 'string' || m.yo === yo || !vivo || m.yo.length > 24) return;
      /* Con la app en segundo plano los relojes se paran, pero siguen llegando mensajes: sirven de latido. */
      if (document.hidden && Date.now() - dicho > LATIDO) di();
      /* «bye 2» lo manda el repetidor cuando se corta la conexión: se da un respiro, o se espera si había avisado. */
      if (m.bye) { const q = P.get(m.yo); if (!q) return; if (m.bye === 2) { if (!q.p.aus) q.t = Math.min(q.t, Date.now() - OLVIDO + 6000); return; } P.delete(m.yo); cb(); return; } if (!m.p || typeof m.p !== 'object') return; const v = P.get(m.yo); if (v && v.q >= m.q) { v.t = Date.now(); return; } if (!v && P.size >= tope - 1) return; P.set(m.yo, { q: m.q, p: m.p, t: Date.now() }); if (!v) { if (document.hidden) di(); else setTimeout(di, 40 + Math.random() * 160); } cb();
    };
    const H = casas.map((u, i) => new Hilo(u, 'vb' + yo + i, base + '+', [base + yo, corte], { msg, up: () => { listo(); sola = null; di(); } }));
    /* latido: recuerda que sigo aquí, olvida a quien calla y avisa si se corta todo */
    const lat = setInterval(() => { di(); let ch = false; const t = Date.now(); for (const [k, v] of P) if (t - v.t > (v.p.aus ? AUSENTE : OLVIDO)) { P.delete(k); ch = true; } if (ch) cb(); if (document.hidden || H.some(c => c.up)) sola = null; else if (!sola) sola = t; else if (t - sola > 25000) mal(Error('sin conexión')); }, LATIDO);
    /* Al volver, los demás tienen un rato para dar señales antes de darlos por idos. */
    const vuelve = () => { if (document.hidden) return; sola = null; for (const v of P.values()) v.t = Date.now(); di(); }; document.addEventListener('visibilitychange', vuelve); const sale = () => H.forEach(c => c.publica(base + yo, adios)); addEventListener('pagehide', sale);
    const leave = async () => { sale(); vivo = false; clearInterval(lat); document.removeEventListener('visibilitychange', vuelve); removeEventListener('pagehide', sale); H.forEach(c => c.fin()); };
    try { await dentro; } catch (e) { await leave(); throw e; } await VB.wait(350);
    return { presence: async x => { mio = { ...mio, ...x }; for (const k in mio) if (mio[k] === null) delete mio[k]; di(); cb(); }, peers: () => [{ peer: yo, presence: mio, isMe: true, sameTab: true, kind: 'viewer' }, ...[...P].map(([peer, v]) => ({ peer, presence: v.p, isMe: false, sameTab: false, kind: 'viewer' }))], onPeers: (f, g) => { cb = f; mal = g || mal; setTimeout(f, 0); return () => { cb = mal = () => {}; }; }, leave };
  }
  VB.sala = { join, disponible: () => 'WebSocket' in window && !!(window.crypto && crypto.subtle) };
}
