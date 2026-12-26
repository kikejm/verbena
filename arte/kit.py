"""Taller de Verbena: utilidades para modelar y renderizar con Blender (bpy) desde Python.
Medidas: 1 unidad de Blender = 100 unidades del juego. El frente mira a -Y y arriba es +Z."""
import bpy, math, os, random
import numpy as np
from mathutils import Vector, Matrix, noise

D, C = bpy.data, bpy.context
TAU = math.tau


def reset(samples=64, engine='CYCLES'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = engine
    cy = s.cycles
    cy.device = 'CPU'; cy.samples = samples; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.02
    cy.use_denoising = True
    try: cy.denoiser = 'OPENIMAGEDENOISE'
    except TypeError: pass
    cy.max_bounces = 8; cy.transparent_max_bounces = 12; cy.caustics_reflective = False; cy.caustics_refractive = False
    s.render.film_transparent = True
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Khronos PBR Neutral'
    s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('HILOS', '4'))
    s.render.use_persistent_data = True
    return s


def lin(c):
    """'#rrggbb' a lineal RGBA."""
    if not isinstance(c, str): return tuple(c) if len(c) == 4 else (*c, 1)
    v = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v], 1)


# ---------------------------------------------------------------- materiales
class Mat:
    """Envoltorio corto del Principled BSDF con nodos encadenables."""
    def __init__(s, name, color='#ffffff', rough=.45, **k):
        s.m = D.materials.new(name); s.m.use_nodes = True
        s.t = s.m.node_tree; s.n = s.t.nodes; s.l = s.t.links
        s.b = next(n for n in s.n if n.type == 'BSDF_PRINCIPLED')
        s.out = next(n for n in s.n if n.type == 'OUTPUT_MATERIAL')
        s.set('Base Color', lin(color)); s.set('Roughness', rough)
        for a, v in k.items(): s.set(ALIAS.get(a, a), v)

    def set(s, name, v):
        i = s.b.inputs[name]
        if hasattr(v, 'links') or hasattr(v, 'is_output') and v.is_output: s.l.new(v, i)
        else: i.default_value = lin(v) if isinstance(v, str) else v
        return s

    def node(s, kind, **k):
        n = s.n.new('ShaderNode' + kind)
        for a, v in k.items():
            if a in n.inputs:
                if hasattr(v, 'is_output'): s.l.new(v, n.inputs[a])
                else: n.inputs[a].default_value = lin(v) if isinstance(v, str) else v
            else: setattr(n, a, v)
        return n

    def coord(s, kind='Object', scale=None):
        o = s.node('TexCoord').outputs[kind]
        if scale is None: return o
        m = s.node('Mapping'); s.l.new(o, m.inputs['Vector']); m.inputs['Scale'].default_value = scale if hasattr(scale, '__len__') else (scale,) * 3
        return m.outputs['Vector']

    def noise(s, scale=5, detail=6, rough=.55, kind='Object', stretch=None, out='Fac', dist=0):
        n = s.node('TexNoise'); s.l.new(s.coord(kind, stretch), n.inputs['Vector'])
        n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = dist
        return n.outputs[0] if out == 'Fac' else n.outputs[1]

    def voronoi(s, scale=5, feature='F1', kind='Object', stretch=None, rand=1):
        n = s.node('TexVoronoi', feature=feature); s.l.new(s.coord(kind, stretch), n.inputs['Vector']); n.inputs['Scale'].default_value = scale; n.inputs['Randomness'].default_value = rand
        return n.outputs['Distance']

    def ramp(s, fac, stops, interp='LINEAR'):
        r = s.node('ValToRGB'); r.color_ramp.interpolation = interp; s.l.new(fac, r.inputs[0]); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for el, (p, c) in zip(e, stops): el.position = p; el.color = lin(c) if isinstance(c, str) else ((c, c, c, 1) if not hasattr(c, '__len__') else c)
        return r.outputs[0]

    def mix(s, fac, a, b, blend='MIX'):
        n = s.node('Mix', data_type='RGBA', blend_type=blend)
        for i, v in ((0, fac), (6, a), (7, b)):
            if hasattr(v, 'is_output'): s.l.new(v, n.inputs[i])
            else: n.inputs[i].default_value = lin(v) if isinstance(v, str) else (v, v, v, 1) if i and not hasattr(v, '__len__') else v
        return n.outputs[2]

    def math(s, op, a, b=0.):
        n = s.node('Math', operation=op)
        for i, v in enumerate((a, b)):
            if hasattr(v, 'is_output'): s.l.new(v, n.inputs[i])
            else: n.inputs[i].default_value = v
        return n.outputs[0]

    def bump(s, h, strength=.3, dist=.01, chain=None):
        n = s.node('Bump'); n.inputs['Strength'].default_value = strength; n.inputs['Distance'].default_value = dist; s.l.new(h, n.inputs['Height'])
        if chain is not None: s.l.new(chain, n.inputs['Normal'])
        s.l.new(n.outputs[0], s.b.inputs['Normal']); return n.outputs[0]

    def base(s):
        i = s.b.inputs['Base Color']; return i.links[0].from_socket if i.links else tuple(i.default_value)

    def rug(s, fac, lo, hi, a=.35, b=.7):
        """Mapa de rugosidad: dónde pule el roce y dónde queda mate."""
        return s.set('Roughness', s.ramp(fac, [(a, lo), (b, hi)]))

    def mugre(s, color='#6b4630', dist=.22, f=.65, a=.45, b=.92):
        """Oclusión ambiental: oscurece rincones, juntas y encuentros con el suelo."""
        n = s.node('AmbientOcclusion', samples=6); n.inputs['Distance'].default_value = dist; return s.set('Base Color', s.mix(s.ramp(n.outputs['AO'], [(a, f), (b, 0.)]), s.base(), color, 'MULTIPLY'))

    def trasluz(s, k=.35, color=None):
        """La luz de detrás atraviesa hojas, lonas y papel."""
        t = s.node('BsdfTranslucent'); c = color or s.base(); s.l.new(c, t.inputs[0]) if hasattr(c, 'is_output') else setattr(t.inputs[0], 'default_value', lin(c)); x = s.node('MixShader'); x.inputs[0].default_value = k; s.l.new(s.b.outputs[0], x.inputs[1]); s.l.new(t.outputs[0], x.inputs[2]); s.l.new(x.outputs[0], s.out.inputs['Surface']); return s

    def borde(s, color='#ffe6c0', k=.5, a=.36, arriba=.3):
        """Luz de borde: por Fresnel, el contorno recoge la luz del cielo. Más por arriba que por abajo."""
        f = s.node('LayerWeight', Blend=.5).outputs['Facing']; z = s.node('SeparateXYZ'); s.l.new(s.node('NewGeometry').outputs['Normal'], z.inputs[0]); q = s.math('MULTIPLY', s.ramp(f, [(a, 0.), (.72, .42), (1., 1.)]), s.ramp(s.math('ADD', s.math('MULTIPLY', z.outputs[2], .5), .5), [(.15, arriba), (.75, 1.)]))
        e = s.node('Emission'); e.inputs[0].default_value = lin(color); s.l.new(s.math('MULTIPLY', q, k), e.inputs[1]); x = s.node('AddShader'); s.l.new(s.out.inputs['Surface'].links[0].from_socket, x.inputs[0]); s.l.new(e.outputs[0], x.inputs[1]); s.l.new(x.outputs[0], s.out.inputs['Surface']); return s

    def pie(s, color, z0, z1, k=.6):
        """Lo que queda cerca del suelo recibe menos cielo: se apaga hacia abajo."""
        return s.set('Base Color', s.mix(s.ramp(s.alto(z0, z1), [(.0, k), (1., 0.)], 'EASE'), s.base(), color, 'MULTIPLY'))

    def alto(s, z0, z1, eje=2):
        """De 0 a 1 según la altura."""
        z = s.node('SeparateXYZ'); s.l.new(s.coord('Object'), z.inputs[0]); m = s.node('MapRange'); s.l.new(z.outputs[eje], m.inputs[0]); m.inputs[1].default_value, m.inputs[2].default_value = z0, z1; return m.outputs[0]

    def image(s, img, kind='UV', interp='Cubic', nc=False):
        n = s.node('TexImage', interpolation=interp); n.image = img
        if nc: img.colorspace_settings.name = 'Non-Color'
        s.l.new(s.coord(kind), n.inputs['Vector']); return n.outputs


