"""Decorados 3D de los vídeos: una foto por plano, con la posición de cada punto para poder mover la cámara después.
Uso: PY=python con bpy   $PY decorados.py carpeta nombre[,nombre...] [ancho] [muestras]
Deja nombre.png (imagen), nombre-h.png (halos de las luces), nombre.pos (x, y, z de cada punto, a un cuarto) y nombre.json (cámara)."""
import sys, os, json, time
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(AQUI, '..', 'arte'))
from kit import *
import plaza, cosas, mapa, escenas, revelado
from plaza import link, proto

DIA = dict(plaza.MOOD['plaza'], win=(.6, '#ffb84a'), bulb=10)
APAGON = dict(plaza.MOOD['apagon'], expo=.42)
FIESTA = dict(plaza.MOOD['apagon'], win=(5.5, '#ffb347'), bulb=70, colgados=1.1, sky=('#2f1c66', '#8a3f86', .5), bruma=('#6a3a7a', .010), expo=.42, sun=((7, 3, 8), '#c7a0ff', .7, .03))
S_ = {}


def deco(nombre, md, cam, mirar, lente, **k):
    def w(fn): S_[nombre] = (fn, md, cam, mirar, lente, k); return fn
    return w


# ---------------------------------------------------------------- piezas
def corteza(n='corteza', claro=0.):
    m = Mat(n, rough=.62, sss=.12, ssss=.03, sssr=(1., .5, .2)); a = m.noise(5, 7, .6); m.set('Base Color', m.ramp(a, [(.28, '#8a3f0a'), (.46, '#c0701c'), (.62, '#dc933a'), (.82, '#f0bd6c')]))
    m.set('Base Color', m.mix(m.ramp(m.noise(2.2, 5, .6), [(.52, 0.), (.72, .55)]), m.base(), '#fff1da')); m.mugre('#7a3a0c', .06, .7); m.bump(m.noise(26, 6, .7), .35, .012, m.bump(m.noise(6, 5), .4, .03)); return m


def miga():
    m = Mat('miga', '#fff0cf', .9, sss=.4, ssss=.03, sssr=(1., .8, .5)); v = m.voronoi(16); w = m.voronoi(38); h = m.math('ADD', m.math('MULTIPLY', m.ramp(v, [(.0, 0.), (.28, 1.)]), .7), m.math('MULTIPLY', m.ramp(w, [(.0, 0.), (.3, 1.)]), .3))
    m.set('Base Color', m.ramp(h, [(.1, '#b97a34'), (.5, '#f2cd8a'), (.85, '#ffe9bd')])); m.bump(h, .9, .05); return m


def barra(l=2., r=.17, m=None, cortes=5, corte=None):
    """Barra de pan tumbada en X. corte: x por la que se ha partido (lo de la derecha se queda)."""
    m = m or corteza(); n, seg = 240, 72; V, F = [], []; x0 = -l / 2 if corte is None else corte
    for i in range(n + 1):
        x = x0 + (l / 2 - x0) * i / n; u = abs(x) / (l / 2); rr = r * max(0., 1 - u ** 5.5) ** .5
        for j in range(seg):
            a = TAU * j / seg; k = 1.
            q = ((x / l + .5) * cortes + .30 * math.sin(a)) % 1; arriba = max(0, math.cos(a)); k += (.11 * math.exp(-((q - .5) / .17) ** 2) - .10 * math.exp(-((q - .26) / .05) ** 2)) * arriba ** 1.5 * (u < .9)
            k += .05 * noise.noise(Vector((x * 5, math.cos(a) * 1.5, math.sin(a) * 1.5))); z = math.cos(a) * rr * k; V.append((x, math.sin(a) * rr * k * 1.12, max(z, -r * .72)))
    for i in range(n):
        for j in range(seg): b = (j + 1) % seg; F.append((i * seg + j, i * seg + b, (i + 1) * seg + b, (i + 1) * seg + j))
    P = [mesh('barra', V, F, m)]
    if corte is not None:
        c = V[:seg]; k = 18; W, G = [], []
        for i in range(k + 1):
            for p in c: t = i / k; W.append((x0 - .012 * (1 - t ** 4) + .02 * noise.noise(Vector((p[1] * t * 30, p[2] * t * 30, 2))) * (1 - t), p[1] * t, p[2] * t))
        for i in range(k):
            for j in range(seg): b = (j + 1) % seg; G.append((i * seg + b, i * seg + j, (i + 1) * seg + j, (i + 1) * seg + b))
        P.append(mesh('miga', W, G, miga()))
    return P


def hogaza(r=.28, m=None):
    o = ball('hogaza', (0, 0, 0), 1, m or corteza(), 5)
    for v in o.data.vertices:
        c = v.co; z = max(c.z, -.45) * .62; g = min(abs(c.x), abs(c.y)); z -= .10 * math.exp(-(g / .06) ** 2) * (c.z > .25); v.co = Vector((c.x, c.y, z)) * r * (1 + .05 * noise.noise(c * 2.2))
    return o


