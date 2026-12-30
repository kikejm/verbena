/* «En este pueblo han prohibido la letra A». Las palabras pierden sus aes, hasta que Churri descubre que «te quiero» no tiene ninguna. */
import { V, W, H, TAU, cl, mez, paso, tramo, CURVA, azar, clave } from '/videos/motor/motor.js';
import { palabra, letra, chispas, confeti, cohete, CIELO, luz, sello, polvo, brillo } from '/videos/motor/fx.js';
import { DIA, NOCHE, FIESTA, flecha } from './pueblo.js';
const mezLuz = (a, b, k) => Object.fromEntries(Object.keys(a).map(q => [q, Array.isArray(a[q]) ? a[q].map((v, i) => mez(v, b[q][i], k)) : mez(a[q], b[q], k)]));
const SOL = { arriba: [1.06, .98, .92], abajo: [.94, .80, .76], filo: [.60, .42, .26], dir: [-.55, .85], sombra: [.42, .5, .38] };
export default async function (M) {
  const v = M.voz, w = (id, n) => v[id].pal[n], S = (...a) => M.son(...a);
  /* una palabra puesta en el aire; en «cae» sus aes se sueltan y las demás se arriman */
  const sinA = (P, txt, o) => { const L = [...txt], n = L.length, lado = o.lado, sep = lado * 1.08, quedan = L.filter(l => l !== 'a' && l !== 'á').length; let j = 0;
    L.forEach((l, i) => { const es = l === 'a' || l === 'á', x0 = o.x + (i - (n - 1) / 2) * sep, x1 = es ? x0 : o.x + (j - (quedan - 1) / 2) * sep, r = azar(i * 7 + n + Math.round(o.t0 * 10)); if (!es) j++;
      const gi = [r(-7, 7), r(-5, 5), r(-7, 7)], vx = r(-.9, .9);
      letra(M, P, l, { i, de: o.de || [x0, o.y, o.z - .5], a: [x0, o.y, o.z], t0: o.t0 + i * .04, sube: .22, t1: 1e9, t2: o.t2 ?? 1e9, lado, fin: 'queda', mueve: (t, p, rr) => { if (es) { const u = t - o.cae - (i % 2) * .08; if (u <= 0) return null; return { p: V(p.x + vx * u, p.y - u * .9, p.z + 1.6 * u - 4.9 * u * u), r: [rr[0] + gi[0] * u, rr[1] + gi[1] * u, rr[2] + gi[2] * u] }; } const q = CURVA.rebote(cl((t - o.cae - .35) / .35)); return q <= 0 ? null : { p: V(mez(p.x, x1, q), p.y, p.z), r: rr }; } });
      S('pop', o.t0 + i * .04, .3, 0, { nota: i }); if (es) S('loza', o.cae + .5 + (i % 2) * .08, .45, (i - n / 2) * .1, { i }); });
    S('sello', o.cae, .5); M.golpe(o.cae, .3); };
  /* 1 y 2 · el bando ------------------------------------------------------------------------ */
  const pr = w('n1', 4).a, c1 = v.n2.a - .16, c2 = v.n3.a - .2;
  const botiA = k => M.actor({ id: 'boti', k, x: -.96, y: -1.5, esc: .88, gesto: [[0, { gx: .8, gy: -.7, yaw: 14, brow: .5, smile: .3, aL: .4, aR: .8 }], [pr, 'shock', { gx: .7, gy: -.7 }], [w('n2', 5).a, { gx: .6, gy: -.6, yaw: 12, brow: -.7, smile: -.6, eye: .8, aL: .3, aR: .3 }], [w('n2', 9).a, { gx: 0, gy: 0, brow: 1, smile: -.8, eye: 1.3, aL: 1.8, aR: 1.8 }]] });
  const churriA = k => M.actor({ id: 'churri', k, x: .96, y: -1.5, esc: .86, gesto: [[0, { gx: -.8, gy: -.7, yaw: -14, brow: .4, smile: .3, aL: .5, aR: .5 }], [pr + .1, { gx: -.4, yaw: -8, brow: -.5, smile: .1, eye: .8, aL: 1.0, aR: 1.0 }], [w('n2', 7).a, { gx: -.8, gy: -.7, yaw: -12, brow: .8, open: .3, smile: -.3, aL: .4, aR: .4 }]] });
  const base = { foto: 'bando', cielo: CIELO.dia, luz: SOL, foco: 6.4, ap: .10 };
  const p1 = await M.plano({ ...base, a: 0, b: c1, actores: [botiA('a'), churriA('a')], cam: [[0, { x: -.2, mx: 0, mz: -.06, zoom: 1.34 }], [pr, { x: -.05, mx: 0, mz: -.08, zoom: 1.24 }, 'l'], [pr + .3, { x: 0, mx: 0, mz: -.2, zoom: 1.10 }, 'fuera'], [c1, { x: .05, mx: 0, mz: -.2, zoom: 1.14 }]] });
  letra(M, p1, 'a', { de: [0, -.2, 2.3], a: [0, -.2, 2.42], t0: -.2, t1: 1e9, lado: .95, fin: 'queda' });
  M.efecto(pr, c1, (g, u) => sello(g, u, 'PROHIBIDA', W / 2, 560, 130, -.12), 2); S('sello', pr, 1); M.golpe(pr + .05, .8);
  const p2 = await M.plano({ ...base, a: c1, b: c2, actores: [botiA('b'), churriA('b')], cam: [[c1, { x: .1, mx: 0, mz: -.08, zoom: 1.28 }], [c2, { x: -.1, mx: 0, mz: -.14, zoom: 1.18 }, 'l']] });
  const PAL = [['pan', 5, 2.72], ['cama', 7, 2.28], ['mama', 9, 1.84]];
  PAL.forEach(([p, k, z]) => { const t = w('n2', k).a; sinA(p2, p, { x: 0, y: -.2, z, lado: .36, t0: t - .12, cae: t + .42 }); });
  /* 3 · el panadero ------------------------------------------------------------------------- */
  const c3 = v.n4.a - .2, k = v.k1.a;
  const croque = M.actor({ id: 'croque', x: 0, y: .02, z: .88, esc: .92, sombra: 0, tapa: .12, techo: 1.58, voces: ['k1'], gesto: [[c2, { gx: .3, brow: -.3, smile: .3, aL: .5, aR: .5 }], [w('n3', 4).a, { brow: .6, smile: 1, eye: .8, aL: 1.0, aR: 1.0 }], [k - .08, { smile: 1, brow: .9, aL: 2.6, aR: 1.4, hop: 6 }], [w('k1', 1).a, { smile: 1, brow: 1, aL: 1.4, aR: 2.6, hop: 8 }], [v.k1.b + .2, 'happy', {}]] });
  const p3 = await M.plano({ a: c2, b: c3, foto: 'obrador', cielo: CIELO.dia, luz: DIA, foco: 5.4, ap: .22, actores: [croque], cam: [[c2, { x: -.2, mx: -.08, mz: -.08, zoom: 1.14 }], [k - .1, { x: .02, mx: 0, mz: .02, zoom: 1.28 }], [k + .25, { x: .05, mx: 0, mz: .06, zoom: 1.54 }, 'fuera'], [c3, { x: .1, mx: 0, mz: .06, zoom: 1.66 }]] });
  palabra(M, p3, 'pn', { de: [0, -.4, 1.36], a: [0, -1.0, 2.66], t0: k, cada: .06, lee: c3 - k, lado: .42, vz: 1.0, fin: 'queda' });
  /* 4 y 5 · Lol y el intocable -------------------------------------------------------------- */
  const c4 = v.n5.a - .2, c5 = v.n6.a - .22, lol = v.l1.a;
  const lola = M.actor({ id: 'faro', x: .15, y: -8.2, voces: ['l1'], gesto: [[c3, { gx: -.2, smile: .2, brow: .2 }], [w('n4', 5).a, 'shock', { gy: -.5 }], [w('n4', 7).a, 'happy', {}], [lol - .1, { smile: 1, eye: .15, brow: .8, aL: 2.2, aR: 2.2, hop: 10 }], [v.l1.b + .1, 'happy', {}]] });
  const p4 = await M.plano({ a: c3, b: c4, foto: 'dia', cielo: CIELO.dia, luz: DIA, foco: 4.8, ap: .5, actores: [lola], cam: [[c3, { x: -.2, mx: .06, mz: -.66, zoom: 1.34 }], [lol - .1, { x: 0, mx: .08, mz: -.66, zoom: 1.46 }, 'l'], [lol + .2, { x: .05, mx: .08, mz: -.70, zoom: 1.66 }, 'fuera'], [c4, { x: .05, mx: .08, mz: -.70, zoom: 1.72 }]] });
  sinA(p4, 'lola', { x: .12, y: -8.7, z: 2.18, lado: .25, t0: c3 + .15, cae: w('n4', 5).a - .2 });
  const into = w('n5', 9).a;
  const churriB = M.actor({ id: 'churri', k: 'c', x: 0, y: -8.2, acc: t => t > into - .1 ? 'gafas' : 'nada', gesto: [[c4, 'wave', { smile: 1 }], [w('n5', 3).a, { smile: .8, brow: .8, aL: 1.0, aR: 1.8 }], [into - .1, { smile: 1, brow: .5, aL: 1.4, aR: 1.4, bL: 1, bR: 1, tilt: .08 }], [into + .8, 'dance', {}]] });
  await M.plano({ a: c4, b: c5, foto: 'dia', cielo: CIELO.dia, luz: DIA, foco: 4.8, ap: .5, actores: [churriB], cam: [[c4, { x: .2, mx: 0, mz: -.66, zoom: 1.30 }], [into - .1, { x: 0, mx: 0, mz: -.68, zoom: 1.42 }, 'l'], [into + .25, { x: 0, mx: 0, mz: -.78, zoom: 1.70 }, 'fuera'], [c5, { x: -.05, mx: 0, mz: -.78, zoom: 1.76 }]] });
  S('brillo', into, .6);
  /* 6 y 7 · de noche ------------------------------------------------------------------------- */
  const c6 = v.n9.a - .25, al = v.h1.a, B = v.h1.b + .5, Lz = V(.72, -8.2, 1.0), radio = t => t < B ? 0 : 16 * CURVA.s(tramo(B, B + 1.15, t)) + (t > B + 1.15 ? 30 : 0);
  const luzF = (t, a) => { const d = a && a.q0 ? Math.hypot(a.q0[0] - .72, a.q0[1] + 8.2) : 0; return mezLuz(NOCHE, FIESTA, paso(d * .9, d * .9 + 1.4, radio(t))); };
  const fuegos = [[.5, 150, 210, '#ffcf3a', 130], [.9, 400, 150, '#ff5a7a', 150], [1.4, 255, 110, '#59d0ff', 140], [1.8, 90, 130, '#b7f06a', 110], [2.2, 440, 230, '#ffcf3a', 130], [2.7, 200, 180, '#ff8a3a', 150], [3.3, 330, 120, '#e58aff', 150], [4.0, 120, 170, '#ffcf3a', 130], [4.6, 420, 160, '#59d0ff', 140]].map(([t, x, y, c, r], i) => ({ t: B + t, x, y, c, r, i }));
  const cieloF = (g, t) => { CIELO.noche(g, t, .5 * paso(B, B + 1, t)); CIELO.luna(g, 400, 250, 30); for (const f of fuegos) if (t >= f.t - .55 && t < f.t + 2) cohete(g, t - f.t + .55, f.i + 3, f); };
  for (const f of fuegos) if (f.t < c6) { S('cohete', f.t - .55, .16, (f.x - 270) / 400); S('trueno', f.t, .38, (f.x - 270) / 400, { i: f.i }); }
  const dos = w('n7', 2).a;
  const churriN = M.actor({ id: 'churri', x: -.68, y: -8.2, voces: ['h1'], gesto: [[c5, { gx: 1, yaw: 16, brow: .8, smile: .8, aL: .4, aR: 1.6 }], [w('n6', 8).a, { gx: 1, yaw: 16, brow: 1, smile: 1, eye: 1.1, aL: .9, aR: 1.9 }], [dos - .1, 'shock', { gx: .3 }], [dos + .6, { gx: .2, gy: .9, brow: -.8, smile: -.6, eye: .6, aL: .1, aR: .1, sq: .08 }], [al - .5, { gx: 1, yaw: 16, brow: .7, smile: .5, eye: 1.0, aL: .5, aR: 1.2 }], [al - .08, { gx: 1, yaw: 16, brow: .9, smile: .8, aL: .7, aR: 1.7 }], [B + 1.0, 'happy', { gx: .6 }], [B + 2.4, 'dance', {}]] });
  const lolaN = M.actor({ id: 'faro', x: .72, y: -8.2, voces: ['l2'], gesto: [[c5, { gx: -.9, yaw: -12, smile: .3, brow: .2 }], [dos + .2, { gx: -.5, gy: .7, brow: -.5, smile: -.4, eye: .7 }], [al + .3, { gx: -.9, yaw: -13, brow: 1.0, smile: .2, open: .4, eye: 1.35, aL: .4, aR: .4 }], [B, { gx: -.7, yaw: -10, brow: 1.1, smile: .9, open: .4, eye: 1.3, aL: 1.6, aR: 1.6, ext: 1, hop: 10, sq: -.1 }], [v.l2.a - .08, { gx: -1, yaw: -14, smile: 1, eye: 1.1, brow: .8, ext: 1, aL: 1.7, aR: .9, tilt: -.06 }], [v.l2.b + .3, { gx: -1, yaw: -14, smile: 1, eye: .12, brow: .8, ext: 1, aL: .9, aR: .9 }]] });
  const pf = await M.plano({ a: c5, b: c6, foto: 'apagada', foto2: 'encendida', cielo: cieloF, luz: luzF, foco: 4.8, ap: .42, onda: t => [.72, -8.2, 1.0, radio(t)], actores: [churriN, lolaN], brillo: t => mez(1.32, 1, paso(B, B + .7, t)) + .22 * Math.max(0, ...fuegos.map(f => t > f.t ? Math.exp(-(t - f.t) * 7) : 0)),
    cam: [[c5, { x: -.2, mx: 0, mz: -.66, zoom: 1.24 }], [v.n7.a, { x: -.1, mx: 0, mz: -.66, zoom: 1.30 }, 'l'], [dos + .3, { x: -.3, mx: -.3, mz: -.68, zoom: 1.46 }, 'fuera'], [al - .2, { x: -.25, mx: -.2, mz: -.68, zoom: 1.40 }], [B, { x: -.05, mx: 0, mz: -.66, zoom: 1.34 }], [B + 1.3, { x: 0, y: -.2, mx: 0, mz: -.16, zoom: 1.05 }, 'fuera'], [c6, { x: 0, y: -.2, mx: 0, mz: -.2, zoom: 1.12 }, 'l']],
    encima: (g, t) => { if (t > B && t < B + 1.4) { const [x, y, e] = M.punto(Lz), u = t - B; luz(g, x, y, e * (1.0 + u * 3), '#ffd070', .9 * Math.exp(-u * 2.6)); chispas(M, g, u, Lz, 9, { n: 60, v: 5, dur: 1.3, g: 1, w: 6 }); } } });
  sinA(pf, 'amar', { x: 0, y: -8.65, z: 2.24, lado: .30, t0: v.n7.a - .1, cae: dos + .15, t2: al - .2 });
  ['te', 'quiero'].forEach((p, i) => palabra(M, pf, p, { de: [-.62, -8.5, .92], a: [-.04, -8.65, 2.44 - i * .34], t0: al + i * .3, cada: .06, lee: 9, lado: .26, fin: 'queda', ruido: i === 0 }));
  S('encendido', B, 1); M.golpe(B + .02, .9); M.efecto(B + .7, c6, (g, u) => confeti(g, u, 21, { n: 120, dur: 7 }));
  /* 8 · el cartel --------------------------------------------------------------------------- */
  const L8 = { arriba: [1.06, .94, .84], abajo: [.90, .72, .68], filo: [.9, .55, .25], dir: [.6, .8], sombra: [-.5, .5, .42] }, gente = (id, x, y, g) => M.actor({ id, k: 'z', x, y, esc: .92, gesto: [[c6, 'dance'], [v.n10.a, g || 'clap'], [v.n10.a + 1.6, 'wave']] });
  M.dur = v.n10.b + .5;
  await M.plano({ a: c6, b: 99, foto: 'cartel', cielo: CIELO.tarde, luz: L8, foco: 6.3, ap: .1, actores: [gente('churri', -.52, -6.2), gente('faro', .50, -6.2), gente('boti', -1.35, -5.9), gente('croque', 1.36, -5.9, 'think')], cam: [[c6, { x: -.3, mx: 0, mz: -.42, zoom: .99 }], [M.dur, { x: .25, mx: 0, mz: -.42, zoom: 1.12 }, 'l']] });
  M.efecto(v.n9.pal.find(p => /enlace/i.test(p.p)).a - .1, 99, (g, u) => flecha(g, u), 2); M.efecto(c6, M.dur, (g, u) => confeti(g, u + 2.5, 33, { n: 70, dur: 8 }));
  for (const [t, d] of [[c2, 1], [c3, -1], [c4, 1], [c6, -1]]) M.latigazo(t, d); S('grillos', c5 + .1, .5, 0, { dur: B - c5 }); S('tension', dos - .2, .5, 0, { dur: al - dos - .2 });
  S('musica', 0, .45, 0, { pieza: 'feria', dur: c2 }); S('musica', c2, .5, 0, { pieza: 'plaza', dur: c5 - c2 }); S('musica', B + .02, .9, 0, { pieza: 'verbena', prisa: 1.22, dur: M.dur - B - .1 });
}
