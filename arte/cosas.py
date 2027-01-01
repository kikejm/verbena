"""Objetos del juego: farolillos, banderines, azulejos, letras, marco, cucaña, iconos, rótulo y botones.
Uso: cosas.py carpeta filtro[,filtro...] [muestras]   (filtro = prefijo del nombre)"""
import sys, json, time; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
import cast
from PIL import Image, ImageDraw, ImageFilter, ImageFont
F = __file__.rsplit('/', 1)[0] + '/fuentes/'
COL = dict(rojo='#ee1f35', yema='#ffc21f', azul='#2553dc', crema='#fff3df', verde='#12a05a', rosa='#ff4a94', celeste='#5cc9f0', menta='#4fd08a', mal='#c2132e', repe='#9a869f')
T = {}


def item(name, frame, px, pitch=0, **k):
    def w(fn): T[name] = (fn, frame, px, pitch, k); return fn
    return w


def oro(n, c='#ffc93a', r=.2):
    m = Mat(n, c, r, metal=.62, coat=1., coatr=.08); m.set('Emission Color', c); m.set('Emission Strength', .10); return m


# ---------------------------------------------------------------- farolillos y banderines
def farol(c):
    m = Mat('papel', c, .55); f = m.noise(30, 4, .6, stretch=(1, 1, .3)); m.bump(f, .1, .006); m.set('Emission Color', c); m.set('Emission Strength', .28); a, b = .46, .42
    P = [lathe('c', [(max(.17, a * math.cos(p) ** .86), b * math.sin(p)) for p in np.linspace(-1.25, 1.25, 30)], m, 96, 240, lambda t, v, r, z: (r * (1 + .035 * math.cos(v * 9 * TAU)), z))]; g = oro('laton')
    for s in (-1, 1): P.append(lathe('t', [(.0, s * .39 + .035), (.16, s * .39 + .035), (.185, s * .39 + .01), (.18, s * .39 - .03), (.0, s * .39 - .03)], g, 48, 30))
    P.append(tube('gancho', [(0, 0, .42), (0, 0, .56)], .014, Mat('al', '#5a2c3e', .3, metal=.7))); th = Mat('hilo', '#ffc62e', .5, sheen=.5)
    for i in range(14): t = TAU * i / 14; P.append(tube('f', [(math.sin(t) * .11, -math.cos(t) * .11, -.41), (math.sin(t) * .13, -math.cos(t) * .13, -.55 + .012 * math.sin(i * 3))], .013, th, 3, [1, .6]))
    return P


def cloth(pts, c, hem=True, seed=0):
    """Tela con caída suave; pts silueta en unidades de Blender."""
    m = Mat('tela', c, .8, sheen=.35, sss=.08, ssss=.02); w = m.node('TexChecker'); m.l.new(m.coord('Object'), w.inputs['Vector']); w.inputs['Scale'].default_value = 150; m.bump(m.math('ADD', m.math('MULTIPLY', w.outputs[1], .25), m.noise(26, 4)), .22, .006); b = m.node('AmbientOcclusion'); b.inputs['Distance'].default_value = .08
    o = to_mesh(plate('tela', pts[::-1], .045, m, .016, 3)); mod(o, 'REMESH', mode='VOXEL', voxel_size=.012, use_smooth_shade=True); o = to_mesh(o); o.data.materials.clear(); o.data.materials.append(m.m)
    for v in o.data.vertices: x, z = v.co.x, v.co.z; v.co.y += .045 * math.sin(x * 6.5 + seed + z * 1.2) * min(1, -z * 1.4 + .15) + .02 * math.sin(z * 9 + seed)
    o.data.shade_smooth(); P = [o]
    if hem:
        from mathutils.bvhtree import BVHTree
        S = probe(o); O = resample(pts, 150); cx = sum(p[0] for p in O) / len(O); cz = sum(p[1] for p in O) / len(O); q = Mat('hilvan', '#fff8ea' if c != '#fff3df' else '#e0263a', .6)
        for i in range(0, 150, 3): a, b2 = [(cx + (p[0] - cx) * .90, cz + (p[1] - cz) * .915) for p in (O[i], O[(i + 1) % 150])]; P.append(tube('p', [(a[0], S(*a) - .004, a[1]), (b2[0], S(*b2) - .004, b2[1])], .0065, q, 2))
    return P


for k, c in COL.items():
    if k in ('rojo', 'yema', 'azul', 'crema', 'verde', 'rosa'):
        item('farol_' + k, (0, -.01, 1.0, 1.22), 1.3, 4)(lambda c=c: farol(c)); item('band_' + k, (0, -.36, .84, .84), 1.2)(lambda c=c: cloth([(-.38, 0), (.38, 0), (0, -.74)], c))
    item('pano_' + k, (0, -.70, 1.06, 1.50), 1.9)(lambda c=c: cloth([(-.48, 0), (.48, 0), (.48, -1.06), (0, -1.38), (-.48, -1.06)], c, True, 1.3))


# ---------------------------------------------------------------- azulejos
def azulejo_img(base, deco, deco2, spot, wear=True):
    n = 1024; im = Image.new('RGB', (n * 2, n * 2), base); d = ImageDraw.Draw(im); N = n * 2; w = 22
    for cx, cy in ((0, 0), (N, 0), (N, N), (0, N)):
        A = lambda r, c, wd: d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=c, width=wd)
        A(560, deco, 26); A(505, deco2, 11); d.ellipse((cx - 190, cy - 190, cx + 190, cy + 190), fill=spot); A(190, deco, 24); d.ellipse((cx - 80, cy - 80, cx + 80, cy + 80), fill=deco)
        for i in range(12):
            a = i * TAU / 12 + TAU / 24; ts = np.linspace(0, 1, 14); L = 235; r = 58; ox, oy = cx + math.cos(a) * 225, cy + math.sin(a) * 225
            p = [(ox + math.cos(a) * L * t - math.sin(a) * r * math.sin(math.pi * t ** .8) * s, oy + math.sin(a) * L * t + math.cos(a) * r * math.sin(math.pi * t ** .8) * s) for s, tt in ((1, ts), (-1, ts[::-1])) for t in tt]; d.polygon(p, fill=deco if i % 2 else deco2)
        for i in range(24): a = i * TAU / 24; x, y = cx + math.cos(a) * 620, cy + math.sin(a) * 620; d.ellipse((x - 17, y - 17, x + 17, y + 17), fill=deco2)
    for a, b in (((N / 2, 0), (0, 1)), ((N / 2, N), (0, -1)), ((0, N / 2), (1, 0)), ((N, N / 2), (-1, 0))):
        x, y = a[0] + b[0] * 66, a[1] + b[1] * 66; d.polygon([(x - 46, y), (x, y - 46), (x + 46, y), (x, y + 46)], fill=deco)
    return im.filter(ImageFilter.GaussianBlur(3.2))


