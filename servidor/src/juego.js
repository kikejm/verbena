/* Las reglas del juego, las mismas que usa el móvil: un solo código para repartir, juzgar y contar. */
import './suelo.js';
import '../../js/azar.js';
import '../../js/dict.js';
import '../../js/board.js';
import '../../js/rules.js';
import '../../js/corona.js';

export const VB = globalThis.VB;
/* Quien completa un bando de los banderines cuando son impares. Juega sin las manías de ningún personaje. */
VB.cast = { CAST: { robot: { quirk: { pace: 1, long: 1 } } } };
export const LENGUAS = ['es', 'ca', 'en', 'fr', 'de', 'it', 'pt'];
export const MODOS = Object.keys(VB.rules.MODES);
export const DURACIONES = [60, 90, 120, 150, 180, 240, 300];
export const TABLEROS = VB.board.SIZES;

/* Los diccionarios viajan con la web del juego. Aquí se leen sin ejecutarlos y se quedan abiertos mientras viva esta copia del servidor. */
const abiertos = {};
export function lengua(env, l) {
  return abiertos[l] || (abiertos[l] = (async () => {
    const r = await env.WEB.fetch(`https://web/jugar/js/dic/${l}.js`);
    if (!r.ok) throw Error('sin diccionario ' + l);
    const s = await r.text(), saca = q => { const m = s.match(q); if (!m) throw Error('diccionario ilegible ' + l); return m[1]; };
    (VB.DIC = VB.DIC || {})[l] = { n: Number(saca(/\bn:(\d+)/)), bolsa: JSON.parse(saca(/\bbolsa:(\{[^}]*\})/)), z: saca(/\bz:"([^"]*)"/), c: saca(/\bc:"([^"]*)"/) };
    VB.dict.abre(l);
  })().catch(e => { delete abiertos[l]; throw e; }));
}

/* Lo que llega de un móvil nunca se usa sin pasar por aquí. */
export const limpia = (v, n = 14) => String(v == null ? '' : v).replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, n);
export const ficha = v => (/^[a-z0-9_]{1,16}$/.test(v) ? v : null);
export const entero = (v, a, b) => { const n = Math.trunc(Number(v)); return n >= a && n <= b ? n : a; };
export const alAzar = (n, abc = 'abcdefghijkmnpqrstuvwxyz23456789') => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => abc[b % abc.length]).join('');
export const huella = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
