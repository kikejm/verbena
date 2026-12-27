"""Español e inglés: de las listas de partida saca las palabras que valen, sin las que casi nadie conoce.
Uso: python3 filtra.py es|en lista.json index.aff index.dic salida.json      (necesita: pip install wordfreq)
  lista.json       index.json de an-array-of-spanish-words o an-array-of-english-words
  index.aff/.dic   paquete npm dictionary-es (corrector de LibreOffice, sigue las normas de la RAE) o dictionary-en (SCOWL)
Cuánto se usa cada palabra sale de wordfreq (Wikipedia, subtítulos, prensa, libros, web y redes), en escala Zipf.
Cortas (3 y 4 letras): solo las de IDIOMA_cortas.txt, revisadas a mano.
Largas: las que se usan de verdad, las formas de una palabra muy corriente y los plurales de una conocida.
Las de fuera.txt no valen en ningún caso."""
import sys, os, re, json, unicodedata, collections
from wordfreq import get_frequency_dict, freq_to_zipf
LENG, LP, AFF, DIC, SALIDA = sys.argv[1:6]
#        usada  corriente  plural
UMBRAL = {'es': (2.0, 3.4, 1.8), 'en': (2.4, 3.5, 2.2)}[LENG]

def norm(s):
    s = s.lower().replace('ñ', '\0'); s = ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c)); return s.replace('\0', 'ñ')

def hunspell():
    """Todas las formas de cada lema en minúscula: sufijos, sus continuaciones y prefijos."""
    R = collections.defaultdict(list); cruza = {}; tipo = {}; largo = False
    for l in open(AFF, encoding='utf8'):
        p = l.split()
        if p[:2] == ['FLAG', 'long']: largo = True
        if len(p) < 4 or p[0] not in ('SFX', 'PFX'): continue
        if len(p) == 4 and p[2] in 'YN' and p[3].isdigit(): cruza[p[1]] = p[2] == 'Y'; tipo[p[1]] = p[0]; continue
        quita = '' if p[2] == '0' else p[2]; pon, _, sigue = p[3].partition('/'); pon = '' if pon == '0' else pon; cond = p[4] if len(p) > 4 else '.'
        R[p[1]].append((quita, pon, sigue, re.compile(('(?:%s)$' if p[0] == 'SFX' else '^(?:%s)') % cond)))
    marca = lambda s: [s[i:i + 2] for i in range(0, len(s), 2)] if largo else list(s)
    suf = lambda w, f: ((w[:len(w) - len(q)] + a, c) for q, a, c, rx in R.get(f, ()) if w.endswith(q) and rx.search(w))
    pre = lambda w, f: ((a + w[len(q):], c) for q, a, c, rx in R.get(f, ()) if w.startswith(q) and rx.search(w))
    G = collections.defaultdict(set)
    for i, l in enumerate(open(DIC, encoding='utf8')):
        l = l.strip()
        if not l or (i == 0 and l.isdigit()): continue
        w, _, marcas = l.split()[0].partition('/'); marcas = marca(marcas)
        if w != w.lower(): continue                      # nombres propios y siglas
        formas = {w}; cruzables = {w}
        for f in marcas:
            if tipo.get(f) != 'SFX': continue
            for x, sigue in suf(w, f):
                formas.add(x)
                if cruza.get(f): cruzables.add(x)
                for g in marca(sigue): formas.update(y for y, _ in suf(x, g))
        for f in marcas:
            if tipo.get(f) != 'PFX': continue
            for x in (cruzables if cruza.get(f) else {w}): formas.update(y for y, _ in pre(x, f))
        G[norm(w)].update(norm(x) for x in formas)
    return G

fr = collections.Counter()
for w, f in get_frequency_dict(LENG, wordlist='best').items(): fr[norm(w)] += f
z = {w: freq_to_zipf(f) for w, f in fr.items()}
G = hunspell()
lemas = collections.defaultdict(set)
for k, v in G.items():
    for w in v: lemas[w].add(k)
usada, corriente, plural = UMBRAL
# Español: las formas regulares de un verbo corriente valen aunque casi no salgan escritas («jugaríamos»).
FUTURO = 'e as a emos eis an ia ias iamos iais ian'.split()
CLITICOS = 'me te se nos os lo la le los las les'.split()
FINALES = {
  'ar': 'o as a amos ais an e es emos eis en aste asteis aron aba abas abamos abais aban ara aras aramos arais aran ase ases asemos aseis asen ando ado ada ados adas ad'.split(),
  'er': 'o es e emos eis en a as amos ais an i iste io imos isteis ieron ia ias iamos iais ian iera ieras ieramos ierais ieran iese ieses iesemos ieseis iesen iendo ido ida idos idas ed'.split(),
  'ir': 'o es e imos is en a as amos ais an i iste io isteis ieron ia ias iamos iais ian iera ieras ieramos ierais ieran iese ieses iesemos ieseis iesen iendo ido ida idos idas id'.split()}
def verbo(w):
    comun = lambda v: v in G and z.get(v, 0) >= corriente
    for q in FUTURO:
        if w.endswith(q) and w[:-len(q)][-2:] in FINALES and comun(w[:-len(q)]): return True
    for c in CLITICOS:
        if w.endswith(c) and w[:-len(c)][-2:] in FINALES and comun(w[:-len(c)]): return True
    for t, F in FINALES.items():
        for q in F:
            if w.endswith(q) and len(w) - len(q) >= 3 and comun(w[:-len(q)] + t): return True
    return False
def vale(w):
    if z.get(w, 0) >= usada: return True
    if LENG == 'es' and verbo(w): return True
    for k in lemas.get(w, ()):
        if z.get(k, 0) >= corriente: return True
        if z.get(k, 0) >= plural and w in (k + 's', k + 'es'): return True
    return False
partida = {norm(x) for x in json.load(open(LP, encoding='utf8'))} | set(lemas)
aqui = os.path.dirname(os.path.abspath(__file__))
cortas = {x for l in open(os.path.join(aqui, LENG + '_cortas.txt'), encoding='utf8') if not l.startswith('#') for x in l.split()}
largas = {w for w in partida if len(w) > 4 and re.fullmatch('[a-zñ]+', w) and vale(w)}
fuera = {x for l in open(os.path.join(aqui, 'fuera.txt'), encoding='utf8') if not l.startswith('#') for x in l.split()}
json.dump(sorted((largas | cortas) - fuera), open(SALIDA, 'w', encoding='utf8'), ensure_ascii=False)
print('largas', len(largas), 'cortas', len(cortas))
