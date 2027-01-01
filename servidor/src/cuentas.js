/* Cuentas de invitado y progreso en la nube. Sin correo ni contraseña: el móvil guarda una llave al azar y aquí solo queda su huella. */
import { alAzar, huella, LENGUAS } from './juego.js';
import { amigos, borraAmigos } from './amigos.js';

const TOPE = 60000, CADUCA = 15 * 60e3, abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ok = (o, status = 200) => Response.json(o, { status, headers: { 'Cache-Control': 'no-store' } }), mal = (status, q) => ok({ error: q }, status);

async function quien(req, B) { const m = /^Bearer ([a-z0-9]{12})\.([a-z0-9]{40})$/.exec(req.headers.get('Authorization') || ''); if (!m) return null; const f = await B.prepare('SELECT jugador FROM llaves WHERE huella = ?').bind(await huella(m[2])).first(); return f && f.jugador === m[1] ? f.jugador : null; }
const llave = async (B, jugador) => { const clave = alAzar(40); return [clave, B.prepare('INSERT INTO llaves (huella, jugador, creada) VALUES (?,?,?)').bind(await huella(clave), jugador, Date.now())]; };

const borra = (B, id) => B.batch([...borraAmigos(B, id), ...['llaves', 'progreso', 'traspasos'].map(T => B.prepare(`DELETE FROM ${T} WHERE jugador = ?`).bind(id)), B.prepare('UPDATE resultados SET jugador = NULL WHERE jugador = ?').bind(id), B.prepare('DELETE FROM jugadores WHERE id = ?').bind(id)]);
/* Cada noche: fuera las cuentas con dos años sin guardar nada (lo dice publico/privacidad.html) y los códigos caducados. */
export async function limpia(B, t = Date.now()) {
  const { results } = await B.prepare('SELECT j.id FROM jugadores j LEFT JOIN progreso p ON p.jugador = j.id WHERE j.creado < ?1 AND COALESCE(p.cambiado, 0) < ?1 LIMIT 40').bind(t - 730 * 864e5).all();
  for (const f of results) await borra(B, f.id); await B.prepare('DELETE FROM traspasos WHERE caduca < ?').bind(t).run(); await B.prepare('DELETE FROM invitaciones WHERE creada < ?').bind(t - 36e5).run(); return results.length;
}

export async function cuentas(req, env, ruta) {
  const B = env.BD, ip = req.headers.get('CF-Connecting-IP') || 'local', t = Date.now(), metodo = req.method, alta = async () => !!env.PRUEBAS || env.ALTAS.limit({ key: ip }).then(r => r.success);
  if (ruta === 'cuenta' && metodo === 'POST') {
    if (!(await alta())) return mal(429, 'despacio'); const q = await req.json().catch(() => ({})), id = alAzar(12), [clave, mete] = await llave(B, id);
    await B.batch([B.prepare('INSERT INTO jugadores (id, creado, visto, idioma) VALUES (?,?,?,?)').bind(id, t, t, LENGUAS.includes(q.l) ? q.l : 'es'), mete]); return ok({ id, clave }, 201);
  }
  /* El código de traspaso abre la misma cuenta en otro móvil, con su propia llave. Vale una vez. */
  if (ruta === 'traspaso/usar' && metodo === 'POST') {
    if (!(await alta())) return mal(429, 'despacio'); const q = await req.json().catch(() => ({})), c = String(q.codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 8) return mal(400, 'codigo');
    const f = await B.prepare('DELETE FROM traspasos WHERE codigo = ? RETURNING jugador, caduca').bind(c).first(); if (!f || f.caduca < t) return mal(404, 'codigo'); const [clave, mete] = await llave(B, f.jugador); await mete.run(); return ok({ id: f.jugador, clave });
  }
  const id = await quien(req, B); if (!id) return mal(401, 'llave');
  if (ruta === 'amigos' || ruta.startsWith('amigos/')) return amigos(req, env, ruta, id, { ok, mal });
  if (ruta === 'progreso' && metodo === 'GET') { const f = await B.prepare('SELECT rev, datos FROM progreso WHERE jugador = ?').bind(id).first(); return ok(f ? { rev: f.rev, datos: JSON.parse(f.datos) } : { rev: 0, datos: null }); }
  if (ruta === 'progreso' && metodo === 'PUT') {
    const s = await req.text(); if (s.length > TOPE) return mal(413, 'grande'); let q; try { q = JSON.parse(s); } catch { return mal(400, 'datos'); } if (!q || !Number.isInteger(q.rev) || !q.datos || typeof q.datos !== 'object') return mal(400, 'datos'); const datos = JSON.stringify(q.datos);
    /* Solo entra si nadie ha guardado desde la última vez que este móvil miró. Si no, se le da lo que hay para que lo junte. */
    const r = await B.prepare('INSERT INTO progreso (jugador, rev, datos, cambiado) SELECT ?1, 1, ?2, ?3 WHERE ?4 = 0 OR EXISTS (SELECT 1 FROM progreso WHERE jugador = ?1) ON CONFLICT (jugador) DO UPDATE SET rev = rev + 1, datos = ?2, cambiado = ?3 WHERE rev = ?4 RETURNING rev').bind(id, datos, t, q.rev).first();
    if (r) return ok({ rev: r.rev }); const f = await B.prepare('SELECT rev, datos FROM progreso WHERE jugador = ?').bind(id).first(); return ok(f ? { rev: f.rev, datos: JSON.parse(f.datos) } : { rev: 0, datos: null }, 409);
  }
  if (ruta === 'traspaso' && metodo === 'POST') { const c = alAzar(8, abc); await B.batch([B.prepare('DELETE FROM traspasos WHERE jugador = ?1 OR caduca < ?2').bind(id, t), B.prepare('INSERT INTO traspasos (codigo, jugador, caduca) VALUES (?,?,?)').bind(c, id, t + CADUCA)]); return ok({ codigo: c, minutos: CADUCA / 60e3 }); }
  /* Borrar la cuenta lo quita todo. Los resultados de partidas quedan, pero ya no dicen de quién son. */
  if (ruta === 'cuenta' && metodo === 'DELETE') { await borra(B, id); return ok({ borrada: true }); }
  return mal(404, 'ruta');
}
