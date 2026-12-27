"""El reparto en 3D. Cada función construye un cuerpo y devuelve sus piezas y anclas (puntos 3D) para cara, brazos y sombrero."""
from kit import *
from PIL import Image, ImageDraw, ImageFilter


def eyes(z, surf, gap, r=.135, skin=None, tall=1.18, out=.34):
    """Ojos que asoman del cuerpo y párpados cerrados (solo se ven en el pase cerrado)."""
    white = Mat('ojo', '#fffdf9', .1, coat=1., coatr=.02, sss=.35, ssss=.03, sssr=(1., .55, .45)); white.mugre('#8a4a58', .10, .75, .35, .95); white.borde('#fff4ea', .10); E, L = [], []; dark = Mat('pliegue', '#3a0d1f', .6)
    ys = {s: surf(s * gap, z) for s in (-1, 1)}; ym = min(ys.values()) * .6 + max(ys.values()) * .4
    for s in (-1, 1):
        rot = (0, 0, s * .16); y = min(ym + .01, ys[s])
        E.append(ball('ojo', (s * gap, y + r * out, z), (r, r * .74, r * tall), white, 5, rot))
        L.append(ball('parpado', (s * gap, y + r * (out - .04), z), (r * 1.06, r * .80, r * tall * 1.05), skin, 5, rot))
        a = np.linspace(-1.0, 1.0, 9); pts = [(s * gap + math.sin(q) * r * .96, y + r * (out - .04) - math.cos(q) * r * .83, z - r * .30 - math.cos(q) * r * .20) for q in a]
        L.append(tube('pestaña', pts, .013, dark, 5, [.5, .8, 1, 1, 1, 1, 1, .8, .5]))
    return dict(eyes=E, lids=L, eye=(gap, ym + r * (out - .74), z), er=(r, r * tall))


def pack(parts, surf, fz, gap, mz, ck, limb, hat, hatw, sh, hip, neck, skin, r=.135, **k):
    d = eyes(fz, surf, gap, r, skin); d.update(parts=parts, limb=limb, mouth=(0, surf(0, mz) - .005, mz), cheek=(ck[0], surf(*ck) - .005, ck[1]), hat=(0, 0, hat), hatw=hatw, sh=(sh[0], 0, sh[1]), hip=(hip, 0, .36), neck=(0, surf(0, neck) - .02, neck), **k); return d


def faro():
    W, H = 2048, 1024; im = Image.new('RGB', (W, H), '#ec1022'); d = ImageDraw.Draw(im)
    for v, off in [(.13, 0), (.285, .5), (.44, 0), (.595, .5), (.75, 0), (.90, .5)]:
        k = math.sin(math.pi * (.08 + .84 * v)); n = 13; ry = 37 * (.75 + .25 * k); rx = ry / max(.3, k) * 1.12
        for i in range(n):
            u = ((i + off) / n + .5) % 1; du = abs(u - .5)
            if du < .125 and .22 < v < .7: continue
            for q in (-1, 0, 1): x = (u + q) * W; y = H * v; d.ellipse((x - rx, y - ry, x + rx, y + ry), fill='#fff6e8')
    m = Mat('papel', rough=.55, sheen=.15, spec=.35); col = m.image(pil_image(im, 'faro'))[0]; fib = m.noise(38, 5, .6, stretch=(1, 1, .35)); c2 = m.mix(m.ramp(fib, [(.4, 0.), (.8, .3)]), col, '#c8102a', 'MULTIPLY'); m.set('Base Color', c2); m.bump(m.noise(60, 4, .7), .22, .004, m.bump(fib, .22, .008)); m.rug(m.noise(7, 6), .38, .75); lw = m.node('LayerWeight', Blend=.5).outputs['Facing']; m.set('Emission Color', m.mix(m.ramp(lw, [(.0, 1.), (.6, 0.)]), c2, m.mix(.22, c2, '#ff8a20'))); m.set('Emission Strength', m.math('MULTIPLY', m.ramp(m.alto(.35, 1.6), [(.0, .3), (.5, 1.), (1., .35)]), .40)); m.mugre('#5a0418', .07, .8); m.pie('#9a0a30', .35, .8, .6); m.trasluz(.22); m.borde('#ff7a60', .34)
    a, b, cz = .67, .60, .985; ribs = 12
    def fold(t, v, r, z):
        t = (t + math.pi) % TAU - math.pi; face = (1 - smooth01(.45, .85, abs(t))) * smooth01(.60, .72, z) * (1 - smooth01(1.16, 1.28, z)); k = math.cos(v * ribs * TAU) * (1 - .82 * face); return r * (1 + .024 * k) + .004 * noise.noise(Vector((math.sin(t) * 3, math.cos(t) * 3, v * 9))), z
    body = lathe('cuerpo', [(max(.24, a * math.cos(p) ** .86), cz + b * math.sin(p)) for p in np.linspace(-1.27, 1.27, 40)], m, 192, 420, fold)
    gold = Mat('laton', '#ffbe2e', .2, metal=.9, coat=.5); gold.bump(gold.noise(60, 3), .06, .004); parts = [body]
    for z, s in ((cz + b * .955, 1), (cz - b * .955, -1)):
        parts.append(lathe('tapa', [(.0, z + s * .055), (.17, z + s * .055), (.255, z + s * .045), (.272, z + s * .01), (.268, z - s * .035), (.245, z - s * .05), (.0, z - s * .05)], gold, 96, 90, lambda t, v, r, zz: (r * (1 + .014 * math.cos(t * 28)) if r > .2 else r, zz)))
    parts.append(tube('alambre', [(0, 0, 1.60), (.02, 0, 1.68), (.05, 0, 1.74), (.02, 0, 1.80), (-.03, 0, 1.77)], .012, Mat('alambre', '#5a2c3e', .3, metal=.7)))
    th = Mat('hilo', '#ffc62e', .5, sheen=.6)
    for i in range(34):
        t = TAU * i / 34; r = .17; x, y = math.sin(t) * r, -math.cos(t) * r; w = .012 * math.sin(i * 7.3); parts.append(tube('fleco', [(x, y, .43), (x * 1.06 + w, y * 1.06, .36), (x * 1.14 - w, y * 1.14, .255 + .014 * math.sin(i * 3.1))], .013, th, 4, [1, .95, .5]))
    return pack(parts, probe(body), 1.03, .185, .80, (.37, .86), '#d3152c', 1.60, .58, (.60, .93), .17, .60, Mat('piel', '#e81e30', .5, sheen=.2))


def croque():
    m = Mat('rebozado', rough=.7, sss=.18, ssss=.05, sssr=(1., .45, .15)); n1 = m.noise(9, 8, .62); m.set('Base Color', m.ramp(n1, [(.28, '#b9660c'), (.46, '#ea951a'), (.62, '#fbb233'), (.8, '#ffd46e')])); m.set('Base Color', m.mix(m.ramp(m.noise(26, 6, .75), [(.36, .5), (.5, 0.)]), m.base(), '#a8560a', 'MULTIPLY')); m.mugre('#8a3c08', .05, .8, .3, .85); m.pie('#b0560e', -.52, .05, .7); m.bump(m.noise(70, 5, .7), .5, .006, m.bump(m.noise(24, 9, .74), .7, .026)); m.rug(m.noise(14, 5), .34, .85); m.borde('#ffd890', 0.42)
    b = ball('cuerpo', (0, 0, .85), 1, m, 7)
    for v in b.data.vertices:
        c = v.co.copy(); p = 2.5; c = c / (abs(c.x) ** p + abs(c.y) ** p + abs(c.z) ** p) ** (1 / p); v.co = Vector((c.x * .67, c.y * .50, c.z * .545 + .02 * math.sin(c.x * 2.2)))
    b.data.update(); displace(b, lambda c: .022 * noise.fractal(c * 5.5, 1., 2., 4) + .010 * noise.noise(c * 19)); crumb = []
    for i, c in enumerate(('#ffc04a', '#e08e18', '#ffdf96', '#cb7610', '#f3a929', '#ffe7ac')): crumb.append(rock('miga', .021 + .004 * (i % 3), Mat('miga%d' % i, c, .48, sss=.45, ssss=.03, sssr=(1., .55, .2)).mugre('#a85a10', .03, .5, .3, .9), i, 2, .7, (1, .8, .55)))
    b2 = to_mesh(b); random.seed(4)
    face = lambda p, n: not (n.y < -.2 and ((abs(abs(p.x) - .21) < .17 and abs(p.z - .06) < .19) or (abs(p.x) < .17 and -.30 < p.z < -.05 and random.random() < .9)))
    cr = scatter('miga', b2, crumb, 2400, 3, face, (.45, 1.35), .004); skin = Mat('piel', '#f0a328', .55, sss=.3, ssss=.03); skin.set('Base Color', skin.ramp(skin.noise(22, 6, .7), [(.35, '#d9881a'), (.6, '#f7b03a')])); skin.bump(skin.noise(40, 6, .7), .5, .012); skin.borde('#ffd890', 0.38)
    return pack([b2, *cr], probe(b2), .92, .21, .69, (.40, .74), '#e2901a', 1.385, .74, (.62, .80), .2, .47, skin, .142)


def esmalte(m):
    """Vidriado: craquelado finísimo, ondas del torno y zonas donde el barniz quedó más mate."""
    v = m.voronoi(15, 'DISTANCE_TO_EDGE'); m.set('Base Color', m.mix(m.math('MULTIPLY', m.ramp(v, [(.0, .55), (.022, 0.)]), m.ramp(m.noise(2.4, 4), [(.42, 0.), (.62, 1.)])), m.base(), '#a87848', 'MULTIPLY')); m.rug(m.noise(4, 6), .06, .30)
    m.bump(m.noise(26, 4, .6), .05, .010, m.bump(m.noise(7, 4, stretch=(.3, .3, 3)), .20, .022)); m.set('Coat Normal', m.b.inputs['Normal'].links[0].from_socket)


