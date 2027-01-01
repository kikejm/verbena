"""Fondos de las tarjetas de logros, cada uno del material de su nivel. Uso: tarjetas.py proyecto
Bronce batido, plata cepillada, oro pulido en ondas, diamante y rubí tallados en facetas y platino grabado. Del uranio en adelante los dibuja en vivo js/materiales.js."""
import sys, os, math
import numpy as np
from scipy.ndimage import gaussian_filter as G
from scipy.spatial import Delaunay, cKDTree
from PIL import Image
P = sys.argv[1]; W, H = 1040, 300; R = np.random.RandomState(7); Y, X = np.mgrid[0:H, 0:W].astype(float)
def ruido(sx, sy=None, s=0): r = np.random.RandomState(s); a = G(r.randn(H, W), (sy or sx, sx), mode='wrap'); return a / a.std()
def rampa(v, C): v = np.clip(v, 0, 1); p = np.linspace(0, 1, len(C)); return np.stack([np.interp(v, p, [int(c[1 + 2 * k:3 + 2 * k], 16) for c in C]) for k in range(3)], -1)
def luz(h, k=1., d=(-.5, -.7, .75)): gy, gx = np.gradient(h * k); n = np.sqrt(gx ** 2 + gy ** 2 + 1); d = np.array(d) / np.linalg.norm(d); return (-gx * d[0] - gy * d[1] + d[2]) / n, n
def guarda(a, k, q=82): f = f'{P}/img/logros/t_{k}.webp'; Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(f, quality=q, method=6); print(k, os.path.getsize(f) // 1024, 'KB')
bandas = lambda t: .5 + .5 * np.sin((X * .8 + Y * 1.5) / t)

def bronce():
    p = np.stack(np.meshgrid(np.arange(-60, W + 60, 54), np.arange(-60, H + 60, 46)), -1).reshape(-1, 2).astype(float); p[:, 0] += (p[:, 1] / 46 % 2) * 27; p += R.randn(*p.shape) * 9
    d, _ = cKDTree(p).query(np.stack([X.ravel(), Y.ravel()], 1)); h = G((d.reshape(H, W) / 30) ** 2 * 7, 2.4); l, _ = luz(h)      # golpes de martillo: huecos suaves con arista
    v = .44 + (l - l.mean()) * .95 + ruido(110, .7, 4) * .022 + ruido(70, 50, 3) * .035 + (bandas(170) ** 3 - .3) * .20 - Y / H * .10; return rampa(v, ['#45200a', '#80451a', '#b36e34', '#e0a062', '#ffe0b4'])
def plata():
    v = .60 + ruido(120, .55, 5) * .045 + ruido(40, .5, 6) * .03 + (bandas(150) ** 3 - .3) * .24 - Y / H * .14; return rampa(v, ['#68758f', '#9aa6bd', '#c6cfde', '#e8edf5', '#ffffff'])
def oro():
    w = ruido(120, 80, 8) * 30; s = np.sin((X * .55 + Y * 1.3 + w) / 27) * 6 + np.sin((X * .9 - Y * .4 + w * 1.7) / 61) * 9; l, _ = luz(s, 1.); v = .55 + (l - l.mean()) * 1.05 + ruido(60, .6, 9) * .02 - Y / H * .10; return rampa(v, ['#8a4c00', '#cf8408', '#f2b41e', '#ffd95c', '#fff6c8'])
def tallada(C, paso, s, dif, filo, brillo):
    r = np.random.RandomState(s); p = np.stack(np.meshgrid(np.arange(-paso, W + 2 * paso, paso), np.arange(-paso, H + 2 * paso, paso * .86)), -1).reshape(-1, 2).astype(float); p[:, 0] += np.round(p[:, 1] / (paso * .86)) % 2 * paso / 2; p += r.uniform(-.30, .30, p.shape) * paso
    t = Delaunay(p); q = t.find_simplex(np.stack([X.ravel(), Y.ravel()], 1)).reshape(H, W); n = len(t.simplices); base = r.beta(1.6, 1.9, n); ang = r.uniform(0, 6.28, n); v = base[q]; g = (np.cos(ang)[q] * (X % 97 - 48) + np.sin(ang)[q] * (Y % 97 - 48)) / 97
    c = p[t.simplices].mean(1); g = (np.cos(ang)[q] * (X - c[q][..., 0]) + np.sin(ang)[q] * (Y - c[q][..., 1])) / paso; v = v * dif + (1 - dif) * .5 + g * .34
    e = np.zeros((H, W)); e[:, 1:] += q[:, 1:] != q[:, :-1]; e[1:] += q[1:] != q[:-1]; e = G(np.clip(e, 0, 1), .8) * filo; a = rampa(v + .04 * ruido(160, 90, s + 1), C) + e[..., None] * 90
    for i in r.choice(len(p), brillo, False):      # destellos en los vértices
        x, y = p[i]; dx, dy = np.abs(X - x), np.abs(Y - y); k = r.uniform(.6, 1.2); a += (np.exp(-dx / (15 * k) - dy / 1.3) + np.exp(-dy / (15 * k) - dx / 1.3) + .8 * np.exp(-(dx ** 2 + dy ** 2) / (22 * k)))[..., None] * 170
    return a
def platino():
    u = (X * .62 + Y * 1.25 + ruido(260, 180, 15) * 10) / 330; q = u % 1      # franjas de espejo, como un lingote pulido, y rayado fino a buril
    v = .30 + .52 * np.exp(-((q - .30) / .085) ** 2) + .20 * np.exp(-((q - .47) / .03) ** 2) + .24 * np.exp(-((q - .80) / .11) ** 2) - .12 * np.exp(-((q - .60) / .05) ** 2) + ruido(150, .55, 11) * .016
    r = np.sin((X * .62 - Y * 1.05) / 1.9); v = v + np.clip(r - .55, 0, 1) * .10 - Y / H * .08; return rampa(v, ['#1a2238', '#3b4866', '#7382a0', '#bac5d8', '#ffffff'])
for k, a in enumerate((bronce(), plata(), oro(), tallada(['#3fa4e6', '#86cff7', '#bfe8ff', '#e6f7ff', '#ffffff'], 92, 12, .86, .85, 16), platino(), tallada(['#4a0010', '#8c0422', '#c80c34', '#ee2a50', '#ff8a9c'], 104, 21, .80, .55, 9)), 1): guarda(a, k)
# fuera de los niveles: madera lacada (puestos sin medalla) y un relieve gris de azulejo, que se tiñe con el color de la temporada
def laca():
    w = ruido(210, 34, 31) * 2.2; v = .42 + ruido(150, 1.1, 32) * .075 + ruido(60, 2.6, 33) * .045 + np.sin((Y + w * 9) / 7.5) * .045 + (bandas(160) ** 3 - .3) * .20 - Y / H * .12; return rampa(v, ['#2c0614', '#560d28', '#801438', '#a82646', '#d4606a'])
def relieve():
    u, w = (X + Y) / 66 % 1, (X - Y) / 66 % 1; h = (np.sin(math.pi * u) * np.sin(math.pi * w)) ** .3 * 6 - ((u - .5) ** 2 + (w - .5) ** 2 < .035) * 2.2; l, _ = luz(G(h, 1.6)); v = .50 + (l - l.mean()) * .55 + ruido(60, .7, 34) * .012 + (bandas(150) ** 3 - .3) * .14; return np.repeat(np.clip(v, 0, 1)[..., None] * 255, 3, -1)
guarda(laca(), 'm'); guarda(relieve(), 'f')
