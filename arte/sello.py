"""Los sellos del camino («pata negra» y chorizo): el tampón de madera y la huella de tinta que deja en la tarjeta.
Uso: sello.py huella proyecto [jamon|chorizo]; sello.py tampon carpeta muestras parte partes; sello.py tira carpeta proyecto"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
AQUI = os.path.dirname(os.path.abspath(__file__))


def huella(pro, cual='jamon'):
    """Tinta de tampón: carga más en los cantos, le faltan motas donde el papel no llegó a mojarse y aprieta más de un lado."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFont
    from scipy.ndimage import gaussian_filter as gf, map_coordinates
    S = 1200; c = S / 2; im = Image.new('L', (S, S), 0); d = ImageDraw.Draw(im)
    aro = lambda r, w: d.ellipse((c - r, c - r, c + r, c + r), outline=255, width=w); aro(560, 40); aro(500, 12)
    F = lambda s: ImageFont.truetype(AQUI + '/fuentes/Shrikhand.ttf', s)
    def texto(t, y, an):
        f = F(400); a = f.getbbox(t); f = F(int(400 * an / (a[2] - a[0]))); a = f.getbbox(t); d.text((c - (a[0] + a[2]) / 2, y - (a[1] + a[3]) / 2), t, font=f, fill=255)
    if cual == 'jamon': texto('PATA', 540, 690); texto('NEGRA', 780, 860)
    else: texto('CHORIZO', 790, 880)
    # la silueta de la pieza que da el juego; el jamón, tumbado
    giro, an, cy = (-68, 380, 262) if cual == 'jamon' else (0, 400, 400)
    j = Image.open(f'{pro}/img/ui/{cual}.webp').convert('RGBA').getchannel('A').rotate(giro, expand=True, resample=Image.BICUBIC); j = j.crop(j.point(lambda v: 255 if v > 90 else 0).getbbox()); j = j.resize((an, round(an * j.height / j.width)), Image.LANCZOS).point(lambda v: 255 if v > 128 else 0); im.paste(255, (int(c - an / 2), int(cy - j.height / 2)), j)
    for x in (-130, 0, 130):
        r, y = (44 if x == 0 else 32), 985; d.polygon([(c + x + math.sin(k * math.pi / 5) * r * (1 if k % 2 == 0 else .42), y - math.cos(k * math.pi / 5) * r * (1 if k % 2 == 0 else .42)) for k in range(10)], fill=255)
    rn = np.random.default_rng(7); ruido = lambda s: (lambda n: (n - n.mean()) / n.std())(gf(rn.standard_normal((S, S)), s)); A = np.asarray(im, float) / 255; Y, X = np.mgrid[:S, :S]
    A = map_coordinates(A, [Y + ruido(9) * 1.1, X + ruido(9) * 1.1], order=1); A = np.clip((gf(A, 3) - .42) / .16, 0, 1)
    canto = np.clip(A - gf(A, 14), 0, 1); lado = 1 - .14 * np.clip((X * .5 + Y - S * .75) / S, -.4, 1); motas = np.clip((ruido(3.2) + ruido(11) * .8 + 2.7) / .5, 0, 1); fibra = 1 - .10 * np.clip(ruido(1.6), 0, 2)
    T = A * np.clip(.97 + canto * .3, 0, 1) * lado * motas * fibra; R = np.zeros((S, S, 4), np.uint8); osc = np.clip(canto * 1.3, 0, 1)[..., None]
    R[..., :3] = np.array([206, 20, 44] if cual == 'jamon' else [206, 62, 14]) * (1 - osc) + np.array([150, 6, 30] if cual == 'jamon' else [150, 32, 6]) * osc; R[..., 3] = np.clip(T, 0, 1) * 255
    Image.fromarray(R).resize((330, 330) if cual == 'jamon' else (260, 260), Image.LANCZOS).save(pro + ('/img/ui/sello.webp' if cual == 'jamon' else '/img/ui/sello_chorizo.webp'), quality=84, method=6)


# El movimiento: (cuadro, altura sobre la tarjeta, desplazamiento, ladeo en grados). Con altura None, el canto de la goma apoya en el papel.
# El papel es el plano de la pantalla y el tampón viene de frente. El ladeo va en la diagonal: positivo, el mango hacia arriba a la derecha.
CLAVES = [(0, 2.3, .75, 46), (5, 1.0, .30, 34), (8, None, 0, 21), (11, None, 0, 0), (16, None, 0, 0), (20, None, 0, -17), (23, .75, .15, -8), (27, 2.5, .95, 34)]
CUADROS, COLS, LADO, ANCHO, CENTRO, RADIO = 28, 7, 500, 4.2, .8, .61


def pose(q):
    k = max(i for i, c in enumerate(CLAVES[:-1]) if c[0] <= q); a, b = CLAVES[k], CLAVES[k + 1]; u = (q - a[0]) / (b[0] - a[0]); toca = a[1] is None and b[1] is None
    u = u * u * (3 - 2 * u) if toca else u ** 1.5 if b[1] is None else u ** 1.4 if a[1] is None else u; m = lambda x, y: x + (y - x) * u
    g = math.radians(m(a[3], b[3])); apoyo = RADIO * abs(math.sin(g)); corre = math.copysign(RADIO * (1 - math.cos(g)), g)
    return g, (m(a[1] or 0, b[1] or 0) + apoyo), m(a[2], b[2]) + corre


