"""Hornea un personaje, un complemento o las piezas sueltas. Uso: hornear_cast.py nombre carpeta [px] [muestras]"""
import sys, json, time; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *; import cast
who, out = sys.argv[1], sys.argv[2]; px = float(sys.argv[3]) if len(sys.argv) > 3 else 3.; spp = int(sys.argv[4]) if len(sys.argv) > 4 else 72
SOLO = os.environ.get('SOLO') == '1'      # solo párpados y medidas, sin repetir los cuerpos
os.makedirs(out, exist_ok=True); YAW = [-24, -18, -12, -6, 0, 6, 12, 18, 24] if not os.environ.get('UNO') else [0]; t0 = time.time()
def info(fr): c = project((fr[0], 0, fr[1])); return dict(x=round(c[0] - fr[2] * 50, 2), y=round(c[1] - fr[3] * 50, 2), w=fr[2] * 100, h=fr[3] * 100)
def turn(p, a): c, s = math.cos(a), math.sin(a); return (p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2])
S = reset(spp); studio(1.08, 1.9, 1.5, .34); red = who == 'pimi_rojo'
if who in cast.CAST or red:
    d = cast.pimi(1.) if red else cast.CAST[who](); fr = (0, 1.05, 1.76, 2.26); cam = ortho(*fr, px); g = group('todo', d['parts'] + d['eyes'] + d['lids']); J = dict(frame=None, yaw=YAW, a=[], limb=d['limb'], hatw=d['hatw'] * 100, er=[v * 100 for v in d['er']])
    J['frame'] = info(fr); W, H = S.render.resolution_x, S.render.resolution_y
    for i, y in enumerate(YAW):
        a = math.radians(y); g.rotation_euler.z = a; bpy.context.view_layer.update(); P = lambda p: project(turn(p, a)); m = lambda k: (-d[k][0], *d[k][1:])
        an = dict(eL=P(m('eye')), eR=P(d['eye']), m=P(d['mouth']), cL=P(m('cheek')), cR=P(d['cheek']), hat=P(d['hat']), sL=P(m('sh')), sR=P(d['sh']), nk=P(d['neck']))
        for l in d['lids']: l.hide_render = True
        S.render.use_border = False; SOLO or shoot(f'{out}/{who}_{i}.png'); profundo(f'{out}/{who}_d{i}.png')
        r = d['er']; x0 = an['eL'][0] - r[0] * 135; x1 = an['eR'][0] + r[0] * 135; y0 = min(an['eL'][1], an['eR'][1]) - r[1] * 128; y1 = max(an['eL'][1], an['eR'][1]) + r[1] * 128; F = J['frame']
        bx = [int((x0 - F['x']) * px), int((y0 - F['y']) * px), int((x1 - F['x']) * px) + 1, int((y1 - F['y']) * px) + 1]; S.render.use_border = S.render.use_crop_to_border = True
        S.render.border_min_x, S.render.border_max_x = (bx[0] + .01) / W, (bx[2] + .01) / W; S.render.border_min_y, S.render.border_max_y = 1 - (bx[3] - .01) / H, 1 - (bx[1] - .01) / H
        for l in d['lids']: l.hide_render = False
        shoot(f'{out}/{who}_c{i}.png'); an['lid'] = bx; J['a'].append(an)
elif who in cast.ACC:
    fn, fr = cast.ACC[who]; g = group('todo', fn()); ortho(*fr, px); J = dict(frame=info(fr), yaw=YAW)
    for i, y in enumerate(YAW): g.rotation_euler.z = math.radians(y); SOLO or shoot(f'{out}/{who}_{i}.png'); profundo(f'{out}/{who}_d{i}.png')
elif who == 'piezas':
    J = {}
    LIMB = dict(churri='#d4832e', boti='#e6c49a', faro='#d3152c', croque='#e2901a', dina='#1c93d2', casta='#e02a72', sandi='#159a4b', pimi='#6fa51a', bere='#6a2cb4', flan='#f2c04a', poma='#b3123f')
    todo = [('cola', cast.dina_tail, (0, .22, 1.2, .60), 7, 0), ('dorso', cast.casta_back, (0, .95, 1.5, 1.5), 7, 0)]
    for c in cast.CAST:
        todo += [(f'mano_{c}', lambda c=c: cast.hand(LIMB[c]), (.03, .10, .48, .48), 7, 0), (f'puno_{c}', lambda c=c: cast.hand(LIMB[c], 'cerrada'), (.03, .10, .48, .48), 7, 0)]
        if c != 'dina': todo.append((f'zapato_{c}', lambda c=c: cast.shoe(cast.COLOR[c]), (.02, .06, .46, .42), 32, 38))
    for k, fn, fr, pitch, rot in todo:
        S = reset(spp); studio(1.08, 1.9, 1.5, .34); g = group('todo', fn()); g.rotation_euler.z = math.radians(rot); ortho(*fr, px * (1.4 if '_' in k else 1), pitch); J[k] = info(fr); shoot(f'{out}/{k}.png')
json.dump(J, open(f'{out}/{who}.json', 'w')); print('HECHO', who, round(time.time() - t0), 's')
