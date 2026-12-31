"""Lo que se mueve en el mapa y en los escenarios.
Las piezas móviles no se pintan en el fondo: se apunta dónde van (JSON) o se recortan aparte.
Y una máscara dice qué se mece (rojo), qué es agua (verde) y qué da luz (azul); la usa el sombreador de js/scene.js."""
import json, re, revelado
from plaza import *
MOV = []


def movil(k, g, p=(0, 0, 0), r=1., z=1, **o):
    """k: aspas, rueda, humo, haz, corte. p: punto local. r: radio local. z: 0 detrás del primer plano, 1 encima."""
    MOV.append(dict(k=k, g=g, p=Vector(p), r=r, z=z, o=o)); return g


def hijos(g): return [g, *g.children_recursive]
def esconde(v=True):
    for m in MOV:
        if m['k'] == 'corte': [setattr(o, 'hide_render', v) for o in hijos(m['g'])]


def datos(W, H):
    """Centro y ejes en pantalla de cada pieza, en fracciones del ancho."""
    from bpy_extras.object_utils import world_to_camera_view as wv
    bpy.context.view_layer.update(); S = bpy.context.scene; ca = S.camera; Q = []; al = H / W; f = lambda p: (lambda a: Vector((a.x, (1 - a.y) * al)))(wv(S, ca, p))
    for m in MOV:
        w = m['g'].matrix_world; c = f(w @ m['p']); n = lambda v: [round(x, 5) for x in v]
        if m['k'] == 'corte': continue
        if m['k'] == 'via':          # un recorrido entero: cada punto, en pantalla
            V = m['o']['via']; u = (f(V[len(V) // 2] + Vector((1, 0, 0))) - f(V[len(V) // 2])).x
            Q.append(dict(k='via', z=m['z'], p=[n(f(p)) for p in V], s=m['o']['s'], t=m['o']['t'], largo=m['o']['largo'], u=round(u, 5))); continue
        q = dict(k=m['k'], z=m['z'], c=n(c), **m['o'])
        if m['k'] != 'humo': q['x'] = n(f(w @ (m['p'] + Vector((m['r'], 0, 0)))) - c); q['y'] = n(f(w @ (m['p'] + Vector((0, 0, m['r'])))) - c)
        Q.append(q)
    return Q


def cortes(base, W, H, md=None):
    """Cada pieza suelta, con la misma cámara y la misma luz, sobre transparente."""
    from PIL import Image
    from bpy_extras.object_utils import world_to_camera_view as wv
    S = bpy.context.scene; L = [m for m in MOV if m['k'] == 'corte']; Q = []
    if not L: return Q
    todo = [o for o in S.objects if o.type in ('MESH', 'CURVE', 'FONT')]; antes = {o: o.hide_render for o in todo}; tr = S.render.film_transparent; S.render.film_transparent = True
    for i, m in enumerate(L):
        G = set(hijos(m['g']));
        for o in todo: o.hide_render = o not in G
        crudo(f'{base}-c{i}.exr'); revelado.revela(f'{base}-c{i}', md or {}); im = Image.open(f'{base}-c{i}.png').convert('RGBA'); b = im.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox(); w = m['g'].matrix_world; a = wv(S, S.camera, w @ m['p'])
        if not b: continue
        im.crop(b).save(f'{base}-c{i}.png'); Q.append(dict(k='corte', z=m['z'], i=i, b=[round(v / W, 5) for v in b], c=[round(a.x, 5), round((1 - a.y) * H / W, 5)], **m['o']))
    for o, v in antes.items(): o.hide_render = v
    S.render.film_transparent = tr; return Q


FUERZA = {'hierba': 2.2, 'trigo': 1.1, 'flor': 2.2, 'boton': 2.2, 'hoja': .55, 'pino': .42, 'palma': .9, 'copa': .35, 'geranio': .4, 'naranja': .5, 'petalo': 2., 'junco': 1.6}
def mascara(out, W, H, suelo=0.):
    from PIL import Image, ImageFilter
    S = bpy.context.scene; S.render.film_transparent = True; S.cycles.samples = 6; S.cycles.use_denoising = False; S.cycles.max_bounces = 0; S.view_settings.view_transform = 'Standard'; S.view_settings.exposure = 0; S.world.use_nodes = True
    for n in S.world.node_tree.nodes:
        if n.type == 'BACKGROUND': n.inputs[1].default_value = 0
    for o in S.objects:
        if o.type == 'LIGHT': o.hide_render = True
    tela = {}
    def pinta(m, r=0., g=0., b=0., alto=True):
        t = m.node_tree; N, L = t.nodes, t.links; e = N.new('ShaderNodeEmission'); out_ = next(n for n in N if n.type == 'OUTPUT_MATERIAL'); L.new(e.outputs[0], out_.inputs['Surface'])
        if r and alto:
            ge = N.new('ShaderNodeNewGeometry'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(ge.outputs['Position'], sp.inputs[0]); q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; q.inputs[1].default_value = r / 3.; q.use_clamp = True; L.new(sp.outputs[2], q.inputs[0]); c = N.new('ShaderNodeCombineColor'); L.new(q.outputs[0], c.inputs[0]); L.new(c.outputs[0], e.inputs[0])
        else: e.inputs[0].default_value = (r, g, b, 1)
    for o in S.objects:                       # las telas sueltas comparten pintura con las casas: van aparte
        if o.name.split('.')[0] in ('banderin', 'banderola', 'b') and o.type == 'MESH':
            for i, s in enumerate(o.material_slots):
                if not s.material: continue
                k = s.material.name
                if k not in tela: tela[k] = s.material.copy(); tela[k].name = 'tela' + k
                s.link = 'OBJECT'; s.material = tela[k]
    for m in list(D.materials):
        if not m.use_nodes: continue
        k = m.name.split('.')[0]; f = next((v for n, v in FUERZA.items() if k.startswith(n)), 0)
        if k.startswith('tela'): pinta(m, .55, alto=False)
        elif f and not k.startswith('hojal'): pinta(m, f)
        elif k in ('mar', 'agua', 'aguaf', 'espuma') or re.match(r'rio\d', k): pinta(m, 0, 1. if k != 'espuma' else .5)
        elif k.startswith(('bombilla', 'luz', 'vidrio', 'papel')): pinta(m, 0, 0, {'v': .75}.get(k[0], 1.))
        else: pinta(m)
    shoot(out + '.png'); im = Image.open(out + '.png').convert('RGBA'); f = Image.new('RGBA', im.size, (0, 0, 0, 255)); f.alpha_composite(im); r, g, b, _ = f.split(); d = max(3, round(W / 170)) | 1
    r = r.filter(ImageFilter.MaxFilter(d)).filter(ImageFilter.GaussianBlur(W / 260)); g = g.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(W / 400)); b = b.filter(ImageFilter.GaussianBlur(W / 900)); Image.merge('RGB', (r, g, b)).save(out + '.png')


def todo(out, W, H, W2=None, md=None):
    """Fondo, recortes, datos y máscara de una escena ya montada."""
    b = out[:-4]; S = bpy.context.scene; S.render.resolution_x, S.render.resolution_y = W, H; bpy.context.view_layer.update(); esconde(); crudo(b + '.exr'); revelado.revela(b, md or {}); esconde(False); Q = datos(W, H) + cortes(b, W, H, md); json.dump(Q, open(b + '.json', 'w'))
    k = (W2 or W // 3) / W; S.render.resolution_x, S.render.resolution_y = round(W * k), round(H * k); esconde(); mascara(b + '-v', round(W * k), round(H * k)); print('HECHO', b, len(Q), flush=True)


# ---------------------------------------------------------------- piezas de frente, para girarlas en el juego
def molinete(t):
    for q in range(4):
        a = q * math.pi / 2; d = Vector((math.sin(a), 0, math.cos(a))); n = Vector((math.cos(a), 0, -math.sin(a))); tube('palo', [d * .05, d * 1.7], .035, t.wood, 4); [tube('trav', [d * (.4 + i * .19) - n * .02, d * (.4 + i * .19) + n * .34], .016, t.wood, 3) for i in range(7)]; mesh('lona', [d * .42 + n * .03 + Vector((0, .02, 0)), d * 1.68 + n * .03 + Vector((0, .02, 0)), d * 1.68 + n * .34 + Vector((0, .02, 0)), d * .42 + n * .34 + Vector((0, .02, 0))], [(0, 1, 2, 3)], t.paint['blanco'], False)
    ball('eje', (0, 0, 0), .11, t.wood, 3)
def rueda(t, r=2.0):
    for y in (-.22, .22):
        tube('aro', [(math.sin(a) * r, y, math.cos(a) * r) for a in np.linspace(0, TAU, 60, endpoint=False)], .05, t.paint['blanco'], 4, None, True); tube('aro', [(math.sin(a) * r * .62, y, math.cos(a) * r * .62) for a in np.linspace(0, TAU, 40, endpoint=False)], .03, t.paint['ocre'], 4, None, True); [tube('radio', [(0, y, 0), (math.sin(a) * r, y, math.cos(a) * r)], .028, t.paint['blanco'], 3) for a in np.linspace(0, TAU, 10, endpoint=False)]
    for i, a in enumerate(np.linspace(0, TAU, 40, endpoint=False)): link(t.blub, (math.sin(a) * r, -.30, math.cos(a) * r), (0, 0, 0), 1.7); link(t.blub, (math.sin(a) * r * .62, -.30, math.cos(a) * r * .62), (0, 0, 0), 1.2) if i % 2 else 0
def patas(t):
    for s in (-1, 1): tube('pata', [(0, -.46, 0), (s * 1.1, -.66, -2.55)], .075, t.paint['rojo'], 4)
    ball('eje', (0, -.5, 0), .24, t.paint['ocre'], 3)
def cabina(t, c):
    m = t.paint[c]; lathe('cabina', [(.0, -.55), (.24, -.55), (.30, -.42), (.30, -.24), (.27, -.24), (.27, -.42), (.0, -.46)], m, 24, 0); lathe('toldo', [(.36, -.02), (.0, .14)], m, 24, 0); lathe('orla', [(.37, -.02), (.37, -.07), (.33, -.07)], t.paint['blanco'], 24, 0); tube('p', [(0, 0, -.5), (0, 0, .1)], .02, t.paint['blanco'], 3)
def globo(t):
    cs = ['rojo', 'blanco', 'ocre', 'blanco', 'azul', 'blanco'] * 2; n = 12
    for i in range(n):
        V, F = [], []
        for j in range(25):
            u = j / 24; z = 1.0 * math.cos(math.pi * u * .86) + .2; r = 1.0 * math.sin(math.pi * u * .86) ** .85 * (1 - .12 * u)
            for k in range(7): a = (i + k / 6) * TAU / n; q = r * (1 + .035 * math.sin(k / 6 * math.pi)); V.append((math.sin(a) * q, -math.cos(a) * q, z))
        for j in range(24):
            for k in range(6): a = j * 7 + k; F.append((a, a + 1, a + 8, a + 7))
        mesh('gajo', V, F, t.paint[cs[i]])
    w = Mat('mimbre', '#c98a4a', .8); w.bump(w.voronoi(18), .5, .02); box('cesta', (0, 0, -1.55), (.42, .42, .34), w, .05); [tube('c', [(x * .19, y * .19, -1.4), (x * .28, y * .28, -.72)], .012, t.iron, 2) for x in (-1, 1) for y in (-1, 1)]; tube('borde', [(math.cos(a) * .23, math.sin(a) * .23, -1.38) for a in np.linspace(0, TAU, 12, endpoint=False)], .035, t.wood, 4, None, True)
def farolvol(t, c): m = Mat('papel' + c, c, .55); m.set('Emission Color', c); m.set('Emission Strength', 1.6); lathe('c', [(max(.05, .15 * math.cos(p) ** .86), .14 * math.sin(p)) for p in np.linspace(-1.3, 1.3, 16)], m, 20, 24)
def nubes(i):
    """Nube vista desde arriba, redondeada."""
    rn = random.Random(20 + i * 3); m = Mat('nube', '#ffffff', .9, sss=.6, ssss=.35, sssr=(.8, .9, 1.)); B = D.metaballs.new('nube'); B.resolution = .07; B.render_resolution = .05; B.threshold = .5; o = D.objects.new('nube', B); bpy.context.scene.collection.objects.link(o)
    for k in range(26): a = rn.uniform(0, TAU); d = rn.uniform(0, 1) ** .6; e = B.elements.new(); e.co = (math.cos(a) * d * 1.75, math.sin(a) * d * .95, rn.uniform(-.1, .35) * (1 - d)); e.radius = rn.uniform(.55, .85) * (1.15 - d * .45)
    B.materials.append(m.m)


def arco(t):
    """Portada de pueblo: dos palos de feria y un tablero en arco para el nombre."""
    pl = Mat('palo', rough=.2, coat=1.); w = pl.node('TexWave', wave_type='BANDS', bands_direction='DIAGONAL'); pl.l.new(pl.coord('Object'), w.inputs['Vector']); w.inputs['Scale'].default_value = 1.1; pl.set('Base Color', pl.ramp(w.outputs[1], [(.48, '#ee1f35'), (.52, '#fff6e6')])); oro = Mat('oro', '#ffbe28', .16, metal=.85, coat=.8); tab = Mat('tablero', '#2455d8', .12, coat=1.); tab.set('Base Color', tab.ramp(tab.noise(3, 4), [(.3, '#1c46bc'), (.7, '#3a6cf0')]))
    for s in (-1, 1):
        lathe('p', [(.0, -1.5), (.15, -1.5), (.12, .95), (.0, .95)], pl, 32, 60).location = (s * 1.85, .05, 0); ball('b', (s * 1.85, .05, 1.06), .19, oro, 4); lathe('pie', [(.0, -1.56), (.30, -1.56), (.30, -1.42), (.18, -1.34), (.0, -1.34)], oro, 32, 0).location = (s * 1.85, .05, 0)
    n = 40; R = 6.2; z0 = .28; f = lambda u, k: (math.sin(u) * (R + k), z0 - R + math.cos(u) * (R + k)); U = np.linspace(-.262, .262, n); O = [f(u, .40) for u in U] + [f(u, -.40) for u in U[::-1]]; o = inflate('tab', O, (0, z0), .07, tab, 3, 16); o.location.y = -.10
    tube('marco', [(x, -.19, z) for x, z in O], .055, oro, 6, None, True)
    for i, u in enumerate(np.linspace(-.25, .25, 17)): x, z = f(u, .52); link(t.blub, (x, -.2, z), (0, 0, 0), 2.1)
    for i, (s, c) in enumerate(((-1, '#ffc21f'), (1, '#12a05a'))): m = Mat('band%d' % i, c, .5, sheen=.4); x = s * 1.85; tube('asta', [(x, .05, 1.1), (x, .05, 1.72)], .03, oro, 4); mod(mesh('b', [(x, .05, 1.70), (x + s * .62, .0, 1.52), (x, .05, 1.30)], [(0, 1, 2)], m, False), 'SOLIDIFY', thickness=.03)
PIEZAS = {'aspas': (lambda t: molinete(t), 0, 0, 3.6, 3.6, 1.3), 'rueda': (lambda t: rueda(t), 0, 0, 4.5, 4.5, 1.35), 'patas': (lambda t: patas(t), 0, -1.2, 2.6, 3.0, 1.), 'globo': (lambda t: globo(t), 0, -.25, 2.2, 3.1, 1.1), 'arco': (lambda t: arco(t), 0, .1, 5.2, 3.6, 1.25)}
for c_ in ('rojo', 'ocre', 'azul', 'verde', 'vino'): PIEZAS['cab_' + c_] = (lambda t, c=c_: cabina(t, c), 0, -.2, .84, .84, 1.2)
for i_, c_ in enumerate(('#ff3a4a', '#ffc42e', '#3a78ff', '#ff5aa0')): PIEZAS['fvol_%d' % i_] = (lambda t, c=c_: farolvol(t, c), 0, 0, .4, .4, 2.)


if __name__ == '__main__':
    import json
    q, out = sys.argv[1], sys.argv[2]; spp = int(sys.argv[3]); os.makedirs(out, exist_ok=True)
    if q == 'nubes':
        for i in range(4):
            S = reset(spp); world('#b8d4f8', '#eaf4ff', .95); l = D.lights.new('sol', 'SUN'); l.energy = 3.4; l.color = lin('#fff2dc')[:3]; l.angle = .25; o = D.objects.new('sol', l); S.collection.objects.link(o); o.rotation_euler = (-Vector((-5, 6, 9))).to_track_quat('-Z', 'Y').to_euler(); nubes(i)
            ca = D.cameras.new('cam'); ca.type = 'ORTHO'; ca.ortho_scale = 5.2; o = D.objects.new('cam', ca); S.collection.objects.link(o); S.camera = o; o.location = (0, 0, 20); S.render.resolution_x, S.render.resolution_y = 780, 480; shoot(f'{out}/nube_{i}.png'); print('HECHO nube', i, flush=True)
    else:
        md = dict(bulb=20, win=(0, '#ffb84a')); I = {}
        for k, (fn, cx, cz, w, h, px) in PIEZAS.items():
            if os.path.exists(f'{out}/{k}.png'): continue
            S = reset(spp); world('#ffffff', '#fff0dc', .9); l = D.lights.new('sol', 'SUN'); l.energy = 3.; l.color = lin('#fff2dc')[:3]; l.angle = .06; o = D.objects.new('sol', l); S.collection.objects.link(o); o.rotation_euler = (-Vector((-4, -9, 7))).to_track_quat('-Z', 'Y').to_euler(); t = Town(md); t.wood.set('Base Color', lin('#9c5d30')) if k == 'aspas' else None; fn(t); ortho(cx, cz, w, h, px, 0); shoot(f'{out}/{k}.png'); print('HECHO', k, flush=True)
