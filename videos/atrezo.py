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
@pieza('silla', (0, .60, .80, 1.30), 5.2, 10.)
def _():
    w = cosas.madera('palo', '#2458b8', '#3270dc', '#5a94f0', (6, 6, 1)); e = Mat('enea', '#d9b46a', .85, sheen=.2); q = e.node('TexWave', wave_type='BANDS', bands_direction='X'); e.l.new(e.coord('Object'), q.inputs['Vector']); q.inputs['Scale'].default_value = 9; q.inputs['Distortion'].default_value = 1.2; e.set('Base Color', e.ramp(q.outputs[1], [(.1, '#a87a34'), (.6, '#e4c078'), (1., '#f4dc9c')])); e.bump(q.outputs[1], .6, .015)
    for x in (-.27, .27): tube('pata', [(x, -.24, 0), (x, -.24, .56)], .036, w, 8); tube('pata', [(x, .24, 0), (x, .25, .55), (x * .97, .33, 1.18)], .036, w, 8); ball('pomo', (x * .97, .33, 1.20), .045, w, 3); [tube('t', [(x, -.24, z), (x, .24, z)], .020, w, 6) for z in (.18, .34)]
    for y, z in ((-.24, .22), (-.24, .38), (.24, .22)): tube('t', [(-.27, y, z), (.27, y, z)], .022, w, 6)
    for i in range(3): z = .72 + i * .18; box('liston', (0, .275 + i * .025, z), (.54, .025, .085), w, .012)
    box('asiento', (0, 0, .52), (.60, .54, .075), e, .035, 6)
def hojalata(n, c, r=.28): m = Mat(n, c, r, metal=.85, coat=.25); m.mugre('#3a2a20', .10, .5); m.bump(m.noise(6, 4), .18, .012); return m
@pieza('candil', (0, .50, .95, 1.16), 5.4, 10.)
def _():
    m = hojalata('laton', '#e8a83a', .24); h = Mat('hierro', '#4a3428', .4, metal=.8); f = lambda a, v, r, z: (r * (1 + .75 * max(0., math.cos(a - .9)) ** 7 * min(1, r * 6)), z + .05 * max(0., math.cos(a - .9)) ** 7 * min(1, r * 4))
    lathe('platillo', [(.0, .0), (.17, .0), (.27, .05), (.30, .09), (.28, .10), (.22, .05), (.0, .035)], m, 128, 90, f); lathe('cazo', [(.0, .13), (.10, .13), (.19, .18), (.215, .27), (.20, .285), (.18, .22), (.0, .17)], m, 128, 90, f); lathe('aceite', [(.0, .245), (.195, .245)], Mat('aceite', '#c8a018', .05, coat=1.), 64, 0, f)
    tube('mecha', [(.10, -.07, .24), (.20, -.17, .26), (.255, -.235, .315)], .020, Mat('mecha', '#f4e8d0', .9), 6)
    tube('vara', [(-.16, .12, .05), (-.24, .17, .30), (-.20, .15, .66), (-.05, .05, .86), (.0, .0, .93)], .020, h, 8); tube('gancho', [(.0, .0, .90), (.02, .0, 1.00), (.10, .0, 1.045), (.155, .0, .98), (.12, .0, .92)], .016, h, 8, [1, 1, .9, .7, .3]); ball('nudo', (.0, .0, .91), .034, m, 3)
@pieza('jofaina', (0, .50, 1.36, 1.14), 5., 12.)
def _():
    e = Mat('loza', '#fffaf0', .10, coat=1., coatr=.02, sss=.2, ssss=.05); a = Mat('azul', '#1d45cc', .12, coat=1.); g = lambda x, y, z: Vector((x, y, z)); P = [lathe('pila', [(.0, .0), (.22, .0), (.25, .04), (.40, .14), (.54, .25), (.61, .28), (.615, .305), (.56, .30), (.42, .19), (.26, .08), (.0, .06)], e, 128, 90), lathe('f', [(.595, .283), (.622, .292), (.615, .312), (.59, .308)], a, 128, 0), lathe('f2', [(.455, .182), (.470, .182), (.485, .204), (.470, .206)], a, 128, 0), lathe('agua', [(.0, .215), (.455, .215)], Mat('agua', '#7ad4f0', .03, coat=1.), 96, 0)]
    J = [lathe('jarra', [(.0, .0), (.10, .0), (.115, .03), (.10, .06), (.17, .14), (.20, .24), (.17, .35), (.095, .45), (.090, .52), (.135, .60), (.125, .60), (.08, .52), (.0, .50)], e, 128, 110, lambda q, v, r, z: (r * (1 + (.55 * max(0., math.cos(q - 2.2)) ** 6 if z > .50 else 0)), z)), tube('asa', [(-.09, -.03, .55), (-.24, -.08, .53), (-.29, -.10, .38), (-.185, -.06, .20)], .026, e, 8)] + [lathe('f', [(r - .004, z - .012), (r + .008, z), (r - .004, z + .012)], a, 128, 0) for r, z in ((.197, .24), (.092, .49))]
    j = group('jarra', J); j.location = (.12, .30, .28); j.rotation_euler.z = -.5
