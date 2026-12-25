"""Iconos y piezas de las trampas. Uso: trampas.py carpeta filtro[,filtro] [muestras]; trampas.py hoja carpeta proyecto"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from premios import *
T_ = {}


def pieza(n, fr=(0, 0, 1.3, 1.3), px=1.9, pitch=6):
    def w(fn): T_[n] = (fn, fr, px, pitch); return fn
    return w
def globo(c, at=(0, 0, 0), r=.42, hilo=True):
    m = Mat('globo' + c, c, .08, coat=1., coatr=.02, sss=.25, ssss=.12); x, y, z = at; o = lathe('g', [(r * math.sin(u) * (1 - .10 * (1 - math.cos(u)) * .5), z + r * 1.18 * math.cos(u) * (1 if u < math.pi / 2 else 1.18)) for u in np.linspace(0, math.pi, 40)], m, 60, 60); o.location = (x, y, 0); P = [o, lathe('nudo', [(.0, z - r * 1.36), (.06, z - r * 1.46), (.02, z - r * 1.38), (.0, z - r * 1.36)], m, 20, 0)]; P[1].location = (x, y, 0)
    if hilo: P.append(tube('hilo', [(x, y, z - r * 1.42), (x + .05, y, z - r * 1.8), (x - .03, y, z - r * 2.15)], .008, Mat('hilo', '#fff6e8', .5), 4))
    return P
for n, c in dict(gl_rojo='#f0243c', gl_azul='#2f62f0', gl_yema='#ffc21f', gl_verde='#1fb060').items(): pieza(n, (0, -.17, 1.0, 1.5), 2.0, 4)(lambda c=c: globo(c))


@pieza('tr_globos')
def t1(): return globo('#f0243c', (-.24, .05, .14), .26) + globo('#ffc21f', (.24, .08, .18), .25) + globo('#2f62f0', (.02, -.10, .02), .29)
@pieza('tr_confeti')
def t2():
    m = Mat('cono', rough=.2, coat=1.); w = m.node('TexWave', wave_type='BANDS', bands_direction='DIAGONAL'); m.l.new(m.coord('Object'), w.inputs['Vector']); w.inputs['Scale'].default_value = 2.2; m.set('Base Color', m.ramp(w.outputs[1], [(.48, '#ee1f35'), (.52, '#ffc21f')])); g = group('cono', [lathe('c', [(.0, -.62), (.03, -.60), (.27, .08), (.24, .09), (.0, .02)], m, 60, 30), tube('borde', [(math.cos(a) * .265, math.sin(a) * .265, .085) for a in np.linspace(0, TAU, 24, endpoint=False)], .03, metal('oro', '#ffbe28', .14), 5, None, True)]); g.rotation_euler = (.25, .55, 0); g.location = (-.16, 0, -.08); rn = random.Random(4); cs = ['#ee1f35', '#ffc21f', '#2553dc', '#12a05a', '#ff5aa0', '#fff8ee']; P = [g]
    for i in range(26): a = rn.uniform(-.25, 1.25); d = rn.uniform(.18, .62); P.append(box('p', (.0 + math.sin(a) * d, rn.uniform(-.2, .1), .06 + math.cos(a) * d), (.085, .012, .055), Mat('cc%d' % i, cs[i % 6], .3, coat=.6), .004, 2, (rn.uniform(-1, 1), rn.uniform(0, 3), rn.uniform(-1, 1))))
    for k, c in ((.25, '#2553dc'), (.95, '#ff5aa0')): P.append(tube('s', [(math.sin(k) * (.1 + u * .5) + .05 * math.cos(u * 16), -.12 + .05 * math.sin(u * 16), .05 + math.cos(k) * (.1 + u * .5)) for u in np.linspace(0, 1, 40)], .017, Mat('se' + c, c, .3, coat=.6), 4))
    return P
@pieza('tr_remolino')
def t3():
    w = Mat('blanco', '#fff8ee', .12, coat=1.); r = Mat('rojo', '#ee1f35', .12, coat=1.); y = Mat('palo', '#ffe6b8', .5); P = [tube('palo', [(0, .02, -.02), (0, .02, -.64)], .036, y, 6), lathe('d', [(.0, -.05), (.40, -.05), (.45, 0), (.40, .05), (.0, .05)], w, 80, 40)]; P[1].rotation_euler = (math.pi / 2, 0, 0); P[1].location = (0, 0, .12)
    for q in (0, math.pi): P.append(tube('esp', [(math.cos(a + q) * (.03 + a / 13 * .40), -.055, .12 + math.sin(a + q) * (.03 + a / 13 * .40)) for a in np.linspace(0, 13, 110)], .034, r, 6))
    return P
@pieza('tr_espejo')
def t4():
    g = metal('oro', '#ffbe28', .14); v = Mat('vidrio', '#cfefff', .02, metal=1., coat=1.); b = Mat('brillo', '#ffffff', .2); b.set('Emission Color', '#ffffff'); b.set('Emission Strength', .8); P = [ball('luna', (0, 0, .16), (.34, .035, .40), v, 5), tube('aro', [(math.sin(a) * .36, -.01, .16 + math.cos(a) * .42) for a in np.linspace(0, TAU, 48, endpoint=False)], .05, g, 8, None, True), tube('mango', [(0, 0, -.26), (0, 0, -.62)], .052, Mat('laca', '#8a2be0', .15, coat=1.), 8, [1, 1.35]), ball('b', (0, 0, -.65), .075, g, 4), ball('n', (0, -.02, -.27), .075, g, 4)]
    P += [tube('br', [(-.16 + d, -.05, .02), (.06 + d, -.05, .36)], w, b, 4) for d, w in ((0, .022), (.09, .012))]; o = group('g', P); o.rotation_euler = (0, .3, 0); return [o]
@pieza('tr_grietas')
def t5():
    w = Mat('mango', '#d89a5a', .5, coat=.4); w.set('Base Color', w.ramp(w.noise(4, 5, .6, stretch=(6, 6, .5)), [(.3, '#b87434'), (.7, '#eab87a')])); m = Mat('maza', '#ee1f35', .16, coat=1.); g = metal('oro', '#ffbe28', .14); cb = lathe('m', [(.0, -.30), (.20, -.30), (.23, -.27), (.23, .27), (.20, .30), (.0, .30)], m, 60, 0); cb.rotation_euler = (0, math.pi / 2, 0); cb.location = (0, 0, .26); an = []
    for x in (-.2, .2): a = tube('a', [(x, math.cos(t) * .235, .26 + math.sin(t) * .235) for t in np.linspace(0, TAU, 30, endpoint=False)], .025, g, 5, None, True); an.append(a)
    q = group('maza', [cb, tube('mango', [(0, 0, .1), (0, 0, -.58)], .055, w, 8, [1, 1.15])] + an); q.rotation_euler = (0, -.55, 0); q.location = (.04, 0, .02); return [q]
@pieza('tr_tinta')
def t6():
    m = Mat('calamar', '#ff8a8a', .22, coat=.8, sss=.4, ssss=.08); m.set('Base Color', m.ramp(m.noise(7, 4), [(.35, '#ff6a72'), (.65, '#ffb0a4')])); k = Mat('ojo', '#1a0a18', .06, coat=1.); w = Mat('b', '#ffffff', .1, coat=1.); P = [lathe('manto', [(.0, .60), (.10, .52), (.21, .30), (.245, .06), (.20, -.10), (.0, -.14)], m, 60, 50)]
    P += [mesh('aleta', [(s * .08, 0, .56), (s * .38, 0, .34), (s * .20, 0, .22)], [(0, 1, 2)], m, False) for s in (-1, 1)]; [mod(o, 'SOLIDIFY', thickness=.05) for o in P[1:3]]
    for i, a in enumerate(np.linspace(-1, 1, 7)): P.append(tube('t', [(a * .15, -.02 - .05 * (i % 2), -.08), (a * .27, -.05, -.28), (a * .24 + .05 * math.sin(i * 2), -.06, -.44), (a * .36, -.05, -.58 + .04 * (i % 2))], .045, m, 6, [1.2, 1, .8, .4]))
    for s in (-1, 1): P += [ball('o', (s * .105, -.195, .0), (.085, .05, .095), w, 4), ball('p', (s * .10, -.235, .0), (.05, .03, .06), k, 4), ball('l', (s * .10 - .018, -.262, .025), .014, w, 2)]
    ink = Mat('tinta', '#1c1030', .05, coat=1.); P += [ball('g', (x, -.15, z), r, ink, 3) for x, z, r in ((.40, .02, .075), (.50, .20, .045), (-.42, -.06, .06), (-.50, .14, .035), (.46, -.16, .035))]; return P
@pieza('tr_humo')
def t7():
    m = Mat('humo', '#e6e0f0', .9, sss=.5, ssss=.2); rn = random.Random(3); P = [ball('h', (x, y, z), r, m, 4) for x, y, z, r in ((-.24, 0, -.02, .24), (.04, -.06, .10, .30), (.28, 0, -.0, .22), (-.02, -.14, -.12, .24), (.20, -.12, -.14, .19), (-.24, -.10, -.18, .17))]; k = Mat('ojo', '#3b0a26', .2, coat=1.); P += [ball('o', (s * .10, -.375, .0), (.028, .02, .04), k, 3) for s in (-1, 1)] + [tube('b', [(-.06, -.385, -.09), (0, -.40, -.12), (.06, -.385, -.09)], .013, k, 4)]
    return P + [tube('v', [(x + .04 * math.sin(u * 9), .06, .28 + u * .32) for u in np.linspace(0, 1, 14)], .035, m, 6, list(np.linspace(1, .1, 14))) for x in (-.2, .12, .32)]
@pieza('tr_meneo')
def t8():
    P = []
    for s, c, c2 in ((-1, '#ee1f35', '#ffc21f'), (1, '#12a05a', '#fff8ee')):
        m = Mat('mar' + c, c, .12, coat=1.); d = Mat('dib' + c, c2, .15, coat=1.); w = Mat('mangom', '#e2a864', .4, coat=.5); q = group('maraca', [ball('b', (0, 0, .28), (.225, .225, .27), m, 5), tube('mango', [(0, 0, .04), (0, 0, -.52)], .045, w, 8, [1, 1.25]), ball('f', (0, 0, -.54), .06, w, 3)] + [tube('z', [(math.cos(a) * r, math.sin(a) * r, .28 + h + .035 * math.sin(a * 8)) for a in np.linspace(0, TAU, 80, endpoint=False)], .017, d, 4, None, True) for h, r in ((0, .228), (.10, .212), (-.10, .212))]); q.rotation_euler = (0, s * .48, 0); q.location = (s * .12, -.05 * s, 0); P.append(q)
    return P
@pieza('mancha', (0, 0, 2.6, 2.6), 1.7, 0)
def t9():
    ink = Mat('tinta', '#1a0e30', .06, coat=1., coatr=.02); rn = random.Random(8); O = []
    for i in range(140): a = i * TAU / 140; O.append((math.sin(a) * (.74 + .10 * math.sin(a * 5 + 1) + .09 * math.sin(a * 9 + 2) + .05 * math.sin(a * 14)), math.cos(a) * (.70 + .10 * math.sin(a * 4) + .08 * math.sin(a * 11 + 1) + .05 * math.sin(a * 17))))
    P = [inflate('m', O, (0, 0), .10, ink, 3, 20)]
    for i in range(13): a = rn.uniform(0, TAU); d = rn.uniform(.92, 1.18); r = rn.uniform(.03, .10); P.append(ball('g', (math.sin(a) * d, -.02, math.cos(a) * d), (r, .05, r), ink, 3))
    return P


if __name__ == '__main__':
    if sys.argv[1] == 'hoja':
        import json
        src, pro = sys.argv[2:4]; os.makedirs(pro + '/img/trampas', exist_ok=True); tot = 0
        for k, (_, fr, px, _p) in T_.items(): im = Image.open(f'{src}/{k}.png'); s = 200 if k[:3] in ('tr_', 'gl_') else 360; im.thumbnail((s, round(s * 1.5)), Image.LANCZOS); f = f'{pro}/img/trampas/{k}.webp'; im.save(f, quality=86, alpha_quality=92, method=6); tot += os.path.getsize(f)
        print(len(T_), tot // 1024, 'KB'); sys.exit()
    out, fil = sys.argv[1], sys.argv[2].split(','); spp = int(sys.argv[3]) if len(sys.argv) > 3 else 64; os.makedirs(out, exist_ok=True)
    for k, (fn, fr, px, p) in T_.items():
        if not any(k.startswith(f) for f in fil) or os.path.exists(f'{out}/{k}.png'): continue
        t0 = time.time(); reset(spp); studio(); fn(); ortho(*fr, px, p); shoot(f'{out}/{k}.png'); print('HECHO', k, round(time.time() - t0), 's', flush=True)
