"""Voces y tiempos. Uso: PY=python con sherpa-onnx y faster-whisper   $PY voz.py guion carpeta [id,id...]
El narrador es de Gemini (narrador.py). Cada frase de los personajes se graba varias veces y se queda la toma que mejor se entiende. Deja carpeta/<id>.wav y
carpeta/tiempos.json: cuándo empieza cada frase y cada palabra, y cuánto se abre la boca en cada fotograma."""
import sys, os, json, re, unicodedata, difflib, numpy as np, soundfile as sf, librosa
import narrador
VOZ = os.environ.get('VOZ', '/tmp/voz'); sys.path.insert(0, VOZ); import di, oye
AQUI = os.path.dirname(os.path.abspath(__file__)); SR = 48000; FPS = 30
# voz del modelo, tono (se graba más lento y se acelera, así cambia también el timbre), velocidad y volumen
QUIEN = dict(narra=(narrador.VOZ_G, 1.0, 1.0, 1.), boti=(5, .93, 1.05, 1.), churri=(5, 1.30, 1.10, 1.), casta=(0, 1.26, 1.08, .95), lola=(1, 1.10, .98, 1.), croque=(9, 1.22, 1.05, 1.), flan=(7, 1.12, .95, 1.), pimi=(8, 1.38, 1.05, 1.), bere=(1, 1.30, 1.05, 1.), dina=(4, 1.22, 1.05, .95))
liso = lambda s: re.sub(r'[^a-z0-9 ]', '', unicodedata.normalize('NFD', s.lower().replace('ñ', 'n')).encode('ascii', 'ignore').decode()).split()


def recorta(x, sr, um=.012):
    e = librosa.feature.rms(y=x, frame_length=1024, hop_length=256)[0]; i = np.where(e > um * max(1e-3, e.max()) * 4)[0]; a, b = max(0, i[0] * 256 - int(.03 * sr)), min(len(x), i[-1] * 256 + int(.12 * sr)); x = x[a:b].copy(); n = int(.012 * sr); x[:n] *= np.linspace(0, 1, n); m = int(.05 * sr); x[-m:] *= np.linspace(1, 0, m); return x


def toma(t, l):
    sid, tono, vel, vol = QUIEN[l['v']]; vel *= l.get('vel', 1.)
    for _ in range(8):      # a veces el modelo devuelve silencio o basura: se repite
        x, sr = di.di(t, l['t'], sid, vel / tono, 20)
        if len(x) > 2000 and np.isfinite(x).all() and np.abs(x).max() > .05: break
    x = recorta(np.nan_to_num(x), sr); x = librosa.resample(x, orig_sr=int(sr * tono), target_sr=SR, res_type='soxr_hq'); r = np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)); return x * (.13 / r) * vol


def igualado(x, vol=1.):
    x = recorta(x, SR); r = np.sqrt(np.mean(x[np.abs(x) > .02] ** 2)); return x * (.13 / r) * vol


def narra(lineas):
    """Las tomas del narrador de un vídeo: {id: (nota, audio, tiempos, oído)}. Una sola petición; solo se pide suelta la frase que
    se entienda muy mal, porque el plan gratis da diez peticiones al día."""
    textos = [l['t'] for l in lineas]; T = {}
    for l, y in zip(lineas, narrador.corta(narrador.pide(' <long pause> '.join(textos)), textos, oye.oye, liso)):
        x = igualado(y); R, q, oido = palabras(x, l['t'])
        if q <= .6:
            try:
                z = igualado(narrador.pide(l['t'])); Rz, qz, oz = palabras(z, l['t'])
                if qz > q: x, R, q, oido = z, Rz, qz, oz
            except SystemExit as e: print(e)
        T[l['id']] = (q, x, R, oido)
    return T


