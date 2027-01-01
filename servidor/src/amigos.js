/* Amigos: cada cuenta que lo usa tiene un ID que se puede compartir. La amistad hay que aceptarla, y solo entre amigos se ve algo.
   Lo que se enseña de alguien no se sube aparte: sale de su progreso guardado, y de él solo los campos que se nombran aquí.
   Ese progreso lo escribe un móvil, así que nada se devuelve sin limpiar. */
import { alAzar, limpia, ficha } from './juego.js';

const TOPE = 50, PIDEN = 30, CADUCA = 5 * 60e3, VISTO = 60e3, abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ID = /^[A-HJ-NP-Z2-9]{8}$/;
export const codigoDe = v => { const c = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return ID.test(c) ? c : null; };
const num = (v, max = 1e9) => { const n = Math.trunc(Number(v)); return n > 0 ? Math.min(n, max) : 0; };
const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const NIVELES = 400, STATS = ['words', 'best', 'ronda', 'wins', 'games', 'uni', 'rachaMax', 'dmax', 'jamones', 'chorizos', 'faros'];

/* El ID se crea la primera vez que se entra en «Amigos». */
async function perfil(B, id, t) {
  for (let k = 0; k < 5; k++) {
    const f = await B.prepare('SELECT codigo, visto FROM perfiles WHERE jugador = ?').bind(id).first();
    if (f) { if (t - f.visto > VISTO) await B.prepare('UPDATE perfiles SET visto = ? WHERE jugador = ?').bind(t, id).run(); return f.codigo; }
    await B.prepare('INSERT OR IGNORE INTO perfiles (jugador, codigo, visto) VALUES (?,?,?)').bind(id, alAzar(8, abc), t).run();
  }
  throw Error('sin ID');
}
/* Lo mínimo para saber quién es: nombre, personaje, complemento y marco. */
function cara(codigo, yo) { yo = obj(yo); return { id: codigo, n: limpia(yo.name) || '', c: ficha(yo.char), a: ficha(yo.acc), m: ficha(yo.marco) }; }
/* La ficha completa, la que ven los amigos. */
function completa(codigo, datos, t) {
  const d = obj(datos), cam = obj(d.camino), st = obj(d.stats), out = cara(codigo, d.yo);
  out.f = (Array.isArray(cam.f) ? cam.f : []).slice(0, NIVELES).map(v => num(v, 3));
  out.marcas = {}; for (const [k, v] of Object.entries(obj(cam.m)).slice(0, NIVELES)) if (/^\d{1,3}$/.test(k)) out.marcas[k] = { p: num(obj(v).p, 1e6), l: ficha(obj(v).l) };
  out.stats = Object.fromEntries(STATS.map(k => [k, num(st[k])])); out.stats.long = String(st.long || '').replace(/[^\p{L}]/gu, '').slice(0, 20);
  /* Los retos de la última semana, con su idioma: cada uno es un tablero distinto. */
  out.reto = {}; const desde = new Date(t - 8 * 864e5).toISOString().slice(0, 10);
  for (const [k, v] of Object.entries(d)) { const m = /^reto\.(\d{4}-\d\d-\d\d)(\.[a-z]{2})?$/.exec(k); if (m && m[1] >= desde) out.reto[k.slice(5)] = { s: num(obj(v).s, 1e6), n: num(obj(v).n, 1e4), lit: num(Math.max(num(obj(v).lit, 3), num(obj(v).ml, 3)), 3) }; }
  return out;
}
const leer = s => { try { return JSON.parse(s); } catch { return {}; } };
/* El código y los datos de quienes cumplen la condición. */
const gente = async (B, sql, ...x) => (await B.prepare(sql).bind(...x).all()).results;
const amigosDe = (B, id) => gente(B, 'SELECT p.codigo, p.visto, g.datos FROM amistades a JOIN perfiles p ON p.jugador = a.para LEFT JOIN progreso g ON g.jugador = a.para WHERE a.de = ? AND a.estado = 1 LIMIT ?', id, TOPE);
const pidenA = (B, id) => gente(B, "SELECT p.codigo, json_extract(g.datos, '$.yo') AS yo FROM amistades a JOIN perfiles p ON p.jugador = a.de LEFT JOIN progreso g ON g.jugador = a.de WHERE a.para = ? AND a.estado = 0 ORDER BY a.creada LIMIT ?", id, PIDEN);
const cuantos = async (B, id) => (await B.prepare('SELECT COUNT(*) AS n FROM amistades WHERE de = ? AND estado = 1').bind(id).first()).n;
const hazAmigos = (B, x, y, t) => B.batch([[x, y], [y, x]].map(([a, b]) => B.prepare('INSERT INTO amistades (de, para, estado, creada) VALUES (?,?,1,?) ON CONFLICT (de, para) DO UPDATE SET estado = 1').bind(a, b, t)));

