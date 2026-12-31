"""Marcos del retrato (aros en 3D que se ganan). Uso: marcos.py carpeta filtro[,filtro] [muestras]; marcos.py hoja carpeta proyecto"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import premios
from premios import *
from cast import flower3d
M_ = {}; R0 = 1.06


def item(n):
    def w(fn): M_[n] = fn; return fn
    return w
def en(a, r=R0, y=0.): return (math.sin(a) * r, y, math.cos(a) * r)
def aro(r, g, m, y=0., n=90, fn=None): return tube('aro', [en(a, r + (fn(a) if fn else 0), y) for a in np.linspace(0, TAU, n, endpoint=False)], g, m, 8, None, True)


@item('cuerda')
def f1():
    c = Mat('soga', '#e6bf7c', .75, sheen=.4); c.bump(c.noise(30, 4, stretch=(1, 1, 4)), .3, .01); P = [tube('s', [en(a, R0 + .055 * math.sin(a * 26 + q), .055 * math.cos(a * 26 + q)) for a in np.linspace(0, TAU, 560, endpoint=False)], .058, c, 7, None, True) for q in (0, TAU / 3, 2 * TAU / 3)]
    r = Mat('lazo', '#e61f36', .4, sheen=.5, coat=.3); P += [tube('l', [en(math.pi, R0, -.13), (s * .20, -.18, -R0 + .16), (s * .36, -.16, -R0 + .04), (s * .24, -.18, -R0 - .10), en(math.pi, R0, -.13)], .055, r, 8) for s in (-1, 1)] + [ball('n', en(math.pi, R0, -.17), .095, r, 4)] + [tube('c', [en(math.pi, R0, -.14), (s * .10, -.16, -R0 - .16), (s * .19, -.15, -R0 - .28)], .05, r, 6, [1, .9, .6]) for s in (-1, 1)]; return P
@item('bombillas')
def f2():
    m = Mat('laca', '#c4122c', .2, coat=1.); g = metal('oro', '#ffbe28', .14); P = [aro(R0, .115, m), aro(R0 - .10, .028, g, -.04), aro(R0 + .11, .030, g, -.03)]
    for i, a in enumerate(np.linspace(0, TAU, 18, endpoint=False)): b = Mat('b%d' % i, '#fff0b8', .2); b.set('Emission Color', '#ffc24a' if i % 2 else '#fff0c0'); b.set('Emission Strength', 6. if i % 2 else 2.5); P += [ball('bomb', en(a, R0, -.125), .058, b, 3)]
    return P
@item('loza')
def f3():
    w = Mat('loza', '#fffaf0', .08, coat=1., coatr=.02); b = Mat('azul', '#2553dc', .08, coat=1.); g = metal('oro', '#ffbe28', .14); P = [cara(lathe('plato', [(.93, .02), (.96, .07), (1.06, .085), (1.20, .06), (1.24, .03), (1.22, -.02), (.93, -.02)], w, 240, 40, lambda t, v, r, z: (r * (1 + .022 * abs(math.cos(8 * t)) * (r > 1.15)), z))), aro(.945, .024, b, -.06), aro(1.215, .020, g, -.05, 240, lambda a: .022 * abs(math.cos(8 * a)))]
    for i, a in enumerate(np.linspace(0, TAU, 16, endpoint=False)):
        c = Vector(en(a, 1.075, -.088))
        if i % 2: P += [ball('p', tuple(c + Vector((math.sin(a + u) * .040, 0, math.cos(a + u) * .040))), (.030, .012, .030), b, 3) for u in np.linspace(0, TAU, 5, endpoint=False)] + [ball('c', tuple(c), (.020, .016, .020), g, 3)]
        else: P += [ball('h', tuple(c), (.022, .012, .075), b, 3, (0, a, 0)), ball('h', tuple(c), (.022, .012, .055), b, 3, (0, a + math.pi / 2, 0))]
    return P
@item('copos')
def f4():
    h_ = Mat('hielo', '#bfe9ff', .05, coat=1., sss=.4, ssss=.1, sssr=(.4, .8, 1.)); w = Mat('nieve', '#ffffff', .6, sss=.3, ssss=.05); rn = random.Random(3); P = [aro(R0 - .02, .075, h_)]
    for i in range(46): a = rn.uniform(0, TAU); L = rn.uniform(.10, .24); d = Vector(en(a + rn.uniform(-.25, .25), 1)); P.append(tube('cr', [Vector(en(a, R0, rn.uniform(-.05, .05))), Vector(en(a, R0)) + d * L], rn.uniform(.03, .055), h_, 5, [1, .02]))
    for i in range(30): a = rn.gauss(math.pi, .8); P.append(ball('n', en(a, R0 + rn.uniform(-.03, .06), -.05), rn.uniform(.05, .10), w, 3))
    def copo(c, r):
        Q = []
        for k in range(6):
            t = k * TAU / 6; d = Vector((math.sin(t), 0, math.cos(t))); n = Vector((math.cos(t), 0, -math.sin(t))); Q.append(tube('e', [c, c + d * r], .020, w, 4))
            for u in (.5, .75): Q += [tube('e', [c + d * r * u, c + d * r * (u + .22) + n * s * r * .24], .015, w, 3) for s in (-1, 1)]
        return Q
    for a, r in ((.75, .24), (-.9, .18), (2.3, .16)): P += copo(Vector(en(a, R0 + .03, -.16)), r)
    return P
@item('serpentina')
def f5():
    cs = ['#8a2be0', '#12a05a', '#ffc21f', '#ff3f8a']; P = []
    for i, c in enumerate(cs): m = Mat('s' + c, c, .35, coat=.4, sheen=.2); P.append(tube('s', [en(a, R0 + .07 * math.sin(a * 11 + i * 1.57), .06 * math.cos(a * 11 + i * 1.57)) for a in np.linspace(0, TAU, 300, endpoint=False)], .042, m, 6, None, True))
    rn = random.Random(5); g = metal('oro', '#ffbe28', .14)
    for i in range(7): a = i * TAU / 7 + .3; b = Vector(en(a, R0 + .06, -.08)); P.append(tube('r', [b + Vector((math.cos(u) * .055 + math.sin(a) * u * .018, -.02, math.sin(u) * .055 + math.cos(a) * u * .018)) for u in np.linspace(0, 9, 40)], .016, Mat('ri%d' % i, cs[i % 4], .4, coat=.3), 4))
    for i in range(20): a = rn.uniform(0, TAU); P.append(ball('p', en(a, R0 + rn.uniform(-.12, .16), -.12), .028, g if i % 2 else Mat('w%d' % i, '#ffffff', .2, coat=1.), 3))
    return P
@item('rosas')
def f6():
    g = Mat('hoja', '#2c9a44', .45, coat=.3, sss=.1, ssss=.02); P = [aro(R0, .035, g)]; C = [('#ff6aa0', '#ffc2d8'), ('#ffffff', '#fff2d8'), ('#f0243c', '#ff8a96'), ('#ffc21e', '#ffe88a')]; rn = random.Random(2)
    for i in range(40): a = i * TAU / 40; b = Vector(en(a, R0)); e = b + Vector(en(a + rn.choice((-1, 1)) * .9, .20)) + Vector((0, -.03, 0)); P.append(tube('h', [b, (b + e) / 2, e], .045, g, 5, [.4, 1, .05]))
    for i in range(12):
        a = i * TAU / 12; c = Vector(en(a, R0, -.09)); fl = flower3d((.135, .105)[i % 2], C[i % 4], i, (0, 0, 0)); q = group('f', fl); q.location = c; P.append(q)
    return P
@item('hoguera')
def f7():
    rn = random.Random(4); P = [aro(R0 - .03, .06, Mat('brasa', '#5a1a10', .7))]
    for k, (c, e, L, r) in enumerate((('#e0231f', '#ff3a1a', .34, .075), ('#ff8a1e', '#ff8a1e', .25, .058), ('#ffd84a', '#ffd040', .15, .042))):
        m = Mat('fuego%d' % k, c, .3, coat=.6, sss=.2, ssss=.05); m.set('Emission Color', e); m.set('Emission Strength', .5 + k * .5)
        for i in range(30): a = (i + k * .3) * TAU / 30; l = L * rn.uniform(.6, 1.15); w = rn.uniform(-.10, .10); b = en(a, R0 - .02, -.05 * k); P.append(tube('ll', [b, en(a + w * .8, R0 + l * .5, -.05 * k), en(a + w * .1, R0 + l * .8, -.05 * k), en(a + w * 1.4, R0 + l, -.05 * k)], r, m, 7, [.9, 1.1, .6, .03]))
    return P
@item('racimo')
def f8():
    v = Mat('sarmiento', '#8a5a34', .7); P = [aro(R0, .045, v, 0, 160, lambda a: .02 * math.sin(a * 9))]; u = Mat('uva', '#6a1c8a', .12, coat=1., coatr=.04, sss=.25, ssss=.05); u.set('Base Color', u.ramp(u.noise(3, 3), [(.3, '#4a0f74'), (.7, '#9a3cc0')])); u2 = Mat('uvab', '#b8d040', .12, coat=1., sss=.4, ssss=.06); g = Mat('parra', '#3f9a34', .45, sss=.15, ssss=.02); rn = random.Random(1)
    for q, a in enumerate((.35, 1.55, 2.6, 3.7, 4.75, 5.85)):
        c = Vector(en(a, R0, -.08)); m = u if q % 2 == 0 else u2
        for i in range(15): t = rn.uniform(0, TAU); d = rn.uniform(0, .13); P.append(ball('u', tuple(c + Vector((math.cos(t) * d, -rn.uniform(0, .07), math.sin(t) * d - .02))), .055, m, 4))
        for s in (-1, 1):
            O = [(math.sin(t) * .15 * (.62 + .38 * abs(math.cos(2.5 * t)) ** .8), math.cos(t) * .15 * (.62 + .38 * abs(math.cos(2.5 * t)) ** .8)) for t in np.linspace(0, TAU, 50, endpoint=False)]; o = inflate('hoja', O, (0, 0), .018, g, 2, 8); o.location = en(a + s * .27, R0 + .02, -.06); o.rotation_euler = (0, a + s * .5, 0); P.append(o)
    return P
@item('castana')
def f9():
    cols = ['#e8561a', '#ffb21e', '#c4261e', '#f0861a', '#9a3a12']; Ms = [Mat('ot%d' % i, c, .5, sss=.2, ssss=.02, coat=.2) for i, c in enumerate(cols)]; rn = random.Random(7); P = [aro(R0, .04, Mat('rama', '#6a3a1c', .7))]
    for i in range(34):
        a = i * TAU / 34; r = rn.uniform(.12, .17); O = [(math.sin(t) * r * (.52 + .48 * abs(math.cos(2.5 * t)) ** 1.1) * .92, math.cos(t) * r * (.52 + .48 * abs(math.cos(2.5 * t)) ** 1.1)) for t in np.linspace(0, TAU, 60, endpoint=False)]; o = inflate('hoja', O, (0, 0), .014, Ms[i % 5], 2, 8, .004); o.location = en(a, R0 + rn.uniform(-.04, .08), -.03 - .03 * (i % 3)); o.rotation_euler = (rn.uniform(-.3, .3), a + rn.uniform(-.8, .8), 0); P.append(o)
    ca = Mat('castaña', '#6a2410', .12, coat=1., coatr=.05); cl = Mat('culo', '#e8c08a', .7)
    for a in (.5, .74, 2.5, 3.6, 3.84, 5.3): c = Vector(en(a, R0 + .02, -.17)); P += [ball('c', tuple(c), (.095, .07, .088), ca, 5), ball('q', tuple(c + Vector((0, -.012, -.045))), (.068, .06, .038), cl, 4)]
    return P


@item('farolillos')
def f10():
    soga = Mat('cordel', '#5a2a4a', .6, sheen=.3); g = metal('oro', '#ffbe28', .14); P = [aro(R0 - .02, .05, Mat('laca', '#3a1a5a', .2, coat=1.)), aro(R0 - .085, .024, g, -.04), aro(R0 + .045, .022, g, -.04)]
    cols = [('#e8142e', '#ff4030'), ('#ffc21f', '#ffd040'), ('#12a05a', '#20d070'), ('#2f6af0', '#4a90ff'), ('#ff4a90', '#ff70b0')]; Ms = []
    for i, (c, e) in enumerate(cols): m = Mat('fa%d' % i, c, .35, coat=.6, sss=.2, ssss=.05); m.set('Emission Color', e); m.set('Emission Strength', .55); Ms.append(m)
    for i in range(10):
        a = i * TAU / 10 + TAU / 20; c = Vector(en(a, R0 + .03, -.14)); m = Ms[i % 5]
        P.append(ball('farol', tuple(c), (.125, .10, .145), m, 4))
        for dz in (.142, -.142): P.append(lathe('tapa', [(.0, -.022), (.060, -.022), (.066, .0), (.060, .022), (.0, .022)], g, 48, 12)); P[-1].location = c + Vector((0, 0, dz))
        for k in range(5): t = (k / 4 - .5) * 2.2; P.append(tube('costilla', [c + Vector((math.sin(t) * .127 * math.cos(u), -math.cos(t) * .102 * math.cos(u), math.sin(u) * .147)) for u in np.linspace(-1.25, 1.25, 9)], .006, soga, 3))
        P.append(tube('fleco', [c + Vector((0, 0, -.16)), c + Vector((0, -.01, -.245))], .022, g, 4, [.5, 1.]))
    for i in range(10): a = i * TAU / 10; P.append(ball('cuenta', en(a, R0 + .02, -.12), .036, g, 3))
    return P


@item('forja')
def f11():
    h = Mat('forja', '#241c28', .35, metal=.7, coat=.4); g = metal('oro', '#ffbe28', .14); P = [aro(R0 - .05, .045, h), aro(R0 + .16, .04, h)]
    for i in range(16):                                   # volutas de reja entre los dos aros
        a = i * TAU / 16; c = Vector(en(a, R0 + .055, -.02)); r = Vector((math.sin(a), 0, math.cos(a))); t = Vector((math.cos(a), 0, -math.sin(a)))
        for s_ in (-1, 1): P.append(tube('voluta', [c + t * s_ * (.012 + .085 * (1 - u) * abs(math.cos(u * 4.2))) + r * (-.10 + .2 * u + .03 * math.sin(u * 7)) for u in np.linspace(0, 1, 16)], .020, h, 5))
        P.append(ball('clavo', en(a + TAU / 32, R0 + .16, -.04), .036, g, 3))
    for a in (0, math.pi / 2, math.pi, 3 * math.pi / 2): P.append(ball('roseton', en(a, R0 + .05, -.08), .07, g, 3))
    return P
@item('triana')
def f12():
    w = Mat('loza_t', '#fffaf0', .08, coat=1., coatr=.02); az = Mat('azul_t', '#1f52c0', .08, coat=1.); am = Mat('amar_t', '#f4b820', .1, coat=1.); ve = Mat('verde_t', '#1f9a68', .1, coat=1.); P = [aro(R0 + .03, .13, w), aro(R0 - .10, .030, az, -.05), aro(R0 + .17, .034, az, -.04)]
    for i in range(12):                                   # azulejos en rombo y flores entre ellos
        a = i * TAU / 12; c = Vector(en(a, R0 + .03, -.13)); o = box('rombo', tuple(c), (.14, .03, .14), (am, ve)[i % 2], .012, 2); o.rotation_euler.y = a + math.pi / 4; P.append(o); P.append(ball('boton', tuple(c + Vector((0, -.03, 0))), .032, w, 3))
        b = a + TAU / 24; c = Vector(en(b, R0 + .03, -.13)); P += [ball('petalo', tuple(c + Vector((math.sin(b + u) * .046, 0, math.cos(b + u) * .046))), (.032, .012, .032), az, 3) for u in np.linspace(0, TAU, 4, endpoint=False)] + [ball('centro', tuple(c), .022, am, 2)]
    return P


@item('caretas')
def f13():
    import fiestas; t = type('t', (), {})(); P = [aro(R0 - .05, .05, Mat('laca', '#5a1a8a', .2, coat=1.)), aro(R0 + .02, .026, metal('oro', '#ffbe28', .14), -.05)]; rn = random.Random(5)
    for i, (tipo, c) in enumerate((('payaso', '#12a05a'), ('sol', '#ffc42e'), ('antifaz', '#ee1f35'), ('payaso', '#2553dc'), ('sol', '#ffc42e'), ('antifaz', '#7a34d8'))):
        a = i * TAU / 6 + TAU / 12; g = fiestas.careta(t, c, i, tipo); e = .235 if tipo != 'antifaz' else .30; g.scale = (e,) * 3; g.location = en(a, R0 + .03, -.12); g.rotation_euler.y = a if math.cos(a) > 0 else a + math.pi; P.append(g)
    for i in range(54): a = rn.uniform(0, TAU); m = Mat('pap%d' % (i % 5), ('#ee1f35', '#ffc21f', '#2f9af0', '#ff4a94', '#fff6e4')[i % 5], .6); o = box('papelillo', en(a, R0 + rn.uniform(-.07, .16), -.06 - rn.uniform(0, .05)), (.06, .010, .042), m, 0); o.rotation_euler = (rn.uniform(-.6, .6), rn.uniform(-3, 3), 0); P.append(o)
    return P
@item('traca')
def f14():
    so = Mat('mecha', '#f0d8a8', .8, sheen=.3); P = [aro(R0 + .06, .022, so, -.05, 200, lambda a: .014 * math.sin(a * 40)), aro(R0 - .10, .030, metal('oro', '#ffbe28', .14), 0)]; C = [Mat('car%d' % i, c, .45, coat=.4) for i, c in enumerate(('#ee1f35', '#ffc21f', '#2553dc', '#12a05a'))]; pa = Mat('papel', '#fff6e8', .5)
    for i in range(26):                                   # petardos colgados de la mecha, en abanico
        a = i * TAU / 26; k = .30 + (.05 if i % 2 else -.05); g = group('p', [lathe('t', [(.0, -.13), (.052, -.13), (.058, -.12), (.058, .11), (.052, .12), (.0, .12)], C[i % 4], 24, 0), lathe('b', [(.060, -.04), (.062, -.035), (.062, .03), (.060, .035)], pa, 24, 0), tube('m', [(0, 0, .12), (.01, 0, .17)], .010, so, 3)]); g.location = en(a, R0 + .01, -.09 - .03 * (i % 2)); g.rotation_euler.y = a + k * (1 if i % 2 else -1); P.append(g)
    f = Mat('chispa', '#fff2b0', .3); f.set('Emission Color', '#ffb52e'); f.set('Emission Strength', 6.)
    for a0 in (.55, 2.65, 4.75):
        c = Vector(en(a0, R0 + .09, -.20)); P.append(ball('nucleo', tuple(c), .036, f, 3))
        for i in range(12): a = i * TAU / 12; L = .15 if i % 2 else .085; P.append(tube('ch', [c + Vector((math.sin(a) * .02, 0, math.cos(a) * .02)), c + Vector((math.sin(a) * L, 0, math.cos(a) * L))], .013, f, 3, [1, .15]))
    return P
@item('mosaico')
def f15():
    w = Mat('yeso', '#fff4e0', .3, coat=.5); g = metal('oro', '#ffbe28', .14); C = [Mat('al%d' % i, c, .08, coat=1., coatr=.02) for i, c in enumerate(('#1f52c0', '#12906a', '#e08a1e'))]; ne = Mat('al_n', '#1c2238', .1, coat=1.); P = [aro(R0 + .03, .135, ne), aro(R0 - .105, .028, g, -.05), aro(R0 + .165, .032, g, -.04)]
    for i in range(16):                                   # estrellas de ocho y crucetas, como en los zócalos de alicatado
        a = i * TAU / 16; c = Vector(en(a, R0 + .03, -.135)); r = .098
        O = [(math.sin(q * math.pi / 8) * (r if q % 2 == 0 else r * .74), math.cos(q * math.pi / 8) * (r if q % 2 == 0 else r * .74)) for q in range(16)]; o = plate('estrella', O[::-1], .03, C[i % 3], .006, 2); o.location = c; o.rotation_euler.y = a; P.append(o); P.append(ball('centro', tuple(c + Vector((0, -.022, 0))), (.026, .012, .026), w, 3))
        b = a + TAU / 32; c = Vector(en(b, R0 + .03, -.135))
        for s_ in (-1, 1): o = box('cinta', tuple(c), (.018, .024, .20), w, .004, 2); o.rotation_euler.y = b + s_ * .62; P.append(o)
    return P


# Los cuatro de entrenamiento.
@item('abanicos')
def f16():
    g = metal('oro', '#ffbe28', .14); m = Mat('laca', '#8a1430', .2, coat=1.); P = [aro(R0 - .05, .06, m), aro(R0 - .105, .022, g, -.04)]; C = [Mat('ab%d' % i, c, .4, coat=.4, sheen=.3) for i, c in enumerate(('#e8243c', '#ffc21f', '#1f6ad0', '#ff5aa0'))]
    for i in range(10):                                   # abanicos abiertos hacia fuera, uno tras otro
        a = i * TAU / 10; c = Vector(en(a, R0 - .04, -.07 - .015 * (i % 2)))
        def p(t, l): return c + Vector((math.sin(a + t) * l, 0, math.cos(a + t) * l))
        for k in range(9):
            t = (k / 8 - .5) * 2.0; P.append(tube('var', [c, p(t * .9, .27)], .014, g, 4)); P.append(ball('tela', tuple(p(t * .9, .235) + Vector((0, .012, 0))), (.048, .014, .066), C[i % 4], 3, (0, a + t * .9, 0)))
        P.append(tube('borde', [p((k / 16 - .5) * 1.95, .298) for k in range(17)], .012, g, 4)); P.append(ball('clavo', tuple(c + Vector((0, -.03, 0))), .034, g, 3))
    return P
@item('plumas')
def f17():
    g = metal('oro', '#ffbe28', .14); P = [aro(R0 - .05, .055, Mat('laca', '#3a1260', .2, coat=1.)), aro(R0 + .01, .022, g, -.06)]; C = [Mat('pl%d' % i, c, .45, sheen=.6, coat=.2) for i, c in enumerate(('#e0337a', '#7a34d8', '#10a89a', '#ffb21e'))]; rn = random.Random(11)
    def pluma(a, L, w, m, y):
        b = Vector(en(a, R0, y)); d = Vector((math.sin(a + .45), 0, math.cos(a + .45))); n = Vector((d.z, 0, -d.x)); Q = [tube('canon', [b, b + d * L], .009, g, 4, [1, .2])]
        for k in range(14):
            u = k / 14; q = b + d * (L * (.12 + .86 * u)); l = w * math.sin(math.pi * (.12 + .84 * u))
            for s_ in (-1, 1): Q.append(tube('barba', [q, q + n * s_ * l + d * l * .9], .022, m, 4, [1, .15]))
        return Q
    for i in range(18): P += pluma(i * TAU / 18, rn.uniform(.30, .38), .085, C[i % 4], -.02 - .03 * (i % 2))
    for i in range(18): P.append(ball('gema', en(i * TAU / 18 + .1, R0 - .01, -.11), .04, C[(i + 2) % 4], 3))
    return P
@item('cohetes')
def f18():
    so = Mat('cana', '#c89a5a', .6); g = metal('oro', '#ffbe28', .14); P = [aro(R0 - .05, .055, Mat('noche', '#221840', .2, coat=1.)), aro(R0 - .11, .022, g, -.04)]; C = [Mat('co%d' % i, c, .35, coat=.6) for i, c in enumerate(('#e8243c', '#2f6af0', '#12a05a', '#ff7a1e'))]
    f = Mat('chispa', '#fff2b0', .3); f.set('Emission Color', '#ffc43a'); f.set('Emission Strength', 5.)
    for i in range(8):                                    # cohetes en corro, cada uno persiguiendo al anterior
        a = i * TAU / 8; c = Vector(en(a, R0 + .03, -.13)); d = Vector((math.cos(a), 0, -math.sin(a))); r = Vector((math.sin(a), 0, math.cos(a)))
        P.append(tube('cuerpo', [c - d * .13, c + d * .08], .060, C[i % 4], 12)); P.append(tube('punta', [c + d * .08, c + d * .21], .075, g, 12, [1, .02])); P.append(tube('faja', [c - d * .04, c + d * .01], .064, g, 12)); P.append(tube('vara', [c - d * .13 + r * .03, c - d * .30 + r * .03], .012, so, 4))
        for k, s_ in ((0, -1), (1, 0), (2, 1)): P.append(tube('llama', [c - d * .14, c - d * (.25 + .03 * (k == 1)) + r * s_ * .06], .030, f, 4, [1, .05]))
        for k in range(3): b = a + TAU / 16 + (k - 1) * .09; P.append(ball('estrella', en(b, R0 + .08 + .05 * (k == 1), -.10), .026 + .012 * (k == 1), f, 3))
    return P
@item('celosia')
def f19():
    y = Mat('yeso', '#fff1d8', .3, coat=.5); g = metal('oro', '#ffbe28', .14); v = Mat('verde', '#10745c', .1, coat=1.); az = Mat('anil', '#1f3f9a', .1, coat=1.); P = [aro(R0 + .02, .12, Mat('fondo', '#8a2a1c', .35, coat=.6), .02), aro(R0 - .10, .028, g, -.05), aro(R0 + .15, .030, g, -.04)]
    for s_ in (-1, 1):                                    # lazo de dos cintas que se cruzan, con estrellas en los huecos
        P.append(aro(R0 + .025, .020, y, -.12 - .012 * (s_ > 0), 320, lambda a, s_=s_: s_ * .085 * math.sin(a * 12)))
    for i in range(24):
        a = i * TAU / 24 + (0 if i % 2 else 0); c = Vector(en(a, R0 + .025, -.14))
        if i % 2 == 0:
            for q in (0, math.pi / 4): o = box('estrella', tuple(c), (.062, .03, .062), (v, az)[(i // 2) % 2], .008, 2); o.rotation_euler.y = a + q; P.append(o)
            P.append(ball('centro', tuple(c + Vector((0, -.03, 0))), .022, g, 3))
    for i in range(12): a = i * TAU / 12 + TAU / 48; P.append(ball('gota', en(a, R0 + .19, -.04), .034, g, 3))
    return P


if __name__ == '__main__':
    if sys.argv[1] == 'hoja':
        src, pro = sys.argv[2:4]; os.makedirs(pro + '/img/marcos', exist_ok=True); tot = 0
        for k in M_: f = f'{pro}/img/marcos/{k}.webp'; Image.open(f'{src}/{k}.png').resize((288, 288), Image.LANCZOS).save(f, quality=84, alpha_quality=90, method=6); tot += os.path.getsize(f)
        print(len(M_), tot // 1024, 'KB'); sys.exit()
    out, fil = sys.argv[1], sys.argv[2].split(','); spp = int(sys.argv[3]) if len(sys.argv) > 3 else 64; os.makedirs(out, exist_ok=True)
    for k, fn in M_.items():
        if not any(k.startswith(f) for f in fil) or os.path.exists(f'{out}/{k}.png'): continue
        t0 = time.time(); reset(spp); studio(); fn(); ortho(0, 0, 2.9, 2.9, 1.2, 0); shoot(f'{out}/{k}.png'); print('HECHO', k, round(time.time() - t0), 's', flush=True)