def losetas(letras, lado, k, y, z0, x0=0., estado='norm', hueco=1.06):
    """Azulejos con letra pegados a un muro que mira a -Y. Devuelve el centro de cada uno."""
    n = k; cen = []; base = cosas.tile(**cosas.TILE[estado]); [setattr(o, 'location', Vector((0, 0, -60))) for o in base]; tinta = 'azul' if estado == 'norm' else 'vino'; hecho = {}
    filas = math.ceil(len(letras) / n)
    for i, ch in enumerate(letras):
        x = x0 + (i % n - (n - 1) / 2) * lado * hueco; z = z0 + ((filas - 1) / 2 - i // n) * lado * hueco; cen.append((x, y - .15 * lado, z))
        for b in base: o = link(b, (x, y, z), b.rotation_euler, lado)
        if ch not in hecho: hecho[ch] = cosas.letra(ch, tinta)[0]; hecho[ch].location.x -= 0
        s = hecho[ch]; o = D.objects.new('letra', s.data); bpy.context.scene.collection.objects.link(o); o.rotation_euler = s.rotation_euler; o.scale = (lado,) * 3; o.location = (x + s.location.x * lado, y - .158 * lado, z - .255 * lado)
    for s in hecho.values(): s.hide_render = True
    return cen


def marco_(lado, y, z0, x0=0.):
    P = cosas.marco('#b51c34', '#6e0c22', '#4a1030', '#ffc440'); g = group('marco', P); g.scale = (lado,) * 3; g.location = (x0, y, z0); return g


def foco(loc, mira, tam, w, c='#ffb45a'): return area(loc, mira, tam, w, c)


# ---------------------------------------------------------------- planos
TABLERO = 'NUSAALORALBSOUME'; TABLERO2 = 'TOORLADRFAETDGSN'
PLAZA = ((0, -12.9, 1.42), (0, -7, 1.72), 50)


@deco('dia', DIA, *PLAZA)
def _(t): plaza.plaza(t.md, 1080)
@deco('apagada', APAGON, *PLAZA)
def _(t): plaza.plaza(t.md, 1080)
@deco('encendida', FIESTA, *PLAZA)
def _(t): plaza.plaza(t.md, 1080)


@deco('obrador', DIA, (0, -5.6, 1.72), (0, 0, 1.62), 46, dof=(.4, 5.))
def _(t):
    plaza.ground(t.md); t.house(.4, 3.4, 5.4, 4.6, 3, 0, 'azul', 'azul', .9, True, True, 3, 2, dcol='azul'); t.house(-4.6, 4.4, 3.4, 4.0, 3, .1, 'vino', 'verde', .9, True, True, 2, 2); t.house(5.0, 4.6, 3.2, 4.3, 3, -.1, 'ocre', 'verde', .9, True, True, 2, 2); t.tree(-2.0, 1.6, 1.3, .5, True, True, 700)
    g = t.stall(0, 0, 0, 'rojo', 2.9); [D.objects.remove(o) for o in [q for q in D.objects if q.name.startswith('fruta') and q.location.z > -10]]
    m = corteza(); a = barra(.95, .085, m)[0]; a.location.z = -60; h = hogaza(.17, m); h.location.z = -60; r = random.Random(4)
    for cx in (-1.0, 1.0):
        for i in range(9): link(a, (cx + r.uniform(-.03, .03), -.72 + (i % 4) * .13 + (i // 4) * .05, 1.16 + (i // 4) * .12), (0, 0, r.uniform(-.09, .09)), .62)
    for i in range(5): link(h, ((i % 3 - 1) * .27 + (i > 2) * .13, -.62 + (i > 2) * .10, 1.17 + (i > 2) * .15), (0, 0, r.uniform(0, 6)), .8)
    for x, z in ((-1.62, 1.35), (1.62, 1.35)):
        c = lathe('cesto', [(.0, 0), (.17, 0), (.21, .30), (.23, .32), (.20, .33), (.17, .28), (.0, .05)], t.wood, 32, 0); c.location = (x, -.75, 0); c.scale = (1.2,) * 3
        for i in range(6): link(a, (x + r.uniform(-.1, .1), -.75 + r.uniform(-.1, .1), .62), (r.uniform(-.15, .15), -1.45 + r.uniform(-.12, .12), r.uniform(0, 6)), .95)


@deco('taberna', dict(vista='ACES 2.0', sun=((-6, -7, 5), '#ffcf90', .5, .1), fill=((3, -7, 5), '#ffc890', 300), sky=('#6a4a3a', '#3a2418', .30), win=(1.5, '#ffb84a'), bulb=40, expo=.18), (0, -6.4, 1.55), (0, 0, 1.75), 46)
def _(t):
    s = Mat('baldosa', '#a8482a', .35, coat=.3); s.set('Base Color', s.ramp(s.noise(3, 5), [(.3, '#8a3420'), (.7, '#c4623a')])); ck = s.node('TexBrick'); s.l.new(s.coord('Object'), ck.inputs['Vector']); ck.inputs['Scale'].default_value = 2.2; ck.inputs['Mortar Size'].default_value = .012; ck.offset = 0; ck.inputs['Color1'].default_value = lin('#8e4a34'); ck.inputs['Color2'].default_value = lin('#a5624a'); ck.inputs['Mortar'].default_value = lin('#5a3020'); s.set('Base Color', ck.outputs[0]); escenas.llano(s, -12, 2)
    w = Mat('encalado', '#f2dcb8', .9); w.set('Base Color', w.ramp(w.noise(1.1, 6, .6), [(.3, '#d8b480'), (.6, '#f2dcb8'), (.85, '#fbeccc')])); w.bump(w.noise(2.4, 4, .5, dist=1.4), .5, .04); box('pared', (0, 1.2, 3.5), (12, .2, 7), w, 0); box('techo', (0, -1.2, 4.32), (12, 5, .1), t.wood, 0); [box('viguilla', (x * .95, -1.2, 4.18), (.17, 5, .22), t.wood, .03) for x in range(-5, 6)]
    az = cosas.tile(**cosas.TILE['norm']); [setattr(o, 'location', Vector((0, 0, -60))) for o in az]
    for i in range(-9, 10):
        for j in range(3): [link(b, (i * .42, 1.06, .2 + j * .42), b.rotation_euler, .415) for b in az]
    box('listel', (0, 1.02, 1.30), (12, .10, .09), t.wood, .02); box('viga', (0, .72, 3.52), (12, .18, .20), t.wood, .03)
    J = join_('jamon', cosas.jamon()); C = join_('chorizo', cosas.chorizo()); r = random.Random(2)
    for i, x in enumerate((-1.95, -1.25, -.52, .22, .95, 1.68, 2.35)):
        o = link(J if i % 3 != 1 else C, (x, .62, 3.10 if i % 3 != 1 else 2.86), (0, r.uniform(-.06, .06), r.uniform(-.5, .5)), .98 if i % 3 != 1 else .62); tube('soga', [(x, .66, 3.42), (x, .62, 3.12)], .014, Mat('soga', '#e8c27a', .8), 4)
    b = Mat('barril', '#a8612c', .5, coat=.2); b.bump(b.noise(5, 5, stretch=(5, 5, .4)), .3, .01)
    for x, y in ((-1.75, -.1), (1.85, -.3)):
        q = lathe('barril', [(.0, 0), (.33, 0), (.40, .16), (.445, .50), (.40, .84), (.33, 1.0), (.0, 1.0)], b, 40, 60, lambda a, v, r, z: (r * (1 - .02 * (math.cos(a * 14) > .93)), z)); q.location = (x, y, 0)
        for z in (.12, .33, .68, .88): rr = float(np.interp(z, [0, .16, .5, .84, 1.], [.33, .40, .445, .40, .33])); k = lathe('aro', [(rr + .004, z - .03), (rr + .016, z), (rr + .004, z + .03)], t.iron, 40, 0); k.location = q.location
    gl = Mat('vidrio2', '#1f5a34', .05, coat=1., trans=.4); [setattr(lathe('botella', [(.0, 0), (.055, 0), (.06, .02), (.06, .22), (.025, .30), (.022, .40), (.028, .41), (.0, .42)], gl if i % 2 else Mat('tinto', '#5a1024', .06, coat=1.), 28, 0), 'location', Vector((-1.95 + i * .19, -.12 + .1 * (i % 2), 1.0))) for i in range(3)]
    h = box('hoja', (1.22, 1.07, 1.86), (.62, .03, .82), Mat('papel', '#fffaf0', .9), .01); n = cosas.text('1987', .24, Mat('tintaroja', '#c4122c', .6), .002, .002, 'Gabarito', 1.045); n.location.x += 1.22; n.location.z = 2.00; box('raya', (1.22, 1.05, 1.93), (.5, .01, .015), Mat('negro', '#2a1420', .7), 0)
    for i in range(28): box('dia', (1.22 + (i % 7 - 3) * .075, 1.05, 1.85 - (i // 7) * .085), (.036, .01, .036), Mat('gris%d' % (i % 2), '#4a3a40' if i % 7 < 6 else '#c4122c', .8), 0)
    for x in (-1.1, 1.2): foco((x, -1.4, 3.9), (x * .6, .3, 1.2), .5, 95); 
    foco((0, -4.5, 4.4), (0, 0, 1.0), 1.6, 160, '#ffd2a0')


def join_(n, P): o = plaza.join(n, P); o.location.z = -60; return o


def muro(t, estado, tablero=None):
    plaza.ground(t.md); w = t.house(0, 1.6, 9.0, 5.2, 3, 0, 'azul', 'azul', .9, False, False, 1, 1); 
    [D.objects.remove(o) for o in [q for q in w.children if q.name.split('.')[0] in ('marco', 'vidrio', 'cruz', 'contra', 'lama', 'alfeizar', 'maceta', 'losa', 'barrote', 'pasamanos', 'colgante')]]
    marco_(1.42, -.02, 2.42, MX); c = losetas(tablero or TABLERO, .585, 4, -.04, 2.42, MX, estado); tube('brazo', [(MX, .1, 4.25), (MX, -.35, 4.40), (MX, -.62, 4.22)], .022, t.iron, 4); o = lathe('farol', [(.0, .10), (.16, .04), (.20, -.10), (.0, -.09)], t.iron, 24, 0); o.location = (MX, -.62, 4.18); b = ball('bom', (MX, -.62, 4.05), .07, t.bulb, 3)
    foco((MX, -.95, 4.05), (MX, -.05, 2.1), .25, 75); foco((-1.6, -3.2, 3.6), (-1.4, -1.2, .6), .8, 34, '#ffc48a'); 
    link(t.pot, (1.95, -.35, 0), (0, 0, 1), 2.4)
    t.bunting((-3.4, -.3, 4.7), (3.4, -.3, 4.5), .5, 18)
    if estado != 'norm': foco((MX, -.6, 2.4), (MX, 2, 2.4), 2.0, 26, '#ffc040'); foco((MX, -.5, 1.6), (MX, -3, 0), 1.6, 40, '#ffc040')
    return c
NOCHE = dict(APAGON, fill=((-6, -13, 6), '#6a4ab0', 420), bulb=14, win=(.0, '#ffb347'))
MURO = ((0, -6.9, 1.62), (0, 0, 1.98), 56); MX = .52
@deco('muro', NOCHE, *MURO)
def _(t): return muro(t, 'norm')
@deco('muro_on', NOCHE, *MURO)
def _(t): return muro(t, 'sel')
BOTI = 'CASLMBOAETINSORA'
@deco('muro_b', NOCHE, *MURO)
def _(t): return muro(t, 'norm', BOTI)
@deco('muro_b_on', NOCHE, *MURO)
def _(t): return muro(t, 'sel', BOTI)


# la plaza de día el lunes en que nadie dijo «torre»
@deco('dia_st', DIA, *PLAZA)
def _(t): t.tower = lambda *a: None; torre, plaza.Town.tower = plaza.Town.tower, lambda s, *a: None; plaza.plaza(t.md, 1080); plaza.Town.tower = torre


@deco('bando', dict(DIA, ramaje=9), (0, -6.9, 1.62), (0, 0, 2.02), 56)
def _(t):
    """Fachada con el tablón de anuncios: ahí se intenta escribir la palabra que no se deja."""
    plaza.ground(t.md); w = t.house(0, 1.6, 9.0, 5.4, 3, 0, 'azul', 'azul', .9, False, False, 1, 1)
    [D.objects.remove(o) for o in [q for q in w.children if q.name.split('.')[0] in ('marco', 'vidrio', 'cruz', 'contra', 'lama', 'alfeizar', 'maceta', 'losa', 'barrote', 'pasamanos', 'colgante')]]
    f = Mat('pizarra', '#17456a', .8); f.set('Base Color', f.ramp(f.noise(2.2, 6, .6), [(.3, '#123a5c'), (.6, '#1b4f78'), (.85, '#2a6288')])); f.bump(f.noise(40, 4), .15, .004); Z = 2.86
    box('fondo', (0, .02, Z), (3.10, .10, 1.36), f, .01); [box('liston', (0, -.05, Z + k * .74), (3.42, .16, .16), t.wood, .03) for k in (-1, 1)]; [box('liston', (k * 1.63, -.05, Z), (.16, .16, 1.62), t.wood, .03) for k in (-1, 1)]; box('repisa', (0, -.16, Z - .70), (3.5, .34, .07), t.wood, .02)
    [ball('clavo', (sx * 1.63, -.15, Z + sz * .74), .035, cosas.oro('clavo'), 3) for sx in (-1, 1) for sz in (-1, 1)]; n = 10
    for i in range(n): link(t.tile, (-1.80 + i * .4, -.16, Z + 1.02), (.42, 0, 0), 1.9)
    box('tejadillo', (0, -.02, Z + .93), (3.9, .30, .06), t.wood, .02); [link(t.vine, (x, -.12, Z + .92), (0, 0, 0), 1.5) for x in (-1.86, 1.86)]
    [link(t.pot, (x, -.35, 0), (0, 0, x), 2.5) for x in (-1.95, 1.95)]; t.bunting((-3.4, -.4, 5.0), (3.4, -.4, 4.9), .45, 20)


@deco('puerta', dict(plaza.MOOD['home'], ramaje=None, colgados=0, expo=.16, mojado=.5, sun=((-7, .8, 2.6), '#ff9a5a', 3.0, .05), sky=('#6a5aa8', '#e09a86', .50), fill=((-5, -13, 7), '#8a78c8', 420), win=(2.4, '#ffb84a'), bulb=22), (0, -7.4, 1.50), (0, 0, 1.78), 54)
def _(t):
    """La casa de Boti al caer la tarde: puerta, banco y una calle que se va."""
    plaza.ground(t.md); t.house(-.75, 1.5, 4.3, 4.3, 3, 0, 'azul', 'azul', .95, True, True, 2, 2, dcol='azul'); t.house(3.6, 6.2, 3.0, 3.8, 3, -.10, 'vino', 'verde', .9, True, True, 2, 2); t.house(1.7, 12.5, 3.2, 3.2, 3, .05, 'ocre', 'rojo', .8, True, False, 2, 1); t.house(5.4, 1.4, 3.2, 4.6, 3, .06, 'ocre', 'verde', .9, True, True, 2, 2); t.tree(2.15, 3.6, 1.35, .5, True, True, 600)
    x0 = -1.34; [box('tabla', (x0, -.95 + i * .13, .50), (1.55, .11, .05), t.wood, .015) for i in range(4)]; [box('tabla', (x0, -.40, .72 + i * .16), (1.55, .05, .12), t.wood, .015) for i in range(3)]; [box('pata', (x0 + k * .66, -.75, .24), (.07, .50, .48), t.iron, .01) for k in (-1, 1)]; [box('pata', (x0 + k * .66, -.40, .60), (.07, .06, 1.1), t.iron, .01) for k in (-1, 1)]
    [link(t.pot, (x, y, 0), (0, 0, x), k) for x, y, k in ((1.62, -.35, 2.6), (1.28, -.55, 1.9), (-.28, -.28, 1.9))]; t.bunting((-2.6, -.2, 4.0), (3.2, 3.6, 3.9), .55, 18, True)


@deco('desvan', dict(vista='ACES 2.0', sun=((3, -2, 7), '#ffd9a0', .3, .1), fill=((-3, -7, 5), '#8a78d0', 120), sky=('#4a3a6a', '#3a2430', .22), win=(0, '#ffb84a'), bulb=30, expo=.30), (0, -6.6, 1.55), (0, 0, 1.72), 48)
def _(t):
    """El desván de la abuela, con el baúl abierto delante."""
    w = t.wood; v = Mat('tablon', '#7a4a2a', .75); g = v.noise(3.2, 7, .62, stretch=(7, .5, 7)); v.set('Base Color', v.ramp(g, [(.3, '#4a2a1a'), (.6, '#855434'), (.85, '#a87448')])); v.bump(g, .45, .015); v2 = Mat('tablon2', '#6a4630', .8); g = v2.noise(3.2, 7, .62, stretch=(7, 7, .5)); v2.set('Base Color', v2.ramp(g, [(.3, '#3c2420'), (.6, '#6e4836'), (.85, '#8e6448')])); v2.bump(g, .45, .015); r = random.Random(8)
    for i in range(24): box('suelo', (-3.6 + i * .31, -2.6, -.03 + r.uniform(-.006, .006)), (.30, 9.5, .06), v, .008, 2)
    for i in range(24): box('fondo', (-3.6 + i * .31, 1.7 + r.uniform(-.01, .01), 2.5), (.30, .06, 5.2), v2, .008, 2)
    for k in (-1, 1):
        for i in range(12): a = i * .42; q = box('faldon', (k * (3.05 - a * .62), -1.6, 1.55 + a * .78), (.06, 7, .52), v2, .008, 2); q.rotation_euler.y = -k * .672
        for y in (1.2, -.9, -3.0): q = box('par', (k * 1.55, y, 3.25), (.15, .17, 5.0), w, .02); q.rotation_euler.y = -k * .672
        box('muñon', (k * 2.75, 0, .75), (.10, 6, 1.6), v2, .01)
    for y in (1.2, -.9): box('tirante', (0, y, 3.75), (3.0, .16, .18), w, .025)
    lz = Mat('claro', '#fff0c8'); lz.set('Emission Color', '#ffe6b0'); lz.set('Emission Strength', 7.); o = lathe('ventano', [(.0, .02), (.44, .02)], lz, 48, 0); o.rotation_euler.x = math.pi / 2; o.location = (0, 1.66, 3.05); o = tube('aro', [(math.sin(a) * .47, 1.62, 3.05 + math.cos(a) * .47) for a in np.linspace(0, TAU, 28, endpoint=False)], .055, w, 6, None, True); box('cruz', (0, 1.61, 3.05), (.05, .05, .9), w, .005); box('cruz', (0, 1.61, 3.05), (.9, .05, .05), w, .005)
    # trastos
    for x, y, z, sx, sz in ((-1.95, .9, .32, .95, .64), (-2.05, .95, .87, .75, .46), (2.0, 1.0, .40, .9, .80)): [box('caja', (x, y - .30, z + (j - 1) * sz / 3), (sx, .05, sz / 3 - .02), v, .01) for j in range(3)]; box('caja', (x, y, z), (sx - .04, .56, sz - .02), v2, .01)
    b = Mat('barril', '#a8612c', .5, coat=.2); b.bump(b.noise(5, 5, stretch=(5, 5, .4)), .3, .01); q = lathe('barril', [(.0, 0), (.33, 0), (.40, .16), (.445, .50), (.40, .84), (.33, 1.0), (.0, 1.0)], b, 40, 60); q.location = (1.75, -.05, 0); q.scale = (.85,) * 3
    for z in (.12, .33, .68, .88): rr = float(np.interp(z, [0, .16, .5, .84, 1.], [.33, .40, .445, .40, .33])); k = lathe('aro', [(rr + .004, z - .03), (rr + .016, z), (rr + .004, z + .03)], t.iron, 40, 0); k.location = q.location; k.scale = q.scale
    link(t.pot, (1.75, -.05, .85), (0, 0, 1), 1.9); az = cosas.tile(**cosas.TILE['norm']); [setattr(o, 'location', Vector((0, 0, -60))) for o in az]; [link(o, (2.0, .72, 1.02), (o.rotation_euler.x - .18, 0, .1), .42) for o in az]
    ld = [Mat('libro%d' % i, c, .6) for i, c in enumerate(('#a8283c', '#1f5fae', '#d89a2a', '#2a8a5a', '#6a3a9a'))]; [box('libro', (-2.0 + r.uniform(-.04, .04), .80, 1.13 + i * .085), (.46 + r.uniform(-.06, .05), .34, .078), ld[i % 5], .012, 2, (0, 0, r.uniform(-.2, .2))) for i in range(5)]
    aj = Mat('ajo', '#fbeee0', .45, sss=.2, ssss=.03); aj.set('Base Color', aj.ramp(aj.noise(5, 3, .5, stretch=(6, 6, .4)), [(.35, '#e8c8d0'), (.6, '#fff6ea')])); pm = Mat('nora', '#b81a1a', .28, coat=.5)
    for x, m, n in ((-1.02, aj, 12), (1.05, pm, 14)):
        tube('soga', [(x, -.98, 3.70), (x, -1.0, 3.30)], .012, Mat('esparto', '#d8b070', .8), 3)
        for i in range(n): a = i * 2.2; o = ball('bulbo', (x + math.cos(a) * .085, -1.0 + math.sin(a) * .085, 3.28 - i * .062), (.075, .075, .07) if m is aj else (.052, .052, .10), m, 3); o.rotation_euler = (r.uniform(-.4, .4), r.uniform(-.4, .4), 0)
    # el baúl
    cu = Mat('cuero', '#7a3a20', .45, coat=.3); cu.set('Base Color', cu.ramp(cu.noise(4, 6, .6), [(.3, '#5a2414'), (.65, '#8e4626'), (.9, '#b06a3c')])); cu.bump(cu.noise(22, 5), .3, .008); go = cosas.oro('laton', '#e8b040', .3); W, Y, P2, HH = 1.70, -1.55, .92, .78
    for y in (-P2 / 2, P2 / 2): box('panel', (0, Y + y, HH / 2 + .04), (W, .06, HH), cu, .02)
    for x in (-W / 2, W / 2): box('panel', (x, Y, HH / 2 + .04), (.06, P2, HH), cu, .02)
    box('base', (0, Y, .07), (W, P2, .06), cu, .01)
    for x in (-.55, .55): box('fleje', (x, Y - P2 / 2 - .035, HH / 2 + .04), (.10, .02, HH + .02), w, .008)
    for z in (.10, HH): box('fleje', (0, Y - P2 / 2 - .035, z), (W + .08, .025, .09), go, .008)
    box('cerradura', (0, Y - P2 / 2 - .05, HH - .10), (.20, .03, .24), go, .015); [ball('remache', (x * .17, Y - P2 / 2 - .052, z), .018, go, 2) for x in range(-5, 6) for z in (.10, HH)]; [box('cantonera', (k * W / 2, Y - P2 / 2 - .02, z), (.15, .07, .15), go, .015) for k in (-1, 1) for z in (.10, HH)]
    n = 22; V, F = [], []
    for i in range(n + 1):
        a = math.pi * i / n
        for x in (-W / 2, W / 2): V.append((x, -math.cos(a) * P2 / 2, math.sin(a) * .30))
    for i in range(n): F.append((i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2))
    F += [tuple(range(0, 2 * n + 2, 2)), tuple(range(1, 2 * n + 3, 2))[::-1]]; o = mesh('tapa', V, F, cu, False); mod(o, 'SOLIDIFY', thickness=.05); fo = Mat('forro', '#b8203c', .8, sheen=.4); T = [o, box('forro', (0, 0, .015), (W - .12, P2 - .12, .02), fo, .005)] + [tube('nervio', [(x, -math.cos(a) * (P2 / 2 + .012), math.sin(a) * .312) for a in np.linspace(0, math.pi, 12)], .032, go, 4) for x in (-.55, .55)]
    ta = group('tapadera', T); ta.rotation_euler.x = math.pi * .5 + .22 + math.pi; ta.location = (0, Y + P2 / 2 + .22, HH + .56); ta.rotation_euler.x = -(math.pi / 2 + .20)
    foco((0, Y, .20), (0, Y, 3), .7, 70, '#ffc860'); foco((0, 1.3, 3.2), (0, -1.9, .4), .55, 260, '#ffe0a8'); foco((-1.8, -5.0, 3.0), (0, -1.6, .7), 1.0, 300, '#ffd6a4'); foco((2.3, -4.2, 2.2), (.4, -1.4, .8), .9, 110, '#b8a4ff')


def pedestal(t, estado):
    """Pilar encalado con el tablero de azulejos en la cara de delante y, encima, la taza gigante de chocolate."""
    t.md['ramaje'] = None; plaza.plaza(t.md, 1080); y = -6.2; box('pilar', (0, y + .85, 1.85), (3.36, 1.7, 3.7), t.cal, .07, 4); box('basa', (0, y + .75, .16), (3.56, 1.9, .32), t.stone, .04); box('tapa', (0, y + .85, 3.73), (3.6, 1.95, .13), t.stone, .04)
    marco_(1.42, y - .02, 2.12); c = losetas([*TABLERO2], .585, 4, y - .04, 2.12, 0, estado); cy = y + .88
    w = Mat('taza', '#fffaf0', .10, coat=1., coatr=.02, sss=.2, ssss=.05); w.set('Base Color', w.mix(w.ramp(w.alto(.62, .66), [(0., 0.), (1., 1.)]), '#fffaf0', '#fffaf0')); w.borde('#dfeaff', .3); az = Mat('azul', '#1d45cc', .12, coat=1.)
    P = [lathe('taza', [(.0, .0), (.42, .0), (.46, .05), (.62, .20), (.86, .55), (.98, .98), (1.02, 1.10), (1.0, 1.13), (.96, 1.10), (.92, .95), (.7, .5), (.0, .3)], w, 128, 90), tube('asa', [(.90, 0, .86), (1.24, 0, .92), (1.36, 0, .62), (1.16, 0, .34), (.70, 0, .32)], .085, w, 12), lathe('plato', [(.0, .0), (.7, .0), (1.25, .07), (1.32, .11), (1.28, .12), (.7, .05), (.0, .04)], w, 128, 60)]
    for r, z in ((.992, 1.02), (.80, .45)): P.append(lathe('filo', [(r - .008, z - .025), (r + .012, z), (r + .004, z + .025)], az, 128, 0))
    ch = Mat('choco', '#3a1206', .42, coat=.18, coatr=.10, sss=.05, ssss=.02); ch.set('Base Color', ch.ramp(ch.noise(1.6, 3, .5, dist=2.2), [(.35, '#1e0702'), (.6, '#3a1206'), (.8, '#5a220a')])); ch.bump(ch.noise(1.8, 3, .5, dist=1.8), .5, .06); s = lathe('choco', [(.0, .93), (.5, .935), (.86, .93), (.925, .945), (.93, .90)], ch, 128, 40); P.append(s)
    for q in P: q.location = Vector((0, cy, 3.80)) + Vector((0, 0, 0 if q.name.startswith('plato') else .03))
    if estado != 'norm': foco((0, y - .6, 2.1), (0, y + 2, 2.1), 1.8, 24, '#ffc040')
    return c
TAZA = ((0, -18.6, 8.1), (0, -6.2, 3.42), 108)
@deco('taza', dict(plaza.MOOD['home'], ramaje=None), *TAZA)
def _(t): return pedestal(t, 'norm')
@deco('taza_on', dict(plaza.MOOD['home'], ramaje=None), *TAZA)
def _(t): return pedestal(t, 'sel')
# la taza de cerca: misma cámara con más teleobjetivo, para el arranque, el chapuzón y el final
@deco('taza_c', dict(plaza.MOOD['home'], ramaje=None), (0, -18.6, 8.1), (0, -6.2, 5.32), 172.8)
def _(t): return pedestal(t, 'norm')


@deco('cartel', dict(escenas.LUZ['molinos'], bulb=12), (0.1, -11.6, 1.35), (0, -4, 2.05), 56)
def _(t):
    escenas.molinos(t, random.Random(9)); y = -4.6; box('muro', (0, y + .25, 1.55), (3.6, .42, 3.1), t.cal, .06, 4); box('zoc', (0, y + .25, .16), (3.6, .5, .34), t.paint['azul'], .03); n = 19
    for i in range(n): link(t.tile, (-1.80 + i * .2, y - .05, 3.12), (.42, 0, 0), .98); link(t.tile, (-1.80 + i * .2, y + .55, 3.12), (.42, 0, math.pi), .98)
    for i in range(11): link(t.tile, (-1.9 + i * .36, y + .25, 3.32), (0, 0, -math.pi / 2), 1.1)
    c = losetas('VERBENA', .46, 7, y + .02, 2.52); [link(t.pot, (x, y - .3, 0), (0, 0, x), 1.9) for x in (-1.75, 1.75)]; return c


@deco('pan', dict(vista='ACES 2.0', sun=((3, 4, 6), '#ffb060', .4, .1), fill=((-4, -6, 5), '#6a4a8a', 40), sky=('#2a1420', '#1a0a14', .22), win=(0, '#ffb347'), bulb=0, expo=.15), (0, -3.4, 1.05), (0, 0, .62), 62, dof=(-.05, 3.5))
def _(t):
    te = Mat('mantel', '#c4122c', .85, sheen=.4); ck = te.node('TexChecker'); te.l.new(te.coord('Object', 1), ck.inputs['Vector']); ck.inputs['Scale'].default_value = 7; te.set('Base Color', te.mix(ck.outputs[1], '#d01c34', '#fff4e6')); te.bump(te.noise(90, 3), .3, .004, te.bump(te.noise(1.4, 3), .5, .06)); escenas.llano(te, -6, 1.5)
    v = Mat('terciopelo', '#4a1470', .8, sheen=1., sheenr=.3); v.set('Base Color', v.ramp(v.noise(4, 4), [(.3, '#3a0e5a'), (.7, '#64249a')])); o = ball('cojin', (0, 0, .20), 1, v, 6)
    for q in o.data.vertices:
        c = q.co.copy(); k = (abs(c.x) ** 4 + abs(c.y) ** 4) ** .25 + 1e-6; e = math.hypot(c.x, c.y) / k; h = c.z; q.co = Vector((c.x * e * .76, c.y * e * .58, h * .20 - .05 * math.exp(-(c.x ** 2 + c.y ** 2) / .16) * (h > 0) + .010 * noise.noise(c * 5)))
    go = cosas.oro('borla'); [ball('b', (sx * .70, sy * .52, .20), .045, go, 4) for sx in (-1, 1) for sy in (-1, 1)]; tube('cordon', [(math.copysign(abs(math.cos(a)) ** .5, math.cos(a)) * .765, math.copysign(abs(math.sin(a)) ** .5, math.sin(a)) * .585, .20) for a in np.linspace(0, TAU, 60, endpoint=False)], .016, go, 6, None, True)
    P = barra(1.9, .235, None, 8, .30); g = group('cuscurro', P); g.rotation_euler = (.10, -.10, .74); g.location = (-.44, -.36, .50); r = random.Random(3); mg = corteza('migaja')
    for i in range(46): a = r.uniform(0, TAU); d = r.uniform(.30, 1.5); q = rock('m%d' % i, r.uniform(.006, .02), mg, i, 1); q.location = (math.cos(a) * d, -abs(math.sin(a)) * d * .7 - .2, .012 if d > .78 else .33)
    foco((-.7, -.9, 3.2), (0, 0, .4), .35, 95, '#ffe2b0'); foco((1.8, 1.6, 1.8), (0, 0, .5), .6, 60, '#ff9a4a'); foco((-2.0, 1.4, 1.2), (0, 0, .5), .6, 24, '#8a6aff')


# ---------------------------------------------------------------- foto
INTERIOR = {'desvan'}


def sella(b):
    """En un interior no hay cielo: las rendijas entre tablas por las que se ve el vacío se rellenan con lo de al lado, más oscuro."""
    from PIL import Image; from scipy.ndimage import distance_transform_edt as edt, binary_dilation as crece
    J = json.load(open(b + '.json')); im = np.array(Image.open(b + '.png')).astype(np.float32); hueco = im[..., 3] < 252; ancho = crece(hueco, iterations=2); d, (iy, ix) = edt(ancho, return_indices=True)
    im = im[iy, ix]; im[hueco, :3] *= .72; im[..., 3] = 255; Image.fromarray(im.astype(np.uint8)).save(b + '.png')
    f = np.fromfile(b + '.prof', '<f2').reshape(J['h'], J['w'])[iy, ix]; f.tofile(b + '.prof')
    P = np.fromfile(b + '.pos', '<f4').reshape(J['ph'], J['pw'], 3); m = crece(np.isnan(P[..., 0]) | ancho[2::4, 2::4][:J['ph'], :J['pw']]); _, (jy, jx) = edt(m, return_indices=True); P[jy, jx].astype('<f4').tofile(b + '.pos')


def haz(nombre, sal, W, spp, solo_fondo=False):
    fn, md, cam, mira, lente, k = S_[nombre]; t0 = time.time(); H = round(W * 16 / 9); S = reset(spp); S.cycles.max_bounces = 5; S.cycles.adaptive_threshold = .03; md = dict(md); plaza.R.seed(11); plaza.sky_and_sun(md); cen = fn(plaza.Town(md)); o = plaza.camera(W, H, mira, cam, lente); c = o.data
    if k.get('dof'): c.dof.use_dof = True; c.dof.focus_distance = abs(k['dof'][0] - cam[1]) if k['dof'][0] is not None else 5; c.dof.aperture_fstop = k['dof'][1]
    if solo_fondo: S.cycles.samples = 4; S.cycles.max_bounces = 0; S.cycles.use_denoising = False
    v = bpy.context.view_layer; v.use_pass_emit = v.use_pass_position = True; i = S.render.image_settings; i.media_type = 'MULTI_LAYER_IMAGE'; i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '32'; b = f'{sal}/{nombre}'; t1 = time.time(); shoot(b + '.exr')
    import OpenEXR; ch = {n: np.asarray(q.pixels, np.float32) for p in OpenEXR.File(b + '.exr', separate_channels=True).parts for n, q in p.channels.items()}; g = lambda s: ch['ViewLayer.' + s]; pos = np.dstack([g('Position.' + a) for a in 'XYZ']); a = g('Combined.A'); pos = pos / np.maximum(a, .02)[..., None]      # el cielo cuenta como cero en la media de cada píxel
    dist = np.where(a > .4, np.linalg.norm(pos - np.array(cam, np.float32), axis=2), 80.)
    if solo_fondo: np.where(a > .4, dist, 90.).astype('<f2').tofile(b + '.prof'); os.remove(b + '.exr'); print('FONDO', nombre, round(time.time() - t0), flush=True); return
    lee = revelado.lee; revelado.lee = lambda f: (np.dstack([g('Combined.' + q) for q in 'RGBA']), np.dstack([g('Emission.' + q) for q in 'RGB']), dist); revelado.revela(b, md); revelado.lee = lee
    pos[a < .4] = np.nan; q = pos[2::4, 2::4]; q.astype('<f4').tofile(b + '.pos'); np.where(np.isnan(pos[..., 0]), 90., dist).astype('<f2').tofile(b + '.prof'); os.remove(b + '.exr')
    json.dump(dict(w=W, h=H, pw=q.shape[1], ph=q.shape[0], cam=cam, mira=mira, lente=lente, puntos=cen), open(b + '.json', 'w')); print('HECHO', nombre, 'modelo', round(t1 - t0), 'render', round(time.time() - t1), flush=True)
    if nombre in INTERIOR: sella(b)


if __name__ == '__main__':
    sal, cu = sys.argv[1], sys.argv[2]; W = int(sys.argv[3]) if len(sys.argv) > 3 else 1188; spp = int(sys.argv[4]) if len(sys.argv) > 4 else 14; os.makedirs(sal, exist_ok=True)
    for n in (S_ if cu == 'todo' else cu.split(',')): haz(n, sal, W, spp, 'solo-fondo' in sys.argv)
