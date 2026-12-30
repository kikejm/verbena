"""Potenciadores y piñatas. Uso: ayudas.py carpeta filtro[,filtro] [muestras]; ayudas.py hoja carpeta proyecto"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from premios import *
A_ = {}
IC = (0, 0, 1.6, 1.6)


def pieza(n, fr=IC, px=1.7, pitch=6):
    def w(fn): A_[n] = (fn, fr, px, pitch); return fn
    return w
def laca(n, c, r=.14): return Mat(n, c, r, coat=1., coatr=.04)
def giro(P, y=0., x=0., z=0., at=(0, 0, 0)): g = group('g', P); g.rotation_euler = (x, y, z); g.location = at; return [g]


# ---------------------------------------------------------------- comunes
@pieza('abanico', (0, 0, 2.2, 1.7))
def a1():
    r, d, w = laca('rojo', '#ee1f35'), laca('rojo2', '#b80f2c'), Mat('var', '#ffe2ae', .35, coat=.6); o = metal('oro', '#ffbe28', .14); P = []; n = 13; A = np.linspace(-1.22, 1.22, n + 1)
    for i in range(n):
        a, b = A[i], A[i + 1]; m = r if i % 2 else d; O = [(math.sin(t) * q, math.cos(t) * q) for q, ts in ((.98, np.linspace(a, b, 5)), (.46, np.linspace(b, a, 5))) for t in ts]
        P.append(plate('t', O[::-1], .05, m, .012, 3, -.02 if i % 2 else .015)); c = (a + b) / 2
        P.append(plate('v', [(math.sin(c + s * e) * q, math.cos(c + s * e) * q) for q, e, s in ((.0, .3, -1), (.50, .05, -1), (.50, .05, 1), (.0, .3, 1))], .03, w, .008, 2, 0)); P.append(ball('l', (math.sin(c) * .72, -.055, math.cos(c) * .72), (.045, .02, .045), Mat('luna%d' % i, '#fff6e2', .2, coat=1.), 3))
    P.append(tube('filo', [(math.sin(t) * .975, -.02, math.cos(t) * .975) for t in np.linspace(-1.22, 1.22, 40)], .026, o, 5)); P.append(ball('eje', (0, -.05, .02), .07, o, 4))
    return giro(P, .22, at=(-.09, 0, -.48))


@pieza('churro')
def a2():
    m = Mat('masa', '#d98a36', .55, sss=.15, ssss=.04); m.set('Base Color', m.ramp(m.noise(6, 4, .6), [(.3, '#b9651f'), (.6, '#e39a45'), (.8, '#f6c074')])); m.bump(m.noise(26, 5, .7), .4, .02); z = Mat('azucar', '#ffffff', .25, coat=.6); P = []
    C = smooth_path([(-.12, 0, -.58), (-.36, 0, -.18), (-.40, 0, .22), (-.18, 0, .50), (.12, 0, .50), (.36, 0, .24), (.32, 0, -.16), (.08, -.10, -.58)], 90)
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.cross(T, (0, 1, 0)); N /= np.linalg.norm(N, axis=1)[:, None]; B = np.cross(T, N); P.append(tube('alma', C[::4].tolist(), .105, m, 8)); rn = random.Random(5)
    for k in range(7): a = k * TAU / 7; P.append(tube('estria', [tuple(c + (n * math.cos(a + i * .045) + b * math.sin(a + i * .045)) * .10) for i, (c, n, b) in enumerate(zip(C, N, B))][::3], .050, m, 5))
    for _ in range(170): i = rn.randrange(len(C)); a = rn.uniform(0, TAU); q = C[i] + (N[i] * math.cos(a) + B[i] * math.sin(a)) * .150; P.append(box('a', tuple(q), (.024,) * 3, z, .003, 1, (a, a * 2, a)))
    return P


@pieza('chivato')
def a3():
    y, r, o, w = laca('yema', '#ffc21f'), laca('rojo', '#ee1f35'), metal('oro', '#ffbe28', .14), laca('b', '#fff3df'); c = lathe('c', [(.10, -.30), (.13, -.20), (.18, .05), (.30, .32), (.43, .46), (.40, .46), (.27, .32), (.12, .05), (.0, .0)], y, 80, 70); b = lathe('b', [(.0, -.52), (.09, -.52), (.10, -.48), (.07, -.40), (.10, -.30), (.14, -.27), (.10, -.24)], r, 60, 40)
    P = [c, b, tube('aro', [(math.cos(t) * .425, math.sin(t) * .425, .455) for t in np.linspace(0, TAU, 40, endpoint=False)], .038, r, 6, None, True), tube('asa', [(0, .13, -.18), (0, .34, -.20), (0, .36, .06), (0, .22, .10)], .045, r, 6)]; Q = giro(P, 1.02, .35, at=(-.17, 0, -.10))
    for i, (a, l) in enumerate(((.55, .20), (1.02, .25), (1.50, .20))): Q.append(tube('voz', [(math.sin(a) * .56 - .08, -.25, math.cos(a) * .56 - .06), (math.sin(a) * (.56 + l) - .08, -.25, math.cos(a) * (.56 + l) - .06)], .038, laca('voz%d' % i, '#2553dc'), 6))
    return Q


# ---------------------------------------------------------------- raros
@pieza('botijo')
def b1():
    m = Mat('barro', '#e8a06a', .6, sss=.06, ssss=.02); m.set('Base Color', m.ramp(m.noise(5, 5, .6, stretch=(1, 1, 3)), [(.3, '#cf7d48'), (.7, '#f2b684')])); m.bump(m.noise(22, 4), .15, .01); a = laca('azul', '#2553dc'); w = Mat('gota', '#8fdcff', .03, coat=1.); w.set('Emission Color', '#4ab8ff'); w.set('Emission Strength', .25)
    P = [lathe('c', [(.0, -.56), (.23, -.56), (.25, -.52), (.38, -.32), (.42, -.08), (.34, .14), (.16, .25), (.0, .27)], m, 90, 80), tube('asa', [(-.15, 0, .20), (-.17, 0, .42), (0, 0, .54), (.17, 0, .42), (.15, 0, .20)], .052, m, 8), tube('pito', [(.26, -.02, .12), (.36, -.03, .26), (.40, -.03, .34)], .05, m, 8, [1.2, .8, .65]), tube('boca', [(-.24, -.02, .13), (-.34, -.03, .26), (-.37, -.03, .32)], .075, m, 8, [1.1, .9, 1.15])]
    for z, r in ((-.02, .424), (-.20, .415)): P.append(tube('fr', [(math.cos(t) * r, math.sin(t) * r, z) for t in np.linspace(0, TAU, 40, endpoint=False)], .017, a, 4, None, True))
    for i in range(9): t = -math.pi / 2 + (i - 4) * .33; P.append(ball('pt', (math.cos(t) * .425, math.sin(t) * .425, -.11), .032, a, 3))
    for x, z, r in ((.50, .40, .05), (.56, .24, .04), (.52, .08, .03)): P += [ball('g', (x, -.05, z), (r, r, r * 1.25), w, 3)]
    return P


@pieza('candil')
def b3():
    o, v, c = metal('oro', '#ffb428', .16), laca('verde', '#12a05a'), Mat('cera', '#fff0d0', .35, coat=.4, sss=.35, ssss=.08); f = Mat('llama', '#ff7a10', .25); f.set('Emission Color', '#ff5a00'); f.set('Emission Strength', .75); n = Mat('nucleo', '#fff6c8', .2); n.set('Emission Color', '#ffd84a'); n.set('Emission Strength', 1.1)
    P = [lathe('plato', [(.0, -.56), (.30, -.56), (.33, -.53), (.45, -.42), (.51, -.33), (.49, -.31), (.41, -.37), (.28, -.44), (.0, -.46)], o, 100, 70), lathe('copa', [(.24, -.45), (.27, -.42), (.27, -.24), (.30, -.20), (.28, -.18), (.22, -.20), (.0, -.22)], v, 80, 50), lathe('vela', [(.0, -.22), (.205, -.22), (.205, .03), (.19, .065), (.08, .05), (.0, .04)], c, 70, 50)]
    P += [tube('asa', [(.50, -.02, -.34), (.66, -.04, -.32), (.74, -.05, -.20), (.68, -.05, -.08), (.55, -.04, -.10), (.50, -.03, -.22), (.50, -.02, -.34)], .042, o, 8), tube('gota', [(-.13, -.165, .05), (-.135, -.175, -.04), (-.13, -.17, -.10)], .04, c, 6, [.8, 1, 1.25]), tube('gota2', [(.08, -.19, .05), (.085, -.20, .0), (.08, -.195, -.03)], .034, c, 6, [.8, 1, 1.2]), tube('mecha', [(0, 0, .03), (.005, 0, .13)], .014, laca('mecha', '#3a1a20'), 5)]
    P += [lathe('llama', [(.0, .07), (.12, .12), (.185, .23), (.16, .36), (.08, .50), (.0, .64)], f, 60, 50), ball('nucleo', (0, -.15, .22), (.085, .06, .12), n, 4)]
    for a in (-1.05, -.52, 0, .52, 1.05): P.append(tube('rayo', [(math.sin(a) * .33, -.05, .30 + math.cos(a) * .42), (math.sin(a) * .44, -.05, .30 + math.cos(a) * .53)], .034, laca('rayo', '#ffc21f'), 6))
    return giro(P, 0, 0, 0, (-.08, 0, -.06))


@pieza('catalejo', (0, 0, 1.6, 1.6))
def b4():
    o = metal('oro', '#ffb428', .16); c = laca('cuero', '#8a3a1e', .35); v = Mat('lente', '#9fe4ff', .03, coat=1.); v.set('Emission Color', '#4ab8ff'); v.set('Emission Strength', .3); P = []
    def tramo(x0, x1, r, m): q = lathe('tramo', [(.0, x0), (r, x0), (r, x1), (.0, x1)], m, 64, 40); P.append(q)
    def aro_(z, r, g=.035): P.append(tube('aro', [(math.cos(t) * r, math.sin(t) * r, z) for t in np.linspace(0, TAU, 40, endpoint=False)], g, o, 6, None, True))
    tramo(-.66, -.36, .10, c); tramo(-.36, .06, .145, o); tramo(.06, .55, .20, c)
    for z, r in ((-.66, .11), (-.36, .15), (.06, .20), (.14, .205), (.48, .205), (.57, .21)): aro_(z, r)
    P.append(lathe('lente', [(.0, .60), (.10, .59), (.175, .55), (.0, .54)], v, 48, 30))
    Q = giro(P, .86, .28, at=(0, 0, 0))
    for x, z, r in ((.56, -.20, .07), (.40, -.42, .045)): Q.append(plate('brillo', [(x + math.sin(i * math.pi / 4) * (r if i % 2 == 0 else r * .3), z + math.cos(i * math.pi / 4) * (r if i % 2 == 0 else r * .3)) for i in range(8)], .03, laca('destello', '#ffc21f'), .005, 2, -.2))
    return Q


@pieza('sombrilla', (0, 0, 1.6, 1.6))
def b5():
    r, w, o = laca('rojo', '#ee1f35', .35), laca('tela', '#fff3df', .4), metal('oro', '#ffbe28', .14); P = []; n = 10
    for i in range(n):
        V, F = [], []; q = 8
        for j in range(q + 1):
            u = j / q; rr = .015 + .60 * u ** .8; z = .36 - .34 * u ** 1.8
            for f in np.linspace(0, 1, 5): a = (i + f) * TAU / n; k = 1 - .05 * math.sin(f * math.pi) * u; V.append((math.sin(a) * rr * k, -math.cos(a) * rr * k, z - (.09 * math.sin(f * math.pi) * -1 if j == q else 0)))
        for j in range(q):
            for f in range(4): a = j * 5 + f; F.append((a, a + 1, a + 6, a + 5))
        g = mesh('gajo', V, F, r if i % 2 else w); mod(g, 'SOLIDIFY', thickness=.022); P.append(g)
    P += [ball('pomo', (0, 0, .42), .06, o, 4), tube('palo', [(0, 0, .36), (0, 0, -.62)], .035, o, 8)]
    Q = giro(P, .28, -.30, at=(0, 0, .06))
    Q.append(tube('arena', [(x, -.1, -.58 + .03 * math.sin(x * 9)) for x in np.linspace(-.36, .28, 20)], .05, laca('arena', '#f2c46a', .5), 6))
    return Q


@pieza('pandereta')
def b2():
    r, o, p = laca('rojo', '#ee1f35'), metal('oro', '#ffbe28', .14), Mat('piel', '#fff0d4', .5, sss=.1, ssss=.03); aro = cara(lathe('aro', [(.46, -.10), (.52, -.10), (.53, -.08), (.53, .08), (.52, .10), (.46, .10), (.45, .08), (.45, -.08), (.46, -.10)], r, 120, 0)); piel = cara(lathe('piel', [(.0, .085), (.44, .085), (.47, .10), (.47, .07), (.0, .07)], p, 90, 0)); P = [aro, piel]
    for i in range(8):
        a = i * TAU / 8 + .2; x, z = math.cos(a) * .53, math.sin(a) * .53
        for y in (-.045, .045): d = lathe('s', [(.0, .018), (.03, .02), (.085, .0), (.03, -.012), (.0, -.012)], o, 30, 20); d.location = (x, y, z); d.rotation_euler = (math.pi / 2, 0, 0); P.append(d)
    st = [(math.sin(i * math.pi / 5) * (.25 if i % 2 == 0 else .11), math.cos(i * math.pi / 5) * (.25 if i % 2 == 0 else .11)) for i in range(10)]; P.append(plate('e', st, .03, laca('az', '#2553dc'), .008, 3, -.10)); Q = giro(P, 0, 0, .42)
    for s, c in ((-1, '#ffc21f'), (1, '#12a05a')): m = Mat('ci' + c, c, .4, sheen=.5); k = tube('ci', [(s * .06, 0, -.46), (s * .16, -.10, -.54), (s * .10, -.14, -.60), (s * .24, -.10, -.64)], .03, m, 5); Q.append(k)
    return Q


# ---------------------------------------------------------------- épicos
@pieza('pitonisa')
def c1():
    v = Mat('bola', '#7a3cff', .03, coat=1., coatr=.01); f = v.noise(3.2, 5, .6, dist=1.6); v.set('Base Color', v.ramp(f, [(.35, '#3a0fa8'), (.52, '#9a4dff'), (.68, '#ff9cf4')])); v.set('Emission Color', v.ramp(f, [(.42, '#1a0466'), (.60, '#a04dff'), (.72, '#ffd0ff')])); v.set('Emission Strength', .7); o = metal('oro', '#ffbe28', .14)
    P = [ball('bola', (0, 0, .13), .43, v, 6), lathe('pie', [(.0, -.60), (.36, -.60), (.38, -.56), (.30, -.48), (.17, -.40), (.18, -.33), (.30, -.24), (.27, -.22), (.0, -.28)], o, 90, 60)]; b = Mat('luz', '#ffffff', .1); b.set('Emission Color', '#ffffff'); b.set('Emission Strength', 1.); P.append(ball('br', (-.17, -.36, .32), (.075, .02, .045), b, 3, (0, -.6, 0)))
    for x, z, s in ((.46, .48, .11), (-.50, -.10, .075), (.52, -.14, .06)): P.append(plate('es', [(math.sin(i * math.pi / 4) * s * (1 if i % 2 == 0 else .32), math.cos(i * math.pi / 4) * s * (1 if i % 2 == 0 else .32)) for i in range(8)], .03, o, .006, 2, -.3)); P[-1].location.x = x; P[-1].location.z = z
    for i in range(6): a = -math.pi / 2 + (i - 2.5) * .42; P.append(ball('ge', (math.cos(a) * .335, math.sin(a) * .335, -.555), .035, laca('ge%d' % i, ('#ee1f35', '#2fd0ff')[i % 2], .06), 3))
    return P


@pieza('ramo')
def c2():
    p = Mat('papel', '#fff3df', .5, sheen=.3); k = lathe('cono', [(.04, -.62), (.10, -.44), (.24, -.12), (.36, .10), (.34, .11), (.0, -.05)], p, 90, 60, lambda t, v, r, z: (r * (1 + .06 * v * math.cos(t * 11)), z + .03 * v * math.cos(t * 11))); P = [k]; rn = random.Random(2)
    cs = ['#ee1f35', '#ff5aa0', '#ffffff', '#ee1f35', '#ff5aa0', '#ee1f35', '#ffc21f']
    for i, (x, y, z, r) in enumerate(((0, -.24, .20, .185), (-.24, -.12, .24, .165), (.24, -.12, .24, .165), (-.12, -.04, .43, .165), (.14, -.04, .43, .165), (0, .06, .56, .14), (.0, -.12, .34, .12))):
        m = Mat('cl%d' % i, cs[i], .45, sheen=.5, sss=.15, ssss=.03)
        for c, q in ((1., .0), (.78, .05), (.52, .09)):
            o = lathe('pet', [(.0, -.02), (r * c * .6, .01), (r * c, .06), (r * c * .97, .05), (.0, -.03)], m, 90, 20, lambda t, v, R_, z, c=c, i=i: (R_ * (1 + .10 * math.cos(t * 12 + i + c * 9) * v), z + .03 * math.cos(t * 9 + c * 7) * v)); o.location = (x, y - q, z + q * .6); o.rotation_euler = (1.05, x * 1.2, 0); P.append(o)
    g = Mat('hoja', '#16a35a', .4, coat=.4)
    for s in (-1, 1): P += [ball('h', (s * .40, -.05, .17), (.15, .025, .055), g, 4, (0, -s * .7, 0)), ball('h', (s * .32, .02, .45), (.13, .025, .05), g, 4, (0, -s * 1.0, 0))]
    c = Mat('cinta', '#8a2be0', .3, sheen=.4, coat=.6); P.append(tube('nudo', [(math.cos(t) * .155, math.sin(t) * .155, -.30) for t in np.linspace(0, TAU, 24, endpoint=False)], .035, c, 5, None, True))
    for s in (-1, 1): P += [tube('lazo', [(0, -.18, -.30), (s * .13, -.22, -.20), (s * .23, -.20, -.28), (s * .12, -.20, -.36), (0, -.18, -.30)], .032, c, 6), tube('cola', [(0, -.18, -.31), (s * .08, -.20, -.44), (s * .15, -.18, -.56)], .028, c, 5)]
    return P


# ---------------------------------------------------------------- legendario
@pieza('duende')
def d1():
    s = Mat('piel', '#a8e05a', .4, coat=.4, sss=.25, ssss=.06); r = Mat('gorro', '#d8142c', .6, sheen=.5); r.bump(r.noise(30, 4), .15, .01); o = metal('oro', '#ffc62e', .12); w, k = laca('b', '#ffffff', .08), laca('n', '#1a0a18', .05); b = Mat('barba', '#fff6e2', .7, sheen=.4)
    P = [ball('cara', (0, 0, -.12), (.34, .30, .31), s, 5), ball('nariz', (0, -.32, -.14), (.075, .075, .065), Mat('nar', '#ff8a6a', .3, coat=.6, sss=.3, ssss=.05), 4)]
    for q in (-1, 1): P += [ball('ojo', (q * .13, -.255, -.03), (.082, .05, .095), w, 4), ball('pup', (q * .12, -.30, -.03), (.045, .02, .058), k, 4), ball('luz', (q * .12 - .015, -.32, -.005), .013, w, 2), tube('oreja', [(q * .28, 0, -.10), (q * .44, -.02, -.02), (q * .58, -.02, .12)], .10, s, 8, [1, .75, .08]), tube('ceja', [(q * .05, -.31, .075), (q * .13, -.32, .10), (q * .21, -.27, .06)], .022, b, 5)]
    for i in range(9): a = (i - 4) * .30; P.append(ball('bar', (math.sin(a) * .29, -.17 - .06 * math.cos(a), -.27 - .12 * math.cos(a)), (.095, .08, .12), b, 3))
    P.append(tube('boca', [(-.10, -.315, -.225), (0, -.335, -.255), (.10, -.315, -.225)], .018, Mat('bo', '#7a1a24', .3), 5)); P += [tube('ala', [(math.cos(t) * .335, math.sin(t) * .30, .145 + .02 * math.sin(t)) for t in np.linspace(0, TAU, 30, endpoint=False)], .062, o, 7, None, True), tube('gorro', [(0, 0, .145), (0, .0, .28), (.05, 0, .42), (.20, -.01, .54), (.37, -.03, .47)], .32, r, 16, [1, .80, .50, .24, .07]), ball('casca', (.40, -.04, .42), .075, o, 4)]
    st = [(math.sin(i * math.pi / 5) * (.12 if i % 2 == 0 else .052), .27 + math.cos(i * math.pi / 5) * (.12 if i % 2 == 0 else .052)) for i in range(10)]; e = plate('es', st, .03, o, .007, 3, -.285); P.append(e); return P


# ---------------------------------------------------------------- piñatas
def flecos(name, prof, cols, n, seg=130, lar=.05):
    """Tiras de papel rizado en anillos: cada anillo monta sobre el de abajo."""
    P = []; Q = smooth_path(prof, 200); d = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]
    for i in range(n):
        u = (i + .1) / n * d[-1]; r0, z0 = np.interp(u, d, Q[:, 0]), np.interp(u, d, Q[:, 1]); r1, z1 = np.interp(min(d[-1], u + d[-1] / n * 1.35), d, Q[:, 0]), np.interp(min(d[-1], u + d[-1] / n * 1.35), d, Q[:, 1])
        c = cols[i % len(cols)]; m = Mat(f'{name}{i}', c, .7, sheen=.35, sss=.1, ssss=.02); P.append(lathe('fl', [(max(.001, r1 - .005), z1), (r1 * .5 + r0 * .5 + .01, z1 * .5 + z0 * .5), (r0 + lar, z0 - .02), (r0 + lar * .6, z0 - .025)], m, seg, 14, lambda t, v, r, z, i=i: (r + .018 * v * (1 if int(t / TAU * seg + i) % 3 else -1.6), z - .02 * v * (int(t / TAU * seg + i) % 3 == 0))))
    return P
def cuerda(z, h=.30): return [tube('cuerda', [(0, 0, z), (0, 0, z + h)], .022, Mat('cuerda', '#f3dcae', .7, sheen=.3), 6), tube('lazo', [(math.cos(t) * .06, 0, z + .03 + math.sin(t) * .06) for t in np.linspace(0, TAU, 16, endpoint=False)], .02, Mat('cuerda2', '#e0bd80', .7), 5, None, True)]
def tiras(cs, z, r=.16, l=.34):
    P = []
    for i in range(9): a = i * TAU / 9 + .3; c = cs[i % len(cs)]; P.append(tube('ti', [(math.cos(a) * r, math.sin(a) * r, z), (math.cos(a) * r * 1.4, math.sin(a) * r * 1.4, z - l * .5), (math.cos(a + .3) * r * 1.3, math.sin(a + .3) * r * 1.3, z - l - .04 * (i % 3))], .024, Mat('ti%d' % i, c, .5, sheen=.4), 4))
    return P


PF = (0, 0, 1.5, 1.8)
@pieza('p_barro', PF, 2.2)
def p1():
    m = Mat('barro', '#d9824a', .62, sss=.05, ssss=.02); m.set('Base Color', m.ramp(m.noise(4, 5, .6, stretch=(1, 1, 3)), [(.3, '#b8622e'), (.7, '#e89a62')])); m.bump(m.noise(20, 4), .2, .012); P = [lathe('olla', [(.0, -.48), (.20, -.48), (.42, -.30), (.52, -.02), (.44, .24), (.27, .36), (.25, .44), (.33, .52), (.29, .53), (.20, .44), (.0, .40)], m, 110, 100)]
    for z, r, c in ((.10, .515, '#fff3df'), (-.14, .505, '#fff3df')): P.append(tube('fr', [(math.cos(t) * r, math.sin(t) * r, z) for t in np.linspace(0, TAU, 50, endpoint=False)], .022, laca('fr' + str(z), c, .3), 5, None, True))
    zz = laca('zz', '#ee1f35', .3); P.append(tube('zz', [(math.cos(i * TAU / 48) * .535, math.sin(i * TAU / 48) * .535, (.055, -.09)[i % 2]) for i in range(48)], .018, zz, 4, None, True))
    cs = ['#ee1f35', '#ffc21f', '#2553dc', '#12a05a']; P += [tube('cu', [(s * .28, 0, .50), (s * .16, 0, .66), (0, 0, .74)], .022, Mat('cuerda%d' % s, '#f3dcae', .7), 5) for s in (-1, 1)] + cuerda(.70, .18) + tiras(cs, -.44, .15, .34); return P


@pieza('p_papel', PF, 2.2)
def p2():
    cs = ['#ff4a94', '#ffc21f', '#19b8c4', '#fff3df', '#8a2be0']; P = flecos('pa', [(.02, .52), (.25, .47), (.44, .27), (.52, .0), (.44, -.27), (.25, -.45), (.05, -.52)], cs, 11); P.append(ball('alma', (0, 0, 0), .50, Mat('alma', '#ff4a94', .7), 5)); return P + cuerda(.50, .38) + tiras(cs, -.48, .10, .32)


@pieza('p_estrella', (0, -.05, 2.0, 2.1), 2.0)
def p3():
    o = metal('oro', '#ffbe28', .16); cs = ['#ee1f35', '#ffcf3b', '#ff4a94', '#ffcf3b']; P = flecos('es', [(.02, .34), (.17, .31), (.29, .18), (.34, .0), (.29, -.18), (.17, -.30), (.05, -.34)], cs, 7, 110, .04); P.append(ball('alma', (0, 0, 0), .33, Mat('alma', '#ee1f35', .7), 5)); pc = ['#2553dc', '#12a05a', '#8a2be0', '#ff8a14', '#19b8c4']
    for i in range(5):
        a = i * TAU / 5 + math.pi / 5; c = pc[i]; K = flecos('co%d' % i, [(.02, .44), (.09, .24), (.17, .0)], [c, '#ffe28a'], 5, 60, .03) + [lathe('cono', [(.0, .46), (.09, .23), (.17, -.02), (.0, -.04)], Mat('c%d' % i, c, .6), 40, 20), ball('pu', (0, 0, .47), .045, o, 3)]; g = group('p', K); g.rotation_euler = (0, a, 0); g.location = (math.sin(a) * .28, -.02, math.cos(a) * .28)
        for q in range(4): z = Mat('m%d%d' % (i, q), (c, '#ffe28a')[q % 2], .5, sheen=.4); x0, z0 = math.sin(a) * .75, math.cos(a) * .75; P.append(tube('bo', [(x0, -.02, z0), (x0 + (q - 1.5) * .03, -.03, z0 - .10), (x0 + (q - 1.5) * .05, -.02, z0 - .22)], .014, z, 3))
    e = [(math.sin(i * math.pi / 5) * (.21 if i % 2 == 0 else .09), math.cos(i * math.pi / 5) * (.21 if i % 2 == 0 else .09)) for i in range(10)]; P.append(plate('e', e, .05, o, .012, 4, -.42)); return P + cuerda(.36, .52)


if __name__ == '__main__':
    if sys.argv[1] == 'hoja':
        src, pro = sys.argv[2:4]; os.makedirs(pro + '/img/ayudas', exist_ok=True); tot = 0
        for k in A_:
            im = Image.open(f'{src}/{k}.png').convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox()); im.thumbnail((200, 200) if k[:2] != 'p_' else (330, 390), Image.LANCZOS); f = f'{pro}/img/ayudas/{k}.webp'; im.save(f, quality=86, alpha_quality=92, method=6); tot += os.path.getsize(f)
        print(len(A_), tot // 1024, 'KB'); sys.exit()
    out, fil = sys.argv[1], sys.argv[2].split(','); spp = int(sys.argv[3]) if len(sys.argv) > 3 else 64; os.makedirs(out, exist_ok=True)
    for k, (fn, fr, px, p) in A_.items():
        if not any(k.startswith(f) for f in fil) or os.path.exists(f'{out}/{k}.png'): continue
        t0 = time.time(); reset(spp); studio(); fn(); ortho(*fr, px, p); shoot(f'{out}/{k}.png'); print('HECHO', k, round(time.time() - t0), 's', flush=True)