def boti():
    W, H = 4096, 2048; im = Image.new('RGB', (W, H), '#fff8ea'); d = ImageDraw.Draw(im); B, B2, Y = '#1d45cc', '#6a8cf0', '#ffab1c'; Z = lambda z: H * (1 - (z - .30) / 1.18)
    band = lambda z, w, c: d.rectangle((0, Z(z) - w, W, Z(z) + w), fill=c)
    def petal(x, y, r, l, a, c, sx=1.):
        ts = np.linspace(0, 1, 16); p = [(x + (math.cos(a) * l * t - math.sin(a) * r * math.sin(math.pi * t) * s) * sx, y + math.sin(a) * l * t + math.cos(a) * r * math.sin(math.pi * t) * s) for s, tt in ((1, ts), (-1, ts[::-1])) for t in tt]; d.polygon(p, fill=c)
    def flor(x, y, k=1.):
        for i in range(8): petal(x, y, 30 * k, 112 * k, i * TAU / 8 + .39, B if i % 2 else B2)
        d.ellipse((x - 32 * k, y - 32 * k, x + 32 * k, y + 32 * k), fill=Y); d.ellipse((x - 14 * k, y - 14 * k, x + 14 * k, y + 14 * k), fill='#d8641a')
    def rama(x, y, s, k=1.):
        pts = [(x + s * t * 330 * k, y - math.sin(t * 2.6) * 105 * k) for t in np.linspace(.3, 1, 22)]; d.line(pts, fill=B, width=int(11 * k), joint='curve')
        for t in (.45, .62, .8, .97): px, py = x + s * t * 330 * k, y - math.sin(t * 2.6) * 105 * k; petal(px, py, 17 * k, 70 * k, -1.57 + s * .5, B2); petal(px, py, 17 * k, 70 * k, 1.57 - s * .5, B)
        d.ellipse((x + s * 345 * k - 17, y - 60 * k - 17, x + s * 345 * k + 17, y - 60 * k + 17), fill=Y)
    band(.345, 18, B); band(.385, 7, B2); band(.56, 7, B2); band(.60, 14, B); band(1.255, 14, B); band(1.225, 6, B2)
    for i in range(26):
        x = (i + .5) * W / 26; y = Z(.47); d.arc((x - 78, y - 52, x + 78, y + 88), 180, 360, fill=B, width=13); d.ellipse((x - 17, y + 6, x + 17, y + 40), fill=Y); d.ellipse((x - 95, y + 26, x - 63, y + 58), fill=B2)
    for i in range(20):
        x = (i + .5) * W / 20; y = Z(1.32); petal(x, y + 45, 26, 92, -1.57, B if i % 2 else B2)
    for u in (.325, .675): x = u * W; rama(x, Z(.90), 1, 1.25); rama(x, Z(.90), -1, 1.25); flor(x, Z(.90), 1.7)
    for u in (0, 1): flor(u * W, Z(.92), 1.4)
    tex = pil_image(im.filter(ImageFilter.GaussianBlur(1.8)), 'boti')
    m = Mat('loza', rough=.16, coat=1., coatr=.03, sss=.3, ssss=.05, sssr=(1., .88, .76)); col = m.image(tex)[0]; m.set('Base Color', m.mix(m.ramp(m.noise(3.2, 5), [(.4, 0.), (.85, .3)]), col, '#f0cfa0', 'MULTIPLY')); esmalte(m); m.mugre('#b08068', .16, .7); m.pie('#a88890', .28, .9, .75); m.borde('#dfeaff', 0.53)
    prof = [(.0, .30), (.30, .30), (.385, .315), (.40, .36), (.47, .46), (.62, .66), (.685, .92), (.61, 1.18), (.42, 1.36), (.24, 1.45), (.14, 1.475), (.0, 1.48)]
    body = lathe('cuerpo', prof, m, 160, 260, uvz=True); clay = Mat('loza2', '#fff5e4', .16, coat=1., coatr=.03, sss=.3, ssss=.05, sssr=(1., .88, .76)); esmalte(clay); clay.mugre('#c08858', .12, .8); clay.borde('#dfeaff', 0.53); blue = Mat('azul', B, .16, coat=1., coatr=.03)
    parts = [body, tube('asa', [(-.21, 0, 1.40), (-.25, 0, 1.56), (-.13, 0, 1.72), (.06, 0, 1.75), (.20, 0, 1.63), (.21, 0, 1.40)], .066, clay, 14, [1.25, 1, .95, .95, 1, 1.25])]
    for a in (.14, .32, .5, .68, .86): t = a * math.pi; parts.append(ball('gota', (-.235 * math.cos(t), -.058, 1.52 + .215 * math.sin(t)), (.028, .02, .028), blue, 3))
    sp = lathe('pitorro', [(.13, 0), (.10, .10), (.07, .22), (.05, .33), (.058, .36), (.05, .375), (.028, .36), (.02, .30)], clay, 64, 70); sp.location = (.41, -.02, 1.29); sp.rotation_euler = (0, .52, 0)
    mo = lathe('boca', [(.17, 0), (.13, .09), (.115, .17), (.15, .24), (.165, .265), (.15, .28), (.11, .25), (.09, .12)], clay, 64, 70); mo.location = (-.41, -.02, 1.28); mo.rotation_euler = (0, -.52, 0)
    for host, pr in ((mo, [(.150, .235), (.174, .262), (.152, .286)]), (sp, [(.052, .335), (.066, .358), (.050, .38)]), (sp, [(.092, .12), (.098, .135), (.088, .15)])): ra = lathe('filo', pr, blue, 64, 20); ra.location = host.location; ra.rotation_euler = host.rotation_euler; parts.append(ra)
    return pack(parts + [sp, mo], probe(body), 1.0, .19, .78, (.38, .85), '#e6c49a', 1.76, .60, (.61, .92), .18, .56, Mat('piel', '#fff0da', .2, coat=.9, coatr=.04, sss=.3, ssss=.04).borde('#dfeaff', 0.42))


def churri():
    ridges = 8; N = 420
    prof = [(.0, .27), (.20, .28), (.33, .34), (.375, .48), (.365, .8), (.345, 1.2), (.355, 1.6), (.37, 1.83), (.33, 1.98), (.20, 2.05), (.0, 2.06)]
    def star(t, v, r, z):
        t2 = (t + math.pi) % TAU - math.pi; face = (1 - smooth01(.55, 1.0, abs(t2))) * smooth01(.80, .95, z) * (1 - smooth01(1.36, 1.5, z)); k = abs(math.cos((t + .32 * (z - 1.1)) * ridges / 2)) ** .62
        return r * (1 - .20 * (1 - k) * (1 - .75 * face)) + .006 * noise.noise(Vector((math.sin(t) * 4, math.cos(t) * 4, z * 6))), z
    m = Mat('masa', rough=.62, sss=.28, ssss=.06, sssr=(1, .5, .2)); n1 = m.noise(6, 8, .62, stretch=(1, 1, .45)); m.set('Base Color', m.ramp(n1, [(.25, '#b45f14'), (.45, '#e0902c'), (.62, '#f7b551'), (.82, '#ffd487')])); m.set('Base Color', m.mix(m.ramp(m.noise(30, 6, .72, stretch=(1, 1, .5)), [(.34, .55), (.5, 0.)]), m.base(), '#a85a14', 'MULTIPLY')); m.mugre('#7a3208', .20, .9, .35, .9); m.pie('#b8641c', .28, .95, .6); m.bump(m.voronoi(30, stretch=(1, 1, .6)), .35, .008, m.bump(m.noise(34, 8, .72, stretch=(1, 1, .4)), .65, .018)); m.rug(m.noise(9, 6, stretch=(1, 1, .4)), .28, .80); m.borde('#ffd9a0', 0.46)
    body = lathe('cuerpo', prof, m, 256, N, star); P = smooth_path(prof, N); P[:, 0] = np.maximum(P[:, 0], 1e-4)
    sug = Mat('azucar', '#ffffff', .12, trans=.35, ior=1.45, sss=.3, ssss=.01); cubes = []
    for i in range(3): c = box('grano', (0, 0, -50), (.014 + i * .003, .012, .013), sug, .002, 1); cubes.append(to_mesh(c))
    random.seed(2); face = lambda p, n: p.z < 1.72 and not (n.y < -.1 and abs(p.x) < .30 and .93 < p.z < 1.36) and (p.z < .85 or random.random() < .5)
    grains = scatter('grano', body, cubes, 1500, 5, face, (.6, 1.35), .002)
    ch = Mat('choco', '#5a2412', .13, coat=1., coatr=.03, sss=.05, ssss=.02); ch.bump(ch.noise(14, 5), .05, .01, ch.bump(ch.noise(3, 3), .25, .03)); ch.rug(ch.noise(5, 5), .06, .26); ch.mugre('#200804', .10, .7); ch.borde('#ff9a5a', 0.30); seg = 256; V, F = [], []; R = 60
    edge = lambda t: 1.66 - .07 * math.sin(t * 3 + .8) - .10 * max(0, math.sin(t * 5 + 2.2)) ** 2 - .16 * max(0, math.sin(t * 2 + 4.1)) ** 6
    for i in range(R + 1):
        s = i / R
        for j in range(seg):
            t = TAU * j / seg; v0 = float(np.interp(edge(t), P[60:, 1], np.linspace(60 / (N - 1), 1, N - 60))); v = 1 - s * (1 - v0); x = v * (N - 1); r = float(np.interp(x, range(N), P[:, 0])); z = float(np.interp(x, range(N), P[:, 1])); r, z = star(t, v, r, z); th = .042 * max(0, 1 - s ** 9) ** .5 - .004
            up = smooth01(1.85, 2.05, z); V.append(((r * (1 + .02 * (1 - up)) + th * (1 - up)) * math.sin(t), -(r * (1 + .02 * (1 - up)) + th * (1 - up)) * math.cos(t), z + th * up))
    for i in range(R):
        for j in range(seg): k = (j + 1) % seg; F.append((i * seg + j, (i + 1) * seg + j, (i + 1) * seg + k, i * seg + k))
    cho = mesh('choco', V, F, ch); parts = [body, cho, *grains]; random.seed(8)
    for c in ('#ff5a8a', '#ffd23f', '#6fd3f2', '#ffffff', '#8fe07a'):
        fm = Mat('fideo' + c, c, .25, coat=.6); f = to_mesh(tube('fideo', [(-.022, 0, 0), (.022, 0, 0)], .0095, fm, 5)); D.objects[f.name].location = (0, 0, -50); parts += scatter('fideo', to_copy(cho), [f], 11, hash(c) % 97 if False else ord(c[1]), lambda p, n: p.z > 1.74, (.9, 1.2), -.004)
    skin = Mat('piel', '#eea142', .55, sss=.3, ssss=.03); skin.set('Base Color', skin.ramp(skin.noise(18, 6, .7), [(.35, '#d98a2c'), (.6, '#f6b050')])); skin.bump(skin.noise(40, 6, .7), .45, .01); skin.borde('#ffd9a0', 0.38)
    return pack(parts, probe(body), 1.18, .155, .955, (.27, 1.04), '#d4832e', 2.03, .72, (.33, .92), .15, .72, skin, .125)


def to_copy(o): return o


