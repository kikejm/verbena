"""Banda sonora de un vídeo: voces + efectos hechos aquí + música de la orquestina del juego, con la música agachada bajo la voz.
Uso: PY=python con numpy, scipy y soundfile   $PY sonido.py guion lista-sonidos.json salida.wav     (VOCES = carpeta de voces)"""
import sys, os, json, subprocess, hashlib, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, sosfiltfilt
SR = 48000; AQUI = os.path.dirname(os.path.abspath(__file__)); VOCES = os.environ.get('VOCES', '/tmp/voz/tomas'); TMP = os.environ.get('MUSICA', '/tmp/voz/musica'); TAU = 2 * np.pi
R = np.random.default_rng(4)
T = lambda d: np.arange(int(d * SR)) / SR
ruido = lambda d: R.standard_normal(int(d * SR))
def fil(x, a, b=None, o=2):
    s = butter(o, b if a is None else a if b is None else [a, b], 'low' if a is None else 'high' if b is None else 'band', fs=SR, output='sos'); return sosfilt(s, x)
FUERTE = 1.35      # cuánto más fuerte van las voces
AGUDO = 4      # semitonos que sube el narrador; no cambia la duración ni el timbre, así los tiempos de palabra siguen valiendo
def agudo(x):
    orden = ['ffmpeg', '-loglevel', 'error', '-f', 'f64le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'rubberband=pitch={2 ** (AGUDO / 12):.5f}:formant=preserved:pitchq=quality', '-f', 'f64le', '-']
    y = np.frombuffer(subprocess.run(orden, input=np.asarray(x, 'float64').tobytes(), capture_output=True, check=True).stdout, 'float64')
    return np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)]
def env(n, at=.002, de=.2): t = np.arange(n) / SR; return np.minimum(1, t / at) * np.exp(-t / de)
def seno(f, d, fase=0.): f = np.broadcast_to(f, int(d * SR)); return np.sin(TAU * np.cumsum(f) / SR + fase)
def cuerda(m, d=1.6, br=.5, am=.996):
    f = 440 * 2 ** ((m - 69) / 12); N = SR / f; L = int(N); n = int(d * SR); b = fil(R.uniform(-1, 1, L), None, 2500 + 6000 * br, 1); o = np.zeros(n); o[:L] = b
    for i in range(L, n, L): k = min(L, n - i); s = o[i - L:i]; o[i:i + k] = (am * (.5 * s + .5 * np.roll(s, 1)))[:k]
    return o / np.abs(o).max() * np.exp(-T(d) / (d * .5))
def campana(f, d=1.4, k=(1, 2.76, 5.4, 8.9), a=(1, .5, .25, .12)): t = T(d); return sum(q * np.sin(TAU * f * p * t) * np.exp(-t * (2.2 + 1.8 * i) / d * 1.6) for i, (p, q) in enumerate(zip(k, a)))
def sala(x, d=.35, m=.18, tono=4200):
    n = int(d * SR); h = fil(R.standard_normal(n), 200, tono) * np.exp(-np.arange(n) / SR / (d * .28)); h /= np.sqrt((h ** 2).sum()); y = np.concatenate([x, np.zeros(n)]); w = fftconvolve(x, h)[:len(y)]; return y + np.pad(w, (0, len(y) - len(w))) * m * 1.0
ESC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]

