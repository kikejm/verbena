"""Escenarios de juego de cada zona del camino, con la misma cámara que la plaza.
Uso: escenas.py zona capa salida.png ancho muestras   (zona: huerto puerto molinos sierra nevada feria; capa: plaza | lomas)"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import mapa, plaza, time, json, os
from mapa import *
from vida import movil, todo

LUZ = {
    'huerto':  dict(bruma=('#d4f0d8', .004), musgo='#6f8038', sun=((-7, -6.5, 8.5), '#fff0c8', 5.4, .03), fill=((8, -12, 6), '#c8ecd0', 480), sky=('#c8ecf0', '#f0f4d8', .85), win=(.1, '#ffb84a'), bulb=3, expo=.0),
    'puerto':  dict(bruma=('#b4e8fa', .004), sun=((-6, -7, 10), '#fff8e6', 5.6, .02), fill=((8, -12, 6), '#bfeaff', 520), sky=('#90dcf6', '#f0fbf0', 1.0), win=(.0, '#ffb84a'), bulb=0, expo=-.05),
    'molinos': dict(vista='ACES 2.0', bruma=('#ffb470', .005), sun=((-7, -4.5, 4.2), '#ffbe78', 6.0, .04), fill=((8, -13, 7), '#ffc8c0', 560), sky=('#ffc0a0', '#ffd8a8', .66), win=(1.0, '#ffb84a'), bulb=12, expo=.0),
    'sierra':  dict(ramaje=7, mojado=.5, humedad=.1, bruma=('#a8d0fa', .006), musgo='#5f7f58', sun=((-6, -6, 9), '#fff4e4', 5.0, .03), fill=((8, -12, 6), '#c4dcff', 520), sky=('#a8d0ff', '#e8f4f8', .95), win=(.3, '#ffb84a'), bulb=6, expo=-.02),
    'nevada':  dict(mojado=.55, humedad=.0, bruma=('#c4d0ff', .006), sun=((-7, -5, 5), '#ffd8c8', 3.6, .05), fill=((8, -12, 7), '#b8ccff', 560), sky=('#a8b8f0', '#ffd8dc', .85), win=(3.5, '#ffb347'), bulb=40, expo=-.02),
    'ronda':   dict(bruma=('#cfe4f8', .004), sun=((-7, -6, 7.5), '#ffeac4', 5.4, .03), fill=((8, -12, 6), '#cfe0ff', 500), sky=('#bcdcff', '#fbeed8', .85), win=(.1, '#ffb84a'), bulb=3, expo=-.04),
    'sevilla': dict(vista='ACES 2.0', bruma=('#ffc8a0', .0035), mojado=.3, humedad=.05, sun=((-7, -5.5, 5.5), '#ffd49a', 6.0, .03), fill=((8, -13, 7), '#ffd0c0', 560), sky=('#ffc4a8', '#ffe0b8', .7), win=(.9, '#ffb84a'), bulb=10, expo=.02),
    'carnaval': dict(bruma=('#c0e8fa', .0035), sun=((-7, -7, 9), '#fff4da', 5.6, .02), fill=((8, -12, 6), '#cfeaff', 520), sky=('#9cdcf8', '#fdf3e2', .95), win=(.1, '#ffb84a'), bulb=4, expo=-.05),
    'hogueras': dict(estrellado=(('#4a2a8a', '#ff8a6a'), .9), vista='ACES 2.0', bruma=('#b0609a', .005), mojado=.7, colgados=.5, sun=((-7, -5, 7), '#ffb8a8', 1.5, .05), fill=((8, -13, 7), '#8a8cf0', 620), sky=('#4a40a8', '#e08aa0', .5), win=(3.2, '#ffb347'), bulb=45, expo=.25),
    'palacio': dict(estrellado=(('#2a3a90', '#7a78d0'), .8), vista='ACES 2.0', bruma=('#5a70c0', .0045), sun=((-6, -7, 9), '#b4c4ff', 1.7, .04), fill=((7, -13, 7), '#6a78d8', 330), sky=('#30408f', '#7f78b8', .5), win=(4., '#ffb347'), bulb=30, expo=.35),
    'feria':   dict(estrellado=(('#2a1a7a', '#8a4ad0'), .8), vista='ACES 2.0', bruma=('#5a3a9a', .009), mojado=.8, colgados=.8, sun=((6, 4, 8), '#a08cff', .7, .03), fill=((-6, -13, 6), '#7a48d0', 420), sky=('#34207a', '#6a3a9a', .42), win=(5.5, '#ffb347'), bulb=70, expo=.42),
}


def nevar(m, a=.42, b=.66):
    """Nieve en todo lo que mira hacia arriba."""
    i = m.b.inputs['Base Color']; src = i.links[0].from_socket if i.links else tuple(i.default_value); g = m.node('NewGeometry'); s = m.node('SeparateXYZ'); m.l.new(g.outputs['Normal'], s.inputs[0]); n = m.math('ADD', s.outputs[2], m.math('MULTIPLY', m.math('SUBTRACT', m.noise(5, 5), .5), .3)); q = m.node('MixRGB'); m.l.new(m.ramp(n, [(a, 0.), (b, 1.)]), q.inputs[0])
    if hasattr(src, 'node'): m.l.new(src, q.inputs[1])
    else: q.inputs[1].default_value = src
    q.inputs[2].default_value = lin('#fbfdff'); m.l.new(q.outputs[0], i)


def detras(g): mapa.movil.__globals__['MOV'][-1]['z'] = 0; return g
def sitio(g, x, y, k=1., rot=0., z=0.): g.location = (x, y, z); g.scale = (k,) * 3; g.rotation_euler.z += rot; return g
def llano(m, y0=-20, y1=40, x=40, z=0., nx=1): o = mesh('llano', [(-x, y0, z), (x, y0, z), (x, y1, z), (-x, y1, z)], [(0, 1, 2, 3)], m, False); return o


def cesped(cols, h=1.):
    m = Mat('cesped', rough=.95, sheen=.3); n = m.noise(.7, 7, .6); m.set('Base Color', m.mix(m.ramp(m.noise(9, 6, .7), [(.35, 0.), (.75, .6)]), m.ramp(n, [(.3, cols[0]), (.5, cols[1]), (.72, cols[2])]), cols[2])); m.mugre(cols[0], .5, .7); m.bump(m.math('ADD', m.noise(16, 8, .7), m.math('MULTIPLY', m.noise(3, 4), .8)), .7, .06); return m


def senda_(md, c, w=2.0, esc=2.6):
    """Camino de losas por el centro."""
    m = Mat('losas', rough=.8); losas(m, esc, (c[0], c[1], c[0]), c[2], md.get('mojado', 0.), 1., md.get('musgo'), md.get('humedad')); m.mugre(c[2], .3, .6)
    V, F = [], []; ys = np.linspace(-14, 26, 120)
    for i, y in enumerate(ys): x = .5 * math.sin(y * .35); k = w * (1 + .05 * math.sin(y * 3.1)); V += [(x - k, y, .012), (x + k, y, .012)]; F += [(i * 2 - 2, i * 2 - 1, i * 2 + 1, i * 2)] if i else []
    return mesh('losas', V, F, m)


def poste_(t, h): return group('poste', [tube('poste', [(0, 0, 0), (0, 0, h)], .055, t.paint['blanco'], 6), ball('b0', (0, 0, h + .05), .11, t.paint['ocre'], 3)])


def hierba(rn, n, cols, zona, flor=(), tam=(.18, .34), libre=lambda x, y: True):
    m = Mat('hierba', cols[1], .6, sss=.1, ssss=.02); m.set('Base Color', rnd_ramp(m, [(.0, cols[0]), (.5, cols[1]), (1., cols[2])])); m.trasluz(.35); P = []; r = random.Random(5)
    for i in range(11): a = r.uniform(0, TAU); l = r.uniform(.6, 1.); P.append(tube('h', [(0, 0, 0), (math.cos(a) * .2 * l, math.sin(a) * .2 * l, .6 * l), (math.cos(a) * .5 * l, math.sin(a) * .5 * l, 1.0 * l)], .06, m, 3, [1, .8, .1]))
    g = join('mata', P); g.location.z = -60; Fl = []
    for c in flor: q = Mat('flor' + c, c, .5, sss=.2, ssss=.02); y = Mat('boton', '#ffb52e', .5); o = join('flor', [ball('p', (math.cos(a) * .4, math.sin(a) * .4, .95), (.34, .26, .10), q, 2, (0, 0, a)) for a in np.linspace(0, TAU, 5, endpoint=False)] + [ball('b', (0, 0, 1.0), (.22, .22, .14), y, 2), tube('t', [(0, 0, 0), (0, 0, .95)], .05, m, 3)]); o.location.z = -60; Fl.append(o)
    k = 0
    while k < n:
        x, y = rn.uniform(*zona[0]), rn.uniform(*zona[1]) ; y = zona[1][0] + (y - zona[1][0]) ** 1.
        if not libre(x, y): k += .2; continue
        link(rn.choice(Fl) if Fl and rn.random() < .22 else g, (x, y, 0), (0, 0, rn.uniform(0, 6)), rn.uniform(*tam)); k += 1


def valla(t, x0, y0, x1, y1, n, col='blanco'):
    a, b = Vector((x0, y0, 0)), Vector((x1, y1, 0)); an = math.atan2(y1 - y0, x1 - x0)
    for i in range(n + 1): p = a.lerp(b, i / n); box('estaca', (p.x, p.y, .42), (.11, .06, .84), t.paint[col], .02, rot=(0, 0, an))
    for z in (.30, .62): c = (a + b) / 2; box('liston', (c.x, c.y + .02, z), ((b - a).length, .05, .09), t.paint[col], .015, rot=(0, 0, an))


def monigote(t):
    """Muñeco de nieve."""
    n = Mat('nievem', '#ffffff', .6, sss=.5, ssss=.10, sssr=(.55, .75, 1.)); n.bump(n.noise(14, 5), .2, .01); k = Mat('carbon', '#241820', .5); z = Mat('zanahoria', '#ff8a1e', .5, sss=.2); b = t.paint['rojo']; P = [ball('a', (0, 0, .42), .50, n, 5), ball('b', (0, 0, 1.10), .36, n, 5), ball('c', (0, 0, 1.62), .27, n, 5), tube('nariz', [(0, -.24, 1.62), (.02, -.56, 1.60)], .06, z, 6, [1, .1])] + [ball('o', (s * .10, -.235, 1.70), .036, k, 2) for s in (-1, 1)] + [ball('bt', (0, -.35 - .02 * i, 1.22 - i * .16), .036, k, 2) for i in range(3)]
    P += [ball('bo', (math.sin(a) * .13, -.235 + .02 * abs(a), 1.56 - math.cos(a) * .06), .020, k, 2) for a in (-.9, -.45, 0, .45, .9)] + [tube('buf', [(math.sin(a) * .25, -math.cos(a) * .25, 1.40) for a in np.linspace(0, TAU, 20, endpoint=False)], .075, b, 6, None, True), tube('buf2', [(.14, -.24, 1.38), (.20, -.34, 1.18), (.17, -.38, .96)], .07, b, 6)] + [tube('br', [(s * .32, 0, 1.16), (s * .60, -.05, 1.38), (s * .78, -.05, 1.62)], .028, t.wood, 4) for s in (-1, 1)]
    return group('monigote', P + [lathe('ala', [(.0, 1.80), (.34, 1.80), (.34, 1.84), (.23, 1.85), (.22, 2.16), (.0, 2.18)], k, 40, 0), lathe('cinta', [(.232, 1.86), (.232, 1.94)], b, 40, 0)])


def chimenea(t, x, y, z, r=0., k=1.):
    """Chimenea con humo."""
    g = group('chimenea', [box('c', (0, 0, 0), (.42, .42, .9), t.stone, .02), box('c2', (0, 0, .48), (.54, .54, .12), t.stone, .02)]); g.location = (x, y, z); g.rotation_euler.z = r; g.scale = (k,) * 3; return movil('humo', g, (0, 0, .6), s=k)


def farola(t, h=2.6):
    P = [lathe('pie', [(.0, 0), (.18, 0), (.18, .08), (.09, .16), (.05, .30), (.045, h), (.0, h)], t.iron, 24, 0), lathe('luz', [(.0, h), (.09, h), (.17, h + .32), (.0, h + .32)], t.bulb, 6, 0, smooth=False), lathe('gorro', [(.22, h + .32), (.05, h + .48), (.0, h + .54)], t.iron, 6, 0, smooth=False)]; g = group('farola', P)
    if t.md['bulb'] > 10: L = D.lights.new('p', 'POINT'); L.energy = 55; L.color = lin('#ffb45a')[:3]; L.shadow_soft_size = .15; q = D.objects.new('p', L); bpy.context.scene.collection.objects.link(q); q.location = (0, -.05, h + .1); q.parent = g
    return g


def palmera(t, seed=0):
    pal = Mat('palma', '#2f9a4a', .45, sss=.1, ssss=.02); pal.set('Base Color', pal.ramp(pal.noise(4, 4), [(.3, '#1f7a3a'), (.7, '#5fc04a')])); pal.trasluz(.3); P = [tube('t', [(0, 0, 0), (.16, 0, 1.2), (.08, 0, 2.4), (.26, 0, 3.4)], .13, t.wood, 10, [1.4, .95, .85, .7])]; rn = random.Random(seed)
    for a in np.linspace(0, TAU, 11, endpoint=False):
        L = rn.uniform(1.3, 1.75); dr = rn.uniform(.5, .95); q = [Vector((.26 + math.cos(a) * L * u, math.sin(a) * L * u, 3.4 + .75 * u - (dr + .75) * u * u * 1.25)) for u in np.linspace(0, 1, 12)]; P.append(tube('nervio', q, .03, pal, 4, list(np.linspace(1, .3, 12)))); sd = Vector((-math.sin(a), math.cos(a), 0))
        for i in range(1, 12):
            for s in (-1, 1): l = .42 * math.sin(math.pi * (.12 + .84 * i / 12)) ** .7; b = q[i]; d = (q[i] - q[i - 1]).normalized(); P.append(mesh('foliolo', [b - d * .05, b + d * .05, b + sd * s * l + d * l * .45 - Vector((0, 0, l * .40))], [(0, 1, 2)], pal, False))
    P += [ball('coco', (.26 + math.cos(a) * .15, math.sin(a) * .15, 3.28), .11, Mat('coco%d' % i, '#7a4a24', .6), 3) for i, a in enumerate((0, 2.1, 4.2))]; return group('palmera', P)


# ---------------------------------------------------------------- primer plano
def huerto(t, rn):
    llano(cesped(('#3f8a2c', '#63ad3a', '#93cc56'))); senda_(t.md, ('#c98f5a', '#e8bf8c', '#8f5f3a')); t.house(4.7, 1.2, 2.9, 3.6, 3, .20, 'ocre', 'verde', .95, True, True, 2, 2, dcol='verde'); t.house(-5.0, 4.8, 3.0, 2.8, 3, -.16, 'azul', 'azul', .9, True, False, 2, 1, dcol='azul')
    for x, y, h, r in ((-3.35, .3, 2.0, .92), (-4.4, 2.4, 2.1, .85), (3.0, 3.8, 1.9, .72), (-2.5, 5.2, 1.8, .65), (2.2, 6.9, 1.7, .6), (-1.9, 8.6, 1.6, .55), (3.6, 7.8, 1.9, .7), (3.15, -2.0, 1.75, .74), (-3.9, 7.8, 1.9, .7)): t.tree(x, y, h, r, True, False, 1300 if y < 1 else 700)
    chimenea(t, -4.6, 5.4, 3.5, -.16, .85); t.stall(-3.75, -2.9, .30, 'verde'); valla(t, 2.4, .2, 3.4, 5.0, 11); valla(t, -2.4, 2.2, -1.9, 7.4, 11)
    for x, y in ((3.55, -3.6), (4.2, -3.2), (3.9, -4.1)):
        box('caja', (x, y, .20), (.62, .46, .36), t.wood, .02, rot=(0, 0, .2)); o = proto(ball('n', (0, 0, -60), .10, t.orange, 3)); [link(o, (x + (i % 4 - 1.5) * .14, y + (i // 4 - .5) * .17, .42 + rn.uniform(0, .04)), (0, 0, 0)) for i in range(8)]
    hierba(rn, 2600, ('#2f7a28', '#5cae3a', '#a0d45a'), ((-6, 6), (-9, 12)), ('#ffffff', '#ffd23f', '#ff5a8a'), libre=lambda x, y: abs(x - .5 * math.sin(y * .35)) > 1.95); t.bunting((-3.2, -.8, 3.7), (3.3, -.4, 3.8), .7, 22)
def mar():
    mr = Mat('mar', '#1390c8', .10, coat=.6, coatr=.04); mr.set('Base Color', mr.ramp(mr.noise(.6, 5, stretch=(1, 3, 1)), [(.3, '#0f7ab8'), (.55, '#1fa8d8'), (.75, '#6fe0e8')])); mr.bump(mr.math('ADD', mr.noise(2.2, 6, stretch=(1, 3, 1)), mr.math('MULTIPLY', mr.noise(9, 4, .6, stretch=(1, 3, 1)), .22)), .4, .10); mr.rug(mr.noise(.8, 5), .06, .30); llano(mr, -4., 90, 120, .03); es = Mat('espuma', '#f8fffc', .6)
    for k, y in enumerate((10.3, 11.6)): tube('ola', [(x, y + .16 * math.sin(x * 1.3 + k * 2) + .08 * math.sin(x * 3.1 + k), .05) for x in np.linspace(-14, 14, 120)], (.06, .05)[k], es, 4)
def puerto(t, rn):
    ar = Mat('arena', rough=.95); ar.set('Base Color', ar.ramp(ar.noise(1.2, 7), [(.3, '#e2b878'), (.6, '#f4d8a0'), (.8, '#fff0c8')])); ar.bump(ar.math('ADD', ar.noise(3, 6), ar.math('MULTIPLY', ar.noise(40, 3), .4)), .5, .06); ar.mugre('#c08a50', .4, .7); llano(ar, -20, 9.5)
    tube('ola', [(x, 9.35 + .16 * math.sin(x * 1.3) + .08 * math.sin(x * 3.1), .05) for x in np.linspace(-12, 12, 120)], .10, Mat('espuma', '#f8fffc', .6), 4)
    tb = Mat('tabla', '#d8a56a', .6); tb.set('Base Color', tb.mix(tb.ramp(tb.noise(3, 6, .6, stretch=(.6, 8, 1)), [(.35, 0.), (.7, .7)]), rnd_ramp(tb, [(.0, '#d29a5c'), (.5, '#e6b87c'), (1., '#f4d09c')]), '#a86e3c')); tb.mugre('#9a6438', .06, .7); ve = tb.noise(4, 7, .66, stretch=(.6, 8, 1), dist=.8); tb.set('Base Color', tb.mix(tb.ramp(ve, [(.3, .35), (.48, 0.)]), tb.base(), '#b0743c', 'MULTIPLY')); moj = tb.ramp(tb.noise(.55, 5, .6), [(.46, 0.), (.60, 1.)]); tb.set('Base Color', tb.mix(tb.math('MULTIPLY', moj, .3), tb.base(), '#b08a68', 'MULTIPLY')); tb.set('Roughness', tb.mix(moj, tb.ramp(ve, [(.3, .8), (.7, .5)]), .12)); tb.bump(ve, .45, .014); n = 0
    for y in np.arange(-12, 9.6, .34): box('tablon', (.06 * math.sin(n * 7), y, .06), (4.1 + .12 * math.sin(n * 3), .31, .08), tb, .015); n += 1
    for y in np.arange(-10, 9.6, 2.4):
        for s in (-1, 1): lathe('pilote', [(.13, 0), (.13, .62), (.0, .64)], t.paint['blanco'], 16, 0).location = (s * 2.15, y, 0)
    for s in (-1, 1): tube('maroma', [(s * 2.15, y0 + u * 2.4, .52 - .16 * math.sin(math.pi * u)) for y0 in np.arange(-10, 7, 2.4) for u in np.linspace(0, .9, 6)], .03, Mat('soga%d' % s, '#e6c48c', .8), 4)
    t.house(-4.75, 1.0, 2.7, 4.4, 3, -.22, 'azul', 'azul', .9, True, True, 2, 2, dcol='azul'); t.house(-4.6, 5.2, 2.4, 3.4, 3, -.12, 'turq', 'rojo', .8, True, True, 2, 2, dcol='rojo'); sitio(mapa.faro(t), 4.3, 4.2, 1.45); t.house(5.4, .2, 2.4, 2.7, 3, .26, 'rojo', 'azul', .8, True, False, 2, 1, dcol='azul'); sitio(palmera(t, 1), 3.35, 1.4, 1., .4); sitio(palmera(t, 2), -3.0, 3.4, .85, 2.2); sitio(palmera(t, 3), 2.9, 7.4, .8, 1.)
    sitio(mapa.barca(t, 'rojo', False), 3.7, -1.9, 1.35, -.5); sitio(mapa.barca(t, 'azul', True), -3.1, 8.0, 1.1, .7); sitio(mapa.sombrilla(t, 'rojo'), -3.6, -1.3, 1.25, .2); sitio(mapa.sombrilla(t, 'azul'), 3.7, -4.6, 1.2, -.3); t.stall(-3.95, -4.2, .30, 'azul'); sombra_palma(t); t.bunting((-3.3, -.2, 3.9), (3.5, .4, 3.6), .7, 22)
def sombra_palma(t):
    """Dos copas de palmera fuera de plano: solo se ve la sombra de sus hojas en las tablas. Hojas tupidas y sin tronco."""
    d = Vector(t.md['sun'][0]); d /= d.z; pal = Mat('sombrapalma', '#2f9a4a', .6)
    for x, y, r, alto, giro in ((-1.5, -5.9, 2.1, 1.7, .3), (2.0, -9.0, 2.2, 1.4, 1.0)):
        V, F, c = [], [], Vector((x, y, 0)) + d * alto
        for a in np.linspace(0, TAU, 9, endpoint=False) + giro:
            L = r * rn.uniform(.85, 1.1); cur = rn.uniform(-.35, .35); eje = lambda u: c + Vector((math.cos(a + cur * u) * L * u, math.sin(a + cur * u) * L * u, .35 * u - .6 * u * u))
            for u in np.linspace(.06, 1, 34):
                b, e = eje(u - .02), eje(u + .012); av = (e - b).normalized(); la = av.cross(Vector((0, 0, 1))).normalized(); l = r * .30 * math.sin(math.pi * (.10 + .86 * u)) ** .75
                for s in (-1, 1): k = len(V); V += [b, e, b + (la * s * .86 + av * .62) * l]; F.append((k, k + 1, k + 2))
            for u in np.linspace(0, .97, 20): b, e = eje(u), eje(u + .05); la = (e - b).cross(Vector((0, 0, 1))).normalized() * .022; k = len(V); V += [b - la, b + la, e + la, e - la]; F.append((k, k + 1, k + 2, k + 3))
        o = mesh('sombrapalma', V, F, pal, False); o.visible_camera = o.visible_glossy = False
def molinos(t, rn):
    llano(cesped(('#c08a34', '#dcb052', '#f4d888'))); senda_(t.md, ('#c98a68', '#eebf98', '#94583e')); sitio(mapa.molino(t), 3.9, 2.4, 1.75, .28); sitio(mapa.molino(t), -4.1, 5.4, 1.6, -.25); sitio(mapa.molino(t), 1.9, 11., 1.3, .1); t.house(-4.75, .5, 2.8, 3.0, 3, -.22, 'azul', 'azul', .95, True, True, 2, 2, dcol='azul'); t.house(5.3, 7.0, 2.6, 2.6, 3, .1, 'rojo', 'verde', .8, True, False, 2, 1)
    tr = Mat('trigo', '#f0c04a', .7, sheen=.3); tr.set('Base Color', rnd_ramp(tr, [(.0, '#d09a30'), (.6, '#f4cc5c'), (1., '#ffe08a')])); tr.trasluz(.35, '#ffd060'); e = join('espiga', [tube('t', [(0, 0, 0), (.02, 0, .5), (.05, 0, .85)], .012, tr, 3)] + [ball('g', (.05 + (i % 2 - .5) * .04, 0, .72 + i * .035), (.026, .022, .036), tr, 1) for i in range(8)]); e.location.z = -60
    for i in range(2600):
        x, y = rn.uniform(-6, 6), rn.uniform(-7, 9)
        if abs(x) > 2.35 + .35 * math.sin(y): link(e, (x, y, 0), (rn.uniform(-.15, .15), rn.uniform(-.15, .15), rn.uniform(0, 6)), rn.uniform(.8, 1.25))
    pj = Mat('paja', '#f2c24a', .8, sheen=.3); w = pj.node('TexWave', wave_type='RINGS', rings_direction='X'); pj.l.new(pj.coord('Object'), w.inputs['Vector']); w.inputs['Scale'].default_value = 3; pj.set('Base Color', pj.ramp(w.outputs[1], [(.2, '#c8902c'), (.7, '#ffdc78')])); pj.bump(pj.noise(30, 5), .5, .02)
    for x, y, r in ((3.6, -2.2, .4), (-3.5, -1.9, -.5), (-3.9, -4.2, .3), (4.0, -4.8, -.2)): o = lathe('bala', [(.0, -.55), (.62, -.55), (.66, -.48), (.66, .48), (.62, .55), (.0, .55)], pj, 60, 0); o.rotation_euler = (0, math.pi / 2, r); o.location = (x, y, .64)
    sitio(poste_(t, 3.5), 2.75, -1.2); t.bunting((-3.3, -.8, 3.4), (2.75, -1.2, 3.5), .6, 22); t.bunting((-3.3, -.2, 3.9), (-2.2, 6.4, 3.4), .4, 14, True)
def sierra(t, rn, nieve=False):
    if nieve: g = Mat('nieve', '#ffffff', .75, sss=.5, ssss=.14, sssr=(.55, .75, 1.)); g.set('Base Color', g.ramp(g.noise(.8, 6), [(.3, '#dfe8fb'), (.6, '#fbfdff')])); g.bump(g.math('ADD', g.noise(2.5, 7), g.math('MULTIPLY', g.noise(30, 4, .7), .12)), .6, .12); g.rug(g.noise(40, 3), .3, .85, .4, .6)
    else: g = cesped(('#2f7a4e', '#4f9e5c', '#8cc878'))
    llano(g); senda_(t.md, ('#a8a4ac', '#dcd8d8', '#74707c') if not nieve else ('#b8bccc', '#e4e8f4', '#8c90ac')); pm = Mat('pino', '#1f6a4a', .7); pm.set('Base Color', rnd_ramp(pm, [(.0, '#175a40'), (.5, '#2a7f52'), (1., '#4c9c5c')])); pm.mugre('#0c3a2c', .45, .8); pm.bump(pm.noise(9, 6, .7), .7, .05); pm.trasluz(.18, '#6fc060')
    if nieve: nevar(pm, .30, .62); [nevar(m) for m in (t.teja, t.wood, t.stone, t.iron, t.cal, t.leaf, t.clay, t.red, t.pink, *t.paint.values(), *t.lona.values())]
    p = mapa.pino(pm, t.wood); p.location.z = -60
    for x, y, k in ((-3.25, .6, 1.5), (-4.2, 2.6, 1.9), (3.2, 2.4, 1.55), (4.4, 4.2, 2.1), (-2.7, 5.0, 1.45), (2.5, 6.4, 1.5), (-3.8, 7.0, 2.), (3.6, 8.6, 2.), (-2.2, 9.5, 1.5), (2.0, 11., 1.6), (3.3, -2.3, 1.15), (-5.4, -1.0, 1.6), (5.6, -1.6, 1.5)): link(p, (x, y, 0), (0, 0, x), k)
    if nieve: t.house(4.85, .7, 2.9, 3.7, 3, .20, 'rojo', 'verde', 1.1, True, True, 2, 2, dcol='rojo'); t.house(-4.9, 4.4, 2.8, 3.4, 3, -.14, 'azul', 'azul', 1.1, True, True, 2, 2, dcol='azul'); t.tower(2.7, 7.6, .06); chimenea(t, 4.3, 1.4, 4.7, .2); chimenea(t, -4.5, 5.2, 4.3, -.14, .9); sitio(monigote(t), -3.25, -1.9, 1.05, .35); sitio(farola(t), 2.6, .0, 1.1); sitio(farola(t), -2.45, 3.0, 1.1); t.stall(-4.1, -4.4, .30, 'rojo', goods='rojo')
    else: sitio(mapa.castillo(t), -4.3, 4.6, 1.75, -.12); t.house(4.85, .7, 2.9, 3.7, 3, .20, 'vino', 'verde', 1.1, True, True, 2, 2, dcol='verde'); t.house(5.0, 6.4, 2.8, 3.0, 3, .1, 'azul', 'rojo', 1.0, True, True, 2, 2); chimenea(t, 4.3, 1.4, 4.7, .2); chimenea(t, 4.5, 7.0, 3.9, .1, .9); t.stall(-3.85, -2.9, .30, 'rojo', goods='rojo'); valla(t, 2.4, 1.0, 2.6, 5.4, 11, 'ocre'); hierba(rn, 2300, ('#2f7a4a', '#58a058', '#94c870'), ((-6, 6), (-9, 12)), ('#ffffff', '#8a6af0', '#ffd23f'), libre=lambda x, y: abs(x - .5 * math.sin(y * .35)) > 1.95)
    rc = Mat('roca', '#8a8a98', .8); rc.set('Base Color', rc.ramp(rc.noise(3, 6), [(.3, '#6a6a80'), (.7, '#b0acb8')])); rc.mugre('#4a4660', .3, .7); rc.bump(rc.noise(6, 8, .72), .7, .07); rc.rug(rc.noise(5, 5), .45, .9); nevar(rc) if nieve else None
    for i, (x, y, k) in enumerate(((3.0, -3.7, .42), (3.7, -4.1, .62), (-2.8, -.2, .35), (2.6, 4.2, .4), (-4.6, -5.6, .5))): o = rock('r%d' % i, 1, rc, i, 4); o.location = (x, y, .05); o.scale = (k,) * 3
    t.bunting((-3.1, -.6, 3.8), (3.4, -.5, 3.7), .7, 22, nieve)
    if nieve:
        mo = proto(ball('mota', (0, 0, -60), 1, g, 2)); [link(mo, (x, y, 0), (0, 0, 0), (k, k, k * .7)) for x, y, k in ((lambda x, y: (x, y, rn.uniform(.05, .16) if abs(x) > 1.9 else rn.uniform(.02, .04)))(rn.uniform(-6, 6), rn.uniform(-9, 10)) for _ in range(700))]
def nevada(t, rn): sierra(t, rn, True)
def feria(t, rn):
    m = ground(t.md); sitio(detras(mapa.noria(t)), -3.7, 6.4, 1.75, -.18); sitio(mapa.carpita(t, 'rojo', 1.5, 1.6, 1.7), 4.4, 1.9, 1.35, -.2); sitio(mapa.carpita(t, 'azul', 1.5, 1.6, 1.7), -4.5, 1.2, 1.15, .2); sitio(mapa.carpita(t, 'verde', 1.5, 1.6, 1.7), 2.9, 7.2, 1.25); sitio(mapa.carpita(t, 'ocre', 1.5, 1.6, 1.7), 5.6, 6.4, 1.4); sitio(detras(mapa.noria(t)), 1.6, 15.5, 1.5, .1)
    t.stall(-3.75, -2.7, .30, 'rojo'); t.stall(4.2, -3.3, -.34, 'azul', goods='rojo'); t.stall(-2.6, 9.0, .1, 'verde'); fl = [mapa.farolillo(t, c) for c in ('#ff3a4a', '#ffc42e', '#3a78ff', '#ff5aa0', '#2ec870')]
    for o in fl: o.location.z = -60
    for a, b, s, n in (((-3.4, -1.2, 4.1), (3.4, -.9, 4.0), .8, 11), ((-3.6, 2.2, 4.4), (3.4, 2.8, 4.6), .8, 12), ((-2.8, 6.0, 4.6), (2.8, 6.6, 4.6), .7, 11)):
        A, B = Vector(a), Vector(b); q = lambda u: A.lerp(B, u) - Vector((0, 0, s * math.sin(math.pi * u))); tube('cuerda', [q(u) for u in np.linspace(0, 1, 16)], .012, t.iron, 2)
        for i in range(n): link(fl[i % 5], q((i + .5) / n) - Vector((0, 0, .27)), (0, 0, 0), 1.7)
    for x, y in ((-2.6, .2), (2.7, .4), (-2.4, 4.4), (2.3, 4.8)): sitio(farola(t, 2.3), x, y, 1.)
    for i in range(14): c = ('rojo', 'ocre', 'azul', 'verde')[i % 4]; x, y, z = 3.4 + rn.uniform(-.45, .45), -1.0 + rn.uniform(-.3, .3), 2.3 + rn.uniform(-.5, .5); ball('globo', (x, y, z), (.20, .20, .25), t.paint[c], 4); tube('hilo', [(x, y, z - .25), (3.4, -1.0, .7)], .006, t.paint['blanco'], 2)
    confetti(1300, ((-6, 6), (-9.5, 8))); farolillos(t.md); cielo_reflejado(*t.md['estrellado'])


# ---------------------------------------------------------------- horizonte
MOL = [(-3.6, 25.5, 1.5), (1.5, 33, 1.55), (-10., 31, 1.6), (8.6, 34, 1.6), (4.6, 26, 1.25), (-7.2, 38, 1.4)]
def monte(f, m, y1=46): 
    V, F = [], []; nx, ny = 220, 110
    for j in range(ny + 1):
        for i in range(nx + 1): x, y = -30 + 60 * i / nx, 12 + (y1 - 12) * j / ny; V.append((x, y, f(x, y)))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
    return mesh('monte', V, F, m)
def montana(t, Y):
    """La montaña rusa del fondo de la feria: dos raíles con bombillas, sus pilares y un rizo. El tren lo mueve el juego (arte/vagon.py lo dibuja) y pasa por
    detrás de la imagen de las lomas, así que las carpas lo tapan cuando baja."""
    def tramo(P, n=40):
        Q = []
        for i in range(1, len(P) - 2):
            a, b, c, d = [Vector(p) for p in P[i - 1:i + 3]]
            for k in range(n): u = k / n; Q.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - 3 * c + d - a) * u ** 3))
        return Q
    cx, cz, R = 11.6, 13.2, 3.3; bajo = cz - R       # la imagen acaba a unos 17 de alto, y el rizo va a la derecha, donde las norias dejan ver el cielo
    ida = tramo([(-27, 0, 10), (-22, 0, 10), (-17, 0, 11), (-12.5, 0, 16.4), (-8, 0, 11), (-3.5, 0, 15.2), (1, 0, 10.6), (cx - 4.6, -.25, bajo), (cx - .5, -.4, bajo), (cx, -.4, bajo + .3)])
    rizo = [Vector((cx + R * math.sin(a) + .9 * (a / TAU - .5), -.4 + .8 * a / TAU, cz - R * math.cos(a))) for a in np.linspace(0, TAU, 90)]
    vuelta = tramo([(cx, .4, bajo + .3), (cx + .5, .4, bajo), (cx + 3.6, .25, bajo), (17.6, 0, 13.6), (20, 0, 10.6), (22.5, 0, 12.5), (25, 0, 10), (28, 0, 10)]) + [Vector((25, 0, 10))]
    P = [p + Vector((0, Y, 0)) for p in ida + rizo + vuelta]
    L = [0.]; [L.append(L[-1] + (b - a).length) for a, b in zip(P, P[1:])]; n = int(L[-1] / .25)
    P = [Vector([np.interp(s, L, [p[k] for p in P]) for k in range(3)]) for s in np.linspace(0, L[-1], n)]
    carril = Mat('carril', '#ff4a5a', .35, coat=.6); carril.set('Emission Color', '#ff6a50'); carril.set('Emission Strength', .5); pil = Mat('pilar', '#e8dcff', .5)
    for dy in (-.3, .3): tube('rail', [p + Vector((0, dy, 0)) for p in P], .11, carril, 3)
    for i in range(0, n, 3): tube('trav', [P[i] + Vector((0, -.3, -.04)), P[i] + Vector((0, .3, -.04))], .05, pil, 2)
    for i in range(2, n, 6): link(t.blub, P[i] + Vector((0, -.45, -.12)), (0, 0, 0), 1.25)
    x = -19.
    while x < 20:
        q = min((p for p in P if abs(p.x - x) < .3), key=lambda p: p.z, default=None)
        if q and not abs(x - cx) < R - .4: tube('pilar', [(x, q.y + .3, 0), (x, q.y + .3, q.z - .1)], .085, pil, 4); tube('cruz', [(x, q.y + .3, q.z * .45), (x + 1.2, q.y + .3, q.z - .9)], .04, pil, 3)
        x += 2.3
    for s in (-1, 1): tube('puntal', [(cx + s * 3.6, Y + .6, 0), (cx + s * R * .9, Y + .6, cz)], .11, pil, 4)
    # dónde está el tren en cada instante: más deprisa abajo, más despacio arriba
    paso = L[-1] / (n - 1); zmax = max(p.z for p in P); T = [0.]; [T.append(T[-1] + paso / math.sqrt(9 + 7.5 * max(0, zmax - (a.z + b.z) / 2))) for a, b in zip(P, P[1:])]
    per = T[-1]; donde = [round(float(np.interp(u * per, T, np.linspace(0, 1, n))), 5) for u in np.linspace(0, 1, 120)]
    g = bpy.data.objects.new('via', None); bpy.context.scene.collection.objects.link(g); movil('via', g, z=-1, via=P, s=donde, t=round(per, 2), largo=round(float(L[-1]), 2))


def lejos(z, t, rn, out):
    import andalucia, fiestas
    for q in (andalucia, fiestas):
        if z in q.LEJOS: return q.LEJOS[z](t, rn)
    H0 = lambda x, y: 4.4 * math.exp(-((x + 2.6) / 5.5) ** 2 - ((y - 27) / 8) ** 2) + 5.2 * math.exp(-((x - 7.5) / 7) ** 2 - ((y - 35) / 9) ** 2) + 5.0 * math.exp(-((x + 11) / 7) ** 2 - ((y - 32) / 9) ** 2) + .35 * noise.fractal(Vector((x * .3, y * .3, 0)), 1., 2., 4) + .5
    if z in ('huerto', 'molinos'):
        c = ('#5a9a34', '#86bc48', '#b4d868') if z == 'huerto' else ('#b8862c', '#dcb052', '#f6dc8c'); g = cesped(c); monte(H0, g); om = Mat('copa', c[0], .8); om.set('Base Color', rnd_ramp(om, [(.0, '#2f7a30'), (.6, '#4f9e3c'), (1., '#84c050')] if z == 'huerto' else [(.0, '#6f7a30'), (.6, '#93983c'), (1., '#b8a848')])); ol = ball('arbol', (0, 0, -60), 1, om, 3); displace(ol, lambda v: .22 * noise.noise(v * 2.3)); na = proto(ball('naranja', (0, 0, -60), .10, t.orange, 2))
        for i in range(620):
            x, y = rn.uniform(-22, 22), rn.uniform(15, 40); x = round(x / 1.2) * 1.2 + rn.uniform(-.12, .12); y = round(y / 1.4) * 1.4 + rn.uniform(-.1, .1); k = rn.uniform(.32, .46)
            if z == 'molinos' and (rn.random() < .55 or any(math.hypot(x - a, y - b) < 1.7 for a, b, _ in MOL)): continue
            h = H0(x, y) + k * .6; link(ol, (x, y, h), (0, 0, rn.uniform(0, 6)), (k, k, k * .85))
            if z == 'huerto': [link(na, (x + math.sin(a) * k * .8, y - abs(math.cos(a)) * k * .8, h + rn.uniform(-.2, .3)), (0, 0, 0)) for a in (rn.uniform(-1.4, 1.4) for _ in range(5))]
        if z == 'molinos':
            for x, y, k in MOL: sitio(mapa.molino(t), x, y, k, 0, H0(x, y) - .05)
        else: [t.house(x, y, 2.6, 2.6, 2.6, 0, b, 'verde', .9, True, False, 2, 1).__setattr__('location', Vector((x, y, H0(x, y) - .3))) for x, y, b in ((-4.4, 24, 'azul'), (6.4, 30, 'rojo'), (2.0, 27, 'ocre'))]
    elif z == 'puerto':
        f = lambda x, y: -1.2 + 6.4 * math.exp(-((x + 12) / 6.5) ** 2 - ((y - 34) / 8) ** 2) + 4.6 * math.exp(-((x - 13) / 4.5) ** 2 - ((y - 38) / 6) ** 2) + .5 * noise.fractal(Vector((x * .35, y * .35, 0)), 1., 2., 5); g = cesped(('#5a8a4a', '#a8a866', '#e0cc98')); monte(f, g)
        for i in range(30):
            x, y = rn.uniform(-15, -6.4), rn.uniform(24, 33); h = f(x, y)
            if h > 2.0: q = t.house(x, y, 2., rn.uniform(1.6, 2.6), 2., 0, rn.choice(('azul', 'turq', 'rojo')), 'azul', .5, True, False, 1, 1, lamp=False); q.location = (x, y, h - .4); q.scale = (.62,) * 3
        sitio(mapa.faro(t), 12.5, 33.5, 1.3, 0, f(12.5, 33.5) - .1)
        mar()
        for x, y, c, k, r in ((1.6, 14., 'ocre', 1.6, 1.2), (-3.4, 19., 'verde', 1.8, -1.), (-1.4, 30, 'rojo', 2.0, .8), (4.4, 26, 'azul', 1.9, -1.2)): g = sitio(mapa.barca(t, c, True), x, y, k, r); movil('corte', g, (0, 0, .3), 1, 0, m='barca')
    elif z in ('sierra', 'nevada'):
        nv = z == 'nevada'; PI = [(-15.5, 37, 9.5, 8.5), (-9.2, 34, 11.6, 7.4), (-4.2, 41, 9.0, 6.6), (2.2, 36, 13.2, 8.2), (7.4, 41, 9.8, 6.4), (12.6, 35, 11.4, 7.6), (19, 39, 9.2, 7.5)]
        def f(x, y):
            v = Vector((x * .22 + 3, y * .22, 1.7)); d = Vector((noise.noise(v * 1.3), noise.noise(v * 1.3 + Vector((9, 3, 1))))) * 1.9; r = noise.fractal(Vector((x * .55, y * .55, .3)), 1., 2.1, 6)
            return max(1.0 + (y - 14) * .10 + .35 * r, max(h * max(0, 1 - math.hypot(x + d.x - a, (y + d.y - b) * .9) / w) ** 1.12 * (1 + .16 * r) + .5 * r for a, b, h, w in PI))
        m = Mat('pena', '#8a8a98', .85); ge = m.node('NewGeometry'); sp = m.node('SeparateXYZ'); m.l.new(ge.outputs['Normal'], sp.inputs[0]); ps = m.node('SeparateXYZ'); m.l.new(ge.outputs['Position'], ps.inputs[0])
        alt = m.math('ADD', m.math('MULTIPLY', ps.outputs[2], .1), m.math('MULTIPLY', m.noise(1.2, 6), .25)); roca = m.ramp(m.noise(1.4, 7, .65), [(.3, '#5c6488'), (.7, '#a4a6c0')]); hb = m.ramp(m.noise(1.5, 6), [(.3, '#2f7a4e'), (.7, '#6fb46c')]); base = m.mix(m.ramp(alt, [(.44, 0.), (.60, 1.)]), hb, roca) if not nv else roca; m.set('Base Color', m.mix(m.math('MULTIPLY', m.ramp(alt, [(.66, 0.), (.78, 1.)] if not nv else [(.0, 1.), (.1, 1.)]), m.ramp(sp.outputs[2], [(.45, 0.), (.62, 1.)])), base, '#fbfdff')); m.mugre('#4a5078', 1.6, .6); m.bump(m.noise(3, 9, .74), .8, .22); monte(f, m, 52)
        pm = Mat('pino', '#1f6a4a', .7); pm.set('Base Color', rnd_ramp(pm, [(.0, '#1a5c48'), (.5, '#2f8058'), (1., '#5aa468')])); nevar(pm, .3, .62) if nv else None; p = mapa.pino(pm, t.wood); p.location.z = -60
        for i in range(420):
            x, y = rn.uniform(-20, 20), rn.uniform(14, 31); h = f(x, y)
            if h < 5.2: link(p, (x, y, h - .1), (0, 0, rn.uniform(0, 6)), rn.uniform(.55, 1.0))
        if nv: [nevar(q) for q in (t.teja, t.stone, t.cal)]; [sitio(t.house(0, 0, 2.6, 2.6, 2.6, 0, b, 'rojo', 1., True, False, 2, 1), x, y, .9, 0, f(x, y) - .2) for x, y, b in ((-4.4, 19, 'azul'), (4.6, 20, 'rojo'), (-8.4, 22, 'ocre'))]
    elif z == 'feria':
        g = cesped(('#2a1c5e', '#3c2a7c', '#5a3f9e')); monte(lambda x, y: H0(x, y) * .8, g); montana(t, 33.)
        for x, y, c, k in ((-1.6, 24, 'rojo', 1.5), (3.2, 27, 'azul', 1.7), (6.0, 25, 'ocre', 1.2), (-10., 27, 'verde', 1.4), (.6, 31, 'vino', 1.6), (12., 31, 'rojo', 1.4)): sitio(mapa.carpita(t, c), x, y, k, 0, H0(x, y) * .8 - .2); area((x, y - 3, H0(x, y) * .8 + 5), (x, y, H0(x, y) * .8 + 1.5), 2., 260, '#ffb45a')
        for i in range(260): x, y = rn.uniform(-20, 20), rn.uniform(16, 38); link(t.blub, (x, y, H0(x, y) * .8 + .5), (0, 0, 0), rn.uniform(.6, 1.1))


if __name__ == '__main__':
    z, capa, out, W, spp = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]); md = LUZ[z]; S = reset(spp); S.cycles.max_bounces = 5; t0 = time.time(); S.render.use_persistent_data = z not in ('ronda', 'sevilla', 'carnaval', 'hogueras', 'palacio'); plaza.sky_and_sun(md) if hasattr(plaza, 'sky_and_sun') else sky_and_sun(md); t = Town(md); rn = random.Random(sum(map(ord, z)))
    if capa == 'plaza':
        import andalucia, fiestas; (andalucia.CERCA.get(z) or fiestas.CERCA.get(z) or globals()[z])(t, rn); ramaje(md, seed=md['ramaje'], zona=md.get('zona_r', ((-4.5, 5.0), (-11.5, -5.2)))) if md.get('ramaje') else 0; H = round(W * 1.75); camera(W, H, (0, 20, 2.15), (0, -14.0, 2.15), 45, (0, -(1.75 / 2 - HOR)))
    else: lejos(z, t, rn, out); H = round(W * .62); camera(W, H, (0, 20, 2.15), (0, -14.0, 2.15), 45, (0, .10)); bpy.context.scene.camera.data.clip_end = 300
    t1 = time.time(); todo(out, W, H, W // 3, md); print('HECHO', z, capa, 'modelo', round(t1 - t0), 'render', round(time.time() - t1), flush=True)
