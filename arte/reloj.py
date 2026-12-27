"""El reloj de la partida: un plato de la misma madera lacada que el marco del tablero, con su azulejo pintado y
una acanaladura por la que corre la mecha (la pinta el juego encima).
   python reloj.py proyecto [muestras]   →  img/ui/reloj.webp y reloj_noche.webp
Medidas en unidades de Blender; el dibujo abarca 2,2. La acanaladura va de radio .77 a .93."""
import os, sys, math, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from kit import reset, studio, ortho, shoot, Mat, mesh, plate, tube, pil_image
from cosas import oro

N = 1024
MARCO = dict(reloj=('#b51c34', '#6e0c22', '#4a1030', '#ffc440'), reloj_noche=('#4a2a7a', '#26103f', '#1c0b30', '#c9a2ff'))


def azulejo():
    """La cara: esmalte blanco y una greca redonda en azul y oro. Las doce marcas hacen de horas."""
    rg = np.random.default_rng(3)
    n = sum(np.asarray(Image.fromarray((rg.random((s, s)) * 255).astype('uint8')).resize((N, N), Image.BICUBIC), np.float32) / 255 * w for s, w in ((14, .45), (44, .35), (130, .2)))
    base = np.ones((N, N, 3), np.float32) * np.array([252, 248, 236], np.float32); base -= (n[..., None] - .5) * np.array([8, 12, 20], np.float32)
    im = Image.fromarray(np.clip(base, 0, 255).astype('uint8')); d = ImageDraw.Draw(im); C = N / 2
    az, az2, oro_ = (24, 56, 140), (52, 100, 210), (235, 160, 30)
    aro = lambda r, w, c: d.ellipse([C - r, C - r, C + r, C + r], outline=c, width=w)
    P = lambda a, r: (C + math.sin(a) * r, C - math.cos(a) * r)
    aro(498, 20, az); aro(462, 7, oro_); aro(336, 9, az2)
    def petalo(a, r0, r1, an, color):
        t = np.linspace(0, 1, 24); e = np.sin(math.pi * t ** .8) * an
        izq = [P(a + e[i] / (r0 + (r1 - r0) * t[i]), r0 + (r1 - r0) * t[i]) for i in range(len(t))]; der = [P(a - e[i] / (r0 + (r1 - r0) * t[i]), r0 + (r1 - r0) * t[i]) for i in range(len(t))]
        d.polygon(izq + der[::-1], fill=color)
    for h in range(12):
        a = h * math.tau / 12
        if h % 3 == 0:
            for g, l in ((-.085, 74), (0, 108), (.085, 74)): petalo(a + g, 344, 344 + l, 17, az)
            x, y = P(a, 362); d.ellipse([x - 17, y - 17, x + 17, y + 17], fill=oro_)
        else:
            petalo(a, 368, 452, 13, az2)
            x, y = P(a, 360); d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=oro_)
        x, y = P(a + math.tau / 24, 410); d.ellipse([x - 12, y - 12, x + 12, y + 12], fill=az)
    return Image.blend(im, im.filter(ImageFilter.GaussianBlur(4)), .2)


def cara(r, m):
    """Disco vidriado, un pelo abombado."""
    nr, na = 24, 144; V, F, UV = [(0, -.11, 0)], [], []
    for i in range(1, nr + 1):
        q = i / nr; y = -.11 + .06 * q ** 6 + .012 * q * q
        V += [(math.sin(j * math.tau / na) * r * q, y, math.cos(j * math.tau / na) * r * q) for j in range(na)]
    uv = lambda v: (V[v][0] / r / 2 + .5, V[v][2] / r / 2 + .5)
    for j in range(na): F.append((0, 1 + (j + 1) % na, 1 + j))
    for i in range(1, nr):
        a, b = 1 + (i - 1) * na, 1 + i * na
        for j in range(na): F.append((a + j, a + (j + 1) % na, b + (j + 1) % na, b + j))
    for f in F: UV.append([uv(v) for v in f])
    return mesh('esmalte', V, F, m, True, UV)


def plato(im, w1, w2, hondo, filo):
    wd = Mat('laca', w1, .3, coat=.5, coatr=.1); n = wd.noise(3, 6, .6, stretch=(5, 1, 1)); wd.set('Base Color', wd.ramp(n, [(.3, w2), (.7, w1)]))
    fl = Mat('fondo', hondo, .8, sheen=.2); gd = oro('filete', filo)
    O = lambda r, k=180: [(math.cos(a) * r, math.sin(a) * r) for a in np.linspace(0, math.tau, k, endpoint=False)]
    aro = lambda nombre, r, g, y: tube(nombre, [(x, y, z) for x, z in O(r)], g, gd, cyc=True)
    plate('canto', O(1.07), .3, wd, .075, 8, .02, [O(.93)])
    plate('suelo', O(.95), .06, fl, .01, 2, .08)
    plate('labio', O(.79), .24, wd, .045, 6, 0., [O(.715)])
    aro('filete', .99, .019, -.145); aro('filete2', .755, .014, -.125)
    m = Mat('vidriado', rough=.12, coat=1., coatr=.04, sss=.04, ssss=.02); tx = m.image(pil_image(im, 'reloj'), 'UV')[0]; m.set('Base Color', tx); m.l.new(tx, m.b.inputs['Emission Color']); m.set('Emission Strength', .28); m.bump(m.noise(2.6, 3), .14, .05)
    cara(.72, m)


if __name__ == '__main__':
    sal = f'{AQUI}/../img/ui'; im = azulejo(); tmp = tempfile.mkdtemp()
    for k, c in MARCO.items():
        reset(int(sys.argv[2]) if len(sys.argv) > 2 else 64); studio(); plato(im, *c); ortho(0, 0, 2.2, 2.2, 1.6, 0.); shoot(f'{tmp}/{k}.png')
        o = Image.open(f'{tmp}/{k}.png').convert('RGBA'); o.save(f'{sal}/{k}.webp', quality=90, method=6, alpha_quality=94); print(k, o.size, os.path.getsize(f'{sal}/{k}.webp') // 1024, 'KB')
