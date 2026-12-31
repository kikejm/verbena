"""Lo que queda por delante de cada aspa: el juego pinta las aspas y encima repinta ese trozo del escenario, para que se respete la profundidad.
Uso: tapas.py proyecto zona…   (no renderiza: monta el escenario y tira un rayo por píxel). Escribe img/plaza/tapa-<capa>-<zona>.webp y js/arte-tapas.js"""
import sys, os, json, re; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from escenas import *
import escenas

P = sys.argv[1]
def posiciones(borde):
    """Dónde cae en el mundo lo que se ve en cada píxel de ese recorte (cero si es cielo). Un render de una muestra: un segundo, sin trazar rayo a rayo."""
    import OpenEXR
    S = bpy.context.scene; r = S.render; r.resolution_x, r.resolution_y, r.resolution_percentage = W * SS, S['alto'] * SS, 100; r.use_border = True; r.use_crop_to_border = False; r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = borde
    S.cycles.samples = 1; S.cycles.use_adaptive_sampling = False; S.cycles.use_denoising = False; S.cycles.max_bounces = 0; S.cycles.filter_width = .01; r.film_transparent = True; r.use_compositing = False; S.view_layers[0].use_pass_position = True
    r.image_settings.media_type = 'MULTI_LAYER_IMAGE'; r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.filepath = '/tmp/s/m/pos.exr'; bpy.ops.render.render(write_still=True)
    ch = {n: np.asarray(v.pixels, np.float32) for p in OpenEXR.File(r.filepath, separate_channels=True).parts for n, v in p.channels.items()}
    return np.dstack([ch['ViewLayer.Position.' + c] for c in 'XYZ']) * (ch['ViewLayer.Combined.A'][..., None] > .5)
F = f'{P}/js/arte-tapas.js'; W = 1200; SS = 2
T = json.loads(re.search(r'VB\.ARTE\.tapas = (.*);', open(F).read()).group(1)) if os.path.exists(F) else {}
for z in sys.argv[2:]:
    for capa in ('plaza', 'lomas'):
        md = LUZ[z]; reset(1); mapa.movil.__globals__['MOV'].clear(); sky_and_sun(md); t = Town(md); rn = random.Random(sum(map(ord, z)))
        if capa == 'plaza':
            import andalucia; (andalucia.CERCA.get(z) or getattr(escenas, z))(t, rn); H = round(W * 1.75); camera(W, H, (0, 20, 2.15), (0, -14.0, 2.15), 45, (0, -(1.75 / 2 - HOR)))
        else:
            lejos(z, t, rn, None); H = round(W * .62); camera(W, H, (0, 20, 2.15), (0, -14.0, 2.15), 45, (0, .10))
        bpy.context.scene['alto'] = H
        L = [m for m in mapa.movil.__globals__['MOV'] if m['k'] != 'corte']
        if not any(m['k'] == 'aspas' for m in L): continue
        S = bpy.context.scene; bpy.context.view_layer.update(); ca = S.camera
        o = ca.matrix_world.translation
        from bpy_extras.object_utils import world_to_camera_view as wv
        Q = []
        for i, m in enumerate(L):
            if m['k'] != 'aspas': continue
            w = m['g'].matrix_world; c = w @ m['p']; n = (w.to_3x3() @ Vector((0, -1, 0))).normalized()
            if n.dot(o - c) < 0: n = -n
            pts = [wv(S, ca, w @ (m['p'] + Vector((math.cos(a) * m['r'] * 1.78, 0, math.sin(a) * m['r'] * 1.78)))) for a in np.linspace(0, TAU, 72)]
            x0, x1 = max(0, int(min(p.x for p in pts) * W)), min(W, int(max(p.x for p in pts) * W) + 2); y0, y1 = max(0, int((1 - max(p.y for p in pts)) * H)), min(H, int((1 - min(p.y for p in pts)) * H) + 2)
            q = np.array(posiciones((x0 / W, 1 - y1 / H, x1 / W, 1 - y0 / H)))[y0 * SS:y1 * SS, x0 * SS:x1 * SS]
            a = ((np.abs(q).sum(2) > 0) & (((q - np.array(c)) @ np.array(n)) > .03)).astype(np.uint8) * 255
            a = Image.fromarray(a).resize((x1 - x0, y1 - y0), Image.LANCZOS)
            Q.append(dict(i=i, d=round((c - o).y, 3), b=(x0, y0, x1, y1), a=a)); print(z, capa, i, 'tapa', (x0, y0, x1, y1), int((np.asarray(a) > 128).sum()), flush=True)
        Q.sort(key=lambda q: -q['d'])          # de atrás adelante
        an = max(q['a'].width for q in Q); y = 0; pos = []
        for q in Q: pos.append(y); y += q['a'].height + 4
        im = Image.new('L', (an, y), 0)
        for q, yy in zip(Q, pos): im.paste(q['a'], (0, yy))
        im.convert('RGB').save(f'{P}/img/plaza/tapa-{capa}-{z}.webp', lossless=True, method=6)
        T[f'{capa}-{z}'] = [dict(i=q['i'], b=[round(q['b'][0] / W, 5), round(q['b'][1] / H, 5), round(q['b'][2] / W, 5), round(q['b'][3] / H, 5)], t=[0, round(yy / y, 6), round(q['a'].width / an, 6), round((yy + q['a'].height) / y, 6)]) for q, yy in zip(Q, pos)]
        print(z, capa, [m['k'] + str([round(v, 3) for v in (wv(S, ca, m['g'].matrix_world @ m['p']).x,)]) for m in L], flush=True)
open(F, 'w').write('/* Generado por arte/tapas.py */\nVB.ARTE.tapas = ' + json.dumps(T, separators=(',', ':')) + ';\n')
