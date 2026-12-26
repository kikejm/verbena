"""Pasa los renders de la plaza a img/plaza/*.webp. Uso: atlas_plaza.py renders proyecto"""
import sys, glob, os
from PIL import Image, ImageFilter
R, P = sys.argv[1:3]; O = f'{P}/img/plaza'; os.makedirs(O, exist_ok=True)
for f in sorted(glob.glob(f'{R}/*.png')):
    k = os.path.basename(f)[:-4]
    if '-c' in k: continue
    if k.endswith('-h'): Image.open(f).convert('RGB').save(f'{O}/halo-{k[:-2]}.webp', quality=72, method=6) if not k.startswith('carpa') else 0; continue      # resplandor de sus luces
    m = Image.open(f); m = m.convert('RGB' if k == 'carpa' else 'RGBA').filter(ImageFilter.UnsharpMask(1.1, 45, 2)); m.save(f'{O}/{k}.webp', quality=86, alpha_quality=90, method=6); print(k, m.size, os.path.getsize(f'{O}/{k}.webp') // 1024, 'KB')