def tile(base, deco, deco2, spot, rough=.10, metal=0., emit=0., side=None, op=.9):
    im = Image.blend(Image.new('RGB', (2048, 2048), base), azulejo_img(base, deco, deco2, spot), op); m = Mat('vidriado', rough=rough, coat=1., coatr=.03, metal=metal, sss=.05 if not metal else 0, ssss=.02); tx = m.image(pil_image(im, 'azulejo'), 'UV')[0]; m.set('Base Color', m.mix(m.ramp(m.noise(3.5, 5), [(.45, 0.), (.9, .08)]), tx, side or '#c9b28c', 'MULTIPLY')); m.bump(m.noise(3.2, 3), .10, .05)
    if emit: m.l.new(tx, m.b.inputs['Emission Color']); m.set('Emission Strength', emit)
    n = 56; V, F_, UV = [], [], []                       # cojín vidriado: borde blando y centro apenas abombado
    def h(u, v): e = 1 - max(abs(u), abs(v)); q = min(1, e / .13); r = 1 - (1 - q) ** 2; return .135 * math.sqrt(max(0, r)) + .020 * (1 - u * u) * (1 - v * v)
    def sq(u, v):
        k = max(abs(u), abs(v)); 
        if k < 1e-6: return 0, 0
        p = 7.; l = (abs(u) ** p + abs(v) ** p) ** (1 / p); return u * k / l, v * k / l
    for j in range(n + 1):
        for i in range(n + 1): u = math.sin((i / n - .5) * math.pi) * .35 + (i / n * 2 - 1) * .65; v = math.sin((j / n - .5) * math.pi) * .35 + (j / n * 2 - 1) * .65; a, b = sq(u, v); V.append((a * .5, -h(u, v), b * .5))
    for j in range(n):
        for i in range(n): a = j * (n + 1) + i; F_.append((a, a + 1, a + n + 2, a + n + 1)); UV.append([(V[q][0] + .5, V[q][2] + .5) for q in F_[-1]])
    t = mesh('esmalte', V, F_, m, True, UV); bk = Mat('barro', side or '#c98a5a', .7); sd = plate('barro', [(a * .497 * (1 if True else 1), b * .497) for a, b in [sq(*p) for p in [(math.copysign(min(1, abs(math.tan(t))), math.cos(t)) if False else (math.cos(t) / max(abs(math.cos(t)), abs(math.sin(t)))), math.sin(t) / max(abs(math.cos(t)), abs(math.sin(t)))) for t in np.linspace(0, TAU, 120, endpoint=False)]]], .20, bk, .02, 4, .10); return [t, sd]


FT = (0, 0, 1.14, 1.20)
TILE = dict(norm=dict(base='#fffdf8', deco='#1f4fdc', deco2='#6f92f6', spot='#ffc21f', op=.8, emit=.2), sel=dict(base='#ffd024', deco='#f0441f', deco2='#ffe48a', spot='#fff3c0', side='#c97410', op=.8, emit=.18), good=dict(base='#25b968', deco='#0c8a48', deco2='#8df0b8', spot='#e8ffe8', side='#0b6e3a', op=.8), bad=dict(base='#f23a4c', deco='#b80f2c', deco2='#ffa4a4', spot='#ffe0d8', side='#8e0e26', op=.8), repe=dict(base='#bba9c4', deco='#8a7596', deco2='#dccfe2', spot='#f2eaf6', side='#6d5a78', op=.8), gold=dict(base='#ffb91a', deco='#ff8a00', deco2='#fff0a8', spot='#fffbe0', side='#a85a00', metal=.75, rough=.16, op=.85, emit=.10), bomb=dict(base='#ff6a24', deco='#c22a10', deco2='#ffd06a', spot='#fff0b8', side='#8e2408', op=.85), dark=dict(base='#33194c', deco='#46266a', deco2='#3c2058', spot='#46266a', side='#1a0a2a', op=.8, rough=.3), warm=dict(base='#ffdf96', deco='#f08a1c', deco2='#ffc45c', spot='#fff6d8', side='#c07a28', op=.75, emit=.30))
for c in ('b8621f', '2f55d4', 'e0263a', 'f2951b', '1f9ddb', 'ee4a8b', '129a5b', '8aba1c', '7a3cc8', 'e8a81c'):
    r, g, b = [int(c[i:i + 2], 16) for i in (0, 2, 4)]; hx = lambda k, t: '#%02x%02x%02x' % tuple(int(v + (t - v) * k) for v in (r, g, b)); TILE['own' + c] = dict(base='#' + c, deco=hx(.35, 0), deco2=hx(.45, 255), spot=hx(.8, 255), side=hx(.55, 0), op=.75)
# azulejos que se ganan: el mismo motivo con otra loza
for c, v in dict(verde=('#f6fff2', '#159a4c', '#8fe0a0', '#ffc21f'), barro=('#f4c69a', '#b8431f', '#e88a54', '#fff0d0'), noche=('#2c2c80', '#5c5ce0', '#8a6af0', '#ffd84a'), hielo=('#eaf8ff', '#2f9fe8', '#a8e4ff', '#ffffff'), carnaval=('#fffdf8', '#8a2be0', '#12a05a', '#ffc21f'), rosa=('#fff4f8', '#ff4a90', '#ffb0d0', '#ffffff'), fuego=('#fff2d8', '#e8401a', '#ffb02e', '#8a1a0a'), uva=('#fbf4ff', '#7a2a9a', '#c89ae8', '#b8d040'), otono=('#fff6e4', '#c8601a', '#f0b040', '#8a2a12'), pino=('#12583e', '#f2fff8', '#58b48a', '#e8283c'), gala=('#161026', '#ffc21f', '#d89a14', '#c4122c'),
        prado=('#f4fbe4', '#5a9a1c', '#c4e070', '#ff5a7a'), lana=('#fff6f2', '#c4202c', '#f0a0a0', '#1f7a50'), barraca=('#a8142c', '#fff2d8', '#e8506a', '#ffc21f'), piedra=('#e8d8c0', '#8a5a38', '#c4a480', '#3f7a9a'),
        ceramica=('#fffaf0', '#1f52c0', '#f4b820', '#1f9a68'), comparsa=('#4a1a7a', '#ffc21f', '#ff4a94', '#2fd0c0'), polvora=('#2a1c2c', '#ff7a1e', '#ffd84a', '#e8283c'), alcazar=('#f8ecd4', '#12806a', '#e0a02a', '#1f3f9a')).items(): TILE['piel_' + c] = dict(base=v[0], deco=v[1], deco2=v[2], spot=v[3], op=.82, emit=.25 if c == 'noche' else .2 if c == 'gala' else .12, side='#1a1a50' if c == 'noche' else '#c8901a' if c == 'gala' else None, **(dict(rough=.06) if c == 'gala' else {}))
for k, v in TILE.items(): item('az_' + k, FT, 2.8, -13)(lambda v=v: tile(**v))


# ---------------------------------------------------------------- letras en relieve
def text(ch, size, mat, ex=.03, bev=.016, font='Gabarito', y=0., res=6, off=0.):
    cu = D.curves.new('t', 'FONT'); cu.body = ch; cu.font = D.fonts.load(F + font + '.ttf'); cu.size = size; cu.extrude = ex; cu.bevel_depth = bev; cu.bevel_resolution = 5; cu.offset = off; cu.resolution_u = 16; o = D.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(mat.m); o.rotation_euler = (math.pi / 2, 0, 0); bpy.context.view_layer.update(); b = [v[0] for v in o.bound_box]; o.location = (-(min(b) + max(b)) / 2, y, 0); return o


INK = dict(azul='#1b3fc0', vino='#5a0a28', blanco='#fffdf6', miel='#8a3208')
LET = [*'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ', 'Qu', *'ÄÖÜÇ']
def letra(ch, ink):
    m = Mat('tinta', INK[ink], .12, coat=1., coatr=.03, sss=.05, ssss=.01); o = text(ch, .56 if ch == 'Qu' else .74, m, .012, .020, off=-.006); o.location.z = -.255 if ch != 'Qu' else -.19; return [o]
for i, ch in enumerate(LET):
    for ink in INK: item(f'let_{ink}_{i:02d}', (0, .02, .84, .86), 2.8, -13)(lambda ch=ch, ink=ink: letra(ch, ink))