def tampon(dir_, spp, parte, partes):
    import bpy
    from mathutils import Matrix, Vector
    from cosas import madera
    from premios import metal, reset, studio, lathe, Mat
    s = reset(spp); studio(1.45); os.makedirs(dir_, exist_ok=True)
    w = madera('mango', '#7a2f1c', '#b0522c', '#dc8a52', (6, 6, .7)); w.set('Coat Weight', 1.); o = metal('oro', '#ffbe28', .16); g = Mat('goma', '#b3122c', .55); w2 = madera('pie', '#8a4a22', '#b87440', '#dca066', (9, 1.3, 1.3))
    P = [lathe('goma', [(.0, .0), (.60, .0), (.61, .02), (.61, .07), (.0, .07)], g, 96, 0),
         lathe('pie', [(.0, .07), (.60, .07), (.635, .10), (.64, .20), (.62, .27), (.50, .33), (.30, .38), (.20, .43), (.0, .43)], w2, 96, 90),
         lathe('aro', [(.0, .40), (.20, .40), (.235, .43), (.235, .48), (.20, .51), (.0, .51)], o, 80, 50),
         lathe('mango', [(.0, .50), (.17, .50), (.15, .60), (.135, .78), (.17, .98), (.27, 1.18), (.315, 1.36), (.28, 1.54), (.16, 1.66), (.0, 1.69)], w, 96, 110)]
    e = bpy.data.objects.new('eje', None); s.collection.objects.link(e)
    for p in P: p.parent = e
    # la cámara mira de frente desde el centro de la pantalla: el sello está arriba a la derecha y lo que sobresale del papel se abre hacia allí
    D = 9; ca = bpy.data.cameras.new('cam'); ca.sensor_width = 36; ca.lens = 36 * D / ANCHO; co = bpy.data.objects.new('cam', ca); s.collection.objects.link(co); s.camera = co; co.location = (-1.9, -D, -2.6); co.rotation_euler = (math.pi / 2, 0, 0); ca.shift_x = (CENTRO + 1.9) / ANCHO; ca.shift_y = (CENTRO + 2.6) / ANCHO
    s.render.resolution_x = s.render.resolution_y = LADO; s.render.resolution_percentage = 100; U = Vector((1, 0, 1)).normalized(); F = Vector((0, -1, 0))
    for q in range(parte, CUADROS, partes):
        a, h, d = pose(q); e.matrix_world = Matrix.Translation(U * d + F * (h + .002)) @ Matrix.Rotation(a, 4, F.cross(U)) @ Matrix.Rotation(math.pi / 2, 4, 'X'); s.render.filepath = f'{dir_}/{q:02}.png'; bpy.ops.render.render(write_still=True)


def tira(dir_, pro):
    """Junta los cuadros. La sombra se calcula con la misma postura: al acercarse se cierra, se oscurece y acaba pegada a la goma; no sale de la tarjeta."""
    import numpy as np
    from PIL import Image
    from scipy.ndimage import gaussian_filter as gf
    k = LADO / ANCHO; Y, X = np.mgrid[:LADO, :LADO]; x, z = X / k - ANCHO / 2 + CENTRO, ANCHO / 2 + CENTRO - Y / k; borde = np.clip((.80 - np.maximum(x, z)) / .05, 0, 1); W = Image.new('RGBA', (LADO * COLS, LADO * math.ceil(CUADROS / COLS)))
    lejos = np.clip(np.minimum(np.minimum(X, LADO - 1 - X), np.minimum(Y, LADO - 1 - Y)) / 60, 0, 1)
    for q in range(CUADROS):
        a, h, d = pose(q); c = d * .7071; m = np.zeros((LADO, LADO))
        for al, ra, f in ((h, .63, 1.), (h + 1.2, .32, .45)):      # el pie y, más floja, la bola del mango
            t = c + math.sin(a) * (al - h) * .7071; m = np.maximum(m, f / (1 + 2.2 * h) * gf((np.hypot(x - t - al * .30, z - t + al * .42) < ra).astype(float), k * (.035 + .16 * al)))
        o = Image.new('RGBA', (LADO, LADO), (40, 4, 26, 0)); o.putalpha(Image.fromarray((m * borde * .55 * 255).astype(np.uint8))); o.alpha_composite(Image.open(f'{dir_}/{q:02}.png').convert('RGBA'))
        A = np.array(o); v = min(1, (q + 1) / 4, (CUADROS - q) / 4); A[..., 3] = A[..., 3] * lejos * v; W.paste(Image.fromarray(A), (q % COLS * LADO, q // COLS * LADO))
    W.save(pro + '/img/ui/tampon.webp', quality=80, method=6); print(W.size, os.path.getsize(pro + '/img/ui/tampon.webp') // 1024, 'KB')


if __name__ == '__main__':
    o, *r = sys.argv[1:]
    if o == 'huella': huella(*r)
    elif o == 'tampon': tampon(r[0], int(r[1]), int(r[2]), int(r[3]))
    else: tira(r[0], r[1])
