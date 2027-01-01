/* La cola de la partida rápida, una por idioma. Sienta juntas a las personas que esperan: cuatro en cuanto las hay; con dos o tres,
   a los cinco segundos por si llega alguien más. Nunca mete a nadie que no esté. */
import { DurableObject } from 'cloudflare:workers';
import { limpia, ficha, alAzar } from './juego.js';

const MESA = 4, ESPERA = 5000, RARAS = ['tombola', 'traca', 'apagon'];

export class Cola extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'P')); }
  async fetch(req) {
    const l = new URL(req.url).pathname.split('/').pop(), [ido, ws] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(ws); ws.serializeAttachment({ l, at: Date.now(), id: alAzar(6) });
    return new Response(null, { status: 101, webSocket: ido });
  }
  gente(menos) { return this.ctx.getWebSockets().filter(ws => ws !== menos && ws.readyState === 1).map(ws => ({ ws, a: ws.deserializeAttachment() })).filter(x => x.a && x.a.p).sort((x, y) => x.a.at - y.a.at); }
  async webSocketMessage(ws, texto) {
    if (typeof texto !== 'string' || texto.length > 400) return; const a = ws.deserializeAttachment(); let m; try { m = JSON.parse(texto); } catch { return; } if (!a || a.p || !m || m.t !== 'busca') return;
    ws.serializeAttachment({ ...a, p: { n: limpia(m.n) || '·', c: ficha(m.c), a: ficha(m.a), m: ficha(m.m) } }); await this.mira();
  }
  async webSocketClose(ws) { try { ws.close(1000); } catch { /* ya cerrada */ } await this.mira(ws); }
  webSocketError(ws) { return this.webSocketClose(ws); }
  async mira(menos) {
    let L = this.gente(menos); while (L.length >= MESA) { await this.sienta(L.slice(0, MESA)); L = L.slice(MESA); }
    this.cuenta(L); const t = this.ctx.storage.kv.get('dos') || 0; if (L.length > 1 && !t) { this.ctx.storage.kv.put('dos', Date.now()); await this.ctx.storage.setAlarm(Date.now() + ESPERA); } else if (L.length < 2 && t) { this.ctx.storage.kv.delete('dos'); await this.ctx.storage.deleteAlarm(); }
  }
  async alarm() { this.ctx.storage.kv.delete('dos'); const L = this.gente(); if (L.length > 1) await this.sienta(L.slice(0, MESA)); await this.mira(); }
  cuenta(L) { for (const x of L) this.di(x.ws, { t: 'cola', n: L.length, L: L.filter(y => y !== x).slice(0, MESA - 1).map(y => ({ id: y.a.id, ...y.a.p })) }); }
  async sienta(L) {
    const c = 'q' + alAzar(10, 'abcdefghijkmnpqrstuvwxyzaeiouxyz'), l = L[0].a.l; for (const x of L) x.ws.serializeAttachment(null);
    await this.env.SALA.get(this.env.SALA.idFromName(c)).prepara({ l, n: L.length, plan: ['plaza', RARAS[crypto.getRandomValues(new Uint8Array(1))[0] % 3], 'plaza'] });
    for (const x of L) { this.di(x.ws, { t: 'mesa', c, L: L.filter(y => y !== x).map(y => ({ id: y.a.id, ...y.a.p })) }); try { x.ws.close(1000, 'mesa'); } catch { /* ya cerrada */ } }
  }
  di(ws, m) { try { ws.send(JSON.stringify(m)); } catch { /* se está yendo */ } }
}
