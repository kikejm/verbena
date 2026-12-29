"""Junta el reparto horneado a 6 píxeles por unidad (el doble que en el juego) para los planos cercanos de los vídeos.
Uso: reparto.py renders salida   Deja salida/<nombre>.webp, salida/<nombre>-d.webp y salida/arte-cast.js. Las medidas quedan en la escala del juego."""
import sys, json, re, os, types
R, O = sys.argv[1:3]; A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'arte', 'atlas_cast.py'); os.makedirs(O + '/img/cast', exist_ok=True); os.makedirs(O + '/js', exist_ok=True)
s = open(A).read().replace('PX = 3', 'PX = 6').replace("Image.new('RGBA', (1040, 1400))", "Image.new('RGBA', (2080, 2800))"); sys.argv = ['atlas', R, O]; exec(compile(s, A, 'exec'), {'__name__': 'atlas', '__file__': A})
t = open(O + '/js/arte-cast.js').read(); D = json.loads(t[t.index('{'):t.rindex(';')])
for k in D['cast'].values():
    k['w'] /= 2; k['h'] /= 2
    for a in k['a']: a['l'] = [v / 2 for v in a['l'][:4]] + a['l'][4:]
for k in D['acc'].values(): k['w'] /= 2; k['h'] /= 2
for k, p in D['pieza'].items(): D['pieza'][k] = [v / 2 for v in p[:4]] + p[4:6] + [p[6] / 2]
open(O + '/js/arte-cast.js', 'w').write('VB.ARTE_CAST = ' + json.dumps(D, separators=(',', ':')) + ';\n'); print('REPARTO', len(D['cast']), len(D['acc']), len(D['pieza']))
