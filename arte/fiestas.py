"""El palacio, el carnaval y las hogueras: sus monumentos y los dos escenarios de cada uno (cerca y horizonte). El camino desde arriba está en mapa.py (z10, z11, z12).
Modelado mirando fotos: el Patio de los Leones con Sierra Nevada; la Catedral de Cádiz desde el Campo del Sur; las Torres de Serranos, la Ciudad de las Artes y una falla con su fallera."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
import andalucia as A
from andalucia import *
from PIL import Image as Im, ImageDraw


# ---------------------------------------------------------------- piezas comunes
def copia(me, loc, rot=0., s=1.):
    o = D.objects.new('copia', me); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler.z = rot; o.scale = s if hasattr(s, '__len__') else (s,) * 3; return o


def junta(P): return fundir(group('molde', P))


def cierra():
    """Pasa a malla todas las curvas a la vista. Con tantas piezas, Blender 5.3 se cae a veces al renderizar si quedan curvas sueltas."""
    s = bpy.context.scene; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); N = [(o, D.meshes.new_from_object(o.evaluated_get(dg)), o.matrix_world.copy()) for o in s.objects if o.type == 'CURVE' and not o.hide_render]
    for o, me, W in N: n = D.objects.new(o.name + '_m', me); s.collection.objects.link(n); n.matrix_world = W; o.hide_render = True
    bpy.context.view_layer.update()


def en_pared(m, im, nombre, paso):
    """Dibujo que se repite en una pared, medido en el mundo: ancho = x + y, alto = z. Vale para paredes de frente y de lado."""
    g = m.node('NewGeometry'); s = m.node('SeparateXYZ'); m.l.new(g.outputs['Position'], s.inputs[0]); c = m.node('CombineXYZ'); m.l.new(m.math('MULTIPLY', m.math('ADD', s.outputs[0], s.outputs[1]), 1 / paso), c.inputs[0]); m.l.new(m.math('MULTIPLY', s.outputs[2], 1 / paso), c.inputs[1])
    t = m.node('TexImage'); t.image = pil_image(im, nombre); t.extension = 'REPEAT'; m.l.new(c.outputs[0], t.inputs['Vector']); return t.outputs['Color']


def luz(p, w, c='#ffb060', r=.12):
    L = D.lights.new('punto', 'POINT'); L.energy = w; L.color = lin(c)[:3]; L.shadow_soft_size = r; q = D.objects.new('punto', L); bpy.context.scene.collection.objects.link(q); q.location = p; return q


def faldon(t, x0, x1, y, z, fondo, alto, vuelta=0.):
    """Tejado a un agua, teja a teja. Devuelve un grupo que baja hacia -y."""
    sl = math.hypot(fondo, alto); an = math.atan2(alto, fondo); g = D.objects.new('faldon_g', None); bpy.context.scene.collection.objects.link(g); rn = random.Random(int(x1 * 10))
    b = box('faldon', ((x0 + x1) / 2, y + fondo / 2, z + alto / 2 - .03), (x1 - x0, sl, .06), t.stone, 0, rot=(an, 0, 0)); b.parent = g; n = int((x1 - x0) / .2)
    for r in range(int(sl / .34) + 1):
        for c in range(n): link(t.tile, (x0 + (c + .5) * (x1 - x0) / n + rn.uniform(-.008, .008), y + math.cos(an) * r * .34, z + math.sin(an) * r * .34 + .02 + rn.uniform(0, .012)), (an + rn.uniform(-.03, .03), 0, rn.uniform(-.03, .03)), 1, g)
    return g


def cuatro_aguas(t, cx, cy, w, d, z, alto):
    """Tejado de pabellón, a cuatro aguas, teja a teja."""
    P = [mesh('tablas', [(cx - w / 2, cy - d / 2, z), (cx + w / 2, cy - d / 2, z), (cx + w / 2, cy + d / 2, z), (cx - w / 2, cy + d / 2, z), (cx, cy, z + alto - .03)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], t.stone, False)]
    for k in range(4):
        a = k * math.pi / 2; W, F = (w, d) if k % 2 == 0 else (d, w); sl = math.hypot(F / 2, alto); an = math.atan2(alto, F / 2)
        for r in range(int(sl / .34) + 1):
            u = r * .34 / sl; m = W * (1 - u) / 2; n = max(1, int(2 * m / .2))
            for c in range(n):
                x = -m + (c + .5) * 2 * m / n; y = -F / 2 + math.cos(an) * r * .34; link(t.tile, (cx + math.cos(a) * x - math.sin(a) * y, cy + math.sin(a) * x + math.cos(a) * y, z + math.sin(an) * r * .34 + .02), (an, 0, a))
        q = (-w / 2 if k in (0, 3) else w / 2, -d / 2 if k < 2 else d / 2)
        for i in range(int(math.hypot(w / 2, d / 2, alto) / .33)): u = i * .33 / math.hypot(w / 2, d / 2, alto); link(t.tile, (cx + q[0] * (1 - u), cy + q[1] * (1 - u), z + alto * u + .05), (math.atan2(alto, math.hypot(w / 2, d / 2)), 0, math.atan2(-q[1], -q[0]) - math.pi / 2), 1.2)
    P.append(ball('bola_pab', (cx, cy, z + alto + .1), .11, t.stone, 3)); return P


# ---------------------------------------------------------------- el palacio: materiales nazaríes
def dibujo_sebka(n=256):
    """Red de rombos curvos con una flor en cada hueco: el relieve del yeso."""
    x, y = np.meshgrid(np.arange(n) / n, np.arange(n) / n); h = np.zeros((n, n))
    for s in (1, -1):
        for f in (0, .5):
            c = f + s * (.25 * (1 - np.abs(((y * 2) % 2) - 1) * 2) + .055 * np.sin(y * 4 * math.pi)); d = np.abs((x - c + .5) % 1 - .5); h = np.maximum(h, np.clip(1.25 - d / .045, 0, 1))
    for cx, cy in ((0, .0), (.5, .5), (0, .5), (.5, 0)):
        dx, dy = (x - cx + .5) % 1 - .5, (y - cy + .5) % 1 - .5; r, a = np.hypot(dx, dy), np.arctan2(dy, dx); h = np.maximum(h, .8 * np.clip((.085 * (1 + .45 * np.cos(a * 6)) - r) / .03, 0, 1))
    return Im.fromarray((np.clip(h, 0, 1) * 255).astype('uint8')).convert('RGB')


def dibujo_lazo(n=512):
    """Alicatado de estrellas de ocho puntas, cuatro colores en damero sobre blanco."""
    im = Im.new('RGB', (n, n), '#f4efe2'); d = ImageDraw.Draw(im); c = n // 4; C = ('#1d4fa8', '#1f7f5a', '#c8872a', '#2a2438')
    for i in range(-1, 5):
        for j in range(-1, 5):
            x, y = (i + .5) * c, (j + .5) * c; q = C[(i % 4 + 2 * (j % 4)) % 4]
            d.polygon([(x + math.cos(k * math.pi / 8) * c * (.44 if k % 2 == 0 else .30), y + math.sin(k * math.pi / 8) * c * (.44 if k % 2 == 0 else .30)) for k in range(16)], fill=q)
            d.polygon([(x + math.cos(k * math.pi / 8) * c * (.17 if k % 2 == 0 else .11), y + math.sin(k * math.pi / 8) * c * (.17 if k % 2 == 0 else .11)) for k in range(16)], fill='#f4efe2')
            X, Y = i * c, j * c; d.polygon([(X + c * .2, Y), (X, Y + c * .2), (X - c * .2, Y), (X, Y - c * .2)], fill=C[(i + j) % 2 * 3 % 4])
    return im


class Nazari:
    def __init__(s, t):
        s.t = t
        y = s.yeso = Mat('yeso', '#e8c090', .8); q = en_pared(y, dibujo_sebka(), 'sebka', .46); y.set('Base Color', y.mix(q, '#b07c50', y.mix(y.ramp(y.noise(1.4, 6, .65), [(.35, 0.), (.7, .6)]), '#f0cfa0', '#dcae7c'))); y.bump(q, .9, .035); y.mugre('#6a4030', .12, .6)
        l = s.lazo = Mat('alicatado', '#f4efe2', .12, coat=1., coatr=.05); l.set('Base Color', en_pared(l, dibujo_lazo(), 'lazo', .62))
        m = s.marmol = Mat('marmol', '#f4ece0', .28, coat=.4); v = m.noise(1.6, 9, .72, dist=2.4); m.set('Base Color', m.ramp(v, [(.40, '#f8f2e8'), (.49, '#c8bfb8'), (.53, '#f6eee2'), (.8, '#ead9c4')])); m.mugre('#8a6a58', .06, .5)
        s.rosa = pared('muro_rosa', '#d89470', '#9a583c'); s.oscuro = Mat('dentro', '#2a1822', .9); s.madera = Mat('alero', '#6a3a22', .6); s.madera.bump(s.madera.noise(12, 5), .4, .02); s.oro = Mat('laton', '#f0b040', .25, metal=1.)
        c = s.marmol; P = [lathe('fuste', [(.085, 0), (.085, .05), (.05, .09), (.046, 1.16), (.062, 1.17), (.062, 1.20), (.046, 1.21), (.046, 1.24), (.062, 1.25), (.062, 1.28), (.05, 1.30)], c, 20, 0), lathe('capitel', [(.05, 1.30), (.055, 1.40), (.09, 1.47), (.0, 1.47)], c, 20, 0), box('cubo', (0, 0, 1.54), (.21, .21, .17), s.yeso, .035), box('abaco', (0, 0, 1.645), (.26, .26, .05), c, .015)]; s.col = junta(P)

    def panel(s, x0, n, w, zc, zt, y=0., r=.40, lob=5, gordo=.2, anchos=None):
        """Arquería: un solo paño con todos sus arcos peraltados y lobulados. anchos: vano de cada arco, si no son iguales."""
        an = anchos or [w] * n; pts = [(x0, zc)]; x = x0; O = []
        for a in an:
            c = x + a / 2; R_ = a * r; pie = zc + R_ * .55; arco = [(c - math.cos(u) * R_ * (1 - .10 * abs(math.sin(u * lob))), pie + math.sin(u) * R_ * 1.12 * (1 - .10 * abs(math.sin(u * lob)))) for u in np.linspace(0, math.pi, 8 * lob + 1)]
            pts += [(c - R_, zc)] + arco + [(c + R_, zc)]; O.append(arco); x += a
        P = [plate('arqueria', pts + [(x, zc), (x, zt), (x0, zt)], gordo, s.yeso, .012, 2, y)]
        for arco in O: P.append(tube('orla', [(a, y - gordo / 2 - .01, b) for a, b in arco], .020, s.marmol, 3))
        P.append(box('faja', ((x0 + x) / 2, y - gordo / 2, zt - .05), (x - x0, .06, .07), s.marmol, .01)); P.append(box('faja2', ((x0 + x) / 2, y - gordo / 2, zt - .32), (x - x0, .04, .03), s.marmol, .008)); return P, x

    def alero(s, x0, x1, y, z):
        """Alero de madera con sus canecillos."""
        P = [box('viga', ((x0 + x1) / 2, y - .06, z + .05), (x1 - x0 + .1, .32, .12), s.madera, .02), box('tabla', ((x0 + x1) / 2, y - .26, z + .22), (x1 - x0 + .3, .80, .04), s.madera, .01)]
        for i in range(int((x1 - x0) / .17) + 1): P.append(box('canecillo', (x0 + i * .17, y - .34, z + .15), (.065, .56, .10), s.madera, .02, 2))
        return P


def leon(m):
    """Uno de los doce: cuerpo compacto, melena en rizos y las patas rectas. Mira hacia -y."""
    ne = Mat('ojo_leon', '#4a3a38', .6); P = [ball('lomo', (0, .13, .36), (.135, .25, .145), m, 4), ball('pecho', (0, -.08, .42), (.15, .135, .20), m, 4), ball('cabeza', (0, -.17, .63), (.115, .12, .115), m, 4), box('hocico', (0, -.285, .60), (.115, .10, .085), m, .03, 4), ball('morro', (0, -.335, .625), (.03, .02, .02), ne, 2)]
    for i, (z, r, y) in enumerate(((.72, .10, -.09), (.66, .145, -.09), (.58, .165, -.08), (.49, .17, -.08))): P.append(tube('melena', [(math.cos(a) * r, y - math.sin(a) * r * .35, z + .02 * math.cos(a * 7)) for a in np.linspace(-.3, math.pi + .3, 22)], .032, m, 4))
    for q in (-1, 1): P += [ball('oreja', (q * .085, -.13, .74), (.034, .025, .04), m, 2), ball('ojo', (q * .05, -.275, .665), .016, ne, 2), tube('pata_d', [(q * .085, -.13, .40), (q * .09, -.15, .2), (q * .09, -.16, .03)], .052, m, 5), ball('zarpa', (q * .09, -.19, .035), (.055, .075, .04), m, 3), tube('pata_t', [(q * .09, .28, .36), (q * .10, .33, .2), (q * .10, .27, .03)], .056, m, 5), ball('zarpa', (q * .10, .24, .035), (.055, .075, .04), m, 3)]
    return P + [tube('cola', [(0, .37, .40), (.05, .42, .25), (.10, .36, .16)], .02, m, 4)]


def fuente_leones(N, k=1.):
    m = Mat('marmol_l', '#efe0c8', .5, sss=.05, ssss=.05); m.set('Base Color', m.ramp(m.noise(3, 7, .7), [(.35, '#cdb498'), (.55, '#f2e6d0'), (.8, '#fffaf0')])); m.mugre('#7a5a48', .05, .7); m.bump(m.noise(26, 5), .25, .008); w = Mat('agua', '#4fc0e0', .04, coat=1.); w.set('Emission Color', '#5ab8f0'); w.set('Emission Strength', .25)
    P = [lathe('losa', [(1.62, 0), (1.62, .05), (.0, .05)], N.marmol, 12, 0, smooth=False), lathe('taza', [(.0, .62), (.55, .64), (.98, .78), (1.10, .84), (1.12, 1.04), (1.05, 1.06), (.98, 1.0), (.0, .98)], m, 12, 0, smooth=False), lathe('friso_t', [(1.115, .87), (1.145, .89), (1.145, .99), (1.115, 1.01)], N.yeso, 12, 0, smooth=False), lathe('pie_f', [(.34, 0), (.30, .3), (.42, .64)], m, 12, 0, smooth=False), lathe('agua_t', [(.0, 1.025), (1.0, 1.02)], w, 48, 0), lathe('surtidor', [(.14, 1.0), (.10, 1.12), (.17, 1.18), (.0, 1.2)], m, 20, 30)]
    P.append(tube('chorro_c', [(0, 0, 1.18), (0, 0, 1.75), (.02, 0, 1.9)], .035, w, 5, [1, .8, 1.4]))
    for a in np.linspace(0, TAU, 9, endpoint=False): P.append(tube('chorro_c', [(math.cos(a) * r, math.sin(a) * r, z) for r, z in ((.02, 1.86), (.13, 1.92), (.25, 1.66), (.33, 1.05))], .017, w, 3))
    me = junta(leon(m)); g = [copia(me, (math.sin(a) * .98, -math.cos(a) * .98, .04), a, 1.12) for a in np.linspace(0, TAU, 12, endpoint=False)]
    for a in np.linspace(0, TAU, 12, endpoint=False): P.append(tube('chorro_l', [(math.sin(a) * r, -math.cos(a) * r, z) for r, z in ((1.33, .71), (1.46, .66), (1.55, .42), (1.58, .06))], .016, w, 3))
    q = group('fuente_leones', P + g); q.scale = (k,) * 3; return q


def farol_nazari(N, x, y, z=0., k=1.):
    """Farol de latón calado, de suelo o colgado."""
    v = N.t.bulb; P = [lathe('vaso_n', [(.0, .05), (.10, .07), (.145, .20), (.10, .34), (.0, .36)], v, 8, 0, smooth=False), lathe('tapa_n', [(.12, .33), (.05, .44), (.015, .52), (.0, .56)], N.oro, 8, 0, smooth=False), lathe('base_n', [(.0, 0), (.11, 0), (.11, .03), (.08, .07), (.0, .07)], N.oro, 8, 0, smooth=False)]
    for a in np.linspace(0, TAU, 8, endpoint=False): P.append(tube('varilla', [(math.cos(a) * r, math.sin(a) * r, zz) for r, zz in ((.10, .07), (.15, .20), (.105, .34))], .011, N.oro, 3))
    g = group('farol_n', P); g.location = (x, y, z); g.scale = (k,) * 3; return g


def pabellon(N, cx, y0, w=2.7, d=1.9):
    """El templete que se adelanta al patio: tres arcos en el frente, columnas en haces y tejado a cuatro aguas."""
    t = N.t; zc, zt = 1.67, 3.02; an = [.72, w - 1.44, .72]; P, _ = N.panel(cx - w / 2, 3, 0, zc, zt, y0, .41, 5, .2, an); x = cx - w / 2
    for i, a in enumerate((0, *np.cumsum(an))):
        for dx in ((-.07, .10) if i == 0 else (-.10, .07) if i == 3 else (-.13, 0, .13)): copia(N.col, (x + a + dx, y0, 0))
        if i in (0, 3): copia(N.col, (x + a, y0 + .16, 0))
    for q in (-1, 1):
        g = group('lado_p', N.panel(-d / 2, 2, d / 2, zc, zt)[0]); g.rotation_euler.z = q * math.pi / 2; g.location = (cx + q * (w / 2 - .02), y0 + d / 2, 0); copia(N.col, (cx + q * (w / 2 - .02), y0 + d / 2, 0))
    N.alero(cx - w / 2 - .25, cx + w / 2 + .25, y0, zt)
    for q in (-1, 1): g = group('alero_p', N.alero(-d / 2, d / 2 + .1, 0, zt)); g.rotation_euler.z = q * math.pi / 2; g.location = (cx + q * w / 2, y0 + d / 2, 0)
    cuatro_aguas(t, cx, y0 + d / 2, w + 1.35, d + 1.35, zt + .26, 1.12); farol_nazari(N, cx, y0 + 1.2, 2.05, 1.0); tube('cadena', [(cx, y0 + 1.2, 2.6), (cx, y0 + 1.2, 3.1)], .012, N.oro, 2); luz((cx, y0 + .5, 1.75), 80)


def galeria(N, x0, n, w, fondo=1.35):
    """Un ala del patio, de frente: arcos, columnas sueltas y pareadas, muro con alicatado, puertas y tejado."""
    t = N.t; zc, zt = 1.67, 2.62; P, x1 = N.panel(x0, n, w, zc, zt)
    for i in range(n + 1): P += [copia(N.col, (x0 + i * w + d, 0, 0)) for d in ((-.10, .10) if i % 2 else (0,))]
    P += N.alero(x0, x1, 0, zt); P += [faldon(t, x0 - .1, x1 + .1, -.62, zt + .27, fondo + .9, .72), box('muro_g', ((x0 + x1) / 2, fondo, 1.5), (x1 - x0, .15, 3.0), N.rosa, .02), box('techo_g', ((x0 + x1) / 2, fondo / 2, zt - .02), (x1 - x0, fondo, .06), N.madera, 0), box('zocalo_g', ((x0 + x1) / 2, fondo - .09, .55), (x1 - x0, .05, 1.1), N.lazo, .01), box('friso_g', ((x0 + x1) / 2, fondo - .09, 2.3), (x1 - x0, .05, .55), N.yeso, .01)]
    for i in range(1, n, 4):
        c = x0 + (i + .5) * w; P.append(plate('puerta_g', A.arco_pts(c, 0, 1.35, .42), .06, N.oscuro, .01, 2, fondo - .13)); P.append(tube('marco_g', [(a, fondo - .17, b) for a, b in A.arco_pts(c, 0, 1.35, .46)[1:]] + [(c - .46, fondo - .17, 0)], .035, N.yeso, 3))
    for i in range(0, n, 3): c = x0 + (i + .5) * w; P.append(farol_nazari(N, c, .5, 1.95, 1.25)); P.append(luz((c, .45, 1.6), 26))
    return group('galeria', P)


def mirador(N, x, y, w=3.0, d=2.6, z0=0., h=5.0, rot=0.):
    """Torre baja con ventanas gemelas y tejado, como las que asoman por encima del patio."""
    t = N.t; P = [box('cuerpo_m', (0, 0, (z0 + h) / 2), (w, d, h - z0), N.rosa, .04)]
    for a in (-.46, 0, .46): P.append(plate('vano_m', A.arco_pts(a, h - 1.45, h - .95, .17), .08, t.bulb if N.t.md['win'][0] > 2 and a == 0 else N.oscuro, .01, 2, -d / 2 - .02)); P.append(A.dovelas(a, h - .95, .20, -d / 2 - .06, N.yeso, .035, 14))
    for a in np.linspace(-.6, .6, 5): P.append(box('celosia', (a, -d / 2 - .02, h - .48), (.16, .05, .24), N.yeso, .02))
    P += [box('alf_m', (0, -d / 2 - .04, h - 1.5), (1.6, .10, .07), N.marmol, .01), box('vuelo_m', (0, 0, h + .03), (w + .8, d + .8, .07), N.madera, .01)]; antes = set(bpy.context.scene.collection.objects); cuatro_aguas(t, 0, 0, w + .9, d + .9, h + .08, 1.0); P += [o for o in bpy.context.scene.collection.objects if o not in antes]
    g = group('mirador', P); g.location = (x, y, 0); g.rotation_euler.z = rot; return g


def cipres(m, w, h=3., r=.36, seed=0):
    o = lathe('pino_c', [(.0, .25), (r * .75, .42), (r, h * .25), (r * .82, h * .55), (r * .42, h * .84), (.0, h)], m, 20, 34); displace(o, lambda v: .13 * noise.noise(v * 4.2 + Vector((seed, 0, 0)))); return [o, tube('tronco_c', [(0, 0, 0), (0, 0, .5)], .06, w, 4)]


def verde_cipres():
    m = Mat('pino_v', '#1f4a34', .8); m.set('Base Color', m.ramp(m.noise(6, 6, .7), [(.3, '#123626'), (.55, '#2a5c3c'), (.8, '#5a8a50')])); m.bump(m.noise(14, 6, .7), .8, .06); return m


def suelo_marmol(N, y1=12.):
    """Losas grandes de mármol, pulidas: de noche devuelven la luz de los faroles."""
    m = Mat('solado', '#f0e8e0', .2, coat=.5); g = m.node('NewGeometry'); b = m.node('TexBrick'); m.l.new(g.outputs['Position'], b.inputs['Vector']); b.inputs['Scale'].default_value = 1; b.inputs['Brick Width'].default_value = 1.5; b.inputs['Row Height'].default_value = .78; b.inputs['Mortar Size'].default_value = .012
    for k, q in (('Color1', '#f2e8dc'), ('Color2', '#dccfc6'), ('Mortar', '#8a7468')): b.inputs[k].default_value = lin(q)
    v = m.ramp(m.noise(.9, 9, .72, dist=2.2), [(.42, 0.), (.50, .55), (.55, 0.)]); m.set('Base Color', m.mix(v, b.outputs['Color'], '#a89ca0')); m.rug(m.noise(1.1, 5), .10, .42); m.bump(b.outputs['Fac'], -.3, .012); o = mesh('solado', [(-14, -20, 0), (14, -20, 0), (14, y1, 0), (-14, y1, 0)], [(0, 1, 2, 3)], m, False); return o


def palacio_cerca(t, rn):
    """El Patio de los Leones mirando al templete: dos alas de arcos, el canal, la fuente y los faroles encendidos."""
    A.rapido(); N = Nazari(t); X = 4.15; E = 1.28; suelo_marmol(N, 13.)
    for q in (-1, 1):
        g = galeria(N, -6.4, 14, .9); g.rotation_euler.z = -q * math.pi / 2; g.location = (q * X, 3.05, 0); g.scale = (E,) * 3
    g = galeria(N, -4.05, 9, .9); g.location = (0, 10.6, 0); g.scale = (E,) * 3; antes = set(bpy.context.scene.collection.objects); pabellon(N, 0, 0); g = group('templete', [o for o in bpy.context.scene.collection.objects if o not in antes]); g.location = (0, 7.9, 0); g.scale = (E * 1.06,) * 3
    mirador(N, -7.1, 6.0, 3.2, 3.0, 0, 6.2, math.pi / 2); mirador(N, 7.1, 8.2, 2.8, 2.6, 0, 5.7, -math.pi / 2)
    ag = Mat('agua', '#12466e', .05, coat=1.); ag.set('Base Color', ag.ramp(ag.noise(1.6, 5, .6, stretch=(3, .7, 1)), [(.3, '#0c3560'), (.6, '#1c6a98'), (.8, '#4aa8c8')])); ag.bump(ag.noise(5, 5, .6, stretch=(2, 1, 1)), .35, .03); ho = pared('canal_h', '#a89084', '#5a463e')
    for x0, x1, y0, y1 in ((-.13, .13, -20, 2.0), (-.13, .13, 5.6, 8.6), (-3.6, -1.75, 3.72, 3.98), (1.75, 3.6, 3.72, 3.98)):
        box('canal', ((x0 + x1) / 2, (y0 + y1) / 2, .012), (x1 - x0 + .30, y1 - y0 + .30, .03), N.marmol, .008); box('hueco_c', ((x0 + x1) / 2, (y0 + y1) / 2, .02), (x1 - x0 + .04, y1 - y0 + .04, .022), ho, 0); mesh('agua_c', [(x0, y0, .035), (x1, y0, .035), (x1, y1, .035), (x0, y1, .035)], [(0, 1, 2, 3)], ag, False)
    for y in (-9.2, -4.6): lathe('pilon', [(.0, .03), (.40, .03), (.46, .05), (.46, .07), (.38, .06), (.0, .045)], N.marmol, 40, 0).location = (0, y, .02); q = lathe('agua_p', [(.0, .085), (.36, .08)], ag, 40, 0); q.location = (0, y, .02); [tube('surt', [(0, y, .08), (0, y, .34), (a * .09, y, .30), (a * .17, y, .10)], .014, ag, 3) for a in (-1, 1)]
    g = fuente_leones(N, 1.02); g.location = (0, 4.0, 0); luz((-.9, 1.6, .4), 24, '#ffc890', .3); luz((.9, 1.6, .4), 24, '#ffc890', .3); luz((0, 3.85, 1.75), 14, '#9ad0ff', .2)
    for x, y in ((-2.75, 7.3), (2.75, 7.3)): t.tree(x, y, 1.0, .46, True, True, 800)
    for y in (-7.2, -3.0, .6):
        for q in (-1, 1): farol_nazari(N, q * .78, y, .0, .95); luz((q * .78, y, .45), 7)
    for x, y in ((-2.9, .2), (2.95, 1.0), (-3.0, 5.0), (3.05, 5.6), (-3.05, -4.2), (3.1, -5.0)): link(t.pot, (x, y, 0), (0, 0, x), 2.2)
    pe = [Mat('petalo%d' % i, c, .5, sss=.2, ssss=.02) for i, c in enumerate(('#ff5a7a', '#ffd0dc', '#ffffff'))]
    for i in range(300):
        x, y = rn.gauss(0, 1.9), rn.uniform(-9, 7)
        if abs(x) < 3.4: ball('petalo_s', (x, y, .012), (.035, .024, .006), pe[i % 3], 1, (0, 0, rn.uniform(0, 6)))
    plaza.cielo_reflejado(*t.md['estrellado']); cierra()


def ventana_tibia():
    m = Mat('vidrio_tibio', '#ffb050', .5); m.set('Emission Color', '#ffa03c'); m.set('Emission Strength', 1.6); return m


def torre_roja(N, x, y, z, w, d, h, almenas=True, vanos=2, rot=0.):
    """Torre de tapial de la fortaleza, con almenas y ventanas de arco."""
    ta = N.tapial; P = [box('torre_t', (0, 0, h / 2), (w, d, h), ta, .05)]
    if almenas:
        for ex, n in ((w, max(2, int(w / .42))),):
            for i in range(n + 1):
                for yy in (-d / 2 + .08, d / 2 - .08): P.append(box('almena_t', (-w / 2 + .1 + i * (w - .2) / n, yy, h + .13), (.2, .16, .28), ta, .02, 2)); P.append(lathe('pico_t', [(.14, 0), (.0, .12)], ta, 4, 0, smooth=False)); P[-1].location = (-w / 2 + .1 + i * (w - .2) / n, yy, h + .27); P[-1].rotation_euler.z = math.pi / 4
    for i in range(vanos): xx = (i - (vanos - 1) / 2) * w / vanos * .8; P.append(plate('vano_t', A.arco_pts(xx, h * .52, h * .52 + .42, .15), .08, ventana_tibia() if (i + int(x * 3)) % 2 else N.oscuro, .01, 2, -d / 2 - .02)); P.append(A.dovelas(xx, h * .52 + .42, .18, -d / 2 - .05, N.yeso, .03, 12))
    g = group('torre_roja', P); g.location = (x, y, z); g.rotation_euler.z = rot; return g


def sierra_nevada(noche=True):
    """Sierra Nevada desde la ciudad: la mole redonda del Mulhacén, el tajo del Veleta y lomas azules por delante."""
    from scipy.interpolate import PchipInterpolator as Cu       # el perfil, de izquierda a derecha, como se ve desde la ciudad
    pf = Cu([-46, -34, -27, -22, -17, -13.5, -10.5, -7, -4, -1, 2.5, 5.5, 7.6, 9.2, 12, 16, 21, 28, 36, 46], [6, 8.2, 10.6, 12.2, 13.2, 14.6, 15.6, 16.6, 16.0, 14.9, 15.2, 16.3, 18.2, 16.0, 14.9, 14.6, 12.8, 11.2, 9, 6.5])
    def f(x, y):
        v = Vector((x * .16 + 7, y * .16, 2.2)); d = noise.noise(v) * 1.6; r = noise.fractal(Vector((x * .30, y * .30, 1.3)), 1., 2.1, 6); u = (y - 74) / (26 if y < 74 else 10); q = max(0, 1 - abs(u)); lomo = 1 - abs(noise.noise(Vector((x * .30 + d * .35, y * .055, 4.)))) * 2
        z = 1.42 * pf(x + d * .4) * q ** .80 + (lomo * 3.8 + 1.3 * r - 1.2) * q ** .4 * min(1, abs(u) * 3 + .10)
        return max(z, 1.6 + .5 * r + 4.6 * math.exp(-((y - 53) / 5) ** 2) * (.7 + .3 * math.sin(x * .21 + 1)))
    m = Mat('nevada_m', '#f4f8ff', .8); g = m.node('NewGeometry'); n = m.node('SeparateXYZ'); m.l.new(g.outputs['Normal'], n.inputs[0]); p = m.node('SeparateXYZ'); m.l.new(g.outputs['Position'], p.inputs[0]); alt = m.math('ADD', m.math('MULTIPLY', p.outputs[2], .05), m.math('MULTIPLY', m.math('SUBTRACT', m.noise(.5, 7, .68), .5), .30))
    roca = m.ramp(m.noise(.9, 7, .68), [(.3, '#4a5480'), (.7, '#8088b0')]); nieve = m.math('MULTIPLY', m.ramp(alt, [(.56, 0.), (.72, 1.)]), m.ramp(m.math('ADD', n.outputs[2], m.math('MULTIPLY', m.math('SUBTRACT', m.noise(1.5, 6), .5), .4)), [(.20, 0.), (.40, 1.)])); m.set('Base Color', m.mix(nieve, m.mix(m.ramp(alt, [(.28, 1.), (.46, 0.)]), roca, '#34507a'), '#fbfcff')); m.bump(m.noise(1.8, 9, .72), .7, .3); m.set('Emission Color', m.mix(nieve, '#000000', '#c8d8ff')); m.set('Emission Strength', .32)
    V, F = [], []; nx, ny = 300, 110
    for j in range(ny + 1):
        for i in range(nx + 1): x, y = -42 + 84 * i / nx, 42 + 42 * j / ny; V.append((x, y, f(x, y)))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1))
    return mesh('sierra_nevada', V, F, m)


def palacio_lejos(t, rn):
    """La fortaleza roja sobre su bosque, con sus torres iluminadas desde abajo, y Sierra Nevada detrás."""
    A.rapido(); N = Nazari(t); ta = N.tapial = Mat('tapial', '#c46a44', .9); ta.set('Base Color', ta.mix(ta.ramp(ta.noise(1.2, 7, .68), [(.35, 0.), (.7, .8)]), '#c87048', '#e8a070')); ta.mugre('#6a2c20', .3, .6); ta.bump(ta.noise(7, 7, .7), .5, .04)
    sierra_nevada(); H = lambda x, y: 1.4 + 1.9 * math.exp(-((y - 29) / 7) ** 2) + .8 * math.exp(-((x - 7) / 6) ** 2) + .25 * noise.noise(Vector((x * .4, y * .4, 0)))
    import escenas; escenas.monte(H, escenas.cesped(('#1c3a2c', '#2c5238', '#4a7048')), 42); ve = verde_cipres(); Y = 28.
    T = [(-13.5, 1.9, 1.7, 2.8, 2), (-10.6, 1.5, 1.5, 2.2, 1), (-6.9, 2.9, 2.6, 4.7, 3), (-3.4, 1.5, 1.4, 2.5, 1), (1.6, 1.5, 1.4, 2.7, 1), (4.4, 1.7, 1.6, 3.2, 2), (7.6, 2.5, 2.3, 4.6, 2), (10.6, 1.7, 1.6, 3.4, 1), (13.8, 1.8, 1.7, 2.7, 1)]
    for i, (x, w, d, h, n) in enumerate(T): torre_roja(N, x, Y + (i % 2) * .5, H(x, Y) - .3, w, d, h, True, n)
    for (x0, *_), (x1, *_) in zip(T, T[1:]):                 # lienzos de muralla y tejados del palacio
        c = (x0 + x1) / 2; z = min(H(x0, Y), H(x1, Y)) - .4; torre_roja(N, c, Y + .5, z, x1 - x0, .8, 1.75, True, 0)
        if -11 < c < 3: g = mirador(N, c, Y + 2.2, (x1 - x0) * .8, 2., 0, 2.8); g.location.z = z
    box('espadana_v', (7.6, Y + .3, H(7.6, Y) + 4.9), (.7, .3, 1.0), N.tapial, .03); plate('vano_v', A.arco_pts(7.6, H(7.6, Y) + 4.7, H(7.6, Y) + 5.05, .17), .36, N.oscuro, .01, 2, Y + .28); tube('asta_v', [(6.8, Y, H(7.6, Y) + 4.3), (6.8, Y, H(7.6, Y) + 6.4)], .03, t.iron, 3)
    ci = [junta(cipres(ve, t.wood, h, r, i)) for i, (h, r) in enumerate(((3., .34), (2.4, .30), (3.6, .36)))]; co = Mat('copa_b', '#24503a', .85); co.set('Base Color', rnd_ramp(co, [(.0, '#1c4030'), (.5, '#2f6242'), (1., '#567f4c')])); bo = ball('copa_b', (0, 0, -60), 1, co, 4); displace(bo, lambda v: .20 * noise.noise(v * 2.4) + .13 * noise.noise(v * 7.)); co.bump(co.noise(16, 6, .75), 1., .09)
    for i in range(420): x, y = rn.uniform(-18, 18), rn.uniform(16, Y - 1.6); k = rn.uniform(.35, .75); link(bo, (x, y, H(x, y) + k * .4), (0, 0, rn.uniform(0, 6)), (k, k, k * .9))
    for i in range(58): x = rn.uniform(-17, 17); y = rn.uniform(Y - 4.5, Y - 1.4) if i % 3 else Y + rn.uniform(3, 6); copia(ci[i % 3], (x, y, H(x, y) - .1), 0, rn.uniform(.6, .95))
    for x, w in ((-13, 170), (-7, 420), (-3, 180), (2, 200), (7.4, 420), (11, 200)): area((x, Y - 4.0, H(x, Y - 4) + .5), (x, Y, H(x, Y) + 2.6), 1.6, w, '#ff9a4a')


# ---------------------------------------------------------------- el carnaval
def careta(t, c, seed=0, tipo='payaso'):
    """Careta de cartón piedra de un metro. Payaso, sol o antifaz veneciano. Mira hacia -y."""
    b = cer('cara_%s%d' % (tipo, seed), '#ffeedd' if tipo == 'payaso' else '#ffc42e' if tipo == 'sol' else c); ro = cer('rojo_k', '#ee2038'); ne = cer('negro_k', '#241a30'); bl = cer('blanco_k', '#ffffff'); az = cer('azul_k', '#1f6ae0'); P = []
    if tipo == 'antifaz':
        C = [(0, .10), (.16, .26), (.42, .34), (.66, .30), (.74, .10), (.60, -.14), (.36, -.24), (.14, -.12), (0, -.04)]; o = [(a, z) for a, z in C] + [(-a, z) for a, z in C[1:-1][::-1]]; o = [tuple(q) for q in smooth_path(o + [o[0]], 90)[:-1]]
        ho = [[(q * .33 + math.cos(a) * .17, .07 + math.sin(a) * (.10 + .03 * math.cos(a) * q)) for a in np.linspace(0, TAU, 20, endpoint=False)] for q in (-1, 1)]; oro = Mat('oro_k', '#ffc43a', .25, metal=1.); P = [plate('antifaz', o, .09, b, .03, 3, 0, ho), tube('orla_k', [(a, -.05, z) for a, z in o[::3]], .022, oro, 3, None, True)] + [tube('orla_o', [(a, -.05, z) for a, z in h], .02, oro, 3, None, True) for h in ho]
        for i, a in enumerate(np.linspace(-.9, .9, 7)): P.append(tube('pluma', [(a * .25, .02, .2), (a * .5, .03, .75), (a * .95, .0, 1.12 - .25 * abs(a)), (a * 1.2, -.04, 1.02 - .3 * abs(a))], .075, cer('pl%d%s' % (i % 3, seed), ('#ff3a7a', '#24c0b0', '#ffc42e')[(i + seed) % 3]), 5, [.35, 1, .9, .1]))
        for q in (-1, 1): P.append(ball('gema', (q * .62, -.06, .14), .05, az, 2))
        return group('careta', P)
    P = [ball('cara', (0, 0, 0), (.62, .34, .70), b, 5)]
    for q in (-1, 1):
        P += [ball('ojo_b', (q * .22, -.27, .16), (.13, .07, .16), bl, 4), ball('pupila', (q * .20, -.33, .14), (.06, .03, .08), ne, 3), ball('moflete', (q * .36, -.24, -.14), (.14, .06, .12), ro if tipo == 'payaso' else cer('naranja_k', '#ff7a1a'), 3), tube('ceja', [(q * .10, -.30, .38), (q * .23, -.30, .48), (q * .38, -.24, .40)], .035, ne if tipo == 'sol' else az, 4, [.5, 1, .4])]
    P.append(ball('nariz', (0, -.40, -.02), .15 if tipo == 'payaso' else .09, ro if tipo == 'payaso' else b, 4)); P.append(tube('sonrisa', [(-.36, -.24, -.26), (-.2, -.30, -.42), (0, -.31, -.47), (.2, -.30, -.42), (.36, -.24, -.26)], .062, ro, 5, [.4, 1, 1.15, 1, .4])); P.append(tube('dientes', [(-.24, -.31, -.33), (0, -.36, -.42), (.24, -.31, -.33)], .034, bl, 4, [.5, 1.1, .5]))
    if tipo == 'payaso':
        pe = cer('pelo%d' % seed, c)
        for q in (-1, 1):
            for k, (x, z, r) in enumerate(((.62, .34, .24), (.76, .10, .26), (.70, -.16, .22), (.50, .54, .20))): P.append(ball('rizo', (q * x, .06, z), r, pe, 3))
        P += [lathe('bombin', [(.0, 0), (.46, 0), (.46, .05), (.26, .07), (.24, .34), (.0, .38)], cer('bombin%d' % seed, ('#1f6ae0', '#1fa862', '#8a34d0')[seed % 3]), 30, 0), lathe('cinta', [(.27, .08), (.27, .16), (.0, .16)], cer('cinta_k', '#ffd23f'), 30, 0)]; P[-1].location = P[-2].location = (.05, 0, .58); P[-1].rotation_euler.y = P[-2].rotation_euler.y = .16
        P += [plate('lazo_k', [(0, 0), (.38, .20), (.38, -.20)], .14, ro, .05, 3, -.12), plate('lazo_k', [(0, 0), (-.38, .20), (-.38, -.20)], .14, ro, .05, 3, -.12), ball('nudo', (0, -.16, 0), .10, cer('cinta_k', '#ffd23f'), 3)]; [setattr(o, 'location', o.location + Vector((0, 0, -.84))) for o in P[-3:]]
    else:
        for i, a in enumerate(np.linspace(0, TAU, 14, endpoint=False)): r = 1.12 if i % 2 else 1.0; P.append(tube('rayo', [(math.cos(a) * .52, .06, math.sin(a) * .58), (math.cos(a + .10) * .82, .04, math.sin(a + .10) * .86), (math.cos(a) * r, .02, math.sin(a) * r)], .11, cer('naranja_k', '#ff7a1a') if i % 2 else b, 5, [1, .8, .05]))
    return group('careta', P)


def cierro(t, x, z, y, h=1.15, w=.92):
    """El balcón acristalado y blanco de aquí, el cierro, con su tejadillo y su peana."""
    bl = t.paint['blanco']; P = [box('caja_c', (x, y - .20, z + h / 2), (w - .10, .32, h - .06), t.glass, 0), box('peana', (x, y - .22, z - .05), (w + .06, .50, .10), bl, .03, 3), box('peana2', (x, y - .14, z - .14), (w * .7, .30, .10), bl, .04, 3), box('tejadillo', (x, y - .22, z + h + .03), (w + .10, .54, .09), bl, .03, 3)]
    for i in range(5): P.append(box('mainel', (x + (i / 4 - .5) * (w - .04), y - .39, z + h / 2), (.045, .045, h), bl, .008, 2))
    for q in (0, .30, .62, 1): P.append(box('trav_c', (x, y - .39, z + .02 + q * (h - .04)), (w, .05, .05), bl, .008, 2))
    P.append(box('antepecho', (x, y - .37, z + .15), (w - .02, .04, .28), bl, .01, 2))
    for q in (-1, 1): P += [box('mainel_l', (x + q * w / 2, y - .20, z + h / 2), (.04, .04, h), bl, .008, 2), box('ante_l', (x + q * (w / 2 - .01), y - .20, z + .15), (.03, .36, .28), bl, .01, 2)]
    return P


def casa_marina(t, x, y, w, d, h, rot, color, sombra, cols=2, fl=2, torre=False, puerta=True, seed=0):
    """Casa del casco viejo: zócalo de piedra ostionera, cierros blancos, contraventanas, azotea y, a veces, su torre mirador."""
    m = pared('cal_' + color, color, sombra); bl = t.paint['blanco']; os_ = sillar('ostionera', ('#d8b888', '#c8a272', '#e6caa0'), '#8a6a48', .5, .26); alto = (h - .95) / fl; P = [box('cuerpo', (0, d / 2, h / 2), (w, d, h), m, .02), box('zocalo', (0, d / 2 - .02, .30), (w + .06, d, .60), os_, .02), box('cornisa', (0, d / 2 - .03, h), (w + .18, d + .14, .13), bl, .04, 3), box('faja', (0, -.01, .98), (w + .04, .06, .08), bl, .02, 3)]
    for q in (-1, 1): P.append(box('pilastra', (q * (w / 2 - .06), -.02, h / 2 + .3), (.13, .06, h - .7), bl, .015, 2))
    for i in range(int(w / .13)): P.append(lathe('balaustre', [(.0, 0), (.03, 0), (.045, .10), (.022, .24), (.0, .24)], bl, 8, 0)); P[-1].location = (-w / 2 + .08 + i * .13, -.02, h + .06)
    P.append(box('pretil', (0, -.02, h + .33), (w + .10, .13, .06), bl, .015, 2))
    for i in range(cols):
        xx = (i - (cols - 1) / 2) * w / cols
        for f in range(fl):
            z = 1.12 + f * alto
            if (i + f + seed) % 2 == 0: P += cierro(t, xx, z, 0, min(1.05, alto - .22), min(.95, w / cols - .25))
            else:
                hh = min(.98, alto - .28); P += [box('ventana', (xx, -.01, z + hh / 2), (.46, .05, hh), t.glass, 0), box('marco', (xx, -.03, z + hh / 2), (.04, .05, hh), bl, .006, 2), box('dintel', (xx, -.04, z + hh + .06), (.70, .09, .09), bl, .02, 3)] + reja(xx, -.22, z - .02, .78, .36, t.iron, 8) + [box('losa_b', (xx, -.13, z - .05), (.84, .26, .06), bl, .02, 3)]
                for q in (-1, 1): P.append(box('contra', (xx + q * .34, -.05, z + hh / 2), (.20, .05, hh), t.paint['verde'], .012, 2))
        if puerta and i == seed % cols: P += [plate('portal', A.arco_pts(xx, 0, .62, .27), .08, t.paint['verde'], .012, 2, -.04), A.dovelas(xx, .62, .30, -.06, bl, .045, 14)]
        else: P.append(box('ventana_b', (xx, -.03, .68), (.38, .05, .40), t.glass, 0)); P += reja(xx, -.10, .46, .44, .46, t.iron, 5)
    az_ = pared('azotea', '#d88a62', '#a85c40'); P.append(box('azotea', (0, d / 2, h + .07), (w - .16, d - .10, .05), az_, 0)); [P.append(box('pretil_a', (q * (w / 2), d / 2, h + .20), (.10, d, .30), bl, .015, 2)) for q in (-1, 1)]; P.append(box('pretil_a', (0, d, h + .20), (w + .1, .10, .30), bl, .015, 2))
    if seed % 2 and not torre:                                  # ropa tendida en la azotea
        P.append(tube('tendal', [(-w * .36, d * .5, h + .75), (0, d * .5, h + .66), (w * .36, d * .5, h + .75)], .014, t.iron, 2)); P += [tube('palo_t', [(q * w * .36, d * .5, h), (q * w * .36, d * .5, h + .78)], .025, t.wood, 3) for q in (-1, 1)] + [box('ropa', ((i - 1.5) * w * .17, d * .5, h + .50), (w * .13, .02, .34), t.lona[c_], 0) for i, c_ in enumerate(('blanco', 'rojo', 'azul', 'ocre'))]
    if torre:
        a, b = 1.05, h + 1.35; P += [box('torre_m', (-w * .18, d * .45, (h + b) / 2), (a, a, b - h), bl, .02), box('corn_t', (-w * .18, d * .45, b), (a + .14, a + .14, .09), m, .02), lathe('garita', [(.0, 0), (.24, 0), (.24, .46), (.29, .48), (.24, .60), (.12, .72), (.0, .76)], bl, 20, 0), box('vent_t', (-w * .18, d * .45 - a / 2, h + .80), (.36, .05, .54), t.glass, 0), box('marco_t', (-w * .18, d * .45 - a / 2 - .02, h + .80), (.04, .05, .54), bl, .005, 2)]; P[-3].location = (-w * .18, d * .45, b + .04)
    g = group('casa_marina', P); g.location = (x, y, 0); g.rotation_euler.z = rot; return g


def tablado(t, x, y, rot, k=1.):
    """El tablado de la chirigota: tarima, telón de rayas, bombo, caja, guitarra, micrófonos y bombillas."""
    ro, am, bl, az = (cer(n, c) for n, c in (('rojo_k', '#ee2038'), ('cinta_k', '#ffd23f'), ('blanco_k', '#ffffff'), ('azul_k', '#1f6ae0'))); P = [box('tarima', (0, 0, .27), (3.3, 1.7, .10), t.wood, .02), box('falda_t', (0, -.80, .13), (3.26, .05, .26), t.paint['azul'], .01)]; bo = t.wood
    for i in range(13): P.append(plate('pico_f', [(-.12, 0), (.12, 0), (0, -.17)], .03, (am, ro, bl)[i % 3], .006, 2, -.85)); P[-1].location.x = -1.5 + i * .25; P[-1].location.z = .30
    V, F = [], []; n = 96                                                                     # telón de pliegues
    for i in range(n + 1): u = i / n; V += [(-1.6 + 3.2 * u, .72 + .055 * math.sin(u * 62), .3), (-1.6 + 3.2 * u, .72 + .035 * math.sin(u * 62), 2.55)]; F += [(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 1)] if i else []
    te = mesh('telon', V, F, t.lona['vino']); te.data.materials.append(t.lona['ocre'].m); [setattr(f, 'material_index', (i // 8) % 2) for i, f in enumerate(te.data.polygons)]; P.append(te)
    for q in (-1, 1): P += [tube('mastil', [(q * 1.64, .72, .3), (q * 1.64, .72, 2.9)], .045, bl, 5), ball('pomo', (q * 1.64, .72, 2.95), .09, am, 3)]
    P.append(plate('cartel', [tuple(a) for a in smooth_path([(-1.64, 2.45), (-1.2, 2.62), (0, 3.05), (1.2, 2.62), (1.64, 2.45), (1.2, 2.36), (0, 2.50), (-1.2, 2.36), (-1.64, 2.45)], 60)[:-1]], .10, az, .03, 3, .62))
    for u in np.linspace(-1.35, 1.35, 13): P.append(link(t.blub, (u, .55, 2.98 - .20 * abs(u) ** 1.35), (0, 0, 0), .9))
    c = careta(t, '#ff8a1a', 0); c.location = (0, .52, 2.98); c.scale = (.52,) * 3; P.append(c)
    b = lathe('bombo', [(.0, 0), (.42, 0), (.44, .02), (.44, .44), (.42, .46), (.0, .46)], ro, 40, 0); b.rotation_euler.x = math.pi / 2; b.location = (-.85, .28, .80); P.append(b); q = lathe('parche', [(.0, 0), (.39, 0), (.39, .02), (.0, .03)], bl, 40, 0); q.rotation_euler.x = math.pi / 2; q.location = (-.85, -.18, .80); P.append(q)
    P += [tube('aro_b', [(-.85 + math.cos(a) * .435, yy, .80 + math.sin(a) * .435) for a in np.linspace(0, TAU, 30, endpoint=False)], .03, am, 4, None, True) for yy in (-.17, .27)] + [tube('tensor', [(-.85 + math.cos(a) * .45, -.17, .80 + math.sin(a) * .45), (-.85 + math.cos(a + .26) * .45, .05, .80 + math.sin(a + .26) * .45), (-.85 + math.cos(a) * .45, .27, .80 + math.sin(a) * .45)], .010, bl, 2) for a in np.linspace(0, TAU, 12, endpoint=False)]
    q = lathe('caja', [(.0, 0), (.24, 0), (.25, .02), (.25, .20), (.24, .22), (.0, .22)], az, 30, 0); q.location = (-.12, .05, .78); P.append(q); q = lathe('caja_p', [(.0, 0), (.225, 0), (.0, .012)], bl, 30, 0); q.location = (-.12, .05, 1.002); P.append(q); P += [tube('aro_c', [(-.12 + math.cos(a) * .25, .05 + math.sin(a) * .25, z) for a in np.linspace(0, TAU, 24, endpoint=False)], .018, am, 3, None, True) for z in (.79, .99)] + [tube('pata_c', [(-.12, .05, .80), (-.12 + a * .24, .05 + b * .2, .32)], .014, t.iron, 3) for a, b in ((-1, .4), (1, .4), (0, -1))] + [tube('baqueta', [(-.30 + i * .1, -.02, 1.03), (.04 + i * .1, .12, 1.05)], .012, t.wood, 3) for i in (0, 1)]
    gu = [tuple(a) for a in smooth_path([(0, .60), (.17, .55), (.20, .42), (.13, .30), (.22, .14), (.20, -.04), (0, -.12), (-.20, -.04), (-.22, .14), (-.13, .30), (-.20, .42), (-.17, .55), (0, .60)], 70)[:-1]]; ma = cer('caoba', '#d8842e'); G = [plate('caja_g', gu, .11, ma, .02, 3), lathe('boca_g', [(.0, 0), (.07, 0), (.0, .006)], cer('negro_k', '#241a30'), 24, 0), box('mastil_g', (0, -.07, .82), (.055, .03, .62), cer('caoba2', '#5a2c18'), .008), box('pala_g', (0, -.06, 1.17), (.10, .03, .15), cer('caoba2', '#5a2c18'), .012), box('puente_g', (0, -.07, .08), (.17, .02, .025), cer('caoba2', '#5a2c18'), .005)]; G[1].rotation_euler.x = math.pi / 2; G[1].location = (0, -.056, .35)
    G += [tube('cuerda_g', [((i - 2.5) * .008, -.09, .08), ((i - 2.5) * .007, -.09, 1.12)], .0022, bl, 1) for i in range(6)]; gg = group('guitarra', G); gg.location = (.62, .10, .46); gg.rotation_euler = (-.16, .10, 0); gg.scale = (1.15,) * 3; P.append(gg); P.append(tube('silla', [(.36, .34, .32), (.42, .30, .95), (.82, .30, .95), (.88, .34, .32)], .022, t.iron, 3))
    for a in (-.45, 1.15): P += [tube('pie_m', [(a, -.45, .32), (a, -.45, 1.42), (a + .06, -.36, 1.50)], .014, t.iron, 3), ball('micro', (a + .08, -.33, 1.53), (.045, .045, .06), t.iron, 3), lathe('base_m', [(.0, 0), (.13, 0), (.10, .03), (.0, .04)], t.iron, 20, 0)]; P[-1].location = (a, -.45, .32)
    g = group('tablado', P); g.location = (x, y, 0); g.rotation_euler.z = rot; g.scale = (k,) * 3; return g


def serpentina(p, largo, c, seed=0, r=.10):
    """Cinta de papel enroscada que cuelga."""
    V, F = [], []; n = int(largo * 34)
    for i in range(n + 1): u = i / n; a = u * largo * 6.2 + seed; q = r * (.5 + .7 * math.sin(u * 3 + seed) ** 2); x, y, z = p[0] + math.cos(a) * q + .12 * math.sin(u * 3 + seed), p[1] + math.sin(a) * q, p[2] - u * largo; V += [(x, y, z), (x, y, z - .055)]; F += [(i * 2 - 2, i * 2, i * 2 + 1, i * 2 - 1)] if i else []
    return mesh('serpentina', V, F, cer('serp' + c, c))


def balaustrada(t, x0, x1, y, piedra, h=.62):
    """Pretil de piedra del paseo, por tramos."""
    n = int((x1 - x0) / .19); bl = piedra; me = junta([lathe('bal', [(.0, 0), (.06, 0), (.06, .04), (.035, .08), (.075, .20), (.03, .36), (.055, .42), (.0, .42)], bl, 14, 0)]); box('base_b', ((x0 + x1) / 2, y, .06), (x1 - x0, .30, .12), bl, .02); box('pasam', ((x0 + x1) / 2, y, h - .04), (x1 - x0, .28, .10), bl, .03, 3)
    for i in range(n):
        if i % 11: copia(me, (x0 + (i + .5) * .19, y, .12))
        else: box('machon', (x0 + (i + .5) * .19, y, h / 2 + .02), (.26, .32, h + .04), bl, .02, 3); ball('bola_b', (x0 + (i + .5) * .19, y, h + .17), .13, bl, 3)


def carnaval_cerca(t, rn):
    """Una plaza del casco viejo abierta al mar: cierros blancos, caretas de luces de lado a lado, el tablado y el suelo lleno de papelillos."""
    A.rapido(); m = Mat('adoquin', rough=.7); plaza.losas(m, 2.9, ('#c8b49a', '#e2d0b4', '#f0e2c8', '#d6c0a2', '#bca688'), '#7a6650', .15, .8, None, t.md.get('humedad')); llano_(m, 9.45); pi = pared('piedra_b', '#f2e2c4', '#c09a6a'); balaustrada(t, -9, 9, 9.3, pi); cv = [('#ffe9a8', '#d8a848'), ('#ff9a8a', '#c85a50'), ('#a8dcf4', '#5a9ac0'), ('#fff6e6', '#d0b890'), ('#ffc4d4', '#d07a94'), ('#c0ecc4', '#6aa878')]
    for q, L in ((-1, ((-5.2, 3.2, 5.0, 0, 0), (-1.8, 3.0, 5.7, 1, 1), (1.6, 3.2, 4.7, 2, 0), (5.0, 3.0, 5.4, 3, 1))), (1, ((-4.6, 3.2, 5.5, 4, 0), (-1.2, 3.0, 4.8, 5, 0), (2.0, 2.8, 5.6, 0, 1), (5.2, 3.0, 4.7, 1, 0)))):
        for i, (y, w, h, c, to) in enumerate(L): casa_marina(t, q * (4.35 + .45 * (y > 4)), y + .8, w, 2.6, h, q * -math.pi / 2, *cv[c], 3 if w > 3.1 else 2, 3 if h > 5.2 else 2, bool(to), True, i + (q > 0))
    tablado(t, -2.15, 6.0, .32, .98)
    for x, y, r, c, ti, k, z in ((3.15, 6.9, -.30, '#8a34d0', 'antifaz', 1.25, .95), (3.15, 3.0, -.55, '#1fa862', 'payaso', .70, 1.12)):       # caretas gigantes en su peana
        g = careta(t, c, 2, ti); g.scale = (k,) * 3; g.rotation_euler.z = r; g.location = (x, y, z + .18); box('peana_k', (x, y + .15, z * .18), (1.3 * k, .8, z * .36), cer('azul_k', '#1f6ae0'), .05, 4, (0, 0, r)); tube('soporte', [(x, y + .2, .2), (x, y + .2, z)], .06, t.iron, 4)
    for y, z in ((.6, 5.05), (-3.6, 4.7)):                                                    # arcos de luces con caras, de fachada a fachada
        a, b = -4.3, 4.3
        for dz, sg in ((.0, .40), (.75, .10)): t.bunting((a, y, z + dz), (b, y, z + dz), sg, 46, True)
        for i in range(24): u = i / 23; xx = a + (b - a) * u; zz = z - .40 * math.sin(math.pi * u); z2 = z + .75 - .10 * math.sin(math.pi * u); tube('celosia_l', [(xx, y, zz), (xx + (.18 if i % 2 else -.18), y, z2)], .010, t.iron, 1)
        for c, sd, x in (('#ff8a1a', 0, -2.55), ('#1f9ae0', 1, 2.55)) if y > 0 else (): g = careta(t, c, sd); g.location = (x, y - .16, z + .0); g.scale = (.72,) * 3
        for x in (-1.15, 0, 1.15):
            for k in (.20, .33): [link(t.blub, (x + math.cos(a_) * k, y - .06, z + .10 + math.sin(a_) * k), (0, 0, 0), .8) for a_ in np.linspace(0, TAU, 14, endpoint=False)]
            ball('boton_l', (x, y - .04, z + .10), .11, cer('cinta_k', '#ffd23f'), 3)
    cs = ('#ff2a5a', '#ffd23f', '#1f8af0', '#2ac070', '#ff7ab8', '#ffffff')
    for i in range(34): x = rn.uniform(-4.0, 4.0); y = rn.choice((.55, .65)); u = (x + 4.3) / 8.6; serpentina((x, y, 5.05 - .40 * math.sin(math.pi * u)), rn.uniform(.25, .95) * (1 if abs(x) > 1.4 else .5), cs[i % 6], i, .07)
    A.farola_fernandina(t, 1.9, 9.0, 1.05); A.farola_fernandina(t, -4.0, 9.0, 1.05)
    plaza.confetti(4200, ((-4.2, 4.2), (-10.5, 9)))
    for i in range(26):                                                                       # serpentinas caídas, a medio desenrollar
        x, y, a = rn.uniform(-3.4, 3.4), rn.uniform(-9.5, 6), rn.uniform(0, 6); V, F = [], []
        for j in range(60): u = j / 59; X = x + math.cos(a) * u * .9 + .05 * math.cos(u * 34 + i); Y = y + math.sin(a) * u * .9 + .05 * math.sin(u * 34 + i); V += [(X, Y, .012), (X + .02, Y, .012 + .028)]; F += [(j * 2 - 2, j * 2, j * 2 + 1, j * 2 - 1)] if j else []
        mesh('serp_s', V, F, cer('serp' + cs[i % 6], cs[i % 6]))
    for x, y, r in ((-.95, 3.9, .4), (1.55, -1.2, -.7)): g = careta(t, '#ff3a7a', 1 + (x > 0), 'antifaz'); g.scale = (.36,) * 3; g.rotation_euler = (-1.2, 0, r); g.location = (x, y, .10)
    cierra()


def llano_(m, y1): return mesh('llano', [(-40, -20, 0), (40, -20, 0), (40, y1, 0), (-40, y1, 0)], [(0, 1, 2, 3)], m, False)


def import_palmera(t, x, y, seed):
    import escenas; g = escenas.palmera(t, seed + 3); g.location = (x, y, 0); g.scale = (1.15,) * 3; g.rotation_euler.z = seed * 1.4; return g


def catedral_mar(t):
    """La catedral de la cúpula dorada: dos torres redondas de piedra clara, cuerpo tostado y tambor blanco, a la orilla."""
    pi = sillar('piedra_cat', ('#c89a68', '#d8b080', '#b88858'), '#7a5638', .7, .34); cl = pared('piedra_cl', '#fff4e0', '#d8bc90'); bl = t.paint['blanco']; os_ = Mat('dentro_c', '#4a3428', .9); oro = Mat('cupula', '#ffb81e', .20, coat=1., coatr=.05)
    b = oro.node('TexBrick'); g_ = oro.node('NewGeometry'); s_ = oro.node('SeparateXYZ'); oro.l.new(oro.coord('Object'), s_.inputs[0]); at = oro.math('ARCTAN2', s_.outputs[1], s_.outputs[0]); c_ = oro.node('CombineXYZ'); oro.l.new(oro.math('MULTIPLY', at, 6.), c_.inputs[0]); oro.l.new(oro.math('MULTIPLY', s_.outputs[2], 5.), c_.inputs[1]); oro.l.new(c_.outputs[0], b.inputs['Vector']); b.inputs['Scale'].default_value = 1; b.inputs['Brick Width'].default_value = .5; b.inputs['Row Height'].default_value = .5; b.inputs['Mortar Size'].default_value = .02
    for k, q in (('Color1', '#ffc42a'), ('Color2', '#f0980e'), ('Mortar', '#b86a08')): b.inputs[k].default_value = lin(q)
    oro.set('Base Color', b.outputs['Color']); oro.bump(b.outputs['Fac'], -.4, .03)
    P = [box('nave', (0, 1.6, 1.7), (6.6, 4.4, 3.4), pi, .05), box('corn_n', (0, 1.6, 3.42), (6.9, 4.7, .16), cl, .04), box('nave2', (0, 1.9, 3.9), (4.2, 3.6, 1.0), pi, .05), box('corn_n2', (0, 1.9, 4.42), (4.4, 3.8, .13), cl, .04)]
    for q in (-1, 1): P.append(lathe('capilla', [(1.05, 0), (1.05, 2.3), (1.15, 2.36), (1.15, 2.48), (.9, 2.55), (.75, 2.86), (.4, 3.1), (.0, 3.18)], pi, 24, 0, smooth=False)); P[-1].location = (q * 2.7, -.4, 0)
    # fachada: curva, con el gran arco y sus columnas
    P += [plate('portada', [(-1.5, 0), (1.5, 0), (1.5, 4.3), (.9, 4.75), (0, 4.95), (-.9, 4.75), (-1.5, 4.3)], .5, cl, .04, 3, -.75), plate('nicho', A.arco_pts(0, 0, 2.9, .72), .1, pi, .02, 2, -1.03), plate('puerta_c', A.arco_pts(0, 0, 1.3, .42), .1, t.paint['verde'], .02, 2, -1.10), A.dovelas(0, 2.9, .78, -1.06, cl, .07), ball('rosa_c', (0, -1.06, 2.75), (.26, .06, .26), os_, 3)]
    for q in (-1.32, -1.02, 1.02, 1.32): P.append(lathe('col_c', [(.14, 0), (.14, .2), (.10, .28), (.09, 3.5), (.15, 3.68), (.0, 3.7)], cl, 14, 0)); P[-1].location = (q, -1.12, 0)
    for q in (-1, 1):                                                                        # torres
        T = [lathe('fuste_t', [(.98, 0), (.98, 3.6), (1.08, 3.66), (1.08, 3.84), (.90, 3.9), (.90, 4.2)], pi, 8, 0, smooth=False), lathe('cuerpo_t', [(.72, 4.2), (.72, 6.15), (.0, 6.15)], cl, 8, 0, smooth=False), lathe('corn_t', [(.74, 6.0), (.98, 6.12), (.98, 6.28), (.74, 6.34), (.0, 6.34)], cl, 24, 0), lathe('cuerpo_t2', [(.60, 6.3), (.60, 7.2), (.80, 7.28), (.80, 7.40), (.56, 7.44)], cl, 24, 0), lathe('cupulin', [(.60, 7.42), (.58, 7.75), (.44, 8.05), (.22, 8.24), (.0, 8.3)], bl, 24, 0), lathe('linterna', [(.15, 8.2), (.15, 8.55), (.20, 8.58), (.11, 8.74), (.0, 8.95)], cl, 12, 0)]
        for a in np.linspace(0, TAU, 8, endpoint=False):
            o = plate('hueco_t', A.arco_pts(0, 4.55, 5.45, .17), .06, os_, .01, 2, -.70); o.rotation_euler.z = a; o.location = (math.sin(a) * .70, -math.cos(a) * .70, 0); T.append(o); o = lathe('col_t', [(.09, 4.2), (.065, 4.35), (.06, 5.85), (.10, 6.0), (.0, 6.0)], cl, 10, 0); o.location = (math.sin(a + .39) * .82, -math.cos(a + .39) * .82, 0); T.append(o)
            if a in (0,) or a < 6: o = plate('hueco_t2', A.arco_pts(0, 6.5, 6.9, .10), .05, os_, .008, 2); o.rotation_euler.z = a; o.location = (math.sin(a) * .60, -math.cos(a) * .60, 0); T.append(o)
        g = group('torre_c', T); g.location = (q * 2.35, -.75, 0); P.append(g)
    # tambor y cúpula
    K = [lathe('tambor', [(1.72, 4.3), (1.72, 4.6), (1.50, 4.66), (1.50, 6.05), (1.76, 6.14), (1.76, 6.30), (1.54, 6.36)], bl, 48, 0), lathe('media_naranja', [(1.56 * math.cos(a), 6.34 + 1.72 * math.sin(a)) for a in np.linspace(0, 1.45, 24)], oro, 64, 0), lathe('linterna', [(.30, 8.0), (.30, 8.12), (.22, 8.16), (.22, 8.6), (.32, 8.66), (.26, 8.82), (.10, 9.0), (.0, 9.06)], bl, 16, 0), ball('bola_c', (0, 0, 9.12), .09, oro, 3), tube('cruz', [(0, 0, 9.1), (0, 0, 9.6)], .025, t.iron, 3), tube('cruz', [(-.14, 0, 9.42), (.14, 0, 9.42)], .025, t.iron, 3)]
    for a in np.linspace(0, TAU, 16, endpoint=False): K.append(tube('nervio', [(math.sin(a) * 1.57 * math.cos(u), -math.cos(a) * 1.57 * math.cos(u), 6.34 + 1.73 * math.sin(u)) for u in np.linspace(0, 1.45, 10)], .035, oro, 3)); o = lathe('col_k', [(.10, 4.66), (.075, 4.8), (.07, 5.9), (.11, 6.05), (.0, 6.05)], bl, 10, 0); o.location = (math.sin(a) * 1.58, -math.cos(a) * 1.58, 0); K.append(o)
    for a in np.linspace(0, TAU, 16, endpoint=False) + TAU / 32: o = plate('vent_k', A.arco_pts(0, 4.85, 5.5, .13), .05, t.glass, .008, 2); o.rotation_euler.z = a; o.location = (math.sin(a) * 1.51, -math.cos(a) * 1.51, 0); K.append(o)
    g = group('cupula_o', K); g.location = (0, 2.6, 0); P.append(g); return group('catedral', P)


def carnaval_lejos(t, rn):
    """El paseo frente al mar: el murallón, los bloques del rompeolas, las casas de colores y la catedral de la cúpula dorada."""
    A.rapido(); import escenas; escenas.mar(); Y = 27.; mu = sillar('murallon', ('#d8c09a', '#c8a880', '#e8d4b0'), '#8a7050', .9, .42); X = 5.0
    V = [(-60, Y - 5.0), (X - 4, Y - 5.0), (X - 1, Y - 4.4), (X + 1.2, Y - 2.5), (X + 2, Y + 1), (X + 1.4, Y + 8), (-60, Y + 12)]; n = len(V); mesh('tierra', [(a, b, -.5) for a, b in V] + [(a, b, 1.05) for a, b in V], [tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], mu, False); cl = pared('piedra_b', '#f2e2c4', '#c09a6a')
    C = [Vector((a, b, 1.05)) for a, b in V[:-1]]; pt = [C[0].lerp(C[1], .4)] + C[1:]; tube('pretil_m', [p + Vector((0, .1, .16)) for p in pt], .16, cl, 3)
    blq = [box('bloque', (0, 0, -60), (1.0, .8, .7), pared('hormigon', '#b8a890', '#6a5a4c'), .07, 3)]                                                    # el rompeolas
    for i in range(210):
        u = rn.random(); p = Vector((-19, Y - 5, 0)).lerp(Vector((X - 4, Y - 5, 0)), u * 1.3) if u < .77 else pt[1].lerp(pt[3], (u - .77) / .23); o = D.objects.new('bloque', blq[0].data); bpy.context.scene.collection.objects.link(o); k = rn.uniform(.55, 1.05); o.location = (p.x + (rn.uniform(.2, 1.4) if u >= .77 else 0), p.y - abs(rn.gauss(0, 1.0)) - .1, rn.uniform(-.1, .45)); o.scale = (k * 1.0, k * .8, k * .7); o.rotation_euler = (rn.uniform(-.5, .5), rn.uniform(-.5, .5), rn.uniform(0, 6))
    es = Mat('espuma', '#f8fffc', .6)
    for i in range(3): tube('ola_r', [(x, Y - 6.8 - i * .5 + .22 * math.sin(x * 1.1 + i * 2) + .12 * math.sin(x * 2.9), .06) for x in np.linspace(-20, X - 2.2 + i * .3, 120)], .07 - i * .015, es, 3)
    c = catedral_mar(t); c.location = (-3.1, Y + .6, 1.0); c.rotation_euler.z = -.10
    pon = A.caserio(t, rn, 9, ('blanco', 'ocre', 'azul', 'rojo'), (None, 'verde')); cv = [('#ffe08a', '#c89a40'), ('#ff9a8a', '#c85a50'), ('#9ad4f0', '#4a8ab0'), ('#fff6e6', '#d0b890'), ('#ffb8cc', '#c87a90'), ('#b8e8bc', '#5a9a68')]; M = []
    for i in range(6): g = casa_marina(t, 0, 0, 1.9 + .3 * (i % 2), 1.8, 2.7 + .5 * (i % 3), 0, *cv[i], 2, 2, i % 3 == 1, False, i); M.append((fundir(g), 1.9 + .3 * (i % 2)))
    def fila(x0, x1, y, k, s0):
        x, i = x0, s0
        while x < x1: me, w = M[i % 6]; copia(me, (x + w * k / 2, y, 1.0), 0, (k, k, k * rn.uniform(.85, 1.2))); x += w * k * .99; i += rn.choice((1, 2, 5))
    fila(-23, -7.2, Y - 1.6, 1.0, 0); fila(1.5, 4.4, Y - .6, .95, 3); fila(-25, -6.5, Y + 3.2, 1.35, 2); fila(1.0, 4.8, Y + 3.6, 1.2, 1)
    for x in np.arange(-18, X - 2, 2.6): g = A.farola_fernandina(t, x, Y - 4.4, .8); g.location.z = 1.05
    for i, x in enumerate((-18.5, -13, -8.2, 2.0, 4.1)): g = import_palmera(t, x, Y - 3.6, i); g.location.z = 1.0; g.scale = (.72,) * 3
    for x, y, col, k, r in ((6.9, 29., 'rojo', 1.25, 1.0), (13.5, 42., 'azul', 1.4, -1.), (2.3, 17.5, 'ocre', .85, -.9)): import vida; g = escenas.sitio(mapa.barca(t, col, True), x, y, k, r); vida.movil('corte', g, (0, 0, .3), 1, 0, m='barca')
    cierra()


# ---------------------------------------------------------------- las hogueras
def torres_serranos(t):
    """La puerta gótica: dos torres poligonales, con su galería de matacanes y almenas, y el paño central calado con tracería."""
    pi = sillar('serranos', ('#d0a878', '#c09668', '#e0bc90'), '#7a5a40', .46, .22, bump=.7); cl = pared('serr_cl', '#e8c89a', '#a07a50'); os_ = Mat('dentro_s', '#3a2438', .9); P = []; n = 8; F0 = math.pi / 8
    def alm(r, z, m_, k):
        for i in range(n):
            a0, a1 = F0 + i * TAU / n, F0 + (i + 1) * TAU / n; p, q = Vector((math.sin(a0) * r, -math.cos(a0) * r, z)), Vector((math.sin(a1) * r, -math.cos(a1) * r, z))
            for j in range(k): c = p.lerp(q, (j + .5) / k); yield box('almena_s', (c.x, c.y, z + .17), ((q - p).length / k * .58, .14, .34), m_, .02, 2, (0, 0, (a0 + a1) / 2))
    for s in (-1, 1):
        T = [lathe('basa_s', [(1.50, 0), (1.44, .35), (1.30, .55), (1.26, 3.9), (1.28, 3.95)], pi, n, 0, smooth=False), lathe('ment', [(1.28, 3.9), (1.50, 4.25), (1.50, 4.72), (1.40, 4.72), (1.40, 4.5), (.0, 4.5)], pi, n, 0, smooth=False), lathe('alto_s', [(.98, 4.5), (.96, 6.1), (1.06, 6.2), (1.06, 6.32), (.0, 6.32)], pi, n, 0, smooth=False), lathe('faja_s', [(1.31, 2.05), (1.34, 2.09), (1.34, 2.17), (1.29, 2.20)], cl, n, 0, smooth=False)]
        for o in T: o.rotation_euler.z = F0 - math.pi / 2 + math.pi / 8 * 0
        T += list(alm(1.45, 4.70, pi, 3)) + list(alm(1.0, 6.30, pi, 2))
        for i in range(n):
            a = F0 + (i + .5) * TAU / n
            for j in np.linspace(-.42, .42, 5): c = Vector((math.sin(a) * 1.28 + math.cos(a) * j, -math.cos(a) * 1.28 + math.sin(a) * j, 4.05)); T.append(box('canec_s', c, (.10, .26, .26), cl, .03, 2, (0, 0, a)))
        for z, r, y in ((2.7, .13, -1.20), (5.3, .15, -.92)): T.append(plate('saetera', A.arco_pts(0, z, z + .42, r), .06, ventana_tibia() if z > 5 else os_, .01, 2, y - .02)); T.append(A.dovelas(0, z + .42, r + .04, y - .05, cl, .04, 12))
        g = group('torre_s', T); g.location = (s * 2.05, 0, 0); P.append(g)
    P += [box('pano', (0, .35, 2.45), (2.2, 1.4, 4.9), pi, .02), plate('arco_s', A.arco_pts(0, 0, 1.25, .62), .12, os_, .01, 2, -.38), A.dovelas(0, 1.25, .74, -.40, cl, .12, 24), box('imposta', (0, -.38, 2.22), (2.1, .12, .10), cl, .02)]
    for q in (-1, 1): P.append(box('hoja_s', (q * .31, -.33, .85), (.56, .06, 1.7), t.wood, .02))
    for i in range(6):                                                                       # tracería: arquillos ciegos y rosetas
        x = -.85 + i * .34; P.append(tube('traza', [(x - .14, -.38, 2.35), (x - .14, -.38, 3.1), (x - .08, -.38, 3.35), (x, -.38, 3.5), (x + .08, -.38, 3.35), (x + .14, -.38, 3.1), (x + .14, -.38, 2.35)], .028, cl, 3)); P.append(tube('roseta', [(x + math.cos(a) * .08, -.38, 3.68 + math.sin(a) * .08) for a in np.linspace(0, TAU, 12, endpoint=False)], .022, cl, 3, None, True)); P.append(tube('tril', [(x, -.38, 2.35), (x, -.38, 3.1)], .016, cl, 2))
    P.append(box('imposta2', (0, -.38, 3.86), (2.1, .14, .10), cl, .02)); P += [box('almena_p', (x, -.32, 5.05), (.26, .18, .36), pi, .02, 2) for x in np.linspace(-.85, .85, 5)] + [box('canec_p', (x, -.42, 4.62), (.10, .24, .22), cl, .03, 2) for x in np.linspace(-.9, .9, 8)] + [box('vuelo_p', (0, -.40, 4.78), (2.1, .30, .14), pi, .02)]
    for s in (-1, 1): P.append(tube('asta_s', [(s * 2.05, 0, 6.3), (s * 2.05, 0, 7.7)], .035, t.iron, 3))
    return group('serranos', P)


def fallera(t):
    """La reina de la falla: moño y rodetes con peinetas doradas, manteleta de encaje y falda de seda floreada."""
    pi = cer('carne_f', '#ffc8a4'); pe = cer('pelo_f', '#4a2418'); oro = Mat('oro_k', '#ffc43a', .22, metal=1.); bl = cer('blanco_k', '#ffffff'); ne = cer('negro_k', '#241a30'); ro = cer('rojo_k', '#ee2038'); se = Mat('seda', '#1fb0b8', .22, coat=.8, coatr=.06)
    v = se.node('TexVoronoi'); v.inputs['Scale'].default_value = 3.1; se.l.new(se.coord('Object'), v.inputs['Vector']); fl = se.ramp(v.outputs['Distance'], [(.20, 1.), (.25, 0.)]); co = se.ramp(v.outputs['Distance'], [(.07, '#ffd23f'), (.10, '#ff4a7a'), (.19, '#ffb0c4')]); se.set('Base Color', se.mix(fl, se.mix(se.ramp(se.noise(5, 5), [(.45, 0.), (.55, .5)]), '#12909c', '#3ccac0'), co))
    P = [lathe('falda_f', [(.0, 0), (1.12, 0), (1.18, .06), (1.10, .35), (.92, .78), (.62, 1.18), (.34, 1.42), (.24, 1.50)], se, 48, 60, lambda a, v, r, z: (r * (1 + .035 * math.sin(a * 14) * max(0, 1 - z / 1.4)), z)), tube('orla_f', [(math.cos(a) * (1.17 + .035 * math.sin(a * 14)), math.sin(a) * (1.17 + .035 * math.sin(a * 14)), .10) for a in np.linspace(0, TAU, 90, endpoint=False)], .045, oro, 4, None, True), plate('delantal', [tuple(q) for q in smooth_path([(-.16, 1.44), (.16, 1.44), (.42, .9), (.52, .42), (.28, .28), (0, .24), (-.28, .28), (-.52, .42), (-.42, .9), (-.16, 1.44)], 50)[:-1]], .05, bl, .012, 2)]
    P[-1].rotation_euler.x = math.pi / 2 - .62; P[-1].location = (0, -1.16, .02); P[-1].hide_render = True
    P += [lathe('torso', [(.0, 1.44), (.235, 1.46), (.25, 1.62), (.33, 1.86), (.31, 2.02), (.15, 2.12), (.10, 2.20), (.0, 2.2)], se, 32, 0), lathe('manteleta', [(.35, 1.80), (.37, 1.84), (.34, 2.02), (.17, 2.13), (.15, 2.12)], bl, 32, 0), tube('encaje', [(math.cos(a) * .36, math.sin(a) * .34, 1.82 + .02 * math.cos(a * 20)) for a in np.linspace(0, TAU, 60, endpoint=False)], .025, oro, 3, None, True), lathe('cuello', [(.10, 2.08), (.095, 2.3), (.0, 2.3)], pi, 20, 0)]
    P += [ball('cabeza', (0, 0, 2.62), (.40, .37, .42), pi, 5), ball('melena', (0, .07, 2.72), (.425, .37, .41), pe, 5), ball('mono', (0, .36, 2.86), .24, pe, 4), ball('nariz_f', (0, -.385, 2.58), (.045, .05, .045), pi, 3), tube('boca_f', [(-.11, -.345, 2.45), (0, -.375, 2.41), (.11, -.345, 2.45)], .028, ro, 4, [.4, 1.3, .4])]
    for q in (-1, 1):
        P += [ball('ojo_f', (q * .15, -.335, 2.66), (.075, .04, .095), bl, 3), ball('iris', (q * .145, -.365, 2.65), (.045, .025, .06), ne, 3), ball('brillo', (q * .125, -.388, 2.68), .014, bl, 2), tube('ceja_f', [(q * .07, -.355, 2.80), (q * .16, -.345, 2.835), (q * .25, -.29, 2.79)], .016, pe, 3), ball('mof_f', (q * .25, -.285, 2.52), (.075, .03, .06), cer('rosa_f', '#ff8a8a'), 3)]
        P += [tube('rodete', [(q * (.44 + .02 * k), .02 + math.cos(a) * r, 2.66 + math.sin(a) * r) for k, (a, r) in enumerate(zip(np.linspace(0, TAU * 2.6, 34), np.linspace(.02, .17, 34)))][::1] and [(q * (.46 - .03 * u), .02 + math.cos(u * TAU * 2.6) * (.02 + .15 * u), 2.66 + math.sin(u * TAU * 2.6) * (.02 + .15 * u)) for u in np.linspace(0, 1, 34)], .036, pe, 4), lathe('peineta_l', [(.0, 0), (.13, 0), (.15, .02), (.0, .05)], oro, 20, 0), tube('pendiente', [(q * .40, -.05, 2.50), (q * .42, -.07, 2.36)], .030, oro, 3), ball('perla', (q * .42, -.07, 2.32), .04, bl, 3), tube('brazo', [(q * .30, 0, 1.98), (q * .50, -.10, 1.72), (q * .40, -.38, 1.62)], .085, se, 6, [1.15, 1.25, .8]), ball('mano', (q * .38, -.42, 1.62), .075, pi, 3)]; P[-5].rotation_euler.y = q * math.pi / 2; P[-5].location = (q * .47, .02, 2.66)
    R_ = [(-.30, 0), (.30, 0), (.40, .28), (.24, .42), (0, .50), (-.24, .42), (-.40, .28)]; o = plate('peineta', [tuple(q) for q in smooth_path(R_ + [R_[0]], 40)[:-1]], .05, oro, .015, 3, .20, [[(x + math.cos(a) * .045, .24 + .06 * (abs(x) < .1) + math.sin(a) * .07) for a in np.linspace(0, TAU, 12, endpoint=False)] for x in (-.22, -.08, .08, .22)]); o.location.z = 2.98; P.append(o)
    for i in range(9):                                                                       # abanico
        a = math.radians(20 + i * 17.5); P.append(plate('varilla_a', [(0, 0), (math.cos(a - .15) * .52, math.sin(a - .15) * .52), (math.cos(a) * .55, math.sin(a) * .55), (math.cos(a + .15) * .52, math.sin(a + .15) * .52)], .02, (ro, cer('cinta_k', '#ffd23f'))[i % 2], .004, 1, -.50 - .006 * i)); P[-1].location.z = 1.60; P[-1].location.x = .30
    P.append(tube('banda', [(-.27, -.16, 2.02), (-.06, -.33, 1.80), (.20, -.27, 1.55)], .055, ro, 4, [1, 1.1, 1])); return group('fallera', P)


def llama_f(c, h, seed, r=.3):
    """Lengua de cartón piedra que se riza en la punta."""
    s = 1 if seed % 2 else -1; return tube('llama_f', [(0, 0, 0), (s * .16 * h, 0, h * .3), (-s * .02 * h, 0, h * .62), (s * .16 * h, 0, h * .92), (s * .34 * h, 0, h * .96), (s * .36 * h, 0, h * .80), (s * .25 * h, 0, h * .78)], r, c, 8, [1.1, 1.25, .95, .6, .42, .26, .10])


def ninot(t, tipo):
    """Los muñecos del pie de la falla."""
    ne = cer('negro_k', '#241a30'); bl = cer('blanco_k', '#ffffff'); ro = cer('rojo_k', '#ee2038'); P = []
    def cara(x, y, z, k=1.):
        for q in (-1, 1): P.extend([ball('ojo_n', (x + q * .13 * k, y, z), (.075 * k, .04 * k, .10 * k), bl, 3), ball('pup_n', (x + q * .115 * k, y - .035 * k, z - .01), (.038 * k, .02 * k, .055 * k), ne, 3)])
        P.append(tube('boca_n', [(x - .15 * k, y, z - .17 * k), (x, y - .04 * k, z - .25 * k), (x + .15 * k, y, z - .17 * k)], .028 * k, ro, 4, [.5, 1.2, .5]))
    if tipo == 'naranja':
        P += [ball('cuerpo_n', (0, 0, .68), .46, cer('naranja_n', '#ff8a14'), 5), tube('rabito', [(0, 0, 1.12), (.03, 0, 1.24)], .035, t.wood, 4)] + [plate('hojita_n', [tuple(q) for q in smooth_path([(0, 0), (.16, .10), (.34, .02), (.16, -.08), (0, 0)], 24)[:-1]], .03, cer('verde_n', '#2aa84a'), .008, 2, -.02)]; P[-1].location.z = 1.18; cara(0, -.43, .78)
        for q in (-1, 1): P += [tube('br_n', [(q * .42, -.05, .70), (q * .66, -.12, .82), (q * .72, -.14, 1.06)], .045, cer('naranja_n', '#ff8a14'), 4), ball('gu_n', (q * .72, -.14, 1.12), .10, bl, 3), tube('pi_n', [(q * .16, 0, .28), (q * .18, -.02, .08)], .055, cer('naranja_n', '#ff8a14'), 4), ball('za_n', (q * .19, -.09, .06), (.12, .18, .08), ro, 3)]
    elif tipo == 'petardo':
        P += [lathe('cil_n', [(.0, .22), (.30, .22), (.30, 1.20), (.0, 1.20)], ro, 32, 0), lathe('ban_n', [(.31, .28), (.31, .40), (.0, .40)], cer('cinta_k', '#ffd23f'), 32, 0), lathe('ban_n', [(.31, 1.04), (.31, 1.15), (.0, 1.15)], cer('cinta_k', '#ffd23f'), 32, 0), tube('mecha', [(0, 0, 1.2), (.06, 0, 1.42), (.22, 0, 1.52)], .022, bl, 3), ball('chispa', (.24, 0, 1.54), .07, t.bulb, 2)]; cara(0, -.30, .86, .9)
        for a in np.linspace(0, TAU, 9, endpoint=False): P.append(tube('rayito', [(.24, 0, 1.54), (.24 + math.cos(a) * .19, 0, 1.54 + math.sin(a) * .19)], .012, t.bulb, 2))
        for q in (-1, 1): P += [tube('br_n', [(q * .28, -.05, .72), (q * .52, -.10, .62), (q * .60, -.14, .86)], .04, ne, 4), ball('gu_n', (q * .61, -.14, .92), .09, bl, 3), tube('pi_n', [(q * .12, 0, .24), (q * .14, -.02, .06)], .05, ne, 4), ball('za_n', (q * .15, -.09, .06), (.11, .17, .08), cer('azul_k', '#1f6ae0'), 3)]
    else:
        g = cer('gato_n', '#8a5ae0'); P += [lathe('cu_n', [(.0, 0), (.36, 0), (.40, .16), (.30, .55), (.18, .82), (.0, .84)], g, 32, 0), ball('ca_n', (0, -.03, 1.08), (.38, .33, .32), g, 4), ball('pa_n', (0, -.24, .34), (.22, .16, .28), bl, 3)] + [mesh('or_n', [(q * .10, -.03, 1.30), (q * .36, -.03, 1.16), (q * .34, -.03, 1.56), (q * .22, .10, 1.28)], [(0, 1, 2), (0, 2, 3), (1, 3, 2)], g, False) for q in (-1, 1)] + [tube('trompeta', [(0, -.36, .98), (0, -.80, 1.02)], .035, Mat('oro_k', '#ffc43a', .25, metal=1.), 5, [1, 1.2]), tube('campana', [(0, -.78, 1.02), (0, -1.0, 1.05)], .10, Mat('oro_k', '#ffc43a', .25, metal=1.), 8, [.5, 1.7]), tube('co_n', [(.30, .15, .12), (.66, .15, .22), (.66, .15, .66), (.50, .15, .84)], .06, g, 5, [1, 1, .9, .5])]; cara(0, -.33, 1.16, .95)
        for q in (-1, 1): P.append(tube('br_n', [(q * .26, -.10, .66), (q * .26, -.40, .74), (q * .06, -.56, .96)], .055, g, 4))
    return group('ninot', P)


def falla(t):
    """El monumento de cartón piedra: basa de escenas, llamas rizadas, el murciélago, la fallera arriba y los ninots alrededor."""
    cs = [cer('fa%d' % i, c) for i, c in enumerate(('#ff5a2a', '#ffb020', '#ff3a7a', '#8a4ae0', '#1fa8d8', '#ffe08a'))]; bl = cer('blanco_k', '#ffffff'); oro = Mat('oro_k', '#ffc43a', .22, metal=1.); P = [lathe('zoc_f', [(.0, 0), (1.75, 0), (1.75, .14), (1.62, .20), (.0, .20)], cs[4], 40, 0), lathe('zoc_f2', [(.0, .18), (1.45, .18), (1.45, .34), (1.35, .40), (.0, .40)], bl, 40, 0), lathe('copa_f', [(.95, .38), (1.05, .50), (.72, .85), (.62, 1.15), (.80, 1.5), (1.22, 1.82), (1.30, 1.95), (1.18, 2.05), (.0, 2.05)], cs[3], 48, 50, lambda a, v, r, z: (r * (1 + .05 * math.sin(a * 9 + z * 3.2)), z))]
    P += [tube('voluta', [(math.sin(a) * (.95 + .75 * math.sin(u * 2.4)) , -math.cos(a) * (.95 + .75 * math.sin(u * 2.4)), .42 + 1.55 * u) for u in np.linspace(0, 1, 9)] + [(math.sin(a) * 1.75, -math.cos(a) * 1.75, 1.98), (math.sin(a) * 1.92, -math.cos(a) * 1.92, 1.82), (math.sin(a) * 1.80, -math.cos(a) * 1.80, 1.70)], .10, oro if i % 2 else cs[1], 6, [1.1] * 9 + [.9, .6, .3]) for i, a in enumerate(np.linspace(0, TAU, 8, endpoint=False) + .2)]
    P += [tube('borde_f', [(math.cos(a) * 1.28, math.sin(a) * 1.28, 1.98) for a in np.linspace(0, TAU, 60, endpoint=False)], .07, oro, 5, None, True)]
    for i, (a, h, k) in enumerate(((-1.10, 2.6, 0), (1.05, 2.9, 1), (-.62, 3.5, 2), (.55, 3.8, 0), (0, 4.4, 1), (-1.5, 1.8, 1), (1.5, 1.9, 2), (.26, 3.1, 5), (-.28, 3.2, 5))): o = llama_f(cs[k], h, i, .26); o.location = (a * .95, .72 + .12 * (i % 3), 1.95); P.append(o)
    f = fallera(t); f.location = (0, -.12, 2.02); f.scale = (1.02,) * 3; P.append(f)
    # el murciélago, con las alas abiertas en lo alto
    mu = cer('murci', '#3a3050'); B = [ball('cu_m', (0, 0, 0), (.17, .15, .25), mu, 4), ball('ca_m', (0, -.05, .32), .16, mu, 4)] + [ball('oj_m', (q * .06, -.19, .34), .035, bl, 2) for q in (-1, 1)]
    for q in (-1, 1): B += [plate('ala_m', [tuple(v) for v in [(q * .1, .12), (q * .5, .52), (q * 1.05, .58), (q * 1.32, .20), (q * 1.05, .22), (q * .92, -.05), (q * .68, .10), (q * .48, -.16), (q * .30, .02), (q * .1, -.14)]], .05, mu, .015, 2), mesh('or_m', [(q * .03, -.05, .44), (q * .15, -.05, .40), (q * .13, -.05, .62)], [(0, 1, 2)], mu, False)] + [tube('hueso', [(q * .1, -.04, .1), (q * .5, -.04, .50), (q * a, -.04, b)], .018, oro, 3) for a, b in ((1.30, .20), (.92, -.03), (.48, -.14))]
    b = group('murcielago', B); b.location = (.15, .35, 6.75); b.scale = (.92,) * 3; b.rotation_euler = (.12, .10, 0); P.append(b)
    for tp, a, r, k in (('naranja', -.55, 2.0, .92), ('petardo', .52, 2.0, .90), ('gato', -.02, 2.15, .88)): g = ninot(t, tp); g.location = (math.sin(a) * r, -math.cos(a) * r, .0); g.rotation_euler.z = a * .7; g.scale = (k,) * 3; P.append(g)
    for i, a in enumerate(np.linspace(-1.2, 1.2, 7)): P.append(ball('luna_f', (math.sin(a) * 1.03, -math.cos(a) * 1.03, .62), .10, cs[i % 3], 3))
    return group('falla', P)


def traca_colgada(t, a, b, sag, n):
    """La ristra de la mascletà: cordel con truenos y masclets colgando."""
    P = [Vector(a).lerp(Vector(b), u) - Vector((0, 0, sag * math.sin(math.pi * u))) for u in np.linspace(0, 1, 15)]; tube('cordel', P, .014, t.iron, 2); cs = [cer('tr%d' % i, c) for i, c in enumerate(('#ee2038', '#ffd23f', '#1f8af0', '#2ac070'))]
    for i in range(n): u = (i + .5) / n; p = Vector(a).lerp(Vector(b), u) - Vector((0, 0, sag * math.sin(math.pi * u))); L = .16 if i % 5 else .30; tube('mecha_t', [p, p - Vector((0, 0, .07))], .008, t.iron, 1); tube('masclet', [p - Vector((0, 0, .06)), p - Vector((0, 0, .06 + L))], .038 if i % 5 else .06, cs[i % 4], 4)


def hogueras_cerca(t, rn):
    """La plaza en fiestas: las Torres a la izquierda, la falla a la derecha, naranjos, arcos de luces y la ristra de la mascletà."""
    A.rapido(); m = Mat('solado_v', rough=.6); plaza.losas(m, 2.2, ('#9a94a8', '#bcb4c0', '#d4c8cc', '#aea2b2', '#8c869c'), '#443a58', t.md['mojado'], .8, None, t.md.get('humedad')); llano_(m, 10.6); pi = pared('piedra_b', '#f2e2c4', '#c09a6a'); balaustrada(t, -10, 10, 10.4, pi)
    g = torres_serranos(t); g.location = (-4.15, 8.6, 0); g.scale = (.84,) * 3; g.rotation_euler.z = .20
    for x, y, w in ((-5.6, 5.2, 130), (-2.2, 5.4, 130), (-3.8, 6.0, 70)): area((x, y, .3), (x, 8.2, 3.), .8, w, '#ffb060')
    g = falla(t); g.location = (2.75, 4.9, 0); g.scale = (.90,) * 3; g.rotation_euler.z = -.20; area((1.0, 1.6, .5), (2.75, 5.6, 2.8), 1.4, 190, '#ffd0a0'); area((4.6, 1.8, 4.5), (2.75, 5.6, 3.), 1.6, 120, '#ffb0d0')
    for q, L in ((-1, ((-4.6, 3.2, 4.9, 3), (-1.2, 3.2, 5.5, 0))), (1, ((-4.4, 3.2, 5.3, 4), (-1.0, 3.2, 4.8, 2)))):
        for i, (y, w, h, c) in enumerate(L): casa_marina(t, q * 5.0, y + .4, w, 2.6, h, q * -math.pi / 2, *[('#ffd890', '#c08a40'), ('#ff9a8a', '#c85a50'), ('#ffb08a', '#c06a4a'), ('#fff0dc', '#c8a888'), ('#ffc8b8', '#c88070')][c], 3, 2, False, True, i)
    for y, z in ((-2.6, 5.1),):                                        # portadas de luces: arcos de bombillas de colores
        c4 = [Mat('bombilla%d' % i, c) for i, c in enumerate(('#ff4a5a', '#ffd23f', '#3aa8ff', '#5ae07a'))]; [(k.set('Emission Color', c), k.set('Emission Strength', 9.)) for k, c in zip(c4, ('#ff4a5a', '#ffc030', '#3a98ff', '#4ae070'))]; pb = [proto(ball('bomb_c', (0, 0, -60), .058, k, 2)) for k in c4]
        for f, (sg, dz) in enumerate(((.0, .85), (.42, .42), (.85, .0))):
            pts = [(-4.7 + 9.4 * u, y, z + dz * 1 - (sg + .25) * math.sin(math.pi * u) * .9) for u in np.linspace(0, 1, 15)]; tube('cable_l', pts, .012, t.iron, 2)
            for i in range(44): u = (i + .5) / 44; link(pb[(i // 3 + f) % 4], (-4.7 + 9.4 * u, y, z + dz - (sg + .25) * math.sin(math.pi * u) * .9 - .05), (0, 0, 0), 1.)
    traca_colgada(t, (-1.75, 8.9, 3.6), (4.9, 9.4, 3.5), .55, 44)
    for x, y, k in ((-4.25, 5.0, .85), (4.45, 2.6, .8), (-3.9, 1.2, .95), (4.2, -1.8, .95)): t.tree(x, y, 1.55 * k, .62 * k, True, True, 900)
    cz = [Mat('ceniza', '#e8d8d0', .9), cer('tr0', '#ee2038')]; [link(proto(box('trozo', (0, 0, -60), (.07, .05, .008), c, 0)), (rn.uniform(-3.6, 3.6), rn.uniform(-10, 8), .012), (0, 0, rn.uniform(0, 6)), rn.uniform(.6, 1.6)) for i in range(0) for c in cz]; pr = [proto(box('trozo', (0, 0, -60), (.07, .045, .008), c, 0)) for c in (cer('tr0', '#ee2038'), cer('tr1', '#ffd23f'), cer('papel_t', '#f4e2c8'))]
    for i in range(620): link(pr[i % 3], (rn.gauss(0, 1.8), rn.uniform(-10, 7), .014), (0, 0, rn.uniform(0, 6)), rn.uniform(.6, 1.5))
    plaza.cielo_reflejado(*t.md['estrellado']); plaza.farolillos(t.md); cierra()


def hemisferic(t):
    """El ojo: casco blanco afilado, párpado de costillas, cristal iluminado y la esfera dentro."""
    bl = Mat('hormigon_b', '#f6f8ff', .35, coat=.5); az = Mat('trencadis', '#3a5a8a', .3, coat=.8); vi = Mat('vidrio_v', '#0a3a48', .1); vi.set('Emission Color', vi.ramp(vi.noise(.5, 4), [(.3, '#1ac0b0'), (.7, '#9af0c0')])); vi.set('Emission Strength', 1.5); a, h = 5.0, 2.75
    R_ = lambda x: h * max(0, 1 - abs(x / a) ** 2.1) ** .72; pt = lambda x, v, k=1.: (x, -R_(x) * .95 * k * math.cos(v), R_(x) * k * math.sin(v))
    def piel(n0, n1, m, k=1., nx=90, nv=20):
        V = [pt(-a + 2 * a * i / nx, n0 + (n1 - n0) * j / nv, k) for j in range(nv + 1) for i in range(nx + 1)]; F = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nv) for i in range(nx)]; return mesh('piel', V, F, m)
    P = [piel(0, 2.2, vi, .955), piel(.98, 2.2, az, 1.02), piel(.96, 1.08, bl, 1.045)]; P += [tube('arista', [pt(x, .02, 1.05) for x in np.linspace(-a, a, 50)], .07, bl, 4), tube('arista', [pt(x, .98, 1.05) for x in np.linspace(-a * .995, a * .995, 50)], .075, bl, 4)]
    for x in np.linspace(-a * .86, a * .86, 27): P.append(tube('costilla', [pt(x, v, 1.0) for v in np.linspace(0, .98, 9)], .030, bl, 3))
    for v in (.22, .44, .66, .84): P.append(tube('larguero', [pt(x, v, .995) for x in np.linspace(-a * .95, a * .95, 50)], .022, bl, 3))
    for x in np.linspace(-a * .9, a * .9, 38): P.append(tube('nervio_p', [pt(x, v, 1.03) for v in np.linspace(1.0, 2.2, 8)], .035, bl, 3))
    lu = Mat('vidrio_l', '#fff0c0'); lu.set('Emission Color', '#ffe6a0'); lu.set('Emission Strength', 2.8); P.append(ball('pupila', (0, -1.55, .55), (1.45, 1.25, 1.35), lu, 5))
    for q in (-1, 1): P.append(mesh('punta', [(q * (a - .9), -.5, 0), (q * (a + .9), 0, 0), (q * (a - .9), .5, 0), (q * (a - 1.0), 0, 1.05)], [(0, 1, 3), (1, 2, 3), (0, 3, 2)], bl, False))
    return group('hemisferic', P)


def palau_arts(t):
    """El casco: cuerpo blanco con terrazas y cristal, dos conchas y la pluma que lo cruza por arriba."""
    bl = Mat('hormigon_b', '#f6f8ff', .35, coat=.5); vi = Mat('vidrio_p', '#0a3a58', .1); vi.set('Emission Color', '#ffd890'); vi.set('Emission Strength', 1.4); P = [ball('casco', (0, 0, 1.7), (3.4, 2.4, 2.9), bl, 5)]
    for z, r in ((1.0, 1.0), (1.9, 1.02), (2.8, .95)): k = math.sqrt(max(0, 1 - ((z - 1.7) / 2.9) ** 2)); P.append(tube('terraza', [(math.cos(a) * 3.42 * k, math.sin(a) * 2.42 * k, z) for a in np.linspace(math.pi * 1.08, math.pi * 1.92, 30)], .17, vi, 4)); P.append(tube('losa_t', [(math.cos(a) * 3.62 * k, math.sin(a) * 2.6 * k, z - .24) for a in np.linspace(math.pi * 1.05, math.pi * 1.95, 30)], .07, bl, 4))
    def concha(ax, az_, x0, giro, nombre):
        V, F = [], []; nu, nv = 40, 12
        for i in range(nu + 1):
            u = i / nu; an = math.pi * (.02 + .96 * u); w = 1.35 * math.sin(math.pi * u) ** .6
            for j in range(nv + 1): v = (j / nv - .5) * 2; V.append((x0 + math.cos(an) * ax, -2.2 * math.cos(v * .8) - .25 + .9 * abs(v) , 1.6 + math.sin(an) * az_ - v * w * .8))
        for i in range(nu):
            for j in range(nv): b = i * (nv + 1) + j; F.append((b, b + 1, b + nv + 2, b + nv + 1))
        o = mesh(nombre, V, F, bl); mod(o, 'SOLIDIFY', thickness=.10); o.rotation_euler.y = giro; return o
    P += [concha(3.7, 2.2, 0, .0, 'concha')]
    V, F = [], []; n = 60                                                                    # la pluma
    for i in range(n + 1):
        u = i / n; x = -4.7 + 8.9 * u; z = 1.4 + 4.3 * math.sin(math.pi * min(1, u * .74 + .06)) ** .85; w = 1.15 * math.sin(math.pi * (.08 + .84 * u)) ** .7 + .05; V += [(x, -w, z - .08), (x, w, z - .08), (x, w * .9, z + .20), (x, -w * .9, z + .20)]
        if i: a = i * 4; F += [(a - 4, a, a + 1, a - 3), (a - 3, a + 1, a + 2, a - 2), (a - 2, a + 2, a + 3, a - 1), (a - 1, a + 3, a, a - 4)]
    P.append(mesh('pluma', V + [], F + [(0, 1, 2, 3), (n * 4, n * 4 + 3, n * 4 + 2, n * 4 + 1)], bl)); P.append(box('plinto', (0, 0, .15), (6.4, 4.2, .5), bl, .1)); return group('palau', P)


def museo(t, n=13):
    """La nave de costillas blancas, una detrás de otra, que parece el esqueleto de una ballena."""
    bl = Mat('hormigon_b', '#f6f8ff', .35, coat=.5); vi = Mat('vidrio_m', '#0a4a58', .1); vi.set('Emission Color', '#7ae0e8'); vi.set('Emission Strength', .9); P = [box('cristal', (n * .4 - .4, .7, 1.3), (n * .8, .3, 2.5), vi, 0), box('plinto', (n * .4 - .4, .4, .12), (n * .8 + .8, 2.4, .26), bl, .05)]
    C = [tube('cost', [(0, -.9, .1), (.05, -.45, 1.2), (.0, .1, 2.6), (.0, .5, 3.5)], .085, bl, 5, [1.3, 1, .9, .35]), tube('cost2', [(.4, -.7, .1), (.2, -.35, 1.1), (.0, .1, 2.5)], .06, bl, 4), tube('cost3', [(-.4, -.7, .1), (-.2, -.35, 1.1), (.0, .1, 2.5)], .06, bl, 4), mesh('punta_m', [(-.40, .1, 2.45), (.40, .1, 2.45), (0, -.2, 3.75), (0, .9, 2.8)], [(0, 1, 2), (1, 3, 2), (3, 0, 2)], bl, False)]; me = junta(C); P += [copia(me, (i * .8, 0, 0)) for i in range(n)]; return group('museo', P)


def puente_mastil(t):
    """El puente del mástil inclinado, con su abanico de cables."""
    bl = Mat('hormigon_b', '#f6f8ff', .35, coat=.5); lu = Mat('luz_p', '#fff0c0'); lu.set('Emission Color', '#ffd890'); lu.set('Emission Strength', 4.); T = [Vector((2.6, 0, 0)), Vector((1.7, 0, 3.2)), Vector((.5, 0, 6.4)), Vector((-1.2, 0, 9.4))]; P = [tube('mastil', T, .26, bl, 8, [1.5, 1.2, .8, .25]), box('tablero', (-3.4, 0, .85), (17, 1.1, .22), bl, .05)]; q = smooth_path(T, 40)
    P += [tube('cable', [Vector(q[int(8 + i * 1.8)]), Vector((-.8 - i * .62, 0, .95))], .018, bl, 2) for i in range(17)] + [tube('retenida', [Vector(q[36 - i * 3]), Vector((4.3 + i * .16, 0, .9))], .03, bl, 2) for i in range(4)] + [ball('luz_t', (x, -.58, .98), .06, lu, 2) for x in np.arange(-11.5, 5, .8)]; return group('puente_m', P)


def hogueras_lejos(t, rn):
    """La Ciudad de las Artes sobre su lámina de agua: el ojo, el casco, el museo de costillas y el puente del mástil."""
    A.rapido(); import escenas; Y = 25.; ag = Mat('agua', '#1c3a7a', .06, coat=.8, coatr=.03); ag.set('Base Color', ag.ramp(ag.noise(.5, 4, stretch=(1, 3, 1)), [(.3, '#152a66'), (.7, '#2a5a9a')])); ag.bump(ag.noise(2.4, 5, stretch=(1, 4, 1)), .22, .05); mesh('lamina', [(-60, 9, .03), (60, 9, .03), (60, 34, .03), (-60, 34, .03)], [(0, 1, 2, 3)], ag, False); so = pared('muelle', '#e8e0f0', '#8a80a8'); box('muelle', (0, 42, .1), (120, 16.4, .5), so, .05)
    for y in (Y + 1.0,): box('isla', (.6, y, .05), (12.5, 4.2, .26), so, .05); box('isla', (-8.6, y + 1.5, .05), (8.6, 5.2, .26), so, .05)
    g = hemisferic(t); g.location = (-.45, Y, .14); g.scale = (.80,) * 3; g.rotation_euler.z = .06; g = palau_arts(t); g.location = (-9.4, Y + 3, .2); g.scale = (.98,) * 3; g.rotation_euler.z = .10; g = museo(t); g.location = (5.6, Y + 5.5, .3); g.scale = (1.12,) * 3; g.rotation_euler.z = -.16; g = puente_mastil(t); g.location = (3.4, Y + 11, .2); g.scale = (1.12,) * 3
    for x, y, tz, w, c in ((-8, Y - 3, 3., 420, '#dfe8ff'), (1.7, Y - 5, 2., 260, '#bfe8ff'), (11, Y + 1, 2.5, 420, '#a8e0ff'), (7, Y + 6, 6., 420, '#ffe0c0')): area((x, y, .6), (x, y + 6, tz), 2., w, c)
    ed = [Mat('bloque_c%d' % i, c, .8) for i, c in enumerate(('#6a4a90', '#7a5498', '#8a5e98'))]                                               # la ciudad detrás, con ventanas encendidas
    for i in range(70):
        x, h = -34 + i, rn.uniform(1.6, 4.2); y = rn.uniform(42, 50); w = rn.uniform(.9, 1.7); box('edif', (x, y, h / 2 + .2), (w, 1.2, h), ed[i % 3], .02, 1)
        for a in range(3):
            for b in range(int(h / .5)):
                if rn.random() < .42: box('vent_e', (x + (a - 1) * w * .28, y - .62, .6 + b * .5), (.14, .03, .20), t.bulb, 0)
    for i in range(16): x = -18 + i * 2.4; g = import_palmera(t, x, Y + 8.0 + (i % 2), i); g.location.z = .3; g.scale = (.55 + .08 * (i % 3),) * 3
    for x in np.arange(-13, 16, 1.7): ball('baliza', (x, Y - 1.35 if -5.4 < x < 8.6 else Y + 1.6 if x < -4 else Y + 3.4, .30), .07, t.bulb, 2)
    cierra()


CERCA = {'palacio': palacio_cerca, 'carnaval': carnaval_cerca, 'hogueras': hogueras_cerca}
LEJOS = {'palacio': palacio_lejos, 'carnaval': carnaval_lejos, 'hogueras': hogueras_lejos}