@pieza('almirez', (.06, .52, .98, 1.22), 5.6, 12.)
def _():
    b = hojalata('bronce', '#d8922e', .22); lathe('vaso', [(.0, .0), (.25, .0), (.27, .03), (.22, .08), (.17, .13), (.19, .20), (.26, .42), (.33, .58), (.35, .62), (.32, .63), (.28, .58), (.20, .36), (.0, .26)], b, 128, 120)
    for r, z in ((.232, .32), (.290, .485)): lathe('anillo', [(r - .01, z - .022), (r + .020, z), (r - .008, z + .022)], b, 128, 0)
    for k in (-1, 1): ball('oreja', (k * .325, 0, .44), (.045, .05, .055), b, 3)
    o = lathe('mano', [(.0, -.30), (.075, -.28), (.09, -.22), (.06, -.15), (.035, -.02), (.035, .28), (.055, .36), (.05, .43), (.0, .46)], b, 64, 90); o.rotation_euler = (.06, .52, 0); o.location = (.10, 0, .60)
@pieza('alcuza', (.05, .50, 1.10, 1.14), 5.2, 9.)
def _():
    v = hojalata('hoja', '#4aa85e', .30); v.set('Base Color', v.mix(v.ramp(v.noise(7, 6, .7), [(.66, 0.), (.74, 1.)]), '#2f9a56', '#c8c4b8')); l = hojalata('lata', '#dcdce0', .22); lathe('cuerpo', [(.0, .0), (.31, .0), (.33, .02), (.33, .07), (.315, .09), (.12, .66), (.11, .70), (.11, .78), (.0, .78)], v, 128, 0); [lathe('aro', [(r - .004, z - .018), (r + .014, z), (r - .004, z + .018)], l, 128, 0) for r, z in ((.332, .035), (.117, .69), (.235, .325))]
    lathe('tapon', [(.0, .78), (.118, .78), (.125, .80), (.09, .85), (.03, .88), (.02, .92), (.035, .95), (.0, .98)], l, 64, 60); tube('pitorro', [(.20, -.03, .20), (.34, -.05, .34), (.42, -.06, .62), (.50, -.07, .88)], .042, v, 10, [1.25, 1.0, .75, .55]); tube('boca', [(.497, -.07, .87), (.512, -.07, .93)], .030, l, 8); tube('asa', [(-.12, 0, .66), (-.34, 0, .64), (-.42, 0, .42), (-.30, 0, .16)], .026, l, 8)
@pieza('maleta', (0, .33, .98, .78), 5.2, 9.)
def _():
    c = Mat('cuero', '#a8582a', .45, coat=.3); c.set('Base Color', c.ramp(c.noise(5, 6, .6), [(.3, '#8a4420'), (.65, '#b8682f'), (.9, '#d08a4c')])); c.bump(c.noise(26, 5), .25, .006); d = Mat('correa', '#5a2614', .5, coat=.2); go = cosas.oro('hebilla', '#f0b840', .25); box('cuerpo', (0, 0, .30), (.88, .30, .58), c, .07, 6); box('junta', (0, 0, .30), (.893, .02, .593), d, .06, 4)
    for x in (-.26, .26): box('correa', (x, 0, .30), (.075, .325, .605), d, .02); box('hebilla', (x, -.17, .36), (.11, .02, .09), go, .012)
    tube('asa', [(-.13, 0, .59), (-.11, 0, .665), (.11, 0, .665), (.13, 0, .59)], .022, d, 8); [box('esquina', (sx * .40, -.10, .30 + sz * .245), (.10, .12, .10), d, .03) for sx in (-1, 1) for sz in (-1, 1)]; e = lathe('pegatina', [(.0, .0), (.085, .0)], Mat('pega', '#ffcf2e', .6), 40, 0); e.rotation_euler.x = math.pi / 2; e.location = (.02, -.153, .24)