export const borraAmigos = (B, id) => [B.prepare('DELETE FROM amistades WHERE de = ?1 OR para = ?1').bind(id), B.prepare('DELETE FROM invitaciones WHERE de = ?1 OR para = ?1').bind(id), B.prepare('DELETE FROM perfiles WHERE jugador = ?').bind(id)];

/* ruta empieza por «amigos»; quien llama ya está identificado. */
export async function amigos(req, env, ruta, id, { ok, mal }) {
  const B = env.BD, t = Date.now(), metodo = req.method, mio = await perfil(B, id, t), q = metodo === 'POST' ? obj(await req.json().catch(() => null)) : {};
  const otro = async c => { const k = codigoDe(c); if (!k) return null; return B.prepare('SELECT jugador, codigo FROM perfiles WHERE codigo = ?').bind(k).first(); };
  if (ruta === 'amigos' && metodo === 'GET') {
    const [A, P] = await Promise.all([amigosDe(B, id), pidenA(B, id)]);
    return ok({ id: mio, amigos: A.map(f => ({ ...completa(f.codigo, leer(f.datos), t), visto: Math.max(0, t - f.visto) })), piden: P.map(f => cara(f.codigo, leer(f.yo))) });
  }
  /* Lo que se pregunta de vez en cuando con el juego abierto: cuántas peticiones hay y quién invita a su sala. */
  if (ruta === 'amigos/avisos' && metodo === 'GET') {
    const n = (await B.prepare('SELECT COUNT(*) AS n FROM amistades WHERE para = ? AND estado = 0').bind(id).first()).n;
    const { results } = await B.prepare('DELETE FROM invitaciones WHERE para = ? RETURNING de, sala, creada').bind(id).all(), inv = [];
    for (const x of results) if (t - x.creada < CADUCA) { const f = await B.prepare("SELECT p.codigo, json_extract(g.datos, '$.yo') AS yo FROM perfiles p LEFT JOIN progreso g ON g.jugador = p.jugador WHERE p.jugador = ?").bind(x.de).first(); if (f) inv.push({ ...cara(f.codigo, leer(f.yo)), sala: x.sala }); }
    return ok({ piden: n, invitan: inv });
  }
  /* Adivinar ID a fuerza de probar: con freno. */
  if (metodo === 'POST' || ruta.startsWith('amigos/quien/')) { if (!env.PRUEBAS && !(await env.PUERTA.limit({ key: 'amigos ' + id })).success) return mal(429, 'despacio'); }
  /* Antes de pedir amistad desde un enlace o un QR se enseña a quién. */
  if (ruta.startsWith('amigos/quien/') && metodo === 'GET') {
    const o = await otro(ruta.slice(13)); if (!o) return mal(404, 'codigo'); const f = await B.prepare("SELECT json_extract(datos, '$.yo') AS yo FROM progreso WHERE jugador = ?").bind(o.jugador).first(), r = await B.prepare('SELECT estado FROM amistades WHERE de = ? AND para = ?').bind(id, o.jugador).first();
    return ok({ ...cara(o.codigo, leer(f && f.yo)), estado: o.jugador === id ? 'yo' : !r ? 'no' : r.estado ? 'amigo' : 'pedida' });
  }
  if (ruta === 'amigos' && metodo === 'POST') {
    const o = await otro(q.id); if (!o) return mal(404, 'codigo'); if (o.jugador === id) return mal(400, 'yo');
    const ida = await B.prepare('SELECT estado FROM amistades WHERE de = ? AND para = ?').bind(id, o.jugador).first(); if (ida) return ok({ estado: ida.estado ? 'amigo' : 'pedida' });
    if ((await cuantos(B, id)) >= TOPE) return mal(409, 'lleno');
    /* Si la otra persona ya la había pedido, con esto quedan hechos. */
    const vuelta = await B.prepare('SELECT estado FROM amistades WHERE de = ? AND para = ?').bind(o.jugador, id).first();
    if (vuelta) { if ((await cuantos(B, o.jugador)) >= TOPE) return mal(409, 'lleno_otro'); await hazAmigos(B, id, o.jugador, t); return ok({ estado: 'amigo' }); }
    const pend = (await B.prepare('SELECT COUNT(*) AS n FROM amistades WHERE para = ? AND estado = 0').bind(o.jugador).first()).n; if (pend >= PIDEN) return mal(409, 'lleno_otro');
    await B.prepare('INSERT OR IGNORE INTO amistades (de, para, estado, creada) VALUES (?,?,0,?)').bind(id, o.jugador, t).run(); return ok({ estado: 'pedida' }, 201);
  }
  if (ruta === 'amigos/responde' && metodo === 'POST') {
    const o = await otro(q.id); if (!o) return mal(404, 'codigo'); const r = await B.prepare('SELECT estado FROM amistades WHERE de = ? AND para = ?').bind(o.jugador, id).first(); if (!r) return mal(404, 'peticion');
    if (!q.si) { await B.prepare('DELETE FROM amistades WHERE de = ? AND para = ? AND estado = 0').bind(o.jugador, id).run(); return ok({ estado: 'no' }); }
    if ((await cuantos(B, id)) >= TOPE) return mal(409, 'lleno'); if ((await cuantos(B, o.jugador)) >= TOPE) return mal(409, 'lleno_otro'); await hazAmigos(B, id, o.jugador, t); return ok({ estado: 'amigo' });
  }
  if (ruta === 'amigos/invita' && metodo === 'POST') {
    const o = await otro(q.id), sala = String(q.sala || '').toUpperCase(); if (!o || !/^[A-Z]{4}$/.test(sala)) return mal(400, 'datos');
    const r = await B.prepare('SELECT 1 AS si FROM amistades WHERE de = ? AND para = ? AND estado = 1').bind(id, o.jugador).first(); if (!r) return mal(403, 'amigo');
    await B.prepare('INSERT INTO invitaciones (para, de, sala, creada) VALUES (?,?,?,?) ON CONFLICT (para, de) DO UPDATE SET sala = excluded.sala, creada = excluded.creada').bind(o.jugador, id, sala, t).run(); return ok({ enviada: true });
  }
  if (ruta.startsWith('amigos/') && metodo === 'DELETE') {
    const o = await otro(ruta.slice(7)); if (!o) return mal(404, 'codigo'); await B.batch([B.prepare('DELETE FROM amistades WHERE (de = ?1 AND para = ?2) OR (de = ?2 AND para = ?1)').bind(id, o.jugador), B.prepare('DELETE FROM invitaciones WHERE (de = ?1 AND para = ?2) OR (de = ?2 AND para = ?1)').bind(id, o.jugador)]); return ok({ quitado: true });
  }
  return mal(404, 'ruta');
}
