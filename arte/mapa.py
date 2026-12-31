"""Mapa del camino: nueve pueblos en miniatura vistos desde arriba, que encajan uno encima de otro.
Uso: mapa.py zona(1-9) salida.png ancho muestras.   La curva del camino es la misma que en js/camino.js (función curva)."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import plaza, json
from plaza import *
from vida import movil, todo
ALTO = 1.8; W_ = 10.; S_ = W_ * ALTO; PIT = math.radians(52); SP, CP = math.sin(PIT), math.cos(PIT)
DESV = [(.10, 0.), (.09, 1.6), (.11, 3.1), (.10, 4.4), (.12, .8), (.08, 2.4), (.10, 5.2), (.07, 1.1), (.09, 3.7), (.08, .5), (.10, 2.1), (.07, 4.8)]


def curva(z, t): a, f = DESV[z - 1]; return .5 + .255 * math.sin(4 * math.pi * t) + a * math.sin(math.pi * t) ** 2 * math.sin(6 * math.pi * t + f)
def pt(x, t): return ((x - .5) * W_, t * S_ / SP)                     # de fracción de pantalla a suelo
def camino(z, t): return pt(curva(z, t), t)


ZON = {      # escala: el pueblo va a un tercio de su tamaño; con ella se ajustan suciedad y manchas
    1: dict(escala=.4, sun=((-6, -5, 9), '#ffe4bc', 4.4, .05), fill=((8, -12, 9), '#ffd0c0', 500), sky=('#ffe6cc', '#ffd8b8', .75), win=(.1, '#ffb84a'), bulb=3, expo=-.05, g=('#c4b86a', '#ead9a4', '#8fa850'), p=('#d8b58c', '#f6e2bf', '#9a7355')),
    2: dict(musgo='#6f8038', escala=.4, sun=((-6, -5, 9), '#fff0c4', 4.8, .04), fill=((8, -12, 9), '#d8f0c8', 500), sky=('#d8f0e8', '#f0f4d0', .8), win=(.1, '#ffb84a'), bulb=3, expo=-.05, g=('#5fa23a', '#8cc650', '#3f842f'), p=('#cf9a62', '#ecc592', '#9c6a40')),
    3: dict(escala=.4, sun=((-6, -5, 9), '#fff4da', 4.8, .03), fill=((8, -12, 9), '#c0ecff', 500), sky=('#b8ecff', '#f4f4e0', .85), win=(.1, '#ffb84a'), bulb=3, expo=-.08, g=('#eecb8a', '#fbe3ae', '#d9ae6c'), p=('#c98f5a', '#e8bd88', '#8a5a36')),
    4: dict(escala=.4, sun=((-7, -4, 6), '#ffd6a4', 4.4, .05), fill=((8, -12, 9), '#ffc8b0', 480), sky=('#ffe0cc', '#ffe8c8', .75), win=(.4, '#ffb84a'), bulb=6, expo=-.05, g=('#dcb552', '#f4dc8c', '#b8a044'), p=('#c98a68', '#eebf98', '#94583e')),
    5: dict(musgo='#5f7f58', escala=.4, sun=((-6, -5, 8), '#fff2e0', 4.2, .04), fill=((8, -12, 9), '#c4dcff', 500), sky=('#c8e0ff', '#e4f0f4', .85), win=(.4, '#ffb84a'), bulb=6, expo=-.05, g=('#3f8a62', '#6cb27a', '#2b6a55'), p=('#a8a4a8', '#d8d4d0', '#6f6a74')),
    6: dict(vista='ACES 2.0', mojado=.5, escala=.4, sun=((-5, 3, 8), '#9a8cff', 1.0, .05), fill=((-7, -12, 9), '#7a4ac8', 330), sky=('#3a2078', '#6a3a98', .5), win=(5., '#ffb347'), bulb=45, expo=.25, g=('#4a3a86', '#6a56ac', '#33246a'), p=('#c08a86', '#eac0a4', '#6f4468')),
    7: dict(escala=.4, sun=((-6, -5, 8), '#ffe8dc', 3.3, .05), fill=((8, -12, 9), '#c0d0ff', 420), sky=('#c0d0ff', '#ffe4e4', .7), win=(3., '#ffb347'), bulb=30, expo=-.05, g=('#eaf0fb', '#ffffff', '#cddaf2'), p=('#a8b0c8', '#d4daea', '#7f88a8')),
    8: dict(musgo='#7a8a48', escala=.4, sun=((-7, -5, 8), '#ffe2b8', 4.5, .04), fill=((8, -12, 9), '#ffd4c0', 480), sky=('#ffe4c8', '#d8e8f4', .8), win=(.1, '#ffb84a'), bulb=3, expo=-.05, g=('#b8a850', '#dcc878', '#7f8c3c'), p=('#d8b088', '#f4dcb8', '#946a48')),
    9: dict(escala=.4, sun=((-6, -5, 8), '#ffe0a8', 4.6, .04), fill=((8, -12, 9), '#ffc8b8', 480), sky=('#ffd8b0', '#f8e4d8', .8), win=(.6, '#ffb84a'), bulb=6, expo=-.08, g=('#d09858', '#e8bc7c', '#ac7438'), p=('#d0a090', '#f2d8c4', '#8c6058')),
    10: dict(escala=.4, sun=((-6, -5, 9), '#fff4da', 4.8, .03), fill=((8, -12, 9), '#c0ecff', 500), sky=('#b8ecff', '#f8f0e0', .85), win=(.1, '#ffb84a'), bulb=4, expo=-.08, g=('#d8c4a4', '#eee0c8', '#bca484'), p=('#cc9880', '#f0d0ba', '#8a5c4c')),
    11: dict(vista='ACES 2.0', mojado=.4, escala=.4, sun=((-6, -4, 7), '#ffc0a0', 2.0, .05), fill=((8, -12, 9), '#8a80e8', 480), sky=('#5a48a8', '#e08a98', .55), win=(3.4, '#ffb347'), bulb=36, expo=.25, g=('#6f8a54', '#94a868', '#4c6a4c'), p=('#c8a090', '#ecccb8', '#785058')),
    12: dict(vista='ACES 2.0', mojado=.4, escala=.4, sun=((-6, -4, 9), '#b4c4ff', 1.9, .04), fill=((8, -12, 9), '#6a78e0', 420), sky=('#344498', '#8078c0', .55), win=(3.2, '#ffb347'), bulb=30, expo=.4, g=('#4a7068', '#6a9078', '#34545c'), p=('#c4a09c', '#ecd8cc', '#6c5468')),
}


def suelo(z):
    c = ZON[z]['g']; m = Mat('suelo', rough=.95, sheen=.3); n = m.noise(.55, 7, .6); m.set('Base Color', m.mix(m.ramp(m.noise(5, 6, .65), [(.4, 0.), (.75, .55)]), m.ramp(n, [(.32, c[2]), (.5, c[0]), (.68, c[1])]), c[1])); m.mugre(c[2], .3, .7); m.bump(m.math('ADD', m.noise(9, 7, .7), m.math('MULTIPLY', n, 2.)), .5, .05); m.rug(m.noise(3, 5), .7, 1.)
    V, F = [], []; nx, ny = 90, 220; x0, x1, y0, y1 = -9, 9, -9, S_ / SP + 9; C = [Vector(camino(z, t)) for t in np.linspace(-.1, 1.1, 260)]
    from mathutils.kdtree import KDTree
    k = KDTree(len(C)); [k.insert((*c_, 0), i) for i, c_ in enumerate(C)]; k.balance()
    for j in range(ny + 1):
        for i in range(nx + 1): x, y = x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny; d = k.find((x, y, 0))[2]; V.append((x, y, .10 * noise.noise(Vector((x * .5, y * .5, z))) * smooth01(.6, 1.6, d)))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
    return mesh('suelo', V, F, m), k


def senda(z):
    c = ZON[z]['p']; m = Mat('senda', rough=.8); losas(m, 3.1, (c[0], c[1], c[0]), c[2], ZON[z].get('mojado', 0.), 1., ZON[z].get('musgo')); m.mugre(c[2], .25, .6)
    T = np.linspace(-.06, 1.06, 360); V, F = [], []; n = 10; w = .50
    for i, t in enumerate(T):
        a, b = Vector(camino(z, t - .002)), Vector(camino(z, t + .002)); d = (b - a).normalized(); q = Vector((-d.y, d.x)); p = Vector(camino(z, t)); k = w * (1 + .06 * noise.noise(Vector((t * 40, z, 0))))
        for j in range(n + 1): u = j / n * 2 - 1; V.append((p.x + q.x * u * k, p.y + q.y * u * k, .085 * (1 - abs(u) ** 5) - .01))
    for i in range(len(T) - 1):
        for j in range(n): a = i * (n + 1) + j; F.append((a + 1, a, a + n + 1, a + n + 2))
    mesh('senda', V, F, m); s = Mat('bordillo', c[1], .8); s.set('Base Color', rnd_ramp(s, [(.0, c[0]), (.6, c[1]), (1., '#fff4e0' if z < 6 or 7 < z < 11 else '#d8b8c8')])); s.bump(s.noise(8, 5), .3, .02); r = proto(rock('piedra', .1, s, 2)); r.location.z = -60; rn = random.Random(z)
    for i in range(330):
        t = -.05 + 1.1 * i / 330; a, b = Vector(camino(z, t - .002)), Vector(camino(z, t + .002)); d = (b - a).normalized(); q = Vector((-d.y, d.x)); p = Vector(camino(z, t))
        for sg in (-1, 1): k = rn.uniform(.8, 1.25); link(r, (p.x + q.x * sg * (w + .03), p.y + q.y * sg * (w + .03), .03), (rn.uniform(0, 6),) * 3, k)


class Mapa:
    def __init__(s, z):
        s.z = z; s.md = ZON[z]; s.t = Town(s.md); _, s.k = suelo(z); senda(z); s.oc = []; s.rn = random.Random(z * 7); s.xs = (-5.6, 5.6)
    def dist(s, x, y): return s.k.find((x, y, 0))[2]
    def pon(s, g, x, t, k, r=.9, rot=0.):
        """Coloca un grupo en fracción de pantalla (x, t) y reserva su sitio."""
        x0, y0 = pt(x, t); k *= 1.28; r *= 1.12; sg = 1 if x > curva(s.z, t) else -1; p = [x0, y0]
        for _ in range(40):                      # si pisa el camino se aparta
            if s.dist(*p) > .60 + r * .74: break
            p[0] += sg * .06
        g.location = (p[0], p[1], 0); g.scale = (k,) * 3; g.rotation_euler.z += rot; s.oc.append((p[0], p[1], r)); return g
    def libre(s, x, y, r, m=.62): return s.dist(x, y) > m + r and all(math.hypot(x - a, y - b) > r + c for a, b, c in s.oc)
    def reparte(s, n, r, fn, m=.62, guarda=True, xs=None):
        q = 0; xs = xs or s.xs
        for _ in range(n * 30):
            x, y = s.rn.uniform(*xs), s.rn.uniform(-1.6, S_ / SP + 1.2)
            if s.libre(x, y, r, m):
                fn(x, y); q += 1
                if guarda: s.oc.append((x, y, r))
                if q >= n: break
    def casa(s, x, t, k=.36, **o):
        a = dict(w=2.6, h=3.6, d=2.6, base='azul', sh='verde', roof=.9, cols=2, floors=2)
        a.update(o); g = s.t.house(0, 0, **a)
        if s.z in (2, 5, 7): import escenas; c = escenas.chimenea(s.t, .62, .55, a['h'] + .62); c.parent = g
        return s.pon(g, x, t, k, 1.0 * k / .36, s.rn.uniform(-.35, .35))
    def arbol(s, x, y, k=.42, **o): a = dict(h=1.2, r=.75, fruit=True, pot=False, n=420); a.update(o); g = s.t.tree(0, 0, **a); g.location = (x, y, 0); g.scale = (k,) * 3; return g
    def matas(s, n=900, cols=('#3f8f34', '#6cb648', '#a4d060'), flor=('#ff5a8a', '#ffd23f', '#ffffff')):
        m = Mat('hierba', cols[1], .6, sss=.1, ssss=.02); m.set('Base Color', rnd_ramp(m, [(.0, cols[0]), (.5, cols[1]), (1., cols[2])])); m.trasluz(.3); P = []; rn = random.Random(5)
        for i in range(9): a = rn.uniform(0, TAU); l = rn.uniform(.6, 1.); P.append(tube('h', [(0, 0, 0), (math.cos(a) * .25 * l, math.sin(a) * .25 * l, .5 * l), (math.cos(a) * .55 * l, math.sin(a) * .55 * l, .8 * l)], .08, m, 3, [1, .8, .1]))
        g = join('mata', P); g.location.z = -60; F = []
        for c in flor: q = Mat('flor' + c, c, .5, sss=.2, ssss=.02); y = Mat('boton', '#ffb52e', .5); o = join('flor', [ball('p', (math.cos(a) * .5, math.sin(a) * .5, .75), (.40, .30, .10), q, 2, (0, 0, a)) for a in np.linspace(0, TAU, 5, endpoint=False)] + [ball('b', (0, 0, .82), (.26, .26, .14), y, 2)]); o.location.z = -60; F.append(o)
        s.reparte(n, .02, lambda x, y: link(g, (x, y, 0), (0, 0, s.rn.uniform(0, 6)), s.rn.uniform(.16, .30)), .54, False)
        s.reparte(n // 4, .02, lambda x, y: link(s.rn.choice(F), (x, y, 0), (0, 0, s.rn.uniform(0, 6)), s.rn.uniform(.13, .21)), .56, False)
    def rocas(s, n, c=('#a89a8a', '#d8ccb8')):
        m = Mat('roca', c[0], .8); m.set('Base Color', m.ramp(m.noise(3, 6), [(.3, c[0]), (.7, c[1])])); m.mugre('#4a4058', .1, .6); m.bump(m.noise(6, 7, .7), .55, .05); m.rug(m.noise(5, 5), .5, .9); r = [proto(rock('roca%d' % i, 1, m, i, 3)) for i in range(3)]
        for q in r: q.location.z = -60
        s.reparte(n, .22, lambda x, y: link(s.rn.choice(r), (x, y, .02), (s.rn.uniform(0, .4), 0, s.rn.uniform(0, 6)), s.rn.uniform(.12, .32)))
    def agua(s, bl, prof='#0f8fc8', clara='#4fe0e8'):
        """Charcos o calas: lista de (x, t, rx, ry) unidos en una sola silueta con espuma."""
        m = Mat('agua', prof, .06, coat=1., coatr=.0, sss=.1, ssss=.1); m.set('Base Color', m.ramp(m.noise(1.3, 5, .6), [(.35, prof), (.6, clara), (.8, '#b8fff4')])); m.bump(m.math('ADD', m.noise(3.4, 6, .6, stretch=(1, 2.2, 1)), m.math('MULTIPLY', m.noise(11, 4, .6, stretch=(1, 2, 1)), .3)), .4, .06); e = Mat('espuma', '#f4fffb', .6)
        for i, (x, t, rx, ry) in enumerate(bl):
            c = pt(x, t); q = lambda k, d: [(c[0] + math.cos(a) * rx * k * (1 + .12 * noise.noise(Vector((math.cos(a) * 1.6, math.sin(a) * 1.6, i * 3 + d)))), c[1] + math.sin(a) * ry * k * (1 + .12 * noise.noise(Vector((math.cos(a) * 1.6, math.sin(a) * 1.6, i * 3 + d))))) for a in np.linspace(0, TAU, 90, endpoint=False)]
            for k, z, mm in ((1.07, .10, e), (1., .125, m)): O = q(k, 0); o = mesh('agua', [(*p, z) for p in O] + [(*c, z)], [(j, (j + 1) % 90, 90) for j in range(90)], mm, False)
            for u in np.linspace(0, 1, 7): s.oc.append((c[0] + (u - .5) * 1.4 * rx, c[1], ry * .92))


# ---------------------------------------------------------------- piezas
def rayada(r, h, z0, c1, c2, n=12, fal=.22):
    """Techo de carpa a rayas, con faldón."""
    P = []; V = {0: [], 1: []}; F = {0: [], 1: []}; q = 8
    for i in range(n):
        k = i % 2; b = len(V[k])
        for j in range(q + 1):
            u = j / q; rr = .04 + r * (u ** 1.25); z = z0 + h * (1 - u) ** 1.35
            for f in np.linspace(0, 1, 5): a = (i + f) * TAU / n; V[k].append((math.sin(a) * rr, -math.cos(a) * rr, z))
        for f in np.linspace(0, 1, 5): a = (i + f) * TAU / n; V[k].append((math.sin(a) * r * 1.02, -math.cos(a) * r * 1.02, z0 - fal * (.55 + .45 * math.sin(f * math.pi))))
        for j in range(q + 1):
            for f in range(4): a = b + j * 5 + f; F[k].append((a, a + 1, a + 6, a + 5))
    return [mesh('lona', V[k], F[k], m) for k, m in ((0, c1), (1, c2))]


def carpita(t, c='rojo', r=1.5, h=1.5, z=1.5):
    P = rayada(r, h, z, t.lona[c], t.lona['blanco']); P.append(lathe('pared', [(r * .92, 0), (r * .92, z)], t.lona['blanco'], 48, 0)); P += [tube('raya', [(math.sin(a) * r * .93, -math.cos(a) * r * .93, 0), (math.sin(a) * r * .93, -math.cos(a) * r * .93, z)], .10, t.lona[c], 4) for a in np.linspace(0, TAU, 14, endpoint=False)]
    P += [plate('puerta', [(-.36, 0), (.36, 0), (.30, .9), (0, 1.15), (-.30, .9)], .1, Mat('hueco', '#4a1030', .9), .01, 2, -r * .96), tube('mastil', [(0, 0, z + h - .1), (0, 0, z + h + .7)], .04, t.wood, 4), mesh('banderola', [(0, 0, z + h + .68), (.6, -.05, z + h + .5), (0, 0, z + h + .30)], [(0, 1, 2)], t.lona['ocre'], False)]
    return group('carpa', P)


def fuente(t):
    w = Mat('aguaf', '#3fc8e8', .05, coat=1.); P = [lathe('vaso', [(.0, .0), (1.0, 0), (1.05, .10), (1.0, .42), (1.08, .46), (1.08, .52), (.92, .52), (.90, .34), (.0, .34)], t.stone, 8, 0, smooth=False), lathe('agua', [(.0, .43), (.91, .43)], w, 48, 0), lathe('pie', [(.18, .3), (.12, .7), (.16, 1.0), (.55, 1.12), (.58, 1.2), (.0, 1.16)], t.stone, 40, 60), lathe('agua2', [(.0, 1.21), (.50, 1.20)], w, 40, 0), ball('bola', (0, 0, 1.42), .14, t.paint['ocre'], 3)]
    for a in np.linspace(0, TAU, 8, endpoint=False): P.append(tube('chorro', [(math.cos(a) * .1, math.sin(a) * .1, 1.5), (math.cos(a) * .42, math.sin(a) * .42, 1.65), (math.cos(a) * .75, math.sin(a) * .75, .5)], .03, w, 6))
    return group('fuente', P)


def barca(t, c='rojo', vela=True):
    V, F = [], []; n, q = 24, 10
    for i in range(n + 1):
        u = i / n * 2 - 1; b = .42 * (1 - abs(u) ** 2.6); sh = .42 + .22 * u * u
        for j in range(q + 1): a = math.pi * j / q; V.append((math.cos(a) * b, u * 1.15, sh - math.sin(a) * (.44) * (1 - abs(u) ** 5)))
    for i in range(n):
        for j in range(q): a = i * (q + 1) + j; F.append((a, a + 1, a + q + 2, a + q + 1))
    o = mesh('casco', V, F, t.paint[c]); mod(o, 'SOLIDIFY', thickness=.05); P = [o, tube('borda', [(math.cos(0) * .42 * (1 - abs(u) ** 2.6), u * 1.15, .42 + .22 * u * u) for u in np.linspace(-1, 1, 16)] + [(-.42 * (1 - abs(u) ** 2.6), u * 1.15, .42 + .22 * u * u) for u in np.linspace(1, -1, 16)], .035, t.paint['blanco'], 3)] + [box('banco', (0, y, .36), (.62, .16, .04), t.wood, .01) for y in (-.35, .35)]
    if vela: P += [tube('mastil', [(0, .05, .1), (0, .05, 2.1)], .035, t.wood, 4)]; v = mesh('vela', [(0, .05, 2.05), (0, .05, .62), (.95, -.35, .66)], [(0, 1, 2)], t.lona['blanco'], False); mod(v, 'SOLIDIFY', thickness=.02); P.append(v)
    return group('barca', P)


def sombrilla(t, c):
    P = rayada(.95, .42, 1.25, t.lona[c], t.lona['blanco'], 10, .10) + [tube('palo', [(0, 0, 0), (0, 0, 1.7)], .03, t.paint['blanco'], 4)]; h = box('toalla', (.75, -.35, .03), (.55, 1.1, .03), t.paint['turq' if c == 'rojo' else 'ocre'], .01); P.append(h); g = group('sombrilla', P); return g


def faro(t):
    P = [lathe('torre', [(.62, 0), (.40, 3.1), (.0, 3.1)], t.cal, 48, 0)] + [lathe('banda', [(r0 + .012, a), (r1 + .012, b)], t.paint['rojo'], 48, 0) for a, b, r0, r1 in ((.35, .95, .595, .553), (1.6, 2.2, .506, .464))]; gl = Mat('luz', '#fff0b0', .1, coat=1.); gl.set('Emission Color', '#ffd45a'); gl.set('Emission Strength', 3.)
    return group('faro', P + [lathe('balcon', [(.0, 3.1), (.56, 3.1), (.56, 3.2), (.0, 3.2)], t.paint['blanco'], 48, 0), lathe('luz', [(.27, 3.2), (.27, 3.62)], gl, 24, 0), lathe('gorro', [(.36, 3.62), (.30, 3.72), (.0, 4.0)], t.paint['rojo'], 32, 0), ball('bola', (0, 0, 4.03), .06, t.paint['ocre'], 2), box('puerta', (0, -.60, .32), (.3, .1, .64), t.paint['azul'], .02)])


def pino(m, w):
    P = [tube('tronco', [(0, 0, 0), (0, 0, .7)], .12, w, 4)]
    for i, (r, z, h) in enumerate(((.78, .35, .85), (.62, .85, .80), (.45, 1.32, .75), (.27, 1.78, .62))): P.append(lathe('rama', [(.0, z + .06), (r * .8, z), (r, z + .02), (r * .55, z + h * .45), (.03, z + h)], m, 40, 40, lambda a, v, q, zz, r=r, i=i: (q * (1 + .10 * math.cos(9 * a + i)), zz - .09 * (q / r) ** 2 * abs(math.cos(4.5 * a + i)))))
    return join('pino', P)


def castillo(t):
    P = []; b = lambda x, y, w, d, h: [box('m', (x, y, h / 2), (w, d, h), t.stone, .03, 2)] + [box('almena', (x + (i / 3 - .5) * (w - .2), y + sg * (d / 2 - .08), h + .10), (.2, .16, .24), t.stone, .015, 1) for i in range(4) for sg in (-1, 1)]
    P += b(0, 0, 3.0, 1.8, 1.7) + b(0, .4, 1.3, 1.2, 3.0)
    for x, y in ((-1.5, -.9), (1.5, -.9), (-1.5, .9), (1.5, .9)): P += [lathe('torre', [(.46, 0), (.42, 2.3), (.52, 2.4), (.52, 2.62), (.0, 2.62)], t.stone, 32, 0), lathe('capirote', [(.58, 2.58), (.0, 3.55)], t.paint['rojo'], 32, 0), tube('asta', [(0, 0, 3.5), (0, 0, 3.95)], .02, t.wood, 3), mesh('b', [(0, 0, 3.95), (.38, -.03, 3.84), (0, 0, 3.72)], [(0, 1, 2)], t.lona['ocre'], False)]; [setattr(o, 'location', Vector((x, y, 0))) for o in P[-4:]]
    P += [plate('puerta', [(-.32, 0), (.32, 0), (.32, .6)] + [(math.cos(a) * .32, .6 + math.sin(a) * .32) for a in np.linspace(.1, math.pi - .1, 10)] + [(-.32, .6)], .12, t.wood, .02, 2, -.92)] + [box('vent', (x, -.23 if z > 2 else -.92, z), (.16, .06, .36), t.glass, .01) for x, z in ((-.8, 1.0), (.8, 1.0), (-.28, 2.4), (.28, 2.4))]
    return group('castillo', P)


def noria(t):
    """Solo la peana y las patas de atrás: la rueda gira en el juego."""
    P = [tube('pata', [(0, .46, 2.55), (s * 1.1, .66, 0)], .075, t.paint['rojo'], 4) for s in (-1, 1)] + [box('peana', (0, 0, .06), (2.9, 1.7, .12), t.wood, .03), box('caseta', (1.0, -.62, .42), (.5, .4, .84), t.paint['azul'], .03), box('techo', (1.0, -.62, .88), (.66, .56, .08), t.paint['ocre'], .02)]
    return movil('rueda', group('noria', P), (0, 0, 2.55), 2.0)


def molino(t):
    P = [lathe('molino', [(.86, 0), (.80, 1.1), (.72, 2.3), (.76, 2.36), (.76, 2.46), (.70, 2.5)], t.cal, 40, 0), lathe('capirote', [(.86, 2.44), (.84, 2.52), (.45, 3.05), (.0, 3.35)], Mat('capirote', '#4a3040', .7), 40, 0), box('puerta', (0, -.84, .45), (.36, .10, .85), t.paint['azul'], .02), box('vent', (0, -.77, 1.6), (.2, .06, .26), t.paint['azul'], .02)]
    return movil('aspas', group('molino', P), (0, -1.0, 2.62), 1.7)


def farolillo(t, c):
    m = Mat('papel' + c, c, .55); m.set('Emission Color', c); q = m.node('LayerWeight', Blend=.5); m.set('Emission Strength', m.ramp(q.outputs['Facing'], [(.0, 4.2), (.55, 2.4), (1., 1.1)])); m.set('Roughness', .8); return proto(join('farolillo', [lathe('c', [(max(.05, .15 * math.cos(p) ** .86), .14 * math.sin(p)) for p in np.linspace(-1.3, 1.3, 16)], m, 20, 24), lathe('t', [(.0, .16), (.06, .16), (.06, .12)], t.paint['ocre'], 12, 0), lathe('t', [(.06, -.12), (.06, -.16), (.0, -.16)], t.paint['ocre'], 12, 0)]))


def poste(t, h=1.5):
    P = [tube('poste', [(0, 0, 0), (0, 0, h)], .035, t.wood, 4), ball('b', (0, 0, h), .06, t.paint['ocre'], 2)]; return join('poste', P)


def guirnalda(M, a, b, h=1.6, sag=.35, n=9, tipo='band'):
    """Cruza el camino: dos postes y banderines, bombillas o farolillos."""
    t = M.t; A, B = pt(*a), pt(*b)
    for p in (A, B): o = poste(t, h); o.location = (*p, 0); M.oc.append((*p, .12))
    A, B = Vector((*A, h)), Vector((*B, h)); q = lambda u: A.lerp(B, u) - Vector((0, 0, sag * math.sin(math.pi * u))); tube('cuerda', [q(u) for u in np.linspace(0, 1, 12)], .012, t.iron, 2); keys = ['rojo', 'ocre', 'azul', 'blanco', 'verde', 'vino']
    if tipo == 'farol' and not hasattr(M, 'fl'): M.fl = [farolillo(t, c) for c in ('#ff3a4a', '#ffc42e', '#3a78ff', '#ff5aa0', '#2ec870')]; [setattr(o, 'location', Vector((0, 0, -60))) for o in M.fl]
    for i in range(n):
        p = q((i + .5) / n)
        if tipo == 'band': o = mesh('banderin', [(-.13, 0, 0), (.13, 0, 0), (0, -.05, -.32)], [(0, 1, 2)], t.lona[keys[i % 6]], False); o.location = p; o.rotation_euler = (-.35, 0, R.uniform(-.2, .2))
        elif tipo == 'luz': link(t.blub, p - Vector((0, 0, .05)), (0, 0, 0), 1.3)
        else: link(M.fl[i % 5], p - Vector((0, 0, .16)), (0, 0, 0), 1.)


# ---------------------------------------------------------------- los seis pueblos
def z1(M):          # La plaza
    t = M.t; M.pon(fuente(t), .20, .13, .62, .75); M.casa(.16, .27, .40, base='azul', sh='azul', dcol='azul'); M.casa(.42, .06, .30, base='ocre', sh='verde', floors=1, h=2.2) if M.libre(*pt(.42, .06), .6) else 0
    M.casa(.84, .40, .42, base='vino', sh='verde', dcol='verde'); M.casa(.90, .30, .34, base='turq', sh='azul', floors=1, h=2.1, dcol='rojo'); M.pon(t.tower(0, 0), .16, .62, .36, .8); M.casa(.13, .74, .36, base='ocre', sh='rojo', dcol='rojo'); M.casa(.85, .84, .42, base='azul', sh='azul'); M.casa(.88, .95, .36, base='rojo', sh='verde', floors=1, h=2.2); M.pon(t.stall(0, 0, 0, 'rojo'), .80, .53, .40, .7); M.pon(t.stall(0, 0, 0, 'azul', goods='rojo'), .30, .50, .38, .65)
    guirnalda(M, (.52, .20), (.92, .22)); guirnalda(M, (.08, .44), (.48, .43), tipo='luz'); guirnalda(M, (.50, .70), (.94, .72)); M.reparte(9, .38, lambda x, y: M.arbol(x, y, .40, pot=True)); M.reparte(16, .14, lambda x, y: link(t.pot, (x, y, 0), (0, 0, x), 1.0)); M.matas(420, ('#7a8a34', '#a4b04a', '#c8c86a')); confetti(260, ((-5, 5), (0, S_ / SP)))
def z2(M):          # El huerto
    t = M.t; M.agua([(.14, .36, .85, .75), (.86, .66, .95, .8)], '#1f8fb0', '#5fd8d0'); M.casa(.17, .16, .44, base='ocre', sh='verde', dcol='verde', floors=1, h=2.3); M.casa(.86, .42, .42, base='azul', sh='azul'); M.casa(.14, .66, .40, base='turq', sh='rojo', floors=1, h=2.3); M.pon(t.stall(0, 0, 0, 'verde'), .82, .90, .46, .75); M.pon(t.stall(0, 0, 0, 'rojo'), .36, .57, .38, .6)
    for i in range(4):
        for j in range(3): x, y = pt(.78 + j * .10, .27 + i * .028); (M.arbol(x, y, .40, n=340), M.oc.append((x, y, .4))) if M.libre(x, y, .30) else 0
    M.reparte(26, .36, lambda x, y: M.arbol(x, y, M.rn.uniform(.38, .5), n=340)); guirnalda(M, (.50, .20), (.95, .19), tipo='band'); guirnalda(M, (.08, .87), (.44, .86), tipo='luz'); M.rocas(12); M.matas(1500)
def z3(M):          # El puerto
    t = M.t; M.agua([(.02, .16, 2.6, 2.3), (.99, .39, 2.5, 2.5), (.0, .64, 2.5, 2.6), (1.0, .88, 2.6, 2.3)]); ar = [(.13, .19, 'rojo', .7), (.10, .10, 'azul', 1.2), (.88, .42, 'verde', -.5), (.91, .33, 'ocre', -1.), (.12, .67, 'azul', .5), (.09, .575, 'rojo', 1.3), (.89, .91, 'ocre', -.7)]
    for x, u, c, r in ar: g = movil('corte', barca(t, c, c != 'verde'), (0, 0, .3), m='barca'); g.rotation_euler.z = r; p = pt(x, u); g.location = (*p, .02); g.scale = (.46,) * 3
    M.pon(faro(t), .80, .20, .50, .6); M.casa(.86, .06, .36, base='azul', sh='azul'); M.casa(.17, .36, .40, base='turq', sh='azul', dcol='azul'); M.casa(.13, .455, .34, base='rojo', sh='verde', floors=1, h=2.2); M.casa(.86, .60, .40, base='azul', sh='rojo'); M.casa(.80, .70, .34, base='ocre', sh='azul', floors=1, h=2.2); M.casa(.15, .87, .40, base='vino', sh='azul'); M.pon(t.stall(0, 0, 0, 'azul'), .36, .77, .36, .6)
    cs = ['rojo', 'azul', 'ocre', 'verde', 'vino']; M.reparte(9, .42, lambda x, y: (lambda g: (setattr(g, 'location', Vector((x, y, 0))), setattr(g, 'scale', (.42,) * 3), setattr(g.rotation_euler, 'z', M.rn.uniform(-.6, .6))))(sombrilla(t, M.rn.choice(cs))))
    guirnalda(M, (.40, .285), (.05, .29), tipo='luz'); guirnalda(M, (.55, .52), (.93, .505)); pal = Mat('palma', '#3a9a4a', .45, sss=.1, ssss=.02)
    def palmera(x, y):
        P = [tube('t', [(0, 0, 0), (.10, 0, .8), (.05, 0, 1.6), (.16, 0, 2.2)], .10, t.wood, 6, [1.3, .9, .8, .7])]
        for a in np.linspace(0, TAU, 9, endpoint=False):
            for u in range(2): k = 1 - u * .3; q = [(.16 + math.cos(a + u * .35) * r * k, math.sin(a + u * .35) * r * k, 2.2 + z_ + u * .15) for r, z_ in ((0, 0), (.5, .28), (.95, .10), (1.25, -.35))]; o = tube('hoja', q, .12, pal, 6, [.5, 1.2, .9, .05]); o.scale = (1, 1, 1); P.append(o)
        g = group('palmera', P); g.location = (x, y, 0); g.scale = (.46,) * 3; g.rotation_euler.z = M.rn.uniform(0, 6)
    M.mas = palmera; M.reparte(11, .34, palmera); M.rocas(14, ('#b8987a', '#e8d4b0')); M.matas(260, ('#8a9a4a', '#b8b860', '#d8cc80'))
def z4(M):          # Los molinos
    t = M.t
    for x, u, k in ((.16, .15, .52), (.86, .36, .56), (.14, .60, .54), (.60, .515, .36), (.86, .88, .54), (.18, .945, .40)): M.pon(molino(t), x, u, k, .8 * k / .5, M.rn.uniform(-.3, .3)) if M.libre(*pt(x, u), .3) else 0
    M.casa(.84, .22, .36, base='rojo', sh='verde', floors=1, h=2.2); M.casa(.14, .32, .38, base='azul', sh='azul'); M.casa(.86, .55, .36, base='ocre', sh='rojo', floors=1, h=2.2); M.casa(.13, .75, .36, base='azul', sh='verde'); pj = Mat('paja', '#f2c24a', .8, sheen=.3); w = pj.node('TexWave', wave_type='RINGS', rings_direction='X'); pj.l.new(pj.coord('Object'), w.inputs['Vector']); w.inputs['Scale'].default_value = 3; pj.set('Base Color', pj.ramp(w.outputs[1], [(.2, '#c8902c'), (.7, '#ffdc78')]))
    def bala(x, y): o = lathe('bala', [(.0, -.4), (.42, -.4), (.45, -.35), (.45, .35), (.42, .4), (.0, .4)], pj, 40, 0); o.rotation_euler = (0, math.pi / 2, M.rn.uniform(-.7, .7)); o.location = (x, y, .24); o.scale = (.55,) * 3
    M.reparte(9, .32, bala); vd = Mat('vid', '#6f9a34', .6); vd.set('Base Color', rnd_ramp(vd, [(.0, '#4f8a2c'), (.6, '#8ab044'), (1., '#c8a83c')])); ol = ball('olivo', (0, 0, -60), 1, vd, 3); displace(ol, lambda v: .26 * noise.noise(v * 2.3)); ol = proto(ol); M.mas = lambda x, y: link(ol, (x, y, .22), (0, 0, M.rn.uniform(0, 6)), M.rn.uniform(.25, .36))
    for cx, cu in ((.78, .12), (.22, .47), (.80, .72)):
        for i in range(5):
            for j in range(6): x, y = pt(cx + (j - 2.5) * .052, cu + (i - 2) * .021); link(ol, (x, y, .13), (0, 0, M.rn.uniform(0, 6)), (.20, .17, .20)) if M.dist(x, y) > .8 and M.libre(x, y, .05) else 0
        M.oc.append((*pt(cx, cu), .7))
    M.reparte(30, .26, lambda x, y: link(ol, (x, y, .22), (0, 0, M.rn.uniform(0, 6)), M.rn.uniform(.25, .36))); guirnalda(M, (.52, .285), (.93, .30)); guirnalda(M, (.06, .84), (.46, .83), tipo='luz'); M.rocas(16, ('#b8845a', '#e8c090')); M.matas(1000, ('#b8822c', '#e0b048', '#ffe08a'), ('#f0243c', '#ff5a3a', '#ffffff'))
def z5(M):          # La sierra
    t = M.t; pm = Mat('pino', '#1f6a4a', .7); pm.set('Base Color', rnd_ramp(pm, [(.0, '#175a40'), (.5, '#2a7f52'), (1., '#58a860')])); pm.bump(pm.noise(9, 5), .5, .04); p = pino(pm, t.wood); p.location.z = -60; M.pon(castillo(t), .17, .14, .52, 1.1); M.casa(.86, .38, .40, base='vino', sh='verde', dcol='verde'); M.casa(.13, .43, .36, base='azul', sh='azul', floors=1, h=2.2); M.casa(.14, .62, .40, base='turq', sh='rojo', dcol='rojo'); M.casa(.86, .64, .36, base='ocre', sh='verde', floors=1, h=2.2); M.casa(.86, .90, .40, base='rojo', sh='azul')
    M.agua([(.84, .25, 1.05, .8), (.18, .80, 1.1, .8)], '#1f6fc0', '#5fc0f0'); nv = Mat('nieve', '#ffffff', .6, sss=.3, ssss=.05); rc = Mat('pena', '#8a8a98', .8); ge = rc.node('NewGeometry'); sp = rc.node('SeparateXYZ'); rc.l.new(ge.outputs['Normal'], sp.inputs[0]); rc.set('Base Color', rc.mix(rc.ramp(sp.outputs[2], [(.52, 0.), (.66, 1.)]), rc.ramp(rc.noise(3, 6), [(.3, '#6a6a80'), (.7, '#a8a4b0')]), '#ffffff'))
    def pena(x, y): o = ball('pena', (x, y, .1), 1, rc, 4); displace(o, lambda v: .30 * noise.fractal(v * 1.7 + Vector((x, y, 0)), 1., 2., 4)); o.scale = (.62, .52, M.rn.uniform(.8, 1.25)); o.rotation_euler.z = M.rn.uniform(0, 6)
    M.pena = pena; M.mas = lambda x, y: link(p, (x, y, 0), (0, 0, M.rn.uniform(0, 6)), M.rn.uniform(.42, .66))
    M.reparte(9, .62, pena); M.reparte(64, .22, lambda x, y: link(p, (x, y, 0), (0, 0, M.rn.uniform(0, 6)), M.rn.uniform(.42, .66)), .60); guirnalda(M, (.50, .20), (.70, .165), tipo='band', n=5); guirnalda(M, (.07, .53), (.46, .51), tipo='luz'); guirnalda(M, (.52, .75), (.94, .76)); M.rocas(18, ('#7a7a8a', '#b0acb8')); M.matas(1100, ('#2f7a4a', '#58a058', '#94c870'))
def z6(M):          # La gran feria
    t = M.t; M.pon(noria(t), .17, .145, .56, 1.2, -.1); M.pon(carpita(t, 'rojo'), .85, .385, .54, .95); M.pon(carpita(t, 'azul'), .14, .40, .44, .8); M.pon(carpita(t, 'vino'), .14, .64, .54, .95); M.pon(t.stall(0, 0, 0, 'rojo'), .84, .22, .46, .75); M.pon(t.stall(0, 0, 0, 'azul', goods='rojo'), .84, .60, .46, .75); M.pon(t.stall(0, 0, 0, 'verde'), .15, .27, .40, .65); M.pon(carpita(t, 'verde'), .86, .72, .42, .75); M.pon(carpita(t, 'ocre'), .85, .89, .58, 1.); M.pon(noria(t), .16, .86, .46, 1.0, .15); M.pon(t.stall(0, 0, 0, 'rojo'), .38, .52, .36, .6)
    for a, b, k in (((.50, .19), (.95, .13), 'farol'), ((.05, .335), (.48, .32), 'luz'), ((.52, .47), (.95, .485), 'farol'), ((.05, .545), (.46, .57), 'farol'), ((.50, .665), (.95, .66), 'luz'), ((.06, .76), (.46, .77), 'farol'), ((.55, .98), (.95, .97), 'farol')): guirnalda(M, a, b, 1.7, .32, 9, k)
    M.reparte(10, .36, lambda x, y: M.arbol(x, y, .42, fruit=False)); M.reparte(16, .14, lambda x, y: (link(poste(t, .9), (x, y, 0)), link(t.blub, (x, y, .95), (0, 0, 0), 2.2))); M.matas(520, ('#3a3a80', '#5a5aa8', '#8a78c8'), ('#ff7ab0', '#ffd23f', '#9af0ff')); confetti(700, ((-5, 5), (0, S_ / SP)))
    for i in range(9): x, y = camino(6, i / 8); area((x, y, 3.2), (x, y, 0), 1.6, 26, '#ffb45a')

def z7(M):          # El pueblo nevado
    import escenas; t = M.t; pm = Mat('pino', '#1f6a4a', .7); pm.set('Base Color', rnd_ramp(pm, [(.0, '#175a40'), (.5, '#2a7f52'), (1., '#4c9c5c')])); pm.bump(pm.noise(9, 5), .5, .04); [escenas.nevar(m, *((.55, .78) if m is not pm else (.42, .74))) for m in (pm, t.teja, t.wood, t.stone, t.leaf, t.clay, *t.paint.values(), *t.lona.values())]; p = pino(pm, t.wood); p.location.z = -60; M.mas = lambda x, y: link(p, (x, y, 0), (0, 0, M.rn.uniform(0, 6)), M.rn.uniform(.42, .66))
    M.agua([(.80, .16, 1.35, 1.0), (.17, .66, 1.25, 1.0)], '#9fd0f4', '#e4f6ff'); M.pon(t.tower(0, 0), .16, .13, .38, .8); M.casa(.13, .30, .42, base='rojo', sh='verde', dcol='rojo'); M.casa(.86, .37, .42, base='azul', sh='azul', dcol='azul'); M.casa(.84, .60, .38, base='vino', sh='verde', floors=1, h=2.2); M.casa(.14, .50, .36, base='ocre', sh='rojo', floors=1, h=2.2); M.casa(.15, .86, .40, base='turq', sh='azul'); M.casa(.86, .90, .40, base='rojo', sh='rojo'); M.pon(t.stall(0, 0, 0, 'rojo', goods='rojo'), .82, .485, .40, .7)
    for x, u, r in ((.40, .245, .2), (.66, .455, -.3), (.36, .74, .3), (.70, .78, -.2)): M.pon(escenas.monigote(t), x, u, .30, .34, r)
    for x, u in ((.10, .22), (.60, .10), (.40, .42), (.92, .70), (.34, .93)): M.pon(escenas.farola(t, 2.4), x, u, .34, .16)
    M.reparte(80, .22, lambda x, y: link(p, (x, y, 0), (0, 0, M.rn.uniform(0, 6)), M.rn.uniform(.42, .66)), .60); guirnalda(M, (.50, .20), (.70, .215), tipo='band', n=5); guirnalda(M, (.07, .40), (.46, .385), tipo='luz'); guirnalda(M, (.52, .69), (.94, .685), tipo='band'); guirnalda(M, (.06, .965), (.46, .97), tipo='luz'); M.rocas(16, ('#c8d0e4', '#ffffff')); n = Mat('nieveb', '#ffffff', .7, sss=.3, ssss=.05); b = proto(ball('bola', (0, 0, -60), 1, n, 2)); M.reparte(420, .05, lambda x, y: link(b, (x, y, .0), (0, 0, 0), (lambda k: (k, k, k * .6))(M.rn.uniform(.05, .16))), .58, False)


# ---------------------------------------------------------------- Ronda y Sevilla: sus monumentos están en andalucia.py
def rio(M, tc, ancho, prof, clara, seed):
    """Un río que cruza todo el mapa a la altura tc (también los lados de las pantallas anchas). Devuelve las dos orillas."""
    m = Mat('rio%d' % seed, prof, .06, coat=1.); m.set('Base Color', m.ramp(m.noise(1.1, 5, .6, stretch=(.5, 2, 1)), [(.35, prof), (.6, clara), (.82, '#c8f4f0')])); m.bump(m.noise(3.4, 6, .6, stretch=(1, 2.6, 1)), .35, .05)
    yc = tc * S_ / SP; X = np.linspace(-9, 9, 140)
    borde = lambda x, q: yc + q * ancho / 2 + .22 * noise.noise(Vector((x * .5, q * 3., seed))) + .25 * math.sin(x * .45 + seed)
    V = [(x, borde(x, q), .045) for q in (-1, 1) for x in X]; n = len(X)
    mesh('rio', V, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], m, False)
    for x in X[::3]:
        for q in (-.3, .3): M.oc.append((x, yc + q * ancho + .25 * math.sin(x * .45 + seed), ancho * .42))
    return borde


def pasarela(M, t0, t1, piedra, pretil, faroles=True):
    """El tramo del camino que pasa por encima del río: tablero, pretiles y bolas en los extremos."""
    T = np.linspace(t0, t1, 40); w = .56; lados_ = {-1: [], 1: []}
    for t in T:
        a, b = Vector(camino(M.z, t - .002)), Vector(camino(M.z, t + .002)); d = (b - a).normalized(); q = Vector((-d.y, d.x)); p = Vector(camino(M.z, t))
        for sg in (-1, 1): lados_[sg].append((p.x + q.x * sg * w, p.y + q.y * sg * w))
    V = [(*p, .12) for sg in (-1, 1) for p in lados_[sg]]; n = len(T); mesh('tablero', V, [(i + 1, i, n + i, n + i + 1) for i in range(n - 1)], piedra, False)
    for sg in (-1, 1):
        tube('faja', [(*p, .06) for p in lados_[sg]], .09, pretil, 4); tube('pretil', [(*p, .34) for p in lados_[sg]], .055, pretil, 4)
        for i, p in enumerate(lados_[sg][::4]):
            tube('pilarete', [(*p, .05), (*p, .36)], .05, pretil, 4)
        for p in (lados_[sg][0], lados_[sg][-1]): box('machon', (*p, .28), (.22, .22, .5), pretil, .04); ball('copete', (*p, .60), .11, M.t.bulb if faroles else pretil, 3)


def orillas(M, borde, mata, n, tam, seed, z=.04):
    rn = random.Random(seed)
    for i in range(n):
        x = -8.8 + 17.6 * i / n + rn.uniform(-.1, .1); q = -1 if i % 2 else 1; y = borde(x, q) + q * rn.uniform(-.05, .14)
        if M.dist(x, y) > .72: k = rn.uniform(*tam); link(mata[i % len(mata)], (x, y, z), (rn.uniform(0, .5), rn.uniform(0, .5), rn.uniform(0, 6)), k)


def aparte(fn, *a):
    """Recoge en un grupo todo lo que construye fn."""
    antes = set(bpy.context.scene.collection.objects); fn(*a); return group('pieza', [o for o in bpy.context.scene.collection.objects if o not in antes and not o.parent])


def cal_(M, x, t, k=.36, **o):
    a = dict(base='blanco', sh=None, dcol='verde'); a.update(o); return M.casa(x, t, k, **a)


def z8(M):          # Ronda: el Tajo, el Puente Nuevo, la plaza de toros, la Puerta de Almocábar y el pueblo blanco
    import andalucia as A, escenas; A.rapido(); t = M.t; rn = M.rn; R_ = 0
    borde = rio(M, .52, 1.9, '#0e6a80', '#2fb4b8', 8)
    pasarela(M, .455, .585, A.sillar('tab_r', ('#d0a470', '#e0b884', '#ecc894'), '#8c6440', .34, .2), A.sillar('pre_r', ('#dcb888', '#ecd0a0', '#f4dcb4'), '#9a7450', .3, .16))
    roca = A.roca_tajo('tajo_m'); peñas = [proto(rock('pena%d' % i, 1, roca, i, 3)) for i in range(3)]
    for q in peñas: q.location.z = -60
    orillas(M, borde, peñas, 170, (.24, .50), 81, .02); orillas(M, borde, peñas, 90, (.14, .26), 82, .2)
    g = A.puente_nuevo(t, 7.6, 6.2, 1.0); g.location = (*pt(.17, .535), 0); g.scale = (.40,) * 3; M.oc.append((*pt(.17, .535), 1.6))
    A.cascada(pt(.17, .535)[0], pt(.17, .535)[1] - .34, .85, .12, .34)
    M.pon(A.plaza_toros(t, 2.6, 2.0), .19, .15, .42, 1.35, .15)
    M.pon(A.almocabar(t), .80, .87, .50, 1.05)
    ig = aparte(lambda: (A.blanca(t, 0, 0, 0, 1.2, 3.2, 1.0, 0, floors=3, cols=1), A.blanca(t, 1.5, .1, 0, 1.9, 1.7, 1.0, 0, cols=3), lathe('chapitel', [(.95, 3.2), (.0, 4.4)], t.teja, 4, 0, smooth=False))); M.pon(ig, .14, .66, .44, .9)
    for x, u, k, h in ((.84, .24, .36, 2.8), (.90, .31, .32, 2.1), (.13, .30, .34, 2.2), (.86, .42, .38, 2.6), (.63, .455, .30, 2.0), (.84, .60, .36, 2.2), (.92, .66, .34, 2.8), (.62, .59, .30, 2.0), (.14, .74, .36, 2.4), (.13, .93, .38, 2.8), (.62, .96, .32, 2.0), (.86, .08, .34, 2.2), (.40, .655, .32, 2.2)):
        if M.libre(*pt(x, u), .25): cal_(M, x, u, k, h=h, floors=1 if h < 2.4 else 2)
    for cx, cu in ((.82, .745), (.30, .885), (.84, .155)):              # olivares
        for i in range(3):
            for j in range(4):
                x, y = pt(cx + (j - 1.5) * .065, cu + (i - 1) * .022)
                if M.libre(x, y, .24): A.olivo(t, x, y, 0, .46, i * 4 + j); M.oc.append((x, y, .26))
    M.mas = lambda x, y: A.olivo(t, x, y, 0, rn.uniform(.40, .52), int(abs(x * 31 + y * 7)) % 9)
    M.reparte(16, .28, M.mas); guirnalda(M, (.50, .20), (.93, .195)); guirnalda(M, (.52, .70), (.30, .705), tipo='luz', n=7); guirnalda(M, (.50, .93), (.86, .935)); M.rocas(14, ('#b8905c', '#e4c48c')); M.matas(1100, ('#7a8a34', '#a4b04a', '#c8c86a'), ('#ffffff', '#ffd23f', '#f0405a'))


def z9(M):          # Sevilla: el Guadalquivir y Triana, la Torre del Oro, la Giralda, las Setas, la Plaza de España, el tranvía y la feria
    import andalucia as A; A.rapido(); t = M.t; rn = M.rn
    borde = rio(M, .27, 2.1, '#147a7c', '#46b8a4', 9)
    pasarela(M, .205, .335, A.sillar('tab_s', ('#c8a884', '#d8bc98', '#e6ceac'), '#8c6c4c', .3, .2), Mat('hierro_m', '#2f6a5a', .4, metal=.4, coat=.4))
    piedra = A.sillar('muelle_m', ('#c8a078', '#d8b490', '#e4c6a4'), '#8a6648', .4, .2); X = np.linspace(-9, 9, 150)
    for q in (-1, 1): tube('muelle', [(x, borde(x, q), .05) for x in X if M.dist(x, borde(x, q)) > .6 and x < curva(M.z, .27) * W_ - W_ / 2], .13, piedra, 4); tube('muelle', [(x, borde(x, q), .05) for x in X if M.dist(x, borde(x, q)) > .6 and x > curva(M.z, .27) * W_ - W_ / 2], .13, piedra, 4)
    g = A.puente_triana(t, .42); g.location = (*pt(.875, .272), -.1); g.rotation_euler.z = -math.pi / 2 + .95; M.oc.append((*pt(.875, .272), 1.2))
    M.pon(A.torre_oro(t, 1.0), .85, .395, .54, .7)
    M.pon(A.giralda(t, 9.0), .15, .575, .44, .9); M.pon(A.catedral(t, 1.0), .34, .655, .34, .95) if M.libre(*pt(.34, .655), .4) else 0
    M.pon(A.setas(t, 1.0), .82, .49, .34, 1.1)
    lad = A.sillar('ladrillo_m', ('#c86a48', '#d47854', '#e08a64'), '#9a4a30', .24, .075, .9, .3); pi = A.pared('piedra_pm', '#f6e4c4', '#c8a880')
    pe = aparte(lambda: (A.arcada(t, -2.6, 2.6, 0, 8, lad, pi), A.torre_espana(t, -3.3, -.2, lad, pi), A.torre_espana(t, 3.3, -.2, lad, pi))); M.pon(pe, .73, .805, .42, 1.8)
    for x, u in ((.66, .755), (.82, .755)):
        if M.libre(*pt(x, u), .2): M.pon(t.tree(0, 0, 1.2, .55, True, False, 420), x, u, .30, .25)
    # la vía y el tranvía
    ri = Mat('rail', '#8a8690', .25, metal=1.)
    for dx in (-.14, .14): tube('rail', [(*((pt(x, u)[0], pt(x, u)[1] + dx)), .06) for x, u in zip(np.linspace(-.3, .40, 30), .085 + .018 * np.sin(np.linspace(0, 3, 30)))], .022, ri, 3)
    g = A.tranvia(t, 0, 0, 0, .62); g.location = (*pt(.19, .099), 0); g.rotation_euler.z = math.pi / 2 + .08; movil('corte', g, (0, 0, .8), m='tren', a=.13); M.oc += [(*pt(x, .095), .55) for x in (.02, .12, .22, .32)]
    for x, u, c in ((.85, .10, 'rojo'), (.84, .165, 'verde'), (.15, .415, 'rojo'), (.86, .655, 'verde'), (.13, .895, 'rojo')): M.pon(t.stall(0, 0, 0, c), x, u, .40, .65) if M.libre(*pt(x, u), .3) else 0
    for x, u, k, c in ((.16, .175, .38, 'ocre'), (.13, .365, .36, 'blanco'), (.14, .485, .36, 'vino'), (.86, .60, .36, 'rojo'), (.13, .745, .38, 'ocre'), (.16, .82, .34, 'azul'), (.60, .655, .30, 'blanco'), (.15, .94, .36, 'rojo'), (.88, .03, .34, 'ocre'), (.62, .165, .30, 'blanco')):
        if M.libre(*pt(x, u), .25): M.casa(x, u, k, base=c, sh='verde', dcol='verde', floors=1 if k < .35 else 2, h=2.2 if k < .35 else 3.2)
    for x, u in ((.40, .42), (.72, .42), (.36, .725), (.44, .14), (.45, .885), (.40, .80)):
        x_, y_ = pt(x, u)
        if M.libre(x_, y_, .2): A.farola_fernandina(t, x_, y_, .55); M.oc.append((x_, y_, .25))
    M.mas = lambda x, y: M.arbol(x, y, rn.uniform(.40, .50), n=340)
    M.reparte(34, .34, M.mas); guirnalda(M, (.50, .075), (.95, .07), tipo='luz'); guirnalda(M, (.08, .53), (.50, .535), tipo='farol'); guirnalda(M, (.62, .70), (.95, .71), tipo='farol'); M.matas(700, ('#6a8a30', '#90aa44', '#c0cc70'), ('#ffffff', '#ff7a1a', '#f0405a')); confetti(240, ((-5, 5), (0, S_ / SP)))


def luces_senda(M, w=24, c='#ffb45a'):
    """De noche, un charco de luz tibia cada poco, para que el camino se lea."""
    for i in range(9): x, y = camino(M.z, i / 8); area((x, y, 3.2), (x, y, 0), 1.6, w, c)


def z10(M):         # El carnaval: la catedral de la cúpula dorada junto al mar, las casas de cierros, el tablado, las caretas y los papelillos
    import andalucia as A, fiestas as F; A.rapido(); t = M.t; rn = M.rn; cv = [('#ffe08a', '#c89a40'), ('#ff9a8a', '#c85a50'), ('#9ad4f0', '#4a8ab0'), ('#fff6e6', '#d0b890'), ('#ffb8cc', '#c87a90'), ('#b8e8bc', '#5a9a68')]
    M.agua([(.99, .175, 2.7, 2.7), (.0, .47, 2.5, 2.5), (1.0, .79, 2.6, 2.5)], '#1390c8', '#46d0e4')
    for x, u, c, r in ((.88, .19, 'rojo', .7), (.93, .12, 'azul', -.8), (.10, .50, 'verde', .5), (.90, .81, 'ocre', -.7), (.09, .43, 'rojo', 1.2)): g = movil('corte', barca(t, c, c != 'verde'), (0, 0, .3), m='barca'); g.rotation_euler.z = r; g.location = (*pt(x, u), .02); g.scale = (.46,) * 3
    bl = [proto(rock('bloque%d' % i, 1, A.pared('hormigon_m', '#c8b8a0', '#7a6a5a'), i, 2)) for i in range(2)]
    for q in bl: q.location.z = -60
    for (cx, cu, rx) in ((.99, .175, 2.75), (.0, .47, 2.55), (1.0, .79, 2.65)):                       # rompeolas en la orilla
        c = pt(cx, cu)
        for i in range(46): a = i / 46 * TAU + rn.uniform(-.05, .05); x, y = c[0] + math.cos(a) * rx * 1.06, c[1] + math.sin(a) * rx * 1.03; link(bl[i % 2], (x, y, .04), (rn.uniform(0, 6),) * 3, rn.uniform(.13, .26)) if M.dist(x, y) > .8 else 0
    g = F.catedral_mar(t); M.pon(g, .17, .70, .27, 1.45, .1); g = F.tablado(t, 0, 0, 0); M.pon(g, .80, .435, .50, 1.1, -.12); g = F.careta(t, '#8a34d0', 2, 'antifaz'); g.location.z = .5; M.pon(aparte(lambda: (tube('sop', [(0, 0, 0), (0, 0, 1.2)], .07, t.iron, 4), box('pk', (0, 0, .12), (1.2, .7, .24), t.paint['azul'], .04))), .17, .30, .55, .6); q = M.oc[-1]; g = F.careta(t, '#8a34d0', 2, 'antifaz'); g.location = (q[0], q[1] - .06, .95); g.scale = (.78,) * 3; g.rotation_euler.x = -.5
    def careta_suelo(x, u, c, sd, k):
        base = aparte(lambda: box('pk', (0, 0, .12), (1.1, .7, .24), t.paint['azul'], .04)); M.pon(base, x, u, k, .55); q = M.oc[-1]; g = F.careta(t, c, sd); g.location = (q[0], q[1], .62); g.scale = (k * 1.25,) * 3; g.rotation_euler.x = -.45
    careta_suelo(.86, .455 - .16, '#ff8a1a', 0, .52); careta_suelo(.15, .885, '#1fa862', 1, .55); careta_suelo(.84, .63, '#ff4a8a', 2, .50)
    L = ((.15, .055, 2.6, 4.2), (.36, .025, 2.4, 3.4), (.13, .155, 2.6, 3.6), (.31, .125, 2.2, 3.4), (.13, .225, 2.2, 3.4), (.68, .565, 2.2, 3.4), (.13, .585, 2.4, 3.6), (.35, .555, 2.2, 3.4), (.33, .84, 2.2, 3.2), (.86, .955, 2.6, 4.2), (.63, .915, 2.2, 3.4), (.13, .965, 2.4, 3.6), (.34, .955, 2.0, 3.2), (.64, .245, 2.0, 3.0))
    for i, (x, u, w, h) in enumerate(L):
        if M.libre(*pt(x, u), .42): M.pon(F.casa_marina(t, 0, 0, w, 2.0, h, 0, *cv[i % 6], 2, 2, i % 3 == 0, True, i), x, u, .34, .72, rn.uniform(-.25, .25))
    for x, u, c in ((.38, .335, 'azul'), (.40, .66, 'verde'), (.66, .735, 'rojo'), (.86, .69, 'azul'), (.84, .06, 'verde')): M.pon(t.stall(0, 0, 0, c), x, u, .38, .55) if M.libre(*pt(x, u), .35) else 0
    cs = ['rojo', 'azul', 'ocre', 'verde', 'vino']; o = 0
    for (cx, cu, rx) in ((.99, .175, 3.3), (.0, .47, 3.1), (1.0, .79, 3.2)):                          # sombrillas junto al agua
        c = pt(cx, cu)
        for a in np.linspace(0, TAU, 11, endpoint=False):
            x, y = c[0] + math.cos(a) * rx, c[1] + math.sin(a) * rx
            if abs(x) < 4.8 and M.libre(x, y, .24): g = sombrilla(t, cs[o % 5]); o += 1; g.location = (x, y, 0); g.scale = (.36,) * 3; M.oc.append((x, y, .3))
    def palma(x, y): g = F.import_palmera(t, x, y, rn.randrange(9)); g.scale = (rn.uniform(.34, .42),) * 3
    M.mas = palma
    for x, u in ((.42, .43), (.70, .18), (.40, .765), (.70, .72), (.66, .12), (.36, .15)):
        if M.libre(*pt(x, u), .2): A.farola_fernandina(t, *pt(x, u), .55); M.oc.append((*pt(x, u), .25))
    M.reparte(20, .30, palma); guirnalda(M, (.50, .105), (.10, .115)); guirnalda(M, (.50, .30), (.95, .245), tipo='luz'); guirnalda(M, (.08, .36), (.48, .375)); guirnalda(M, (.52, .515), (.94, .50)); guirnalda(M, (.07, .755), (.47, .745), tipo='luz'); guirnalda(M, (.52, .885), (.93, .88)); M.rocas(8, ('#c8a880', '#e8d4b0')); M.matas(150, ('#8a9a4a', '#b8b860', '#d8cc80')); confetti(2600, ((-5.4, 5.4), (0, S_ / SP)))


def z11(M):         # Las hogueras: las Torres, dos fallas, el cauce con su puente, la Ciudad de las Artes, los naranjales, las barracas y los arcos de luces
    import andalucia as A, fiestas as F; A.rapido(); t = M.t; rn = M.rn
    borde = rio(M, .545, 2.5, '#1a4a86', '#3a90b8', 11); bl = A.pared('blanco_p', '#f0ecf8', '#a8a0c0'); pasarela(M, .475, .615, bl, bl); X = np.linspace(-9, 9, 150)
    for q in (-1, 1):
        for lo in (0, 1): tube('muelle', [(x, borde(x, q), .05) for x in X if M.dist(x, borde(x, q)) > .6 and (x > curva(M.z, .545) * W_ - W_ / 2) == bool(lo)], .13, bl, 4)
    g = F.hemisferic(t); g.location = (*pt(.155, .545), .06); g.scale = (.33,) * 3; M.oc.append((*pt(.155, .545), 1.3)); g = F.palau_arts(t); M.pon(g, .84, .635, .34, 1.35, -.1); g = F.museo(t, 8); M.pon(g, .10, .635, .30, .95, .05)
    M.pon(F.torres_serranos(t), .17, .155, .40, 1.35, .06); M.pon(F.falla(t, .55), .82, .325, .40, 1.05); M.pon(F.falla(t, .55), .16, .855, .34, .95)
    for tp, x, u, k in (('naranja', .84, .095, .50), ('petardo', .16, .345, .50), ('gato', .84, .785, .54)): M.pon(F.ninot(t, tp), x, u, k, .5)
    def barraca():                                               # la casa de la huerta: blanca, con el tejado de paja muy empinado
        pa = Mat('paja', '#c89a4a', .9); pa.bump(pa.noise(14, 5, .7, stretch=(6, 1, 1)), .8, .05); w, d, h, c = 1.1, 1.5, 1.2, 3.1
        P = [box('muros', (0, 0, h / 2), (w * 2, d * 2, h), t.cal, .03), mesh('paja', [(-w - .16, -d - .12, h - .15), (w + .16, -d - .12, h - .15), (w + .16, d + .12, h - .15), (-w - .16, d + .12, h - .15), (0, -d - .12, c), (0, d + .12, c)], [(0, 4, 5, 3), (1, 2, 5, 4), (0, 1, 4), (2, 3, 5)], pa, False), plate('frente_b', [(-w + .1, h - .1), (w - .1, h - .1), (0, c - .35)], .06, t.cal, .01, 2, -d - .13), box('puerta_b', (0, -d - .02, .48), (.6, .08, .95), t.paint['azul'], .02), tube('cruz_b', [(0, -d - .1, c), (0, -d - .1, c + .5)], .035, t.wood, 3), tube('cruz_b', [(-.16, -d - .1, c + .33), (.16, -d - .1, c + .33)], .035, t.wood, 3)]; return group('barraca', P)
    for x, u, a in ((.85, .925, .2), (.38, .925, -.2), (.86, .165, .15)): M.pon(barraca(), x, u, .36, .75, a)
    cv = [('#ffd890', '#c08a40'), ('#ff9a8a', '#c85a50'), ('#ffb08a', '#c06a4a'), ('#fff0dc', '#c8a888'), ('#ffc8b8', '#c88070')]
    for i, (x, u, w, h) in enumerate(((.14, .012, 2.6, 4.2), (.36, .008, 2.2, 3.4), (.85, .012, 2.6, 3.8), (.14, .275, 2.4, 4.2), (.60, .425, 2.2, 3.4), (.14, .42, 2.4, 3.8), (.86, .715, 2.4, 4.0), (.13, .965, 2.4, 3.6))):
        if M.libre(*pt(x, u), .3): M.pon(F.casa_marina(t, 0, 0, w, 2.0, h, 0, *cv[i % 5], 2, 2, False, True, i), x, u, .36, .85, rn.uniform(-.2, .2))
    F.cierra()                                                   # con menos curvas sueltas Blender no se cae al unir piezas
    for cx, cu in ((.62, .855), (.64, .175)):                     # naranjal en hileras
        for i in range(3):
            for j in range(4):
                x, y = pt(cx + (j - 1.5) * .07, cu + (i - 1) * .024)
                if M.libre(x, y, .24): M.arbol(x, y, .40, n=300); M.oc.append((x, y, .28))
    M.mas = lambda x, y: M.arbol(x, y, rn.uniform(.40, .50), n=340)
    M.reparte(20, .34, M.mas); guirnalda(M, (.50, .09), (.95, .085), tipo='luz', n=14); guirnalda(M, (.07, .30), (.49, .305), tipo='farol'); guirnalda(M, (.52, .385), (.95, .38), tipo='luz', n=14); guirnalda(M, (.06, .69), (.47, .69), tipo='luz', n=14); guirnalda(M, (.52, .755), (.95, .75), tipo='farol'); M.rocas(8); M.matas(620, ('#4a7a3a', '#7aa04a', '#a8c060'), ('#ffffff', '#ff7a1a', '#ff5a8a')); luces_senda(M); confetti(420, ((-5, 5), (0, S_ / SP)))
    for x, u, w in ((.17, .115, 60), (.82, .285, 60), (.16, .80, 50), (.84, .60, 60), (.155, .50, 40)): p = pt(x, u); area((*p, 2.6), (p[0], p[1] + 1.4, .6), 1., w, '#ffc890').visible_glossy = False


def z12(M):         # El palacio: el patio de la fuente de leones, el estanque largo, las torres rojas con su muralla, los jardines de surtidores y los cipreses
    import andalucia as A, fiestas as F; A.rapido(); t = M.t; rn = M.rn; N = F.Nazari(t); ta = N.tapial = Mat('tapial', '#c46a44', .9); ta.set('Base Color', ta.mix(ta.ramp(ta.noise(1.2, 7, .68), [(.35, 0.), (.7, .8)]), '#c87048', '#e8a070')); ta.mugre('#6a2c20', .3, .6); ve = F.verde_cipres()
    borde = rio(M, .485, 1.6, '#123a6a', '#2f80a8', 12); la = A.sillar('ladrillo_p', ('#c87a54', '#d88c64', '#e0a078'), '#7a4030', .3, .12); pasarela(M, .425, .545, la, la); ro = [proto(rock('ribera%d' % i, 1, A.pared('ribera', '#8a7a8a', '#4a4460'), i, 3)) for i in range(3)]
    for q in ro: q.location.z = -60
    orillas(M, borde, ro, 130, (.14, .28), 121)
    ag = Mat('agua', '#1c5a8a', .05, coat=1.); ag.bump(ag.noise(5, 5), .3, .03); ag.set('Emission Color', '#2f80c0'); ag.set('Emission Strength', .12)
    def patio():                                                 # el patio entero, a cielo abierto: cuatro alas, el templete y la fuente
        P = [box('suelo_pt', (0, 0, .03), (7.6, 7.0, .06), N.marmol, .02)]
        g = F.galeria(N, -3.6, 8, .9, 1.0); g.location = (0, 2.7, 0); P.append(g)
        for q in (-1, 1): g = F.galeria(N, -2.7, 6, .9, 1.0); g.rotation_euler.z = -q * math.pi / 2; g.location = (q * 3.1, 0, 0); P.append(g)
        for q in (-1, 1): P.append(mesh('acequia', [(-.12, q * 1.2, .075), (.12, q * 1.2, .075), (.12, q * 2.9, .075), (-.12, q * 2.9, .075)], [(0, 1, 2, 3) if q > 0 else (3, 2, 1, 0)], ag, False))
        P.append(F.fuente_leones(N, 1.15)); return group('patio', P)
    M.pon(patio(), .80, .305, .36, 1.75)
    def alberca():                                               # el estanque de los arrayanes, con la torre al fondo
        P = [box('solera_a', (0, 0, .03), (4.6, 6.4, .06), N.marmol, .02), mesh('agua_a', [(-1.1, -2.7, .09), (1.1, -2.7, .09), (1.1, 2.3, .09), (-1.1, 2.3, .09)], [(0, 1, 2, 3)], ag, False)] + [box('arrayan', (q * 1.55, -.2, .28), (.5, 5.0, .5), ve, .08) for q in (-1, 1)]
        g = F.galeria(N, -2.25, 5, .9, 1.0); g.location = (0, 2.8, 0); P.append(g); g = F.torre_roja(N, 0, 5.2, 0, 3.4, 2.6, 5.4, True, 3); P.append(g); return group('alberca', P)
    M.pon(alberca(), .18, .635, .36, 1.5)
    for i, (x, u, w, h, n) in enumerate(((.13, .10, 2.4, 4.2, 2), (.34, .08, 1.7, 3.0, 1), (.13, .33, 2.0, 3.4, 1), (.85, .52, 2.4, 4.4, 2), (.86, .70, 1.8, 3.2, 1), (.14, .90, 2.6, 4.6, 2), (.37, .93, 1.7, 3.0, 1), (.87, .06, 1.8, 3.2, 1))):
        if M.libre(*pt(x, u), .3): M.pon(F.torre_roja(N, 0, 0, 0, w, w * .9, h, True, n), x, u, .38, .85, rn.uniform(-.15, .15))
    for x0, u0, x1, u1 in ((.17, .105, .31, .085), (.18, .905, .33, .935)):                         # lienzos de muralla entre torres
        a, b = Vector((*pt(x0, u0), 0)), Vector((*pt(x1, u1), 0)); c = (a + b) / 2
        if M.dist(*c.xy) > 1.0: g = F.torre_roja(N, c.x, c.y, 0, (b - a).length / .45, .8, 1.9, True, 0, math.atan2(b.y - a.y, b.x - a.x)); g.scale = (.45,) * 3
    def jardin():                                                # la acequia de los surtidores cruzados
        P = [box('borde_j', (0, 0, .05), (1.5, 6.2, .10), N.marmol, .02), mesh('agua_j', [(-.5, -2.9, .12), (.5, -2.9, .12), (.5, 2.9, .12), (-.5, 2.9, .12)], [(0, 1, 2, 3)], ag, False)] + [box('seto', (q * 1.35, 0, .3), (.6, 6.2, .55), ve, .1) for q in (-1, 1)]; w = Mat('aguaf', '#8ad8f8', .05, coat=1.); w.set('Emission Color', '#8ac8ff'); w.set('Emission Strength', .3)
        for y in np.linspace(-2.6, 2.6, 9):
            for q in (-1, 1): P.append(tube('surt_j', [(q * .7, y, .1), (q * .42, y, .85), (0, y, 1.0), (-q * .3, y, .14)], .03, w, 3))
        rs = [Mat('rosa_j%d' % i, c, .5) for i, c in enumerate(('#ff5a8a', '#ffffff', '#ffb03a'))]
        for i in range(70): q = rn.choice((-1, 1)); P.append(ball('flor_j', (q * rn.uniform(1.1, 1.6), rn.uniform(-3, 3), .6), .09, rs[i % 3], 2))
        return group('jardin', P)
    M.pon(jardin(), .83, .83, .40, 1.35, .12); M.pon(jardin(), .15, .215, .30, .95, 1.45)
    ci = [F.junta(F.cipres(ve, t.wood, h, r_, i)) for i, (h, r_) in enumerate(((3., .36), (2.5, .32), (3.5, .38)))]
    def cip(x, y): F.copia(ci[rn.randrange(3)], (x, y, 0), rn.uniform(0, 6), rn.uniform(.42, .56))
    M.mas = cip; M.reparte(34, .24, cip); M.reparte(9, .34, lambda x, y: M.arbol(x, y, .42, n=300)); fa = [0]
    def farolito(x, y): F.farol_nazari(N, x, y, 0, .62); area((x, y, 1.6), (x, y, 0), .5, 8, '#ffb45a')
    for i in range(17):                                          # faroles de latón siguiendo el camino
        u = .02 + i * .06; a, b = Vector(camino(12, u - .002)), Vector(camino(12, u + .002)); d = (b - a).normalized(); q = 1 if i % 2 else -1; p = Vector(camino(12, u)) + Vector((-d.y, d.x)) * q * .78; farolito(p.x, p.y) if not .40 < u < .57 else 0
    guirnalda(M, (.50, .155), (.94, .15), tipo='farol'); guirnalda(M, (.52, .60), (.94, .60), tipo='farol'); guirnalda(M, (.06, .775), (.47, .78), tipo='farol'); M.rocas(10, ('#8a7a8a', '#b8a8b8')); M.matas(700, ('#2f6a5a', '#4a8a68', '#78a878'), ('#ffffff', '#ff8ab0', '#ffd08a')); luces_senda(M, 20)
    for x, u, w in ((.80, .27, 50), (.18, .60, 40), (.13, .06, 40), (.14, .86, 40), (.85, .48, 40)): p = pt(x, u); area((*p, 1.6), (p[0], p[1] + 1.6, .8), .8, w, '#ff9a4a')


# ---------------------------------------------------------------- lo que hay a los lados, para pantallas apaisadas
LADO, SOLAPE = .28, .04          # cuánto se ve de más por cada lado y cuánto se funde con el centro, en anchos de mapa (igual que en js/pincel.js)
def lados(M):
    """Sigue el pueblo hacia fuera sin tocar lo de dentro: a la izquierda se deja aire para que las sombras no crucen."""
    t, z, rn = M.t, M.z, random.Random(M.z * 31); M.rn = rn; cs = ['azul', 'ocre', 'vino', 'turq', 'rojo']; rn.shuffle(cs); sh = ['verde', 'azul', 'rojo']; c = lambda i: cs[i % 5]; X = lambda i: rn.uniform(-.235, -.19) if i % 2 == 0 else rn.uniform(1.13, 1.20)
    for i, u in enumerate((.10, .05, .36, .30, .62, .55, .88, .80)):
        x = X(i); casa = lambda k=.40: M.casa(x, u, k, base=c(i), sh=sh[i % 3], dcol=sh[(i + 1) % 3], **({} if i % 3 else dict(floors=1, h=2.2)))
        if z == 6: M.pon(carpita(t, c(i)) if i % 4 != 2 else t.stall(0, 0, 0, 'rojo'), x, u, .50 if i % 4 != 2 else .44, .9) if i not in (3, 6) else M.pon(noria(t), x + (.03 if i == 3 else -.01), u, .50, 1.05)
        elif z == 4 and i in (0, 3, 6): M.pon(molino(t), x, u, .54, .85, rn.uniform(-.3, .3))
        elif z == 3 and i in (0, 3, 4, 7): continue          # ahí llega el mar
        elif z == 5 and i in (2, 5): x_, y_ = pt(x, u); M.pena(x_, y_); M.oc.append((x_, y_, .7))
        elif i in (4, 7) and z in (1, 2, 7): M.pon(t.stall(0, 0, 0, sh[i % 3]), x, u, .44, .7)
        elif z == 8 and abs(u - .52) < .12: continue          # ahí va el Tajo
        elif z == 9 and abs(u - .27) < .12: continue          # ahí va el río
        elif z == 11 and abs(u - .545) < .12 or z == 12 and abs(u - .485) < .10: continue
        elif z == 10 and i in (1, 2, 7): x_, y_ = pt(x + (.05 if i == 2 else -.07), u + .035); g = movil('corte', barca(t, ('rojo', 'verde', 'azul')[i % 3]), (0, 0, .3), m='barca'); g.rotation_euler.z = rn.uniform(-.8, .8); g.location = (x_, y_, .02); g.scale = (.46,) * 3          # ahí hay agua: barcas, no casas
        elif z in (10, 11):
            import fiestas as F; q = [('#ffe08a', '#c89a40'), ('#ff9a8a', '#c85a50'), ('#9ad4f0', '#4a8ab0') if z == 10 else ('#ffb08a', '#c06a4a'), ('#fff6e6', '#d0b890'), ('#ffb8cc', '#c87a90')][i % 5]; M.pon(F.casa_marina(t, 0, 0, 2.4, 2., 3.4 + .4 * (i % 3), 0, *q, 2, 2, z == 10 and i % 3 == 0, True, i), x, u, .36, .85)
        elif z == 12:
            import fiestas as F; N = F.Nazari(t) if not hasattr(M, 'N') else M.N; M.N = N; N.tapial = next((m for m in [getattr(N, 'tapial', None)] if m), None) or Mat('tapial_l', '#cc7a52', .9); M.pon(F.torre_roja(N, 0, 0, 0, 2.2, 2., 3.2 + .5 * (i % 3), True, 1 + i % 2), x, u, .38, .85)
        elif z == 8: M.casa(x, u, .38, base='blanco', sh=None, dcol='verde', **({} if i % 3 else dict(floors=1, h=2.2)))
        else: casa()
    arb = getattr(M, 'mas', None) or (lambda x, y: M.arbol(x, y, rn.uniform(.38, .5), n=340, pot=z == 1, fruit=z != 6)); n = {1: 7, 2: 13, 3: 9, 4: 14, 5: 26, 6: 6, 7: 26, 8: 18, 9: 16, 10: 8, 11: 14, 12: 20}[z]; mt = {1: (170, ('#7a8a34', '#a4b04a', '#c8c86a')), 2: (420,), 3: (80, ('#8a9a4a', '#b8b860', '#d8cc80')), 4: (290, ('#b8822c', '#e0b048', '#ffe08a'), ('#f0243c', '#ff5a3a', '#ffffff')), 5: (310, ('#2f7a4a', '#58a058', '#94c870')), 6: (150, ('#3a3a80', '#5a5aa8', '#8a78c8'), ('#ff7ab0', '#ffd23f', '#9af0ff')), 7: None, 8: (330, ('#7a8a34', '#a4b04a', '#c8c86a'), ('#ffffff', '#ffd23f', '#f0405a')), 9: (200, ('#6a8a30', '#90aa44', '#c0cc70'), ('#ffffff', '#ff7a1a', '#f0405a')), 10: (60, ('#8a9a4a', '#b8b860', '#d8cc80')), 11: (190, ('#4a7a3a', '#7aa04a', '#a8c060'), ('#ffffff', '#ff7a1a', '#ff5a8a')), 12: (200, ('#2f6a5a', '#4a8a68', '#78a878'), ('#ffffff', '#ff8ab0', '#ffd08a'))}[z]
    for a, b in ((-8.6, -6.0), (5.75, 8.6)):
        M.xs = (a, b); M.reparte(n, .26 if z != 2 else .36, arb); M.rocas(5, ('#c8d0e4', '#ffffff') if z == 7 else ('#a89a8a', '#d8ccb8')); M.xs = (a, b + .35) if a < 0 else (a - .15, b)
        if mt: M.matas(*mt)
        if z in (1, 6, 9, 10, 11): confetti(200 if z == 6 else 420 if z == 10 else 80, ((a, b + .9) if a < 0 else (a - .7, b), (0, S_ / SP)))
        if z == 3:
            for _ in range(3): M.reparte(1, .42, lambda x, y: (lambda g: (setattr(g, 'location', Vector((x, y, 0))), setattr(g, 'scale', (.42,) * 3)))(sombrilla(t, rn.choice(['rojo', 'azul', 'ocre']))))
    if z in (6, 11, 12):
        for x in (-6.8, 6.8):
            for i in range(5): area((x, S_ / SP * (i + .5) / 5, 3.2), (x, S_ / SP * (i + .5) / 5, 0), 1.6, 22, '#ffb45a').visible_glossy = False          # que no se vea el foco en el agua


def pinta_lados(M, out, W, H, md):
    """Dos tiras (izquierda y derecha) juntas en una imagen, su máscara y las piezas móviles nuevas."""
    from PIL import Image
    import vida, revelado; antes = len(vida.MOV); lados(M); nuevas = vida.MOV[antes:]; b = out[:-4]; S = bpy.context.scene; q = S.render; an = round(W * (LADO + SOLAPE)); T = W + 2 * round(W * LADO); q.resolution_x, q.resolution_y = T, H; bpy.context.view_layer.update(); vida.esconde(); q.use_border = q.use_crop_to_border = True; q.border_min_y, q.border_max_y = 0, 1; o = Image.new('RGB', (an * 2, H))
    for i, (x0, x1) in enumerate(((0, an / T), (1 - an / T, 1))): q.border_min_x, q.border_max_x = x0, x1; crudo(f'{b}-t{i}.exr'); revelado.revela(f'{b}-t{i}', md); o.paste(Image.open(f'{b}-t{i}.png').convert('RGB').resize((an, H)), (i * an, 0)); os.remove(f'{b}-t{i}.png')
    o.save(out); q.use_border = False; vida.esconde(False); q.resolution_x, q.resolution_y = W, H; todas = vida.MOV; vida.MOV = nuevas; Q = vida.datos(W, H); q.resolution_x = T; L_ = vida.cortes(b, W, H, md); q.resolution_x = W; vida.MOV = todas; d = round(W * LADO) / W
    for c in L_: g = T / W; c['b'] = [round(v - d * (j % 2 == 0), 5) for j, v in enumerate(c['b'])]; c['c'][0] = round(c['c'][0] * g - d, 5)
    json.dump(Q + L_, open(b + '.json', 'w')); k = .36; w, h = round(T * k), round(H * k); q.resolution_x, q.resolution_y = w, h; vida.esconde(); vida.mascara(b + '-v', w, h); m = Image.open(b + '-v.png'); a = round(an * k); n = Image.new('RGB', (a * 2, h)); n.paste(m.crop((0, 0, a, h)), (0, 0)); n.paste(m.crop((w - a, 0, w, h)), (a, 0)); n.save(b + '-v.png'); print('HECHO', b, len(Q), flush=True)


if __name__ == '__main__':
    z, out, W, spp = int(sys.argv[1]), sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); import time; t0 = time.time(); md = ZON[z]; S = reset(spp); S.cycles.max_bounces = 5; R.seed(z)
    world(*md['sky']); l = D.lights.new('sol', 'SUN'); d, c, p, a = md['sun']; l.energy = p; l.color = lin(c)[:3]; l.angle = max(a, .06); o = D.objects.new('sol', l); bpy.context.scene.collection.objects.link(o); o.rotation_euler = (-Vector(d)).to_track_quat('-Z', 'Y').to_euler(); f = md['fill']; area(Vector(f[0]) + Vector((0, 11, 0)), (0, 11, 0), 9, f[2], f[1])
    S.render.use_persistent_data = S.render.use_persistent_data and z < 10; M = Mapa(z); globals()['z%d' % z](M)
    if z > 9 and sys.argv[5:] == ['lados']: lados_ = lados; lados = lambda M: (lados_(M), __import__('fiestas').cierra())
    elif z > 9: __import__('fiestas').cierra()
    if z == 11:                      # los focos de adorno no se reflejan en el agua
        for o in S.objects:
            if o.type == 'LIGHT' and o.data.type == 'AREA' and o.data.size < 4: o.visible_glossy = False
    ca = D.cameras.new('cam'); ca.type = 'ORTHO'; ca.sensor_fit = 'VERTICAL'; ca.ortho_scale = S_; ca.clip_end = 200; o = D.objects.new('cam', ca); S.collection.objects.link(o); S.camera = o; cy = S_ / 2 / SP; o.rotation_euler = (math.pi / 2 - PIT, 0, 0); o.location = (0, cy - CP * 60, SP * 60)
    S.render.film_transparent = False; pinta_lados(M, out, W, round(W * ALTO), md) if sys.argv[5:] == ['lados'] else todo(out, W, round(W * ALTO), 360, md)