# ---------------------------------------------------------------- marco del tablero
def marco(w1, w2, inner, gold):
    wd = Mat('laca', w1, .32, coat=.45, coatr=.12); n = wd.noise(3, 6, .6, stretch=(5, 1, 1)); wd.set('Base Color', wd.ramp(n, [(.3, w2), (.7, w1)])); fl = Mat('fondo', inner, .85, sheen=.2); fl.bump(fl.noise(40, 5), .25, .006); gd = oro('filete', gold); P = []
    def rr(a, r, n=16): return [(sx * (a - r) + r * math.cos(t), sz * (a - r) + r * math.sin(t)) for sx, sz, t0 in ((1, 1, 0), (-1, 1, .5), (-1, -1, 1), (1, -1, 1.5)) for t in np.linspace(t0 * math.pi, (t0 + .5) * math.pi, n)]
    P.append(plate('aro', rr(1.0, .20)[::-1], .34, wd, .055, 8, 0., [rr(.885, .10)])); P.append(plate('suelo', rr(.90, .1)[::-1], .06, fl, .01, 2, .12))
    for a, r, w in ((.936, .145, .009), (.905, .112, .010)): P.append(tube('filete', [(x, -.172, z) for x, z in rr(a, r, 8)], w, gd, 5, None, True))
    for sx in (-1, 1):
        for sz in (-1, 1):
            c = (sx * .918, -.185, sz * .918); f = lathe('roseta', [(.0, .035), (.022, .032), (.040, .016), (.052, .020), (.070, .010), (.074, -.01)], gd, 80, 40, lambda t, v, r, z: (r * (1 + .13 * math.cos(8 * t) * (r > .04)), z)); f.rotation_euler = (math.pi / 2, 0, 0); f.location = c; f.scale = (.62,) * 3; P.append(f)
    return P
item('marco', (0, -.02, 2.10, 2.14), 4.4, -9)(lambda: marco('#b51c34', '#6e0c22', '#4a1030', '#ffc440')); item('marco_noche', (0, -.02, 2.10, 2.14), 4.4, -9)(lambda: marco('#4a2a7a', '#26103f', '#1c0b30', '#c9a2ff'))


# ---------------------------------------------------------------- cucaña, cohete, medallas
@item('jamon', (0, -.42, .86, 1.30), 2.4, 4)
def jamon():
    m = Mat('jamon', rough=.38, coat=.45, coatr=.2, sss=.15, ssss=.04); z = m.coord('Object'); m.set('Base Color', m.ramp(m.noise(3.2, 6, .62), [(.28, '#7a2412'), (.5, '#b8431f'), (.7, '#e07a34'), (.88, '#f6b56a')])); m.bump(m.noise(7, 6, .6), .35, .03); O = resample(bez([('M', -5, 2), ('C', -8, 18, -30, 26, -34, 52), ('C', -40, 86, -12, 102, 6, 100), ('C', 34, 98, 40, 70, 32, 48), ('C', 26, 30, 8, 20, 6, 2), ('Q', 0, -4, -5, 2)], 24), 130); P = [inflate('jamon', O, (0, -.58), .24, m, 2.2, 40)]
    fat = Mat('corte', '#ffd9b4', .35, coat=.5, sss=.3, ssss=.04); f = fat.noise(2.4, 3, .5, dist=1.2); fat.set('Base Color', fat.ramp(f, [(.36, '#a8142e'), (.48, '#d13a44'), (.56, '#ffc9b0'), (.7, '#c22a3c')])); c = ball('corte', (.05, -.20, -.70), (.20, .055, .235), fat, 4); P.append(c); rim = tube('borde', [(.05 + math.cos(t) * .20, -.215, -.70 + math.sin(t) * .235) for t in np.linspace(0, TAU, 20, endpoint=False)], .020, Mat('grasa', '#ffe6c4', .35, coat=.4, sss=.3, ssss=.03), 5, None, True); P.append(rim)
    k = Mat('pezuna', '#2a1420', .3, coat=.5); P.append(ball('p', (0, 0, .075), (.075, .065, .10), k, 4)); rp = Mat('cuerda', '#e8c27a', .7, sheen=.3)
    for i in range(3): P.append(tube('c', [(math.sin(t) * .072, -math.cos(t) * .072, -.03 - i * .035) for t in np.linspace(0, TAU, 14, endpoint=False)], .018, rp, 4, None, True))
    return P


# La mitad del tablero: un chorizo en herradura, colgado de su cuerda.
@item('chorizo', (0, .02, 1.12, 1.34), 2.4, 4)
def chorizo():
    m = Mat('tripa', rough=.30, coat=.55, coatr=.16, sss=.12, ssss=.03); m.set('Base Color', m.ramp(m.noise(11, 2, .45, dist=.4), [(.30, '#8a1010'), (.50, '#cc2a1c'), (.60, '#dd3f26'), (.66, '#ffcfa8')])); m.bump(m.noise(9, 5, .6), .4, .025)
    rp = Mat('cuerda', '#f3dcae', .7, sheen=.3); P = []
    H = [(-.27, 0, .22), (-.335, 0, -.02), (-.30, 0, -.27), (-.13, 0, -.44), (.13, 0, -.44), (.30, 0, -.27), (.335, 0, -.02), (.27, 0, .22)]
    P.append(tube('tripa', H, .155, m, 20, [.42, .92, 1.04, 1.06, 1.06, 1.04, .92, .42]))
    for s in (-1, 1):
        P.append(ball('punta', (s * .262, 0, .255), (.052, .052, .06), m, 4))
        for i in range(2): z = .20 + i * .034; P.append(tube('nudo', [(s * .268 + math.cos(t) * .062, math.sin(t) * .062, z) for t in np.linspace(0, TAU, 14, endpoint=False)], .021, rp, 5, None, True))
        P.append(tube('hilo', [(s * .262, 0, .27), (s * .20, -.01, .38), (s * .07, -.01, .48), (0, -.01, .53)], .022, rp, 6))
    P.append(tube('lazo', [(math.cos(t) * .055, -.01, .575 + math.sin(t) * .06) for t in np.linspace(0, TAU, 14, endpoint=False)], .021, rp, 6, None, True)); P.append(ball('n', (0, -.02, .515), (.045, .045, .04), rp, 4))
    return P


# La cucaña del recuento: el brazo del que cuelga el chorizo y la peana que sujeta el poste.
def madera(n, a, b, c, st): m = Mat(n, rough=.42, coat=.4, coatr=.2); m.set('Base Color', m.ramp(m.noise(4, 6, .6, stretch=st), [(.3, a), (.6, b), (.85, c)])); return m
@item('brazo', (.30, 0, 1.2, .5), 2.0, 4)
def brazo():
    w = madera('brazo', '#8a5226', '#bf8148', '#e6b47a', (.5, 6, 6)); rp = Mat('cuerda', '#f0d6a2', .7, sheen=.3)
    P = [tube('b', [(-.04, -.16, .02), (.36, -.16, .02), (.74, -.16, .05)], .056, w, 12, [1., .95, .85]), ball('pomo', (.76, -.16, .05), (.075, .075, .075), w, 4)]
    for i in range(4): P.append(tube('v', [(math.cos(t) * .175, math.sin(t) * .2 - .02, -.075 + i * .05 + math.cos(t) * .012) for t in np.linspace(0, TAU, 18, endpoint=False)], .027, rp, 5, None, True))
    for i in range(2): P.append(tube('g', [(.60 + i * .045, -.16 + math.cos(t) * .07, .043 + math.sin(t) * .07) for t in np.linspace(0, TAU, 14, endpoint=False)], .021, rp, 5, None, True))
    return P
@item('peana', (0, -.04, 1.20, .72), 2.0, 12)
def peana():
    w = madera('tabla', '#7a4520', '#ad6f3a', '#d9a266', (6, 1, 5)); o = Mat('aro', '#4a3040', .3, metal=.8)
    return [lathe('p', [(.0, -.20), (.50, -.20), (.52, -.17), (.50, -.03), (.47, .0), (.36, .02), (.34, .05), (.32, .14), (.28, .17), (.0, .17)], w, 96, 200), lathe('a', [(.505, -.15), (.53, -.14), (.53, -.09), (.51, -.08)], o, 96, 0), lathe('a2', [(.335, .055), (.36, .065), (.355, .10), (.33, .11)], o, 96, 0)]


@item('palo', (0, 0, .5, 3.0), 1.6)
def palo():
    m = Mat('palo', rough=.3, coat=.6, coatr=.15); m.set('Base Color', m.ramp(m.noise(4, 6, .6, stretch=(6, 6, .35)), [(.3, '#c98f55'), (.6, '#efc88f'), (.85, '#ffe6bd')])); return [lathe('p', [(.13, -1.6), (.13, 1.6)], m, 64, 0)]