# para los retos: globos, paraguas y colchón
def globo(c):
    m = Mat('latex', c, .09, coat=1., coatr=.02, sss=.35, ssss=.25); o = ball('globo', (0, 0, .62), .40, m, 6); o.scale = (.40, .40, .47)
    for v in o.data.vertices: k = 1 + .16 * min(0, v.co.z); v.co.x *= k; v.co.y *= k
    lathe('nudo', [(.0, .10), (.055, .105), (.03, .14), (.022, .17), (.0, .175)], m, 48, 0)
@pieza('globo_r', (0, .60, .92, 1.16), 5.2, 4.)
def _(): globo('#e3142c')
@pieza('globo_a', (0, .60, .92, 1.16), 5.2, 4.)
def _(): globo('#ffb81e')
@pieza('globo_v', (0, .60, .92, 1.16), 5.2, 4.)
def _(): globo('#1fa06a')
@pieza('globo_z', (0, .60, .92, 1.16), 5.2, 4.)
def _(): globo('#2a5be0')
@pieza('paraguas', (0, .80, 2.0, 1.66), 4.6, 14.)
def _():
    R, H, Z, n, k = .95, .50, 1.02, 8, 20; T1, T2 = Mat('tela', '#e3142c', .45, sheen=.3, coat=.2), Mat('tela2', '#fff4e0', .45, sheen=.3, coat=.2); gd = cosas.oro('punta'); pa = cosas.madera('mango', '#8a4a1e', '#a8622c', '#c07a3c', (4, 4, 1))
    def punto(a, r):      # cúpula con el borde en ondas entre varillas
        f = (a / (TAU / n)) % 1; onda = math.sin(math.pi * f); rr = R * r * (1 - .045 * onda * r ** 3); return (math.cos(a) * rr, math.sin(a) * rr, Z + H * math.cos(r * math.pi / 2 * .92) + .10 * onda * r ** 4)
    for s in range(n):
        V = [punto(TAU / n * (s + i / k), j / k) for i in range(k + 1) for j in range(k + 1)]; F = [((i) * (k + 1) + j, (i + 1) * (k + 1) + j, (i + 1) * (k + 1) + j + 1, i * (k + 1) + j + 1) for i in range(k) for j in range(k)]
        mesh('gajo', V, F, T1 if s % 2 == 0 else T2); tube('varilla', [punto(TAU / n * s, j / k) for j in range(k + 1)], .009, gd, 6); ball('cabo', punto(TAU / n * s, 1.), .024, gd, 3)
    tube('cana', [(0, 0, .18), (0, 0, Z + H + .10)], .026, pa, 10); tube('puno', [(0, 0, .20), (0, 0, .09), (.04, 0, .025), (.11, 0, .02), (.155, 0, .07), (.155, 0, .12)], .040, pa, 12); ball('pica', (0, 0, Z + H + .12), .04, gd, 3)
@pieza('colchon', (0, .24, 2.0, .72), 4.6, 24.)
def _():
    t = Mat('dril', '#fff4e6', .85, sheen=.4); w = t.node('TexWave', wave_type='BANDS', bands_direction='X'); t.l.new(t.coord('Object'), w.inputs['Vector']); w.inputs['Scale'].default_value = 3.2; t.set('Base Color', t.mix(t.ramp(w.outputs[1], [(.45, 0.), (.55, 1.)]), '#fff4e6', '#c4263e')); t.bump(t.noise(60, 3), .25, .004)
    box('colchon', (0, 0, .20), (1.62, .86, .34), t, .15, 8); ri = Mat('ribete', '#8a0e24', .5, sheen=.3)
    for z in (.315, .085): tube('ribete', [(math.copysign(abs(math.cos(a)) ** .25, math.cos(a)) * .80, math.copysign(abs(math.sin(a)) ** .25, math.sin(a)) * .42, z) for a in np.linspace(0, TAU, 120, endpoint=False)], .017, ri, 6, None, True)
    for x in (-.45, 0, .45):
        for y in (-.18, .18): ball('boton', (x, y, .372), .034, ri, 3)
sal = sys.argv[1]; fil = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[2] != 'todo' else [*T]; spp = int(sys.argv[3]) if len(sys.argv) > 3 else 40; os.makedirs(sal, exist_ok=True)
for n in fil: f, fr, px, pi = T[n]; S = reset(spp); studio(1.08, 1.9, 1.5, .34); f(); ortho(*fr, px, pi); shoot(f'{sal}/{n}.png'); print('HECHO', n, flush=True)