def dina():
    W, H = 2048, 2048; im = Image.new('L', (W, H), 120); d = ImageDraw.Draw(im); nr, nc = 30, 26
    for r in range(nr, -2, -1):
        for c in range(-1, nc + 1): x = (c + (r % 2) / 2) * W / nc; y = H - (r + .5) * H / nr; rx, ry = W / nc * .62, H / nr * 1.05; d.ellipse((x - rx, y - ry, x + rx, y + ry), fill=60); d.ellipse((x - rx * .9, y - ry * .9, x + rx * .9, y + ry * .86), fill=150); d.ellipse((x - rx * .62, y - ry * .5, x + rx * .62, y + ry * .75), fill=205)
    esc = pil_image(im.filter(ImageFilter.GaussianBlur(2.2)), 'escama')
    m = Mat('escama', rough=.2, metal=.35, coat=.9, coatr=.04, film=420.); h = m.image(esc, nc=True)[0]
    sep = m.node('SeparateXYZ'); m.l.new(m.coord('UV'), sep.inputs[0]); u = m.math('ABSOLUTE', m.math('SUBTRACT', sep.outputs[0], .5)); wob = m.math('MULTIPLY', m.math('SUBTRACT', m.noise(4, 3), .5), .05); u2 = m.math('ADD', u, wob)
    belly = m.ramp(u2, [(.0, '#ffffff'), (.085, '#f4fbff'), (.125, '#9fe2f5'), (.19, '#25b3e6'), (.30, '#0d74c4'), (.5, '#0a3f8f')]); m.set('Base Color', m.mix(m.ramp(h, [(.25, .55), (.7, 0.)]), belly, '#0c4f8f', 'MULTIPLY')); lw = m.node('LayerWeight', Blend=.5).outputs['Facing']; m.set('Base Color', m.mix(m.ramp(lw, [(.15, 0.), (.45, .34), (.7, .12), (.95, .4)]), m.base(), m.ramp(m.math('ADD', lw, m.math('MULTIPLY', m.noise(3, 4), .5)), [(.3, '#8af0ff'), (.55, '#c8a0ff'), (.8, '#ff9ad8'), (1., '#7affd8')]))); m.set('Roughness', m.math('ADD', m.ramp(h, [(.25, .42), (.75, .13)]), m.ramp(m.noise(6, 5), [(.35, 0.), (.7, .14)]))); m.bump(m.noise(60, 4), .06, .004, m.bump(h, .6, .017)); m.mugre('#0a2a60', .12, .7); m.pie('#5a86d0', .3, 1.0, .7); m.borde('#a8f0ff', 0.80)
    def fish(t, v, r, z): return r * (1 + .03 * math.cos(2 * t)), z
    body = lathe('cuerpo', [(.0, .30), (.09, .315), (.13, .40), (.26, .62), (.395, .90), (.44, 1.18), (.425, 1.45), (.34, 1.72), (.20, 1.93), (.09, 2.02), (.0, 2.04)], m, 192, 300, fish, .82, uvz=True)
    fin = Mat('aleta', '#2ab4ea', .25, coat=.8, sss=.2, ssss=.03); fin.set('Base Color', fin.ramp(fin.noise(4, 2), [(.3, '#1286cc'), (.7, '#55cdf5')])); fin.bump(fin.noise(10, 5, stretch=(.4, 1, 3)), .3, .01); fin.trasluz(.3); fin.borde('#a8f0ff', 0.66); parts = [body]
    def ray_fin(pts, base, y, s=1):
        for i in range(len(pts)): parts.append(tube('radio', [(base[0] * s, y, base[1]), ((base[0] + pts[i][0]) / 2 * s, y - .01, (base[1] + pts[i][1]) / 2 + .02), (pts[i][0] * s, y, pts[i][1])], .024, fin, 5, [1.1, 1, .45]))
    for s in (-1, 1):
        o = plate('aleta', [(s * .37, 1.36), (s * .52, 1.44), (s * .60, 1.34), (s * .59, 1.18), (s * .50, 1.02), (s * .39, .98)][::s], .03, fin, .014, 4, .03); parts.append(o)
        for k in range(5): z = 1.02 + k * .085; parts.append(tube('radio', [(s * .40, .0, z + .04), (s * (.50 + .05 * math.sin(k)), .0, z + .06), (s * (.575 + .03 * math.sin(k * .8)), .02, z + .03)], .013, fin, 4, [1, .9, .4]))
    dk = Mat('punto', '#0b4a86', .2, coat=.8)
    for s in (-1, 1):
        for k in range(4): z = .80 + k * .155; y = probe(body)(s * .335, z); parts.append(ball('punto', (s * .335, y - .002, z), (.026, .012, .026), dk, 3))
    skin = Mat('piel', '#5cc9ef', .2, metal=.2, coat=.9, coatr=.04).borde('#a8f0ff', 0.57)
    return pack(parts, probe(body), 1.27, .155, 1.05, (.27, 1.12), '#1c93d2', 1.95, .46, (.40, .92), .12, .74, skin, .13)


def dina_tail():
    fin = Mat('cola', '#2ab4ea', .25, coat=.8, sss=.2, ssss=.03); fin.set('Base Color', fin.ramp(fin.noise(4, 2), [(.3, '#0f7cc2'), (.7, '#4cc8f3')])); fin.trasluz(.3); fin.borde('#a8f0ff', 0.66); parts = []
    for s in (-1, 1):
        o = bez([('M', 0, -46), ('C', s * 14, -26, s * 34, -22, s * 54, -2), ('Q', s * 30, 6, s * 16, -8), ('Q', s * 6, -16, 0, -14)]); parts.append(plate('cola', o[::s], .05, fin, .022, 5))
        for k in range(4): a = .15 + k * .085; parts.append(tube('radio', [(0, -.02, .36), (s * a * .55, -.040, .25 - a * .10), (s * a, -.030, .115 - a * .10)], .012, fin, 4, [1.1, 1, .3]))
    return parts


def shell(col, depth=.34, y=0.):
    O = resample(bez([('M', -15, -160), ('C', -24, -146, -42, -147, -55, -128), ('C', -80, -92, -58, -29, 0, -29), ('C', 58, -29, 80, -92, 55, -128), ('C', 42, -147, 24, -146, 15, -160), ('Q', 0, -167, -15, -160)], 24), 160)
    m = Mat('laca', col, .12, coat=1., coatr=.02); w = m.node('TexWave', wave_type='BANDS', bands_direction='X'); m.l.new(m.coord('Object', (1, 1, .22)), w.inputs['Vector']); w.inputs['Scale'].default_value = 3.2; w.inputs['Distortion'].default_value = 7; w.inputs['Detail'].default_value = 5; w.inputs['Detail Scale'].default_value = 1.6
    base = lin(col); dk = tuple(c * .72 for c in base[:3]) + (1,); m.set('Base Color', m.ramp(w.outputs[1], [(.0, dk), (.7, base), (1., base)])); po = m.noise(90, 3, .6, stretch=(1, 1, .05)); m.set('Base Color', m.mix(m.ramp(po, [(.34, .6), (.46, 0.)]), m.base(), dk)); m.mugre('#5a0838', .12, .9, .35, .95); m.pie('#8a1050', .3, .95, .75); m.rug(m.noise(3, 6, .65), .05, .28); m.bump(m.noise(12, 4), .04, .01, m.bump(w.outputs[1], .16, .008)); m.set('Coat Normal', m.node('NewGeometry').outputs['Normal']); m.borde('#ffb0e0', 0.80); o = inflate('concha', O, (0, .88), depth, m, 2.3, 60, .10); o.location.y = y; return o


def casta():
    f = shell('#ff3d86'); f = to_mesh(f); gold = Mat('cordon', '#ffc42c', .4, sheen=.5); tw = gold.node('TexWave'); gold.l.new(gold.coord('Generated', (1, 1, 1)), tw.inputs['Vector']); tw.inputs['Scale'].default_value = 14; gold.mugre('#c87a18', .03, .5); gold.bump(tw.outputs[1], .7, .022); gold.borde('#fff0a0', 0.47); parts = [f]; S = probe(f)
    ring = Mat('talla', '#ffb8d6', .2, coat=.8).mugre('#a02060', .03, .8)
    for rx, rz, w in ((.52, .475, .011), (.475, .43, .006)):
        pts = []
        for i in range(48): t = TAU * i / 48; x, z = math.sin(t) * rx, .885 + math.cos(t) * rz; pts.append((x, S(x, z) - .001, z))
        parts.append(tube('aro', pts, w, ring, 5, None, True))
    for i in range(12):
        t = TAU * (i + .5) / 12; x, z = math.sin(t) * .575, .885 + math.cos(t) * .525
        if z < 1.32 and z > .4: parts.append(ball('clavo', (x, S(x, z), z), (.018, .012, .018), Mat('clavo', '#ffd23f', .2, metal=.8), 3))
    for s in (-1, 1):
        parts.append(tube('lazo', [(0, -.17, 1.55), (s * .16, -.21, 1.69), (s * .33, -.19, 1.66), (s * .30, -.18, 1.52), (s * .14, -.19, 1.50), (0, -.17, 1.55)], .040, gold, 8)); parts.append(tube('cabo', [(0, -.18, 1.55), (s * .10, -.24, 1.44), (s * .15, -.25, 1.33)], .036, gold, 8)); t = lathe('borla', [(.0, .05), (.045, .045), (.05, .0), (.06, -.10), (.0, -.105)], gold, 40, 40, lambda a, v, r, z: (r * (1 + .10 * math.cos(a * 12)), z)); t.location = (s * .155, -.25, 1.30); parts.append(t)
    parts.append(ball('nudo', (0, -.20, 1.55), (.075, .06, .07), gold, 4)); parts.append(tube('cuerda', [(-.17, .0, 1.56), (0, -.12, 1.575), (.17, .0, 1.56)], .034, gold, 8))
    return pack(parts, S, .95, .195, .72, (.38, .80), '#e02a72', 1.52, .60, (.61, .84), .18, .47, Mat('piel', '#ff4a8e', .15, coat=1., coatr=.03).borde('#ffb0e0', 0.57))


def casta_back(): return [shell('#c4205f', .12, .12)]


