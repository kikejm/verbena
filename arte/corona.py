"""Pantalla final: las siete coronas (cada una suma detalles a la anterior), sus rayos y su fuego, las columnas y los números del puesto.
Uso: corona.py carpeta filtro[,filtro] [muestras]; corona.py hoja carpeta proyecto"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from premios import *
P_ = {}


def item(name, frame, px, pitch=0):
    def w(fn): P_[name] = (fn, frame, px, pitch); return fn
    return w


R, ALA, BANDA = .43, .15, .22


def vivo(n, c, r=.15, e=.16):
    """Metal de fiesta: más claro y encendido que el de las medallas, para que luzca sobre el fondo de noche."""
    m = Mat(n, c, r, metal=.62, coat=1., coatr=.06); m.set('Emission Color', c); m.set('Emission Strength', e); m.bump(m.noise(34, 3), .05, .003); return m
ORO = '#ffc22e'


def corona(m, n=8, alto=.34, bajo=.24, bolas=None, k=.055, canto=None):
    """Aro con picos: sale de un torno cuyo borde sube y baja. El pico mayor queda de frente."""
    def cima(a):
        u = (a * n / TAU) % 1; u = min(u, 1 - u) * 2; i = round(a * n / TAU) % 2; h = (alto if i == 0 else bajo) if n > 5 else alto
        return .13 + h * (1 - u) ** 1.25
    pared = lathe('pared', [(R, 0), (R * 1.01, .5), (R * (1 + ALA), 1)], m, 480, 50, lambda t, v, r, z: (R * (1 + ALA * (z * cima(t) / .45) ** 1.4), BANDA * .7 + z * cima(t))); mod(pared, 'SOLIDIFY', thickness=.030, offset=0)
    def punto(a, z=1.): c = cima(a); r = R * (1 + ALA * (z * c / .45) ** 1.4); return (math.sin(a) * r, -math.cos(a) * r, BANDA * .7 + z * c)
    P = [pared, tube('canto', [punto(a) for a in np.linspace(0, TAU, n * 14, endpoint=False)], .017, canto or m, 5, None, True)]
    P.append(lathe('banda', [(R - .02, .0), (R + .035, .0), (R + .045, .03), (R + .022, .055), (R + .022, BANDA - .055), (R + .045, BANDA - .03), (R + .035, BANDA), (R - .02, BANDA)], m, 160, 0))
    if bolas:
        for i in range(n): x, y, z = punto(TAU * i / n); P.append(ball('bola', (x, y, z + k * .7), k * (1. if i % 2 == 0 or n < 6 else .8), bolas, 4))
    return P, punto


def medallon(borde, dentro, r=.235):
    """Escudo del centro: ahí va el número, que lo pone el juego."""
    o = disco(borde, r, 0, dentro, .035)
    for q in o: q.location = (0, -R - .06, BANDA * .5 + .02)
    return o


def engaste(cols, zs, m, punto, n):
    P = []; M = [Mat('piedra' + c, c, .03, coat=1., coatr=0., sss=.25, ssss=.03) for c in cols]
    for j, a in enumerate((-1.42, -1.08, -.76, .76, 1.08, 1.42)):
        b = (math.sin(a) * (R + .035), -math.cos(a) * (R + .035), BANDA / 2); P.append(ball('p', (b[0] * 1.045, b[1] * 1.045, b[2]), (.050, .050, .056), M[j % len(M)], 4)); P.append(ball('e', (b[0] * .97, b[1] * .97, b[2]), (.050, .050, .072), m, 4))
    if zs:
        for i in range(n): a = TAU * i / n; x, y, z = punto(a, .52); P.append(ball('q', (x * 1.035, y * 1.035, z), (.036, .036, .050), M[(i + 1) % len(M)], 4))
    return P


def terciopelo(c='#c4122c', h=.40): t = Mat('terciopelo', c, .75, sheen=1., sheenr=.3); t.bump(t.noise(60, 3), .1, .004); return [lathe('gorro', [(R * .97 * math.cos(a), BANDA * .8 + h * math.sin(a)) for a in np.linspace(0, math.pi / 2 - .001, 14)], t, 96, 60)]
def perla(): return Mat('perla', '#fff6ea', .1, coat=1., sss=.2)


def arcos(m, h=.70):
    P = [tube('arco', [(math.sin(a) * R * 1.02 * c, -math.cos(a) * R * 1.02 * c, z) for c, z in ((1., BANDA), (1.10, .40), (.86, h * .86), (.42, h), (0, h - .03))], .030, m, 6) for a in np.linspace(0, TAU, 8, endpoint=False)]; q = perla()
    for a in np.linspace(0, TAU, 8, endpoint=False):
        for c, z in ((1.07, .50), (.99, .575), (.86, .63), (.70, .672), (.54, .70)): P.append(ball('perla', (math.sin(a) * R * 1.06 * c, -math.cos(a) * R * 1.06 * c, z), .024, q, 3))
    return P


FC = (0, .37, 1.50, 1.36)
@item('corona_1', FC, 2.9, 13)
def c1():
    m = vivo('cobre', '#dd8244', .26, .10); m.bump(m.voronoi(16), .22, .008); P, _ = corona(m, 5, .27); return P + medallon(m, esmalte('v', '#6d2f16', '#9a4e24'))
@item('corona_2', FC, 2.9, 13)
def c2():
    m = vivo('plata', '#e6edf8', .14, .10); P, _ = corona(m, 5, .31, bolas=m, k=.058); return P + medallon(m, esmalte('a', '#1a44b8', '#3f74f0'))
@item('corona_3', FC, 2.9, 13)
def c3():
    m = vivo('oro', ORO); P, _ = corona(m, 8, .37, .25, m); return P + medallon(m, esmalte('r', '#b30f28', '#f0384a'))
@item('corona_4', FC, 2.9, 13)
def c4():
    m = vivo('oro', ORO); P, p = corona(m, 8, .38, .26, perla()); return P + medallon(m, esmalte('r', '#b30f28', '#f0384a')) + engaste(['#19b8a6', '#e8142e'], True, m, p, 8) + terciopelo()
@item('corona_5', FC, 2.9, 13)
def c5():
    v = Mat('hoja', '#2f9a4c', .3, coat=.7); L = laurel(v, .60, .10, 9); [setattr(o, 'location', o.location + Vector((0, 0, .42))) for o in L]; return c4() + L
@item('corona_6', FC, 2.9, 13)
def c6():
    m = vivo('oro', ORO, .13); P, p = corona(m, 8, .36, .25, perla()); v = vivo('laurel', '#ffd75a', .2); L = laurel(v, .60, .10, 9); [setattr(o, 'location', o.location + Vector((0, 0, .42))) for o in L]
    return P + medallon(m, esmalte('r', '#b30f28', '#f0384a')) + engaste(['#19b8a6', '#e8142e'], True, m, p, 8) + terciopelo('#7a1fb0', .36) + arcos(m) + [ball('orbe', (0, 0, .78), .085, m, 5), ball('gema', (0, -.07, .79), (.05, .03, .05), Mat('g', '#e8142e', .03, coat=1.), 4)] + L
@item('corona_7', FC, 2.9, 13)
def c7():
    m = vivo('oro', ORO, .10); P, p = corona(m, 8, .40, .29, None); v = vivo('laurel', '#ffd75a', .2); L = laurel(v, .60, .10, 9); [setattr(o, 'location', o.location + Vector((0, 0, .42))) for o in L]
    f = Mat('brasa', '#ff5a10', .15, coat=1.); f.set('Emission Color', '#ff4a00'); f.set('Emission Strength', .45); T = []
    for i in range(8): x, y, z = p(TAU * i / 8); s = 1. if i % 2 == 0 else .78; T.append(lathe('llamita', [(.0, -.03), (.052 * s, .01), (.058 * s, .05), (.030 * s, .12 * s), (.0, .20 * s)], f, 32, 30)); T[-1].location = (x, y, z)
    e = [plate('astro', [(math.sin(math.pi * i / 5) * (.135 if i % 2 == 0 else .060), math.cos(math.pi * i / 5) * (.135 if i % 2 == 0 else .060)) for i in range(10)], .07, m, .016, 4, 0.)]; e[0].location.z = .84
    return P + T + medallon(m, esmalte('r', '#8a0f5a', '#ff3a6a')) + engaste(['#ffffff', '#ff2a4a', '#19c3b2'], True, m, p, 8) + terciopelo('#c4122c', .36) + arcos(m) + e + L


@item('corona_rayos', (0, 0, 2.0, 2.0), 2.2)
def rayos_sol():
    m = Mat('luz', '#ffd23a', .3, coat=.6); m.set('Emission Color', '#ffb21a'); m.set('Emission Strength', .3); return [plate('r', [(math.sin(math.pi * i / 16) * (.52 if i % 2 else (.96 if i % 4 == 0 else .80)), math.cos(math.pi * i / 16) * (.52 if i % 2 else (.96 if i % 4 == 0 else .80))) for i in range(32)], .05, m, .014, 4)]


@item('corona_fuego', (0, .02, 2.1, 1.9), 2.2)
def fuego():
    P = []
    for j, (c, e, y) in enumerate((('#e8300c', 1., .12), ('#ff7a08', .74, .0), ('#ffc81e', .46, -.12))):
        m = Mat('f%d' % j, c, .35, sss=.2, ssss=.05); m.set('Emission Color', c); m.set('Emission Strength', .22)
        for x, z, g, s in ((-.62, -.52, -.42, .78), (.62, -.52, .42, .78), (-.40, -.55, -.22, 1.05), (.40, -.55, .22, 1.05), (-.13, -.56, -.05, 1.22), (.20, -.56, .08, 1.16)):
            O = resample(bez([('M', 0, 0), ('C', -34, -2, -34, -40, -16, -62), ('C', -2, -80, -8, -98, 8, -126), ('C', 10, -92, 34, -74, 32, -38), ('C', 32, -12, 18, 0, 0, 0)]), 90); o = inflate('l', O, (.0, .34), .10, m, 2.2, 20); o.scale = (s * e, 1, s * e); o.rotation_euler.y = g; o.location = (x, y + abs(x) * .05, z); P.append(o)
    return P


def arcada(w, h, r, b):
    """Silueta de la columna: arco arriba y esquinas pequeñas abajo."""
    return [(sx * (w - q) + q * math.cos(t), (h - q if sz > 0 else q) + q * math.sin(t)) for sx, sz, q, t0 in ((1, 1, r, 0), (-1, 1, r, .5), (-1, -1, b, 1), (1, -1, b, 1.5)) for t in np.linspace(t0 * math.pi, (t0 + .5) * math.pi, 26)]


def columna(m, a, b, filo):
    e = esmalte('fondo', a, a); e.set('Roughness', .22); P = [plate('marco', arcada(.76, 2.30, .56, .06)[::-1], .20, m, .045, 8, 0, (arcada(.665, 2.21, .47, .05),)), plate('fondo', arcada(.72, 2.26, .52, .06)[::-1], .06, e, .01, 3, .02)]
    P.append(plate('filo', arcada(.655, 2.20, .46, .05)[::-1], .05, filo, .012, 4, -.012, (arcada(.628, 2.173, .433, .04),)))
    for z, w, h, y in ((.05, 1.70, .13, .0), (.155, 1.60, .09, .0)): P.append(box('zocalo', (0, -.05 + y, z), (w, .34, h), m, .035, 6))
    P.append(box('faja', (0, -.225, .05), (1.62, .012, .035), filo, .004, 2)); return P


FCOL = (0, 1.14, 1.76, 2.44)
for n, c, r, a, f in (('1', ORO, .15, '#9c1233', '#ffe9a8'), ('2', '#e6edf8', .14, '#1d49a8', '#ffffff'), ('3', '#dd8244', .22, '#12704f', '#ffd9b0'), ('4', '#fff0dc', .35, '#5c2168', '#e61f36')):
    item('columna_' + n, FCOL, 2.5)(lambda n=n, c=c, r=r, a=a, f=f: columna(vivo('m' + n, c, r) if n != '4' else Mat('loza', c, .12, coat=1., sss=.05, ssss=.02), a, a, Mat('filo', f, .2, coat=1.)))

for d in range(1, 9):
    def num(d=d):
        c = {1: ORO, 2: '#e6edf8', 3: '#f0935a'}.get(d); m = vivo('n', c, .12) if c else Mat('n', '#fff3df', .12, coat=1., sss=.05, ssss=.02); o = text(str(d), 1.0, m, .06, .030, 'Shrikhand', -.10); o.location.z = -.35; return [o]
    item('puesto_%d' % d, (0, 0, 1.0, 1.0), 2.3)(num)

if __name__ == '__main__':
    if sys.argv[1] == 'hoja':
        src, pro = sys.argv[2:4]; os.makedirs(pro + '/img/final', exist_ok=True); tot = 0
        for k in P_:
            im = Image.open(f'{src}/{k}.png').convert('RGBA')
            if k.startswith('puesto_'):      # canto oscuro, para que el número se lea sobre cualquier color
                a = im.getchannel('A').filter(ImageFilter.GaussianBlur(4)).point(lambda v: max(0, min(255, (v - 18) * 9))); z = Image.new('RGBA', im.size, (59, 10, 38, 0)); z.putalpha(a); im = Image.alpha_composite(z, im); im = im.crop(im.getbbox())
            f = f'{pro}/img/final/{k}.webp'; im.save(f, quality=88, alpha_quality=94, method=6); tot += os.path.getsize(f)
        print(len(P_), tot // 1024, 'KB'); sys.exit()
    out, fil = sys.argv[1], sys.argv[2].split(','); spp = int(sys.argv[3]) if len(sys.argv) > 3 else 64; os.makedirs(out, exist_ok=True)
    for k, (fn, fr, px, pitch) in P_.items():
        if not any(k.startswith(f) for f in fil) or os.path.exists(f'{out}/{k}.png'): continue
        t0 = time.time(); reset(spp); studio(); fn(); ortho(*fr, px, pitch); shoot(f'{out}/{k}.png'); print('HECHO', k, round(time.time() - t0), 's', flush=True)