ALIAS = dict(metal='Metallic', sss='Subsurface Weight', sssr='Subsurface Radius', ssss='Subsurface Scale', coat='Coat Weight', coatr='Coat Roughness', trans='Transmission Weight', ior='IOR',
             sheen='Sheen Weight', sheenr='Sheen Roughness', emit='Emission Color', emits='Emission Strength', spec='Specular IOR Level', film='Thin Film Thickness', alpha='Alpha', aniso='Anisotropic')


def pil_image(im, name):
    """Imagen de PIL a textura de Blender."""
    im = im.convert('RGBA').transpose(1)  # FLIP_TOP_BOTTOM
    g = D.images.new(name, im.width, im.height, alpha=True)
    g.pixels.foreach_set((np.asarray(im, np.float32) / 255).ravel()); g.pack(); return g


# ---------------------------------------------------------------- formas
def mesh(name, verts, faces, mat=None, smooth=True, uv=None):
    me = D.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces]); me.update()
    if smooth: me.shade_smooth()
    if uv is not None:
        l = me.uv_layers.new(name='UV')
        for poly in me.polygons:
            for li, u in zip(poly.loop_indices, uv[poly.index]): l.data[li].uv = u
    ob = D.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    if mat: me.materials.append(mat.m if isinstance(mat, Mat) else mat)
    return ob