def sandi():
    A = Vector((0, 0, 2.10)); R = 1.78; ha = .435; r = lambda a, q: (math.sin(a) * q, A.z - math.cos(a) * q)
    O = [r(a, R - .10 * abs(a / ha) ** 5) for a in np.linspace(-ha, ha, 60)] + [r(ha, q) for q in np.linspace(R - .16, .20, 30)] + [(math.sin(t) * .085, 1.915 + math.cos(t) * .05) for t in np.linspace(1.1, -1.1, 16)] + [r(-ha, q) for q in np.linspace(.20, R - .16, 30)]
    b = to_mesh(plate('tajada', O[::-1], .56, None, .085, 8)); 
    mod(b, 'REMESH', mode='VOXEL', voxel_size=.018, use_smooth_shade=True); mod(b, 'SMOOTH', factor=.5, iterations=3); b = to_mesh(b)
    m = Mat('sandia', rough=.24, coat=.7, coatr=.08, sss=.5, ssss=.10, sssr=(1, .32, .26)); geo = m.node('NewGeometry').outputs[0]; vm = m.node('VectorMath', operation='SUBTRACT'); m.l.new(geo, vm.inputs[0]); vm.inputs[1].default_value = A; mu = m.node('VectorMath', operation='MULTIPLY'); m.l.new(vm.outputs[0], mu.inputs[0]); mu.inputs[1].default_value = (1, 0, 1); ln = m.node('VectorMath', operation='LENGTH'); m.l.new(mu.outputs[0], ln.inputs[0]); q = m.math('ADD', m.math('DIVIDE', ln.outputs['Value'], 2.), m.math('MULTIPLY', m.math('SUBTRACT', m.noise(7, 3), .5), .012))
    rind = m.ramp(q, [(.0, '#ff5262'), (.55, '#ff3049'), (.700, '#ff4a56'), (.722, '#ffb3a4'), (.745, '#fbffe2'), (.795, '#d9f5a4'), (.822, '#2fae4d'), (.86, '#0c7a3a')]); 
    st = m.node('TexWave', bands_direction='X'); m.l.new(m.coord('Object'), st.inputs['Vector']); st.inputs['Scale'].default_value = 1.7; st.inputs['Distortion'].default_value = 6; st.inputs['Detail Scale'].default_value = 2.5
    m.set('Base Color', m.mix(m.math('MULTIPLY', m.ramp(q, [(.825, 0.), (.84, 1.)]), m.ramp(st.outputs[1], [(.45, 0.), (.6, 1.)])), rind, '#064f28')); pu = m.ramp(q, [(.68, 1.), (.76, 0.)]); gr = m.voronoi(34); m.set('Base Color', m.mix(m.math('MULTIPLY', pu, m.ramp(gr, [(.05, .5), (.35, 0.)])), m.base(), '#ff8a86')); m.set('Base Color', m.mix(m.math('MULTIPLY', pu, m.ramp(m.noise(5, 6, .65), [(.36, .6), (.55, 0.)])), m.base(), '#e01838', 'MULTIPLY')); m.mugre('#8a0a24', .09, .6); m.pie('#8a98a0', .28, .75, .6); m.set('Roughness', m.mix(pu, m.ramp(m.noise(8, 5), [(.35, .12), (.7, .34)]), m.ramp(gr, [(.05, .10), (.4, .48)]))); m.bump(m.math('MULTIPLY', gr, m.ramp(q, [(.68, 1.), (.76, .06)])), .35, .012, m.bump(m.math('MULTIPLY', m.noise(22, 7, .7), m.ramp(q, [(.70, 1.), (.76, .12)])), .5, .026)); m.borde('#ffd0c0', 0.61); b.data.materials.clear(); b.data.materials.append(m.m); S = probe(b); sm = Mat('pepita', '#2a0f16', .12, coat=1.); parts = [b]
    for x, z, a in [(-.46, .82, .3), (-.27, .68, .15), (.27, .68, -.15), (.46, .82, -.3), (-.13, 1.58, .1), (.12, 1.66, -.12), (-.02, 1.80, 0), (.31, 1.33, -.2), (-.32, 1.36, .2), (0, .62, 0), (.50, .66, -.3), (-.52, .67, .3)]:
        parts.append(ball('hueco', (x, S(x, z) + .012, z), (.044, .02, .064), Mat('hueco', '#d81f3c', .3, coat=.6), 3, (0, a, 0))); parts.append(ball('pepita', (x, S(x, z) - .006, z), (.030, .020, .050), sm, 3, (0, a, 0)))
    sk = Mat('piel', '#ff4254', .24, coat=.7, coatr=.08, sss=.4, ssss=.05); sk.bump(sk.noise(26, 6, .7), .25, .01); sk.borde('#ffd0c0', 0.47)
    return pack(parts, S, 1.06, .175, .84, (.34, .92), '#159a4b', 1.93, .40, (.56, .80), .2, .58, sk, .13)


def piel_huerta(m, tonos, z0, z1, esc):
    """Piel de hortaliza: el color cambia con la altura y en vetas finas a lo largo, con lunares claros y ceras desiguales."""
    f = m.math('ADD', m.math('MULTIPLY', m.alto(z0, z1), .55), m.math('ADD', m.math('MULTIPLY', m.noise(9, 5, .5, stretch=(1, 1, .10)), .34), m.math('MULTIPLY', m.noise(1.6, 3), .20))); m.set('Base Color', m.ramp(f, [(.22, tonos[0]), (.45, tonos[1]), (.74, tonos[2]), (1., tonos[3])], 'EASE'))
    m.set('Base Color', m.mix(m.ramp(m.voronoi(esc), [(.05, .32), (.13, 0.)]), m.base(), tonos[3])); m.rug(m.noise(3.2, 6, .6, stretch=(1, 1, .5)), .07, .34)


def pimi(red=0.):
    a, b2, c, d0 = (('#e01b12', '#ff4a26', '#a30c12', '#ff8a4a') if red else ('#7fb51a', '#a8d92e', '#4f8a0c', '#d8f060'))
    m = Mat('pimiento', rough=.17, coat=1., coatr=.04, sss=.35, ssss=.09, sssr=(1., .25, .1) if red else (.6, 1., .15)); piel_huerta(m, (c, a, b2, d0), .3, 1.6, 34); m.bump(m.noise(48, 4, .6), .05, .006, m.bump(m.noise(4.2, 4, .5, stretch=(1, 1, .22), dist=.5), .34, .05)); m.mugre(c, .22, .9, .3, .95); m.pie(c, .28, .95, .75); m.borde('#ffc8a0' if red else '#f4ffc0', 0.80)
    def lob(t, v, r, z): return r * (1 + .075 * math.cos(3 * t + .5 + z * .5) * smooth01(.3, .7, z) + .03 * noise.noise(Vector((math.sin(t) * 1.7, math.cos(t) * 1.7, z * 1.5)))) + .012 * noise.noise(Vector((math.sin(t) * 5, math.cos(t) * 5, z * 1.6))), z + (.05 * math.cos(3 * t + .5) if r > .1 else 0) * smooth01(1.45, 1.62, z)
    body = lathe('cuerpo', [(.0, .275), (.09, .28), (.20, .36), (.34, .58), (.455, .88), (.515, 1.18), (.505, 1.42), (.42, 1.58), (.26, 1.645), (.12, 1.60), (.0, 1.575)], m, 192, 260, lob, .94)
    for v in body.data.vertices: v.co.x += .05 * math.sin(v.co.z * 2.2 - 1.2) * (1 - smooth01(.8, 1.3, v.co.z))
    st = Mat('rabo', '#5f8f16', .5, sss=.1, ssss=.02); st.set('Base Color', st.ramp(st.noise(12, 4, stretch=(1, 1, .2)), [(.3, '#46700d'), (.7, '#8cbb2f')])); st.mugre('#24440a', .08, .8); st.bump(st.noise(24, 6, .7, stretch=(1, 1, .15)), .6, .014); st.borde('#e8ffb0', 0.57)
    cal = lathe('caliz', [(.0, 1.70), (.07, 1.70), (.12, 1.66), (.20, 1.655), (.25, 1.63), (.24, 1.61), (.0, 1.60)], st, 96, 60, lambda t, v, r, z: (r * (1 + .16 * math.cos(5 * t) * smooth01(.1, .24, r)), z - .03 * smooth01(.14, .25, r)))
    tal = tube('rabo', [(0, 0, 1.64), (-.01, 0, 1.76), (.05, 0, 1.88), (.17, 0, 1.97), (.20, 0, 1.985)], .062, st, 12, [1.15, .85, .8, 1.0, 1.15])
    return pack([body, cal, tal], probe(body), 1.12, .175, .90, (.35, .98), '#6fa51a', 1.62, .66, (.46, .86), .14, .62, Mat('piel', '#e02414' if red else '#8cc422', .18, coat=1., coatr=.04, sss=.3, ssss=.04).borde('#ffc8a0' if red else '#f4ffc0', 0.57))


# ---------------------------------------------------------------- los que se ganan jugando
def bere():
    m = Mat('berenjena', rough=.13, coat=1., coatr=.03, sss=.25, ssss=.07, sssr=(.9, .25, 1.)); piel_huerta(m, ('#3c1478', '#5e24a8', '#7a38ca', '#a878ee'), .1, 1.9, 40); m.set('Base Color', m.mix(m.ramp(m.alto(1.10, 1.52), [(.35, 0.), (1., .75)]), m.base(), '#c49af0')); m.bump(m.noise(44, 4, .6), .04, .006, m.bump(m.noise(4, 4, .5, stretch=(1, 1, .3)), .20, .03)); m.mugre('#1c0644', .16, .9, .3, .95); m.pie('#2c0c60', .28, .85, .7); m.borde('#ff9af0', 0.91)
    body = lathe('cuerpo', [(.0, .275), (.12, .28), (.30, .33), (.47, .47), (.565, .70), (.575, .94), (.51, 1.18), (.41, 1.38), (.315, 1.52), (.22, 1.60), (.0, 1.62)], m, 192, 260, lambda t, v, r, z: (r * (1 + .012 * noise.noise(Vector((math.sin(t) * 1.6, math.cos(t) * 1.6, z * 1.5)))), z), .92)
    st = Mat('rabo', '#4f9a2c', .5, sss=.1, ssss=.02); st.set('Base Color', st.ramp(st.noise(12, 4, stretch=(1, 1, .2)), [(.3, '#2f7a24'), (.7, '#86c24a')])); st.mugre('#123c10', .08, .75); st.bump(st.noise(24, 6, .7, stretch=(1, 1, .15)), .6, .014); st.trasluz(.12); st.borde('#e0ffb0', 0.57); V, F = [], []; n, R = 140, 24
    for i in range(R + 1):                       # cáliz de cinco puntas que se pega al cuerpo
        for j in range(n):
            t = TAU * j / n; pt = max(0, math.cos(2.5 * ((t + .3) % (TAU / 5) - TAU / 10) * 1.0)) ** 1.5; l = (.16 + .30 * pt) * i / R; z = 1.665 - l * .95; rr = float(np.interp(z, [1.18, 1.38, 1.52, 1.60, 1.665], [.535, .435, .345, .25, .02])) + .012 + .02 * (i == R) * 0; V.append((math.sin(t) * rr, -math.cos(t) * rr * .92, z + .012 * math.sin(i / R * math.pi)))
    for i in range(R):
        for j in range(n): F.append((i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n))
    cal = mesh('caliz', V, F, st); mod(cal, 'SOLIDIFY', thickness=.028); tal = tube('rabo', [(0, 0, 1.63), (.01, 0, 1.75), (.07, 0, 1.86), (.17, 0, 1.92), (.20, 0, 1.93)], .058, st, 12, [1.3, .9, .85, 1.05, 1.2])
    return pack([body, cal, tal], probe(body), 1.03, .185, .79, (.37, .85), '#6a2cb4', 1.68, .60, (.57, .84), .17, .57, Mat('piel', '#6e2cba', .16, coat=1., coatr=.04, sss=.2, ssss=.04).borde('#ff9af0', 0.61))


