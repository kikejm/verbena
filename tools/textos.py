"""Genera js/textos/*.js a partir de tools/textos.txt y avisa de lo que falte o sobre. Uso: python3 tools/textos.py"""
import json, os, re, subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..')
L = ['ca', 'en', 'fr', 'de', 'it', 'pt']; T = {l: {} for l in L}; mal = 0
for b in re.split(r'\n\s*\n', re.sub(r'(?m)^#.*\n', '', open('tools/textos.txt', encoding='utf8').read()).strip()):
    f = b.split('\n')
    if len(f) != 7: print('Bloque con', len(f), 'líneas:', f[0]); mal += 1; continue
    es = f[0]
    for l, t in zip(L, (x.replace("'", '’') for x in f[1:])):
        if es in T[l]: print('Repetido:', es); mal += 1; break
        if sorted(re.findall(r'\{\d\}', es)) != sorted(re.findall(r'\{\d\}', t)): print('Huecos distintos:', l, t); mal += 1
        T[l][es] = t
for l in L: open(f'js/textos/{l}.js', 'w', encoding='utf8').write(f'VB.TEXTOS.{l}=' + json.dumps(T[l], ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(T['ca']), 'textos,', mal, 'avisos')
raise SystemExit(bool(mal))