# ---------------------------------------------------------------- efectos: cada uno devuelve una señal con pico cercano a 1
def pop(e): n = e.get('nota', 0); f = 420 * 2 ** (ESC[n % 11] / 12); d = .11; t = T(d); return seno(f * (1 + 1.4 * np.exp(-t / .018)), d) * env(len(t), .001, .035) + .25 * fil(ruido(d), 2500) * env(len(t), .0005, .006)
def loza(e):
    g = np.random.default_rng(50 + e.get('i', 0)); d = .75; n = int(d * SR); x = fil(g.standard_normal(n), 1800, 9000) * env(n, .0005, .018) * .9 + fil(g.standard_normal(n), 180, 900) * env(n, .001, .03) * .8
    for k in range(13):
        t0 = 0 if k < 5 else g.uniform(.03, .42) ; f = g.uniform(1900, 7600); q = campana(f, .22, (1, 1.51, 2.32), (1, .6, .3)) * g.uniform(.12, .34) * (1 if k < 5 else .55); i = int(t0 * SR); m = min(n - i, len(q)); x[i:i + m] += q[:m] * env(m, .0004, g.uniform(.012, .05))
    return x * .8
def nota(e): x = cuerda(64 + ESC[e.get('gr', 0) % 11] + (0 if not e.get('larga') else 0), 1.8 if e.get('larga') else .9, .8); y = campana(440 * 2 ** ((76 + ESC[e.get('gr', 0) % 11] - 69) / 12), .9) * .22; m = max(len(x), len(y)); return sala(np.pad(x, (0, m - len(x))) + np.pad(y, (0, m - len(y))), .8, .35)
def sello(e): d = .5; t = T(d); return np.tanh(1.8 * (seno(62 + 90 * np.exp(-t / .02), d) * env(len(t), .001, .09) + .6 * fil(ruido(d), 300, 2400) * env(len(t), .0008, .022)))
def moneda(e):
    a = campana(1975.5, .22, (1, 2.4, 4.1), (1, .5, .2)); b = campana(2637, .7, (1, 2.4, 4.1), (1, .45, .18)); x = np.zeros(int(.07 * SR) + len(b)); x[:len(a)] += a * .5; x[int(.07 * SR):] += b * .5; return x * .5
def tic(e): d = .05; return fil(ruido(d), 2200, 7000) * env(int(d * SR), .0004, .007)
def latigazo(e): d = .36; t = T(d); f = np.sin(np.pi * t / d) ** 2; x = ruido(d); return (fil(x, 300, 1400) * f * .7 + fil(x, 1400, 6500) * f ** 2 * .8) * .8
def grillo1(d=.5, f=4300): t = T(d); return np.sin(TAU * f * t) * (np.sin(TAU * 32 * t) > .1) * np.exp(-((t - d * .4) / (d * .28)) ** 2)
def grillo(e): x = np.zeros(int(1.3 * SR)); [x.__setitem__(slice(int(a * SR), int(a * SR) + int(.32 * SR)), x[int(a * SR):int(a * SR) + int(.32 * SR)] + grillo1(.32)[:int(.32 * SR)]) for a in (.05, .55)]; return x * .8
def grillos(e):
    d = e['dur']; x = np.zeros(int(d * SR) + SR); g = np.random.default_rng(8)
    for f, per, v in ((4300, .78, .5), (4720, 1.07, .28), (3900, 1.31, .2)):
        a = g.uniform(0, .5)
        while a < d: q = grillo1(.38, f) * v; i = int(a * SR); x[i:i + len(q)] += q; a += per * g.uniform(.92, 1.1)
    x = x[:int(d * SR)] + .012 * fil(ruido(d), 200, 900)[:int(d * SR)]; k = int(min(.25, d / 3) * SR); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k); return x
def brillo(e): x = np.zeros(int(2.2 * SR)); [np.add.at(x, np.arange(int(a * .045 * SR), int(a * .045 * SR) + len(q)), q) for a, m in enumerate((76, 81, 83, 88, 93, 95, 100)) for q in [campana(440 * 2 ** ((m - 69) / 12), 1.4) * .32]]; return sala(x, 1., .4)
def suspiro(e): d = .8; t = T(d); return fil(ruido(d), 500, 2600) * np.sin(np.pi * (t / d) ** .7) ** 2 * .5
def encendido(e):
    d = 2.6; t = T(d); x = np.tanh(2.2 * seno(48 + 70 * np.exp(-t / .05), d) * np.exp(-t / .45)) * .9 + fil(ruido(d), 900, 7000) * np.exp(-t / .12) * .35
    for i, m in enumerate((57, 64, 69, 73, 76, 81, 85, 88)): q = campana(440 * 2 ** ((m - 69) / 12), 2.) * .16; k = int(i * .028 * SR); x[k:k + len(q)] += q[:len(x) - k]
    return sala(x, 1.2, .3)
