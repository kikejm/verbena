"""El sello «pata negra» del camino: el tampón de madera y la huella de tinta que deja en la tarjeta.
Uso: sello.py huella proyecto; sello.py tampon salida.png proyecto [muestras]"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
AQUI = os.path.dirname(os.path.abspath(__file__))


def huella(pro):
    """Tinta de tampón: carga más en los cantos, le faltan motas donde el papel no llegó a mojarse y aprieta más de un lado."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFont
    from scipy.ndimage import gaussian_filter as gf, map_coordinates
    S = 1200; c = S / 2; im = Image.new('L', (S, S), 0); d = ImageDraw.Draw(im)
    aro = lambda r, w: d.ellipse((c - r, c - r, c + r, c + r), outline=255, width=w); aro(560, 40); aro(500, 12)
    F = lambda s: ImageFont.truetype(AQUI + '/fuentes/Shrikhand.ttf', s)
    def texto(t, y, an):
        f = F(400); a = f.getbbox(t); f = F(int(400 * an / (a[2] - a[0]))); a = f.getbbox(t); d.text((c - (a[0] + a[2]) / 2, y - (a[1] + a[3]) / 2), t, font=f, fill=255)
    texto('PATA', 540, 690); texto('NEGRA', 780, 860)
    # el jamón: la silueta del que da el juego, tumbado
    j = Image.open(pro + '/img/ui/jamon.webp').convert('RGBA').getchannel('A').rotate(-68, expand=True, resample=Image.BICUBIC); j = j.crop(j.point(lambda v: 255 if v > 90 else 0).getbbox()); j = j.resize((380, round(380 * j.height / j.width)), Image.LANCZOS).point(lambda v: 255 if v > 128 else 0); im.paste(255, (int(c - 190), int(262 - j.height / 2)), j)
    for x in (-130, 0, 130):
        r, y = (44 if x == 0 else 32), 985; d.polygon([(c + x + math.sin(k * math.pi / 5) * r * (1 if k % 2 == 0 else .42), y - math.cos(k * math.pi / 5) * r * (1 if k % 2 == 0 else .42)) for k in range(10)], fill=255)
    rn = np.random.default_rng(7); ruido = lambda s: (lambda n: (n - n.mean()) / n.std())(gf(rn.standard_normal((S, S)), s)); A = np.asarray(im, float) / 255; Y, X = np.mgrid[:S, :S]
    A = map_coordinates(A, [Y + ruido(9) * 1.1, X + ruido(9) * 1.1], order=1); A = np.clip((gf(A, 3) - .42) / .16, 0, 1)
    canto = np.clip(A - gf(A, 14), 0, 1); lado = 1 - .14 * np.clip((X * .5 + Y - S * .75) / S, -.4, 1); motas = np.clip((ruido(3.2) + ruido(11) * .8 + 2.7) / .5, 0, 1); fibra = 1 - .10 * np.clip(ruido(1.6), 0, 2)
    T = A * np.clip(.97 + canto * .3, 0, 1) * lado * motas * fibra; R = np.zeros((S, S, 4), np.uint8); osc = np.clip(canto * 1.3, 0, 1)[..., None]
    R[..., :3] = np.array([206, 20, 44]) * (1 - osc) + np.array([150, 6, 30]) * osc; R[..., 3] = np.clip(T, 0, 1) * 255
    Image.fromarray(R).resize((330, 330), Image.LANCZOS).save(pro + '/img/ui/sello.webp', quality=84, method=6)


def tampon(out, pro, spp):
    from cosas import madera
    from premios import metal, reset, studio, ortho, shoot, lathe, Mat, Image
    reset(spp); studio()
    w = madera('mango', '#7a2f1c', '#b0522c', '#dc8a52', (6, 6, .7)); w.set('Coat Weight', 1.); o = metal('oro', '#ffbe28', .16); g = Mat('goma', '#b3122c', .55); w2 = madera('pie', '#6a3418', '#9c5a2e', '#c98a52', (5, 5, 1.4))
    lathe('goma', [(.0, .0), (.60, .0), (.61, .02), (.61, .07), (.0, .07)], g, 96, 0)
    lathe('pie', [(.0, .07), (.60, .07), (.645, .10), (.65, .20), (.63, .27), (.50, .33), (.30, .38), (.20, .43), (.0, .43)], w2, 96, 90)
    lathe('aro', [(.0, .40), (.20, .40), (.235, .43), (.235, .48), (.20, .51), (.0, .51)], o, 80, 50)
    lathe('mango', [(.0, .50), (.17, .50), (.15, .60), (.135, .78), (.17, .98), (.27, 1.18), (.315, 1.36), (.28, 1.54), (.16, 1.66), (.0, 1.69)], w, 96, 110)
    ortho(0, .84, 1.5, 2.1, 2.2, 20); shoot(out); im = Image.open(out).convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox()); im.thumbnail((260, 380), Image.LANCZOS); im.save(pro + '/img/ui/tampon.webp', quality=88, method=6); print(im.size)


if __name__ == '__main__': huella(sys.argv[2]) if sys.argv[1] == 'huella' else tampon(sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 64)