@item('palo_lleno', (0, 0, .5, 3.0), 1.6)
def palo2():
    im = Image.new('RGB', (512, 2048), '#ffc21f'); d = ImageDraw.Draw(im)
    for i in range(-3, 14): y = i * 256; d.polygon([(0, y), (512, y + 256), (512, y + 256 + 128), (0, y + 128)], fill='#e61f36')
    m = Mat('cinta', rough=.2, coat=1., coatr=.05); m.set('Base Color', m.image(pil_image(im, 'cinta'))[0]); return [lathe('p', [(.135, -1.6), (.135, 1.6)], m, 64, 0)]


@item('cohete', (0, .03, .62, 1.24), 2.0, 6)
def cohete(vuela=False):
    im = Image.new('RGB', (1024, 512), '#ee1f35'); d = ImageDraw.Draw(im)
    for i in range(12): d.polygon([(i * 85, 330), (i * 85 + 42, 210), (i * 85 + 85, 330)], fill='#ffc21f')
    d.rectangle((0, 330, 1024, 352), fill='#fff6e8'); d.rectangle((0, 190, 1024, 206), fill='#fff6e8')
    for i in range(16): x = (i + .5) * 64; d.ellipse((x - 13, 420, x + 13, 446), fill='#fff6e8'); d.ellipse((x - 13, 90, x + 13, 116), fill='#ffc21f')
    m = Mat('carton', rough=.4, coat=.4); m.set('Base Color', m.image(pil_image(im, 'coh'))[0]); P = [lathe('t', [(.0, -.22), (.17, -.22), (.18, -.20), (.18, .26), (.17, .28), (.0, .28)], m, 64, 0, uvz=True), lathe('p', [(.25, .26), (.235, .30), (.0, .62)], Mat('punta', '#ffc21f', .3, coat=.6), 64, 0), tube('vara', [(.05, .12, .1), (.05, .12, -.56)], .022, Mat('vara', '#c98f55', .6), 5)]
    if vuela: return P
    P.append(tube('mecha', [(0, 0, -.2), (-.05, -.03, -.30), (-.16, -.03, -.33), (-.26, -.02, -.29)], .022, Mat('mecha', '#fff0d6', .8), 5))
    for o in P: o.rotation_euler.y += .16
    return P


# El mismo cohete en grande, derecho y sin mecha: el que despega cuando se acaba el tiempo.
item('cohete_g', (0, .03, .62, 1.24), 8.0, 6)(lambda: cohete(True))


def medalla(n, c, r1, r2):
    g = oro('metal', c); g.bump(g.noise(40, 3), .04, .003); P = []
    for i, (cc, k) in enumerate(((r1, .46), (r2, .385))): m = Mat('lazo%d' % i, cc, .45, sheen=.5, coat=.2); o = lathe('roseta', [(.0, .0), (k * .5, .015), (k, .0), (k * .98, -.02), (.0, -.02)], m, 200, 40, lambda t, v, r, z: (r * (1 + .035 * math.cos(22 * t) * (r > .2)), z + .035 * math.cos(22 * t) * (r / .46) ** 2)); o.rotation_euler = (math.pi / 2, 0, 0); o.location.y = -.03 * i; P.append(o)
    for s in (-1, 1): P += [plate('cola', [(s * .02, -.1), (s * .20, -.1), (s * .30, -.60), (s * .19, -.54), (s * .10, -.64)][::-s], .03, Mat('cola', r1, .45, sheen=.5), .008, 2, .03)]
    d = lathe('disco', [(.0, .045), (.235, .045), (.25, .065), (.285, .065), (.30, .04), (.30, .0)], g, 96, 60); d.rotation_euler = (math.pi / 2, 0, 0); d.location.y = -.06; P.append(d); t = text(n, .44, Mat('num', r1, .2, coat=1.), .02, .014, 'Shrikhand', -.125); t.location.z = -.155; P.append(t); return P
for n, c, a, b in (('1', '#ffc02a', '#e61f36', '#ffe9c4'), ('2', '#dfe6f2', '#2553dc', '#e8f0ff'), ('3', '#e08a4a', '#12a05a', '#e6ffe4')): item('medalla_' + n, (0, -.08, 1.06, 1.20), 1.9)(lambda n=n, c=c, a=a, b=b: medalla(n, c, a, b))


# ---------------------------------------------------------------- iconos de los modos
@item('ico_plaza', (0, 0, 1.2, 1.2), 1.8, 8)
def ico_plaza():
    b = oro('bronce'); b.bump(b.noise(20, 3), .05, .005); P = [lathe('campana', [(.0, .36), (.07, .36), (.15, .32), (.22, .20), (.26, .0), (.33, -.18), (.44, -.27), (.46, -.32), (.42, -.345), (.0, -.33)], b, 96, 120), ball('badajo', (0, 0, -.39), .10, b, 4), tube('asa', [(-.09, 0, .34), (-.10, 0, .47), (.10, 0, .47), (.09, 0, .34)], .036, b, 8)]; r = Mat('filo', '#e61f36', .2, coat=1.)
    for rr, z in ((.268, .0), (.345, -.185)): P.append(tube('aro', [(math.sin(t) * rr, -math.cos(t) * rr, z) for t in np.linspace(0, TAU, 24, endpoint=False)], .024, r, 5, None, True))
    for s in (-1, 1): P.append(tube('lazo', [(0, -.08, .44), (s * .16, -.13, .56), (s * .30, -.10, .50), (s * .22, -.10, .40), (0, -.08, .44)], .04, r, 7))
    g = group('g', P); g.rotation_euler.y = .16; return [g]


@item('ico_traca', (0, 0, 1.2, 1.2), 1.8, 8)
def ico_traca():
    P = []
    for i, (x, z, a, c) in enumerate(((-.27, -.06, .22, '#ee1f35'), (.0, -.13, .02, '#ffc21f'), (.27, -.06, -.22, '#2553dc'))):
        m = Mat('petardo%d' % i, c, .35, coat=.6); w = Mat('papel', '#fff6e8', .5); g = group('p', [lathe('t', [(.0, -.30), (.115, -.30), (.13, -.28), (.13, .24), (.115, .26), (.0, .26)], m, 48, 0), lathe('b', [(.132, -.10), (.137, -.09), (.137, .07), (.132, .08)], w, 48, 0), lathe('b', [(.10, .262), (.10, .275), (.0, .275)], w, 48, 0), tube('m', [(0, 0, .26), (.02, 0, .36), (-x * .5, 0, .46 - abs(x) * .2)], .018, Mat('mecha', '#ffe9c4', .7), 4)]); g.location = (x, 0, z); g.rotation_euler.y = a; P.append(g)
    f = Mat('chispa', '#fff2b0', .3); f.set('Emission Color', '#ffb52e'); f.set('Emission Strength', 6.)
    for i in range(12): a = i * TAU / 12; L = .20 if i % 2 else .11; P.append(tube('ch', [(math.sin(a) * .03, -.05, .44 + math.cos(a) * .03), (math.sin(a) * L, -.05, .44 + math.cos(a) * L)], .018, f, 3, [1, .15]))
    P.append(ball('nucleo', (0, -.05, .44), .055, f, 3)); return P


@item('ico_banderines', (0, 0, 1.2, 1.2), 1.8, 8)
def ico_band():
    P = []; w = Mat('mastil', '#e8b878', .45, coat=.4); g = oro('bola')
    for s, c in ((-1, '#2553dc'), (1, '#ee1f35')):
        d = Vector((s * .34, 0, .92)).normalized(); b = Vector((-s * .22, .05 * s, -.50)); P += [tube('m', [b, b + d * 1.06], .032, w, 6), ball('b', tuple(b + d * 1.09), .058, g, 3)]; m = Mat('tela%d' % s, c, .6, sheen=.4, coat=.15); V, F_ = [], []; n = 28
        for i in range(n + 1):
            u = i / n; q = b + d * (1.02 - .0 * u); q2 = b + d * (.50); 
            for v in range(9): t = v / 8; p = q.lerp(q2, t); tip = Vector((s * .60 * u * (1 - .0), 0, -.10 * u)); k = 1 - u * .96; p = q.lerp(q2, .5 + (t - .5) * k) + tip + Vector((0, -.05 * math.sin(u * 8) - .02, 0)); V.append(tuple(p))
        for i in range(n):
            for v in range(8): a = i * 9 + v; F_.append((a, a + 1, a + 10, a + 9))
        o = mesh('t', V, F_, m); mod(o, 'SOLIDIFY', thickness=.02); P.append(o)
    return P


