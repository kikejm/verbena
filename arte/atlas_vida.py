"""Junta los renders de zonas y mapa: fondos, máscaras de vida y atlas de piezas móviles.
Uso: atlas_vida.py renders proyecto [suma]   (renders: carpeta con todos los .png y .json, sin subcarpetas)
Con «suma» basta con los renders de los pueblos nuevos: se añaden a lo que ya hay en img/vivas.webp y js/arte-vida.js."""
import sys, glob, os, json, re
import numpy as np
from PIL import Image, ImageFilter
R, P = sys.argv[1:3]; SUMA = 'suma' in sys.argv[3:]; tot = 0; V = {}; it = []; sys.path.insert(0, os.path.dirname(__file__))
for d in ('plaza', 'mapa'): os.makedirs(f'{P}/img/{d}', exist_ok=True)
def guarda(im, f, **k):
    global tot; im.save(f'{P}/{f}', method=6, **k); tot += os.path.getsize(f'{P}/{f}')
def noche(k, m):
    """De noche se encienden ventanas y farolas: su resplandor sale del canal azul de la máscara."""
    b = m.getchannel('B').point(lambda v: v if v > 60 else 0); w = 300; b = b.resize((w, round(w * b.height / b.width)), Image.BOX); s = [np.asarray(b.filter(ImageFilter.GaussianBlur(r)), float) / 255 * q for r, q in ((1.6, .55), (5, .8), (13, 1.1))]
    a = np.clip(sum(s), 0, 1)[..., None] * np.array([255, 176, 92]); guarda(Image.fromarray(a.astype('uint8')), f'img/plaza/halo-{k}-n.webp', quality=72)
afila = ImageFilter.UnsharpMask(1.1, 45, 2)
for f in sorted(glob.glob(f'{R}/*.png')):
    k = os.path.basename(f)[:-4]
    if k.endswith('-h'):      # resplandor de las luces de cada escenario
        if k.startswith(('plaza-', 'lomas-')) and not k.endswith('-plaza-h') and not re.search(r'-c\d', k): guarda(Image.open(f).convert('RGB'), f'img/plaza/halo-{k[:-2]}.webp', quality=72)
        continue
    if k.endswith('-v'):
        if k.startswith(('plaza-', 'lomas-')): noche(k[:-2], Image.open(f).convert('RGB'))
        k = k[:-2]; im = Image.open(f).convert('RGB'); guarda(im, f'img/mapa/v{k[1:]}.webp' if k[0] == 'z' else f'img/mapa/w{k[1:]}.webp' if k[0] == 'l' and k[1:].isdigit() else f'img/plaza/vida-{k}.webp', quality=70)
    elif re.search(r'-c\d+$', k): it.append((re.sub(r'^l(\d+)-c(\d+)$', lambda m: f'z{m[1]}-{100 + int(m[2])}', re.sub(r'-c(\d+)$', r'-\1', k) if k[1:2].isalpha() or k[0] != 'l' else k), Image.open(f).convert('RGBA'), 0, 0, 1))
    elif k[0] in 'zl' and k[1:].isdigit(): guarda(Image.open(f).convert('RGB').filter(afila), f'img/mapa/{k}.webp', quality=84)
    elif k.startswith(('plaza-', 'lomas-')) and not k.endswith('-plaza'): guarda(Image.open(f).convert('RGBA').filter(afila), f'img/plaza/{k}.webp', quality=85, alpha_quality=90)
    elif k.startswith('nube_'): im = Image.open(f).convert('RGBA'); it.append((k, im.resize((520, round(520 * im.height / im.width)), Image.LANCZOS), -260, -160, 100))
    if os.path.exists(f[:-4] + '.json') and not k.endswith('-v'): q = json.load(open(f[:-4] + '.json')); [c.update(i=100 + c['i']) for c in q if k[0] == 'l' and k[1:].isdigit() and c['k'] == 'corte']; k = 'z' + k[1:] if k[0] == 'l' and k[1:].isdigit() else k; V.update({k: V.get(k, []) + q} if q else {})
if SUMA:                  # las piezas de antes salen del atlas, tal cual
    viejo = Image.open(f'{P}/img/vivas.webp').convert('RGBA'); A = json.loads(open(f'{P}/js/arte-vida.js').read().split('=', 1)[1].strip().rstrip(';')); nuevas = {k for k, *_ in it}
    for k, q in A.items():
        if q and isinstance(q[0], dict): V.setdefault(k, q)
        elif k not in nuevas: x, y, w, h, ox, oy, u = q; it.append((k, viejo.crop((x, y, x + w, y + h)), ox, oy, u))
import vida as _v      # tamaños de cada pieza (centro y unidad en píxeles)
for k, (_, cx, cz, w, h, px) in ({} if SUMA else _v.PIEZAS).items():
    im = Image.open(f'{R}/{k}.png').convert('RGBA'); s = {'rueda': .9, 'globo': .8}.get(k, 1.); u = 100 * px * s; im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS) if s != 1 else im; it.append((k, im, -(w / 2 + cx) * u, -(h / 2 + cz) * u, u))
L = []
for k, im, ox, oy, u in it:
    if SUMA and k not in nuevas: L.append((k, im, ox, oy, u)); continue
    b = im.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox(); b = (max(0, b[0] - 2), max(0, b[1] - 2), min(im.width, b[2] + 2), min(im.height, b[3] + 2)) if ox else (0, 0, *im.size); L.append((k, im.crop(b), ox + b[0], oy + b[1], u))
L.sort(key=lambda a: -a[1].height); W = 1640; x = y = row = 0
for k, im, ox, oy, u in L:
    if x + im.width > W: x = 0; y += row + 4; row = 0
    V[k] = [x, y, im.width, im.height, round(ox, 1), round(oy, 1), round(u, 1)]; x += im.width + 4; row = max(row, im.height)
sh = Image.new('RGBA', (W, y + row), (0, 0, 0, 0))
for k, im, *_ in L: sh.paste(im, tuple(V[k][:2]))
guarda(sh, 'img/vivas.webp', quality=88, alpha_quality=95); open(f'{P}/js/arte-vida.js', 'w').write('/* Generado por arte/atlas_vida.py */\nVB.ARTE.vivas = ' + json.dumps(V, separators=(',', ':')) + ';\n'); print('vivas', sh.size, len(L), 'total', tot // 1024, 'KB')
