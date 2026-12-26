"""La pista: una pestaña de la misma madera lacada que el marco del tablero, con un azulejo apaisado pintado a mano.
   python pista.py <carpeta> <PALABRA>[,<PALABRA>…] [muestras]   ·   python pista.py <carpeta> marco,marco_noche <muestras>
   python pista.py proyecto <carpeta>  (lo pasa a img/pista/). Azulejo y montura comparten encuadre: se superponen tal cual.
"""
import os, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import distance_transform_edt
AQUI = os.path.dirname(os.path.abspath(__file__)); W, H, Z = 1200, 464, 4        # medidas del dibujo y sobremuestreo
AZUL, ORO, VERDE = ('#0d2468', '#2f5fd0'), ('#d98a0e', '#ffc838'), ('#33501a', '#7d9a34')
rgb = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


class Capa:
    """Una mano de color. Al cocerse, el esmalte se encharca en los bordes: ahí oscurece y por dentro aclara."""
    def __init__(s, tinta): s.t = tinta; s.im = Image.new('L', (W * Z, H * Z)); s.d = ImageDraw.Draw(s.im)
    def poli(s, p, v=255): s.d.polygon([((x + W / 2) * Z, (y + H / 2) * Z) for x, y in p], fill=v)
    def bola(s, x, y, r, v=255): s.poli([(x + math.cos(a) * r, y + math.sin(a) * r) for a in np.linspace(0, math.tau, 40)], v)
    def trazo(s, p, w, sim, punta=1.):
        """Pincelada por los puntos p: entra fina, engorda y termina en gota si punta < 1."""
        p = curva(p); n = len(p); t = np.linspace(0, 1, n); an = w / 2 * np.where(t < .62, np.sin(np.minimum(t / .62, 1) * math.pi / 2) ** .8, 1 - (np.maximum(t - .62, 0) / .38) ** 1.7 * punta)
        g = np.gradient(p, axis=0); g /= np.maximum(1e-6, np.hypot(g[:, 0], g[:, 1]))[:, None]; q = np.stack([-g[:, 1], g[:, 0]], 1) * an[:, None]; c = np.concatenate([p + q, (p - q)[::-1]])
        for a, b in sim: s.poli([(x * a, y * b) for x, y in c]); (punta < .6) and s.bola(p[-1][0] * a, p[-1][1] * b, w * .62)
    def hoja(s, x, y, ang, l, a, sim, v=255):
        c, k = math.cos(ang), math.sin(ang); t = np.linspace(0, 1, 26); e = np.sin(math.pi * t ** .72) * a; p = [(x + c * l * u - k * f * z, y + k * l * u + c * f * z) for z, us in ((1, 1), (-1, -1)) for u, f in list(zip(t, e))[::us]]
        for q, b in sim: s.poli([(m * q, n * b) for m, n in p], v)
    def sobre(s, lienzo, ruido):
        m = s.im.resize((W * 2, H * 2), Image.LANCZOS); a = np.asarray(m, np.float32) / 255; b = np.asarray(m.filter(ImageFilter.GaussianBlur(11)), np.float32) / 255; k = np.clip((b - .45) * 1.5 + (ruido - .5) * .55, 0, 1)[..., None]
        return lienzo * (1 - a[..., None]) + (rgb(s.t[0]) * (1 - k) + rgb(s.t[1]) * k) * a[..., None]


