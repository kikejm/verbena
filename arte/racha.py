"""Icono de la racha de días (0 a 7): una llama que cambia de material y se va adornando.
Uso: racha.py carpeta [niveles] [muestras]; racha.py hoja carpeta proyecto"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from premios import *


def suave(P, n=10):
    """Curva cerrada que pasa por los puntos; un punto repetido deja pico."""
    O = []; L = len(P)
    for i in range(L):
        a, b, c, d = (np.array(P[(i + k - 1) % L], float) for k in range(4))
        if np.allclose(b, c): continue
        for t in np.linspace(0, 1, n, endpoint=False): t2, t3 = t * t, t * t * t; O.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3)))
    return O


# silueta: punta vencida a la derecha y una lengua a la izquierda
F1 = [(0, -.50), (.27, -.40), (.36, -.16), (.29, .08), (.13, .24), (.09, .40), (.15, .58), (-.03, .49), (-.16, .30), (-.15, .14), (-.25, .24), (-.29, .36), (-.38, .12), (-.37, -.18), (-.28, -.40)]
F2 = [(0, -.48), (.22, -.38), (.27, -.18), (.19, .02), (.04, .18), (.03, .33), (-.12, .20), (-.22, .02), (-.27, -.20), (-.21, -.39)]
F3 = [(0, -.46), (.14, -.38), (.15, -.23), (.02, -.05), (-.12, -.22), (-.14, -.37)]


def llama(cols, k=1., z=0., y=0., brillo=(.18, .42, 1.15)):
    P = []
    for i, (O, c) in enumerate(zip((F1, F2, F3), cols)):
        m = Mat('llama%d%s' % (i, c[0]), c[0], .12, coat=1., coatr=.02, sss=.15, ssss=.03); g = m.ramp(m.alto(z - .5 * k, z + .55 * k), [(.0, c[0]), (.9, c[1])]); m.set('Base Color', g); m.set('Emission Color', g); m.set('Emission Strength', brillo[i])
        pts = [(x * k, z + h * k) for x, h in suave(O)]; P.append(plate('llama', pts[::-1], .09 - i * .012, m, .045 - i * .009, 6, y - i * .065))
    return P


def candil(m, o, k=1., z=-.50):
    """La base que sujeta la llama."""
    P = [lathe('plato', [(.0, z - .02), (.34 * k, z - .02), (.40 * k, z + .02), (.36 * k, z + .07), (.0, z + .06)], m, 120, 30, None, .5), lathe('pie', [(.0, z - .17), (.22 * k, z - .17), (.20 * k, z - .12), (.09 * k, z - .09), (.12 * k, z - .02), (.0, z - .02)], o, 96, 30, None, .6)]
    P.append(tube('filo', [(math.sin(a) * .395 * k, -math.cos(a) * .20 * k, z + .022) for a in vuelta(64)], .016, o, 6, None, True)); return P


NARANJA = (('#d81e06', '#ff6a0a'), ('#ff7a00', '#ffb800'), ('#ffd830', '#fff6b0'))
NIV = {}


def nivel(fn): NIV[int(fn.__name__[1:])] = fn; return fn


@nivel
def r0(): return llama(NARANJA, .92, -.02, brillo=(.14, .36, 1.0))
@nivel
def r1():
    m = metal('bronce', '#c8743a', .28); o = metal('bronce2', '#8a4520', .4); return llama(NARANJA, .95, .09) + candil(m, o)
@nivel
def r2():
    m = metal('plata', '#dfe6f2', .16); o = metal('plata2', '#8fa0be', .25); P = llama(NARANJA, 1.04, .12) + candil(m, o, 1.1)
    for s in (-1, 1):
        q = llama(NARANJA, .40, 0, .02); g = group('chica%d' % s, q); g.location = (s * .46, 0, -.20); g.rotation_euler.y = s * .35; P += q
    return P
@nivel
def r3():
    m = metal('oro', '#ffbe28', .13); o = metal('oro2', '#c8860a', .25); return [rayos(m, 14, .50, .80, .12, .80)] + llama(NARANJA, 1.04, .10, brillo=(.2, .48, 1.2)) + candil(m, o, 1.15)
@nivel
def r4():
    m = metal('plata', '#eaf4ff', .1); o = metal('acero', '#9fc4e8', .2); M = tintes('hielo', HIELO, emit='#bfe8ff', emits=.22)
    P = [cristal(a, .30, .86 if i % 2 == 0 else .68, .095, M, .14, .09, i) for i, a in enumerate(vuelta(14))]
    P += llama((('#0a5ad8', '#35c4ff'), ('#38c8ff', '#b8f2ff'), ('#e8fdff', '#ffffff')), 1.06, .10) + candil(m, o, 1.15)
    return P + [brillante(x, z, r, M, -.14, .55, 8, math.pi / 8) for x, z, r in ((-.54, .42, .10), (.56, .30, .085), (.0, -.70, .10))]
@nivel
def r5():
    m = metal('platino', '#e9edf4', .09); g = metal('grafito', '#6f7f9a', .22)
    P = laurel(m, .72, .08, 10) + [rayos(m, 24, .48, .70, .14, .82)]
    P += llama((('#4a1ab8', '#9a5cff'), ('#a878ff', '#e4d0ff'), ('#fbf4ff', '#ffffff')), 1.04, .06) + candil(m, g, 1.15)
    return P + coronita(m, .66, .62, -.08, '#2f6af0')
@nivel
def r6():
    m = metal('oro', '#ffbe28', .1); o = metal('oro2', '#c8860a', .25); M = tintes('rubi', SANGRE, emit='#ff1038', emits=.16)
    P = [cristal(a, .34, .90 if i % 2 == 0 else .72, .10, M, .15, .10, i) for i, a in enumerate(vuelta(16))] + [rayos(m, 20, .50, .74, .11, .9)]
    P += llama((('#a80428', '#ff2c52'), ('#ff4a2e', '#ffb02e'), ('#ffe48a', '#fffbe0')), 1.10, .07, brillo=(.24, .55, 1.3)) + candil(m, o, 1.2)
    P += [brillante(math.sin(a) * .66, math.cos(a) * .66, .075, M, -.02, .55, 6, a) for a in (-1.9, -1.35, 1.35, 1.9)]
    return P + coronita(m, .70, .80, -.10, '#e8143e')
@nivel
def r7():
    c = calcinada(); L = metal('latón', '#c8e83a', .16); M = tintes('uranio', ('#d8ff8a', '#8cff3a', '#3fd01a', '#b4ff5a', '#1f9a10', '#64ee2a'), emit='#5aff1e', emits=1.1); rnd = np.random.RandomState(7)
    P = [cristal(a, .34, r, .095, M, .16, .10, i) for i, (a, r) in enumerate(zip(vuelta(12, .13), (.92, .72, .84, .76, .94, .72, .86, .78, .92, .74, .86, .76)))]
    for i, a in enumerate(vuelta(11, .2)): o = rock('roca', .15 + .04 * rnd.rand(), c, 3 + i, 2, .75, (1, .75, 1)); o.data.shade_flat(); r = .60 + .04 * (i % 2); o.location = (math.sin(a) * r, .08, math.cos(a) * r - .02); P.append(o)
    P += llama((('#0f7a04', '#46e81a'), ('#5cff14', '#c8ff5a'), ('#f0ffc8', '#ffffff')), 1.12, .06, brillo=(.5, .9, 1.8)) + candil(c, L, 1.25)
    b = Mat('luz', '#e8ffb0', .2); b.set('Emission Color', '#8cff2e'); b.set('Emission Strength', 5.); return P + [ball('luz', (math.sin(a) * .62, -.12, math.cos(a) * .62), .030, b, 3) for a in vuelta(8, .5)]


if __name__ == '__main__':
    if sys.argv[1] == 'hoja':
        src, pro = sys.argv[2:4]; os.makedirs(pro + '/img/racha', exist_ok=True); tot = 0
        for k in range(8): f = f'{pro}/img/racha/r{k}.webp'; Image.open(f'{src}/r{k}.png').convert('RGBA').resize((256, 256), Image.LANCZOS).save(f, quality=86, alpha_quality=92, method=6); tot += os.path.getsize(f)
        print(tot // 1024, 'KB'); sys.exit()
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); spp = int(sys.argv[3]) if len(sys.argv) > 3 else 64
    for k in (map(int, sys.argv[2].split(',')) if len(sys.argv) > 2 else range(8)):
        t0 = time.time(); reset(spp); studio(); NIV[k](); ortho(0, .02, 1.84, 1.84, 2.0, 0); shoot(f'{out}/r{k}.png'); print('HECHO r%d' % k, round(time.time() - t0), 's', flush=True)