def flan():
    m = Mat('flan', rough=.30, sss=.8, ssss=.16, sssr=(1., .58, .16), coat=.7, coatr=.08); m.set('Base Color', m.mix(m.ramp(m.alto(.3, 1.4), [(.0, .55), (.35, 0.), (.72, 0.), (1., .8)]), m.ramp(m.noise(2.4, 4, .5), [(.3, '#ffd25a'), (.6, '#ffe07a'), (.85, '#ffeca4')]), '#f0a030')); po = m.voronoi(20); hu = m.ramp(po, [(.06, 0.), (.12, 1.)]); m.set('Base Color', m.mix(m.ramp(po, [(.05, .45), (.12, 0.)]), m.base(), '#d88a28')); m.rug(m.noise(5, 6), .14, .42); m.bump(hu, .30, .010, m.bump(m.noise(16, 5, .6), .12, .012)); m.mugre('#c8701a', .16, .6); m.pie('#d08030', .3, .7, .7); m.borde('#fff0b0', 0.65); pf = [(.655, .33), (.665, .38), (.625, .66), (.575, .96), (.525, 1.22), (.497, 1.32), (.455, 1.375)]
    def ond(t, v, r, z): return r * (1 + .022 * math.cos(t * 18) * smooth01(.30, .44, r) * smooth01(.34, .5, z)), z
    b = lathe('cuerpo', [(.0, .28), (.56, .28), (.63, .295), *pf, (.38, 1.39), (.0, 1.392)], m, 216, 260, ond, .92); k = Mat('caramelo', '#8a2f06', .06, coat=1., coatr=.02, sss=.15, ssss=.04); k.set('Base Color', k.ramp(k.noise(3, 4), [(.3, '#3e1604'), (.6, '#74300a'), (.85, '#a04c10')])); lk = k.node('LayerWeight', Blend=.5).outputs['Facing']; k.set('Base Color', k.mix(k.ramp(lk, [(.45, 0.), (.95, .8)]), k.base(), '#d8680c')); k.bump(k.noise(7, 4), .10, .02); k.rug(k.noise(5, 5), .03, .16); k.borde('#ffb060', 0.65); V, F = [], []; n, R = 260, 40; zs = [q[1] for q in pf]; rs = [q[0] for q in pf]
    for i in range(R + 1):                       # caramelo que chorrea
        for j in range(n):
            t = TAU * j / n; dr = max(0, math.sin(t * 7 + .6)) ** 3 * (.17 + .12 * math.sin(t * 3 + 2)) + max(0, math.sin(t * 4 + 2.3)) ** 6 * .10; fr = 1 - .75 * (1 - smooth01(.30, .75, abs((t + math.pi) % TAU - math.pi))); L = .50 + .075 + dr * fr + .012 * math.sin(t * 11); s = L * i / R
            if s < .455: r, z = s, 1.392 + .034 * (1 - (s / .455) ** 6 * .6)
            else: z = 1.41 - (s - .455) * 1.02; r = float(np.interp(z, zs, rs)) * (1 + .022 * math.cos(t * 18) * .8) + .026 * math.sqrt(max(0, 1 - ((s - .455) / (L - .455 + 1e-6)) ** 5)) + .004
            V.append((math.sin(t) * r, -math.cos(t) * r * .92, z))
    for i in range(R):
        for j in range(n): F.append((i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n))
    c = mesh('caramelo', V, F, k); mod(c, 'SMOOTH', factor=.5, iterations=6)
    S = probe(b); return pack([b, c], lambda x, z: S(x, z) - (.05 if z == .90 else 0), .90, .19, .66, (.39, .73), '#f2c04a', 1.43, .68, (.61, .74), .2, .46, Mat('piel', '#ffd870', .32, sss=.7, ssss=.08, sssr=(1., .58, .16), coat=.5, coatr=.12).borde('#fff0b0', 0.47), .14)


def poma():
    """Manzana de feria: caramelo rojo, hilo de oro, virutas y su palo con lazo."""
    m = Mat('caramelo_rojo', '#c8061f', .07, coat=1., coatr=.015, sss=.3, ssss=.08, sssr=(1., .18, .1)); m.set('Base Color', m.mix(m.ramp(m.alto(.35, 1.35), [(.0, .0), (.55, .25), (1., .9)]), m.ramp(m.noise(2.2, 4, .5), [(.3, '#8a0014'), (.7, '#d40a24')]), '#ff2f3a')); m.bump(m.noise(6, 3), .10, .012)
    pf = [(.0, .34), (.20, .30), (.38, .33), (.52, .47), (.61, .68), (.635, .90), (.60, 1.12), (.50, 1.29), (.36, 1.385), (.20, 1.40), (.08, 1.36), (.0, 1.35)]
    def lob(t, v, r, z): return r * (1 + .022 * math.cos(t * 5) * smooth01(.2, .5, r)), z
    body = lathe('cuerpo', pf, m, 216, 240, lob, .93); S = probe(body)
    oro = Mat('hilo_oro', '#ffc23a', .16, metal=.75, coat=1.); oro.set('Emission Color', '#ffb01a'); oro.set('Emission Strength', .08); P = [body]
    zs = [q[1] for q in pf][4:][::-1]; rs = [q[0] for q in pf][4:][::-1]
    def sup(t, z, d=.012): r = float(np.interp(z, zs[::-1] if zs[0] > zs[-1] else zs, rs[::-1] if zs[0] > zs[-1] else rs)) * (1 + .022 * math.cos(t * 5)) + d; return (math.sin(t) * r, -math.cos(t) * r * .93, z)
    P.append(tube('hilo', [sup(TAU * i / 90, 1.235 + .055 * math.sin(TAU * i / 90 * 9), .014) for i in range(90)], .019, oro, 6, None, True))
    rn = random.Random(8); V = [Mat('viruta' + c, c, .2, coat=1.) for c in ('#fff6e8', '#ffd21f', '#35d0c0', '#ff8ac0')]
    for i in range(54):
        t = rn.uniform(0, TAU); z = rn.uniform(1.29, 1.375); a = Vector(sup(t, z, .016)); e = a + Vector((rn.uniform(-1, 1), rn.uniform(-1, 1), rn.uniform(-.35, .35))).normalized() * .045; P.append(tube('v', [a, e], .012, V[i % 4], 3))
    madera = Mat('palo', '#d9a866', .55, coat=.3); madera.bump(madera.noise(30, 4, stretch=(1, 1, .12)), .25, .008); P.append(tube('palo', [(0, 0, 1.33), (.012, 0, 1.62), (.03, 0, 1.94)], .045, madera, 10))
    cinta = Mat('lazo_oro', '#ffbe28', .22, metal=.6, coat=1., sheen=.4)
    for s_ in (-1, 1):
        P.append(tube('lazo', [(.012, -.05, 1.55), (s_ * .15, -.09, 1.66), (s_ * .23, -.08, 1.57), (s_ * .14, -.09, 1.50), (.012, -.06, 1.54)], .026, cinta, 8)); P.append(tube('cola', [(.012, -.06, 1.53), (s_ * .08, -.11, 1.47), (s_ * .15, -.12, 1.385)], .022, cinta, 6, [1, .9, .7]))
    P.append(ball('nudo', (.012, -.07, 1.545), (.045, .035, .04), cinta, 4))
    g = Mat('hoja', '#2c9a44', .35, coat=.5, sss=.15, ssss=.02); P.append(tube('hoja', [(.04, -.02, 1.40), (.20, -.08, 1.52), (.34, -.09, 1.50), (.42, -.08, 1.43)], .055, g, 8, [.25, 1, .8, .04]))
    return pack(P, S, 1.0, .19, .74, (.40, .80), '#b3123f', 1.47, .64, (.60, .86), .19, .46, Mat('piel', '#d20a26', .10, coat=1., coatr=.02, sss=.25, ssss=.06, sssr=(1., .2, .12)).borde('#ffb0a0', .6))


CAST = dict(churri=churri, boti=boti, faro=faro, croque=croque, dina=dina, casta=casta, sandi=sandi, pimi=pimi, bere=bere, flan=flan, poma=poma)
COLOR = dict(churri='#c8702a', boti='#2f55d4', faro='#e8233a', croque='#ff9f1a', dina='#1ea2e0', casta='#ff4a90', sandi='#12a052', pimi='#8cc21c', bere='#7a3cc8', flan='#ffc93a', poma='#d4142e')


# ---------------------------------------------------------------- manos, alpargatas y complementos
def hand(col, pose='abierta'):
    m = Mat('mano', col, .42, sss=.4, ssss=.035, coat=.3, coatr=.22); m.mugre('#5a2030', .05, .55); m.bump(m.noise(30, 5), .10, .006); m.rug(m.noise(8, 5), .30, .55); m.borde('#fff0dc', 0.49); P = [ball('palma', (0, 0, .055), (.088, .058, .095), m, 4)]
    F = ([(-.062, .13, -.30, .115), (-.004, .15, -.02, .135), (.056, .13, .28, .115)] if pose == 'abierta' else [(-.050, .115, -.10, .050), (.0, .125, .0, .055), (.050, .115, .10, .050)])
    for x, z, a, l in F: P.append(tube('dedo', [(x * .8, 0, z - .03), (x + math.sin(a) * l * .5, -.012, z + math.cos(a) * l * .5), (x + math.sin(a) * l, -.02 if pose == 'abierta' else -.05, z + math.cos(a) * l)], .036, m, 8)); e = P[-1].data.splines[0].bezier_points[-1].co; P.append(ball('yema', tuple(e), .036, m, 3))
    a = .95 if pose == 'abierta' else .5; e = (.075 + math.sin(a) * .085, -.02, .035 + math.cos(a) * .085); P.append(tube('pulgar', [(.05, 0, .02), ((.05 + e[0]) / 2 + .015, -.01, .045), e], .035, m, 8)); P.append(ball('yema', e, .035, m, 3)); P.append(ball('muneca', (0, 0, -.02), (.055, .05, .05), m, 3)); return [fuse('mano', P, m, .008, 7)]


