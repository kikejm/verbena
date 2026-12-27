"""Junta los renders del reparto en hojas WebP (entera y media) y escribe js/arte-cast.js. Uso: atlas_cast.py renders proyecto"""
import sys, json, os, glob, math
import numpy as np
from scipy import ndimage
from PIL import Image
R, P = sys.argv[1:3]; O = f'{P}/img/cast'; os.makedirs(O, exist_ok=True); D = dict(cast={}, acc={}, pieza={}); PX = 3
CH = ['churri', 'boti', 'faro', 'croque', 'dina', 'casta', 'sandi', 'pimi', 'pimi_rojo', 'bere', 'flan', 'poma']; AC = ['cordobes', 'clavel', 'peineta', 'parpusa', 'gafas', 'bigote', 'pajarita', 'verbenera', 'corona', 'gorro', 'antifaz', 'flores', 'estrellas', 'paja', 'hojas']
def ubox(ims, m=3):
    b = [i.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox() for i in ims]; W, H = ims[0].size; return (max(0, min(x[0] for x in b) - m), max(0, min(x[1] for x in b) - m), min(W, max(x[2] for x in b) + m), min(H, max(x[3] for x in b) + m))
def save(im, name, q=90):
    im.save(f'{O}/{name}.webp', quality=q, alpha_quality=95, method=6); im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f'{O}/{name}-m.webp', quality=88, alpha_quality=92, method=6)
def even(v): return (v + 3) // 4 * 4
def grid(ims, box, extra=()):
    w, h = even(box[2] - box[0]), even(box[3] - box[1]); c = 3; n = len(ims); rows = -(-n // c); ew = eh = 0
    G = 8 if extra else 0      # hueco: los párpados son recortes opacos y no deben asomar en el fotograma de al lado
    if extra: ew = even(max(e.width for e in extra)) + G; eh = even(max(e.height for e in extra)) + G
    ec = max(1, (w * c) // ew) if extra else 1; er = -(-len(extra) // ec) if extra else 0; S = Image.new('RGBA', (max(w * c, ew * ec), h * rows + G + eh * er)); 
    for i, m in enumerate(ims): S.paste(m.crop((box[0], box[1], box[0] + w, box[1] + h)), (i % c * w, i // c * h))
    E = []
    for i, m in enumerate(extra): x, y = i % ec * ew, h * rows + G + i // ec * eh; S.paste(m, (x, y)); E.append([x, y, m.width, m.height])
    return S, w, h, E
def hondo(f, ims, box, n):
    """Profundidad en la misma rejilla, a media escala. Fuera de la silueta se prolonga la del borde: el juego la consulta al girar."""
    L = []
    for i, im in enumerate(ims):
        m = Image.open(f'{f}_d{i}.png').convert('RGBA'); a = np.asarray(m); q = ndimage.distance_transform_edt(a[..., 3] < 250, return_distances=False, return_indices=True); L.append(Image.fromarray(a[..., 0][tuple(q)]).resize(im.size, Image.BILINEAR).convert('RGBA'))
    S, w, h, _ = grid(L, box); S.crop((0, 0, w * 3, h * 3)).convert('L').resize((w * 3 // 2, h * 3 // 2), Image.BOX).convert('RGB').save(f'{O}/{n}-d.webp', quality=82, method=6)
for c in CH:
    f = f'{R}/{c}.json'
    if not os.path.exists(f): print('falta', c); continue
    J = json.load(open(f)); ims = [Image.open(f'{R}/{c}_{i}.png').convert('RGBA') for i in range(9)]; cl = [Image.open(f'{R}/{c}_c{i}.png').convert('RGBA') for i in range(9)]; b = ubox(ims); S, w, h, E = grid(ims, b, cl); save(S, c); hondo(f'{R}/{c}', ims, b, c); F = J['frame']
    for a, e in zip(J['a'], E): L = a.pop('lid'); a['l'] = [*e, round(F['x'] + L[0] / PX, 2), round(F['y'] + L[1] / PX, 2)]
    D['cast'][c] = dict(x=round(F['x'] + b[0] / PX, 2), y=round(F['y'] + b[1] / PX, 2), w=w, h=h, a=J['a'], limb=J['limb'], hatw=J['hatw'], er=J['er'])
for c in AC:
    f = f'{R}/{c}.json'
    if not os.path.exists(f): print('falta', c); continue
    J = json.load(open(f)); ims = [Image.open(f'{R}/{c}_{i}.png').convert('RGBA') for i in range(9)]; b = ubox(ims); S, w, h, _ = grid(ims, b); save(S, c); hondo(f'{R}/{c}', ims, b, c); F = J['frame']; D['acc'][c] = dict(x=round(F['x'] + b[0] / PX, 2), y=round(F['y'] + b[1] / PX, 2), w=w, h=h)
if os.path.exists(f'{R}/piezas.json'):
    J = json.load(open(f'{R}/piezas.json')); x = y = rh = 0; S = Image.new('RGBA', (1040, 1400)); items = sorted(J.items(), key=lambda k: -Image.open(f'{R}/{k[0]}.png').height)
    for k, F in items:
        m = Image.open(f'{R}/{k}.png').convert('RGBA'); s = m.width / F['w']; b = ubox([m]); m = m.crop(b)
        if x + m.width + 4 > S.width: x = 0; y += rh; rh = 0
        S.paste(m, (x, y)); D['pieza'][k] = [x, y, m.width, m.height, round(F['x'] + b[0] / s, 2), round(F['y'] + b[1] / s, 2), round(s, 3)]; x = even(x + m.width + 2); rh = max(rh, even(m.height + 2))
    save(S.crop((0, 0, S.width, even(y + rh))), 'piezas')
open(f'{P}/js/arte-cast.js', 'w').write('/* Generado por arte/atlas_cast.py: recortes y anclas de los personajes. No editar a mano. */\nVB.ARTE_CAST = ' + json.dumps(D, separators=(',', ':')) + ';\n')
print({k: len(v) for k, v in D.items()}, sum(os.path.getsize(f) for f in glob.glob(O + '/*')) // 1024, 'KB')
