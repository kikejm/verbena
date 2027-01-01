"""Junta los renders de cosas.py en láminas. Uso: atlas_cosas.py renders proyecto"""
import sys, json, glob, os, math
sys.path.insert(0, __file__.rsplit('/', 1)[0])
import cosas
import numpy as np
from PIL import Image, ImageFilter
MED = {k: ((f[0] - f[2] / 2) * 100, (-f[1] * math.cos(math.radians(p)) - f[3] / 2) * 100, px) for k, (_, f, px, p, _o) in cosas.T.items()}
src, pro = sys.argv[1:3]; K = lambda *p: sorted(os.path.basename(f)[:-4] for f in glob.glob(src + '/*.png') if any(os.path.basename(f).startswith(x) for x in p)); os.makedirs(pro + '/img/ui', exist_ok=True); M = {}


def luz(k, im):
    """Últimos niveles: los blancos de loza llegan a blanco y los amarillos no se apagan."""
    g = 1.12 if k.startswith('let_blanco') else 1.10 if k in ('az_norm', 'btn_papel', 'redondo_papel', 'panel', 'panel_noche') else 1.07 if k in ('az_sel', 'az_gold', 'az_warm', 'btn_yema', 'redondo_yema', 'gota_arriba', 'gota_abajo', 'pano_crema', 'pano_yema') else 1.
    if k == 'az_gold':      # pan de oro: más claro y con dos destellos en diagonal
        a = np.asarray(im).astype(float) / 255; h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; d = (x + y * .75) / w; c = np.clip(a[..., :3] * [1.24, 1.3, 1.5] + [.03, .05, .04], 0, 1)
        b = (.62 * np.exp(-((d - .52) / .11) ** 2) + .34 * np.exp(-((d - .84) / .045) ** 2))[..., None]; a[..., :3] = 1 - (1 - c) * (1 - b * np.array([1., .92, .55])); return Image.fromarray((a * 255).round().astype('uint8'), 'RGBA')
    if g == 1.: return im
    lut = [min(255, round(255 * (1 - (1 - min(1, v / 255 * g)) ** 1.0))) for v in range(256)]; r, g_, b, a = im.split(); return Image.merge('RGBA', [c.point(lut) for c in (r, g_, b)] + [a])


def resplandor(k, im):
    """Halo de las bombillas encendidas del rótulo: sale de restar las dos tomas."""
    o = Image.open(f"{src}/rotulo_{'b' if k.endswith('a') else 'a'}.png").convert('RGB'); a = np.asarray(im).astype(float) / 255; d = np.clip(a[..., :3] - np.asarray(o) / 255., 0, 1).max(-1) * a[..., 3]; h = im.height; z = 0
    for s, f in ((.012, .5), (.035, .85), (.075, .7)): z = z + f * np.asarray(Image.fromarray((d * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(h * s))) / 255.
    a[..., :3] = 1 - (1 - a[..., :3]) * (1 - np.clip(z, 0, 1)[..., None] * np.array([1., .66, .22]) * .75); return Image.fromarray((a * 255).round().astype('uint8'), 'RGBA')


def parejo(im, m=88):
    """Panel: quita la caída de luz a lo largo de los bordes, que al repetir el motivo dejaba un escalón."""
    from scipy.ndimage import gaussian_filter1d as gs
    a = np.asarray(im).astype(float); h, w = a.shape[:2]; f = slice(round(m * .16), round(m * .24)); v = np.concatenate([a[:, f, :3], a[:, ::-1][:, f, :3]], 1); o = np.concatenate([a[f, :, :3], a[::-1][f, :, :3]], 0).transpose(1, 0, 2); ref = np.median(np.concatenate([v[m:h - m], o[m:w - m]]), (0, 1))
    def g(t, n): q = gs(np.median(t[m:n - m], 1), 9, axis=0, mode='nearest'); return ref / np.concatenate([np.repeat(q[:1], m, 0), q, np.repeat(q[-1:], m, 0)])
    gy, gx = g(v, h), g(o, w); y, x = np.mgrid[0:h, 0:w]; dy, dx = np.minimum(y, h - 1 - y), np.minimum(x, w - 1 - x); k = np.clip((dy - dx) / 24 + .5, 0, 1)[..., None]          # lados: caída vertical; arriba y abajo: horizontal
    a[..., :3] = np.clip(a[..., :3] * (gy[:, None] * k + gx[None] * (1 - k)), 0, 255); return Image.fromarray(a.round().astype('uint8'), 'RGBA')


def altura(ink):
    """Caja de la H: base y altura de mayúscula, en píxeles del render."""
    return Image.open(f'{src}/let_{ink}_07.png').getchannel('A').point(lambda v: 255 if v > 128 else 0).getbbox()


def pack(keys, W, out, scale=lambda k: 1., q=90):
    it = []
    for k in keys:
        im = luz(k, Image.open(f'{src}/{k}.png').convert('RGBA')); l, t, px = MED[k]; b = im.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox(); b = (max(0, b[0] - 2), max(0, b[1] - 2), min(im.width, b[2] + 2), min(im.height, b[3] + 2)); im = im.crop(b); s = scale(k); ox, oy, u = (l * px + b[0]) * s, (t * px + b[1]) * s, px * 100 * s
        if k.startswith('let_'): H = altura(k.split('_')[1]); u = H[3] - H[1]; ox, oy = b[0] - (b[0] + b[2]) / 2, b[1] - (H[1] + H[3]) / 2; ox, oy, u = ox * s, oy * s, u * s
        if s != 1: im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        it.append((k, im, ox, oy, u))
    it.sort(key=lambda a: -a[1].height); x = y = row = 0; pos = {}
    for k, im, ox, oy, u in it:
        if x + im.width > W: x = 0; y += row + 4; row = 0
        pos[k] = [x, y, im.width, im.height, round(ox, 1), round(oy, 1), round(u, 1)]; x += im.width + 4; row = max(row, im.height)
    sh = Image.new('RGBA', (W, y + row), (0, 0, 0, 0))
    for k, im, *_ in it: sh.paste(im, tuple(pos[k][:2]))
    sh.save(f'{pro}/{out}', quality=q, method=6, alpha_quality=95); print(out, sh.size, os.path.getsize(f'{pro}/{out}') // 1024, 'KB'); return pos


os.makedirs(pro + '/img/plaza', exist_ok=True)
M['piezas'] = pack(K('farol_', 'band_', 'nube_', 'aspas', 'toldo'), 1500, 'img/plaza/piezas.webp'); M['tablero'] = pack(K('az_', 'let_', 'pano_', 'marco'), 2048, 'img/tablero.webp')
for k in K('ico_', 'jamon', 'chorizo', 'brazo', 'peana', 'palo', 'cohete', 'medalla', 'estrella', 'rotulo', 'btn_', 'redondo_', 'gota_', 'panel', 'farol_yema', 'toldo'):
    im = luz(k, Image.open(f'{src}/{k}.png').convert('RGBA')); b = im.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox()
    if k.startswith('rotulo'): im = resplandor(k, im); b = Image.open(f'{src}/rotulo_a.png').getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox()
    im = im.crop(b); im = parejo(im) if k.startswith('panel') else im; im.save(f'{pro}/img/ui/{k}.webp', quality=90, method=6); print(k, im.size, end=' ')
M['molinos'] = json.load(open(src + '/molinos.json')) if os.path.exists(src + '/molinos.json') else []
open(pro + '/js/arte-mapa.js', 'w').write('/* Generado por arte/atlas_cosas.py */\nVB.ARTE = ' + json.dumps(M, separators=(',', ':')) + ';\n'); print()