def cohete(e): d = .55; t = T(d); return (seno(900 + 1500 * (t / d) ** .6 + 40 * np.sin(TAU * 38 * t), d) * .35 + fil(ruido(d), 2000, 7000) * .3) * np.sin(np.pi * t / d) ** .8
def trueno(e): g = np.random.default_rng(90 + e.get('i', 0)); d = 1.5; n = int(d * SR); t = T(d); x = fil(g.standard_normal(n), None, 260) * np.exp(-t / .16) * 3.2 + fil(g.standard_normal(n), 400, 3500) * np.exp(-t / .05) * .5; k = (g.random(n) < .0011 * np.exp(-((t - .5) / .35) ** 2)) * g.uniform(.3, 1, n); return np.tanh(x + fil(k, 2500, 9000) * 5.)
def proyector(e): d = e['dur']; n = int(d * SR); t = T(d); x = np.zeros(n); q = fil(ruido(.03), 900, 5000) * env(int(.03 * SR), .0005, .006); [x.__setitem__(slice(i, i + len(q)), x[i:i + len(q)] + q[:n - i] * (.8 + .4 * (j % 2))) for j, i in enumerate(range(0, n - len(q), int(SR / 17)))]; return x * .6 + fil(ruido(d), 3000)[:n] * .02 + (R.random(n) < .0004) * R.uniform(-.5, .5, n)
def rasca(e): d = .34; t = T(d); return fil(ruido(d), 700, 4200) * np.abs(np.sin(TAU * (3.5 * t + 9 * t * t))) ** .6 * np.sin(np.pi * t / d) ** .5 * .8 + seno(500 + 900 * np.sin(TAU * 3.2 * t), d) * .25 * np.sin(np.pi * t / d)
def cencerro(e): t = T(.7); x = (np.sign(np.sin(TAU * 562 * t)) + np.sign(np.sin(TAU * 845 * t))) * .5; return sala(fil(x, 500, 4500) * np.exp(-t / .09), .4, .2)
def tension(e): d = e['dur']; t = T(d); f = 110 * 2 ** (t / d * 1.0); x = sum(seno(f * k * (1 + .003 * np.sin(TAU * 5.5 * t)), d) / k for k in (1, 1.5, 2, 3)) * (t / d) ** 1.6; h = fil(ruido(d), 3000, 9000) * (t / d) ** 3 * .5; return (x * .5 + h) * np.minimum(1, (d - t) / .03)
def golpe(e): d = 1.6; t = T(d); return sala(np.tanh(2.4 * seno(44 + 60 * np.exp(-t / .04), d) * np.exp(-t / .38)) + fil(ruido(d), 60, 500) * np.exp(-t / .09) * .8, .9, .3)
def tictac(e): d = .12; f = 1900 if e.get('gr', 0) % 2 else 1450; n = int(d * SR); return (campana(f, d) * .7 + fil(ruido(d), 1500, 6000) * .5) * env(n, .0004, .018)
def cruje(e): g = np.random.default_rng(e.get('i', 1)); d = .7; n = int(d * SR); t = T(d); f = 38 + 60 * np.sin(np.pi * t / d) + 12 * np.sin(TAU * 3 * t); p = (np.diff(np.floor(np.cumsum(f) / SR), prepend=0) > 0) * g.uniform(.4, 1, n); return fil(fftconvolve(p, env(int(.02 * SR), .0004, .004) * np.sin(TAU * 900 * T(.02)))[:n], 300, 3500) * 1.6 * np.sin(np.pi * t / d) ** .5
def parte(e): d = .5; n = int(d * SR); x = fil(ruido(d), 500, 6000) * env(n, .0004, .02); return x + cuerda(38, d, .9)[:n] * .8
def cae(e): d = e.get('dur', .9); t = T(d); return seno(1500 * (1 - t / d * .72) + 30 * np.sin(TAU * 7 * t), d) * np.minimum(1, t / .03) * np.minimum(1, (d - t) / .05) * .5
def chof(e):
    d = 1.5; n = int(d * SR); t = T(d); x = fil(ruido(d), 150, 1500) * np.exp(-t / .16) * 1.3 + fil(ruido(d), 1500, 6000) * np.exp(-((t - .10) / .12) ** 2) * .5; g = np.random.default_rng(3)
    for k in range(16): a = g.uniform(.15, 1.1); f = g.uniform(300, 900); q = seno(f * (1 + 2.2 * T(.08) / .08), .08) * env(int(.08 * SR), .004, .025) * g.uniform(.15, .4); i = int(a * SR); x[i:i + len(q)] += q
    return x