def shoe(col):
    m = Mat('lona', col, .75, sheen=.35); w = m.node('TexChecker'); m.l.new(m.coord('Object', 1), w.inputs['Vector']); w.inputs['Scale'].default_value = 130; m.mugre('#2a1030', .05, .7); m.set('Base Color', m.mix(m.ramp(m.noise(9, 6, .7), [(.35, .30), (.6, 0.)]), m.base(), '#a08890', 'MULTIPLY')); m.bump(w.outputs[1], .5, .005); m.borde('#fff0dc', 0.38)
    rope = Mat('yute', '#e6bf7c', .8, sheen=.3); wv = rope.node('TexWave', bands_direction='DIAGONAL'); rope.l.new(rope.coord('Object'), wv.inputs['Vector']); wv.inputs['Scale'].default_value = 16; rope.set('Base Color', rope.ramp(wv.outputs[1], [(.2, '#b98a48'), (.6, '#f0d096')])); rope.mugre('#6a3c14', .03, .8); rope.bump(wv.outputs[1], .9, .014); parts = []
    def foot(t, k): x, y = math.sin(t), -math.cos(t); w = .108 * (1 + .12 * max(0, -y)); return x * w * k, (y * .185 - .03) * k
    for i in range(2): parts.append(tube('suela', [(*foot(TAU * j / 20, 1.05 - .01 * i), .016 + i * .022) for j in range(20)], .0145, rope, 6, None, True))
    V, F = [], []; n, R = 48, 22
    for i in range(R + 1):
        p = i / R * math.pi / 2
        for j in range(n): x, y = foot(TAU * j / n, math.cos(p) ** .62 * .99); fr = smooth01(-.16, .10, y); V.append((x, y, .045 + math.sin(p) * (.066 + .066 * fr)))
    for i in range(R):
        for j in range(n): k = (j + 1) % n; F.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j))
    parts.append(mesh('lona', V, F, m)); w = Mat('cinta', '#fff4e2', .5, sheen=.3)
    parts.append(ball('tobillo', (0, .045, .13), (.058, .058, .05), Mat('hueco', '#3a1626', .8), 3))
    for a, b in ((-.07, .06), (.07, -.06)): parts.append(tube('cinta', [(a, -.03, .115), (a * .3, -.07, .165), (b, .0, .20)], .0105, w, 5))
    return parts


def flower3d(r, cols, layers=9, at=(0, 0, 0)):
    parts = []; m = Mat('petalo' + cols[0], cols[0], .5, sss=.3, ssss=.03, sssr=(1, .2, .2), sheen=.4); lw = m.node('LayerWeight'); lw.inputs[0].default_value = .35; m.set('Base Color', m.mix(m.ramp(lw.outputs[1], [(.1, 0.), (.8, 1.)]), cols[0], cols[1])); rnd = random.Random(3)
    for k in range(layers):
        q = r * (1 - k / layers * .86); h = .16 * r + k * r * .10; n, R = 220, 14; ph = rnd.random() * 6; V, F = [], []; pet = max(4, 11 - k)
        for i in range(R + 1):
            s = i / R
            for j in range(n):
                t = TAU * j / n; ruf = math.sin(t * pet + ph) * .075 + math.sin(t * pet * 2.3 + ph * 2) * .04 + math.sin(t * 41 + ph) * .014; rr = q * s * (1 + ruf * s * s); y = -(h + r * (.18 + k * .07) * s ** 2 * 1.1 + ruf * r * 1.1 * s ** 3); V.append((at[0] + math.sin(t) * rr, at[1] + y, at[2] + math.cos(t) * rr))
        for i in range(R):
            for j in range(n): F.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
        o = mesh('petalo', V, F, m); mod(o, 'SOLIDIFY', thickness=.006); parts.append(o)
    c = ball('centro', (at[0], at[1] - r * 1.42, at[2]), (r * .27, r * .30, r * .27), m, 6); displace(c, lambda v: .16 * abs(noise.noise(v * 3.4)) + .05 * noise.noise(v * 9)); parts.append(c); return parts


def cordobes():
    f = Mat('fieltro', '#2c1522', .85, sheen=.5, sheenr=.4); f.bump(f.noise(60, 5, .7), .15, .004); br = Mat('cinta', '#e0162c', .35, sheen=.4, coat=.2); g = Mat('hebilla', '#ffc42c', .2, metal=.9)
    h = lathe('sombrero', [(.0, .0), (.30, .0), (.52, .005), (.60, .025), (.612, .045), (.60, .058), (.52, .040), (.33, .035), (.305, .06), (.298, .20), (.292, .30), (.272, .335), (.20, .345), (.0, .348)], f, 160, 200, None, .86); b = lathe('cinta', [(.304, .045), (.316, .06), (.312, .125), (.300, .14)], br, 160, 30, None, .86)
    rim = lathe('ribete', [(.600, .022), (.618, .045), (.600, .064)], br, 160, 14, None, .86); return [h, b, rim, tube('hebilla', [(.10, -.262, .06), (.18, -.245, .06), (.18, -.243, .125), (.10, -.26, .125)], .009, g, 5, None, True)]


def clavel():
    P = flower3d(.20, ('#f0112f', '#ff6f86')); g = Mat('hoja', '#2c9a44', .45, coat=.3, sss=.1, ssss=.02)
    for a, l in ((2.5, .27), (3.6, .24), (1.7, .2)): e = (math.sin(a) * l, .02, math.cos(a) * l); P.append(tube('hoja', [(0, .01, 0), (e[0] * .6, -.02, e[2] * .6), e], .035, g, 6, [.8, 1, .05]))
    return P


def peineta():
    m = Mat('carey', '#b4500f', .12, coat=1., coatr=.02, trans=.25, sss=.3, ssss=.05); m.set('Base Color', m.ramp(m.noise(4.5, 3, .5), [(.35, '#4a1606'), (.5, '#b9560f'), (.66, '#ffb33d')])); O = resample(bez([('M', -20, 4), ('C', -56, -30, -36, -62, 0, -64), ('C', 36, -62, 56, -30, 20, 4), ('Q', 0, 10, -20, 4)], 30), 220); O = [(x * (1 + .035 * math.cos(i / 220 * TAU * 22)), z * (1 + .035 * math.cos(i / 220 * TAU * 22))) for i, (x, z) in enumerate(O)]; H = []
    def hole(cx, cz, a, b, r, n=26): H.append([(cx + math.cos(t) * a * math.cos(r) - math.sin(t) * b * math.sin(r), cz + math.cos(t) * a * math.sin(r) + math.sin(t) * b * math.cos(r)) for t in np.linspace(0, TAU, n, endpoint=False)][::-1])
    for R, n, a, b in ((.50, 9, .030, .030), (.375, 7, .034, .022), (.245, 5, .030, .018)):
        for i in range(n): t = ((i + .5) / n * 2 - 1) * (1.08 if R > .4 else .95); hole(math.sin(t) * R * .82, math.cos(t) * R + .02, a, b, math.pi / 2 - t)
    P = [plate('peineta', O[::-1], .055, m, .012, 5, 0, H)]
    for k in range(7): x = -.17 + k * .056; P.append(tube('pua', [(x, 0, .02), (x * 1.05, 0, -.10)], .014, m, 5, [1, .5]))
    return P


def parpusa():
    im = Image.new('RGB', (1024, 1024), '#f7f2ea'); d = ImageDraw.Draw(im); n = 22; q = 1024 / n
    for i in range(n):
        for j in range(n):
            if (i + j) % 2: d.rectangle((i * q, j * q, i * q + q, j * q + q), fill='#2b1420')
            elif i % 2: d.polygon([(i * q, j * q), (i * q + q * .5, j * q), (i * q, j * q + q * .5)], fill='#2b1420')
    m = Mat('pana', rough=.85, sheen=.35); m.set('Base Color', m.image(pil_image(im, 'cuadros'), 'Object')[0]); tn = next(q for q in m.n if q.type == 'TEX_IMAGE'); tn.projection = 'BOX'; tn.projection_blend = .25; mp = m.node('Mapping'); m.l.new(m.coord('Object'), mp.inputs[0]); mp.inputs['Scale'].default_value = (.62, .55, .30); m.l.new(mp.outputs[0], tn.inputs['Vector']); m.bump(m.noise(70, 4, .7), .2, .004); dk = Mat('visera', '#2b1420', .35, sheen=.3, coat=.3)
    c = ball('gorra', (.02, .02, .15), (.44, .38, .19), m, 6)
    for v in c.data.vertices:
        if v.co.z < -.35: v.co.z = -.35 - (v.co.z + .35) * .1
        v.co.x += .10 * max(0, v.co.z)
    band = lathe('banda', [(.37, .02), (.395, .05), (.395, .10), (.37, .12)], dk, 128, 24, None, .86); V, F = [], []; n, R = 60, 14
    for i in range(R + 1):
        for j in range(n + 1): t = (j / n - .5) * 2.3; r = .37 + .24 * (i / R) * math.cos(t * .72) ** .7; V.append((math.sin(t) * r + .02, -math.cos(t) * r * .95, .055 - .10 * (i / R) ** 1.5 - .05 * abs(math.sin(t)) ** 2))
    for i in range(R):
        for j in range(n): a = i * (n + 1) + j; F.append((a, a + 1, a + n + 2, a + n + 1))
    v = mesh('visera', V, F, dk); mod(v, 'SOLIDIFY', thickness=.03); mod(v, 'BEVEL', width=.01, segments=3); return [c, band, v, ball('boton', (.055, .02, .345), (.035, .035, .02), dk, 3)]


def gafas():
    k = Mat('pasta', '#1a0a14', .08, coat=1., coatr=.01); le = Mat('cristal', '#1c0d2a', .03, coat=1., coatr=.0, spec=.8); g = le.node('TexGradient'); mp = le.node('Mapping'); le.l.new(le.coord('Generated'), mp.inputs['Vector']); mp.inputs['Rotation'].default_value = (0, math.pi / 2, 0); le.l.new(mp.outputs[0], g.inputs[0]); le.set('Base Color', '#2a1140'); P = []
    for s in (-1, 1):
        O = [(s * .20 + math.copysign(abs(math.cos(t)) ** .55, math.cos(t)) * .172, math.copysign(abs(math.sin(t)) ** (.45 if math.sin(t) > 0 else .8), math.sin(t)) * .145) for t in np.linspace(0, TAU, 64, endpoint=False)]; P.append(tube('aro', [(x, -.02 - .05 * (1 - (x / .4) ** 2), z) for x, z in O[::2]], .026, k, 8, None, True)); l = inflate('lente', O, (s * .20, 0), .045, le, 2, 24, .01); l.location.y = -.03; P.append(l); P.append(ball('tachuela', (s * .335, -.045, .10), (.018, .012, .012), Mat('plata', '#ffffff', .1, metal=1.), 3)); P.append(tube('patilla', [(s * .36, -.02, .08), (s * .42, .10, .09), (s * .46, .36, .08)], .022, k, 6))
    P.append(tube('puente', [(-.045, -.07, .055), (0, -.085, .085), (.045, -.07, .055)], .024, k, 8)); return P