@item('ico_tombola', (0, 0, 1.2, 1.2), 1.8, 8)
def ico_tom():
    def tk(c, y, a, star):
        O = []; W, H, r = .46, .27, .075
        for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
            pts = [(sx * W, sz * r)] + [(sx * W, sz * H)]; O += pts if sx * sz > 0 else pts[::-1]
            if (sx, sz) in ((-1, 1), (1, -1)): O += [(sx * (W - r * math.sin(t)), sz * r * math.cos(t)) for t in np.linspace(0, math.pi, 12)[1:-1]]
        m = Mat('boleto' + c, c, .4, coat=.4); P = [plate('t', O, .075, m, .018, 4, y)]; w = Mat('tinta', '#fff6e4', .4, coat=.4)
        for x in (-.27, .27):
            for k in range(6): P.append(ball('p', (x, y - .04, -.19 + k * .076), (.014, .008, .014), w, 2))
        if star: s = [(math.sin(i * math.pi / 5) * (.19 if i % 2 == 0 else .085), math.cos(i * math.pi / 5) * (.19 if i % 2 == 0 else .085) - .005) for i in range(10)]; P.append(plate('estrella', s, .06, oro('oro'), .018, 4, y - .06))
        g = group('b', P); g.rotation_euler.y = a; return g
    a = tk('#2553dc', .10, .42, False); a.location = (.05, 0, .10); b = tk('#ee1f35', -.05, -.14, True); b.location = (-.03, 0, -.09); return [a, b]


@item('ico_apagon', (0, 0, 1.2, 1.2), 1.8, 8)
def ico_apa():
    gl = Mat('cristal', '#ffe08a', .04, coat=1., sss=.3, ssss=.08); gl.set('Emission Color', '#ffc23a'); gl.set('Emission Strength', .55); s = Mat('casquillo', '#cfd6e4', .22, metal=1.); f = Mat('filamento', '#ffffff', .3); f.set('Emission Color', '#fff4c8'); f.set('Emission Strength', 9.); k = Mat('negro', '#2a1420', .4)
    P = [lathe('b', [(.0, .47), (.14, .45), (.28, .35), (.335, .18), (.30, .0), (.20, -.14), (.15, -.24), (.145, -.28)], gl, 96, 120), lathe('c', [(.155, -.25), (.16, -.27), (.16, -.46), (.12, -.50), (.0, -.50)], s, 96, 60, lambda t, v, r, z: (r + .010 * math.sin(z * 120 + t) * (r > .14), z)), lathe('p', [(.09, -.49), (.05, -.54), (.0, -.545)], k, 40, 20), tube('f', [(-.10, -.34, .02), (-.12, -.36, .20), (-.04, -.37, .13), (.0, -.375, .24), (.04, -.37, .13), (.12, -.36, .20), (.10, -.34, .02)], .016, f, 5)]; g = group('g', P); g.rotation_euler.y = -.18; return [g]


@item('ico_puente', (0, 0, 1.2, 1.2), 1.8, 8)
def ico_puente():
    st = Mat('sillar', '#eec488', .7); st.set('Base Color', st.ramp(st.noise(7, 5, .65), [(.3, '#d09c62'), (.6, '#eec488'), (.85, '#ffe2b0')])); st.bump(st.noise(16, 5), .3, .02); cl = Mat('dovela', '#fff0d0', .6); os_ = Mat('vano', '#4a2a34', .9); w = Mat('agua', '#2ab8d8', .08, coat=1.); w.set('Emission Color', '#2ab8d8'); w.set('Emission Strength', .18)
    arco = lambda x, z0, zs, r: [(x - r, z0), (x + r, z0)] + [(x + math.cos(a) * r, zs + math.sin(a) * r) for a in np.linspace(0, math.pi, 16)]
    P = [plate('puente', [(-.52, -.36), (.52, -.36), (.52, .28), (-.52, .28)], .30, st, .03, 3, 0, [arco(0, -.33, -.05, .22), arco(-.385, -.02, .09, .075), arco(.385, -.02, .09, .075)])]
    P += [box('fondo', (0, .10, -.12), (.46, .04, .40), os_, .0), box('cornisa', (0, -.02, .31), (1.12, .38, .08), cl, .025), box('pretil', (0, -.14, .40), (1.06, .07, .12), st, .02)]
    P.append(tube('dovelas', [(math.cos(a) * .255, -.16, -.05 + math.sin(a) * .255) for a in np.linspace(0, math.pi, 20)], .036, cl, 6))
    for x in (-.46, 0, .46): P.append(ball('bola', (x, -.14, .51), .058, oro('farol_p'), 3))
    for i, z in enumerate((-.40, -.50)): P.append(tube('ola', [(x, -.20 - .04 * i, z + .035 * math.sin(x * 14 + i * 2)) for x in np.linspace(-.55 + .06 * i, .55 - .06 * i, 30)], .05 - .012 * i, w, 6))
    return [group('g', P)]


@item('ico_tranvia', (0, 0, 1.2, 1.2), 1.8, 8)
def ico_tranvia():
    bl = Mat('caja', '#fbfbfd', .2, coat=1.); ro = Mat('rojo_t', '#e0242c', .2, coat=1.); gl = Mat('luna', '#2a4a78', .05, coat=1.); gl.set('Emission Color', '#7ab8ff'); gl.set('Emission Strength', .12); ne = Mat('bajos', '#33283a', .5); lz = Mat('faro', '#fff4c0', .2); lz.set('Emission Color', '#ffd040'); lz.set('Emission Strength', 3.)
    P = [box('caja', (0, 0, -.03), (.78, .52, .76), bl, .14, 8), box('faja', (0, 0, -.27), (.80, .54, .24), ro, .09, 6), box('techo', (0, 0, .37), (.62, .44, .10), ro, .04), box('luna', (0, -.27, .07), (.60, .03, .30), gl, .07, 4), box('raya', (0, -.285, .07), (.03, .02, .30), bl, .005), box('rotulo', (0, -.27, .28), (.34, .03, .07), ne, .01)]
    for s_ in (-1, 1): P += [ball('f', (s_ * .24, -.28, -.27), (.07, .04, .07), lz, 3), box('rueda', (s_ * .24, -.05, -.47), (.17, .30, .14), ne, .05)]
    P += [tube('panto', [(-.16, 0, .42), (.06, 0, .52), (-.10, 0, .62)], .026, ne, 5), tube('patin', [(-.34, 0, .62), (.14, 0, .62)], .032, ne, 5), tube('via', [(-.55, -.18, -.56), (.55, -.18, -.56)], .026, Mat('rail', '#b8b4c0', .25, metal=1.), 5)]
    g = group('g', P); g.rotation_euler.z = -.22; return [g]


@item('tranvia_lado', (0, .02, 3.7, 2.35), 1.6, 4)
def tranvia_lado():                                   # de perfil, mirando a la derecha: cruza el tablero en el modo tranvía
    import andalucia as A, plaza; A.rapido(); t = plaza.Town(A.mapa.ZON[9]); g = A.tranvia(t, 0, 0, math.pi / 2, 1.); g.location.z = -1.05
    gl = Mat('luna_l', '#8fd0f4', .04, coat=1.); gl.set('Base Color', gl.ramp(gl.noise(.8, 3, .5, stretch=(.6, .6, 2)), [(.35, '#4a86c8'), (.55, '#9fd8f8'), (.75, '#f4fcff')])); gl.set('Emission Color', '#ffd890'); gl.set('Emission Strength', .12)
    for o in g.children_recursive:
        if o.name.startswith(('vent', 'luna')): o.data.materials[0] = gl.m
    return [g]