def palabras(x, texto):
    """Inicio y fin de cada palabra del texto; las que el oído no reconoce se reparten por su largo."""
    w = oye.oye(librosa.resample(x, orig_sr=SR, target_sr=16000)); o = [(p, a, b) for q, a, b in w for p in liso(q)]; T = liso(texto); R = [None] * len(T); s = difflib.SequenceMatcher(None, T, [p for p, _, _ in o]); [R.__setitem__(m.a + k, o[m.b + k][1:]) for m in s.get_matching_blocks() for k in range(m.size)]; D = len(x) / SR; i = 0
    while i < len(T):
        if R[i] is None:
            j = i
            while j < len(T) and R[j] is None: j += 1
            a = R[i - 1][1] if i else 0.; b = R[j][0] if j < len(T) else D; b = max(b, a + .05); L = [len(p) + 1 for p in T[i:j]]; c = a
            for k in range(i, j): d = (b - a) * L[k - i] / sum(L); R[k] = (c, c + d); c += d
            i = j
        else: i += 1
    return R, s.ratio(), ' '.join(p for p, _, _ in o)


def boca(x):
    n = SR // FPS; m = len(x) // n + 1; y = np.pad(x, (0, n * (m + 1))); e = np.array([np.sqrt(np.mean(y[i * n:i * n + int(n * 1.4)] ** 2)) for i in range(m)]); e = np.clip(e / (np.percentile(e, 88) + 1e-6), 0, 1.15); return [round(float(v), 2) for v in e]


if __name__ == '__main__':
    g, sal = sys.argv[1:3]; solo = sys.argv[3].split(',') if len(sys.argv) > 3 else None; L = json.load(open(f'{AQUI}/guiones/{g}.json')); os.makedirs(sal, exist_ok=True); t = di.motor(2); fin = 0.; T = {}; viejo = json.load(open(sal + '/tiempos.json')) if os.path.exists(sal + '/tiempos.json') else dict(frases=[]); V = {f['id']: f for f in viejo['frases']}
    vale = lambda l: (v := V.get(l['id'])) and os.path.exists(f"{sal}/{l['id']}.wav") and v['t'] == l['t'] and not (solo and l['id'] in solo) and v.get('ajuste') == [*QUIEN[l['v']], l.get('vel', 1.)]
    N = [l for l in L if l['v'] == 'narra']; N = narra(N) if not all(map(vale, N)) else {}
    for l in L:
        f = f"{sal}/{l['id']}.wav"; v = V.get(l['id'])
        if l['id'] not in N and vale(l): x = sf.read(f, dtype='float32')[0]; R = [tuple(p) for p in v['cruda']]; b = v['boca']; nota = v['nota']
        elif l['id'] in N:
            q, x, R, oido = N[l['id']]; sf.write(f, x, SR); b = boca(x); nota = round(q, 2); print(l['id'], l['v'], round(len(x) / SR, 2), 's', nota, '|', oido, flush=True)
        else:
            C = []
            for k in range(5):
                x = toma(t, l); R, q, oido = palabras(x, l['t']); C.append((q, x, R, oido))
                if k >= 2 and sum(c[0] > .97 for c in C) >= 3: break
            m = max(c[0] for c in C); B = [c for c in C if c[0] >= m - .02]; dm = np.median([len(c[1]) for c in B]); q, x, R, oido = min(B, key=lambda c: abs(len(c[1]) - dm)); sf.write(f, x, SR); b = boca(x); nota = round(q, 2); print(l['id'], l['v'], round(len(x) / SR, 2), 's', nota, '|', oido, flush=True)
        a = l['en'] if 'en' in l else T[l['tras'][0]]['b'] + l['tras'][1] if 'tras' in l else fin + l.get('hueco', .15); fin = a + len(x) / SR; S = []; k = 0
        for p in l.get('s', l['t']).split():
            n = 1; q = re.match(r'(.*)=(\d+)$', p)
            if q: p, n = q.group(1), int(q.group(2))
            fuerte = p.startswith('*'); p = p.lstrip('*'); j = min(k, len(R) - 1); S.append(dict(p=p, a=round(a + R[j][0], 3), b=round(a + R[min(k + n, len(R)) - 1][1], 3), f=fuerte)); k += n
        T[l['id']] = dict(id=l['id'], v=l['v'], t=l['t'], a=round(a, 3), b=round(fin, 3), pal=S, boca=b, cruda=R, nota=nota, ajuste=[*QUIEN[l['v']], l.get('vel', 1.)])
    json.dump(dict(frases=[*T.values()], fin=round(fin, 3)), open(sal + '/tiempos.json', 'w'), ensure_ascii=False); print('TOTAL', g, round(fin, 2), 's')
