"""Medallas de los logros (siete niveles, cada uno más vistoso) y sus dibujos. Uso: premios.py carpeta filtro[,filtro] [muestras]; premios.py hoja carpeta proyecto"""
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


FR = (0, -.02, 1.72, 1.92)
@item('log_1', FR, 1.6)
def l1():
    b = Mat('barro', '#c8683a', .8); b.set('Base Color', b.ramp(b.noise(5, 6), [(.3, '#a84e26'), (.7, '#dd8650')])); b.bump(b.noise(16, 6), .25, .01); c = Mat('soga', '#e6bf7c', .8, sheen=.3)
    return disco(b, .40) + [tube('soga', [(math.sin(a) * (.405 + .012 * math.sin(a * 34 + q)), -.03 + .012 * math.cos(a * 34 + q), math.cos(a) * (.405 + .012 * math.sin(a * 34 + q))) for a in np.linspace(0, TAU, 330, endpoint=False)], .017, c, 5, None, True) for q in (0, math.pi)]
@item('log_2', FR, 1.6)
def l2():
    m = metal('bronce', '#c8743a', .28); return disco(m, .42, 0, esmalte('ver', '#7a3a1a', '#a85a2a')) + [ball('cuenta', (math.sin(a) * .425, -.02, math.cos(a) * .425), .030, m, 3) for a in np.linspace(0, TAU, 32, endpoint=False)]
@item('log_3', FR, 1.6)
def l3():
    m = metal('plata', '#dfe6f2', .16); return colas('#2553dc') + [cara(lathe('orla', [(.0, .02), (.42, .02), (.47, .0), (.0, -.02)], m, 300, 30, lambda t, v, r, z: (r * (1 + .045 * abs(math.cos(8 * t)) * (r > .4)), z)), .02)] + disco(m, .41, -.02, esmalte('az', '#1c46c4', '#3a72f0')) + [ball('cuenta', (math.sin(a) * .455, -.02, math.cos(a) * .455), .020, m, 3) for a in np.linspace(0, TAU, 16, endpoint=False)]
@item('log_4', FR, 1.6)
def l4():
    m = metal('oro', '#ffbe28', .15); return colas('#e61f36', .44) + [roseta('#e61f36', .53, .05), roseta('#fff0d8', .47, .02), rayos(m, 16, .40, .50, -.01, .92)] + disco(m, .41, -.05, esmalte('roj', '#c4122c', '#ff4a4a'))
@item('log_5', FR, 1.6)
def l5():
    m = metal('oro', '#ffbe28', .14); w = Mat('punto', '#fff8ec', .1, coat=1.); az = esmalte('coral', '#0f8f86', '#22d0b8'); P = colas('#12a05a', .46, .07) + laurel(m, .60, .02) + [roseta('#1b3fb8', .52, .06), rayos(m, 24, .43, .53, .0, .94), cara(lathe('aro', [(.30, .05), (.42, .055), (.43, .03), (.30, .02)], esmalte('azul', '#1c46c4', '#2f6af0'), 160, 20), -.045)] + disco(m, .315, -.06, az, .04) + [tube('filo', [(math.sin(a) * .43, -.09, math.cos(a) * .43) for a in np.linspace(0, TAU, 60, endpoint=False)], .016, m, 6, None, True)]
    for i in range(16): a = TAU * i / 16; P.append(ball('p', (math.sin(a) * .372, -.10, math.cos(a) * .372), (.022, .012, .022) if i % 2 else (.013, .010, .013), w if i % 2 else m, 3))
    return P
@item('log_6', FR, 1.6)
def l6():
    m = metal('oro', '#ffbe28', .12); return colas('#8a1cc0', .48, .09) + colas('#ffc21f', .36, .06, .12) + laurel(m, .64, .02, 11) + [roseta('#8a1cc0', .58, .07, 30), roseta('#ffd0ee', .52, .045, 30), rayos(m, 20, .44, .57, .0, .88), cara(lathe('aro', [(.31, .05), (.44, .06), (.45, .03), (.31, .02)], esmalte('gran', '#8a0c2a', '#e01840'), 160, 20), -.05)] + disco(m, .325, -.07, esmalte('violeta', '#4a148c', '#9a3ae8'), .04) + gemas(('#ff2f5a', '#2fd8f0', '#ffe03a', '#3ae07a'), .383, 12, .034, -.115) + [tube('filo', [(math.sin(a) * .45, -.10, math.cos(a) * .45) for a in np.linspace(0, TAU, 60, endpoint=False)], .018, m, 6, None, True)] + coronita(m, .50, .95, -.06)
@item('log_7', FR, 1.6)
def l7():
    m = metal('oro', '#ffc42e', .10); b = Mat('bombilla', '#fff0b8', .2); b.set('Emission Color', '#ffc24a'); b.set('Emission Strength', 5.5); P = colas('#e61f36', .50, .12) + colas('#2553dc', .40, .09, .12) + [rayos(m, 12, .52, .84, .07, .82, .035), rayos(esmalte('turq', '#0a9ab0', '#3af0e0'), 12, .50, .70, .04, .86, .04), rayos(metal('oro2', '#fff0b0', .1), 24, .48, .62, .015, .92, .03)]
    P += [cara(lathe('aro', [(.33, .05), (.52, .07), (.535, .03), (.33, .02)], esmalte('noche', '#1a1060', '#5a2ad0'), 200, 20), -.05), tube('filo', [(math.sin(a) * .53, -.10, math.cos(a) * .53) for a in np.linspace(0, TAU, 70, endpoint=False)], .022, m, 7, None, True)] + disco(m, .345, -.075, esmalte('fuego', '#e0143a', '#ff9a1e'), .045)
    P += [ball('bombilla', (math.sin(a) * .44, -.125, math.cos(a) * .44), .036, b, 3) for a in np.linspace(0, TAU, 14, endpoint=False)] + [ball('punta', (math.sin(a) * r, .02, math.cos(a) * r), .032, q, 3) for i, a in enumerate(np.linspace(0, TAU, 12, endpoint=False)) for r, q in [((.85, .70)[i % 2], Mat('pt%d' % i, ('#ff2f5a', '#2fd8f0', '#ffe03a')[i % 3], .04, coat=1.))]]
    return P + coronita(m, .52, 1.15, -.10, '#2fd8f0')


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


if __name__ == '__main__':
    if sys.argv[1] == 'hoja':
        src, pro = sys.argv[2:4]; os.makedirs(pro + '/img/logros', exist_ok=True); tot = 0
        for k in P_: im = Image.open(f'{src}/{k}.png'); im = im.resize((round(im.width * (1. if k[:4] == 'log_' else .8)), round(im.height * (1. if k[:4] == 'log_' else .8))), Image.LANCZOS); f = f'{pro}/img/logros/{k}.webp'; im.save(f, quality=86, alpha_quality=92, method=6); tot += os.path.getsize(f)
        print(len(P_), tot // 1024, 'KB'); sys.exit()
    out, fil = sys.argv[1], sys.argv[2].split(','); spp = int(sys.argv[3]) if len(sys.argv) > 3 else 64; os.makedirs(out, exist_ok=True)
    for k, (fn, fr, px, pitch) in P_.items():
        if not any(k.startswith(f) for f in fil) or os.path.exists(f'{out}/{k}.png'): continue
        t0 = time.time(); reset(spp); studio(); fn(); ortho(*fr, px, pitch); shoot(f'{out}/{k}.png'); print('HECHO', k, round(time.time() - t0), 's', flush=True)
