"""Pasa los renders de la plaza a img/plaza/*.webp. Uso: atlas_plaza.py renders proyecto"""
import sys, glob, os
import numpy as np
from PIL import Image, ImageFilter
def sin_rosa(m):
    """En primer plano, el reflejo de los farolillos rosas en las juntas mojadas parece pintura: se apaga y queda el brillo cálido de las farolas."""
    a = np.asarray(m.convert('RGBA'), float); r, g, b = a[..., 0], a[..., 1], a[..., 2]; q = np.clip((np.minimum(r - g - 10, b - g + 12)) / 22, 0, 1) * np.clip((np.arange(a.shape[0]) / a.shape[0] - .735) / .02, 0, 1)[:, None]
    q = np.asarray(Image.fromarray((q * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2.2)), float)[..., None] / 255
    a[..., :3] += (np.array([30, 84, 84]) - a[..., :3]) * q * .92; return Image.fromarray(a.clip(0, 255).astype('uint8'))
R, P = sys.argv[1:3]; O = f'{P}/img/plaza'; os.makedirs(O, exist_ok=True)
for f in sorted(glob.glob(f'{R}/*.png')):
    k = os.path.basename(f)[:-4]
    if '-c' in k: continue
    if k.endswith('-h'): Image.open(f).convert('RGB').save(f'{O}/halo-{k[:-2]}.webp', quality=72, method=6) if not k.startswith('carpa') else 0; continue      # resplandor de sus luces
    m = Image.open(f); m = sin_rosa(m) if k == 'plaza-traca' else m; m = m.convert('RGB' if k == 'carpa' else 'RGBA').filter(ImageFilter.UnsharpMask(1.1, 45, 2)); m.save(f'{O}/{k}.webp', quality=86, alpha_quality=90, method=6); print(k, m.size, os.path.getsize(f'{O}/{k}.webp') // 1024, 'KB')
