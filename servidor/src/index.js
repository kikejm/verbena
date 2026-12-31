/* Puerta del servidor. La web y el juego se sirven solos (assets); aquí llegan /ws (salas y cola) y /api (cuentas). */
import { cuentas, limpia } from './cuentas.js';
import { LENGUAS } from './juego.js';
export { Sala } from './sala.js';
export { Cola } from './cola.js';

/* Un fichero demasiado grande para Cloudflare llega partido (trocea.js): aquí se vuelve a unir, sin guardarlo en memoria. */
async function entero(req, env, ctx, u) {
  const pide = sufijo => env.WEB.fetch(new URL(u.pathname + sufijo, u)), q = await pide('.partes'); if (!q.ok) return new Response('No encontrado', { status: 404 });
  const { n, total } = await q.json(), { readable, writable } = new FixedLengthStream(total);
  if (req.method !== 'HEAD') ctx.waitUntil((async () => { for (let i = 0; i < n; i++) { const r = await pide('.trozo' + i); if (!r.ok) throw Error('falta un trozo de ' + u.pathname); await r.body.pipeTo(writable, { preventClose: true }); } await writable.close(); })());
  return new Response(req.method === 'HEAD' ? null : readable, { headers: { 'Content-Type': u.pathname.endsWith('.apk') ? 'application/vnd.android.package-archive' : 'application/zip', 'Content-Length': String(total) } });
}

export default {
  scheduled: (e, env, ctx) => ctx.waitUntil(limpia(env.BD)),
  async fetch(req, env, ctx) {
    const u = new URL(req.url), de = req.headers.get('Origin'), vale = !de || de === u.origin || env.ORIGENES.split(',').includes(de), cors = de && vale ? { 'Access-Control-Allow-Origin': de, 'Vary': 'Origin', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE', 'Access-Control-Max-Age': '86400' } : {};
    if (!vale) return new Response('Origen no permitido', { status: 403 });
    if (/^\/(juego-\d+\.zip|verbena\.apk)$/.test(u.pathname)) return entero(req, env, ctx, u);
    if (u.pathname.startsWith('/api/')) {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors }); if (u.pathname === '/api/salud') return Response.json({ ok: true }, { headers: cors });
      let r; try { r = await cuentas(req, env, u.pathname.slice(5)); } catch (e) { console.error(e.stack || e); r = Response.json({ error: 'servidor' }, { status: 500 }); } for (const k in cors) r.headers.set(k, cors[k]); return r;
    }
    const m = /^\/ws\/(sala|cola)\/([a-z]{2,11})$/.exec(u.pathname); if (!m) return new Response('No encontrado', { status: 404 }); if (req.headers.get('Upgrade') !== 'websocket') return new Response('Hace falta WebSocket', { status: 426 });
    const { success } = env.PRUEBAS ? { success: true } : await env.PUERTA.limit({ key: req.headers.get('CF-Connecting-IP') || 'local' }); if (!success) return new Response('Despacio', { status: 429 });
    if (m[1] === 'cola') return LENGUAS.includes(m[2]) ? env.COLA.get(env.COLA.idFromName(m[2])).fetch(req) : new Response('No encontrado', { status: 404 });
    return /^([a-z]{4}|q[a-z2-9]{10})$/.test(m[2]) ? env.SALA.get(env.SALA.idFromName(m[2])).fetch(req) : new Response('No encontrado', { status: 404 });
  }
};
