/* «En este pueblo, cada letra cuesta un euro». Churri solo tiene tres y «te quiero» son ocho: se los gana encontrando palabras en el muro. */
import { V, W, H, TAU, cl, mez, paso, tramo, CURVA, azar, clave } from '/videos/motor/motor.js';
import { palabra, letra, chispas, confeti, cohete, CIELO, luz, sello, polvo, brillo } from '/videos/motor/fx.js';
import { DIA, NOCHE, FIESTA, flecha } from './pueblo.js';
import { chapa } from './pan.js';
const mezLuz = (a, b, k) => Object.fromEntries(Object.keys(a).map(q => [q, Array.isArray(a[q]) ? a[q].map((v, i) => mez(v, b[q][i], k)) : mez(a[q], b[q], k)]));
const ROJO = '#d3122c', VERDE = '#1c8c4c';
/* el monedero de Churri: moneda y cifra, que da un bote cada vez que cambia */
function monedero(g, n, q, x = 250, y = 330) {
  const k = 1 + .28 * Math.exp(-q * 9) * (q >= 0 ? 1 : 0); g.save(); g.translate(x, y); g.scale(k, k); g.shadowColor = 'rgba(20,0,16,.45)'; g.shadowBlur = 24; g.shadowOffsetY = 10; g.fillStyle = '#fff4e0'; g.beginPath(); g.roundRect(-170, -82, 340, 164, 82); g.fill(); g.shadowColor = 'transparent';
  g.fillStyle = '#d99512'; g.beginPath(); g.arc(-86, 0, 62, 0, TAU); g.fill(); g.fillStyle = '#ffd042'; g.beginPath(); g.arc(-86, -4, 56, 0, TAU); g.fill(); g.strokeStyle = '#d99512'; g.lineWidth = 6; g.beginPath(); g.arc(-86, -4, 42, 0, TAU); g.stroke(); g.fillStyle = '#a96f08'; g.font = '900 62px Gabarito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('€', -86, 0);
  g.fillStyle = '#3b0a26'; g.font = '900 118px Gabarito'; g.fillText(String(n), 62, 8); g.restore();
}
export default async function (M) {
  const v = M.voz, w = (id, n) => v[id].pal[n], S = (...a) => M.son(...a);
  /* lo que se paga sale volando de la boca: monedas que suben y la etiqueta con el precio */
  const precio = (txt, t0, t1, x, y, col = ROJO, s = 104) => { M.efecto(t0, t1, (g, u) => chapa(g, txt, x, y - 26 * cl(u / 1.2), s, u, -.06, col, t1 - t0 - u), 2); S('moneda', t0, .8); };
  /* 1 · «¡Ey!» ------------------------------------------------------------------------------ */
  const c1 = v.n2.a - .16, c2 = v.n3.a - .18;
  const boti = M.actor({ id: 'boti', x: -.46, y: -8.3, voces: ['b1'], gesto: [[0, 'wave', { gx: .35, open: .5 }], [v.b1.b + .1, { gx: .5, gy: -.7, brow: -.6, smile: -.4, eye: 1.2, aL: .3, aR: .3 }], [v.n1.a + 1.2, { gx: 0, gy: 0, brow: .7, smile: .1, aL: 1.0, aR: 1.0, bL: 1.1, bR: 1.1, tilt: .06 }]] });
  const p1 = await M.plano({ a: 0, b: c1, foto: 'dia', cielo: CIELO.dia, luz: DIA, foco: 4.8, ap: .55, actores: [boti], cam: [[0, { x: -.28, z: .02, mx: -.40, mz: -.74, zoom: 1.70 }], [.6, { x: -.26, mx: -.40, mz: -.62, zoom: 1.40 }, 'fuera'], [c1, { x: -.12, mx: -.36, mz: -.64, zoom: 1.54 }]] });
  palabra(M, p1, 'ey', { de: [-.44, -8.55, .74], a: [-.40, -8.75, 2.18], t0: .12, cada: .05, lee: 9, lado: .40, fin: 'queda' }); precio('−2 €', .55, c1, 760, 620);
  /* 2 · buenos días son once ---------------------------------------------------------------- */
  const onc = w('n2', 6).a, bd = w('n2', 4).a;
  const casta = M.actor({ id: 'casta', x: [[0, 2.6], [c1, 2.0], [c1 + .6, .76, 'fuera']], y: -8.1, alt: t => { const u = t - c1; return u > 0 && u < .7 ? Math.abs(Math.sin(u * 11)) * .09 : 0; }, gesto: [[0, { gx: -1, yaw: -12, smile: .8, aR: 1.4 }], [bd - .05, 'wave', { gx: -1, open: .7, brow: .8 }], [onc - .05, 'shock', { gx: -.8 }]] });
  const botiB = M.actor({ id: 'boti', k: 'b', x: -.46, y: -8.3, gesto: [[c1, { gx: 1, yaw: 14, smile: .3, brow: .3 }], [bd, { gx: 1, yaw: 14, brow: 1, eye: 1.3, smile: -.2, aL: 1.6, aR: 1.6 }], [onc, { gx: .4, gy: .6, brow: -.7, smile: -.6, eye: .7 }]] });
  const p2 = await M.plano({ a: c1, b: c2, foto: 'dia', cielo: CIELO.dia, luz: DIA, foco: 4.8, ap: .5, actores: [botiB, casta], cam: [[c1, { x: .1, mx: .12, mz: -.62, zoom: 1.20 }], [onc - .1, { x: .12, mx: .14, mz: -.64, zoom: 1.30 }, 'l'], [onc + .2, { x: .14, mx: .16, mz: -.60, zoom: 1.18 }, 'fuera'], [c2, { x: .14, mx: .16, mz: -.62, zoom: 1.22 }]] });
  palabra(M, p2, 'buenos', { de: [.76, -8.35, .66], a: [.10, -8.7, 2.36], t0: bd - .1, cada: .03, lee: onc - bd + .55, lado: .25, cae: .03 }); palabra(M, p2, 'dias', { de: [.76, -8.35, .66], a: [.14, -8.7, 2.06], t0: bd + .2, cada: .03, lee: onc - bd + .30, lado: .25, cae: .03, ruido: false });
  precio('11 €', onc, c2, 540, 470, ROJO, 140); S('sello', onc, .8); M.golpe(onc + .03, .6);
  /* 3 · el panadero ------------------------------------------------------------------------- */
  const c3 = v.n4.a - .2, k = v.k1.a, fin = v.k1.b + .1;
  const croque = M.actor({ id: 'croque', x: 0, y: .02, z: .88, esc: .92, sombra: 0, tapa: .12, techo: 1.58, voces: ['k1'], gesto: [[c2, { gx: .4, brow: .2, smile: .7, aL: .7, aR: .7 }], [w('n3', 3).a, { brow: -.8, smile: -.5, gy: .7, eye: .7, aL: .3, aR: .3 }], [k - .08, { smile: 1, brow: .8, aL: 2.6, aR: 2.6, hop: 6 }], [fin + .1, 'shock', { gy: -.4 }]] });
  const p3 = await M.plano({ a: c2, b: c3, foto: 'obrador', cielo: CIELO.dia, luz: DIA, foco: 5.4, ap: .22, actores: [croque], cam: [[c2, { x: -.2, mx: -.08, mz: -.08, zoom: 1.14 }], [k - .1, { x: .02, mx: 0, mz: .02, zoom: 1.30 }], [k + .25, { x: .05, mx: 0, mz: .06, zoom: 1.56 }, 'fuera'], [c3, { x: .1, mx: 0, mz: .06, zoom: 1.66 }]] });
  ['pan', 'recien', 'hecho'].forEach((p, i) => palabra(M, p3, p, { de: [0, -.4, 1.36], a: [0, -1.05, 2.86 - i * .30], t0: k + i * .22, cada: .03, lee: c3 - k - i * .22 + .4, lado: .22, cae: .02, vz: 1.0, ruido: i === 0 }));
  [['−3 €', 0, 230], ['−6 €', .35, 850], ['−5 €', .7, 250]].forEach(([t, d, x], i) => precio(t, k + d + .1, c3, x, 660 + i * 180, ROJO, 92));
  /* 4 · «te quiero» ------------------------------------------------------------------------- */
  const c4 = v.n6.a - .2, tq = w('n4', 4).a, ocho = w('n5', 1).a, tres = w('n5', 4).a;
  const churriA = () => ({ id: 'churri', x: -.68, y: -8.2, filo: [.36, .32, .66] }), lolaA = () => ({ id: 'faro', x: .72, y: -8.2, filo: [.36, .32, .66] });
  const p4 = await M.plano({ a: c3, b: c4, foto: 'apagada', cielo: (g, t) => { CIELO.noche(g, t); CIELO.luna(g, 400, 250, 32); }, luz: NOCHE, foco: 4.8, ap: .5, brillo: () => 1.32,
    actores: [M.actor({ ...churriA(), gesto: [[c3, { gx: 1, yaw: 16, brow: .7, smile: .5, aL: .3, aR: .3 }], [tq - .05, { gx: 1, yaw: 16, brow: 1, smile: 1, eye: 1.1, aL: .8, aR: 1.8 }], [ocho, 'shock', { gy: -.6 }], [tres, { gx: .3, gy: .9, brow: -.8, smile: -.7, eye: .6, aL: .1, aR: .1, sq: .08 }]] }), M.actor({ ...lolaA(), gesto: [[c3, { gx: -.2, gy: .5, smile: .1, eye: .8 }], [tq, { gx: -.9, yaw: -12, brow: .5, smile: .4, eye: 1.1 }], [tres + .2, { gx: -.2, gy: .6, brow: -.4, smile: -.3, eye: .7 }]] })],
    cam: [[c3, { x: -.2, mx: -.1, mz: -.66, zoom: 1.22 }], [ocho - .1, { x: -.3, mx: -.3, mz: -.68, zoom: 1.42 }, 'l'], [ocho + .25, { x: -.05, mx: 0, mz: -.56, zoom: 1.18 }, 'fuera'], [c4, { x: -.05, mx: 0, mz: -.58, zoom: 1.24 }]] });
  ['te', 'quiero'].forEach((p, i) => palabra(M, p4, p, { de: [-.62, -8.5, .92], a: [-.1, -8.75, 2.46 - i * .32], t0: tq + i * .18, cada: .04, lee: 9, lado: .24, fin: 'queda', ruido: i === 0 }));
  precio('8 €', ocho, c4, 870, 560, ROJO, 140); S('sello', ocho, .8); M.golpe(ocho + .03, .7);
  M.efecto(tres - .1, c4, (g, u) => monedero(g, 3, u - .1), 2); S('tic', tres, .5);
  /* 5 · el muro: las palabras se pagan (tablero BOTI: solo se encienden las letras, en orden) */
  const c5 = v.h1.a - .5, BESO = [5, 8, 12, 13], SOL = [2, 6, 3], tB = v.n7.a, tS = v.n8.a, PASO = .16, on = new Array(16).fill(0);
  const cobraB = tB + .75, cobraS = tS + .65, enc = (R, t0, fin, t) => R.forEach((i, k) => { if (t >= t0 + k * PASO && t < fin) on[i] = 1; });
  const pm = await M.plano({ a: c4, b: c5, foto: 'muro_b', foto2: 'muro_b_on', cielo: (g, t) => { CIELO.noche(g, t); CIELO.luna(g, 95, 60, 26); }, luz: { ...NOCHE, arriba: [.80, .64, .74], abajo: [.44, .34, .52], filo: [.55, .38, .30] }, foco: 6.6, ap: .1, lado: .585,
    on: (t, u) => { on.fill(0); enc(BESO, tB, tS - .1, t); enc(SOL, tS, 1e9, t); for (let i = 0; i < 16; i++) u[i] = on[i]; },
    actores: [M.actor({ id: 'churri', x: [[c4, -2.0], [c4 + 1.1, -.98, 'fuera']], y: -1.15, alt: t => { const u = t - c4; return u < 1.1 ? Math.abs(Math.sin(u * 10)) * .07 : 0; }, gesto: [[c4, { gx: 1, yaw: 20, smile: .2, brow: .4, aL: 1.0, aR: 1.0 }], [c4 + 1.1, { gx: 1, gy: -.6, yaw: 22, brow: .5, aL: .4, aR: .4 }], [w('n6', 9).a, { gx: .2, yaw: 4, brow: 1.1, eye: 1.4, smile: 1, aL: 1.6, aR: 1.6 }], [tB - .3, 'think', { gx: 1, yaw: 22 }], [cobraB, { gx: .2, yaw: 4, smile: 1, brow: .9, eye: 1.2, aL: 2.4, aR: 2.4, hop: 12 }], [tS - .2, 'think', { gx: 1, yaw: 22 }], [cobraS, 'happy', { gx: .2 }]] })],
    cam: [[c4, { x: -.18, mx: -.06, mz: -.22, zoom: 1.02 }], [tB - .1, { x: .05, mx: .12, mz: -.16, zoom: 1.14 }], [c5, { x: .1, mx: .14, mz: -.14, zoom: 1.20 }, 'l']],
    encima: (g, t) => { const P = pm.foto.J.puntos; for (const [R, t0] of [[BESO, tB], [SOL, tS]]) R.forEach((i, k) => { const q = t - t0 - k * PASO; if (q >= 0 && q < .7) { const p = V(P[i][0], P[i][1] - .06, P[i][2]), [x, y, e] = M.punto(p); luz(g, x, y, e * (.5 + q * .7), '#ffc640', .8 * (1 - q / .7)); chispas(M, g, q, p, 40 + k, { n: 12, v: 1.4, dur: .6, g: 1.6, w: 4 }); } }); } });
  [BESO, SOL].forEach((R, j) => R.forEach((_, k) => S('nota', (j ? tS : tB) + k * PASO, .7, .1, { gr: k + j, larga: 1 })));
  precio('+4 €', cobraB, tS - .1, 700, 640, VERDE, 130); precio('+3 €', cobraS, c5, 700, 640, VERDE, 130); S('brillo', cobraS + .1, .6);
  M.efecto(c4 + .3, c5, (g, u, t) => monedero(g, t < cobraB + .2 ? 3 : t < cobraS + .2 ? 7 : 10, t < cobraB + .2 ? 9 : t < cobraS + .2 ? t - cobraB - .2 : t - cobraS - .2), 2);
  /* 6 · lo dice, y Lola contesta ------------------------------------------------------------ */
  const c6 = v.n10.a - .25, al = v.h1.a, sob = w('n9', 2).a, B = v.l1.a + .25, Lz = V(.72, -8.2, 1.0), radio = t => t < B ? 0 : 16 * CURVA.s(tramo(B, B + 1.15, t)) + (t > B + 1.15 ? 30 : 0);
  const luzF = (t, a) => { const d = a && a.q0 ? Math.hypot(a.q0[0] - .72, a.q0[1] + 8.2) : 0; return mezLuz(NOCHE, FIESTA, paso(d * .9, d * .9 + 1.4, radio(t))); };
  const fuegos = [[.5, 150, 210, '#ffcf3a', 130], [.9, 400, 150, '#ff5a7a', 150], [1.4, 255, 110, '#59d0ff', 140], [1.8, 90, 130, '#b7f06a', 110], [2.2, 440, 230, '#ffcf3a', 130], [2.7, 200, 180, '#ff8a3a', 150], [3.3, 330, 120, '#e58aff', 150]].map(([t, x, y, c, r], i) => ({ t: B + t, x, y, c, r, i }));
  const cieloF = (g, t) => { CIELO.noche(g, t, .5 * paso(B, B + 1, t)); CIELO.luna(g, 400, 250, 30); for (const f of fuegos) if (t >= f.t - .55 && t < f.t + 2) cohete(g, t - f.t + .55, f.i + 3, f); };
  for (const f of fuegos) if (f.t < c6) { S('cohete', f.t - .55, .16, (f.x - 270) / 400); S('trueno', f.t, .38, (f.x - 270) / 400, { i: f.i }); }
  const churriB = M.actor({ ...churriA(), filo: undefined, voces: ['h1'], gesto: [[c5, { gx: 1, yaw: 16, brow: .8, smile: .2, aL: .35, aR: .35 }], [al - .08, { gx: 1, yaw: 16, brow: .9, smile: .7, eye: 1.1, aL: .7, aR: 1.6 }], [v.h1.b + .3, { gx: 1, yaw: 16, brow: .6, smile: .2, eye: 1.2, aL: .3, aR: .3, sq: -.05 }], [v.l1.a + .1, 'shock', { gx: 1 }], [B + 1.0, 'dance', {}]] });
  const lolaB = M.actor({ ...lolaA(), filo: undefined, voces: ['l1'], gesto: [[c5, { gx: -.9, yaw: -13, brow: .3, smile: .2 }], [al + .3, { gx: -.9, yaw: -13, brow: 1.0, smile: .1, open: .4, eye: 1.35, aL: .4, aR: .4 }], [sob, { gx: -.5, gy: .5, yaw: -8, smile: .5, eye: .8, aL: .6, aR: .6, tilt: -.05 }], [v.l1.a - .08, { gx: -1, yaw: -14, smile: 1, eye: 1.2, brow: .9, ext: 1, aL: 1.8, aR: 1.0, tilt: -.06, hop: 8 }], [B + .8, 'happy', { ext: 1, gx: -.6 }]] });
  const pf = await M.plano({ a: c5, b: c6, foto: 'apagada', foto2: 'encendida', cielo: cieloF, luz: luzF, foco: 4.8, ap: .42, onda: t => [.72, -8.2, 1.0, radio(t)], actores: [churriB, lolaB], brillo: t => mez(1.32, 1, paso(B, B + .7, t)) + .22 * Math.max(0, ...fuegos.map(f => t > f.t ? Math.exp(-(t - f.t) * 7) : 0)),
    cam: [[c5, { x: -.25, mx: -.2, mz: -.68, zoom: 1.34 }], [sob, { x: -.05, mx: 0, mz: -.62, zoom: 1.24 }, 'l'], [v.l1.a - .1, { x: .25, mx: .36, mz: -.66, zoom: 1.52 }, 's'], [B, { x: .25, mx: .36, mz: -.66, zoom: 1.58 }], [B + 1.3, { x: 0, y: -.2, mx: 0, mz: -.16, zoom: 1.05 }, 'fuera'], [c6, { x: 0, y: -.2, mx: 0, mz: -.2, zoom: 1.12 }, 'l']],
    encima: (g, t) => { if (t > B && t < B + 1.4) { const [x, y, e] = M.punto(Lz), u = t - B; luz(g, x, y, e * (1.0 + u * 3), '#ffd070', .9 * Math.exp(-u * 2.6)); chispas(M, g, u, Lz, 9, { n: 60, v: 5, dur: 1.3, g: 1, w: 6 }); } } });
  ['te', 'quiero'].forEach((p, i) => palabra(M, pf, p, { de: [-.62, -8.5, .92], a: [-.14, -8.6, 2.42 - i * .32], t0: al + i * .3, cada: .06, lee: 1.5 - i * .3, lado: .24, cae: .04, ruido: i === 0 }));
  palabra(M, pf, 'si', { de: [.66, -8.5, .76], a: [.30, -8.7, 2.14], t0: v.l1.a, cada: .06, lee: 9, lado: .40, fin: 'queda' });
  M.efecto(c5, v.l1.a + .5, (g, u, t) => monedero(g, t < v.h1.b ? 10 : t < v.l1.a ? 2 : 0, t < v.h1.b ? 9 : t < v.l1.a ? t - v.h1.b : t - v.l1.a), 2);
  precio('−8 €', v.h1.b, v.h1.b + 1.1, 290, 560); precio('−2 €', v.l1.a + .2, v.l1.a + 1.3, 820, 640); S('encendido', B, 1); M.golpe(B + .02, .9); M.efecto(B + .7, c6, (g, u) => confeti(g, u, 21, { n: 120, dur: 7 }));
  /* 7 · el cartel y la pregunta ------------------------------------------------------------- */
  const L8 = { arriba: [1.06, .94, .84], abajo: [.90, .72, .68], filo: [.9, .55, .25], dir: [.6, .8], sombra: [-.5, .5, .42] }, gente = (id, x, y, g) => M.actor({ id, k: 'z', x, y, esc: .92, gesto: [[c6, 'dance'], [v.n11.a, g || 'clap'], [v.n11.a + 1.6, 'wave']] });
  M.dur = v.n11.b + .5;
  await M.plano({ a: c6, b: 99, foto: 'cartel', cielo: CIELO.tarde, luz: L8, foco: 6.3, ap: .1, actores: [gente('churri', -.52, -6.2), gente('faro', .50, -6.2), gente('boti', -1.35, -5.9), gente('croque', 1.36, -5.9, 'think')], cam: [[c6, { x: -.3, mx: 0, mz: -.42, zoom: .99 }], [M.dur, { x: .25, mx: 0, mz: -.42, zoom: 1.12 }, 'l']] });
  M.efecto(v.n10.pal.find(p => /enlace/i.test(p.p)).a - .1, 99, (g, u) => flecha(g, u), 2); M.efecto(c6, M.dur, (g, u) => confeti(g, u + 2.5, 33, { n: 70, dur: 8 }));
  for (const [t, d] of [[c1, 1], [c2, -1], [c3, 1], [c6, -1]]) M.latigazo(t, d); S('grillos', c3, .45, 0, { dur: c5 - c3 });
  S('musica', 0, .5, 0, { pieza: 'plaza', dur: c3 }); S('musica', c4, .42, 0, { pieza: 'feria', dur: c5 - c4, prisa: 1.15 }); S('musica', B + .02, .9, 0, { pieza: 'verbena', prisa: 1.22, dur: M.dur - B - .1 }); S('tension', tres, .5, 0, { dur: c4 - tres });
}