def acorde(e): x = np.zeros(int(2.4 * SR)); [np.add.at(x, np.arange(int(i * .022 * SR), int(i * .022 * SR) + len(q)), q) for i, m in enumerate(e.get('m', (45, 52, 57, 61, 64, 69))) for q in [cuerda(m, 2.2, .8) * .45]]; return sala(x, .7, .25)
def pelea(e):
    d = e['dur']; n = int(d * SR); x = np.zeros(n + SR); g = np.random.default_rng(6); a = 0.
    while a < d - .1:
        k = g.integers(0, 4); i = int(a * SR)
        q = [lambda: sello({}) * .7, lambda: latigazo({}) * .8, lambda: seno(np.linspace(300, 1100, int(.13 * SR)), .13) * env(int(.13 * SR), .004, .07) * .6, lambda: fil(ruido(.12), 700, 3800) * env(int(.12 * SR), .001, .03) * 1.1][k](); q = np.asarray(q); x[i:i + len(q)] += q; a += g.uniform(.07, .17)
    return x[:n + SR // 3]
def mordisco(e): g = np.random.default_rng(12 + e.get('i', 0)); d = .42; n = int(d * SR); t = T(d); p = (g.random(n) < .010 * np.exp(-t / .12)) * g.uniform(.3, 1., n); return fil(fftconvolve(p, env(int(.012 * SR), .0002, .0028) * fil(g.standard_normal(int(.012 * SR)), 900, 6500))[:n], 300) * 2.6
def boing(e): d = .5; t = T(d); return seno(220 + 160 * np.sin(TAU * 9 * t) * np.exp(-t / .2) + 180 * t, d) * np.exp(-t / .16) * .8
def burbuja(e): d = .12; f = 380 + 90 * (e.get('i', 0) % 5); return seno(f * (1 + 1.4 * T(d) / d), d) * env(int(d * SR), .006, .04)
def campanada(e): return sala(campana(392, 2.6, (1, 2., 2.4, 3., 4.5), (1, .6, .5, .3, .2)) * .5, 1.2, .3)
def puf(e): d = .5; t = T(d); return fil(ruido(d), 250, 3200) * env(len(t), .002, .07) + seno(520 * np.exp(-t / .12) + 90, d) * env(len(t), .002, .10) * .6 + campana(2100, d) * .12
def arena(e):
    d = e.get('dur', 1.5); n = int(d * SR); t = T(d); g = np.random.default_rng(31); x = fil(ruido(d), 1200, 7500) * np.sin(np.pi * np.minimum(1, t / d) ** .55) ** 1.5 * .55 * (1 + .4 * np.sin(TAU * 5 * t))
    for k in range(46): a = g.uniform(0, d * .7); q = campana(g.uniform(2600, 7200), .16, (1, 1.51), (1, .5)) * g.uniform(.05, .20) * np.exp(-a * 1.4); i = int(a * SR); m = min(n - i, len(q)); x[i:i + m] += q[:m]
    return x
def junta(e): return arena(e)[::-1] * .9
def viento(e): d = e['dur']; t = T(d); g = ruido(d); x = fil(g, 180, 700) * (.55 + .45 * np.sin(TAU * .23 * t + 1)) + fil(g, 700, 1500) * (.25 + .25 * np.sin(TAU * .37 * t)) * .7; k = int(min(.4, d / 3) * SR); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k); return x
def iman(e): d = e['dur']; t = T(d); g = np.random.default_rng(5); z = np.repeat(g.uniform(0, 1, int(d * 60) + 1), SR // 60)[:len(t)]; return np.tanh(3 * (np.sign(np.sin(TAU * 100 * t)) * .4 + fil(ruido(d), 1500, 8000) * .6) * (z > .55)) * (t / d) ** .8 * .6 + seno(60 + 120 * (t / d) ** 2, d) * (t / d) * .5
def alarma(e): d = e['dur']; t = T(d); x = np.tanh(2 * seno(np.where((t * 2.4) % 1 < .5, 740., 988.), d)); return fil(x, 300, 4200) * np.minimum(1, t / .02) * np.minimum(1, (d - t) / .05)
def llama(e): d = .7; t = T(d); return fil(ruido(d), 200, 2600) * np.sin(np.pi * (t / d) ** .35) ** 2 + campana(1320, d) * .12
def bronce(e): f = 1046 * 2 ** (ESC[e.get('nota', 0) % 11] / 12) / 2; return sala(campana(f, 1.0, (1, 2.71, 5.15, 8.4), (1, .6, .35, .2)) + fil(ruido(1.), 2500, 9000) * env(SR, .0003, .008) * .7, .6, .2)
def redoble(e):
    x = np.zeros(int(1.5 * SR)); caja = lambda v: (fil(ruido(.18), 900, 7000) * env(int(.18 * SR), .0004, .035) + seno(190, .18) * env(int(.18 * SR), .0004, .03)) * v
    for a, q in ((0., caja(.8)), (.16, caja(1.)), (.36, sello({}) * 1.1), (.37, fil(ruido(1.1), 4000, 12000) * env(int(1.1 * SR), .001, .25) * .7)): i = int(a * SR); x[i:i + len(q)] += q[:len(x) - i]
    return x
def aplauso(e):
    d = e.get('dur', 2.); n = int(d * SR); g = np.random.default_rng(2); x = np.zeros(n + SR)
    for k in range(int(d * 90)): i = int(g.uniform(0, d) * SR); q = fil(g.standard_normal(int(.03 * SR)), 700, 4000) * env(int(.03 * SR), .0006, .007) * g.uniform(.1, .35); x[i:i + len(q)] += q
    t = np.arange(len(x)) / SR; return x * np.minimum(1, t / .2) * np.clip((d - t) / .6 + .3, 0, 1)

def musica(e):
    k = dict(pieza=e['pieza'], dur=round(e['dur'] + .6, 2), prisa=e.get('prisa', 1), nivel=e.get('nivel', 3), noche=e.get('noche', 0), sec=e.get('sec', 0)); os.makedirs(TMP, exist_ok=True); f = f"{TMP}/{hashlib.md5(json.dumps(k).encode()).hexdigest()[:10]}.wav"
    if not os.path.exists(f): subprocess.run(['node', AQUI + '/musica.js', f, json.dumps(k)], check=True)
    x = sf.read(f, dtype='float64', always_2d=True)[0].T; x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * .105
    if e.get('vieja'): x = np.array([fil(c, 420, 2600) * 1.5 for c in x])
    n = int(e['dur'] * SR); x = x[:, :n]; a, b = int(e.get('entra', .02) * SR), int(e.get('sale', .12) * SR); x[:, :a] *= np.linspace(0, 1, a); x[:, -b:] *= np.linspace(1, 0, b); return x


if __name__ == '__main__':
    g, lista, sal = sys.argv[1:4]; J = json.load(open(lista)); V = json.load(open(f'{VOCES}/{g}/tiempos.json')); N = int(J['dur'] * SR) + SR * 2; voz, fx, mus = (np.zeros((2, N)) for _ in range(3))
    def pon(bus, x, t, vol, pan=0.):
        x = np.atleast_2d(x); x = np.vstack([x, x]) if len(x) == 1 else x; i = int(t * SR); a = 0
        if i < 0: a, i = -i, 0
        m = min(N - i, x.shape[1] - a)
        if m > 0: p = np.clip(pan, -1, 1) * .6; bus[:, i:i + m] += x[:, a:a + m] * vol * np.array([[np.sqrt((1 - p) / 2) * 1.414], [np.sqrt((1 + p) / 2) * 1.414]])
    for f in V['frases']:
        x = sf.read(f"{VOCES}/{g}/{f['id']}.wav", dtype='float64')[0]
        if f['v'] == 'narra': x = agudo(x)
        x = fil(x, 85); x = x + .22 * fil(x, 2600, 6500); e = np.sqrt(fil(x ** 2, None, 18, 1).clip(1e-9)); x = x * (np.maximum(e, .05) / .13) ** -.38
        if f['v'] != 'narra': x = sala(x, .28, .10)
        pon(voz, x, f['a'], FUERTE * 1.12 * ({'h1': 1.25, 'l1': 1.15}.get(f['id'], 1.) if f['v'] != 'narra' else 1.))
    falta = set()
    for e in J['son']:
        if e['n'] == 'musica': pon(mus, musica(e), e['t'], e['vol'] * 1.55, 0); continue
        h = globals().get(e['n'])
        if not h: falta.add(e['n']); continue
        x = h(e); x = x / max(1e-6, np.abs(x).max()); k = 60; x[-k:] *= np.linspace(1, 0, k); pon(fx, x, e['t'], e['vol'] * .42, e.get('pan', 0))
    if falta: print('FALTAN', falta)
    s = np.abs(voz).max(0); w = int(.05 * SR); s = np.convolve(s, np.ones(w) / w, 'same'); on = (s > .012).astype(float); a, b = np.exp(-1 / (SR * .05)), np.exp(-1 / (SR * .28)); on = np.convolve(on, np.ones(int(.12 * SR)), 'same') > 0; y = np.zeros(N); v = 0.
    for i in range(0, N, 32): t = float(on[i]); k = (a if t > v else b) ** 32; v = t + (v - t) * k; y[i:i + 32] = v
    x = voz + fx * (1 - .42 * y) + mus * (1 - .74 * y); x = x[:, :int(J['dur'] * SR)]; k = int(.02 * SR); x[:, -k:] *= np.linspace(1, 0, k); sf.write(sal + '.bruto.wav', (x * .6).T, SR, subtype='FLOAT')
    m = subprocess.run(['ffmpeg', '-hide_banner', '-i', sal + '.bruto.wav', '-af', 'loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; q = json.loads(m[m.rindex('{'):])
    gan = -13.0 - float(q['input_i']); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', sal + '.bruto.wav', '-af', f'volume={gan}dB,alimiter=limit=0.86:attack=3:release=80:level=false', '-ar', '48000', '-c:a', 'pcm_s16le', sal], check=True); os.remove(sal + '.bruto.wav')
    m = subprocess.run(['ffmpeg', '-hide_banner', '-i', sal, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; print('MEZCLA', sal, [l.strip() for l in m.splitlines()[-14:] if 'I:' in l or 'Peak:' in l or 'LRA:' in l])