def smooth_path(pts, n=120):
    """Curva Catmull-Rom centrípeta por los puntos."""
    p = np.array(pts, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    seg = len(p) - 1
    for i in range(seg):
        a, b, c, d = q[i:i + 4]; m = max(2, n // seg)
        for t in np.linspace(0, 1, m, endpoint=(i == seg - 1)):
            out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    return np.array(out)


def lathe(name, prof, mat=None, seg=128, n=120, fn=None, sy=1., smooth=True, uvz=False):
    """Torno: perfil [(radio, z)...] suavizado. fn(theta, v, r, z) -> (r, z) deforma."""
    P = smooth_path(prof, n) if n else np.array(prof, float); P[:, 0] = np.maximum(P[:, 0], 1e-4); m = len(P); V, F, UV = [], [], []
    for i, (r, z) in enumerate(P):
        for j in range(seg):
            a = TAU * j / seg; rr, zz = fn(a, i / (m - 1), r, z) if fn else (r, z)
            V.append((rr * math.sin(a), -rr * math.cos(a) * sy, zz))      # a=0 mira al frente
    z0, z1 = P[:, 1].min(), P[:, 1].max(); vv = (P[:, 1] - z0) / (z1 - z0) if uvz else np.linspace(0, 1, m)
    for i in range(m - 1):
        for j in range(seg):
            k = (j + 1) % seg; F.append((i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j))
            u0, u1 = j / seg + (.5 if j < seg / 2 else -.5), (j + 1) / seg + (.5 if j < seg / 2 else -.5); v0, v1 = vv[i], vv[i + 1]; UV.append(((u0, v0), (u1, v0), (u1, v1), (u0, v1)))
    ob = mesh(name, V, F, mat, smooth, UV)
    return ob


def ball(name, loc, r, mat=None, sub=4, rot=None):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1, location=loc); o = bpy.context.object; o.name = name
    o.scale = r if hasattr(r, '__len__') else (r,) * 3
    if rot: o.rotation_euler = rot
    o.data.shade_smooth()
    if mat: o.data.materials.append(mat.m)
    return o


def tube(name, pts, r, mat=None, res=10, taper=None, cyc=False, caps=True):
    """Tubo por puntos; taper = lista de radios relativos por punto."""
    cu = D.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = caps; cu.resolution_u = 14
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1); sp.use_cyclic_u = cyc
    for i, (b, p) in enumerate(zip(sp.bezier_points, pts)):
        b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'; b.radius = taper[i] if taper else 1
    o = D.objects.new(name, cu); bpy.context.scene.collection.objects.link(o)
    if mat: cu.materials.append(mat.m)
    return o