def bigote():
    m = Mat('pelo', '#2a0f18', .38, coat=.3, sheen=.3); rnd = random.Random(5); P = []
    for s in (-1, 1):
        for i in range(130):
            a = i / 130; u = rnd.random(); w = math.sqrt(u) * rnd.choice((-1, 1)); q = lambda t, th: (s * (.31 * t), -.05 - .035 * math.sqrt(max(0, 1 - w * w)) * math.sin(math.pi * min(1, t * 1.1 + .12)), .0 + .055 * math.sin(t * 5.2 + .1) * -1 * (1 - t * .3) + (t > .55) * (t - .55) ** 2 * 1.05 + w * th * math.sin(math.pi * min(1, .22 + t * .78)) ** .8)
            e = .80 + .2 * rnd.random(); P.append(tube('pelo', [q(t, .062) for t in np.linspace(.0, e, 7)], .0085, m, 3, [.7, 1, 1, 1, .9, .7, .2]))
    return P


def pajarita():
    im = Image.new('RGB', (1024, 1024), '#2450e0'); d = ImageDraw.Draw(im)
    for i in range(-1, 9):
        for j in range(-1, 9): x, y = (i + (j % 2) / 2) * 130 + 40, j * 130 + 40; d.ellipse((x - 27, y - 27, x + 27, y + 27), fill='#ffffff')
    m = Mat('raso', rough=.3, sheen=.5, coat=.35, coatr=.2); m.set('Base Color', m.image(pil_image(im, 'topos'), 'Object')[0]); P = []
    tn = next(n for n in m.n if n.type == 'TEX_IMAGE'); mp = m.node('Mapping'); m.l.new(m.coord('Object'), mp.inputs[0]); mp.inputs['Rotation'].default_value = (math.pi / 2, 0, 0); mp.inputs['Scale'].default_value = (1.9,) * 3; mp.inputs['Location'].default_value = (.5, .5, .5); m.l.new(mp.outputs[0], tn.inputs['Vector']); mk = m.noise(5, 3, stretch=(1, 1, 5)); m.bump(mk, .35, .02)
    for s in (-1, 1): P.append(inflate('ala', resample(bez([('M', s * 2, -3), ('C', s * 10, -8, s * 20, -16, s * 29, -15), ('Q', s * 35, 0, s * 29, 15), ('C', s * 20, 16, s * 10, 8, s * 2, 3), ('Q', 0, 0, s * 2, -3)])[::1], 120)[::s], (s * .20, 0), .075, m, 2.2, 30, .03))
    P.append(ball('nudo', (0, -.05, 0), (.062, .055, .075), Mat('nudo', '#1c3fc4', .3, sheen=.5, coat=.35), 4)); return P


# ---------------------------------------------------------------- premios del camino y de las temporadas
def verbenera():
    W, H = 1024, 512; im = Image.new('RGB', (W, H), '#fff6e6'); d = ImageDraw.Draw(im); cols = ['#e8233a', '#ffc62e', '#2f62e8', '#1fa862']
    for i in range(-8, 24): x = i * W / 8; d.polygon([(x, 0), (x + W / 16, 0), (x + W / 16 + 260, H), (x + 260, H)], fill=cols[i % 4])
    m = Mat('cartulina', rough=.38, coat=.3); m.set('Base Color', m.image(pil_image(im, 'gorrito'))[0]); c = lathe('cono', [(.265, .0), (.27, .01), (.014, .62), (.0, .625)], m, 120, 80, None, .92); go = Mat('oro', '#ffc32c', .2, metal=.9, coat=.4)
    r = tube('goma', [(math.sin(t) * .27, -math.cos(t) * .25, .012) for t in np.linspace(0, TAU, 40, endpoint=False)], .020, go, 8, None, True); P = [c, r]; rn = random.Random(4); hb = [Mat('fl' + q, q, .5, sheen=.5) for q in ('#ffcf3b', '#e8233a', '#ffffff')]
    for i in range(90):
        v = Vector((rn.gauss(0, 1), rn.gauss(0, 1), rn.gauss(0, 1) + .25)).normalized(); P.append(tube('fleco', [(0, 0, .62), tuple(v * .07 + Vector((0, 0, .63))), tuple(v * .135 + Vector((0, 0, .625)))], .010, hb[i % 3], 3, [1, .9, .5]))
    return P


def corona():
    g = Mat('oro', '#ffbe26', .16, metal=1., coat=.6); g.bump(g.noise(26, 3), .10, .004); P = [lathe('aro', [(.300, .0), (.322, .012), (.316, .030), (.312, .10), (.322, .118), (.300, .130), (.286, .12), (.286, .01)], g, 160, 60, None, .92)]
    V, F = [], []; n, R = 400, 10
    for i in range(R + 1):
        for j in range(n):
            t = TAU * j / n; k = abs(((j / n * 8) % 1) - .5) * 2; h = .115 + (.05 + .20 * (1 - k) ** 1.25) * i / R; r = .300 + .07 * (h - .1) / .25; V.append((math.sin(t + TAU / 16) * r, -math.cos(t + TAU / 16) * r * .92, h))
    for i in range(R):
        for j in range(n): F.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    o = mesh('puntas', V, F, g); mod(o, 'SOLIDIFY', thickness=.018); P.append(o); gm = [Mat('gema' + c, c, .04, coat=1., coatr=.0, sss=.2, ssss=.03) for c in ('#e8142e', '#1f5fe8', '#12a458')]
    for q in range(8):
        t = TAU * q / 8; r = .368; P.append(ball('perla', (math.sin(t + TAU / 16 * 0) * r, -math.cos(t) * r * .92, .375), .034, Mat('perla%d' % q, '#fff6ea', .12, coat=1., sss=.2), 4)); P.append(ball('gema', (math.sin(t) * .322, -math.cos(t) * .322 * .92, .065), (.034, .034, .036), gm[q % 3], 4, (0, 0, t)))
        t += TAU / 16; P.append(ball('gema', (math.sin(t) * .322, -math.cos(t) * .322 * .92, .065), .018, Mat('perlita%d' % q, '#fff6ea', .12, coat=1.), 3))
    f = ball('forro', (0, 0, .10), (.285, .262, .15), Mat('forro', '#b80f2e', .8, sheen=.6), 5); P.append(f); return P


def punto(col, name):
    m = Mat(name, rough=.95, sheen=.6, sheenr=.4); w = m.node('TexWave', wave_type='BANDS', bands_direction='Z'); m.l.new(m.coord('Object'), w.inputs['Vector']); w.inputs['Scale'].default_value = 9; w.inputs['Distortion'].default_value = 1.2; w.inputs['Detail Scale'].default_value = 6
    if col: m.set('Base Color', col)
    m.bump(m.math('ADD', w.outputs[1], m.noise(46, 3)), .55, .012); return m