def _careta(n, tipo, c, seed, esc=.62, dz=0., gira=0.):
    import fiestas, plaza; t = type('t', (), {})(); g = fiestas.careta(t, c, seed, tipo); g.scale = (esc,) * 3; g.location.z = dz; g.rotation_euler.y = gira; return g


# Las caretas que tapan letras en su modo: de frente y sueltas, para que puedan saltar del azulejo.
@item('careta_0', (0, 0, 1.3, 1.3), 2.0, 0)
def careta_0(): return [_careta('0', 'payaso', '#ff3a7a', 0, .50, -.03)]
@item('careta_1', (0, 0, 1.3, 1.3), 2.0, 0)
def careta_1(): return [_careta('1', 'sol', '#ffc42e', 1, .56)]
@item('careta_2', (0, 0, 1.3, 1.3), 2.0, 0)
def careta_2(): return [_careta('2', 'antifaz', '#7a34d8', 2, .62, -.24)]


@item('ico_caretas', (0, 0, 1.2, 1.2), 1.8, 8)
def ico_caretas():
    a = _careta('a', 'antifaz', '#2553dc', 1, .42, .10, -.20); a.location.x = -.05; a.location.y = .20; b = _careta('b', 'payaso', '#12a05a', 0, .40, -.13, .14); b.location.x = .06; b.location.y = -.12
    P = [a, b]; rn = __import__('random').Random(3)
    for i in range(16): m = Mat('pap%d' % (i % 4), ('#ee1f35', '#ffc21f', '#2f9af0', '#ff4a94')[i % 4], .6); o = box('papelillo', (rn.uniform(-.54, .54), rn.uniform(-.1, .1), rn.uniform(-.54, .54)), (.07, .012, .05), m, 0); o.rotation_euler = (rn.uniform(-1, 1), rn.uniform(-3, 3), 0); P.append(o)
    return P


@item('ico_fuego', (0, 0, 1.2, 1.2), 1.8, 8)
def ico_fuego():
    P = []
    for k, (s, z, y, c, e, f) in enumerate(((1., 0, .06, '#e8231a', '#ff3a10', .7), (.70, -.13, -.09, '#ff8a14', '#ff8a10', 1.0), (.40, -.27, -.19, '#ffe04a', '#ffd030', 1.6))):
        m = Mat('llama%d' % k, c, .25, coat=.8, sss=.3, ssss=.08); m.set('Emission Color', e); m.set('Emission Strength', f)
        O = smooth_path([(0, -.52), (.27, -.45), (.40, -.22), (.36, .02), (.24, .17), (.25, .02), (.17, -.03), (.13, .18), (.02, .36), (-.08, .55), (-.10, .33), (-.21, .20), (-.24, .30), (-.34, .10), (-.41, -.14), (-.33, -.42), (0, -.52)], 110)[:-1]
        o = inflate('fuego', [(x * s, zz * s) for x, zz in O], (0, 0), .16 * (1 - k * .15), m, 3, 10); o.location = (0, y, z); P.append(o)
    g = Mat('gota', '#2ab0ff', .05, coat=1., sss=.2, ssss=.05); g.set('Emission Color', '#1a8aff'); g.set('Emission Strength', .25)
    O = smooth_path([(0, .24), (.09, .08), (.15, -.05), (.12, -.17), (0, -.22), (-.12, -.17), (-.15, -.05), (-.09, .08), (0, .24)], 60)[:-1]; o = inflate('gota', O, (0, 0), .12, g, 3, 10); o.location = (.36, -.26, -.34); o.rotation_euler.y = .2; P.append(o)
    return P


@item('ico_espejo', (0, 0, 1.2, 1.2), 1.8, 8)
def ico_espejo():
    go = oro('marco_e'); az = Mat('azul_e', '#1f52c0', .1, coat=1.); lu = Mat('luna_e', '#bfe6ff', .03, metal=.25, coat=1.); lu.set('Base Color', lu.ramp(lu.noise(1.1, 2, .4, stretch=(1, 1, .5)), [(.3, '#4a8ad0'), (.5, '#bfe6ff'), (.7, '#ffffff')])); lu.set('Emission Color', '#8fcaff'); lu.set('Emission Strength', .22)
    arco = lambda r, b: [(math.cos(a) * r, .10 + math.sin(a) * r) for a in np.linspace(-.52, math.pi + .52, 44)] + [(-r * .72, b), (r * .72, b)]        # herradura con su peana
    P = [plate('fondo', arco(.44, -.46), .10, az, .03, 4, .04), plate('luna', arco(.335, -.40), .05, lu, .01, 2, -.045)]
    for r, b, g in ((.44, -.46, .042), (.335, -.40, .026)): P.append(tube('filo', [(x, -.03, z) for x, z in arco(r, b)], g, go, 6, None, True))
    for i, a in enumerate(np.linspace(-.35, math.pi + .35, 11)): P.append(ball('perla', (math.cos(a) * .388, -.045, .10 + math.sin(a) * .388), .026, Mat('blanca', '#fff8ec', .15, coat=1.), 2))
    for q, y in ((1, .16), (-1, -.16)): m = Mat('flecha%d' % q, '#ffcf3a' if q > 0 else '#ff5a4a', .25, coat=.8); P.append(plate('flecha', [(q * x, y + z) for x, z in ((-.20, .035), (.04, .035), (.04, .095), (.20, 0), (.04, -.095), (.04, -.035), (-.20, -.035))][::(1 if q > 0 else 1)], .06, m, .015, 3, -.12))
    P.append(ball('remate', (0, 0, .59), .05, go, 3)); P.append(box('peana', (0, 0, -.51), (.76, .20, .09), go, .03, 3)); g = group('g', P); g.scale = (.88,) * 3; g.location.z = -.03; return [g]


@item('estrella', (0, 0, 1.1, 1.1), 1.4, 6)
def estrella():
    m = Mat('oro', '#ffcf3a', .16, metal=.55, coat=1.); m.set('Emission Color', '#ffb81e'); m.set('Emission Strength', .12); q = [(math.sin(i * math.pi / 5) * (.49 if i % 2 == 0 else .235), math.cos(i * math.pi / 5) * (.49 if i % 2 == 0 else .235) - .03) for i in range(10)]
    V = [(x, 0, z) for x, z in q] + [(0, -.20, -.03), (0, .10, -.03)]; o = mesh('e', V, [(i, (i + 1) % 10, 10) for i in range(10)] + [((i + 1) % 10, i, 11) for i in range(10)], m, False); mod(o, 'BEVEL', width=.022, segments=4, limit_method='NONE'); return [o]


@item('aspas', (0, 0, 4.0, 4.0), .55)
def aspas_():
    import plaza; t = type('t', (), {})(); t.wood = Mat('madera', '#8a4f28', .6); t.paint = dict(blanco=Mat('lona', '#fff3df', .8, sss=.2, ssss=.02)); plaza.aspas(t); return []


def nube(seed):
    r = random.Random(seed); m = Mat('nube', '#ffffff', 1., sss=.5, ssss=.25, sssr=(1, 1, 1)); P = []; n = 13
    for i in range(n): x = (i / (n - 1) - .5) * 2.1; e = 1 - abs(x / 1.15) ** 2; P.append(ball('n', (x + r.uniform(-.08, .08), r.uniform(-.15, .15), r.uniform(-.04, .30) * e), .17 + .24 * e * r.uniform(.7, 1.2), m, 4))
    o = to_mesh(fuse('nube', P, m, .03, 5)); displace(o, lambda v: .07 * noise.fractal(v * 2.6 + Vector((seed, 0, 0)), 1., 2., 4))
    for v in o.data.vertices: v.co.z = v.co.z if v.co.z > -.16 else -.16 + (v.co.z + .16) * .25
    return [o]
for i in (1, 2, 3): item(f'nube_{i}', (0, .12, 2.9, 1.35), 1.7, 0)(lambda i=i: nube(i * 7))