def box(name, loc, size, mat=None, bev=.01, seg=4, rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if rot: o.rotation_euler = rot
    if bev: m = o.modifiers.new('b', 'BEVEL'); m.width = bev; m.segments = seg; m.limit_method = 'ANGLE'
    o.data.shade_smooth()
    if mat: o.data.materials.append(mat.m)
    return o


def plate(name, outline, depth, mat=None, bev=.02, seg=5, y=0., holes=(), res=1):
    """Placa: silueta [(x, z)...] extruida en Y con canto redondeado."""
    cu = D.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = max(1e-4, depth / 2 - bev); cu.bevel_depth = bev; cu.bevel_resolution = seg; cu.offset = -bev
    for o in (outline, *holes):
        sp = cu.splines.new('POLY'); sp.points.add(len(o) - 1); sp.use_cyclic_u = True
        for q, (x, z) in zip(sp.points, o): q.co = (x, z, 0, 1)
    o = D.objects.new(name, cu); bpy.context.scene.collection.objects.link(o); o.rotation_euler = (math.pi / 2, 0, 0); o.location.y = y
    if mat: cu.materials.append(mat.m)
    return o


def to_mesh(o):
    """Aplica modificadores/curvas y devuelve objeto de malla con la misma transformación."""
    dg = bpy.context.evaluated_depsgraph_get(); me = D.meshes.new_from_object(o.evaluated_get(dg)); me.shade_smooth()
    n = D.objects.new(o.name + '_m', me); n.matrix_world = o.matrix_world.copy(); bpy.context.scene.collection.objects.link(n); D.objects.remove(o); return n


def mod(o, kind, **k):
    m = o.modifiers.new(kind, kind)
    for a, v in k.items(): setattr(m, a, v)
    return m


def displace(o, fn):
    """Mueve cada vértice por su normal: fn(co) -> distancia."""
    me = o.data; co = [v.co.copy() for v in me.vertices]; no = [v.normal.copy() for v in me.vertices]
    for v, c, n in zip(me.vertices, co, no): v.co = c + n * fn(c)
    me.update(); return o


def scatter(name, host, protos, count, seed=1, keep=None, scale=(.7, 1.3), sink=0.):
    """Reparte copias enlazadas por la superficie de host."""
    rnd = random.Random(seed); me = host.data; me.calc_loop_triangles(); T = me.loop_triangles; w = np.array([t.area for t in T]); cdf = np.cumsum(w) / w.sum(); out = []; tries = 0
    while len(out) < count and tries < count * 12:
        tries += 1; t = T[int(np.searchsorted(cdf, rnd.random()))]; a, b = sorted((rnd.random(), rnd.random())); u, v, k = a, b - a, 1 - b
        p = sum((me.vertices[i].co * q for i, q in zip(t.vertices, (u, v, k))), Vector()); n = sum((me.vertices[i].normal * q for i, q in zip(t.vertices, (u, v, k))), Vector()).normalized()
        if keep and not keep(p, n): continue
        o = D.objects.new(name, rnd.choice(protos).data); bpy.context.scene.collection.objects.link(o); s = rnd.uniform(*scale)
        o.matrix_world = host.matrix_world @ Matrix.Translation(p - n * sink) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(rnd.uniform(0, TAU), 4, 'Z') @ Matrix.Rotation(rnd.uniform(-.5, .5), 4, 'X') @ Matrix.Scale(s, 4)
        out.append(o)
    return out


def rock(name, r, mat, seed=0, sub=2, rough=.35, flat=(1, 1, .7)):
    o = ball(name, (0, 0, -50), 1, mat, sub); rnd = Vector((seed * 3.1, seed * 1.7, seed))
    for v in o.data.vertices: v.co = Vector(a * b for a, b in zip(v.co, flat)) * r * (1 + rough * noise.noise(v.co * 1.6 + rnd))
    return o


def group(name, objs):
    e = D.objects.new(name, None); bpy.context.scene.collection.objects.link(e)
    for o in objs:
        if o.parent is None: o.parent = e
    return e


# ---------------------------------------------------------------- luz y cámara
def area(loc, target, size, power, color='#ffffff', shape='DISK'):
    l = D.lights.new('luz', 'AREA'); l.shape = shape; l.size = size; l.energy = power; l.color = lin(color)[:3]
    o = D.objects.new('luz', l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o


def world(top='#bcd4ff', bottom='#ffcf9c', strength=.55):
    w = D.worlds.new('cielo'); bpy.context.scene.world = w; w.use_nodes = True; t = w.node_tree; bg = next(n for n in t.nodes if n.type == 'BACKGROUND')
    tc, sep, r = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeSeparateXYZ'), t.nodes.new('ShaderNodeValToRGB'); mp = t.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value = -1
    t.links.new(tc.outputs['Generated'], sep.inputs[0]); t.links.new(sep.outputs[2], mp.inputs[0]); t.links.new(mp.outputs[0], r.inputs[0]); r.color_ramp.elements[0].color = lin(bottom); r.color_ramp.elements[1].color = lin(top); t.links.new(r.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = strength
    return w


def studio(k=1., contra=1., penumbra=1., ambiente=.5):
    """Luz de estudio común a personajes, piezas y objetos: así todo parece del mismo mundo."""
    world('#c9dcff', '#ffc99a', ambiente * k)
    area((-3.2, -4.2, 5.2), (0, 0, .9), 2.6 * penumbra, 400 * k, '#fff0da')      # principal, cálida
    area((4.2, -2.4, 2.2), (0, 0, .9), 3.0, 95 * k, '#ffd9ec')       # relleno
    area((2.6, 3.6, 3.6), (0, 0, 1.0), 1.6 * penumbra, 330 * k * contra, '#ffd08a')      # contraluz cálido
    area((-3.6, 3.0, 2.0), (0, 0, .8), 1.6 * penumbra, 160 * k * contra, '#9ec4ff')      # contraluz frío


def ortho(cx, cz, w, h, px, pitch=7., dist=12.):
    """Cámara ortográfica centrada en (cx, cz) unidades de Blender. px = píxeles por unidad de juego."""
    s = bpy.context.scene; ca = D.cameras.new('cam'); ca.type = 'ORTHO'; ca.ortho_scale = max(w, h); ca.clip_end = 100
    o = D.objects.new('cam', ca); s.collection.objects.link(o); s.camera = o; p = math.radians(pitch)
    o.rotation_euler = (math.pi / 2 - p, 0, 0); o.location = Vector((cx, 0, cz)) + Vector((0, -math.cos(p), math.sin(p))) * dist
    s.render.resolution_x = round(w * 100 * px); s.render.resolution_y = round(h * 100 * px); s.render.resolution_percentage = 100; bpy.context.view_layer.update(); return o


def project(p, cz=0.):
    """Punto 3D a unidades del juego (x a la derecha, y hacia abajo, suelo en 0)."""
    cam = bpy.context.scene.camera; v = cam.matrix_world.inverted() @ Vector(p); base = cam.matrix_world.inverted() @ Vector((0, 0, 0)); return [round((v.x - base.x) * 100, 1), round(-(v.y - base.y) * 100, 1)]


def pases():
    """Guarda la luz sin revelar y, aparte, la que emiten las lámparas y la distancia. Lo revela revelado.py."""
    s = bpy.context.scene; v = bpy.context.view_layer; v.use_pass_emit = v.use_pass_mist = True; m = s.world.mist_settings; m.start, m.depth, m.falloff = 8, 72, 'LINEAR'


def crudo(path):
    i = bpy.context.scene.render.image_settings; pases(); i.media_type = 'MULTI_LAYER_IMAGE'; i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '16'; shoot(path); i.media_type = 'IMAGE'; i.file_format = 'PNG'; i.color_mode = 'RGBA'; i.color_depth = '8'; return path


def profundo(path, rango=1.8):
    """Mapa de profundidad: cuánto adelanta o atrasa cada punto (eje y, gris medio = 0). Con él, el juego calcula los giros intermedios."""
    s = bpy.context.scene; v = bpy.context.view_layer; r, w, c = s.render, s.view_settings, s.cycles; antes = (r.resolution_percentage, w.view_transform, w.exposure, c.samples, c.use_denoising, c.max_bounces)
    m = D.materials.get('hondura')
    if not m:
        m = D.materials.new('hondura'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); g, x, k, e, o = [n.new('ShaderNode' + q) for q in ('NewGeometry', 'SeparateXYZ', 'MapRange', 'Emission', 'OutputMaterial')]
        k.inputs[1].default_value, k.inputs[2].default_value = -rango / 2, rango / 2; l.new(g.outputs['Position'], x.inputs[0]); l.new(x.outputs[1], k.inputs[0]); l.new(k.outputs[0], e.inputs[0]); l.new(e.outputs[0], o.inputs[0])
    v.material_override = m; r.resolution_percentage, w.view_transform, w.exposure, c.samples, c.use_denoising, c.max_bounces = 50, 'Raw', 0., 4, False, 0; shoot(path)
    v.material_override = None; r.resolution_percentage, w.view_transform, w.exposure, c.samples, c.use_denoising, c.max_bounces = antes; return path


def shoot(path):
    s = bpy.context.scene; s.render.filepath = path; bpy.ops.render.render(write_still=True); return path


# ---------------------------------------------------------------- ayudas de modelado
def probe(*objs):
    """Función (x, z) -> y de la superficie visible desde el frente."""
    from mathutils.bvhtree import BVHTree
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); trees = [(o.matrix_world.copy(), BVHTree.FromObject(o, dg)) for o in objs]
    def f(x, z):
        best = None
        for m, t in trees:
            i = m.inverted(); a = i @ Vector((x, -6, z)); d = (i.to_3x3() @ Vector((0, 1, 0))).normalized(); h = t.ray_cast(a, d)
            if h[0] is not None: y = (m @ h[0]).y; best = y if best is None else min(best, y)
        return best if best is not None else 0.
    return f


def inflate(name, outline, center, depth, mat=None, p=2.4, rings=48, back=None):
    """Hincha una silueta (x, z) estrellada respecto a center. depth hacia el frente, back hacia atrás."""
    O = np.array(outline, float); c = np.array(center, float); n = len(O); back = depth if back is None else back; V, F = [], []
    for side, dp in ((-1, depth), (1, back)):
        base = len(V)
        for k in range(rings + 1):
            t = k / rings * math.pi / 2; s = math.cos(t); y = side * dp * (1 - s ** p) ** (1 / p)
            for q in O: w = c + (q - c) * max(s, 1e-3); V.append((w[0], y, w[1]))
        for k in range(rings):
            for j in range(n):
                a, b = base + k * n + j, base + k * n + (j + 1) % n; f = (a, b, b + n, a + n); F.append(f if side < 0 else f[::-1])
    o = mesh(name, V, F, mat); m = o.modifiers.new('w', 'WELD'); m.merge_threshold = 1e-4; return o


def bez(d, n=16):
    """Ruta con comandos tipo canvas: [('M',x,y),('Q',cx,cy,x,y),('C',...),('L',x,y)] en unidades del juego -> [(x, z)] en Blender."""
    out = []; p = None
    for c in d:
        k, a = c[0], [v / 100 for v in c[1:]]; P = [(a[i], -a[i + 1]) for i in range(0, len(a), 2)]
        if k == 'M' or k == 'L': 
            if k == 'L' and p:
                out += [(p[0] + (P[0][0] - p[0]) * t, p[1] + (P[0][1] - p[1]) * t) for t in np.linspace(0, 1, 6)[1:]]
            else: out.append(P[0])
        elif k == 'Q': out += [tuple((1 - t) ** 2 * p[i] + 2 * (1 - t) * t * P[0][i] + t * t * P[1][i] for i in (0, 1)) for t in np.linspace(0, 1, n)[1:]]
        elif k == 'C': out += [tuple((1 - t) ** 3 * p[i] + 3 * (1 - t) ** 2 * t * P[0][i] + 3 * (1 - t) * t * t * P[1][i] + t ** 3 * P[2][i] for i in (0, 1)) for t in np.linspace(0, 1, n)[1:]]
        p = P[-1]
    if math.dist(out[0], out[-1]) < 1e-4: out.pop()
    return out


def resample(pts, n):
    P = np.array(pts + [pts[0]]); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; t = np.linspace(0, d[-1], n, endpoint=False); return [tuple(q) for q in np.c_[np.interp(t, d, P[:, 0]), np.interp(t, d, P[:, 1])]]


def smooth01(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)


def fuse(name, objs, mat, voxel=.012, smooth=6):
    """Funde varias piezas en una sola malla suave (manos, nubes)."""
    ms = [to_mesh(o) for o in objs]; bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = name; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    mod(o, 'REMESH', mode='VOXEL', voxel_size=voxel, use_smooth_shade=True); mod(o, 'SMOOTH', factor=.6, iterations=smooth); o.data.materials.clear(); o.data.materials.append(mat.m); return o
