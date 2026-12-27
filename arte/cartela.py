"""El cuadro de los resultados: madera lacada como el marco del tablero, filetes y remaches dorados y azulejo pintado
a mano en las cuatro esquinas. Se corta en nueve: las esquinas no se deforman y los lados se estiran.
   python cartela.py proyecto [muestras]   →  img/ui/cartela.webp y cartela_noche.webp   (se corta a 112 px)"""
import os, sys, math, tempfile
import numpy as np
from PIL import Image, ImageFilter
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
from kit import reset, studio, ortho, shoot, Mat, plate, tube, ball, pil_image
from cosas import oro
from pista import Capa, rgb, AZUL, ORO, VERDE, W, H
from reloj import MARCO

L = 1.0          # medio lado del cuadro


def azulejo(n=1024):
    """Esmalte blanco, filo azul y oro y una flor con sus roleos en cada esquina. Se dibuja sobre el lienzo de la pista y se recorta cuadrado."""
    Z = 4; T4 = [(a, b) for a in (1, -1) for b in (1, -1)]; az, oro_, ver = Capa(AZUL), Capa(ORO), Capa(VERDE); E = H / 2 - 4          # medio lado útil, en medidas del dibujo
    def caja(c, d, g):
        c.d.rectangle([((-E + d) + W / 2) * Z, ((-E + d) + H / 2) * Z, ((E - d) + W / 2) * Z, ((E - d) + H / 2) * Z], outline=255, width=int(g * Z))
    caja(az, 6, 5); caja(oro_, 15, 2.5)
    f = E - 38
    for i in range(8): a = i * math.tau / 8; oro_.hoja(-f + math.cos(a) * 24, -f + math.sin(a) * 24, a + math.pi, 20, 7, T4)
    for a, b in T4: oro_.bola(-f * a, -f * b, 9, 0); az.bola(-f * a, -f * b, 7.5)
    for s in (0, 1):
        g = lambda p: p if not s else (p[1], p[0])
        az.trazo([g(q) for q in ((-f + 24, -E + 30), (-f + 52, -E + 22), (-f + 78, -E + 30), (-f + 82, -E + 46), (-f + 68, -E + 48))], 8, T4, .45)
        ver.hoja(*g((-f + 30, -E + 50)), .45 if not s else 1.12, 30, 8, T4)
        az.hoja(*g((-f + 92, -E + 28)), 0 if not s else math.pi / 2, 22, 5, T4)
    rg = np.random.default_rng(7)
    ru = sum(np.asarray(Image.fromarray((rg.random((s, s * 5 // 2)) * 255).astype('uint8')).resize((W * 2, H * 2), Image.BICUBIC), np.float32) / 255 * w for s, w in ((8, .4), (22, .35), (60, .25)))
    base = np.ones((H * 2, W * 2, 3), np.float32) * rgb('#fdf6ea'); base -= (ru[..., None] - .5) * np.array([6, 9, 14], np.float32)
    for c in (ver, az, oro_): base = c.sobre(base, ru)
    im = Image.fromarray(np.clip(base, 0, 255).astype('uint8')).crop((W - H, 0, W + H, H * 2)).resize((n, n), Image.LANCZOS)
    return Image.blend(im, im.filter(ImageFilter.GaussianBlur(3)), .15)


def cuadro(im, w1, w2, hondo, filo):
    wd = Mat('laca', w1, .3, coat=.5, coatr=.1); n = wd.noise(3, 6, .6, stretch=(5, 1, 1)); wd.set('Base Color', wd.ramp(n, [(.3, w2), (.7, w1)]))
    gd = oro('filete', filo)
    def rr(x, r, k=14): return [(cx + r * math.cos(a), cz + r * math.sin(a)) for cx, cz, a0 in ((x - r, x - r, 0), (-x + r, x - r, .5), (-x + r, -x + r, 1), (x - r, -x + r, 1.5)) for a in np.linspace(a0 * math.pi, (a0 + .5) * math.pi, k)]
    plate('aro', rr(.985, .2), .2, wd, .05, 8, 0., [rr(.83, .07)])
    for nombre, x, r, g, y in (('filete', .905, .14, .014, -.104), ('filete2', .838, .075, .012, -.085)): tube(nombre, [(a, y, b) for a, b in rr(x, r, 24)], g, gd, cyc=True)
    m = Mat('vidriado', rough=.16, coat=1., coatr=.05, sss=.04, ssss=.02); tx = m.image(pil_image(im, 'cartela'), 'UV')[0]; m.set('Base Color', tx); m.l.new(tx, m.b.inputs['Emission Color']); m.set('Emission Strength', .34); m.bump(m.noise(2.6, 3), .08, .04)
    from kit import mesh
    k = 2; e = .845; V = [(x, -.03, z) for z in (-e, e) for x in (-e, e)]; mesh('esmalte', V, [(0, 1, 3, 2)], m, False, [[(0, 0), (1, 0), (1, 1), (0, 1)]])
    for sx in (-1, 1):
        for sz in (-1, 1):
            cx, cz = sx * .885, sz * .885
            ball('remache', (cx, -.11, cz), .042, gd)
            for i in range(8): a = i * math.tau / 8; ball('perla', (cx + math.cos(a) * .058, -.103, cz + math.sin(a) * .058), .017, gd, 2)


if __name__ == '__main__':
    sal = f'{AQUI}/../img/ui'; im = azulejo(); tmp = tempfile.mkdtemp()
    for k, c in (('cartela', MARCO['reloj']), ('cartela_noche', MARCO['reloj_noche'])):
        reset(int(sys.argv[2]) if len(sys.argv) > 2 else 56); studio(); cuadro(im, *c); ortho(0, 0, 2., 2., 2.4, 0.); shoot(f'{tmp}/{k}.png')
        o = Image.open(f'{tmp}/{k}.png').convert('RGBA'); o.save(f'{sal}/{k}.webp', quality=90, method=6, alpha_quality=94); print(k, o.size, os.path.getsize(f'{sal}/{k}.webp') // 1024, 'KB')
