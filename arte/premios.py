"""Medallas de los logros (bronce, plata, oro, diamante, platino, rubí, uranio, magma, ópalo, tormenta, galaxia y traca) y sus dibujos, también acuñados en cada material.
Uso: premios.py carpeta filtro[,filtro] [muestras]; premios.py dibujos carpeta [muestras] [niveles]; premios.py hoja carpeta proyecto"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from cosas import *
import cosas
P_ = {}


def item(name, frame, px, pitch=0):
    def w(fn): P_[name] = (fn, frame, px, pitch); return fn
    return w


def cara(o, y=0.): o.rotation_euler = (math.pi / 2, 0, 0); o.location.y = y; return o
def metal(n, c, r=.2): m = Mat(n, c, r, metal=.85, coat=.8, coatr=.08); m.set('Emission Color', c); m.set('Emission Strength', .06); m.bump(m.noise(34, 3), .05, .003); return m
def esmalte(n, a, b): m = Mat(n, a, .08, coat=1., coatr=.02, sss=.08, ssss=.02); m.set('Base Color', m.ramp(m.noise(3.4, 4, .5), [(.3, a), (.8, b)])); return m


def disco(m, r=.40, y=0., dentro=None, borde=.055, fn=None):
    P = [cara(lathe('disco', [(.0, .035), (r - borde - .02, .035), (r - borde, .06), (r - borde * .5, .085), (r - .008, .065), (r, .03), (r - .01, -.02), (.0, -.02)], m, 240, 90, fn), y)]
    if dentro: P.append(cara(lathe('esmalte', [(.0, .052), (r - borde - .05, .050), (r - borde - .012, .040)], dentro, 120, 20), y))
    return P


def rayos(m, n, r0, r1, y, alt=1., gr=.03):
    O = []
    for i in range(n * 2): a = math.pi * i / n; r = r0 if i % 2 else r1 * (1 if i % 4 == 0 else alt); O.append((math.sin(a) * r, math.cos(a) * r))
    return plate('rayos', O, gr, m, .010, 3, y)


def roseta(c, r, y, n=26):
    m = Mat('raso' + c + str(r), c, .42, sheen=.6, coat=.25); return cara(lathe('roseta', [(.0, .0), (r * .5, .015), (r, .0), (r * .985, -.02), (.0, -.02)], m, 260, 50, lambda t, v, q, z: (q * (1 + .03 * math.cos(n * t) * (q > r * .4)), z + .04 * math.cos(n * t) * (q / r) ** 2)), y)


def colas(c, l=.42, y=.05, ab=.22):
    m = Mat('cinta' + c, c, .42, sheen=.6, coat=.2); return [plate('cola', [(s * .03, -.18), (s * .22, -.18), (s * (.22 + ab), -.36 - l), (s * (.12 + ab * .7), -.32 - l), (s * (.04 + ab * .5), -.42 - l)][::-s], .028, m, .008, 3, y) for s in (-1, 1)]


def laurel(m, r, y, n=9):
    P = []
    for s in (-1, 1):
        P.append(tube('rama', [(s * math.sin(a) * r, y, -math.cos(a) * r) for a in np.linspace(.12, 2.35, 16)], .013, m, 5))
        for i in range(n):
            a = .30 + i * 2.05 / (n - 1); b = Vector((s * math.sin(a) * r, y - .01, -math.cos(a) * r)); tg = Vector((s * math.cos(a), 0, math.sin(a))); ou = Vector((s * math.sin(a), 0, -math.cos(a)))
            for k in (-1, 1): e = b + (tg * .8 + ou * k * .62).normalized() * (.135 - .004 * i); P.append(tube('hoja', [b, (b + e) / 2 + ou * k * .012 - Vector((0, .02, 0)), e], .030, m, 6, [.35, 1, .05]))
    return P


def gemas(cols, r, n, k, y, a0=0.):
    P = []; M = [Mat('gema' + c, c, .03, coat=1., coatr=.0, sss=.25, ssss=.03) for c in cols]
    for i in range(n): a = a0 + TAU * i / n; P.append(ball('gema', (math.sin(a) * r, y, math.cos(a) * r), (k, k * .7, k), M[i % len(M)], 4))
    return P


def coronita(m, z, k, y, g='#e8142e'):
    P = []; O = [(-.20, 0), (.20, 0), (.27, .22), (.13, .11), (.0, .28), (-.13, .11), (-.27, .22)]; P.append(plate('corona', [(x * k, z + h * k) for x, h in O][::-1], .06, m, .014, 4, y)); P.append(box('base', (0, y - .01, z + .02 * k), (.44 * k, .085, .06 * k), m, .012))
    pr = Mat('perla', '#fff6ea', .1, coat=1., sss=.2)
    for x, h in ((-.27, .235), (.0, .30), (.27, .235)): P.append(ball('perla', (x * k, y, z + h * k), .034 * k, pr, 3))
    P.append(ball('rubi', (0, y - .045, z + .115 * k), (.036 * k, .02, .046 * k), Mat('rubi', g, .03, coat=1.), 4)); return P


def tintes(n, C, **k): return [Mat(f'{n}{i}', c, .05, coat=1., coatr=.01, **k) for i, c in enumerate(C)]


def facetas(n, V, F_, M, q):
    """Malla de caras planas en la que cada faceta lleva su tono: así una gema brilla igual a cualquier tamaño."""
    o = mesh(n, V, F_, M[0], False); [o.data.materials.append(m.m) for m in M[1:]]
    for p, k in zip(o.data.polygons, q): p.material_index = k % len(M)
    return o


def brillante(x, z, r, M, y=0., h=.5, n=8, a0=0.):
    """Talla brillante vista de frente: tabla, estrellas, cometas y filetín."""
    A = lambda k: a0 + TAU * k / n; T = [(math.sin(A(i)) * r * .54, -h * r, math.cos(A(i)) * r * .54) for i in range(n)]; K = [(math.sin(A(i + .5)) * r * .79, -h * r * .66, math.cos(A(i + .5)) * r * .79) for i in range(n)]; G = [(math.sin(A(i / 2)) * r, 0, math.cos(A(i / 2)) * r) for i in range(2 * n)]
    F_ = [tuple(range(n))[::-1]]; q = [0]
    for i in range(n): j = (i + 1) % n; p = (i - 1) % n; g = 2 * n; F_ += [(i, n + i, j), (i, n + p, g + 2 * i, n + i), (n + i, g + 2 * i, g + 2 * i + 1), (n + i, g + 2 * i + 1, g + (2 * i + 2) % (2 * n))]; q += [1 + i % 2, 3 + i % 3, 2 + i % 2, 4 + i % 2]
    o = facetas('brillante', T + K + G, F_, M, q); o.location = (x, y, z); return o


def cristal(a, r0, r1, w, M, y=0., h=.07, k=0):
    """Punta de cristal que sale del centro: cuatro facetas con arista."""
    p = lambda r, l, d=0.: (math.sin(a) * r + math.cos(a) * l, y - d, math.cos(a) * r - math.sin(a) * l); m = r0 + (r1 - r0) * .42
    return facetas('cristal', [p(r0, 0), p(m, w), p(r1, 0), p(m, -w), p(m, 0, h)], [(0, 4, 1), (1, 4, 2), (2, 4, 3), (3, 4, 0)], M, [k, k + 1, k + 2, k + 3])


def vuelta(n, a0=0.): return [a0 + TAU * i / n for i in range(n)]
def filo(m, r, y, g): return tube('filo', [(math.sin(a) * r, y, math.cos(a) * r) for a in vuelta(72)], g, m, 7, None, True)
def filo_en(m, x, z, r, y, g): return tube('filo', [(x + math.sin(a) * r, y, z + math.cos(a) * r) for a in vuelta(40)], g, m, 7, None, True)
def aro(m, a, b, y): return cara(lathe('aro', [(a, .05), (b - .015, .06), (b, .03), (a, .02)], m, 160, 20), y)


def calcinada():
    """Roca quemada, casi negra, con la energía asomando por las grietas."""
    c = Mat('calcinada', '#38332d', .78); n = c.noise(9, 7, .7); c.set('Base Color', c.ramp(n, [(.3, '#1b1815'), (.7, '#4e473f')])); c.bump(n, .8, .022); d = c.math('ADD', c.voronoi(3.1, 'DISTANCE_TO_EDGE'), c.math('MULTIPLY', c.noise(6, 5), .07))
    c.set('Emission Color', c.ramp(d, [(.035, '#e8ffa0'), (.055, '#5cff14'), (.11, '#0f7a04')])); c.set('Emission Strength', c.math('MULTIPLY', c.ramp(d, [(.045, 1.), (.075, .28), (.14, 0.)]), 3.4)); c.borde('#8cff4a', .35); return c


FR = (0, -.02, 1.72, 1.92)
HIELO = ('#f4fcff', '#c2ecff', '#74cdf8', '#e2f7ff', '#4aaeea', '#a4e0ff')
SANGRE = ('#ff5a74', '#e8103e', '#a80428', '#ff2c52', '#780018', '#d00a34')
@item('log_1', FR, 1.6)
def l1():
    m = metal('bronce', '#c8743a', .28); o = metal('bronce2', '#8a4520', .4); return colas('#a8572a', .30) + [cara(lathe('orla', [(.0, .02), (.42, .02), (.455, .0), (.0, -.02)], o, 200, 20), .02)] + disco(m, .42, 0, esmalte('ver', '#7a3414', '#b0602c')) + [ball('cuenta', (math.sin(a) * .432, -.02, math.cos(a) * .432), .030, m, 3) for a in vuelta(32)]
@item('log_2', FR, 1.6)
def l2():
    m = metal('plata', '#dfe6f2', .16); return colas('#8fa0be') + [cara(lathe('orla', [(.0, .02), (.42, .02), (.47, .0), (.0, -.02)], m, 300, 30, lambda t, v, r, z: (r * (1 + .045 * abs(math.cos(8 * t)) * (r > .4)), z)), .02)] + disco(m, .41, -.02, esmalte('pizarra', '#34435f', '#5d7196')) + [ball('cuenta', (math.sin(a) * .455, -.02, math.cos(a) * .455), .020, m, 3) for a in vuelta(16)]
@item('log_3', FR, 1.6)
def l3():
    m = metal('oro', '#ffbe28', .15); return colas('#ffb91e', .44) + [roseta('#ffb91e', .53, .05), roseta('#fff0c4', .47, .02), rayos(m, 16, .40, .50, -.01, .92)] + disco(m, .41, -.05, esmalte('ambar', '#7a3604', '#b8661a'))
@item('log_4', FR, 1.6)
def l4():
    """Diamante: estallido de cristales de hielo y doce brillantes alrededor."""
    m = metal('plata', '#eaf4ff', .1); M = tintes('hielo', HIELO, emit='#bfe8ff', emits=.18); P = colas('#1f9be0', .46, .09) + colas('#e8f8ff', .36, .06, .12)
    P += [cristal(a, .34, .70 if i % 2 else .60, .085, M, .03, .09, i) for i, a in enumerate(vuelta(16))] + [cristal(a, .34, .54, .06, M, .0, .08, i + 2) for i, a in enumerate(vuelta(16, math.pi / 16))]
    P += [aro(esmalte('mar', '#0a4fa8', '#2f8fe8'), .31, .455, -.05), filo(m, .455, -.09, .016)] + disco(m, .33, -.07, esmalte('cielo', '#0a5cc0', '#3ab4f4'), .035) + [brillante(math.sin(a) * .392, math.cos(a) * .392, .046, M, -.10, .5, 6) for a in vuelta(12)]
    return P + [brillante(0, .60, .165, M, -.06, .55, 8, math.pi / 8), filo_en(m, 0, .60, .165, -.055, .020)]
@item('log_5', FR, 1.6)
def l5():
    """Platino: laurel y rayos pulidos sobre azul de medianoche."""
    m = metal('platino', '#e9edf4', .09); g = metal('grafito', '#6f7f9a', .22); P = colas('#1d2b52', .48, .09) + colas('#c9d4e6', .36, .06, .12) + laurel(m, .64, .02, 11) + [roseta('#1d2b52', .57, .07, 30), rayos(m, 24, .43, .56, .0, .86)]
    P += [aro(g, .31, .44, -.045), filo(m, .445, -.09, .020)] + disco(m, .325, -.065, esmalte('medianoche', '#0c1636', '#33508e'), .04) + [box('trazo', (math.sin(a) * .385, -.105, math.cos(a) * .385), (.012, .02, .075), m, .004, 2, (0, a, 0)) for a in vuelta(40)]
    return P + coronita(m, .50, .95, -.06, '#2f6af0')
@item('log_6', FR, 1.6)
def l6():
    """Rubí: corona de gemas talladas, oro y raso carmesí."""
    m = metal('oro', '#ffbe28', .1); M = tintes('rubi', SANGRE, emit='#ff1038', emits=.14); P = colas('#c00a34', .50, .10) + colas('#ffc21f', .38, .07, .12)
    P += [cristal(a, .40, .80 if i % 2 == 0 else .66, .095, M, .05, .10, i) for i, a in enumerate(vuelta(16))] + [rayos(m, 24, .46, .61, .02, .9)] + [aro(esmalte('vino', '#4a0014', '#8a0a2a'), .31, .49, -.05), filo(m, .49, -.095, .022)] + disco(m, .325, -.07, esmalte('dorado', '#c98412', '#ffd25a'), .04)
    P += [brillante(math.sin(a) * .408, math.cos(a) * .408, .062, M, -.10, .55, 6, a) for a in vuelta(12)] + [ball('grano', (math.sin(a) * .408, -.11, math.cos(a) * .408), .017, m, 3) for a in vuelta(12, math.pi / 12)]
    return P + coronita(m, .52, 1.12, -.08, '#e8143e')
@item('log_7', FR, 1.6)
def l7():
    """Uranio: roca calcinada que se abre por dentro, cristales encendidos y el trébol de aviso."""
    c = calcinada()
    m = metal('plomo', '#4a5248', .3); L = metal('latón', '#c8e83a', .16); M = tintes('uranio', ('#d8ff8a', '#8cff3a', '#3fd01a', '#b4ff5a', '#1f9a10', '#64ee2a'), emit='#5aff1e', emits=1.1); rnd = np.random.RandomState(4)
    P = [cristal(a, .40, r, .085, M, .06, .10, i) for i, (a, r) in enumerate(zip(vuelta(12, .13), (.84, .70, .78, .72, .86, .70, .80, .74, .84, .70, .82, .72)))]
    for i, a in enumerate(vuelta(15)): o = rock('roca', .150 + .035 * rnd.rand(), c, 3 + i, 2, .75, (1, .75, 1)); o.data.shade_flat(); r = .535 + .03 * (i % 2); o.location = (math.sin(a) * r, -.01, math.cos(a) * r); P.append(o)
    P += [aro(m, .31, .47, -.06), filo(L, .47, -.10, .018)] + disco(L, .325, -.075, None, .035); q = esmalte('nucleo', '#050a04', '#12240c'); q.set('Emission Color', '#38d81a'); q.set('Emission Strength', q.math('MULTIPLY', q.ramp(q.math('ADD', q.voronoi(5.5, 'DISTANCE_TO_EDGE'), q.math('MULTIPLY', q.noise(7, 5), .05)), [(.028, 1.), (.06, 0.)]), .45)); P.append(cara(lathe('nucleo', [(.0, .054), (.24, .052), (.285, .042)], q, 120, 20), -.075))
    b = Mat('luz', '#e8ffb0', .2); b.set('Emission Color', '#8cff2e'); b.set('Emission Strength', 5.); P += [ball('luz', (math.sin(a) * .395, -.115, math.cos(a) * .395), .030, b, 3) for a in vuelta(12)]
    n = Mat('aviso', '#14160f', .3, coat=1.); a = Mat('amarillo', '#d8ff2a', .18, coat=1.); a.set('Emission Color', '#b8ff1e'); a.set('Emission Strength', .5); z = .63; O = cara(lathe('chapa', [(.0, .05), (.17, .045), (.19, .02), (.0, -.03)], a, 90, 12), -.16); O.location.z = z; P += [O, filo_en(m, 0, z, .19, -.17, .022), ball('eje', (0, -.215, z), (.034, .014, .034), n, 3)]
    for k in range(3): u = TAU * k / 3 + math.pi; P.append(plate('aspa', [(math.sin(u + d) * r, z + math.cos(u + d) * r) for r, D_ in ((.055, np.linspace(-.52, .52, 6)), (.150, np.linspace(.52, -.52, 12))) for d in D_], .02, n, .003, 2, -.215))
    return P


# ---------------------------------------------------------------- más allá del uranio: de la tierra al cielo
def brasa(n, k=.85, s=3.4, frio='#140806', r=.35):
    """Costra negra con lava viva entre las grietas."""
    c = Mat(n, '#1a100c', r, coat=.5, coatr=.2); d = c.math('ADD', c.voronoi(s, 'DISTANCE_TO_EDGE'), c.math('MULTIPLY', c.noise(6, 5), .08)); c.set('Base Color', c.ramp(c.noise(8, 6), [(.3, frio), (.75, '#40241a')])); c.bump(c.noise(11, 6), .6, .015)
    c.set('Emission Color', c.ramp(d, [(.03, '#ffd040'), (.06, '#ff7a08'), (.10, '#e02404'), (.16, '#6a0800')])); c.set('Emission Strength', c.math('MULTIPLY', c.ramp(d, [(.05, 1.), (.10, .35), (.18, 0.)]), k)); return c
def lava(n='lava', k=.9): m = Mat(n, '#3a0800', .18, coat=1.); q = m.noise(5, 4, .6, dist=1.); m.set('Emission Color', m.ramp(q, [(.32, '#d01a00'), (.5, '#ff5a04'), (.68, '#ffc030')])); m.set('Emission Strength', k); return m
ARCO = ['#1e3cff', '#00c8ff', '#14ff9a', '#d8ff28', '#ff9a14', '#ff2a6a', '#b43cff']
def opalo(n, s=4., k=.62, seed=0., fondo='#0a1030'):
    """Ópalo negro: teselas de fuego de todos los colores bajo un vidrio oscuro."""
    m = Mat(n, fondo, .04, coat=1., coatr=.0); v = m.node('TexVoronoi', feature='F1'); mp = m.node('Mapping'); m.l.new(m.coord('Object'), mp.inputs['Vector']); mp.inputs['Location'].default_value = (seed * 1.7, seed * .9, seed * 2.3); m.l.new(mp.outputs[0], v.inputs['Vector']); v.inputs['Scale'].default_value = s * 2.2
    z = m.node('SeparateColor'); m.l.new(v.outputs['Color'], z.inputs[0]); t = m.math('FRACT', m.math('ADD', m.math('MULTIPLY', z.outputs[0], .55), m.math('ADD', m.math('MULTIPLY', m.noise(s * .5, 3), 1.3), seed * .37))); col = m.ramp(t, [(i / 6, c) for i, c in enumerate(ARCO)])
    m.set('Emission Color', col); m.set('Emission Strength', m.math('MULTIPLY', m.math('ADD', m.math('MULTIPLY', m.math('POWER', z.outputs[1], 1.8), 1.25), .06), k)); m.set('Base Color', m.mix(.15, fondo, col)); return m
def luzm(n, c, k): m = Mat(n, c, .2); m.set('Emission Color', c); m.set('Emission Strength', k); return m
def cabujon(x, z, a, r0, r1, m, g, y, gr=.07):
    o = ball('cabujon', (x, y, z), 1., m, 5); o.scale = (r0, gr, r1); o.rotation_euler = (0, a, 0); return [o, tube('engaste', [(x + math.sin(u) * r0 * 1.03 * math.cos(a) + math.cos(u) * r1 * 1.03 * math.sin(a), y, z - math.sin(u) * r0 * 1.03 * math.sin(a) + math.cos(u) * r1 * 1.03 * math.cos(a)) for u in vuelta(40)], .017, g, 7, None, True)]
def zigzag(a, r0, r1, w, e=0.):
    """El rayo de siempre, con la punta hacia fuera; e lo encoge hacia dentro para el alma encendida."""
    B = [(.42, 0), (-.50, .52), (-.06, .50), (-.34, 1.), (.56, .40), (.10, .42), (.95, 0)]; cx, cy = .08, .40
    return [(math.cos(a) * x + math.sin(a) * y, -math.sin(a) * x + math.cos(a) * y) for x, y in (((cx + (x - cx) * (1 - e)) * w, r0 + (r1 - r0) * (cy + (v - cy) * (1 - e))) for x, v in B)]
def chispazo(r, a0, a1, y, m, g, seed, amp=.05):
    R = random.Random(seed); n = 11; return tube('arco', [(math.sin(a) * q, y + R.uniform(-.02, .02), math.cos(a) * q) for a, q in ((a0 + (a1 - a0) * i / n, r + R.uniform(-amp, amp) * (0 < i < n)) for i in range(n + 1))], g, m, 4, [.4] + [1] * (n - 1) + [.3])


@item('log_8', FR, 1.6)
def l8():
    """Magma: sol de obsidiana con las puntas al rojo, corona de lava y goterones."""
    b = brasa('basalto', 3.2, 3.6); M = tintes('obsidiana', ('#2c1a18', '#0c0708', '#4a2a22', '#180e0e', '#64382a', '#100a0a')); g = metal('cobre', '#ff9a3c', .14); v = lava(); w = lava('lava2'); F = tintes('ascua', ('#ff9a1e', '#f04404', '#b01402', '#ff6a08', '#7a0c02', '#e03a04'), emit='#ff3a00', emits=.25); P = []
    for i, a in enumerate(vuelta(12)): R = .84 if i % 2 == 0 else .70; P += [cristal(a, .40, R, .100, M, .05, .11, i), cristal(a, .40, R * .80, .040, F, -.045, .07, i)]
    P += [cristal(a, .40, .66, .050, F, .06, .07, i) for i, a in enumerate(vuelta(12, math.pi / 12))]
    P += [aro(b, .30, .50, -.06), filo(v, .50, -.085, .034), filo(g, .315, -.115, .016)] + disco(g, .325, -.075, None, .035); q = esmalte('hondo', '#0c0302', '#2a0a04'); P.append(cara(lathe('nucleo', [(.0, .054), (.24, .052), (.285, .042)], q, 120, 20), -.075))
    for x, l, k in ((-.30, .22, .040), (-.17, .36, .052), (-.02, .26, .042), (.12, .42, .056), (.27, .24, .040)):
        z0 = -math.sqrt(max(0, .50 ** 2 - x * x)); P += [tube('gota', [(x, -.09, z0 + .03), (x * 1.02, -.12, z0 - l * .4), (x * 1.03, -.12, z0 - l * .82)], k, v, 10, [1.25, .62, .75]), ball('lagrima', (x * 1.03, -.12, z0 - l * .86), (k * 1.12, k, k * 1.45), v, 4)]
    for s, k in ((1., w), (.62, luzm('blanco', '#ffd84a', .8))): P.append(plate('llama', [(x * s * 1.15, .55 + z * s * 1.12) for x, z in ((.0, -.08), (.11, -.045), (.165, .05), (.135, .15), (.085, .115), (.065, .235), (-.015, .36), (-.035, .20), (-.085, .245), (-.155, .12), (-.165, .03), (-.11, -.045))], .07 if s == 1 else .04, k, .02, 5, -.14 if s == 1 else -.205))
    return P


@item('log_9', FR, 1.6)
def l9():
    """Ópalo negro: abanico de cabujones que arden en todos los colores, engastados en oro rosa."""
    g = metal('rosa', '#ffc2a0', .10); o = metal('negro', '#2a2c48', .18); P = []
    for i, a in enumerate(vuelta(12)): r = .635 if i % 2 == 0 else .60; P += cabujon(math.sin(a) * r, math.cos(a) * r, a, .098, .185 if i % 2 == 0 else .135, opalo('op%d' % i, 1.9, .70, i * 1.3), g, .015)
    P += [ball('perla', (math.sin(a) * .735, .0, math.cos(a) * .735), .030, Mat('perla', '#fff4ff', .06, coat=1., film=420.), 4) for a in vuelta(12, math.pi / 12)]
    P += [rayos(g, 24, .44, .535, .0, .94), aro(o, .31, .47, -.05), filo(g, .47, -.09, .020), filo(g, .325, -.11, .016)] + [brillante(math.sin(a) * .398, math.cos(a) * .398, .047, tintes('fb%d' % i, [ARCO[(i + k) % 7] for k in (0, 1, 0, 1, 0, 1)], emit=ARCO[i % 7], emits=.35), -.095, .5, 6, a) for i, a in enumerate(vuelta(14))]
    P += disco(g, .325, -.07, esmalte('tinta', '#080618', '#1c1440'), .035); return P + cabujon(0, .655, 0, .125, .165, opalo('opT', 2.2, .85, 4.4), g, -.13, .10) + [brillante(s * .165, .56, .045, tintes('ds', HIELO, emit='#bfe8ff', emits=.3), -.15, .5, 6) for s in (-1, 1)]


@item('log_10', FR, 1.6)
def l10():
    """Tormenta: rayos de acero violeta con el filo encendido y chispazos saltando entre ellos."""
    m = metal('acero', '#9a8cf4', .10); d = metal('tormenta', '#2c1e78', .2); w = luzm('rayo', '#d8c8ff', 1.0); c = luzm('cian', '#4a8cff', .9); P = []
    for i, a in enumerate(vuelta(10)):      # diez rayos: canto de acero y alma encendida
        g = i % 2 == 0; R = .88 if g else .76; k = .25 if g else .19; y = .0 if g else .05; P += [plate('rayo', zigzag(a, .36, R, k), .07, m if g else d, .010, 4, y), plate('luz', zigzag(a, .36, R, k, .34), .03, w if g else c, .004, 3, y - .045)]
    P += [cristal(a, .40, .60, .05, tintes('pua', ('#6a54e0', '#2a1a80', '#8a78f0', '#1c1060', '#a89aff', '#3a2a98')), .09, .07, i) for i, a in enumerate(vuelta(24, .06))]
    P += [aro(d, .31, .47, -.06), filo(m, .47, -.10, .024), filo(m, .325, -.115, .016)] + [chispazo(.395, a + .06, a + TAU / 6 - .06, -.125, w, .009, i + 9, .026) for i, a in enumerate(vuelta(6))] + [ball('polo', (math.sin(a) * .395, -.125, math.cos(a) * .395), .036, m, 4) for a in vuelta(6)]
    P += disco(m, .325, -.075, esmalte('noche', '#0c0630', '#2a1a78'), .035); z = .50; B = [(.075, .36), (-.115, .13), (-.005, .13), (-.07, -.07), (.135, .195), (.02, .195), (.155, .36)]
    return P + [plate('marca', [(x * 1.55 - .03, z - .02 + h * 1.15) for x, h in B][::-1], .09, metal('oro', '#ffd23c', .12), .024, 5, -.15), plate('marca2', [(x * .95 - .018, z + .05 + h * .78) for x, h in B][::-1], .03, luzm('am', '#fff0a0', .9), .008, 3, -.225)]


@item('log_11', FR, 1.6)
def l11():
    """Galaxia: estrella de cristal, órbitas de oro que cruzan la medalla y planetas de esmalte."""
    g = metal('oro', '#ffd27a', .09); M = tintes('astro', ('#ffffff', '#c8b4ff', '#7a5cf0', '#ffc8f4', '#4a2cc8', '#a088ff'), emit='#b08cff', emits=.40); N = tintes('astro2', ('#ffc0f0', '#ff70d0', '#c02a9a', '#ffa0e4', '#7a1470', '#f050b8'), emit='#ff4ac0', emits=.35)
    P = [cristal(a, .30, .90 if i % 2 == 0 else .72, .105, M, .08, .10, i) for i, a in enumerate(vuelta(8))] + [cristal(a, .34, .62, .070, N, .09, .08, i) for i, a in enumerate(vuelta(16, math.pi / 16))]
    def orbita(r, inc, gi, gr, mt):
        R = Matrix.Rotation(gi, 3, 'Y') @ Matrix.Rotation(inc, 3, 'X'); f = lambda a: R @ Vector((math.sin(a) * r, 0, math.cos(a) * r)); return f, tube('orbita', [tuple(f(a)) for a in vuelta(96)], gr, mt, 8, None, True)
    for r, inc, gi, B in ((.74, .86, .62, ((1.2, '#ff7a3c', .070), (4.1, '#3ce0ff', .050))), (.78, .90, -.70, ((1.75, '#ff4ab0', .060), (4.6, '#ffe04a', .046)))):
        f, o = orbita(r, inc, gi, .017, g); P.append(o)
        for a, c, k in B: p = f(a); p = p if p.y < 0 else f(a + math.pi); P.append(ball('planeta', tuple(p), k, Mat('pl' + c, c, .14, coat=1., emit=c, emits=.25), 4))
    cielo = esmalte('cielo', '#0a0428', '#3a1480'); e = cielo.voronoi(13, 'F1'); cielo.set('Emission Color', '#fff4ff'); cielo.set('Emission Strength', cielo.math('MULTIPLY', cielo.ramp(e, [(.05, 1.), (.12, 0.)]), 1.6)); P += [aro(cielo, .31, .47, -.05), filo(g, .47, -.09, .022), filo(g, .325, -.11, .016)] + disco(g, .325, -.07, esmalte('vacio', '#05021a', '#1c0a50'), .035)
    P += [brillante(math.sin(a) * .398, math.cos(a) * .398, .040 if i % 2 else .056, M, -.095, .5, 4, a) for i, a in enumerate(vuelta(8))]
    z = .64; s = Mat('saturno', '#ffb45a', .2, coat=1.); s.set('Base Color', s.ramp(s.noise(5, 3, .5, stretch=(.25, .25, 3.2)), [(.35, '#e0602a'), (.5, '#ffc06a'), (.65, '#fff0c8')])); s.set('Emission Color', '#ff9a4a'); s.set('Emission Strength', .18); P.append(ball('saturno', (0, -.17, z), .135, s, 5)); R = Matrix.Rotation(-.38, 3, 'Y') @ Matrix.Rotation(1.20, 3, 'X')
    for r, gr in ((.195, .016), (.232, .020)): P.append(tube('anillo', [tuple(Vector((0, -.17, z)) + R @ Vector((math.sin(a) * r, 0, math.cos(a) * r))) for a in vuelta(64)], gr, g, 8, None, True))
    return P


@item('log_12', FR, 1.6)
def l12():
    """Traca final: una rueda de pólvora en plena fiesta, de todos los colores, con su farolillo encendido."""
    g = metal('oro', '#ffc02c', .09); C_ = ('#ff2a44', '#ffc21f', '#28d47a', '#2f8cff', '#ff4ab0', '#ff8a14'); L = [luzm('ch' + c, c, .62) for c in C_]; w = luzm('punta', '#ffeeb0', .9); P = []
    for i, a in enumerate(vuelta(18)):
        R = .80 if i % 3 == 0 else .71 if i % 3 == 1 else .63; T = [(math.sin(a + .62 * t ** 1.5) * (.40 + (R - .40) * t), .05 - .05 * t, math.cos(a + .62 * t ** 1.5) * (.40 + (R - .40) * t)) for t in np.linspace(0, 1, 9)]; P += [tube('estela', T, .036, L[i % 6], 8, list(np.linspace(1.15, .30, 9))), ball('punta', T[-1], .034, w, 4)]
        for k in range(3): b = a + .62 + (k - 1) * .085; r = R + .012 + (.040 if k == 1 else .0); P.append(ball('chispa', (math.sin(b) * r, -.02, math.cos(b) * r), .014, L[(i + k) % 6], 3))
    P += [roseta('#e8183a', .53, .03, 24), roseta('#fff3d6', .485, .0, 24), aro(esmalte('fiesta', '#7a0a2a', '#d01a44'), .31, .455, -.055), filo(g, .455, -.095, .026), filo(g, .325, -.115, .018)]
    for i, a in enumerate(vuelta(12)): c = C_[i % 6]; P += [brillante(math.sin(a) * .392, math.cos(a) * .392, .052, tintes('gt' + c, (c, '#ffffff', c, c, c, c), emit=c, emits=.55), -.10, .55, 8, a), filo_en(g, math.sin(a) * .392, math.cos(a) * .392, .052, -.105, .009)]
    P += disco(g, .325, -.075, esmalte('verbena', '#0c0a3c', '#24228a'), .04); f = group('f', farol('#ff2a44')); f.scale = (.42,) * 3; f.location = (0, -.20, .64); return P + [f]



# ---------------------------------------------------------------- dibujos
IC = (0, 0, 1.2, 1.2)
@item('lg_palabras', IC, 1.5, 6)
def i1():
    m = Mat('papel', '#fff6e6', .3, coat=.6); O = [(.46 * math.copysign(abs(math.cos(t)) ** .62, math.cos(t)), .08 + .34 * math.copysign(abs(math.sin(t)) ** .62, math.sin(t))) for t in np.linspace(0, TAU, 90, endpoint=False)]; i = min(range(90), key=lambda q: math.dist(O[q], (-.20, -.27))); O = O[:i] + [(-.30, -.52), (-.06, -.262)] + O[i + 3:]
    return [plate('bocadillo', O[::-1], .16, m, .05, 7)] + [ball('punto', (x, -.10, .08), (.082, .05, .082), Mat('pt' + c, c, .15, coat=1.), 4) for x, c in ((-.24, '#ee1f35'), (0, '#ffc21f'), (.24, '#2553dc'))]
@item('lg_largas', IC, 1.5, 6)
def i2():
    v = Mat('pluma', '#12a05a', .4, sheen=.5, coat=.3); v.bump(v.noise(16, 5, stretch=(1, 1, .4)), .25, .01); g = metal('pico', '#ffb91e', .14); P = [ball('cabeza', (-.10, 0, .04), (.36, .32, .36), v, 5), ball('cara', (-.02, -.24, .06), (.21, .10, .20), Mat('cara', '#fff6e6', .5, sheen=.3), 4)]
    for a, c in ((-.5, '#ee1f35'), (-.1, '#ffc21f'), (.3, '#2553dc')): P.append(tube('cresta', [(-.14, 0, .34), (-.16 + math.sin(a) * .14, 0, .46), (-.18 + math.sin(a) * .30, 0, .50 + .04 * math.cos(a))], .045, Mat('cr' + c, c, .5, sheen=.5), 6, [1, 1, .3]))
    P += [ball('ojo', (-.01, -.335, .12), (.085, .05, .095), Mat('ojo', '#ffffff', .08, coat=1.), 4), ball('pupila', (.02, -.375, .125), (.045, .03, .052), Mat('pup', '#1a0a14', .05, coat=1.), 4), tube('picoA', [(.12, -.20, .06), (.36, -.22, .08), (.50, -.20, -.06), (.47, -.19, -.17)], .125, g, 12, [1.15, .95, .6, .05]), tube('picoB', [(.12, -.20, -.08), (.28, -.20, -.13), (.38, -.19, -.17)], .085, g, 10, [1, .8, .1])]; return P
@item('lg_unicas', IC, 1.5, 6)
def i3():
    P = []; c = (.06, .12); V = [(.06, .56), (.40, .16), (.06, -.34), (-.28, .16)]; q = ['#ee1f35', '#ffc21f', '#2553dc', '#12a05a']
    for i in range(4): a, b = V[i], V[(i + 1) % 4]; P.append(plate('tela%d' % i, [c, a, b], .045, Mat('tela%d' % i, q[i], .45, sheen=.4, coat=.3), .008, 3))
    w = Mat('caña', '#e8b878', .4, coat=.4); P += [tube('v', [(.06, -.04, .56), (.06, -.04, -.34)], .018, w, 5), tube('h', [(-.28, -.04, .16), (.40, -.04, .16)], .018, w, 5)]; T = [(.06, 0, -.34), (-.04, 0, -.42), (-.18, 0, -.40), (-.28, 0, -.50), (-.44, 0, -.46)]; P.append(tube('cola', T, .013, w, 5))
    for (x, _, z), k in zip(T[1:], q): P += [ball('lazo', (x + s * .055, -.02, z + s * .02), (.060, .025, .040), Mat('lz' + k, k, .5, sheen=.4), 3, (0, s * .4, 0)) for s in (-1, 1)]
    return P
item('lg_pelotazo', (0, .03, 1.24, 1.24), 1.5, 6)(lambda: cosas.cohete())
@item('lg_victorias', IC, 1.5, 8)
def i5():
    g = metal('oro', '#ffbe28', .12); P = [lathe('copa', [(.26, -.50), (.26, -.42), (.12, -.38), (.055, -.30), (.05, -.16), (.10, -.10), (.24, .02), (.31, .20), (.335, .42), (.35, .46), (.32, .47), (.29, .42), (.26, .20), (.0, .02)], g, 120, 160)]
    for s in (-1, 1): P.append(tube('asa', [(s * .30, 0, .36), (s * .46, 0, .38), (s * .50, 0, .22), (s * .40, 0, .06), (s * .24, 0, .02)], .034, g, 8))
    P.append(ball('gema', (0, -.31, .24), (.075, .04, .085), Mat('rubi', '#ee1f35', .04, coat=1.), 4)); P.append(lathe('pie', [(.0, -.56), (.30, -.56), (.31, -.54), (.30, -.49), (.0, -.49)], Mat('pie', '#8a1c3a', .3, coat=.6), 80, 20)); return P
@item('lg_rondas', IC, 1.5, 4)
def i6():
    g = Mat('sol', '#ffc21f', .25, metal=.3, coat=1.); g.set('Emission Color', '#ff9a1e'); g.set('Emission Strength', .25); P = [ball('sol', (0, -.02, 0), (.29, .16, .29), g, 5)]; r = Mat('rayo', '#ff8a1e', .3, coat=.8); r.set('Emission Color', '#ff6a1e'); r.set('Emission Strength', .15)
    for i in range(12): a = TAU * i / 12; L = .54 if i % 2 == 0 else .46; P.append(tube('rayo', [(math.sin(a) * .32, 0, math.cos(a) * .32), (math.sin(a) * L, 0, math.cos(a) * L)], .062, r if i % 2 else g, 8, [1, .12]))
    k = Mat('ojo', '#5a1a0a', .2, coat=1.); P += [ball('ojo', (s * .10, -.17, .05), (.032, .02, .045), k, 3) for s in (-1, 1)] + [tube('boca', [(-.10, -.165, -.06), (0, -.175, -.115), (.10, -.165, -.06)], .018, k, 6)]; return P
@item('lg_retos', IC, 1.5, 6)
def i7():
    def rr(a, b, r, z=0): return [(sx * (a - r) + r * math.cos(t), z + sz * (b - r) + r * math.sin(t)) for sx, sz, t0 in ((1, 1, 0), (-1, 1, .5), (-1, -1, 1), (1, -1, 1.5)) for t in np.linspace(t0 * math.pi, (t0 + .5) * math.pi, 10)][::-1]
    P = [plate('hoja', rr(.42, .44, .08, -.03), .12, Mat('papel', '#fff6e6', .35, coat=.5), .025, 5), plate('cab', rr(.42, .13, .07, .29), .15, Mat('cab', '#2553dc', .2, coat=1.), .025, 5, -.005)]; P += [tube('aro', [(x, -.09, .30), (x, -.16, .42), (x, 0, .52), (x, .08, .42)], .026, metal('al', '#ffc22e'), 6) for x in (-.20, .20)]
    s = [(math.sin(i * math.pi / 5) * (.25 if i % 2 == 0 else .115), math.cos(i * math.pi / 5) * (.25 if i % 2 == 0 else .115) - .17) for i in range(10)]; P.append(plate('estrella', s, .07, oro('oro'), .02, 5, -.07)); return P
item('lg_farolillos', (0, -.01, 1.16, 1.16), 1.5, 4)(lambda: farol('#ff4a94'))
@item('lg_puestos', IC, 1.5, 8)
def i9():
    P = []; W = .98; n = 5; R_ = Mat('rojo', '#ee1f35', .5, sheen=.4); B = Mat('crema', '#fff6e6', .5, sheen=.4); w = Mat('madera', '#a8612c', .5, coat=.3)
    for i in range(n):
        x0 = -W / 2 + i * W / n; m = B if i % 2 else R_; V, F_ = [], []; q = 12; u = 8
        for b in range(q + 1):
            for a in range(u + 1): t = b / q; k = a / u; z = .44 - t * .36 - (.10 * math.sqrt(max(0, 1 - (k * 2 - 1) ** 2)) if b == q else 0); V.append((x0 * (.72 + .28 * t) + k * W / n * (.72 + .28 * t), -.06 - .24 * t ** 1.3, z))
        for b in range(q):
            for a in range(u): k = b * (u + 1) + a; F_.append((k, k + 1, k + u + 2, k + u + 1))
        o = mesh('toldo', V, F_, m); mod(o, 'SOLIDIFY', thickness=.03); P.append(o)
    for s in (-1, 1): P.append(tube('poste', [(s * .40, -.12, .12), (s * .40, -.12, -.50)], .032, B, 6))
    P.append(box('mostrador', (0, -.16, -.20), (.94, .30, .07), w, .02)); P += [box('tabla', ((i + .5) / 6 * .86 - .43, -.17, -.38), (.135, .10, .30), R_ if i % 2 else B, .012) for i in range(6)]; o = Mat('naranja', '#ff8a14', .35, coat=.4)
    P += [ball('n', (x, -.18, -.10 + z), .075, o, 4) for x, z in ((-.22, 0), (-.07, 0), (.08, 0), (.23, 0), (-.14, .10), (.01, .10), (.16, .10))]; return P
@item('lg_gente', IC, 1.5, 8)
def i10():
    P = []
    for x, y, k, c in ((-.27, .12, .86, '#2553dc'), (.27, .12, .86, '#12a05a'), (0, -.10, 1., '#ee1f35')): m = Mat('ficha' + c, c, .16, coat=1., coatr=.04); o = lathe('cuerpo', [(.0, -.50), (.25, -.50), (.265, -.46), (.25, -.40), (.17, -.28), (.12, -.10), (.11, .02), (.16, .06), (.10, .10), (.0, .10)], m, 80, 90); o.scale = (k,) * 3; o.location = (x, y, 0); P += [o, ball('cabeza', (x, y, .25 * k), .185 * k, m, 5)]
    return P

def losa(ch, k=.30, c='#fffaf0', tinta='#1b3fb8'):
    P = [plate('losa', [(sx * (k - .06) + .06 * math.cos(t), sz * (k - .06) + .06 * math.sin(t)) for sx, sz, t0 in ((1, 1, 0), (-1, 1, .5), (-1, -1, 1), (1, -1, 1.5)) for t in np.linspace(t0 * math.pi, (t0 + .5) * math.pi, 8)][::-1], .10, Mat('losa' + ch, c, .10, coat=1.), .03, 5)]
    t = text(ch, k * 1.75, Mat('tinta' + ch, tinta, .12, coat=1.), .012, .014, off=-.006); t.location = (0, -.065, -k * .60); return P + [t]
@item('lg_movil', IC, 1.5, 6)
def i11():
    def rr(a, b, r): return [(sx * (a - r) + r * math.cos(t), sz * (b - r) + r * math.sin(t)) for sx, sz, t0 in ((1, 1, 0), (-1, 1, .5), (-1, -1, 1), (1, -1, 1.5)) for t in np.linspace(t0 * math.pi, (t0 + .5) * math.pi, 10)][::-1]
    P = [plate('movil', rr(.27, .50, .08), .11, Mat('caja', '#ee1f35', .15, coat=1.), .03, 6), plate('pantalla', rr(.225, .43, .045), .02, Mat('pan', '#fff2d8', .1, coat=1.), .006, 3, -.056)]
    for i, (x, z) in enumerate(((-.10, .24), (.10, .24), (-.10, .04), (.10, .04), (-.10, -.16), (.10, -.16))): P.append(box('az', (x, -.075, z), (.165, .03, .165), Mat('a%d' % i, ('#2553dc', '#ffc21f', '#12a05a', '#2553dc', '#ffc21f', '#12a05a')[i], .12, coat=1.), .02))
    g = group('g', P); g.rotation_euler = (0, .16, .1); o = metal('oro', '#ffbe28', .14); Q = []
    for s in (-1, 1): Q += [tube('fl', [(s * math.sin(a) * .50, -.02, s * math.cos(a) * .50) for a in np.linspace(.75, 2.0, 16)], .034, o, 7), plate('pu', [(s * p[0], s * p[1]) for p in ((.30, -.22), (.52, -.33), (.33, -.45))][::1 if s > 0 else 1], .06, o, .01, 3, -.02)]
    return [g] + Q
@item('lg_rapida', IC, 1.5, 6)
def i12():
    m = Mat('rayo', '#ffc21f', .16, metal=.3, coat=1.); m.set('Emission Color', '#ff9a1e'); m.set('Emission Strength', .2); P = [plate('rayo', [(.10, .56), (-.30, -.04), (-.04, -.04), (-.14, -.56), (.32, .12), (.05, .12), (.26, .56)][::-1], .18, m, .035, 6)]
    for x, z, c, l in ((-.34, .26, '#ee1f35', 0), (.36, -.26, '#2553dc', 0)): P.append(ball('b' + c, (x, .05, z), .17, Mat('c' + c, c, .15, coat=1.), 5)); P += [ball('ojo', (x + s * .055, -.115, z + .02), (.026, .018, .036), Mat('o', '#1a0a14', .1, coat=1.), 3) for s in (-1, 1)]
    return P
@item('lg_candado', IC, 1.2, 6)
def i13():
    o = metal('oro', '#ffbe28', .16); a = metal('acero', '#dfe6f2', .16); P = [tube('arco', [(-.21, .0, .02), (-.21, 0, .22), (-.15, 0, .40), (0, 0, .47), (.15, 0, .40), (.21, 0, .22), (.21, 0, .02)], .058, a, 10), box('caja', (0, 0, -.20), (.68, .26, .52), o, .07, 6)]; k = Mat('ojo', '#5a1a0a', .3); return P + [ball('o', (0, -.13, -.14), (.075, .02, .075), k, 4), box('r', (0, -.13, -.28), (.06, .03, .18), k, .01)]
@item('lg_regalo', IC, 1.3, 10)
def i14():
    r = Mat('caja', '#ee1f35', .2, coat=1.); y = Mat('cinta', '#ffc21f', .25, sheen=.4, coat=.6); P = [box('c', (0, 0, -.18), (.74, .60, .54), r, .03), box('t', (0, 0, .15), (.84, .68, .15), r, .03), box('v', (0, 0, -.14), (.15, .625, .60), y, .01), box('v2', (0, 0, .152), (.15, .70, .16), y, .01), box('h', (0, 0, -.18), (.755, .13, .545), y, .01)]
    for s in (-1, 1): P.append(tube('lazo', [(0, -.02, .25), (s * .15, -.05, .42), (s * .34, -.04, .40), (s * .28, -.03, .25), (0, -.02, .25)], .055, y, 8))
    return P + [ball('nudo', (0, -.05, .27), .075, y, 4)]


# ---------------------------------------------------------------- acuñado
ORDEN = ['palabras', 'largas', 'unicas', 'pelotazo', 'rondas', 'puestos', 'victorias', 'gente', 'farolillos', 'retos', 'jamones', 'chorizos']      # el mismo de js/logros.js
CUNO = [('#4a1f08', '#d98a4c', '#ffd2a4', .85, .26, 0), ('#3a4660', '#cfd8e8', '#ffffff', .85, .2, 0), ('#7a3800', '#ffbe28', '#fff2b0', .85, .16, 0), ('#1a78d0', '#a9e2ff', '#ffffff', 0, .04, .12), ('#5a6b92', '#e6ecf6', '#ffffff', .6, .12, .06), ('#5a0014', '#f0123e', '#ffb4c2', 0, .04, .14), ('#0c3204', '#6cff22', '#efffc0', 0, .2, 1.5),
        ('#4a0800', '#ff6a0c', '#ffe48a', 0, .16, .42), ('#1c1a5a', '#a8d8ff', '#ffffff', 0, .03, .30), ('#1c0c70', '#a890ff', '#ffffff', .2, .1, .40), ('#3a0a6a', '#ff8ae0', '#fff4d0', .1, .08, .30), None]      # el último nivel devuelve a cada dibujo todos sus colores


def acuna(k):
    """El dibujo entero en el material de su nivel: el tono de cada parte sale de lo clara que era."""
    if not CUNO[k]: return
    a, b, c, me, ru, em = CUNO[k]
    for m in D.materials:
        if not m.use_nodes: continue
        T = m.node_tree; p = next((n for n in T.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if not p: continue
        i = p.inputs['Base Color']; bw = T.nodes.new('ShaderNodeRGBToBW'); src = i.links[0].from_socket if i.links else None
        if src: T.links.new(src, bw.inputs[0])
        else: bw.inputs[0].default_value = tuple(i.default_value)
        q = T.nodes.new('ShaderNodeValToRGB'); T.links.new(bw.outputs[0], q.inputs[0]); e = q.color_ramp.elements; e.new(.5)
        for el, (x, h) in zip(e, ((.0, a), (.17, b), (.85, c))): el.position = x; el.color = lin(h)
        for n, v in (('Metallic', me), ('Roughness', ru), ('Emission Strength', em), ('Coat Weight', 1.), ('Subsurface Weight', 0. if me else .15), ('Sheen Weight', 0.)):
            for l in list(p.inputs[n].links): T.links.remove(l)
            p.inputs[n].default_value = v
        sale = q.outputs[0]
        if k == 8:      # ópalo: el arco entero resbala por la pieza en diagonal
            g = T.nodes.new('ShaderNodeNewGeometry'); d = T.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; T.links.new(g.outputs['Position'], d.inputs[0]); d.inputs[1].default_value = (.55, .3, .85); z = T.nodes.new('ShaderNodeMath'); z.operation = 'ADD'; z.inputs[1].default_value = .5; T.links.new(d.outputs['Value'], z.inputs[0]); y = T.nodes.new('ShaderNodeValToRGB'); T.links.new(z.outputs[0], y.inputs[0]); e = y.color_ramp.elements
            while len(e) < 6: e.new(.5)
            for j, (el, h) in enumerate(zip(e, ('#ff5ab0', '#ffb05a', '#f4ff7a', '#5affc0', '#5ab8ff', '#c07aff'))): el.position = j / 5; el.color = lin(h)
            x = T.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = .85; T.links.new(sale, x.inputs[6]); T.links.new(y.outputs[0], x.inputs[7]); sale = x.outputs[2]
        T.links.new(sale, i); T.links.new(sale, p.inputs['Emission Color'])


if __name__ == '__main__':
    if sys.argv[1] == 'dibujos':      # premios.py dibujos carpeta [muestras] [niveles]
        out = sys.argv[2]; spp = int(sys.argv[3]) if len(sys.argv) > 3 else 32; os.makedirs(out, exist_ok=True)
        for k in (map(int, sys.argv[4].split(',')) if len(sys.argv) > 4 else range(1, 13)):
            for d in ORDEN:
                if os.path.exists(f'{out}/ico_{k}_{d}.png'): continue
                fn, fr, px, pitch = {'jamones': (cosas.jamon, (0, -.42, 1.36, 1.36), 1.3, 4), 'chorizos': (cosas.chorizo, (0, .02, 1.36, 1.36), 1.3, 4)}.get(d) or P_['lg_' + d]; reset(spp); studio(); fn(); acuna(k - 1); ortho(*fr, px, pitch); shoot(f'{out}/ico_{k}_{d}.png')
            print('HECHO dibujos', k, flush=True)
        sys.exit()
    if sys.argv[1] == 'hoja':
        src, pro = sys.argv[2:4]; os.makedirs(pro + '/img/logros', exist_ok=True); tot = 0
        def recorta(im, z): a, h = im.size; w, v = a / z, h / z; x, y = a / 2 - w / 2, h * .44 - v * .44; return im.resize((a, h), Image.LANCZOS, (x, y, x + w, y + v))      # las sencillas, algo más grandes, sin mover el centro
        for k in P_:
            if not os.path.exists(f'{src}/{k}.png'): continue
            im = Image.open(f'{src}/{k}.png').convert('RGBA'); g = k[:4] == 'log_'; im = recorta(im, {'log_1': 1.2, 'log_2': 1.12, 'log_3': 1.1}.get(k, 1.)) if g else im.resize((round(im.width * .8), round(im.height * .8)), Image.LANCZOS); f = f'{pro}/img/logros/{k}.webp'; im.save(f, quality=86, alpha_quality=92, method=6); tot += os.path.getsize(f)
        for k in range(1, 13):      # una hoja por nivel, de cuatro en cuatro
            h = Image.new('RGBA', (512, 384), (0, 0, 0, 0))
            for i, d in enumerate(ORDEN): im = Image.open(f'{src}/ico_{k}_{d}.png').convert('RGBA'); im.thumbnail((128, 128), Image.LANCZOS); h.paste(im, (i % 4 * 128 + (128 - im.width) // 2, i // 4 * 128 + (128 - im.height) // 2))
            f = f'{pro}/img/logros/ico_{k}.webp'; h.save(f, quality=84, alpha_quality=90, method=6); tot += os.path.getsize(f)
        print(len(P_), tot // 1024, 'KB'); sys.exit()
    out, fil = sys.argv[1], sys.argv[2].split(','); spp = int(sys.argv[3]) if len(sys.argv) > 3 else 64; os.makedirs(out, exist_ok=True)
    for k, (fn, fr, px, pitch) in P_.items():
        if not any(k.startswith(f) for f in fil) or os.path.exists(f'{out}/{k}.png'): continue
        t0 = time.time(); reset(spp); studio(); fn(); ortho(*fr, px, pitch); shoot(f'{out}/{k}.png'); print('HECHO', k, round(time.time() - t0), 's', flush=True)