def gorro():
    W, H = 1536, 512; im = Image.new('RGB', (W, H), '#d8203a'); d = ImageDraw.Draw(im); q = 16; pat = ['0000000100000000', '0000001110000000', '0100011111000100', '0010001110001000', '0001000100010000', '1000100000100011', '0001000100010000', '0010001110001000', '0100011111000100', '0000001110000000', '0000000100000000']
    for y, row in enumerate(pat):
        for x in range(W // q):
            if row[x % 16] == '1': d.rectangle((x * q, 200 + y * q, x * q + q - 2, 200 + y * q + q - 2), fill='#fff6ea')
    for y in (150, 410): 
        for x in range(0, W, q * 2): d.rectangle((x, y, x + q - 1, y + q - 1), fill='#fff6ea')
    m = punto(None, 'lana'); m.set('Base Color', m.image(pil_image(im, 'copos'))[0]); w = punto('#fff4e4', 'lana2'); P = [lathe('gorro', [(.0, .47), (.10, .462), (.22, .42), (.32, .33), (.385, .20), (.41, .08), (.40, .0)], m, 160, 120, None, .90)]
    V, F = [], []; n, R = 288, 16
    for i in range(R):
        a = TAU * i / R
        for j in range(n): t = TAU * j / n; k = 1 + .10 * math.cos(t * 48); r = .405 + math.cos(a) * .048 * k; V.append((math.sin(t) * r, -math.cos(t) * r * .90, .035 + math.sin(a) * .085))
    for i in range(R):
        for j in range(n): F.append((i * n + j, i * n + (j + 1) % n, ((i + 1) % R) * n + (j + 1) % n, ((i + 1) % R) * n + j))
    P.append(mesh('vuelta', V, F, w)); rn = random.Random(8); h = [Mat('pelo%d' % i, c, .9, sheen=.6) for i, c in enumerate(('#fffaf0', '#ffe9dc'))]
    for i in range(520): v = Vector((rn.gauss(0, 1), rn.gauss(0, 1), rn.gauss(0, 1))).normalized(); l = rn.uniform(.10, .135); P.append(tube('pelo', [(0, 0, .52), tuple(v * l * .6 + Vector((0, 0, .52))), tuple(v * l + Vector((0, 0, .515)))], .009, h[i % 2], 3, [1, 1, .4]))
    return P


def antifaz():
    m = Mat('raso', '#6a22b0', .28, sheen=.5, coat=.5, coatr=.15); m.set('Base Color', m.ramp(m.noise(3, 4), [(.3, '#4c1490'), (.6, '#8a34d8')])); g = Mat('oro', '#ffbf2a', .2, metal=1., coat=.4)
    O = resample(bez([('M', 0, 10), ('C', -8, 20, -18, 23, -28, 21), ('C', -44, 18, -50, 2, -56, -22), ('C', -42, -20, -30, -24, -18, -22), ('Q', -8, -20, 0, -13), ('Q', 8, -20, 18, -22), ('C', 30, -24, 42, -20, 56, -22), ('C', 50, 2, 44, 18, 28, 21), ('C', 18, 23, 8, 20, 0, 10)], 18), 220); y = lambda x, z: -.02 - .07 * (1 - (x / .56) ** 2); H = [[(s * .195 + math.cos(t) * .150, .0 + math.sin(t) * .172) for t in np.linspace(0, TAU, 60, endpoint=False)][::-1] for s in (-1, 1)]
    p = plate('antifaz', O[::-1], .035, m, .010, 4, 0, H); q = to_mesh(p); q.data.transform(q.matrix_world); q.matrix_world = Matrix.Identity(4)
    for v in q.data.vertices: v.co.y += y(v.co.x, v.co.z)
    P = [q, tube('ribete', [(x, y(x, z) - .012, z) for x, z in O[::2]], .013, g, 6, None, True)]
    for h in H: P.append(tube('aro', [(x, y(x, z) - .018, z) for x, z in h[::2]], .014, g, 6, None, True))
    for x, z, c in [(0, .02, '#ff2f5a'), (-.42, .10, '#2fd0e8'), (.42, .10, '#2fd0e8')]: P.append(ball('gema', (x, y(x, z) - .03, z), (.032, .02, .036), Mat('gema' + c + str(x), c, .05, coat=1.), 4))
    for a, l, c in [(.42, .46, '#ff3f8a'), (.72, .42, '#ffc62e'), (1.0, .36, '#22b8d8')]:          # plumas
        b = Vector((.38, .0, .16)); d1 = Vector((math.sin(a), .0, math.cos(a))); nn = Vector((math.cos(a), 0, -math.sin(a))); fm = Mat('pluma' + c, c, .7, sheen=.8, sss=.2, ssss=.03); P.append(tube('cañon', [b, b + d1 * l * .5 + nn * .02, b + d1 * l + nn * .09], .007, fm, 4, [1, 1, .4]))
        for i in range(46):
            u = (i + 1) / 46; o = b + d1 * l * u + nn * .09 * u * u; w = .085 * math.sin(math.pi * min(1, .10 + u * .86)) ** .7
            for s in (-1, 1): e = o + nn * s * w + d1 * w * .8; P.append(tube('barba', [o, (o + e) / 2 + d1 * .006, e], .0062, fm, 3, [1, .9, .3]))
    return P


def flores():
    P = []; g = Mat('hoja', '#2c9a44', .45, coat=.3, sss=.1, ssss=.02); T = [(-1.25, .085, ('#ff6aa0', '#ffc2d8')), (-.78, .115, ('#ffc21e', '#ffe88a')), (-.27, .135, ('#f0243c', '#ff8a96')), (.27, .125, ('#ffffff', '#fff2d8')), (.74, .115, ('#ff6aa0', '#ffc2d8')), (1.22, .09, ('#8a45d6', '#c9a0f5'))]
    for a, r, c in T: P += flower3d(r, c, 7, (math.sin(a) * .40, -math.cos(a) * .30, .04 + .02 * math.cos(a * 3)))
    P.append(tube('rama', [(math.sin(a) * .40, -math.cos(a) * .27, .02) for a in np.linspace(-1.7, 1.7, 14)], .022, g, 5)); rn = random.Random(3)
    for i in range(26): a = -1.6 + 3.2 * i / 25; o = Vector((math.sin(a) * .40, -math.cos(a) * .29, .03)); e = o + Vector((math.sin(a) * .06 + rn.uniform(-.05, .05), -.03, rn.choice((-1, 1)) * rn.uniform(.08, .14))); q = tube('hoja', [o, (o + e) / 2, e], .034, g, 5, [.4, 1, .05]); P.append(q)
    return P


def estrellas():
    k = Mat('pasta', '#ffc21e', .10, coat=1., coatr=.02); le = Mat('cristal', '#e8451a', .04, coat=1., coatr=.0, spec=.8); g = le.node('TexGradient'); mp = le.node('Mapping'); le.l.new(le.coord('Generated'), mp.inputs['Vector']); mp.inputs['Rotation'].default_value = (0, math.pi / 2, 0); le.l.new(mp.outputs[0], g.inputs[0]); le.set('Base Color', le.ramp(g.outputs[0], [(.0, '#ff8a1e'), (1., '#c4164a')])); P = []
    for s in (-1, 1):
        O = []
        for i in range(120):
            t = i / 120 * TAU + math.pi / 2; q = abs(((i / 120 * 5) % 1) - .5) * 2; r = .118 + .095 * q ** 1.35; O.append((s * .215 + math.cos(t) * r, math.sin(t) * r))
        P.append(tube('aro', [(x, -.03 - .05 * (1 - (x / .45) ** 2), z) for x, z in O[::2]], .025, k, 8, None, True)); l = inflate('lente', O, (s * .215, 0), .040, le, 2, 24, .01); l.location.y = -.03; P.append(l); P.append(tube('patilla', [(s * .40, -.02, .05), (s * .44, .10, .06), (s * .47, .36, .05)], .020, k, 6))
    P.append(tube('puente', [(-.05, -.07, .02), (0, -.085, .045), (.05, -.07, .02)], .022, k, 8)); return P


def paja():
    f = Mat('paja', rough=.7, sheen=.3); w = f.node('TexWave', wave_type='RINGS', rings_direction='Z'); f.l.new(f.coord('Object'), w.inputs['Vector']); w.inputs['Scale'].default_value = 13; w.inputs['Distortion'].default_value = .6; f.set('Base Color', f.mix(f.ramp(f.noise(20, 4, .6, stretch=(1, 1, 4)), [(.3, 0.), (.7, .6)]), f.ramp(w.outputs[1], [(.1, '#d49a3c'), (.6, '#ffdf8c')]), '#f0b850')); f.bump(f.math('ADD', w.outputs[1], f.noise(40, 4)), .6, .010); br = Mat('cinta', '#8a1c5a', .35, sheen=.4, coat=.2)
    P = [lathe('sombrero', [(.0, .0), (.30, .0), (.50, -.015), (.64, -.03), (.655, -.02), (.645, -.005), (.50, .015), (.33, .03), (.305, .06), (.300, .20), (.285, .30), (.22, .355), (.10, .37), (.0, .372)], f, 200, 220, lambda t, v, r, z: (r * (1 + .012 * math.sin(t * 7) * (r > .4)), z + .018 * math.sin(t * 3 + 1) * smooth01(.35, .62, r)), .88), lathe('cinta', [(.306, .045), (.318, .06), (.312, .135), (.300, .15)], br, 160, 30, None, .88)]
    u = Mat('uva', '#6a1c8a', .14, coat=1., coatr=.05, sss=.25, ssss=.05); u.set('Base Color', u.ramp(u.noise(3, 3), [(.3, '#4a0f74'), (.7, '#9a3cc0')])); g = Mat('parra', '#3f9a34', .45, sss=.15, ssss=.02); g.set('Base Color', g.ramp(g.noise(9, 4), [(.3, '#2c7a28'), (.7, '#7cc24a')])); rn = random.Random(2)
    for lv, n in enumerate((4, 5, 4, 3, 2, 1)):
        for i in range(n): P.append(ball('uva', (.27 + (i - (n - 1) / 2) * .072 + rn.uniform(-.008, .008), -.335 - .03 * (i % 2) - .012 * lv, .135 - lv * .058), .045, u, 4))
    for cx, cz, r, a in ((.17, .17, .11, .5), (.37, .18, .095, -.5)):
        O = [(math.sin(t) * r * (.62 + .38 * abs(math.cos(2.5 * t)) ** .8), math.cos(t) * r * (.62 + .38 * abs(math.cos(2.5 * t)) ** .8)) for t in np.linspace(0, TAU, 60, endpoint=False)]; o = inflate('hoja', O, (0, 0), .018, g, 2, 8); o.location = (cx, -.33, cz); o.rotation_euler = (-.2, a, 0); P.append(o)
    return P


def hojas():
    P = []; rn = random.Random(7); cols = ['#e8561a', '#ffb21e', '#c4261e', '#f0861a', '#9a3a12', '#ffd23c']; M = []
    for i, c in enumerate(cols): q = Mat('otoño%d' % i, c, .5, sss=.2, ssss=.02, coat=.2); q.set('Base Color', q.mix(q.ramp(q.noise(6, 4), [(.3, 0.), (.75, .7)]), c, '#ffcf4a')); M.append(q)
    def leaf(p, r, a, m, tz):
        O = []
        for i in range(90): t = TAU * i / 90; k = .52 + .48 * abs(math.cos(2.5 * t)) ** 1.1 + .06 * math.cos(t * 15); O.append((math.sin(t) * r * k * .92, math.cos(t) * r * k + r * .1))
        o = inflate('hoja', O, (0, r * .1), .014, m, 2, 8, .004); o.location = p; o.rotation_euler = (rn.uniform(-.5, .1), a, tz); P.append(o); return o
    for i in range(15): a = -1.45 + 2.9 * i / 14; leaf((math.sin(a) * .40, -math.cos(a) * .30 - .02 * (i % 2), .03 + .05 * (i % 2)), rn.uniform(.105, .145), a * .55 + rn.uniform(-.35, .35), M[i % 6], -a * .7)
    ca = Mat('castaña', '#6a2410', .12, coat=1., coatr=.05); ca.set('Base Color', ca.ramp(ca.noise(3, 4, stretch=(1, 1, .3)), [(.3, '#4a1408'), (.7, '#8f3a18')])); cl = Mat('culo', '#e8c08a', .7)
    for x, s in ((-.09, 1.), (.10, .9)): P.append(ball('castaña', (x, -.375, .02), (.072 * s, .055 * s, .068 * s), ca, 5)); P.append(ball('culo', (x, -.375, -.028), (.052 * s, .046 * s, .030 * s), cl, 4)); P.append(tube('pico', [(x, -.375, .08 * s), (x + .005, -.375, .115 * s)], .012, ca, 4, [1, .3]))
    P.append(tube('rama', [(math.sin(a) * .40, -math.cos(a) * .26, .0) for a in np.linspace(-1.7, 1.7, 14)], .020, Mat('rama', '#6a3a1c', .7), 5)); return P


ACC = dict(cordobes=(cordobes, (0, .16, 1.4, .62)), clavel=(clavel, (0, 0, .62, .62)), peineta=(peineta, (0, .24, 1.1, 1.0)), parpusa=(parpusa, (0.03, .12, 1.26, .72)), gafas=(gafas, (0, 0, 1.0, .46)), bigote=(bigote, (0, .04, .80, .42)), pajarita=(pajarita, (0, 0, .80, .44)),
           verbenera=(verbenera, (0, .32, .74, .92)), corona=(corona, (0, .18, .92, .62)), gorro=(gorro, (0, .26, 1.04, .92)), antifaz=(antifaz, (.10, .14, 1.44, .94)), flores=(flores, (0, .04, 1.24, .56)),
           estrellas=(estrellas, (0, 0, 1.10, .56)), paja=(paja, (0, .12, 1.44, .74)), hojas=(hojas, (0, .06, 1.30, .62)))
