"""La plaza del pueblo en 3D con una luz por modo. Uso: plaza.py capa ambiente salida ancho muestras   (capa: plaza | lomas)"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
R = random.Random(11); HOR = .62

MOOD = {
    #            sol: dirección(x,y,z) color fuerza ; cielo arriba/abajo fuerza ; ventanas ; bombillas ; niebla
    'home':       dict(sat=1.12, vista='ACES 2.0', colgados=.35, mojado=.42, bruma=('#ffb487', .006), sun=((-6.5, 2.2, 3.4), '#ffb868', 6.4, .04), fill=((-7, -13, 8), '#ffd9c4', 700), sky=('#ffb3a0', '#ffd9b4', .62), win=(1.6, '#ffb84a'), bulb=16, expo=.02),
    'plaza':      dict(mojado=.62, humedad=.12, bruma=('#ffdcb4', .003), sun=((-7, -6.5, 7.5), '#ffe2b4', 5.6, .03), fill=((8, -12, 6), '#ffb9a0', 500), sky=('#ffe2c6', '#ffd2b0', .72), win=(.15, '#ffb84a'), bulb=3, expo=.0),
    'banderines': dict(mojado=.6, humedad=.12, bruma=('#b8e6ff', .003), sun=((-6, -7, 10), '#fff6e0', 5.6, .02), fill=((8, -12, 6), '#c8f4ff', 500), sky=('#8fdcf0', '#e6fbe8', 1.0), win=(.0, '#ffb84a'), bulb=0, expo=-.05),
    'traca':      dict(estrellado=(('#0a4a6a', '#2fa8b8'), .9), vista='ACES 2.0', colgados=1., mojado=.85, bruma=('#0f5a66', .012), sun=((6, 4, 8), '#8fe3e0', .55, .03), fill=((-6, -13, 6), '#2aa7b8', 900), sky=('#0b5f80', '#2590a0', .6), win=(5.5, '#ffb347'), bulb=70, expo=.25),
    'tombola':    dict(vista='ACES 2.0', mojado=0., bruma=('#ffd9a0', .004), sun=((-4, -9, 9), '#fff0d8', .5, .3), fill=((6, -13, 5), '#fff0dc', 380), sky=('#ffe9cc', '#ffe0c0', .22), win=(1., '#ffb84a'), bulb=16, expo=-.1),
    'apagon':     dict(estrellado=(('#2a1a6a', '#8a6ad0'), .6), vista='ACES 2.0', mojado=.6, bruma=('#3a2470', .014), sun=((7, 3, 8), '#b7a6ff', 1.25, .03), fill=((-6, -13, 6), '#5a3a9a', 340), sky=('#2a1450', '#6a3a8a', .42), win=(.0, '#ffb347'), bulb=0, expo=.2),
}


def rnd_ramp(m, stops):
    return m.ramp(m.node('ObjectInfo').outputs['Random'], stops)


def losas(m, esc, tonos, junta, mojado=0., rand=1., musgo=None, hum_=None):
    """Empedrado: cada losa con su tono, su caída y su desgaste, tierra en las juntas y, si se ha regado la plaza, charcos que reflejan."""
    def suma(a, b, op='ADD'):
        n = m.node('VectorMath', operation=op)
        for i, v in enumerate((a, b)):
            if hasattr(v, 'is_output'): m.l.new(v, n.inputs[i])
            else: n.inputs[i].default_value = v
        return n
    q = m.coord('Object'); w = m.node('TexNoise'); m.l.new(q, w.inputs['Vector']); w.inputs['Scale'].default_value = esc * .9; w.inputs['Detail'].default_value = 3
    q = suma(q, suma(suma(w.outputs[1], (.5, .5, .5), 'SUBTRACT').outputs[0], (.26 / esc, .26 / esc, 0), 'MULTIPLY').outputs[0]).outputs[0]
    ed, ce = m.node('TexVoronoi', feature='DISTANCE_TO_EDGE', voronoi_dimensions='2D'), m.node('TexVoronoi', voronoi_dimensions='2D')
    for n in (ed, ce): m.l.new(q, n.inputs['Vector']); n.inputs['Scale'].default_value = esc; n.inputs['Randomness'].default_value = rand
    v = ed.outputs['Distance']; se = m.node('SeparateColor'); m.l.new(ce.outputs['Color'], se.inputs[0]); A = m.math
    caida = suma(suma(suma(q, ce.outputs['Position'], 'SUBTRACT').outputs[0], suma(ce.outputs['Color'], (.5, .5, 0), 'SUBTRACT').outputs[0], 'MULTIPLY').outputs[0], (1, 1, 0), 'DOT_PRODUCT').outputs['Value']
    grano, uso, gordo = m.noise(esc * 5, 8, .68), m.noise(esc * .55, 5, .6), m.noise(esc * 1.5, 5, .6)
    h = A('ADD', A('MULTIPLY', m.ramp(v, [(.0, 0.), (.045, .55), (.17, 1.)], 'EASE'), .74), A('ADD', A('MULTIPLY', caida, .5 * esc), A('ADD', A('MULTIPLY', grano, .13), A('MULTIPLY', gordo, .12))))
    piedra = m.ramp(se.outputs[0], [(i / (len(tonos) - 1), c) for i, c in enumerate(tonos)]); piedra = m.mix(m.ramp(grano, [(.3, .24), (.6, 0.)]), piedra, junta, 'MULTIPLY'); piedra = m.mix(m.ramp(uso, [(.35, .16), (.65, 0.)]), piedra, junta)
    piedra = m.mix(m.ramp(v, [(.0, 1.), (.035, .8), (.11, 0.)]), piedra, junta)
    if musgo: piedra = m.mix(A('MULTIPLY', m.ramp(v, [(.025, 1.), (.11, 0.)]), m.ramp(m.noise(esc * .32, 6, .7), [(.52, 0.), (.68, .7)])), piedra, musgo)
    roce = m.ramp(A('ADD', A('MULTIPLY', uso, .6), A('MULTIPLY', grano, .4)), [(.38, .34), (.62, .78)])
    if mojado:                                              # hum_: cuánto oscurece la humedad alrededor del charco (de día, casi nada)
        hq = mojado if hum_ is None else hum_
        nivel = A('MULTIPLY', m.ramp(m.noise(esc * .13, 3, .55, dist=.6), [(.44, 0.), (.64, 1.)]), 1.32 * mojado); agua = m.ramp(A('SUBTRACT', nivel, h), [(.0, 0.), (.07, 1.)]); hum = m.ramp(m.noise(esc * .2, 5, .6), [(.3, .35 * hq), (.6, hq)]); hum = A('MAXIMUM', hum, agua)
        piedra = m.mix(A('MULTIPLY', hum, .58 if hum_ is None else .3), piedra, '#5b4a48', 'MULTIPLY'); m.set('Roughness', m.mix(agua, m.mix(hum, roce, .22), .085)); h = A('MAXIMUM', h, nivel)
    else: m.set('Roughness', roce)
    m.set('Base Color', piedra); m.bump(h, .85, .13 / esc); return v


def link(src, loc, rot=(0, 0, 0), s=1., parent=None):
    o = D.objects.new(src.name, src.data); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.scale = (s,) * 3 if not hasattr(s, '__len__') else s
    if parent: o.parent = parent
    return o


def proto(o):
    """Fija la escala en la malla para poder repartir copias."""
    o.data.transform(Matrix.Diagonal((*o.scale, 1))); o.scale = (1, 1, 1); return o


def join(name, objs):
    ms = [to_mesh(o) if (o.modifiers or o.type != 'MESH' or len(o.data.users_collection if hasattr(o.data, 'users_collection') else []) > 0 or o.data.users > 1) else o for o in objs]; bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = name; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o


class Town:
    def __init__(s, md):
        s.md = md; s.mats(); s.protos()

    def mats(s):
        md = s.md; E = md.get('escala', 1.)
        s.cal = Mat('cal', '#fff6ea', .85); n = s.cal.noise(1.3, 6, .6); s.cal.set('Base Color', s.cal.ramp(n, [(.3, '#f0dcc6'), (.55, '#fff7ec'), (.8, '#ffffff')])); alto = s.cal.node('SeparateXYZ'); s.cal.l.new(s.cal.node('NewGeometry').outputs['Position'], alto.inputs[0])
        chorro = s.cal.math('MULTIPLY', s.cal.ramp(s.cal.noise(2.2, 6, .65, stretch=(2.6, 2.6, .22)), [(.5, 0.), (.72, 1.)]), .55); s.cal.set('Base Color', s.cal.mix(chorro, s.cal.base(), '#dcb48c', 'MULTIPLY')); pie = s.cal.math('MULTIPLY', s.cal.ramp(s.cal.math('ADD', s.cal.math('MULTIPLY', alto.outputs[2], 1 / E), s.cal.math('MULTIPLY', n, -1.2)), [(.0, 1.), (.75, 0.)]), .6); s.cal.set('Base Color', s.cal.mix(pie, s.cal.base(), '#cfa27c', 'MULTIPLY')); s.cal.mugre('#b07850', .35 * E, .7)
        llana = s.cal.math('ADD', s.cal.math('MULTIPLY', s.cal.noise(2.4, 3, .5, dist=1.6), .7), s.cal.math('MULTIPLY', s.cal.noise(14, 7, .7), .3)); s.cal.bump(llana, .55, .045); s.cal.rug(s.cal.noise(3, 5), .62, .95)
        s.teja = Mat('teja', '#d9623a', .75); s.teja.set('Base Color', s.teja.mix(s.teja.ramp(s.teja.noise(9, 5), [(.35, 0.), (.75, .5)]), rnd_ramp(s.teja, [(.0, '#b8431f'), (.35, '#dd6a36'), (.7, '#ee8a4c'), (1., '#c9532c')]), '#8f3a22')); mu = s.teja.node('TexNoise'); s.teja.l.new(s.teja.node('NewGeometry').outputs['Position'], mu.inputs['Vector']); mu.inputs['Scale'].default_value = 1.7 / E; mu.inputs['Detail'].default_value = 7; s.teja.set('Base Color', s.teja.mix(s.teja.ramp(mu.outputs[0], [(.56, 0.), (.70, .55)]), s.teja.base(), '#b99a5a')); s.teja.mugre('#7a2c18', .12 * E, .75); s.teja.bump(s.teja.noise(18, 6, .7), .45, .014); s.teja.rug(mu.outputs[0], .48, .9)
        s.wood = Mat('madera', '#8a4f28', .6); w = s.wood.noise(5, 6, .6, stretch=(6, 6, .5)); s.wood.set('Base Color', s.wood.ramp(w, [(.3, '#5d3018'), (.6, '#9c5d30'), (.85, '#b97a44')])); s.wood.mugre('#5a2c18', .12 * E, .6); s.wood.bump(w, .5, .014); s.wood.rug(w, .32, .72, .4, .75)
        s.iron = Mat('hierro', '#241820', .45, metal=.6); s.iron.rug(s.iron.noise(12, 4), .28, .6); s.stone = Mat('piedra', '#dcbf9a', .85); s.stone.set('Base Color', s.stone.ramp(s.stone.noise(4, 6), [(.3, '#b9966f'), (.7, '#ecd3ae')])); s.stone.mugre('#9a6c48', .2 * E, .65); s.stone.bump(s.stone.math('ADD', s.stone.voronoi(5), s.stone.math('MULTIPLY', s.stone.noise(16, 7, .7), .5)), .45, .035); s.stone.rug(s.stone.noise(6, 5), .55, .92)
        e, c = md['win']; s.glass = Mat('vidrio', '#2f4a6a', .06, coat=1.)
        if e:                                               # visillo y lámpara detrás del cristal: la luz no es plana
            r = rnd_ramp(s.glass, [(.0, .1), (.30, .1), (.34, 1.), (1., .75)]); vis = s.glass.ramp(s.glass.noise(2.6, 3, .5, stretch=(5, 1, .5)), [(.3, .55), (.7, 1.25)]); lam = s.glass.node('TexGradient', gradient_type='SPHERICAL'); s.glass.l.new(s.glass.coord('Object', (2.2, 0, 1.5)), lam.inputs['Vector']); luz = s.glass.math('MULTIPLY', vis, s.glass.ramp(lam.outputs[1], [(.0, .5), (1., 1.7)])); s.glass.set('Emission Color', c); s.glass.l.new(s.glass.math('MULTIPLY', luz, s.glass.math('MULTIPLY', r, e)), s.glass.b.inputs['Emission Strength']); s.glass.set('Base Color', '#7a4a2a')
        COL = dict(azul='#2a62d8', verde='#1d9a5e', rojo='#d9333a', ocre='#f0a024', turq='#1fb0b0', vino='#a02450', blanco='#fff8ee')
        s.paint = {k: Mat('pintura' + k, v, .5, coat=.2) for k, v in COL.items()}
        for m in s.paint.values(): b = m.noise(8, 5, .62, stretch=(5, 5, .5)); m.set('Base Color', m.mix(m.ramp(b, [(.55, 0.), (.8, .28)]), m.base(), '#c9a88c', 'MULTIPLY')); m.mugre('#5a3038', .14 * E, .55); m.bump(b, .22, .008); m.rug(b, .3, .62)
        s.lona = {k: Mat('tejido' + k, v, .85, sheen=.25) for k, v in COL.items()}
        for m in s.lona.values(): m.bump(m.math('ADD', m.noise(5, 3, .5, stretch=(1, 1, 1)), m.math('MULTIPLY', m.noise(60, 2), .25)), .35, .012); m.trasluz(.38)
        s.leaf = Mat('hoja', '#3f9a3c', .42); s.leaf.set('Base Color', rnd_ramp(s.leaf, [(.0, '#1f6e2e'), (.5, '#3f9e3a'), (1., '#7cc24a')])); s.leaf.trasluz(.36, '#a8d83a'); s.red = Mat('geranio', '#f0244a', .5, sss=.2, ssss=.02); s.pink = Mat('geranio2', '#ff6aa0', .5, sss=.2, ssss=.02); s.red.trasluz(.25); s.pink.trasluz(.25); s.clay = Mat('tiesto', '#cf6a3c', .8); s.clay.mugre('#7a3018', .1 * E, .6); s.clay.bump(s.clay.noise(20, 6, .7), .3, .008); s.orange = Mat('naranja', '#ff8a14', .4, sss=.3, ssss=.04, coat=.3); s.orange.bump(s.orange.noise(60, 2), .25, .004); s.orange.rug(s.orange.noise(8, 3), .25, .5)
        s.bulb = Mat('bombilla', '#ffe9b0', .3); s.bulb.set('Emission Color', '#ffc768'); s.bulb.set('Emission Strength', md['bulb'] if md['bulb'] else .2)

    def protos(s):
        # teja árabe
        V, F = [], []; n = 10
        for y, r in ((0, .105), (.44, .088)):
            for k, rr in ((0, r), (1, r - .018)):
                for i in range(n + 1): a = math.pi * i / n; V.append((math.cos(a) * rr, y, math.sin(a) * rr * .72))
        m = n + 1
        for i in range(n): F += [(i, i + 1, 2 * m + i + 1, 2 * m + i), (m + i + 1, m + i, 3 * m + i, 3 * m + i + 1), (i + 1, i, m + i, m + i + 1)]
        s.tile = mesh('teja', V, F, s.teja); s.tile.location.z = -60
        # maceta con geranios
        P = [lathe('t', [(.0, 0), (.075, 0), (.10, .14), (.115, .14), (.115, .17), (.0, .17)], s.clay, 20, 0)]; rn = random.Random(3)
        for i in range(26): a = rn.uniform(0, TAU); r = rn.uniform(.0, .15); z = .20 + rn.uniform(0, .16) - r * .5; o = ball('h', (math.cos(a) * r, math.sin(a) * r, z), (.045, .045, .018), s.leaf, 1, (rn.uniform(-.8, .8), rn.uniform(-.8, .8), a)); P.append(o)
        for i in range(17): a = rn.uniform(0, TAU); r = rn.uniform(.02, .17); P.append(ball('f', (math.cos(a) * r, math.sin(a) * r, .30 + rn.uniform(-.03, .12) - r * .55), .030, s.red if i % 3 else s.pink, 1))
        s.pot = join('maceta', P); s.pot.location.z = -60
        P = []
        for i in range(60): a = rn.uniform(0, TAU); r = rn.uniform(0, .12); P.append(ball('h', (rn.uniform(-.16, .16), -abs(rn.gauss(0, .07)), -rn.uniform(-.1, .30)), (.040, .040, .016), s.leaf, 1, (rn.uniform(-1, 1), rn.uniform(-1, 1), a)))
        for i in range(30): P.append(ball('f', (rn.uniform(-.17, .17), -.06 - abs(rn.gauss(0, .06)), -rn.uniform(-.13, .30)), .027, s.red if i % 2 else s.pink, 1))
        s.vine = join('colgante', P); s.vine.location.z = -60
        s.lf = mesh('hojita', [(-.05, 0, 0), (0, -.02, .01), (.05, 0, 0), (0, .10, .015)], [(0, 1, 2, 3)], s.leaf); s.lf.location.z = -60
        s.blub = proto(ball('bombilla', (0, 0, -60), .045, s.bulb, 2))

    def roof(s, w, d, h, parent, over=.22):
        sl = math.hypot(d / 2 + over, h); an = math.atan2(h, d / 2 + over); rows = int(sl / .34) + 1; cols = int((w + over * 2) / .20) + 1; g = D.objects.new('tejado', None); bpy.context.scene.collection.objects.link(g); g.parent = parent
        base = box('faldon', (0, -(d / 2 + over) / 2, h / 2 - .02), (w + over * 1.6, sl, .06), s.stone, .0); base.rotation_euler = (an, 0, 0); base.parent = g
        base = box('faldon', (0, (d / 2 + over) / 2, h / 2 - .02), (w + over * 1.6, sl, .06), s.stone, .0); base.rotation_euler = (-an, 0, 0); base.parent = g
        O = [(-d / 2, -.02), (d / 2, -.02), (0, h * d / (d + over * 2) + .02)]
        for k in (-1, 1): q = plate('hastial', O, .10, s.cal, .01, 2); q.rotation_euler = (math.pi / 2, 0, math.pi / 2); q.location = (k * (w / 2 - .06), 0, 0); q.parent = g
        for r in range(rows):
            for c in range(cols):
                x = -w / 2 - over + (c + .5) * (w + over * 2) / cols; t = r * .34; y = -(d / 2 + over) + math.cos(an) * t; z = math.sin(an) * t + .02
                if t > sl: continue
                link(s.tile, (x + R.uniform(-.008, .008), y, z + R.uniform(0, .012)), (an + R.uniform(-.03, .03), 0, R.uniform(-.03, .03)), 1, g)
        for c in range(int((w + over * 2 - .3) / .36) + 1): link(s.tile, (-w / 2 - over + c * .36, 0, h + .03), (0, 0, -math.pi / 2), 1.15, g)
        return g

    def window(s, x, z, y, g, w=.55, h=.85, sh='verde', bal=False, pots=True, arch=False):
        fr = s.paint['blanco']; box('marco', (x, y - .02, z), (w + .16, .10, h + .16), fr, .02).parent = g; gl = box('vidrio', (x, y - .055, z), (w, .06, h), s.glass, .01); gl.parent = g
        for a in (box('cruz', (x, y - .10, z), (.035, .03, h), fr, .005), box('cruz', (x, y - .10, z + h * .12), (w, .03, .035), fr, .005)): a.parent = g
        if sh:
            for k in (-1, 1):
                q = box('contra', (x + k * (w / 2 + .20), y - .06, z), (.27, .05, h + .06), s.paint[sh], .012); q.parent = g; q.rotation_euler.z = k * .25
                for i in range(int(h / .10)): l = box('lama', (x + k * (w / 2 + .20), y - .092, z - h / 2 + .07 + i * .10), (.20, .02, .045), s.paint[sh], .005, 1); l.parent = g; l.rotation_euler = (.5, 0, k * .25)
        if bal:
            bw = w + .75; box('losa', (x, y - .24, z - h / 2 - .10), (bw, .52, .09), s.stone, .02).parent = g
            for i in range(int(bw / .105) + 1): xx = x - bw / 2 + .03 + i * (bw - .06) / int(bw / .105); tube('barrote', [(xx, y - .47, z - h / 2 - .05), (xx, y - .49, z - h / 2 + .16), (xx, y - .47, z - h / 2 + .38)], .011, s.iron, 2).parent = g
            tube('pasamanos', [(x - bw / 2, y, z - h / 2 + .38), (x - bw / 2, y - .47, z - h / 2 + .38), (x, y - .47, z - h / 2 + .38), (x + bw / 2, y - .47, z - h / 2 + .38), (x + bw / 2, y, z - h / 2 + .38)], .02, s.iron, 3).parent = g
            for i in range(3): link(s.vine, (x - bw * .32 + i * bw * .32, y - .50, z - h / 2 + .34), (0, 0, 0), R.uniform(.9, 1.15), g)
        elif pots:
            box('alfeizar', (x, y - .13, z - h / 2 - .10), (w + .3, .24, .06), s.stone, .015).parent = g
            for i in range(2): link(s.pot, (x - .17 + i * .34, y - .15, z - h / 2 - .07), (0, 0, R.uniform(0, 6)), R.uniform(.85, 1.05), g)

    def lamp(s, x, y, z, g, side=1):
        tube('brazo', [(x, y, z), (x, y - .18, z + .10), (x, y - .34, z + .02)], .016, s.iron, 3).parent = g; o = lathe('farol', [(.0, .13), (.05, .11), (.10, .05), (.105, .03), (.075, -.17), (.0, -.18)], s.bulb if s.md['bulb'] else s.glass, 6, 0, smooth=False); o.location = (x, y - .34, z - .05); o.parent = g; c = lathe('gorro', [(.0, .20), (.03, .16), (.12, .055), (.115, .03), (.0, .03)], s.iron, 6, 0, smooth=False); c.location = o.location; c.parent = g
        if s.md['bulb'] > 10: L = D.lights.new('punto', 'POINT'); L.energy = 34; L.color = lin('#ffb45a')[:3]; L.shadow_soft_size = .1; q = D.objects.new('punto', L); bpy.context.scene.collection.objects.link(q); q.location = (x, y - .50, z - .1); q.parent = g

    def house(s, x, y, w, h, d=3., rot=0., base='azul', sh='verde', roof=.9, door=True, bal=True, cols=2, floors=2, lamp=True, dcol=None):
        g = D.objects.new('casa', None); bpy.context.scene.collection.objects.link(g); f = -d / 2
        box('muro', (0, 0, h / 2), (w, d, h), s.cal, .05, 3).parent = g; box('zocalo', (0, 0, .34), (w + .05, d + .05, .68), s.paint[base], .02).parent = g; box('cornisa', (0, 0, h - .06), (w + .14, d + .14, .12), s.stone, .03).parent = g
        rf = s.roof(w, d, roof, g); rf.location.z = h
        fh = h / floors
        for fl in range(floors):
            for c in range(cols):
                xx = (c + .5) / cols * w - w / 2; z = fl * fh + fh * .56
                if fl == 0 and door and c == cols // 2:
                    O = [(-.42, 0), (.42, 0), (.42, 1.25)] + [(math.cos(t) * .42, 1.25 + math.sin(t) * .42) for t in np.linspace(.15, math.pi - .15, 14)] + [(-.42, 1.25)]; m = plate('jamba', [(a * 1.22, b * 1.09) for a, b in O], .12, s.stone, .02, 3, f); m.location.x = xx; m.parent = g
                    p = plate('puerta', O, .16, s.paint[dcol or sh or 'azul'], .015, 3, f - .02); p.location.x = xx; p.parent = g
                    for i in range(-2, 3): box('tabla', (xx + i * .15, f - .11, .72), (.012, .02, 1.35), s.iron, 0).parent = g
                    ball('pomo', (xx + .26, f - .14, .78), .035, Mat('pomo', '#ffc648', .2, metal=1.), 2).parent = g
                    if lamp: s.lamp(xx + .72, f, 1.72, g)
                else: s.window(xx, z, f, g, .52, min(.95, fh * .46), sh, bal and fl == floors - 1 and (c == 0 or cols == 1), True)
        g.location = (x, y, 0); g.rotation_euler.z = rot; return g

    def tower(s, x, y, rot=0.):
        g = D.objects.new('torre', None); bpy.context.scene.collection.objects.link(g); w = 1.75
        box('fuste', (0, 0, 3.1), (w, w, 6.2), s.cal, .05, 3).parent = g; box('zoc', (0, 0, .4), (w + .08, w + .08, .8), s.stone, .03).parent = g
        for z in (3.7, 6.2): box('imposta', (0, 0, z), (w + .22, w + .22, .14), s.paint['ocre'], .03).parent = g
        for k in (-1, 1): box('pilastra', (k * (w / 2 - .08), -w / 2 - .02, 4.95), (.20, .10, 2.4), s.paint['ocre'], .02).parent = g
        O = [(-.38, 0), (.38, 0), (.38, 1.05)] + [(math.cos(t) * .38, 1.05 + math.sin(t) * .38) for t in np.linspace(.1, math.pi - .1, 16)] + [(-.38, 1.05)]
        a = plate('arco', [(p * 1.24, q * 1.08) for p, q in O], .10, s.paint['ocre'], .02, 3, -w / 2); a.location.z = 4.1; a.parent = g; a = plate('hueco', O, .12, Mat('oscuro', '#2a1026', .9), .01, 2, -w / 2 - .015); a.location.z = 4.14; a.parent = g
        br = Mat('bronce', '#e0a030', .25, metal=1.); b = lathe('campana', [(.0, .52), (.06, .52), (.13, .46), (.17, .30), (.21, .14), (.29, .02), (.31, -.02), (.28, -.03), (.0, -.03)], br, 48, 60); b.location = (0, -w / 2 - .12, 4.62); b.parent = g; ball('badajo', (0, -w / 2 - .14, 4.56), .06, br, 2).parent = g; box('yugo', (0, -w / 2 - .10, 5.20), (.62, .12, .10), s.wood, .02).parent = g
        c = lathe('esfera', [(.0, .05), (.40, .05), (.46, .03), (.47, -.02)], s.paint['blanco'], 48, 0); c.rotation_euler.x = math.pi / 2; c.location = (0, -w / 2 - .02, 3.02); c.parent = g; q = tube('aro', [(math.sin(t) * .45, -w / 2 - .08, 3.02 + math.cos(t) * .45) for t in np.linspace(0, TAU, 24, endpoint=False)], .035, s.paint['ocre'], 4, None, True); q.parent = g
        for t in range(12): a = t * TAU / 12; box('hora', (math.sin(a) * .35, -w / 2 - .085, 3.02 + math.cos(a) * .35), (.03, .015, .03 if t % 3 else .08), s.iron, 0, rot=(0, a, 0)).parent = g
        for a, l in ((2.1, .30), (-.9, .22)): box('aguja', (math.sin(a) * l / 2, -w / 2 - .09, 3.02 + math.cos(a) * l / 2), (.03, .02, l), s.iron, 0, rot=(0, a, 0)).parent = g
        bl = Mat('cupula', '#2268d8', .15, coat=1., coatr=.04); ck = bl.node('TexChecker'); bl.l.new(bl.coord('UV', (22, 16, 1)), ck.inputs['Vector']); ck.inputs['Scale'].default_value = 1; bl.set('Base Color', bl.mix(ck.outputs[1], '#1f5fd0', '#2fb0e0')); o = lathe('cupula', [(1.02, 0), (1.06, .07), (.98, .12), (1.0, .35), (.92, .72), (.68, 1.10), (.36, 1.38), (.16, 1.54), (.10, 1.66)], bl, 48, 90); o.location.z = 6.27; o.parent = g
        gd = Mat('oro', '#ffc940', .2, metal=1.); o = lathe('remate', [(.10, 0), (.14, .05), (.07, .12), (.12, .22), (.06, .33), (.0, .36)], gd, 32, 40); o.location.z = 7.90; o.parent = g; tube('veleta', [(0, 0, 8.2), (0, 0, 8.85)], .018, gd, 3).parent = g; plate('gallo', [(-.30, 8.62), (.05, 8.58), (.30, 8.72), (.22, 8.80), (.06, 8.74), (-.05, 8.86), (-.12, 8.74), (-.30, 8.80)][::-1], .03, gd, .005, 2).parent = g
        s.window(0, 1.75, -w / 2, g, .42, .7, None, False, False); g.location = (x, y, 0); g.rotation_euler.z = rot; return g

    def tree(s, x, y, h=2.2, r=.75, fruit=True, pot=True, n=900, sq=1.):
        g = D.objects.new('arbol', None); bpy.context.scene.collection.objects.link(g); z0 = .55 if pot else 0
        if pot: o = lathe('macetón', [(.0, 0), (.30, 0), (.38, .40), (.44, .42), (.45, .52), (.40, .55), (.0, .55)], s.paint['azul'], 40, 0); o.parent = g
        tube('tronco', [(0, 0, z0), (.03, 0, z0 + (h - z0) * .4), (0, 0, h)], .055, s.wood, 6, [1.3, 1, .7]).parent = g; c = ball('copa', (0, 0, 0), 1, s.leaf, 4)
        for v in c.data.vertices: k = r * (1 + .16 * noise.noise(v.co * 2.1 + Vector((x, y, 0)))); v.co = Vector((v.co.x * k, v.co.y * k, v.co.z * k * sq))
        c.data.update(); c.location = (0, 0, h + r * sq * .55); bpy.context.view_layer.update(); L = scatter('hojita', c, [s.lf], n, 5, None, (.9, 1.7), .01); c.parent = g
        for l in L: l.parent = g
        if fruit:
            f = proto(ball('naranja', (0, 0, -60), .085, s.orange, 3))
            for l in scatter('naranja', c, [f], 16, 8, lambda p, q: q.y < .3, (.85, 1.1), -.03): l.parent = g
        g.location = (x, y, 0); return g

    def stall(s, x, y, rot, c1='rojo', w=2.6, goods='naranja'):
        g = D.objects.new('puesto', None); bpy.context.scene.collection.objects.link(g); h = 2.25; d = 1.1
        for a in (-1, 1):
            for b, hh in ((-1, h), (1, h + .35)): tube('poste', [(a * w / 2, b * d / 2, 0), (a * w / 2, b * d / 2, hh)], .045, s.paint['blanco'], 5).parent = g
        box('mostrador', (0, -d / 2 + .1, .92), (w + .15, .62, .07), s.wood, .02).parent = g
        n = 11
        for i in range(n): box('tabla', ((i + .5) / n * w - w / 2, -d / 2 - .12, .45), (w / n - .015, .05, .88), s.paint[c1] if i % 2 else s.paint['blanco'], .012, 2).parent = g
        k = 10; V = {0: [], 1: []}; F = {0: [], 1: []}; W = w + .5
        for i in range(k):                      # toldo a rayas con faldón ondulado
            x0, x1 = -W / 2 + i * W / k, -W / 2 + (i + 1) * W / k; t = i % 2; b = len(V[t]); q = 8
            for a in range(q + 1):
                u = a / q; yy = d / 2 + .1 - u * (d + .65); zz = h + .42 - u * .62 - .08 * math.sin(math.pi * u)
                for xx in (x0, x1): V[t].append((xx, yy, zz))
            for a in range(q): F[t].append((b + a * 2, b + a * 2 + 1, b + a * 2 + 3, b + a * 2 + 2))
            b2 = len(V[t]); m = 9
            for a in range(m + 1): xx = x0 + (x1 - x0) * a / m; V[t] += [(xx, -d / 2 - .55, h - .20), (xx, -d / 2 - .57, h - .20 - .15 - .12 * math.sin(math.pi * a / m))]
            for a in range(m): F[t].append((b2 + a * 2, b2 + a * 2 + 1, b2 + a * 2 + 3, b2 + a * 2 + 2))
        for t, m in ((0, s.lona[c1]), (1, s.lona['blanco'])): o = mesh('toldo', V[t], F[t], m); mod(o, 'SOLIDIFY', thickness=.015); o.parent = g
        f = proto(ball('fruta', (0, 0, -60), .085, s.orange if goods == 'naranja' else s.red, 3)); lm = Mat('limon', '#ffe04a', .35, sss=.2, ssss=.02); f2 = proto(ball('fruta', (0, 0, -60), (.08, .08, .10), lm, 3))
        for c, fr in ((-.72, f), (0, f2), (.72, f)):
            cx = c * w / 2.6; box('caja', (cx, -d / 2 + .02, 1.03), (.70, .46, .16), s.wood, .015).parent = g
            for a in range(22): link(fr, (cx + (a % 6 - 2.5) * .11 + R.uniform(-.02, .02), -d / 2 - .12 + (a // 6) * .10, 1.13 + (.09 if a > 11 and 0 < a % 6 < 5 else 0) + R.uniform(0, .02)), (R.uniform(0, 3), R.uniform(0, 3), 0), 1, g)
        for i in range(9): link(s.blub, (-W / 2 + (i + .5) * W / 9, -d / 2 - .60, h - .40 - .0), (0, 0, 0), 1, g)
        if s.md['bulb'] > 10: L = D.lights.new('punto', 'POINT'); L.energy = 60; L.color = lin('#ffb45a')[:3]; L.shadow_soft_size = .3; q = D.objects.new('punto', L); bpy.context.scene.collection.objects.link(q); q.location = (0, -d / 2 - .2, h - .45); q.parent = g
        g.location = (x, y, 0); g.rotation_euler.z = rot; return g

    def bunting(s, a, b, sag, n, bulbs=False):
        P = [Vector(a).lerp(Vector(b), t) - Vector((0, 0, sag * math.sin(math.pi * t))) for t in np.linspace(0, 1, 15)]; tube('cuerda', P, .012, s.iron, 2); keys = ['rojo', 'ocre', 'azul', 'blanco', 'verde', 'vino']
        for i in range(n):
            t = (i + .5) / n; p = Vector(a).lerp(Vector(b), t) - Vector((0, 0, sag * math.sin(math.pi * t)))
            if bulbs: link(s.blub, p - Vector((0, 0, .06)), (0, 0, 0), 1.25)
            else: o = mesh('banderin', [(-.12, 0, 0), (.12, 0, 0), (0, -.03, -.29)], [(0, 1, 2)], s.lona[keys[i % 6]], False); o.location = p; o.rotation_euler = (R.uniform(-.3, .3), R.uniform(-.1, .1), R.uniform(-.2, .2))


def sky_and_sun(md):
    world(md['sky'][0], md['sky'][1], md['sky'][2]); l = D.lights.new('sol', 'SUN'); d, c, p, a = md['sun']; l.energy = p; l.color = lin(c)[:3]; l.angle = max(a, md.get('penumbra', .06)); o = D.objects.new('sol', l); bpy.context.scene.collection.objects.link(o); o.rotation_euler = (-Vector(d)).to_track_quat('-Z', 'Y').to_euler()
    f = md['fill']; area(f[0], (0, 0, 2), 6, f[2], f[1])


def ground(md):
    m = Mat('empedrado', rough=.8); losas(m, 3.6, ('#d9b48c', '#efd6b0', '#fbecd0', '#e4c49c', '#cfa885'), '#8d6a50', md.get('mojado', 0.), .82, None, md.get('humedad'))
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, 0)); o = bpy.context.object; o.data.materials.append(m.m); return o


def cielo_reflejado(c, k):
    """Un cielo que solo ven los reflejos: sin él, los charcos de noche son agujeros negros."""
    m = Mat('luzcielo', '#000000'); n = m.noise(.09, 5, .6); m.set('Emission Color', m.ramp(n, [(.35, c[0]), (.65, c[1])])); m.set('Emission Strength', k); o = mesh('luzcielo', [(-90, -60, 34), (90, -60, 34), (90, 120, 34), (-90, 120, 34)], [(0, 1, 2, 3)], m, False); o.visible_camera = o.visible_diffuse = o.visible_shadow = o.visible_transmission = False


def ramaje(md, alto=2.3, n=300, zona=((-4.5, 5.0), (-11.5, -5.2)), claro=.46, seed=4):
    """Sombra de hojas: una copa fuera de cámara, colocada en la línea del sol, moja el suelo de sombra suave."""
    d = Vector(md['sun'][0]); d /= d.z; m = Mat('sombra', '#6a5a40', .8); m.trasluz(.8, md.get('hoja', '#ffd9b0')); r = random.Random(seed); V, F = [], []
    while n > 0:
        x, y = r.uniform(*zona[0]), r.uniform(*zona[1]); q = noise.noise(Vector((x * .42 + seed, y * .42, 0))) * .5 + .5; borde = min(1, (y - zona[1][0]) / 1.5, (zona[1][1] - y) / 2.2)
        if q + .22 * borde < claro + r.uniform(-.05, .05): n -= .12; continue
        h = alto + r.uniform(-.7, .9); c = Vector((x, y, 0)) + d * h; a, l, w = r.uniform(0, TAU), r.uniform(.24, .44), r.uniform(.10, .17); u = Vector((math.cos(a), math.sin(a), r.uniform(-.4, .4))) * l; v = Vector((-math.sin(a), math.cos(a), r.uniform(-.4, .4))) * w; i = len(V); V += [c - u, c - v, c + u, c + v]; F.append((i, i + 1, i + 2, i + 3)); n -= 1
    o = mesh('sombra', V, F, m, False); o.visible_camera = o.visible_glossy = False


def farolillos(md):
    """Los farolillos que el juego cuelga por encima de la cámara: aquí no se ven, pero alumbran y se reflejan en el suelo mojado. Van en tonos pálidos: muy vivos, el reflejo parece pintura."""
    col = ('#ff9a7a', '#ffd070', '#a8c4ff', '#ffb0b8', '#c8e0a0', '#ffc888'); k = md['colgados']
    for f, (y, z) in enumerate(((-1.5, 5.3), (-6.0, 4.6), (-10.5, 4.6))):
        for i in range(9):
            c = col[(i * 5 + f) % 6]; m = Mat('luzfiesta', c); m.set('Emission Color', c); m.set('Emission Strength', 7. * k); o = ball('luzfiesta', ((i - 4) * 1.15, y, z - .55 * math.cos((i - 4) * .36)), (.30, .30, .36), m, 3); o.visible_camera = o.visible_diffuse = False


def confetti(n, area_):
    cols = ['#f0243c', '#ffd23f', '#2f62e8', '#ffffff', '#1fa862', '#ff5a9a']; pr = []
    for c in cols: q = mesh('papelillo', [(-.045, -.03, 0), (.045, -.03, .01), (.045, .03, 0), (-.045, .03, .012)], [(0, 1, 2, 3)], Mat('pap' + c, c, .5), False); q.location.z = -60; pr.append(q)
    for i in range(n): link(R.choice(pr), (R.uniform(*area_[0]), R.uniform(*area_[1]), .015), (0, 0, R.uniform(0, 6)), R.uniform(.7, 1.3))


def camera(w, h, look, loc, lens, shift=(0, 0)):
    s = bpy.context.scene; ca = D.cameras.new('cam'); ca.sensor_fit = 'HORIZONTAL'; ca.sensor_width = 36; ca.lens = lens; ca.shift_x, ca.shift_y = shift; o = D.objects.new('cam', ca); s.collection.objects.link(o); s.camera = o; o.location = loc; o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x = w; s.render.resolution_y = h; return o


def plaza(md, W):
    t = Town(md); ground(md)
    # derecha
    t.house(4.55, .6, 2.9, 4.3, 3, .20, 'azul', 'azul', .95, True, True, 2, 2, dcol='azul'); t.tower(2.55, 4.6, .06); t.house(4.6, 5.2, 3.0, 3.6, 3, .12, 'ocre', 'verde', .8, False, True, 2)
    # izquierda
    t.house(-4.45, .2, 2.7, 4.9, 3, -.22, 'vino', 'verde', 1.0, True, True, 2, 2, dcol='verde'); t.house(-3.05, 4.2, 2.2, 3.5, 3, -.08, 'turq', 'azul', .8, True, True, 1, 2, dcol='rojo'); t.house(-4.9, 5.4, 2.6, 5.3, 3, -.05, 'ocre', 'rojo', .9, False, True, 2, 3); t.house(-1.15, 9.0, 1.9, 2.7, 3, 0, 'azul', 'rojo', .7, True, False, 1, 1); t.house(.9, 11.5, 2.2, 2.6, 3, 0, 'ocre', 'azul', .7, True, False, 2, 1)
    t.tree(-1.95, 2.6, 1.35, .52, True, True, 700); t.tree(1.35, 5.6, 1.35, .50, True, True, 600); t.tree(3.0, -1.7, 1.45, .62, True, True, 1100)
    t.stall(-3.75, -2.6, .30, 'rojo'); t.stall(4.35, -3.4, -.34, 'azul', goods='rojo')
    bz = Mat('barril', '#a8612c', .5, coat=.2); bz.bump(bz.noise(5, 5, stretch=(5, 5, .4)), .3, .01)
    for x, y, k in ((-2.35, -1.6, 1.), (-2.72, -1.0, .92), (2.55, -2.9, .95)):
        b = lathe('barril', [(.0, 0), (.25, 0), (.30, .12), (.335, .36), (.30, .60), (.25, .72), (.22, .72), (.21, .68), (.0, .68)], bz, 40, 60, lambda a, v, r, z: (r * (1 - .02 * (math.cos(a * 14) > .93)), z)); b.location = (x, y, 0); b.scale = (k,) * 3
        for z in (.10, .24, .50, .63): r = float(np.interp(z, [0, .12, .36, .60, .72], [.25, .30, .335, .30, .25])); q = lathe('aro', [(r + .004, z - .022), (r + .014, z), (r + .004, z + .022)], t.iron, 40, 0); q.location = b.location; q.scale = b.scale
        link(t.pot, (x, y, .70 * k), (0, 0, x), 1.5)
    t.bunting((-3.2, -1.1, 4.3), (3.3, -.7, 4.0), .85, 24); t.bunting((-3.3, -.9, 4.7), (2.0, 3.8, 5.4), .8, 20, True); t.bunting((-2.2, 2.8, 3.3), (1.8, 3.8, 3.9), .6, 16); confetti(900, ((-6, 6), (-9.5, 3)))
    if md.get('colgados'): farolillos(md)
    if md.get('estrellado'): cielo_reflejado(*md['estrellado'])
    if md.get('ramaje'): ramaje(md, seed=md['ramaje'])
    # el horizonte queda a HOR anchos del borde superior: ver js/scene.js
    H = round(W * 1.75); camera(W, H, (0, 20, 2.15), (0, -14.0, 2.15), 45, (0, -(1.75 / 2 - HOR))); return H


def carpa(md, W):
    """Interior de la carpa de la tómbola."""
    t = Town(md); ground(md); n = 28; Rr = 9.5; zt, zb = 9.2, 3.6; V = {0: [], 1: []}; F = {0: [], 1: []}; Y = lambda an, rr: 2 + math.cos(an) * rr * (1 if math.cos(an) > 0 else 1.9)
    for i in range(n):
        k = i % 2; a0, a1 = i * TAU / n, (i + 1) * TAU / n; b = len(V[k]); q = 10
        for a in range(q + 1):
            u = a / q; rr = .15 + (Rr - .15) * u; z = zt - (zt - zb) * u - .9 * math.sin(math.pi * u) * .9
            for an in (a0, a1): V[k].append((math.sin(an) * rr, Y(an, rr), z))
        for a in range(q): F[k].append((b + a * 2, b + a * 2 + 1, b + a * 2 + 3, b + a * 2 + 2))
        b2 = len(V[k]); m = 6
        for a in range(m + 1): an = a0 + (a1 - a0) * a / m; rr = Rr + .10 * math.sin(math.pi * a / m); V[k] += [(math.sin(an) * rr, Y(an, rr), zb), (math.sin(an) * (rr + .15), Y(an, rr + .15), 0)]
        for a in range(m): F[k].append((b2 + a * 2, b2 + a * 2 + 1, b2 + a * 2 + 3, b2 + a * 2 + 2))
    lona = {0: Mat('lona0', '#e8233a', .8, sss=.2, ssss=.1), 1: Mat('lona1', '#ffe9b8', .8, sss=.2, ssss=.1)}
    for k in (0, 1): lona[k].set('Emission Color', '#e8233a' if k == 0 else '#ffdf9a'); lona[k].set('Emission Strength', .10); o = mesh('carpa', V[k], F[k], lona[k])
    for i in range(n * 2):                                   # faldón ondulado y bombillas en el alero
        a = (i + .5) * TAU / (n * 2); p = Vector((math.sin(a) * (Rr - .15), 2 + math.cos(a) * (Rr - .15), zb - .12))
        if math.cos(a) < 0: continue
        o = plate('faldon', [(-.52, .25), (.52, .25), (.52, -.12)] + [(math.cos(q) * .52, -.12 - math.sin(q) * .34) for q in np.linspace(.2, math.pi - .2, 9)] + [(-.52, -.12)], .04, t.paint['ocre' if i % 2 else 'azul'], .008, 2); o.location = p; o.rotation_euler.z = -a
        link(t.blub, p + Vector((0, -.15 if p.y > 2 else .15, -.55)), (0, 0, 0), 2.0)
    for x, y in ((-3.7, 5.6), (3.7, 5.6)):
        im = lathe('mastil', [(.13, 0), (.13, 9)], t.paint['blanco'], 24, 60, lambda a, v, r, z: (r, z)); im.location = (x, y, 0); tube('cinta', [(x + math.cos(q) * .14, y + math.sin(q) * .14, .2 + q * .16) for q in np.linspace(0, 46, 220)], .05, t.paint['rojo'], 4)
        for q in range(9): link(t.blub, (x, y - .2, .8 + q * .75), (0, 0, 0), 1.6)
    # estantería de premios
    antes = set(D.objects)
    cols = ['rojo', 'azul', 'ocre', 'verde', 'vino', 'turq', 'blanco']
    for lv in range(4):
        z = .75 + lv * .85; box('balda', (0, 9.2, z), (6.6, .7, .09), t.wood, .02)
        for i in range(9):
            x = -2.9 + i * .72 + R.uniform(-.05, .05); m = t.paint[cols[(i * 3 + lv * 2) % 7]]; ty = (i * 5 + lv * 3) % 4; y = 9.1
            if ty == 0:
                b = ball('oso', (x, y, z + .24), (.17, .15, .19), m, 3); ball('cab', (x, y - .03, z + .50), .15, m, 3); [ball('ore', (x + k * .11, y - .02, z + .63), .055, m, 2) for k in (-1, 1)]; ball('hoc', (x, y - .16, z + .47), (.07, .05, .055), t.paint['blanco'], 2); [ball('ojo', (x + k * .055, y - .165, z + .54), .017, t.iron, 2) for k in (-1, 1)]; ball('nar', (x, y - .21, z + .49), .02, t.iron, 2)
            elif ty == 1: c = t.paint[cols[(i + lv) % 7]]; box('regalo', (x, y, z + .24), (.42, .36, .38), m, .02); box('cinta', (x, y - .005, z + .24), (.08, .365, .385), t.paint['blanco'], .005); [ball('lazo', (x + k * .08, y, z + .48), (.09, .04, .05), t.paint['blanco'], 2, (0, k * .5, 0)) for k in (-1, 1)]
            elif ty == 2: b = ball('pelota', (x, y, z + .24), .20, m, 4); tube('banda', [(x + math.cos(q) * .203, y + math.sin(q) * .203 * .3 - 0, z + .24 + math.sin(q) * .19) for q in np.linspace(0, TAU, 20, endpoint=False)], .022, t.paint['blanco'], 4, None, True)
            else: g = Mat('oro%d%d' % (i, lv), '#ffc940', .2, metal=1.); c = lathe('copa', [(.13, 0), (.13, .06), (.04, .10), (.035, .20), (.10, .26), (.17, .40), (.18, .52), (.15, .52), (.12, .40), (.0, .32)], g, 32, 0); c.location = (x, y, z + .05)
    for k in (-1, 1): box('lat', (k * 3.35, 9.2, 2.1), (.12, .75, 4.0), t.wood, .02)
    g = D.objects.new('estante', None); bpy.context.scene.collection.objects.link(g)
    for o in set(D.objects) - antes - {g}: o.parent = o.parent or g
    g.scale = (1.0, 1.0, 1.12); g.location.y = -2.4
    t.stall(-3.75, -1.4, .30, 'rojo'); t.stall(4.0, -1.8, -.32, 'azul', goods='rojo')
    b = Mat('bombo', '#ffc940', .22, metal=1.)                 # bombo de la tómbola
    for a in range(16):
        q = a * TAU / 16; tube('alambre', [(1.95 + math.cos(u) * .62, 3.2 + math.sin(q) * math.sin(u) * .62, 1.25 + math.cos(q) * math.sin(u) * .62) for u in np.linspace(0, math.pi, 12)], .014, b, 3)
    for i in range(26): v = Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, -.1))).normalized() * R.uniform(.2, .48); ball('bola', (1.95 + v.x, 3.2 + v.y, 1.25 + v.z), .085, t.paint[cols[i % 7]], 2)
    for k in (-1, 1): tube('pata', [(1.95 + k * .66, 3.2, 1.25), (1.95 + k * .78, 3.2, 0)], .05, t.paint['rojo'], 5)
    confetti(1100, ((-6, 6), (-9.5, 7)))
    for x, y, z, e in ((0, 1, 5.2, 420), (0, 4.4, 4.3, 170), (-3, -3, 4.2, 110), (3, -3, 4.2, 110)): area((x, y, z), (0, y + 1.0, 0), 2.6, e, '#fff0d6')
    ball('florón', (0, 2, zt - .05), (.42, .42, .22), t.paint['ocre'], 3)
    H = round(W * 1.75); camera(W, H, (0, 20, 2.15), (0, -14.0, 2.15), 45, (0, -(1.75 / 2 - HOR))); return H


def lomas(md, W):
    t = Town(md); PT = {}; g = Mat('monte', rough=.95); n = g.noise(.5, 7, .6); g.set('Base Color', g.ramp(n, [(.3, '#8a9a3a'), (.5, '#c4b24e'), (.7, '#e8cf74')])); g.bump(g.noise(3, 6), .3, .2); V, F = [], []; nx, ny = 160, 70; f = lambda x, y: 4.4 * math.exp(-((x + 2.6) / 5.5) ** 2 - ((y - 27) / 8) ** 2) + 5.2 * math.exp(-((x - 7) / 8) ** 2 - ((y - 36) / 9) ** 2) + 5.0 * math.exp(-((x + 13) / 7) ** 2 - ((y - 33) / 9) ** 2) + .7 * noise.noise(Vector((x * .12, y * .12, 0))) + .0
    for j in range(ny + 1):
        for i in range(nx + 1): x, y = -26 + 52 * i / nx, 12 + 34 * j / ny; V.append((x, y, f(x, y) - .8))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
    mesh('monte', V, F, g); ol = ball('olivo', (0, 0, -60), 1, None, 2); om = Mat('olivo', '#6f8a4a', .8); om.set('Base Color', rnd_ramp(om, [(.0, '#4f7038'), (.6, '#7f9a55'), (1., '#a3b56a')])); ol.data.materials.append(om.m); displace(ol, lambda v: .22 * noise.noise(v * 2.3))
    for i in range(520):
        x, y = R.uniform(-22, 22), R.uniform(15, 40); x = round(x / 1.05) * 1.05 + R.uniform(-.12, .12); y = round(y / 1.3) * 1.3 + R.uniform(-.1, .1); k = R.uniform(.28, .42)
        if any(math.hypot(x - a, y - b) < 1.4 for a, b, _ in MILL): continue
        link(ol, (x, y, f(x, y) - .8 + k * .6), (0, 0, R.uniform(0, 6)), (k, k, k * .8))
    for x, y, k in MILL: mill(t, x, y, f(x, y) - .85, k)
    H = round(W * .62); camera(W, H, (0, 20, 2.15), (0, -14.0, 2.15), 45, (0, .10)); bpy.context.view_layer.update()
    from bpy_extras.object_utils import world_to_camera_view as wv
    PT = []
    for x, y, k in MILL:
        z = f(x, y) - .85; a = wv(bpy.context.scene, bpy.context.scene.camera, Vector((x, y - .95 * k, z + 2.62 * k))); b = wv(bpy.context.scene, bpy.context.scene.camera, Vector((x, y - .95 * k, z + 3.62 * k))); PT.append([round(a.x, 4), round((1 - a.y) * .62, 4), round((b.y - a.y) * .62, 4)])
    import json; json.dump(PT, open(os.path.dirname(sys.argv[3]) + '/molinos.json', 'w')); return H


MILL = [(-3.1, 25.5, 1.15), (1.1, 34, 1.25), (-9.5, 31, 1.2), (8.5, 35, 1.3)]


def mill(t, x, y, z, k):
    b = lathe('molino', [(.86, 0), (.80, 1.1), (.72, 2.3), (.76, 2.36), (.76, 2.46), (.70, 2.5)], t.cal, 40, 0); c = lathe('capirote', [(.86, 2.44), (.84, 2.52), (.45, 3.05), (.0, 3.35)], Mat('capirote', '#4a3040', .7), 40, 0); d = box('puerta', (0, -.84, .45), (.36, .10, .85), t.paint['azul'], .02); e = box('vent', (.0, -.77, 1.7), (.2, .08, .26), t.glass, .01)
    for o in (b, c, d, e): o.location = Vector((x, y, z)) + o.location * k; o.scale = tuple(v * k for v in o.scale)


def aspas(t):
    for q in range(4):
        a = q * math.pi / 2 + .3; d = Vector((math.sin(a), 0, math.cos(a))); n = Vector((math.cos(a), 0, -math.sin(a))); tube('palo', [d * .05, d * 1.9], .028, t.wood, 4)
        for i in range(8): p = d * (.45 + i * .19); tube('trav', [p - n * .02, p + n * .34], .012, t.wood, 3)
        o = mesh('lona', [d * .42 + n * .03, d * 1.85 + n * .03, d * 1.85 + n * .34, d * .42 + n * .34], [(0, 1, 2, 3)], t.paint['blanco'], False); o.location.y = .02
    ball('eje', (0, -.05, 0), .10, t.wood, 3)


if __name__ == '__main__':
    layer, mood, out, W, spp = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]); md = MOOD[mood]; S = reset(spp); S.cycles.max_bounces = 6; import time; t0 = time.time(); sky_and_sun(md)
    vida = layer.endswith('-vida'); layer = layer[:-5] if vida else layer
    if layer == 'plaza': plaza(md, W)
    elif layer == 'carpa': carpa(md, W)
    elif layer == 'lomas': lomas(md, W)
    if vida: import vida as v_; r_ = S.render; v_.mascara(out[:-4], r_.resolution_x, r_.resolution_y); print('HECHO', layer, 'vida'); sys.exit()
    t1 = time.time(); crudo(out[:-4] + '.exr'); import revelado; revelado.revela(out[:-4], md); print('HECHO', layer, mood, 'modelo', round(t1 - t0), 'render', round(time.time() - t1))
