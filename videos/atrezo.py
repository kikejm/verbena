"""Atrezo de los vídeos: jamón, flotador (mitad de delante y de atrás), barra, hogaza y pico de pan. Uso: PY=python con bpy   $PY atrezo.py carpeta [nombre,...] [muestras]"""
import sys, os; sys.argv_ = sys.argv; import decorados as d
from kit import *
import cosas
T = {}
def pieza(n, marco, px, pitch=7.):
    def w(f): T[n] = (f, marco, px, pitch); return f
    return w
@pieza('jamon', (0, 0, 1.5, 2.6), 4.2)
def _(): cosas.jamon()
def aro(a0, a1):
    r0, r = .47, .165; n, m = 150, 40; bl, ro = Mat('goma', '#fff7ec', .22, coat=.8, sss=.1), Mat('goma2', '#e3142c', .22, coat=.8, sss=.1); F = [[], []]; V = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        for j in range(m): b = TAU * j / m; q = r0 + math.cos(b) * r; V.append((math.cos(a) * q, math.sin(a) * q, math.sin(b) * r * .92))
    for i in range(n):
        a = a0 + (a1 - a0) * (i + .5) / n; k = int((a / TAU * 8 + 16.5) % 8) % 2
        for j in range(m): c = (j + 1) % m; F[k].append((i * m + j, (i + 1) * m + j, (i + 1) * m + c, i * m + c))
    [mesh('aro', V, f, mt) for f, mt in zip(F, (ro, bl)) if f]
@pieza('aro_d', (0, 0, 1.45, .8), 5.6, 20.)
def _(): aro(math.pi, TAU)
@pieza('aro_t', (0, 0, 1.45, .8), 5.6, 20.)
def _(): aro(0, math.pi)
@pieza('barra', (0, 0, 2.2, .6), 4.2, 24.)
def _(): d.barra(2., .17, None, 6)[0].rotation_euler.x = .3
@pieza('hogaza', (0, 0, .9, .75), 4.6, 24.)
def _(): d.hogaza(.36)
@pieza('pico', (0, 0, 1.0, .9), 7., 16.)
def _(): P = d.barra(1.9, .235, None, 8, .30); g = group('pico', P); g.rotation_euler = (.10, -.10, .74); g.location = (-.44, -.36, 0)
sal = sys.argv[1]; fil = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] != 'todo' else [*T]; spp = int(sys.argv[3]) if len(sys.argv) > 3 else 40; os.makedirs(sal, exist_ok=True)
for n in fil: f, fr, px, pi = T[n]; S = reset(spp); studio(1.08, 1.9, 1.5, .34); f(); ortho(*fr, px, pi); shoot(f'{sal}/{n}.png'); print('HECHO', n, flush=True)