# ---------------------------------------------------------------- rótulo luminoso
ALT = 1.3                                                      # letras más altas que las de la fuente; las bombillas siguen redondas
_E = [(526, 304), (468, 234), (402, 264), (380, 334), (390, 408), (446, 444)]
ROT = [(150, 182), (156, 263), (163, 344), (168, 424), (268, 262), (330, 186), *_E, (650, 256), (633, 340), (616, 424), (746, 264), (892, 152), (874, 228), (857, 304), (840, 380), (908, 452), (970, 408), (992, 336), (978, 264),
       *[(x + 723, y) for x, y in _E], (1373, 256), (1356, 340), (1339, 424), (1494, 260), (1487, 344), (1480, 428), (1650, 260), (1753, 268), (1749, 348), (1742, 428), (1598, 364), (1624, 442)]


def silueta(q=3):
    """La palabra en blanco y negro, a q píxeles por em/400, con la línea base en y = 480."""
    im = Image.new('L', (1860 * q, 420 * q)); ImageDraw.Draw(im).text((30 * q, 340 * q), 'Verbena', font=ImageFont.truetype(F + 'Shrikhand.ttf', 400 * q), fill=255, anchor='ls'); g = Image.new('L', (1860 * q, 600 * q)); g.paste(im.resize((im.width, round(im.height * ALT)), 3), (0, round((480 - 340 * ALT) * q))); return np.asarray(g) > 128


def bombillas(ancho, lado=28.5, margen=8, paso=13):
    """Sitio y radio de cada bombilla para un rótulo de ese ancho: parte de ROT (a ojo, por el centro de cada trazo) y se acomoda donde la letra es más ancha."""
    from scipy import ndimage as nd
    A = silueta(1); dt = nd.distance_transform_edt(A); xs = np.nonzero(A.any(0))[0]; m = (xs[0] + xs[-1]) / 2; k = ancho / (xs[-1] - xs[0]); R = []
    for x, y in ROT: _, i, j = max((min(dt[j, i], lado + margen) - .22 * math.hypot(i - x, j - y), i, j) for i in range(x - paso, x + paso + 1) for j in range(y - paso, y + paso + 1)); R.append(((i - m) * k, (480 - j) * k, float(min(lado, max(18., dt[j, i] - margen * .4))) * k))
    return R


def respaldo(ancho, vuelo, mat, fondo, bev, y):
    """Trasera del rótulo: la palabra engordada «vuelo» em/400 por todo el contorno, con las esquinas suaves y sin huecos pequeños."""
    from scipy import ndimage as nd; from skimage import measure
    q = 3; A = silueta(q); xs = np.nonzero(A.any(0))[0]; m = (xs[0] + xs[-1]) / 2; k = ancho / (xs[-1] - xs[0]); G = nd.distance_transform_edt(~A) < (vuelo + 9) * q; G = nd.distance_transform_edt(G) > 9 * q; L, n = nd.label(~G); z = nd.sum(~G, L, range(1, n + 1))
    for i, v in enumerate(z, 1): G[(L == i) & (v < 900 * q * q)] = True
    C = sorted((c[::4] for c in measure.find_contours(nd.gaussian_filter(G.astype(float), 2.2 * q), .5)), key=len)[::-1]; P = [[((x - m) * k, (480 * q - y_) * k) for y_, x in c[:-1]] for c in C if len(c) > 30]; return plate('respaldo', P[0], fondo, mat, bev, 6, y, holes=P[1:])


def rotulo(par):
    red = Mat('cara', '#d40f28', .22, coat=1., coatr=.05); red.bump(red.noise(8, 3), .04, .01); red.set('Emission Color', '#e0102a'); red.set('Emission Strength', .07)
    gd = Mat('canto', '#ffb014', .30, coat=.5, coatr=.12, spec=.35); gd.set('Emission Color', '#ffa000'); gd.set('Emission Strength', .16); cr = Mat('filo', '#fff4dc', .16, coat=1.); cr.set('Emission Color', '#ffe9c4'); cr.set('Emission Strength', .16)
    t = text('Verbena', 1., red, 0., 0., 'Shrikhand', 5.); ancho = t.bound_box[4][0] - t.bound_box[0][0]; D.objects.remove(t); a = respaldo(ancho, 17, gd, .30, .022, .0); c = text('Verbena', 1., red, .02, .008, 'Shrikhand', -.150, off=-.002); P = [a, c]
    c.scale.y = ALT
    # canto levantado: un tubo de loza por todo el contorno, así la cara queda hundida y las bombillas dentro
    f = text('Verbena', 1., cr, 0., .0125, 'Shrikhand', -.180, off=.002); f.data.fill_mode = 'NONE' if hasattr(f.data, 'fill_mode') else f.data.fill_mode; f.scale.y = ALT; P.append(f)
    def vidrio(n, base, k, fz):
        m = Mat(n, base, .05, coat=1., coatr=.02); w = m.node('LayerWeight'); w.inputs['Blend'].default_value = .42; m.l.new(m.ramp(w.outputs['Facing'], k), m.b.inputs['Emission Color']); m.set('Emission Strength', fz); return m
    on = vidrio('encendida', '#6b4a1c', [(0, '#fffce8'), (.22, '#fff3b0'), (.48, '#ffd348'), (.8, '#ff9c14'), (1, '#f06a06')], 1.35); of = vidrio('apagada', '#ffb040', [(0, '#ffcf6e'), (.45, '#f09a2a'), (1, '#9a3e0a')], .30)
    cas = Mat('casquillo', '#a8520f', .22, metal=.5, coat=1.)
    for i, (x, z, r) in enumerate(bombillas(ancho)):
        si = i % 2 == par; y = -.182
        o = lathe('cas', [(r * .7, -.01), (r * 1.09, -.01), (r * 1.13, .003), (r * 1.10, .011), (r * 1.02, .014), (r * .96, .010), (r * .9, .0)], cas, 48, 40); o.rotation_euler.x = math.pi / 2; o.location = (x, y, z); P.append(o)
        g = lathe('bom', [(r * .86, .0), (r * .97, .014), (r * 1.0, .014 + r * .42), (r * .88, .014 + r * .92), (r * .55, .014 + r * 1.30), (.0, .014 + r * 1.42)], on if si else of, 48, 48); g.rotation_euler.x = math.pi / 2; g.location = (x, y, z); P.append(g)
        if si: l = D.lights.new('l', 'POINT'); l.energy = .26; l.color = (1., .62, .22); l.shadow_soft_size = .03; q = D.objects.new('l', l); q.location = (x, y - .16, z); bpy.context.scene.collection.objects.link(q); q.visible_camera = False
    return P
ROTF = (0, .34, 3.4, 1.30); item('rotulo_a', ROTF, 4.6, 3)(lambda: rotulo(0)); item('rotulo_b', ROTF, 4.6, 3)(lambda: rotulo(1))


# ---------------------------------------------------------------- botones y toldo
def boton(c, dk, W=2.4, H=.62, notch=True, r=.13):
    n = .085; O = []
    for sx, sz in ((1, 1), (-1, 1), (-1, -1), (1, -1)):
        cor = [(sx * (W / 2 - r + r * math.cos(t)), sz * (H / 2 - r + r * math.sin(t))) for t in np.linspace(0, math.pi / 2, 10)]; O += cor if sx * sz > 0 else cor[::-1]
        if notch and (sx, sz) in ((-1, 1), (1, -1)): O += [(sx * (W / 2 - n * math.sin(t)), sz * n * math.cos(t)) for t in np.linspace(0, math.pi, 16)]
    m = Mat('esmalte', c, .2, coat=.7, coatr=.05, sss=.08, ssss=.03); m.bump(m.noise(2.5, 2), .05, .03); m.set('Emission Color', c); m.set('Emission Strength', .14); o = to_mesh(plate('b', O, .30, m, .042, 7)); return [o]