def curva(p, n=70):
    """Catmull-Rom por los puntos."""
    p = np.array(p, float); q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); out = []
    for i in range(1, len(q) - 2):
        for t in np.linspace(0, 1, n // (len(p) - 1) + 2, endpoint=False): a, b, c, d = q[i - 1:i + 3]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out + [p[-1]])


def orla():
    """Cartela de lóbulos, con un pico hacia dentro en cada lado: distancia de cada punto del dibujo a su filo."""
    A = [(0, -122, 0), (232, -134, .13), (342, -112, .28), (404, -58, .32), (412, 0, .36)]; q = []
    for (x0, y0, _), (x1, y1, f) in zip(A, A[1:]):
        c = math.hypot(x1 - x0, y1 - y0); nx, ny = (y1 - y0) / c, -(x1 - x0) / c
        for t in np.linspace(0, 1, 30, endpoint=False): b = f * c * (1 - (2 * t - 1) ** 2) ** .62; q.append((x0 + (x1 - x0) * t + nx * b, y0 + (y1 - y0) * t + ny * b))
    q.append(A[-1][:2]); p = q + [(x, -y) for x, y in q[::-1]] + [(-x, -y) for x, y in q] + [(-x, y) for x, y in q[::-1]]
    im = Image.new('L', (W * 2, H * 2)); ImageDraw.Draw(im).polygon([((x + W / 2) * 2, (y + H / 2) * 2) for x, y in p], fill=255); m = np.asarray(im) > 127
    return (distance_transform_edt(~m) - distance_transform_edt(m)) / 2


def dibujo(palabra):
    T4 = [(a, b) for a in (1, -1) for b in (1, -1)]; X2, Y2 = [(1, 1), (1, -1)], [(1, 1), (-1, 1)]; az, oro, ver = Capa(AZUL), Capa(ORO), Capa(VERDE)
    # la cartela: filo azul por fuera y banda dorada por dentro
    o = orla()
    for c, a, b in ((az, 20, 9.5), (oro, 7, -6)): c.im.paste(Image.fromarray((np.clip(np.minimum(a - o, o - b) * 2 + .5, 0, 1) * 255).astype('uint8')).resize((W * Z, H * Z), Image.BICUBIC)); c.d = ImageDraw.Draw(c.im)
    # las cuatro esquinas: flor, dos roleos que abrazan la cartela y hojas
    fx, fy = -497, -140
    for i in range(8): a = i * math.tau / 8 + .2; oro.hoja(fx + math.cos(a) * 56, fy + math.sin(a) * 56, a + math.pi, 44, 15.5, T4)
    for a, b in T4: oro.bola(fx * a, fy * b, 22, 0); az.bola(fx * a, fy * b, 17)
    az.trazo([(-440, -168), (-392, -206), (-318, -210), (-252, -186), (-222, -196), (-232, -216), (-252, -210)], 20, T4, .45)
    az.trazo([(-372, -206), (-344, -178), (-300, -176), (-282, -190)], 14, T4, .5)
    az.trazo([(-566, -122), (-584, -84), (-572, -46), (-540, -36), (-524, -56), (-540, -70)], 18, T4, .45)
    az.trazo([(-560, -200), (-528, -217), (-484, -214)], 14, T4); az.trazo([(-572, -186), (-584, -156), (-578, -130)], 13, T4)
    ver.hoja(-446, -196, .14, 58, 14, T4); ver.hoja(-452, -128, 1.05, 50, 13, T4); ver.hoja(-512, -78, 1.15, 44, 12, T4); ver.hoja(-534, -178, -2.45, 42, 11, T4)
    # palmetas a media altura de cada lado
    for a, l, w in ((0, 74, 12), (.52, 64, 11), (-.52, 64, 11), (1.02, 52, 9.5), (-1.02, 52, 9.5)): az.hoja(0 + math.sin(a) * 14, -146 - math.cos(a) * 8, -math.pi / 2 + a, l, w, X2)
    for a, l, w in ((0, 104, 12.5), (.42, 84, 11), (-.42, 84, 11), (.9, 58, 9), (-.9, 58, 9)): az.hoja(-444 - math.cos(a) * 8, math.sin(a) * 14, math.pi + a, l, w, Y2)
    oro.hoja(0, -126, -math.pi / 2, 40, 13, X2); oro.hoja(-424, 0, math.pi, 44, 13, Y2)
    # el rótulo, a pincel y en el mismo azul
    t = Image.new('L', (W * Z, H * Z)); d = ImageDraw.Draw(t); tam = 216; ruta = f'{AQUI}/fuentes/AbrilFatface-Regular.ttf'
    while True:
        f = ImageFont.truetype(ruta, tam * Z); an = sum(d.textlength(c, f) for c in palabra) + (len(palabra) - 1) * 14 * Z
        if an < 706 * Z: break
        tam -= 4
    x = (W * Z - an) / 2; alto = d.textbbox((0, 0), 'I', f); y = H * Z / 2 - (alto[1] + alto[3]) / 2
    for c in palabra: d.text((x, y), c, 255, f, stroke_width=round(2.6 * Z)); x += d.textlength(c, f) + 14 * Z
    rot = Capa(('#0b1f5e', '#2349b4')); rot.im = t
    rg = np.random.default_rng(4); n = sum(np.asarray(Image.fromarray((rg.random((h, h * 5 // 2)) * 255).astype('uint8')).resize((W * 2, H * 2), Image.BICUBIC), np.float32) / 255 * w for h, w in ((8, .4), (22, .35), (60, .25)))
    base = np.ones((H * 2, W * 2, 3), np.float32) * rgb('#fbf8ee'); base -= (n[..., None] - .5) * np.array([6, 9, 16], np.float32)
    for c in (ver, az, oro, rot): base = c.sobre(base, n)
    # el azul destiñe un pelo en el esmalte blanco
    im = Image.fromarray(np.clip(base, 0, 255).astype('uint8')); return Image.blend(im, im.filter(ImageFilter.GaussianBlur(7)), .16)


def loseta(im, w=3., h=1.16):
    from kit import Mat, mesh, plate, pil_image
    m = Mat('vidriado', rough=.13, coat=1., coatr=.04, sss=.04, ssss=.02); tx = m.image(pil_image(im, 'pista'), 'UV')[0]; m.set('Base Color', tx); m.l.new(tx, m.b.inputs['Emission Color']); m.set('Emission Strength', .30); m.bump(m.noise(2.6, 3), .16, .05)
    nx, ny = 150, 60; b, r = .085, .07; V, F, UV = [], [], []; s = lambda i, n: math.sin((i / n - .5) * math.pi) * .5
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, z = s(i, nx) * w, s(j, ny) * h; ex, ez = w / 2 - abs(x), h / 2 - abs(z)
            if ex < r and ez < r: k = max(r - ex, r - ez) / max(1e-6, math.hypot(r - ex, r - ez)); x, z = math.copysign(w / 2 - r + (r - ex) * k, x), math.copysign(h / 2 - r + (r - ez) * k, z); e = r - math.hypot(r - (w / 2 - abs(x)), r - (h / 2 - abs(z)))
            else: e = min(ex, ez)
            q = min(1, max(0, e) / b); V.append((x, -.10 * math.sqrt(max(0, 1 - (1 - q) ** 2)) - .014 * (1 - (2 * x / w) ** 2) * (1 - (2 * z / h) ** 2), z))
    for j in range(ny):
        for i in range(nx): a = j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1)); UV.append([(V[q][0] / w + .5, V[q][2] / h + .5) for q in F[-1]])
    t = mesh('esmalte', V, F, m, True, UV); c = [(sx * (w / 2 - r) + math.cos(a) * r, sz * (h / 2 - r) + math.sin(a) * r) for sx, sz, a0 in ((1, 1, 0), (-1, 1, .25), (-1, -1, .5), (1, -1, .75)) for a in np.linspace(a0, a0 + .25, 9) * math.tau]
    return [t, plate('barro', [(x * .996, z * .992) for x, z in c], .17, Mat('barro', '#c98a5a', .7), .02, 4, .085)]


def montura(w1, w2, inner, gold):
    """Mismos materiales y perfil que cosas.marco: así parece una pieza del tablero."""
    from kit import Mat, plate, tube
    from cosas import oro
    wd = Mat('laca', w1, .32, coat=.45, coatr=.12); n = wd.noise(3, 6, .6, stretch=(5, 1, 1)); wd.set('Base Color', wd.ramp(n, [(.3, w2), (.7, w1)])); fl = Mat('fondo', inner, .85, sheen=.2); gd = oro('filete', gold)
    def rr(x, z0, z1, r, rb, n=14): return [(cx + q * math.cos(a), cz + q * math.sin(a)) for cx, cz, q, a0 in ((x - r, z1 - r, r, 0), (-x + r, z1 - r, r, .5), (-x + rb, z0 + rb, rb, 1), (x - rb, z0 + rb, rb, 1.5)) for a in np.linspace(a0 * math.pi, (a0 + .5) * math.pi, n)]
    return [plate('aro', rr(1.74, -.98, .82, .25, .05)[::-1], .34, wd, .06, 8, 0., [rr(1.535, -.615, .615, .09, .09)]), plate('suelo', rr(1.6, -.7, .7, .1, .1)[::-1], .06, fl, .01, 2, .12), tube('filete', [(x, -.176, z) for x, z in rr(1.625, -.70, .705, .15, .12, 8)], .022, gd, 5, None, True)]


MARCO = dict(marco=('#b51c34', '#6e0c22', '#4a1030', '#ffc440'), marco_noche=('#4a2a7a', '#26103f', '#1c0b30', '#c9a2ff'))
if __name__ == '__main__':
    if sys.argv[1] == 'proyecto':
        sal = f'{AQUI}/../img/pista'; os.makedirs(sal, exist_ok=True)
        for f in sorted(os.listdir(sys.argv[2])):
            if f.startswith('pista-') and f.endswith('.png'): im = Image.open(f'{sys.argv[2]}/{f}'); im.save(f'{sal}/{f[6:-4]}.webp', quality=88, method=6, alpha_quality=92); print(f, im.size, os.path.getsize(f'{sal}/{f[6:-4]}.webp'))
        sys.exit()
    os.makedirs(sys.argv[1], exist_ok=True)
    for p in sys.argv[2].split(','):
        im = None if p in MARCO else dibujo(p); im and im.save(f'{sys.argv[1]}/dibujo-{p.lower()}.png')
        if len(sys.argv) > 3:
            from kit import reset, studio, ortho, shoot
            reset(int(sys.argv[3])); studio(); loseta(im) if im else montura(*MARCO[p]); ortho(0, -.075, 3.56, 1.88, 1.5, -11); shoot(f'{sys.argv[1]}/pista-{p.lower()}.png'); print('HECHO', p)
