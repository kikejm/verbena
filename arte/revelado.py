"""Revelado: de la luz cruda del render (EXR) a la imagen. Bruma por distancia, resplandor de lo que alumbra y mapeo de tonos ACES.
Uso suelto, para afinar sin repetir el render: revelado.py base ambiente [vista]     (lee base.exr, escribe base.png y base-h.png)"""
import sys, os, glob
import numpy as np
from scipy.ndimage import gaussian_filter
ACES, NEUTRA = 'ACES 2.0', 'Khronos PBR Neutral'
# Cada vista con su exposición y su saturación previas. ACES, para atardecer y noche: las luces no se queman. De día agrisa los blancos, así que va la neutra.
REV = {ACES: (.65, 1.3), NEUTRA: (.18, 1.12)}
LUMA = np.array([.2126, .7152, .0722])


def lin(c): v = np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)


def lee(f):
    """Combinado (premultiplicado), emisión y distancia, en metros."""
    import OpenEXR
    ch = {n: np.asarray(v.pixels, np.float32) for p in OpenEXR.File(f, separate_channels=True).parts for n, v in p.channels.items()}; g = lambda s: ch['ViewLayer.' + s]
    return np.dstack([g('Combined.' + c) for c in 'RGBA']), np.dstack([g('Emission.' + c) for c in 'RGB']), g('Mist.Z') * 72 + 8


_P = {}
def pantalla(rgb, vista=ACES):
    """Lineal Rec.709 a sRGB por la vista pedida, con la misma configuración de color que Blender."""
    import PyOpenColorIO as ocio
    if vista not in _P:
        c = ocio.Config.CreateFromFile(next(f for q in sys.path for f in glob.glob(q + '/bpy/*/datafiles/colormanagement/config.ocio'))); _P[vista] = c.getProcessor(ocio.DisplayViewTransform(src='Linear Rec.709', display='sRGB', view=vista)).getDefaultCPUProcessor()
    a = np.ascontiguousarray(rgb, np.float32); _P[vista].applyRGB(a); return np.clip(a, 0, 1)


def revela(base, md, vista=None):
    from PIL import Image
    vista = vista or md.get('vista', NEUTRA); expo, sat = REV[vista]; c, e, d = lee(base + '.exr'); a = np.clip(c[..., 3:], 0, 1); rgb = c[..., :3]; W = rgb.shape[1]
    if md.get('bruma'): col, k = md['bruma']; f = (1 - np.exp(-np.maximum(0, d - 14) * k))[..., None]; rgb = rgb * (1 - f) + lin(col) * a * f * 1.0
    m = np.minimum(e, 12.); m = m * (m.max(2, keepdims=True) > .6)
    cerca = sum(gaussian_filter(m, (W * s, W * s, 0)) * p for s, p in ((.0022, .30), (.006, .22), (.016, .16))); rgb = rgb + cerca * a * md.get('halo', 1.)
    rgb = rgb * 2 ** (md.get('expo', 0.) + expo); y = (rgb @ LUMA)[..., None]; rgb = np.maximum(0, y + (rgb - y) * md.get('sat', sat)); o = pantalla(rgb / np.maximum(a, 1e-4), vista); Image.fromarray((np.dstack([o, a]) * 255 + .5).astype(np.uint8), 'RGBA').save(base + '.png')
    lejos = gaussian_filter(m, (W * .045, W * .045, 0)) * .9 + gaussian_filter(m, (W * .018, W * .018, 0)) * .5; h = 1 - np.exp(-lejos); Image.fromarray((np.clip(h, 0, 1) * 255 + .5).astype(np.uint8), 'RGB').resize((W // 4, round(rgb.shape[0] / 4)), Image.BOX).save(base + '-h.png')


if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); base, amb = sys.argv[1:3]; import plaza
    MD = dict(plaza.MOOD); import escenas; MD.update(escenas.LUZ); revela(base, MD[amb], *sys.argv[3:4])
