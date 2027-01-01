"""A qué distancia está cada cosa de la plaza de Sevilla donde circula el tranvía, para que lo que tiene delante lo tape (js/scene.js).
Uso: hondo.py proyecto   (no repinta el escenario: lo monta y tira una muestra de posiciones). Escribe img/plaza/hondo-sevilla.webp.
Cada píxel vale CERCA / distancia a la cámara (blanco, a CERCA o menos); negro donde no hay nada que tape: cielo y suelo."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, OpenEXR
from PIL import Image
from escenas import *
import andalucia

P = sys.argv[1]; W = 1200; H = round(W * 1.75); SS = 2; CERCA = 8.
CAJA = (.62, .54, 1., 1.14)            # x0, y0, x1, y1 en anchos de la lámina: por donde pasa el tranvía (el mismo recuadro está en js/scene.js)
md = LUZ['sevilla']; S = reset(1); mapa.movil.__globals__['MOV'].clear(); sky_and_sun(md); t = Town(md); andalucia.CERCA['sevilla'](t, random.Random(sum(map(ord, 'sevilla')))); camera(W, H, (0, 20, 2.15), (0, -14.0, 2.15), 45, (0, -(1.75 / 2 - HOR)))
def hijos(o): return [o] + [h for c in o.children for h in hijos(c)]
for m in mapa.movil.__globals__['MOV']:                # el propio tranvía no se tapa a sí mismo
    if m['k'] == 'corte': [setattr(o, 'hide_render', True) for o in hijos(m['g'])]
x0, x1 = int(CAJA[0] * W), int(CAJA[2] * W); y0, y1 = int(CAJA[1] * W), int(CAJA[3] * W)
r = S.render; r.resolution_x, r.resolution_y, r.resolution_percentage = W * SS, H * SS, 100; r.use_border = True; r.use_crop_to_border = False
r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0 / W, x1 / W, 1 - y1 / H, 1 - y0 / H
S.cycles.samples = 1; S.cycles.use_adaptive_sampling = False; S.cycles.use_denoising = False; S.cycles.max_bounces = 0; S.cycles.filter_width = .01; r.film_transparent = True; r.use_compositing = False; S.view_layers[0].use_pass_position = True
r.image_settings.media_type = 'MULTI_LAYER_IMAGE'; r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.filepath = '/tmp/s/m/pos.exr'; bpy.ops.render.render(write_still=True)
ch = {n: np.asarray(v.pixels, np.float32) for p in OpenEXR.File(r.filepath, separate_channels=True).parts for n, v in p.channels.items()}
X, Y, Z = (ch['ViewLayer.Position.' + c][y0 * SS:y1 * SS, x0 * SS:x1 * SS] for c in 'XYZ'); A = ch['ViewLayer.Combined.A'][y0 * SS:y1 * SS, x0 * SS:x1 * SS]
v = np.where((A > .5) & (Z > .25), np.clip(CERCA / np.maximum(Y + 14., .1), 0, 1), 0)
v = v.reshape(y1 - y0, SS, x1 - x0, SS).max((1, 3))    # de cada cuatro muestras, la más cercana
Image.fromarray(np.round(v * 255).astype(np.uint8)).convert('RGB').save(f'{P}/img/plaza/hondo-sevilla.webp', lossless=True, method=6)
print('HECHO', v.shape)