FB = (0, -.02, 2.52, .80)
for k, c in dict(yema='#ffcf24', azul='#2a5be6', papel='#fff4e4', rojo='#ee2a3e', verde='#16a862').items(): item('btn_' + k, FB, 2.4, -16)(lambda c=c: boton(c, c)); item('redondo_' + k, (0, -.01, .80, .84), 2.4, -16)(lambda c=c: [lathe_y(c)])
def lathe_y(c):
    m = Mat('esmalte', c, .2, coat=.7, coatr=.05, sss=.08, ssss=.03); m.set('Emission Color', c); m.set('Emission Strength', .14); o = lathe('r', [(.0, .10), (.20, .10), (.29, .085), (.335, .04), (.345, -.02), (.34, -.12), (.0, -.12)], m, 96, 90); o.rotation_euler = (math.pi / 2, 0, 0); return o

def gota(s, R=.34, d=.70):
    """Botón en gota que señala tu nivel en el camino: s=1 con la punta arriba, -1 abajo."""
    k = .17; b = math.acos(R / d); O = [(R * math.cos(t), s * R * math.sin(t)) for t in np.linspace(math.pi / 2 + b, math.pi * 5 / 2 - b, 90)]
    a, z = O[-1], O[0]; tip = lambda u: tuple((1 - u) ** 2 * p + 2 * u * (1 - u) * q + u * u * r for p, q, r in zip((a[0] * k, s * (d - (d - abs(a[1])) * k)), (0, s * d), (z[0] * k, s * (d - (d - abs(z[1])) * k))))
    O += [tip(u) for u in np.linspace(0, 1, 16)]
    def esmalte(n, c, e):
        m = Mat(n, c, .2, coat=.7, coatr=.05, sss=.08, ssss=.03); m.set('Emission Color', c); m.set('Emission Strength', e); return m
    o = to_mesh(plate('g', O[::s], .24, esmalte('esmalte', '#ffcf24', .14), .07, 9))
    c = lathe('c', [(.0, .045), (.18, .045), (.238, .034), (.255, .0), (.0, -.02)], esmalte('loza', '#fff4e4', .12), 96, 60); c.rotation_euler = (math.pi / 2, 0, 0); c.location = (0, -.105, 0)
    return [o, c]
for k, s in (('arriba', 1), ('abajo', -1)): item('gota_' + k, (0, s * .17, .80, 1.16), 2.4, -16)(lambda s=s: gota(s))


def placa(base, tinta, tinta2, punto):
    n = 1536; u = n / 3; im = Image.new('RGB', (n, n), base); d = ImageDraw.Draw(im); q = lambda a: a * u
    for a, w in ((.075, 9), (.285, 7)): d.rounded_rectangle((q(a), q(a), n - q(a), n - q(a)), q(.16 if a < .1 else .06), outline=tinta, width=w)
    for i in range(12):
        c = .36 + (i + .5) * .19
        for x, y, vx, vy in ((c, .18, 1, 0), (c, 2.82, 1, 0), (.18, c, 0, 1), (2.82, c, 0, 1)):
            X, Y = q(x), q(y); r = q(.055); e = q(.034)
            for s_ in (-1, 1): cx, cy = X + vx * s_ * r * .72, Y + vy * s_ * r * .72; a, b = (r * .62, e * .8) if vx else (e * .8, r * .62); d.ellipse((cx - a, cy - b, cx + a, cy + b), fill=tinta)
            for s_ in (-1, 1): cx, cy = X + vy * s_ * r * .72, Y + vx * s_ * r * .72; a, b = (e * .7, r * .55) if vx else (r * .55, e * .7); d.ellipse((cx - a, cy - b, cx + a, cy + b), fill=tinta2)
            k = q(.016); d.ellipse((X - k, Y - k, X + k, Y + k), fill=punto); X += vx * q(.095); Y += vy * q(.095); k = q(.013); d.ellipse((X - k, Y - k, X + k, Y + k), fill=tinta)
    for cx, cy in ((.18, .18), (2.82, .18), (.18, 2.82), (2.82, 2.82)):
        X, Y = q(cx), q(cy)
        for i in range(8):
            a = i * TAU / 8; p = [(X + math.cos(a) * q(.085) * t - math.sin(a) * q(.026) * math.sin(math.pi * t) * k, Y + math.sin(a) * q(.085) * t + math.cos(a) * q(.026) * math.sin(math.pi * t) * k) for k, ts in ((1, np.linspace(0, 1, 9)), (-1, np.linspace(1, 0, 9))) for t in ts]; d.polygon(p, fill=tinta if i % 2 == 0 else tinta2)
        k = q(.026); d.ellipse((X - k, Y - k, X + k, Y + k), fill=punto)
    im = im.filter(ImageFilter.GaussianBlur(1.6)); m = Mat('placa', rough=.14, coat=1., coatr=.04, sss=.05, ssss=.02); tx = m.image(pil_image(im, 'placa'), 'Object'); nd = tx[0].node
    mp = m.node('Mapping'); m.l.new(m.coord('Object'), mp.inputs['Vector']); mp.inputs['Scale'].default_value = (1 / 3, 1 / 3, 1 / 3); mp.inputs['Location'].default_value = (.5, .5, 0); m.l.new(mp.outputs[0], nd.inputs['Vector']); m.set('Base Color', tx[0]); m.set('Emission Color', base); m.set('Emission Strength', .06)
    r = .15; O = [(sx * (1.5 - r) + r * math.cos(t), sz * (1.5 - r) + r * math.sin(t)) for sx, sz, t0 in ((1, 1, 0), (-1, 1, .5), (-1, -1, 1), (1, -1, 1.5)) for t in np.linspace(t0 * math.pi, (t0 + .5) * math.pi, 14)]; return [plate('placa', O[::-1], .12, m, .03, 6)]
item('panel', (0, -.01, 3.08, 3.12), 2.4, -9)(lambda: placa('#fff7ea', '#2553dc', '#8aa6f4', '#ffb41f')); item('panel_noche', (0, -.01, 3.08, 3.12), 2.4, -9)(lambda: placa('#fff2dc', '#7a2bb0', '#c79af0', '#ffb41f'))


@item('toldo', (0, -.62, 1.2, 1.40), 2.4)
def toldo():
    P = []
    for i, c in ((-1, '#ee1f35'), (0, '#fff6e6'), (1, '#ee1f35'), (2, '#fff6e6'), (-2, '#fff6e6')):
        m = Mat('lona%d' % i, c, .75, sheen=.35, sss=.08, ssss=.02); w = m.node('TexChecker'); m.l.new(m.coord('Object'), w.inputs['Vector']); w.inputs['Scale'].default_value = 130; m.bump(w.outputs[1], .12, .004); V, F_ = [], []; n, q = 24, 40; x0 = -.30 + i * .60
        for b in range(q + 1):
            for a in range(n + 1): u = a / n; z = .4 - b / q * (1.32 + .22 * math.sqrt(max(0, 1 - (u * 2 - 1) ** 2))); V.append((x0 + u * .60, -.10 * math.sin(u * math.pi) * min(1, b / q * 1.2 + .2), z))
        for b in range(q):
            for a in range(n): k = b * (n + 1) + a; F_.append((k, k + 1, k + n + 2, k + n + 1))
        o = mesh('l', V, F_, m); mod(o, 'SOLIDIFY', thickness=.012); P.append(o)
    return P


if __name__ == '__main__':
    out, fil = sys.argv[1], sys.argv[2].split(','); spp = int(sys.argv[3]) if len(sys.argv) > 3 else 64; os.makedirs(out, exist_ok=True); t0 = time.time(); n = 0
    for k, (fn, fr, px, pitch, o) in T.items():
        if not any(k.startswith(f) for f in fil) or os.path.exists(f'{out}/{k}.png'): continue
        S = reset(spp); studio(); fn(); ortho(*fr, px, pitch); c = project((fr[0], 0, fr[1])); shoot(f'{out}/{k}.png'); json.dump([round(c[0] - fr[2] * 50, 2), round(c[1] - fr[3] * 50, 2), px], open(f'{out}/{k}.json', 'w')); n += 1
    print('HECHO', sys.argv[2], n, round(time.time() - t0), 's')
