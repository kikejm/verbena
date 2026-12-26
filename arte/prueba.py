import sys, time; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *; import cast
who, out = sys.argv[1], sys.argv[2]; px = float(sys.argv[3]) if len(sys.argv) > 3 else 2.4
s = reset(int(sys.argv[4]) if len(sys.argv) > 4 else 48); studio(1.08, 1.9, 1.5, .34); t = time.time(); K = dict(cola=lambda: cast.dina_tail(), dorso=lambda: cast.casta_back(), mano=lambda: cast.hand('#d3152c'), puno=lambda: cast.hand('#d3152c', 'cerrada'), zapato=lambda: cast.shoe('#2f55d4'))
fr = (0, 1.06, 1.9, 2.24)
if who in cast.CAST: d = cast.CAST[who]()
elif who in cast.ACC: d = dict(parts=cast.ACC[who][0](), eyes=[], lids=[]); fr = cast.ACC[who][1]
else: d = dict(parts=K[who](), eyes=[], lids=[]); fr = dict(cola=(0, .24, 1.3, .7), dorso=(0, .95, 1.6, 1.6), mano=(.02, .1, .5, .5), puno=(.02, .1, .5, .5), zapato=(0, .1, .5, .5))[who]
for l in d['lids']: l.hide_render = '-c' not in sys.argv
g = group('todo', d['parts'] + d['eyes'] + d['lids']); g.rotation_euler.z = math.radians(38 if who == 'zapato' else float(sys.argv[5]) if len(sys.argv) > 5 else 0)
ortho(*fr, px if who in cast.CAST else px * 1.9 / max(fr[2:]), pitch=32 if who == 'zapato' else 7); t1 = time.time(); shoot(out); print(who, 'modelo', round(t1 - t, 1), 'render', round(time.time() - t1, 1))
