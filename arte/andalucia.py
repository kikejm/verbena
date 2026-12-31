"""Ronda y Sevilla: sus monumentos, los dos escenarios de cada una (cerca y horizonte). El camino desde arriba está en mapa.py (z8, z9).
Cerca: la cámara de la plaza. Horizonte: la de las lomas; todo lo que quede por debajo de z≈2 lo tapa el suelo de cerca."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import mapa, plaza
from mapa import *
import plaza, bmesh


# ---------------------------------------------------------------- cajas y bolas sin operadores
# Con miles de piezas, bpy.ops va cada vez más lento (y en esta versión de Blender se cae después de fundir casas).
def _pieza(name, loc, hacer, mat):
    me = D.meshes.new(name); bm = bmesh.new(); hacer(bm); bm.to_mesh(me); bm.free(); me.shade_smooth()
    o = D.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.location = loc
    if mat: me.materials.append(mat.m)
    return o


def box(name, loc, size, mat=None, bev=.01, seg=4, rot=None):
    o = _pieza(name, loc, lambda bm: bmesh.ops.create_cube(bm, size=1), mat); o.data.transform(Matrix.Diagonal((*size, 1)))
    if rot: o.rotation_euler = rot
    if bev: m = o.modifiers.new('b', 'BEVEL'); m.width = bev; m.segments = seg; m.limit_method = 'ANGLE'
    return o


def ball(name, loc, r, mat=None, sub=4, rot=None):
    o = _pieza(name, loc, lambda bm: bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1), mat); o.scale = r if hasattr(r, '__len__') else (r,) * 3
    if rot: o.rotation_euler = rot
    return o


def rapido():
    """Cambia box y ball en los demás talleres por estas, solo al hacer Ronda o Sevilla."""
    import kit, vida, sys as S_
    for m in (kit, plaza, mapa, vida, S_.modules.get('escenas'), S_.modules.get('__main__')):
        if m is not None: m.box, m.ball = box, ball


# ---------------------------------------------------------------- materiales
def sillar(n, tonos, junta, ancho=.62, alto=.30, rough=.85, bump=.5):
    """Sillería: hiladas medidas en el mundo, así cuadran entre piezas."""
    m = Mat(n, tonos[1], rough); g = m.node('NewGeometry'); s = m.node('SeparateXYZ'); m.l.new(g.outputs['Position'], s.inputs[0]); c = m.node('CombineXYZ'); m.l.new(m.math('ADD', s.outputs[0], s.outputs[1]), c.inputs[0]); m.l.new(s.outputs[2], c.inputs[1])
    b = m.node('TexBrick'); m.l.new(c.outputs[0], b.inputs['Vector']); b.inputs['Scale'].default_value = 1; b.inputs['Brick Width'].default_value = ancho; b.inputs['Row Height'].default_value = alto; b.inputs['Mortar Size'].default_value = min(ancho, alto) * .055
    for k, q in (('Color1', tonos[0]), ('Color2', tonos[2]), ('Mortar', junta)): b.inputs[k].default_value = lin(q)
    col = m.mix(m.ramp(m.noise(2.2, 7, .66), [(.35, 0.), (.7, .55)]), b.outputs['Color'], tonos[1]); col = m.mix(m.ramp(m.noise(.7, 6, .7, stretch=(2, 2, .35)), [(.5, 0.), (.72, .6)]), col, junta, 'MULTIPLY'); m.set('Base Color', col)
    m.bump(m.math('ADD', m.math('MULTIPLY', b.outputs['Fac'], -.6), m.noise(9, 7, .7)), bump, .06); m.mugre(junta, .3, .6); return m


def pared(n, c, sombra, rough=.85):
    m = Mat(n, c, rough); m.set('Base Color', m.mix(m.ramp(m.noise(1.6, 6, .65), [(.4, 0.), (.75, .5)]), c, sombra)); m.mugre(sombra, .3, .6); m.bump(m.noise(11, 6, .7), .3, .02); return m


def arco_pts(x, z0, zs, r, n=18):
    """Hueco de medio punto: de z0 al arranque zs, y la vuelta."""
    return [(x - r, z0), (x + r, z0), (x + r, zs)] + [(x + math.cos(a) * r, zs + math.sin(a) * r) for a in np.linspace(0, math.pi, n)[1:-1]] + [(x - r, zs)]


def dovelas(x, zs, r, y, mat, gordo=.13, n=26):
    return tube('dovelas', [(x + math.cos(a) * r, y, zs + math.sin(a) * r) for a in np.linspace(0, math.pi, n)], gordo, mat, 3)


def reja(x, y, z, w, h, hierro, n=9):
    """Balcón o barandilla de forja."""
    P = [tube('pasamanos', [(x - w / 2, y, z + h), (x + w / 2, y, z + h)], h * .06, hierro, 4), tube('solera', [(x - w / 2, y, z + .04), (x + w / 2, y, z + .04)], h * .05, hierro, 4)]
    for i in range(n + 1): xx = x - w / 2 + w * i / n; P.append(tube('barrote', [(xx, y, z), (xx, y - h * .10, z + h * .45), (xx, y, z + h)], h * .032, hierro, 3))
    return P


# ---------------------------------------------------------------- Ronda
def puente_nuevo(t, ancho=7.6, alto=7.0, z0=0.):
    """El Puente Nuevo visto desde el fondo del Tajo: el arco chico del río, el gran arco con su sala y su balcón, los dos arcos altos de los lados y el pretil con faroles."""
    s = sillar('piedraT', ('#c9955e', '#dcae72', '#eac489'), '#8a5c3c', .56, .28); cl = sillar('piedraC', ('#e4c090', '#eecf9e', '#f6dcae'), '#a87c54', .7, .24); os_ = Mat('vano', '#38212a', .9); hi = t.iron; k = alto / 7.0; w = ancho / 2; P = []
    Z = lambda v: z0 + v * k
    fuera = [(-w * .86, Z(-1.2)), (w * .86, Z(-1.2)), (w * .93, Z(3.4)), (w, Z(6.7)), (-w, Z(6.7)), (-w * .93, Z(3.4))]
    huecos = [arco_pts(0, Z(-1.0), Z(1.15), .56 * k), arco_pts(0, Z(2.55), Z(4.65), 1.12 * k), arco_pts(-w * .70, Z(3.5), Z(5.55), .44 * k), arco_pts(w * .70, Z(3.5), Z(5.55), .44 * k)]
    P.append(plate('frente', fuera, 1.5, s, .04, 3, 0, huecos))
    P.append(box('fondo', (0, .95, Z(2.4)), (ancho * .42, .3, 4.9 * k), os_, .0))        # lo que se ve por el gran arco: sombra, no cielo
    for q in (-1, 1): P.append(box('fondo_l', (q * w * .70, .7, Z(4.8)), (1.15 * k, .2, 2.9 * k), os_, .0))
    for x, zs, r, g in ((0, Z(1.15), .56 * k, .11), (0, Z(4.65), 1.12 * k, .16), (-w * .70, Z(5.55), .44 * k, .09), (w * .70, Z(5.55), .44 * k, .09)):
        P.append(dovelas(x, zs, r + g * .5, -.78, cl, g)); P.append(box('clave', (x, -.84, zs + r + g * .5), (g * 2, .22, g * 3.2), cl, .03))
        for q in (-1, 1): P.append(box('imposta', (x + q * (r + .10), -.80, zs - .02), (.34, .24, .14), cl, .025))
    # la sala sobre el gran arco, con su ventana y su balcón
    P.append(box('tabique', (0, .25, Z(4.35)), (2.3 * k, .5, 1.7 * k), s, .02)); P.append(plate('marco', arco_pts(0, Z(4.05), Z(4.72), .40 * k), .16, cl, .02, 3, -.08)); P.append(plate('ventana', arco_pts(0, Z(4.12), Z(4.70), .27 * k), .18, os_, .01, 2, -.10))
    P.append(box('losa', (0, -.34, Z(4.0)), (1.45 * k, .55, .12), cl, .02)); P += reja(0, -.58, Z(4.06), 1.35 * k, .46 * k, hi, 10)
    for q in (-1, 1):                                    # pilastras que bajan hasta el río
        x = q * 1.75 * k
        P.append(plate('pilar', [(x - .34, Z(-1.2)), (x + .34, Z(-1.2)), (x + .24, Z(6.45)), (x - .24, Z(6.45))], .42, s, .03, 3, -.88)); P.append(box('capitel', (x, -.92, Z(6.5)), (.72, .55, .16), cl, .03)); P.append(box('zapata', (x, -.92, Z(2.3)), (.86, .62, .2), cl, .04))
    P.append(box('cornisa', (0, -.10, Z(6.74)), (ancho + .35, 1.95, .2), cl, .04)); P.append(box('pretil', (0, -.62, Z(7.10)), (ancho + .1, .22, .52), s, .03)); P.append(box('albardilla', (0, -.62, Z(7.39)), (ancho + .2, .34, .09), cl, .025))
    for i in range(int(ancho / .42)): P.append(box('canecillo', (-w + .2 + i * .42, -1.0, Z(6.56)), (.14, .2, .16), cl, .02))
    for x in (-w * .9, -w * .45, 0, w * .45, w * .9): P += reja(x, -.62, Z(7.43), w * .38, .22, hi, 7) if x else []; P.append(tube('pie', [(x, -.62, Z(7.4)), (x, -.62, Z(8.15))], .035, hi, 4)); o = lathe('farol', [(.0, 0), (.09, .02), (.13, .24), (.0, .25)], t.bulb, 6, 0, smooth=False); o.location = (x, -.62, Z(8.12)); P.append(o); g = lathe('gorro', [(.17, 0), (.04, .12), (.0, .18)], hi, 6, 0, smooth=False); g.location = (x, -.62, Z(8.36)); P.append(g)
    return group('puente_nuevo', P)


def roca_tajo(n='tajo'):
    m = Mat(n, '#c99a62', .9); g = m.node('NewGeometry'); s = m.node('SeparateXYZ'); m.l.new(g.outputs['Position'], s.inputs[0]); e = m.node('SeparateXYZ'); m.l.new(g.outputs['Normal'], e.inputs[0])
    estrato = m.math('ADD', m.math('MULTIPLY', s.outputs[2], 1.55), m.math('MULTIPLY', m.noise(1.1, 6, .65), 2.6)); w = m.node('TexWave', bands_direction='X'); c = m.node('CombineXYZ'); m.l.new(estrato, c.inputs[0]); m.l.new(c.outputs[0], w.inputs['Vector']); w.inputs['Scale'].default_value = .55
    col = m.ramp(w.outputs[1], [(.0, '#a8784c'), (.35, '#d4a66c'), (.62, '#eac48a'), (1., '#f8e0ac')]); col = m.mix(m.ramp(m.noise(.9, 7, .7, stretch=(3, 3, .4)), [(.46, 0.), (.68, .75)]), col, '#7a5a50', 'MULTIPLY')
    verde = m.math('MULTIPLY', m.ramp(e.outputs[2], [(.42, 0.), (.62, 1.)]), m.ramp(m.noise(2.6, 6, .7), [(.4, 0.), (.56, 1.)])); m.set('Base Color', m.mix(verde, col, '#5f8a34')); m.mugre('#5a3a34', .9, .7); m.bump(m.math('ADD', m.noise(2.4, 9, .72), m.math('MULTIPLY', w.outputs[1], .4)), .85, .22); return m


def pared_tajo(x0, x1, alto, y, mat, seed, caida=1.6, borde=None):
    """Un frente de roca cortada a pico, con repisas. borde(u) baja la cima."""
    nx, nz = max(40, int((x1 - x0) * 16)), int(alto * 14); V, F = [], []
    for j in range(nz + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / nz; x = x0 + (x1 - x0) * u; h = alto - (borde(u) if borde else 0); z = -1.4 + (h + 1.4) * v
            r = noise.fractal(Vector((x * .75 + seed, z * .28, seed)), 1., 2.1, 5); c = abs(noise.noise(Vector((x * 1.9 + seed * 2, z * .35, 3.)))); repisa = abs(((z * .62 + .25 * noise.noise(Vector((x, z, seed)))) % 1) - .5)
            V.append((x, y - caida * (1 - v) ** 1.6 - .75 * r - .55 * (.25 - c if c < .25 else 0) * 3 - .22 * repisa, z))
    for j in range(nz):
        for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
    n = len(V); V += [(x0 + (x1 - x0) * i / nx, y + 4.5, alto - (borde(i / nx) if borde else 0) - .1) for i in range(nx + 1)]
    for i in range(nx): a = nz * (nx + 1) + i; F.append((a, a + 1, n + i + 1, n + i))
    return mesh('tajo', V, F, mat, False)


def mata(m, x, y, z, r, seed=0):
    o = ball('matorral', (x, y, z), (r, r * .8, r * .75), m, 3); displace(o, lambda v: .28 * noise.noise(v * 3.1 + Vector((seed, 0, 0)))); return o


def blanca(t, x, y, z, w=1.15, h=1.1, k=1., rot=0., **o):
    """Casa encalada de pueblo, con su teja y sus rejas, para ponerla en una cornisa."""
    g = t.house(0, 0, w / k, h / k, 1.6, 0, o.pop('base', 'blanco'), o.pop('sh', None), o.pop('roof', .42), False, o.pop('bal', False), o.pop('cols', 2), o.pop('floors', 2), lamp=False); g.location = (x, y, z); g.scale = (k,) * 3; g.rotation_euler.z = rot; return g


def fundir(g):
    """Junta una casa entera en una sola malla: así las copias cuestan casi nada."""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); V, F, I, M = [], [], [], []; objs = [o for o in g.children_recursive]
    for o in objs:
        if o.type not in ('MESH', 'CURVE'): continue
        e = o.evaluated_get(dg); me = e.to_mesh(); base = len(V); W = o.matrix_world; V += [W @ v.co for v in me.vertices]
        for p in me.polygons:
            m = me.materials[p.material_index] if me.materials else None
            if m not in M: M.append(m)
            F.append([base + i for i in p.vertices]); I.append(M.index(m))
        e.to_mesh_clear()
    for o in objs: o.hide_render = True      # se quedan escondidas: quitarlas aquí hace caer a Blender
    me = D.meshes.new('casa_f'); me.from_pydata([tuple(v) for v in V], [], F)
    for m in M: me.materials.append(m)
    me.polygons.foreach_set('material_index', I); me.update(); return me


def caserio(t, rn, n=9, bases=('blanco',), shs=(None, 'verde')):
    """Unas cuantas casas distintas de las que se sacan copias. Devuelve pon(x, y, z, w, h, k, rot)."""
    P = []
    for i in range(n):
        w, h, fl = (1.5, 1.7, 2) if i % 3 == 0 else (1.3, 1.25, 1) if i % 3 == 1 else (1.7, 2.1, 2)
        g = t.house(0, 0, w, h, 1.6, 0, bases[i % len(bases)], shs[i % len(shs)], .4 + .12 * (i % 2), False, i % 4 == 0, 2, fl, lamp=False); P.append((fundir(g), w, h))
    def pon(x, y, z, w, h, k=1., rot=0., i=None):
        me, w0, h0 = P[rn.randrange(n) if i is None else i % n]; o = D.objects.new('casa_c', me); bpy.context.scene.collection.objects.link(o); o.location = (x, y, z); o.scale = (w / w0 * k / .8, k, h / h0 * k / .8); o.rotation_euler.z = rot; return o
    return pon


def plaza_toros(t, r=2.6, h=2.0, puerta=True):
    """La Real Maestranza: anillo encalado con arcos, filete de almagra, tejado circular, albero dentro y la portada de piedra con su balcón."""
    cal = pared('cal_t', '#fdf6e8', '#d8c0a0'); al = pared('almagra', '#b83a22', '#7a2014'); oc = pared('albero', '#e8b048', '#c08028'); os_ = Mat('vano_t', '#4a2a2a', .9); pi = sillar('piedra_p', ('#d8b488', '#e8c89c', '#f0d8b0'), '#9a7450', .34, .18); P = []
    P.append(lathe('muro', [(r, 0), (r, h), (r - .34, h), (r - .34, 0)], cal, 96, 0, smooth=False)); P.append(lathe('zocalo', [(r + .03, 0), (r + .03, .22), (r - .3, .22)], al, 96, 0, smooth=False))
    for z, g in ((h * .52, .05), (h - .06, .08)): P.append(lathe('filete', [(r + .02, z), (r + .07, z + g * .4), (r + .02, z + g)], oc, 96, 0, smooth=False))
    P.append(lathe('tejado', [(r + .22, h), (r - .2, h + .38), (r - .75, h + .10), (r - .6, h - .05)], t.teja, 96, 0, smooth=False))
    for i in range(48): a = i * TAU / 48; P.append(tube('lomo', [((r + .22) * math.sin(a), -(r + .22) * math.cos(a), h + .02), ((r - .2) * math.sin(a), -(r - .2) * math.cos(a), h + .40)], .045, t.teja, 3))
    n = 30
    for i in range(n):                                   # dos pisos de arcos
        a = (i + .5) * TAU / n
        if puerta and abs(math.atan2(math.sin(a), math.cos(a))) < .42: continue
        for z, hh, rr in ((.34, .36, .14), (h * .52 + .22, .28, .15)):
            for d, m, k, gr in ((r + .005, oc, 1.3, .06), (r + .03, os_, 1., .05)):
                q = plate('arco', arco_pts(0, z - (.0 if k == 1 else .04), z + hh, rr * k), gr, m, .01, 2, 0); q.location = (d * math.sin(a), -d * math.cos(a), 0); q.rotation_euler.z = a; P.append(q)
    P.append(lathe('ruedo', [(.0, .05), (r - .35, .05)], oc, 64, 0)); P.append(lathe('barrera', [(r - .9, .05), (r - .9, .34), (r - .98, .34), (r - .98, .05)], al, 64, 0, smooth=False))
    for k, z in enumerate((.35, .62, .9)): P.append(lathe('grada', [(r - .34, z), (r - .5 - .16 * (2 - k), z), (r - .5 - .16 * (2 - k), z - .28)], pi, 64, 0, smooth=False))
    for k in (.45, .72): P.append(tube('raya', [(k * r * math.sin(a), -k * r * math.cos(a), .07) for a in np.linspace(0, TAU, 40, endpoint=False)], .018, cal, 3, None, True))
    if puerta:
        y = -r - .12; P.append(box('portada', (0, y + .1, h * .60), (1.55, .34, h * 1.2), pi, .03))
        P.append(plate('porton', arco_pts(0, 0, .72, .34), .1, t.wood, .02, 2, y - .09)); P.append(dovelas(0, .72, .40, y - .10, pi, .07))
        for q in (-1, 1):
            for x in (.52, .70): P.append(lathe('columna', [(.085, 0), (.085, .10), (.058, .14), (.052, 1.1), (.085, 1.17), (.085, 1.22)], pi, 20, 0)); P[-1].location = (q * x, y - .14, 0)
        P.append(box('balcon', (0, y - .18, 1.28), (1.75, .42, .11), pi, .02)); P += reja(0, y - .36, 1.33, 1.6, .34, t.iron, 14); P.append(plate('hueco_b', arco_pts(0, 1.36, 1.78, .20), .1, os_, .01, 2, y - .08))
        P.append(plate('fronton', [(-.85, h * 1.19), (.85, h * 1.19), (.45, h * 1.34), (0, h * 1.52), (-.45, h * 1.34)], .3, pi, .03, 3, y + .06)); o = lathe('escudo', [(.0, .03), (.17, .02), (.2, -.02), (.0, -.03)], oc, 32, 0); o.rotation_euler.x = math.pi / 2; o.location = (0, y - .12, h * 1.31); P.append(o)
        for x in (-.8, .8): P.append(ball('bola_p', (x, y + .06, h * 1.26), .09, pi, 3))
    return group('plaza_toros', P)


def arco_felipe(t):
    """El arco de Felipe V: sillares dorados, un medio punto y sus tres remates."""
    s = sillar('piedra_f', ('#d2a468', '#e4bc80', '#efce98'), '#8c6440', .42, .24); P = [plate('arco', [(-1.15, 0), (1.15, 0), (1.15, 2.35), (-1.15, 2.35)], .7, s, .04, 3, 0, [arco_pts(0, .001 + .04, 1.25, .66)]), dovelas(0, 1.25, .73, -.37, s, .09), box('cornisa', (0, 0, 2.42), (2.55, .9, .15), s, .03)]
    for x, h in ((-.92, .62), (0, .95), (.92, .62)):
        P.append(box('dado', (x, 0, 2.6), (.36, .4, .26), s, .03)); o = lathe('pinaculo', [(.15, 0), (.05, h * .7), (.0, h * .75)], s, 4, 0, smooth=False); o.location = (x, 0, 2.72); P.append(o); P.append(ball('bola_f', (x, 0, 2.72 + h * .82), .095, s, 3))
    return group('arco_felipe', P)


def almocabar(t):
    """Puerta de Almocábar: dos torreones redondos y un arco entre ellos."""
    s = sillar('piedra_a', ('#c49a68', '#d8b080', '#e4c496'), '#866244', .36, .22); P = []
    for q in (-1, 1):
        P.append(lathe('torreon', [(.66, 0), (.62, 2.2), (.70, 2.3), (.70, 2.42), (.0, 2.42)], s, 36, 0, smooth=False)); P[-1].location.x = q * 1.25
        for a in np.linspace(0, TAU, 9, endpoint=False): P.append(box('almena', (q * 1.25 + math.sin(a) * .60, -math.cos(a) * .60, 2.58), (.22, .16, .3), s, .02, 2, (0, 0, a)))
        P.append(box('saetera', (q * 1.25, -.66, 1.35), (.08, .08, .34), Mat('sae%d' % q, '#33202a', .9), .0))
    P.append(plate('lienzo', [(-.75, 0), (.75, 0), (.75, 2.0), (-.75, 2.0)], .55, s, .03, 3, .05, [arco_pts(0, .04, .95, .50)])); P.append(dovelas(0, .95, .56, -.24, s, .075)); P.append(plate('porton', arco_pts(0, 0, .95, .49), .08, t.wood, .01, 2, .18))
    for i in range(3): P.append(box('almena2', (-.45 + i * .45, .05, 2.14), (.22, .5, .28), s, .02))
    return group('almocabar', P)


def olivo(t, x, y, z=0., k=1., seed=0):
    m = Mat('hoja_ol%d' % seed, '#8aa050', .7); m.set('Base Color', m.ramp(m.noise(7, 5, .7), [(.3, '#566e30'), (.55, '#8aa44c'), (.8, '#c0cc84')])); P = [tube('tronco', [(0, 0, 0), (.07, 0, .25), (-.03, .02, .5), (.02, 0, .75)], .085, t.wood, 5, [1.5, 1., .9, .7])]
    rn = random.Random(seed)
    for i in range(6): a = rn.uniform(0, TAU); r = rn.uniform(.05, .34); o = ball('hoja', (math.cos(a) * r, math.sin(a) * r, .86 + rn.uniform(-.1, .2)), rn.uniform(.22, .34), m, 4); displace(o, lambda v: .20 * noise.noise(v * 4.5)); P.append(o)
    g = group('olivo', P); g.location = (x, y, z); g.scale = (k,) * 3; return g


def cascada(x, y, z1, z0, w, seed=2):
    a = Mat('agua_c', '#cfeefa', .15, coat=1.); a.set('Base Color', a.ramp(a.noise(5, 6, .7, stretch=(6, 6, .5)), [(.3, '#7cc8e8'), (.55, '#d8f4ff'), (.75, '#ffffff')])); a.set('Emission Color', '#a8e0f8'); a.set('Emission Strength', .12); rn = random.Random(seed)
    for i in range(9):
        dx = (i - 4) / 8 * w + rn.uniform(-.04, .04); tube('chorro', [(x + dx * (.6 + .4 * u), y - .5 * math.sin(u * 1.5) - rn.uniform(0, .06), z1 + (z0 - z1) * u ** 1.4) for u in np.linspace(0, 1, 7)], w * rn.uniform(.05, .10), a, 3, [.6, .8, 1, 1.1, 1.2, 1.3, 1.5])
    e = Mat('espuma', '#ffffff', .8)
    for i in range(26): ball('espuma_c', (x + rn.uniform(-w, w) * .8, y - .7 + rn.uniform(-.3, .2), z0 + rn.uniform(-.1, .35)), rn.uniform(.1, .26), e, 2)


def ronda_lejos(t, rn):
    """El Tajo desde abajo: el puente entre las dos paredes, el pueblo blanco asomado y la serranía detrás."""
    rapido()
    roca = roca_tajo(); ve = Mat('matorral', '#4f7a30', .85); ve.set('Base Color', rnd_ramp(ve, [(.0, '#3a6428'), (.55, '#5f8a34'), (1., '#94a848')]))
    Y = 25.; Z0 = .55
    g = puente_nuevo(t, 7.4, 6.9, Z0); g.location = (0, Y, -.15); g.scale = (1.08, 1.08, 1.08)
    pared_tajo(-17., -3.25, 7.45, Y + .2, roca, 3, 1.7, lambda u: 2.3 * max(0, 1 - u / .45) ** 1.4 + .25 * abs(noise.noise(Vector((u * 9, 1, 0)))))
    pared_tajo(3.25, 17., 7.45, Y + .2, roca, 11, 1.7, lambda u: 2.6 * max(0, (u - .5) / .5) ** 1.4 + .25 * abs(noise.noise(Vector((u * 9, 2, 0)))))
    cascada(.02, Y - .7, Z0 + 1.0, -.3, 1.15)
    for i in range(330):                                 # matas colgadas de las repisas y al pie
        q = -1 if i % 2 else 1; x = q * rn.uniform(3.3, 13); z = rn.uniform(-.3, 6.4) if i % 3 else rn.uniform(.6, 2.6); r = rn.uniform(.14, .36) * (1.5 if z < 2.2 else .8)
        mata(ve, x, Y - 1.0 - 1.4 * (1 - min(1, z / 7)) ** 1.6 - rn.uniform(0, .25), z, r, i)
    pon = caserio(t, rn, 9, ('blanco', 'blanco', 'ocre', 'blanco'), (None, 'verde', None, 'azul'))
    for q in (-1, 1):
        for i, (x, h, w, dz) in enumerate(((4.5, 1.5, 1.35, 0.), (5.95, 1.15, 1.2, 0.), (7.3, 1.75, 1.3, -.1), (8.75, 1.2, 1.25, -.5), (10.2, 1.5, 1.3, -1.0), (11.7, 1.2, 1.3, -1.8))):
            pon(q * x, Y + .85 + (i % 3) * .3, 7.3 + dz, w, h, .8, q * -.05 * (i % 2), i + (q > 0) * 3)
        for i, x in enumerate((5.2, 8.0, 10.9)): pon(q * x, Y + 2.6, 8.0 - i * .65, 1.2, 1.3, .8, 0, i * 3)
    c = blanca(t, -6.6, Y + 3.2, 8.5, 1.1, 2.4, .8, 0, floors=3, cols=1); o = lathe('chapitel', [(.62, 0), (.0, .9)], t.teja, 4, 0, smooth=False); o.location = (-6.6, Y + 3.2, 11.2); o.rotation_euler.z = math.pi / 4
    for x in (-3.9, -3.55, 3.55, 3.9): olivo(t, x, Y - .1, 7.3, .7, int(abs(x * 10)))
    sierra = Mat('sierra_r', '#7c8ea8', .95); sierra.set('Base Color', sierra.ramp(sierra.noise(.35, 8, .7), [(.3, '#66789c'), (.55, '#8c9cae'), (.75, '#b4b098')])); sierra.bump(sierra.noise(1.6, 9, .72), .8, .35)
    PI = [(-18, 58, 13.0, 12), (-7, 66, 14.5, 11), (5, 70, 12.0, 10), (15, 60, 15.0, 12), (27, 66, 12, 10)]
    V, F = [], []; nx, ny = 200, 70
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = -34 + 68 * i / nx, 44 + 36 * j / ny; r = noise.fractal(Vector((x * .16, y * .16, 4)), 1., 2.1, 6)
            V.append((x, y, max(1.5 + r, max(h * max(0, 1 - math.hypot(x - a, y - b) / w) ** 1.1 * (1 + .16 * r) + .7 * r for a, b, h, w in PI))))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
    mesh('serrania', V, F, sierra)


def ronda_cerca(t, rn):
    """La Alameda: albero, la plaza de toros a un lado, la Puerta de Almocábar al otro y la baranda del mirador al fondo."""
    rapido()
    alb = Mat('albero', '#e8b868', .95); alb.set('Base Color', alb.ramp(alb.noise(1.4, 7), [(.3, '#d89c50'), (.6, '#ecc478'), (.8, '#f8dca0')])); alb.bump(alb.math('ADD', alb.noise(5, 6), alb.math('MULTIPLY', alb.noise(45, 3), .4)), .45, .035); o = mesh('albero', [(-20, -20, -.01), (20, -20, -.01), (20, 9.4, -.01), (-20, 9.4, -.01)], [(0, 1, 2, 3)], alb, False)
    import escenas; o = escenas.senda_(t.md, ('#c89a74', '#e8c49c', '#8a6448'), 1.45, 3.2); o.data.transform(Matrix.Diagonal((1, .66, 1, 1))); o.location.y = -4.8      # empieza por debajo del borde de la pantalla: sin esto se veía cortado
    g = plaza_toros(t, 2.6, 2.3); g.location = (4.5, 5.6, 0); g.rotation_euler.z = -.55
    g = almocabar(t); g.location = (-3.55, 6.4, 0); g.scale = (1.0,) * 3; g.rotation_euler.z = .22
    t.house(-5.0, -.4, 2.6, 4.3, 3, -.24, 'blanco', 'verde', .9, True, True, 2, 2, dcol='verde'); t.house(6.0, -3.0, 2.4, 3.2, 3, .28, 'ocre', 'verde', .8, True, True, 2, 2, dcol='verde'); t.house(-6.3, 9.0, 2.6, 3.0, 3, -.1, 'blanco', 'azul', .8, True, True, 2, 2)
    pi = sillar('piedra_m', ('#d4ae7c', '#e4c494', '#eed4a8'), '#94704c', .5, .22)
    for x0, x1 in ((-3.3, -1.75), (1.75, 3.3)):          # el mirador del Tajo
        P = reja((x0 + x1) / 2, 8.9, .12, x1 - x0, .85, t.iron, 9); box('zocalo_m', ((x0 + x1) / 2, 8.9, .08), (x1 - x0 + .2, .3, .2), pi, .03)
        for x in (x0, x1): box('poste_m', (x, 8.9, .55), (.26, .26, 1.1), pi, .04); ball('bola_m', (x, 8.9, 1.24), .14, pi, 3)
    for x, y, k in ((-2.6, 4.6, 1.25), (-3.3, 8.6, 1.1), (-2.9, -4.6, 1.0)): olivo(t, x, y, 0, k, int(abs(x * 7 + y)))
    import escenas as es
    es.sitio(es.farola(t), -2.45, 1.6, 1.12); es.sitio(es.farola(t), 2.55, 2.4, 1.12)
    t.stall(-3.75, -3.2, .30, 'verde'); es.valla(t, 6.0, -5.0, 6.4, -2.0, 6, 'ocre')
    for x, y in ((3.3, -2.6), (3.75, -3.3)): link(t.pot, (x, y, 0), (0, 0, x), 2.3)
    es.hierba(rn, 500, ('#6a8a30', '#90aa44', '#c0cc70'), ((-6, 6), (-9, 9)), ('#ffffff', '#ffd23f', '#f0405a'), (.10, .22), libre=lambda x, y: abs(x - .5 * math.sin(y * .35)) > 2.3)
    t.bunting((-3.6, -.6, 3.9), (3.9, -.4, 3.8), .75, 24)


# ---------------------------------------------------------------- Sevilla
def giralda(t, h=11.0):
    """La Giralda: el alminar de ladrillo con sus paños de rombos y sus balcones pareados, el cuerpo de campanas, los remates escalonados y el Giraldillo."""
    lad = sillar('ladrillo', ('#d08a5c', '#dc9a68', '#e8ac78'), '#a8623e', .22, .07, .9, .3); claro = pared('piedra_g', '#f4dcb8', '#c8a078'); os_ = Mat('vano_g', '#3a2430', .9); br = Mat('bronce_g', '#d89a30', .25, metal=1.); teja = pared('azulejo_g', '#2a8a6a', '#14503c', .25); P = []; k = h / 11.0; w = 1.62 * k; H = 6.6 * k
    P.append(box('cana', (0, 0, H / 2), (w, w, H), lad, .03)); P.append(box('basa', (0, 0, .3 * k), (w + .16, w + .16, .6 * k), claro, .03))
    y = -w / 2 - .02
    for q in (-1, 1):                                   # paños de sebka a los lados, en la mitad de arriba
        x = q * w * .34; P.append(box('pano', (x, y, H * .72), (w * .22, .03, H * .42), claro, .01))
        for i in range(17):
            z = H * .52 + i * H * .024
            for d in (-1, 1): P.append(tube('rombo', [(x - w * .10, y - .03, z - d * H * .014), (x, y - .03, z), (x + w * .10, y - .03, z + d * H * .014)], .013 * k, lad, 2))
    for i, z in enumerate((.95, 1.9, 2.85, 3.8, 4.75, 5.6)):   # balcones pareados, subiendo por el centro
        z *= k
        P.append(box('alfiz', (0, y, z + .22 * k), (.56 * k, .035, .66 * k), claro, .01))
        for q in (-1, 1): P.append(plate('ajimez', arco_pts(q * .10 * k, z, z + .30 * k, .075 * k), .06, os_, .005, 2, y - .03))
        P.append(tube('parteluz', [(0, y - .08, z), (0, y - .08, z + .34 * k)], .018 * k, claro, 4)); P.append(box('antepecho', (0, y - .06, z - .03), (.5 * k, .12, .07 * k), claro, .01))
        if i % 2: P += reja(0, y - .13, z, .46 * k, .14 * k, t.iron, 6)
    def cuerpo(z, a, alto, n, mat, arcos=True, bolas=True):
        P.append(box('cornisa', (0, 0, z), (a + .2 * k, a + .2 * k, .13 * k), claro, .025)); P.append(box('tambor', (0, 0, z + alto / 2), (a, a, alto), mat, .02))
        if arcos:
            for i in range(n):
                x = -a / 2 + a * (i + .5) / n; rr = a / n * .30
                P.append(plate('vano', arco_pts(x, z + alto * .14, z + alto * .60, rr), .06, os_, .005, 2, -a / 2 - .02)); P.append(dovelas(x, z + alto * .60, rr + .03 * k, -a / 2 - .05, claro, .028 * k, 12))
                o = lathe('campana', [(.0, .30), (.05, .29), (.09, .18), (.13, .02), (.15, .0), (.0, .0)], br, 24, 30); o.scale = (rr / .17,) * 3; o.location = (x, -a / 2 - .09, z + alto * .34); P.append(o)
        if bolas:
            for x in (-a / 2, a / 2):
                for yy in (-a / 2, a / 2): u = lathe('jarra', [(.02, 0), (.05, .05), (.02, .09), (.085, .19), (.06, .28), (.02, .34), (.0, .4)], claro, 16, 24); u.scale = (k,) * 3; u.location = (x, yy, z + .06 * k); P.append(u)
    cuerpo(H, w * 1.02, 1.45 * k, 3, claro)
    cuerpo(H + 1.5 * k, w * .72, .95 * k, 1, lad)
    o = lathe('esfera_g', [(.0, .03), (.2, .03), (.23, .0), (.2, -.03), (.0, -.03)], claro, 40, 0); o.scale = (k,) * 3; o.rotation_euler.x = math.pi / 2; o.location = (0, -w * .36 - .12, H + 2.3 * k); P.append(o)
    cuerpo(H + 2.5 * k, w * .52, .62 * k, 2, claro)
    z = H + 3.18 * k
    P.append(lathe('linterna', [(.30, 0), (.30, .42), (.36, .46), (.0, .46)], lad, 8, 0, smooth=False)); P[-1].scale = (k,) * 3; P[-1].location.z = z
    for a in np.linspace(0, TAU, 8, endpoint=False): P.append(box('vanito', (math.sin(a) * .29 * k, -math.cos(a) * .29 * k, z + .22 * k), (.09 * k, .03, .26 * k), os_, .01, 2, (0, 0, a)))
    c = lathe('cupulin', [(.34, 0), (.28, .18), (.14, .3), (.05, .36), (.0, .38)], teja, 32, 40); c.scale = (k,) * 3; c.location.z = z + .46 * k; P.append(c)
    z += .86 * k; P.append(ball('bola_g', (0, 0, z + .1 * k), .15 * k, br, 4))
    Z = z + .22 * k                                     # el Giraldillo, con su palma y su escudo
    P.append(lathe('tunica', [(.13, 0), (.07, .25), (.055, .42), (.0, .44)], br, 16, 0)); P[-1].scale = (k,) * 3; P[-1].location.z = Z; P.append(ball('cabeza', (0, 0, Z + .52 * k), .07 * k, br, 3)); P.append(tube('asta', [(.2 * k, 0, Z + .05 * k), (.16 * k, 0, Z + 1.0 * k)], .014 * k, br, 3))
    P.append(plate('pendon', [(.17 * k, Z + .98 * k), (.66 * k, Z + .9 * k), (.55 * k, Z + .76 * k), (.66 * k, Z + .6 * k), (.17 * k, Z + .64 * k)], .03, br, .005, 2, 0)); P.append(tube('brazo_g', [(0, -.02, Z + .36 * k), (.17 * k, -.02, Z + .42 * k)], .025 * k, br, 3))
    o = lathe('rodela', [(.0, .02), (.11, .01), (.13, -.02), (.0, -.03)], br, 24, 0); o.scale = (k,) * 3; o.rotation_euler.x = math.pi / 2; o.location = (-.14 * k, -.06, Z + .32 * k); P.append(o)
    return group('giralda', P)


def torre_oro(t, k=1.):
    """La Torre del Oro: cuerpo de doce lados con almenas, otro menor encima y la linterna con cúpula dorada."""
    s = sillar('piedra_o', ('#d8a860', '#e8bc74', '#f2cc8a'), '#a07438', .34, .18); cl = pared('piedra_o2', '#f6e0b4', '#c8a470'); os_ = Mat('vano_o', '#3a2430', .9); oro = Mat('oro_o', '#ffc43a', .2, metal=1.); P = []
    def tambor(r, z, h, n=12):
        o = lathe('tambor', [(r, 0), (r, h), (.0, h)], s, n, 0, smooth=False); o.location.z = z; o.rotation_euler.z = math.pi / n; P.append(o)
        for zz, g in ((z + .05, .08), (z + h - .06, .1)): o = lathe('moldura', [(r + .02, 0), (r + .1, g * .5), (r + .02, g)], cl, n, 0, smooth=False); o.location.z = zz; o.rotation_euler.z = math.pi / n; P.append(o)
        for i in range(n):
            a = i * TAU / n
            for f in (-.27, 0, .27): x = r * math.sin(a) * 1.0 + math.cos(a) * f * r * .5; yy = -r * math.cos(a) * 1.0 + math.sin(a) * f * r * .5; P.append(box('almena', (x, yy, z + h + .11), (r * .09, .1, .22), cl, .015, 2, (0, 0, a))); o = lathe('pico', [(r * .065, 0), (.0, .09)], cl, 4, 0, smooth=False); o.location = (x, yy, z + h + .22); P.append(o)
        return z + h
    z = tambor(1.15, 0, 3.0)
    for i in range(-2, 3):
        a = i * TAU / 12
        for zz, rr in ((1.0, .11), (2.05, .14)):
            q = plate('ventana', arco_pts(0, zz, zz + .3, rr), .06, os_, .01, 2, 0); q.location = (1.14 * math.sin(a), -1.14 * math.cos(a), 0); q.rotation_euler.z = a; P.append(q)
    z = tambor(.66, z, 1.35)
    for i in range(-2, 3): a = i * TAU / 12; q = plate('ventanita', arco_pts(0, z - 1.0, z - .62, .09), .06, os_, .01, 2, 0); q.location = (.66 * math.sin(a), -.66 * math.cos(a), 0); q.rotation_euler.z = a; P.append(q)
    o = lathe('linterna_o', [(.34, 0), (.34, .66), (.42, .72), (.0, .72)], cl, 32, 0, smooth=False); o.location.z = z; P.append(o)
    for i in range(-2, 3): a = i * TAU / 10; q = plate('vanito', arco_pts(0, z + .14, z + .42, .06), .05, os_, .005, 2, 0); q.location = (.34 * math.sin(a), -.34 * math.cos(a), 0); q.rotation_euler.z = a; P.append(q)
    c = lathe('cupula_o', [(.40, 0), (.38, .14), (.28, .34), (.12, .46), (.05, .50), (.0, .52)], oro, 48, 60); c.location.z = z + .72; P.append(c); P.append(ball('b1', (0, 0, z + 1.32), .09, oro, 3)); P.append(tube('asta_o', [(0, 0, z + 1.3), (0, 0, z + 1.75)], .022, oro, 3)); P.append(plate('veleta', [(.02, z + 1.74), (.3, z + 1.66), (.02, z + 1.58)], .02, oro, .004, 2, 0))
    g = group('torre_oro', P); g.scale = (k,) * 3; return g


def catedral(t, k=1.):
    """La Catedral: naves escalonadas, contrafuertes, arbotantes y un bosque de pináculos."""
    s = sillar('piedra_cat', ('#d0ac80', '#e0c094', '#ecd2a8'), '#96744e', .4, .2); os_ = Mat('vano_cat', '#3a2a44', .5); P = []
    def pinaculo(x, y, z, h): P.append(box('pie', (x, y, z + h * .2), (.16, .16, h * .4), s, .02)); o = lathe('aguja', [(.11, 0), (.0, h * .65)], s, 4, 0, smooth=False); o.location = (x, y, z + h * .4); P.append(o)
    def nave(y, w, d, h):
        P.append(box('nave', (0, y, h / 2), (w, d, h), s, .03)); n = int(w / .62)
        for i in range(n):
            x = -w / 2 + w * (i + .5) / n; P.append(plate('ojival', [(x - .12, h - 1.0), (x + .12, h - 1.0), (x + .12, h - .5), (x + .07, h - .32), (x, h - .22), (x - .07, h - .32), (x - .12, h - .5)], .06, os_, .005, 2, y - d / 2 - .02))
        for i in range(n + 1): x = -w / 2 + w * i / n; P.append(box('contrafuerte', (x, y - d / 2 - .08, h / 2), (.13, .22, h), s, .02)); pinaculo(x, y - d / 2 - .08, h, .75)
        for i in range(n * 2 + 1): x = -w / 2 + w * i / (n * 2); P.append(box('cresteria', (x, y - d / 2 + .02, h + .11), (.07, .07, .22), s, .01))
    nave(0, 5.0, 1.0, 2.6); nave(1.0, 3.8, 1.0, 3.9)
    for i in range(6):
        x = -1.9 + i * .76; P.append(tube('arbotante', [(x, -.55, 2.7), (x, -.1, 3.25), (x, .5, 3.6)], .045, s, 3))
    P.append(box('cimborrio', (0, 1.6, 4.3), (1.3, 1.0, 1.0), s, .03))
    for x in (-.65, .65): pinaculo(x, 1.15, 4.8, 1.0)
    o = lathe('roseton', [(.0, .03), (.34, .02), (.40, -.02), (.0, -.04)], os_, 32, 0); o.rotation_euler.x = math.pi / 2; o.location = (0, .46, 3.2); P.append(o); P.append(tube('aro_r', [(math.cos(a) * .38, .42, 3.2 + math.sin(a) * .38) for a in np.linspace(0, TAU, 30, endpoint=False)], .05, s, 3, None, True))
    g = group('catedral', P); g.scale = (k,) * 3; return g


def setas(t, k=1.):
    """Las Setas: cubiertas de madera en retícula, con forma de hongo, sobre sus troncos."""
    m = Mat('madera_s', '#eab878', .55, coat=.3); m.set('Base Color', m.ramp(m.noise(3, 5, .6, stretch=(1, 1, 4)), [(.3, '#d89c5a'), (.6, '#ecbc7c'), (.85, '#f8d8a0')])); pie = pared('hormigon', '#f0e4d4', '#c0aa94'); P = []
    lob = [(-1.9, 0, 3.1, 1.55, 1.2), (.1, .3, 3.55, 1.75, 1.35), (2.1, -.1, 3.0, 1.45, 1.15), (.9, -.5, 3.0, 1.0, .9)]
    def alto(x, y):
        v = [zz - .55 * d * d + .09 * math.sin(x * 2.7) * math.sin(y * 3.1) for a, b, zz, rx, ry in lob for d in (math.hypot((x - a) / rx, (y - b) / ry) * (1 + .14 * noise.noise(Vector((x * 1.3, y * 1.3, 0)))),) if d < 1]
        return max(v) if v else None
    for eje in (0, 1):
        for c in np.arange(-3.8, 3.81, .24) if eje == 0 else np.arange(-1.7, 1.71, .24):
            tramo = []
            for q in (np.arange(-1.7, 1.75, .09) if eje == 0 else np.arange(-3.8, 3.85, .09)):
                x, y = (c, q) if eje == 0 else (q, c); z = alto(x, y)
                if z is not None: tramo.append((x, y, z))
                if (z is None or q >= (1.69 if eje == 0 else 3.78)) and tramo:
                    if len(tramo) > 2:
                        n = len(tramo); V = [p for x_, y_, z_ in tramo for p in ((x_, y_, z_), (x_, y_, z_ - .2))]; F = [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(n - 1)]; o = mesh('costilla', V, F, m, False); mod(o, 'SOLIDIFY', thickness=.045, offset=0); P.append(o)
                    tramo = []
    for x, y, r, h in ((-1.9, 0, .34, 2.8), (.1, .35, .42, 3.3), (2.1, -.1, .32, 2.7)):
        P.append(lathe('tronco', [(r * 1.25, 0), (r, .5), (r * .85, h * .7), (r * 2.0, h)], pie, 8, 0, smooth=False)); P[-1].location = (x, y, 0)
    g = group('setas', P); g.scale = (k,) * 3; return g


def puente_triana(t, k=1.):
    """El puente de Triana: tres arcos de hierro con los anillos en las enjutas, pilas de piedra y barandilla con farolas."""
    hi = Mat('hierro_tr', '#2f6a5a', .4, metal=.4, coat=.4); pi = sillar('piedra_tr', ('#c8a884', '#d8bc98', '#e6ceac'), '#8c6c4c', .34, .18); P = []; L = 2.3
    for i in (-1, 0, 1):
        cx = i * (L + .42); zc = lambda x: .55 + 1.05 * (1 - (2 * (x - cx) / L) ** 2)
        for g, dz in ((.075, 0), (.045, .17)): P.append(tube('arco_t', [(x, -.3, min(1.92, zc(x) + dz)) for x in np.linspace(cx - L / 2, cx + L / 2, 26)], g, hi, 4))
        for q in (-1, 1):
            x = cx + q * L / 2 * .97
            for _ in range(5):
                x_ = x - q * .01; hueco = 1.9 - zc(x_) - .17; r = hueco / 2
                for __ in range(8): x_ = x - q * r; r = max(0, (1.9 - (zc(x_) + .17)) / 2)
                if r < .05: break
                P.append(tube('anillo', [(x_ + math.cos(a) * r * .92, -.3, 1.9 - r + math.sin(a) * r * .92) for a in np.linspace(0, TAU, 22, endpoint=False)], .032, hi, 3, None, True)); x = x_ - q * (r + .01)
    for x in (-1.5 * (L + .42), -.5 * (L + .42), .5 * (L + .42), 1.5 * (L + .42)):
        P.append(box('pila', (x, 0, .55), (.42, 1.0, 1.9), pi, .05)); o = lathe('tajamar', [(.30, -.45), (.24, .55), (.0, .8)], pi, 24, 0); o.location = (x, -.55, 0); P.append(o); P.append(box('sombrero', (x, -.3, 2.02), (.5, .5, .12), pi, .03))
    A = 3 * (L + .42) + .5; P.append(box('tablero_t', (0, 0, 2.02), (A, .75, .17), hi, .02)); P += reja(0, -.38, 2.1, A, .34, t.iron, 46)
    for x in np.linspace(-A / 2 + .2, A / 2 - .2, 7): P.append(tube('mastil_t', [(x, -.38, 2.1), (x, -.38, 3.05)], .028, t.iron, 3)); P.append(ball('luz_t', (x, -.38, 3.12), .085, t.bulb, 3))
    g = group('puente_triana', P); g.scale = (k,) * 3; return g


def cer(n, c, r=.12): return Mat(n, c, r, coat=1., coatr=.04)


def arcada(t, x0, x1, y, n, lad, piedra):
    """Un tramo de la galería de la Plaza de España: arcos de piedra sobre columnas pareadas, friso de azulejo, balaustrada y remates."""
    w = (x1 - x0) / n; P = []; os_ = Mat('sombra_pe', '#6a3a30', .9); az = cer('azul_pe', '#2456c8'); bl = cer('blanco_pe', '#f4f8ff'); am = cer('amarillo_pe', '#f0b428')
    box('trasera', ((x0 + x1) / 2, y + .75, 1.15), (x1 - x0, .2, 2.3), lad, .02)
    for i in range(n):
        a = x0 + i * w; c = a + w / 2; r = w * .36
        plate('pano', [(a, 1.0), (a + w, 1.0), (a + w, 2.05), (a, 2.05)], .34, lad, .02, 2, y, [arco_pts(c, 1.04, 1.34, r)]); dovelas(c, 1.34, r + .045, y - .19, piedra, .045, 16)
        for q in (-1, 1): o = lathe('medallon', [(.0, .03), (w * .085, .01), (w * .10, -.02), (.0, -.03)], az if i % 2 else am, 20, 0); o.rotation_euler.x = math.pi / 2; o.location = (c + q * w * .40, y - .18, 1.72)
        for d in (-.07, .07): o = lathe('columna', [(.085, 0), (.085, .08), (.052, .12), (.046, .9), (.08, .97), (.08, 1.03)], piedra, 16, 0); o.location = (a + d, y - .04, 0)
        for d in (-.20, .20): box('puerta_pe', (c + d * w * .5, y + .63, .55), (w * .16, .04, .8), os_, .01)
    for d in (-.07, .07): o = lathe('columna', [(.085, 0), (.085, .08), (.052, .12), (.046, .9), (.08, .97), (.08, 1.03)], piedra, 16, 0); o.location = (x1 + d, y - .04, 0)
    box('cornisa_pe', ((x0 + x1) / 2, y, 2.12), (x1 - x0 + .1, .55, .14), piedra, .03)
    m = int((x1 - x0) / .13)
    for i in range(m): box('friso', (x0 + .065 + i * .13, y - .22, 2.0), (.115, .02, .115), (az, bl, am, bl)[i % 4], .008, 2)
    for i in range(int((x1 - x0) / .17) + 1): o = lathe('balaustre', [(.035, 0), (.055, .08), (.022, .18), (.035, .26)], bl, 12, 16); o.location = (x0 + i * .17, y - .14, 2.19)
    box('pasamanos_pe', ((x0 + x1) / 2, y - .14, 2.48), (x1 - x0, .11, .07), az, .02)
    for i in range(0, n + 1): x = x0 + i * w; box('pedestal', (x, y - .14, 2.38), (.14, .16, .42), piedra, .02); ball('remate_pe', (x, y - .14, 2.72), (.085, .085, .11), az, 3)


def torre_espana(t, x, y, lad, piedra, k=1.):
    """Las torres de los extremos de la Plaza de España."""
    os_ = Mat('vano_te', '#3a2430', .9); az = cer('azul_te', '#2456c8'); am = cer('amar_te', '#f0b428'); P = []; z = 0
    for i, (w, h) in enumerate(((1.25, 2.4), (1.0, 1.3), (.82, 1.1), (.62, .8))):
        P.append(box('cuerpo', (0, 0, z + h / 2), (w, w, h), lad, .03)); P.append(box('corn', (0, 0, z + h), (w + .16, w + .16, .1), piedra, .02))
        for q in (-1, 1): P.append(box('cantera', (q * (w / 2 - .06), -w / 2 - .02, z + h / 2), (.12, .05, h - .1), piedra, .01))
        if i:
            for xx in ((-.17, .17) if w > .7 else (0,)): P.append(plate('vano', arco_pts(xx * w, z + h * .2, z + h * .58, w * .12), .05, os_, .005, 2, -w / 2 - .02)); P.append(dovelas(xx * w, z + h * .58, w * .14, -w / 2 - .05, piedra, .022, 12))
            for q in (-1, 1): P.append(ball('bola', (q * w / 2, -w / 2, z + h + .14), .075, az, 3))
        else:
            for zz in (.5, 1.45): P.append(plate('vano', arco_pts(0, zz, zz + .4, .17), .05, os_, .005, 2, -w / 2 - .02)); P.append(dovelas(0, zz + .4, .21, -w / 2 - .05, piedra, .035, 12))
        z += h
    o = lathe('chapitel', [(.36, 0), (.38, .1), (.22, .34), (.10, .5), (.07, .62), (.12, .70), (.04, .8), (.0, 1.15)], az, 8, 0, smooth=False); o.location.z = z; P.append(o); P.append(ball('oro_te', (0, 0, z + 1.2), .08, am, 3))
    g = group('torre_espana', P); g.location = (x, y, 0); g.scale = (k,) * 3; return g


def banco_azulejo(t, x, y, rot, seed):
    """Banco de las provincias: asiento, respaldo y copete de cerámica pintada."""
    rn = random.Random(seed); bl = cer('b_bl', '#f6faff'); az = cer('b_az', '#1f52c0'); am = cer('b_am', '#f4b820'); ve = cer('b_ve', '#1f9a68'); P = [box('asiento', (0, 0, .34), (1.5, .48, .1), bl, .02), box('frente_b', (0, -.20, .15), (1.5, .08, .30), az, .02), plate('respaldo', [(-.75, .38), (.75, .38), (.75, .92), (.45, .98), (.25, 1.18), (0, 1.26), (-.25, 1.18), (-.45, .98), (-.75, .92)], .12, bl, .02, 3, .22)]
    P.append(tube('orla', [(a, .14, b) for a, b in [(-.72, .42), (.72, .42), (.72, .89), (.43, .95), (.23, 1.14), (0, 1.22), (-.23, 1.14), (-.43, .95), (-.72, .89)]], .028, az, 4, None, True))
    for i in range(9):
        for j in range(3): P.append(box('tesela', (-.6 + i * .15, .15, .50 + j * .13), (.125, .02, .11), rn.choice((az, am, ve, bl, bl, az)), .008, 2))
    for q in (-1, 1): P.append(box('brazo_b', (q * .8, .05, .45), (.14, .55, .3), bl, .03)); P.append(ball('bola_b', (q * .8, -.15, .68), .09, az, 3))
    g = group('banco', P); g.location = (x, y, 0); g.rotation_euler.z = rot; return g


def tranvia(t, x, y, rot=0., k=1.):
    """El tranvía del centro: caja blanca y roja, ventanas corridas, luces y pantógrafo."""
    bl = cer('t_bl', '#f8f8fa', .2); ro = cer('t_ro', '#d8202c', .2); gl = Mat('t_cr', '#1c2c48', .05, coat=1.); gl.set('Emission Color', '#ffd890'); gl.set('Emission Strength', .12); ne = Mat('t_ne', '#22202a', .6); L = 3.3; P = []
    P.append(box('caja', (0, 0, .82), (1.15, L, 1.15), bl, .22, 8)); P.append(box('faja', (0, 0, .48), (1.18, L + .03, .30), ro, .08)); P.append(box('techo_t', (0, 0, 1.45), (.85, L - .5, .14), ro, .05)); P.append(box('bajos', (0, 0, .16), (.95, L - .4, .24), ne, .05))
    P.append(box('luna', (0, -L / 2 - .01, 1.0), (.86, .04, .55), gl, .09)); P.append(box('rotulo', (0, -L / 2 - .02, 1.34), (.5, .04, .1), ne, .01))
    for s in (-1, 1):
        for i in range(5): P.append(box('vent', (s * .585, -L / 2 + .42 + i * .61, 1.0), (.03, .5, .5), gl, .05))
        P.append(ball('faro_t', (s * .34, -L / 2 - .02, .46), .085, t.bulb, 3))
    P.append(tube('panto', [(-.2, 0, 1.52), (.05, .35, 1.82), (-.1, 0, 2.1)], .022, t.iron, 3)); P.append(tube('patin', [(-.45, 0, 2.11), (.25, 0, 2.11)], .028, t.iron, 3))
    for yy in (-L * .3, L * .3):
        for s in (-1, 1): o = lathe('rueda_t', [(.0, -.05), (.15, -.05), (.17, .0), (.15, .05), (.0, .05)], ne, 24, 0); o.rotation_euler.y = math.pi / 2; o.location = (s * .5, yy, .15); P.append(o)
    g = group('tranvia', P); g.location = (x, y, 0); g.rotation_euler.z = rot; g.scale = (k,) * 3; return g


def farola_fernandina(t, x, y, k=1.):
    """La farola fernandina de cinco brazos cortos, verde oscura."""
    m = Mat('forja_v', '#1c3c34', .35, metal=.6, coat=.4); oro = Mat('oro_f', '#ffc43a', .25, metal=1.); P = [lathe('pie_f', [(.0, 0), (.22, 0), (.22, .12), (.13, .2), (.11, .42), (.055, .55), (.04, 2.4), (.0, 2.4)], m, 20, 0), tube('anillo', [(math.cos(a) * .075, math.sin(a) * .075, 1.1) for a in np.linspace(0, TAU, 14, endpoint=False)], .022, oro, 3, None, True)]
    def farol(x_, y_, z): o = lathe('cristal', [(.0, 0), (.07, .01), (.12, .26), (.0, .27)], t.bulb, 6, 0, smooth=False); o.location = (x_, y_, z); P.append(o); g = lathe('gorro_f', [(.16, 0), (.05, .1), (.0, .18)], m, 6, 0, smooth=False); g.location = (x_, y_, z + .27); P.append(g); P.append(ball('pom', (x_, y_, z + .47), .028, oro, 2))
    farol(0, 0, 2.45)
    for s in (-1, 1): P.append(tube('brazo_f', [(0, 0, 1.9), (s * .22, 0, 1.85), (s * .42, 0, 2.02), (s * .42, 0, 2.1)], .024, m, 4)); farol(s * .42, 0, 2.1)
    g = group('farola_fern', P); g.location = (x, y, 0); g.scale = (k,) * 3; return g


def sevilla_lejos(t, rn):
    """El perfil de Sevilla desde Triana: la Torre del Oro, el puente, la Giralda con la Catedral y las Setas, sobre los tejados."""
    rapido()
    Y = 25.
    g = giralda(t, 9.8); g.location = (.6, Y + .5, 1.9)
    g = catedral(t, 1.0); g.location = (-2.5, Y + 1.0, 1.6)
    g = torre_oro(t, 1.25); g.location = (-5.9, Y - 3.0, 2.0)
    g = setas(t, 1.15); g.location = (5.0, Y - 3.2, 2.0)
    g = puente_triana(t, .8); g.location = (0, Y - 6.6, 1.15)
    rio_ = Mat('rio_lejos', '#1f8fa0', .08, coat=1.); rio_.set('Base Color', rio_.ramp(rio_.noise(1.6, 5, .6, stretch=(1, 1, 5)), [(.35, '#14708c'), (.58, '#2fa8bc'), (.78, '#c4f0f0')])); mesh('rio_l', [(-4, Y - 6.2, -4.), (4, Y - 6.2, -4.), (4, Y - 6.2, 2.02), (-4, Y - 6.2, 2.02)], [(0, 1, 2, 3)], rio_, False)
    pon = caserio(t, rn, 12, ('rojo', 'ocre', 'blanco', 'azul', 'vino', 'blanco'), (None, 'verde', 'azul', None))
    for fila, (yy, z0) in enumerate(((Y - 2.2, .9), (Y + 3.0, 1.7), (Y + 9.0, 2.5))):
        x = -17.
        while x < 17:
            w = rn.uniform(.9, 1.6); h = rn.uniform(1.0, 1.9)
            if not (fila == 0 and (-7.6 < x < 7.4)) and not (fila == 1 and -5 < x < 2.4):
                pon(x, yy + rn.uniform(-.5, .5), z0 + rn.uniform(-.25, .25), w, h, rn.uniform(.72, .85))
                if rn.random() < .3: pon(x, yy + .9, z0 + h - .2, w * .55, .8, .7)
            x += w * rn.uniform(.92, 1.15)
    for x, y in ((-12.5, Y + 6), (10.8, Y + 4.5), (13.5, Y + 1)):     # espadañas
        box('espadana', (x, y, 4.2), (.9, .3, 1.5), t.cal, .04); plate('hueco_e', arco_pts(x, 4.1, 4.55, .22), .36, Mat('hueco_e%d' % int(x * 10), '#3a2430', .9), .01, 2, y - .02); plate('pico_e', [(x - .55, 4.95), (x + .55, 4.95), (x, 5.45)], .34, t.paint['ocre'], .02, 2, y)
    import escenas
    for x, y, k in ((-4.6, Y - 3.4, .75), (3.9, Y - 3.2, .7), (11.4, Y - 2.6, .8), (-12.8, Y - 1.5, .7)): escenas.sitio(escenas.palmera(t, int(abs(x))), x, y, k, x, .9)
    arboles = [fundir(t.tree(0, 0, h, r, True, False, 220)) for h, r in ((.5, .36), (.8, .48), (.65, .42))]
    for i in range(60):
        o = D.objects.new('arbol_c', arboles[i % 3]); bpy.context.scene.collection.objects.link(o); o.location = (rn.uniform(-16, 16), Y - 4.2 + rn.uniform(-.4, .4), rn.uniform(.6, 1.1))
    box('orilla', (0, Y - 1.0, -1.4), (40, 7.5, 4.4), sillar('muelle', ('#c8a078', '#d8b490', '#e4c6a4'), '#8a6648', .5, .24), .06)


def sevilla_cerca(t, rn):
    """La Plaza de España: la galería al fondo con sus dos torres, el puentecillo de cerámica, los naranjos, los bancos y el tranvía."""
    rapido()
    import escenas as es
    plaza.ground(t.md)
    lad = sillar('ladrillo_pe', ('#c86a48', '#d47854', '#e08a64'), '#9a4a30', .24, .075, .9, .3); pi = pared('piedra_pe', '#f6e4c4', '#c8a880')
    antes = set(bpy.context.scene.collection.objects); arcada(t, -3.9, -1.3, 10.4, 4, lad, pi); arcada(t, 1.3, 3.9, 10.4, 4, lad, pi); G = group('galeria', [o for o in bpy.context.scene.collection.objects if o not in antes]); G.scale = (1.18, 1, 1.18)
    torre_espana(t, -5.0, 9.9, lad, pi, 1.04); torre_espana(t, 5.0, 9.9, lad, pi, 1.04)
    az = cer('p_az', '#1f52c0'); bl = cer('p_bl', '#f6faff'); am = cer('p_am', '#f4b820'); agua = Mat('agua', '#2a9ab8', .05, coat=1.); agua.set('Base Color', agua.ramp(agua.noise(2.0, 5), [(.35, '#14708c'), (.6, '#36b4c8'), (.8, '#a8ecec')])); agua.bump(agua.noise(6, 5, .6, stretch=(1, 3, 1)), .3, .03)
    mesh('canal', [(-9, 7.1, .02), (9, 7.1, .02), (9, 8.5, .02), (-9, 8.5, .02)], [(0, 1, 2, 3)], agua, False)
    for y in (7.05, 8.55): box('borde_c', (-5.15, y, .09), (7.5, .2, .18), pi, .03); box('borde_c', (5.15, y, .09), (7.5, .2, .18), pi, .03)
    for q in (-1, 1):                                    # las barandillas del puentecillo
        x = q * 1.42; arco = lambda u: (x, 6.7 + 2.2 * u, .06 + .5 * math.sin(math.pi * u))
        tube('pasamanos_p', [(a, b, c + .42) for a, b, c in map(arco, np.linspace(0, 1, 14))], .065, az, 5); tube('zocalo_p', [arco(u) for u in np.linspace(0, 1, 14)], .075, bl, 4)
        for i, u in enumerate(np.linspace(.04, .96, 13)): o = lathe('balaustre_p', [(.038, 0), (.072, .11), (.026, .27), (.042, .40)], (am, bl, az, bl)[i % 4], 14, 18); o.location = arco(u)
        for u in (0, .5, 1): a, b, c = arco(u); box('pilar_p', (a, b, c + .26), (.19, .19, .56), bl, .03); ball('copon', (a, b, c + .66), (.1, .1, .12), az, 3)
    banco_azulejo(t, -2.95, 5.7, .12, 1); banco_azulejo(t, 3.05, 5.9, -.14, 2); banco_azulejo(t, -3.9, 3.4, .42, 3)
    for x, y, h, r in ((-2.55, 3.0, 1.35, .55), (2.45, 3.4, 1.35, .52), (-4.3, 6.3, 1.5, .55), (4.6, 6.5, 1.5, .55), (-2.35, -4.4, 1.3, .55)): t.tree(x, y, h, r, True, True, 800)
    farola_fernandina(t, -2.3, 1.0, 1.1); farola_fernandina(t, 2.0, 5.0, .8); farola_fernandina(t, -2.0, 5.0, .8)
    # la vía y el tranvía
    ri = Mat('rail', '#8a8690', .25, metal=1.); hu = pared('hueco_via', '#6a5a58', '#40343a')
    for x in (2.95, 3.85): box('rail', (x, -3.0, .03), (.07, 22, .05), ri, .01); box('ranura', (x, -3.0, .012), (.2, 22, .014), hu, .0)
    movil('corte', tranvia(t, 3.55, 1.3, -.05, 1.02), (0, 0, .1), m='via')          # se renderiza suelto: en el juego circula
    t.house(-4.95, .3, 2.7, 4.6, 3, -.22, 'ocre', 'verde', .9, True, True, 2, 2, dcol='verde'); t.house(5.75, .6, 2.6, 4.2, 3, .24, 'vino', 'verde', .9, True, True, 2, 2, dcol='azul')
    t.stall(-3.9, -3.3, .30, 'rojo');
    for x, y in ((2.3, -2.2), (-2.45, -2.6)): link(t.pot, (x, y, 0), (0, 0, x), 2.3)
    t.bunting((-3.6, -.5, 4.1), (3.9, -.2, 4.0), .8, 24, True); t.bunting((-3.3, -.9, 4.6), (3.4, 1.6, 5.0), .8, 20); confetti(350, ((-6, 6), (-9.5, 3)))


CERCA = {'ronda': ronda_cerca, 'sevilla': sevilla_cerca}
LEJOS = {'ronda': ronda_lejos, 'sevilla': sevilla_lejos}
