"""Lámina de azulejos que se ganan y de los colores de personaje nuevos. Uso: atlas_pieles.py renders proyecto"""
import sys, json, glob, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cosas
from PIL import Image
src, pro = sys.argv[1:3]; L = []; D = {}; W = 1360; x = y = row = 0
for f in sorted(glob.glob(src + '/az_*.png')):
    k = os.path.basename(f)[:-4]; _, fr, px, p, _o = cosas.T[k]; im = Image.open(f).convert('RGBA'); lt = ((fr[0] - fr[2] / 2) * 100, (-fr[1] * math.cos(math.radians(p)) - fr[3] / 2) * 100); u = 100 * px; g = 1.08 if k.startswith('az_piel') and 'noche' not in k else 1.
    lut = [min(255, round(v * g)) for v in range(256)]; r, gg, b, a = im.split(); im = Image.merge('RGBA', [c.point(lut) for c in (r, gg, b)] + [a]); bb = im.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox(); bb = (max(0, bb[0] - 2), max(0, bb[1] - 2), min(im.width, bb[2] + 2), min(im.height, bb[3] + 2)); L.append((k, im.crop(bb), lt[0] * px + bb[0], lt[1] * px + bb[1], u))
for k, im, ox, oy, u in L:
    if x + im.width > W: x = 0; y += row + 4; row = 0
    D[k] = [x, y, im.width, im.height, round(ox, 1), round(oy, 1), round(u, 1), 1]; x += im.width + 4; row = max(row, im.height)
S = Image.new('RGBA', (W, y + row), (0, 0, 0, 0)); [S.paste(im, tuple(D[k][:2])) for k, im, *_ in L]; S.save(pro + '/img/pieles.webp', quality=88, alpha_quality=95, method=6)
open(pro + '/js/arte-pieles.js', 'w').write('/* Generado por arte/atlas_pieles.py */\nObject.assign(VB.ARTE.tablero, ' + json.dumps(D, separators=(',', ':')) + ');\n'); print(S.size, os.path.getsize(pro + '/img/pieles.webp') // 1024, 'KB', len(D)); print(D['az_piel_verde'] if 'az_piel_verde' in D else '')
