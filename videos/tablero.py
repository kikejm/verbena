"""Cambia las letras del tablero de la taza sin volver a renderizar el decorado.
Uso: PY=python con numpy, scipy y pillow   $PY tablero.py nombre LETRAS16 [carpeta]
Deja taza_<nombre>, taza_<nombre>_on y taza_<nombre>_c (imagen, datos y relieve) junto a los originales."""
import sys, os, json, shutil, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

AQUI = os.path.dirname(os.path.abspath(__file__)); FUENTE = f'{AQUI}/../arte/fuentes/Gabarito.ttf'
LADO = .585          # lado del azulejo en el decorado


def proyecta(J, p):
    cam, mira = np.array(J['cam'], float), np.array(J['mira'], float); f = mira - cam; f /= np.linalg.norm(f)
    d = np.cross(f, [0, 0, 1]); d /= np.linalg.norm(d); a = np.cross(d, f); v = np.array(p, float) - cam; z = v @ f
    foco = J['lente'] / 36 * J['w']; return J['w'] / 2 + foco * (v @ d) / z, J['h'] / 2 - foco * (v @ a) / z, foco / z


def borra(t):
    """Quita la letra de un recorte de azulejo (con un margen de vidriado alrededor) y devuelve la máscara y su color."""
    n = t.shape[0]; y, x = np.mgrid[0:n, 0:n] / (n - 1) * 2 - 1; base = [np.ones_like(x), x, y, x * x, x * y, y * y, x ** 3, y ** 3]
    A = np.stack(base, -1); centro = (np.abs(x) < .92) & (np.abs(y) < .86); usa = centro.copy(); lum = t @ [.3, .59, .11]
    for _ in range(6):      # ajuste robusto: la letra es lo que se aparta por oscuro del vidriado
        c, *_ = np.linalg.lstsq(A[usa], lum[usa], rcond=None); dif = A @ c - lum; usa = centro & (np.abs(dif) < 14)
    m = centro & (dif > 24); m = ndimage.binary_opening(m, iterations=1); l, k = ndimage.label(m)
    if k:       # solo lo que toca la zona central: los adornos de las esquinas se quedan
        dentro = set(np.unique(l[(np.abs(x) < .45) & (np.abs(y) < .45)])) - {0}; m = np.isin(l, list(dentro))
    m = ndimage.binary_fill_holes(m); ancha = ndimage.binary_dilation(m, iterations=max(3, n // 28))
    bueno = centro & ~ancha & (np.abs(dif) < 20); limpio = t.copy()
    for ch in range(3):
        c, *_ = np.linalg.lstsq(A[bueno], t[..., ch][bueno], rcond=None); liso = A @ c
        peso = ndimage.gaussian_filter(ancha.astype(float), 1.5); peso = np.clip(peso * 1.6, 0, 1); limpio[..., ch] = t[..., ch] * (1 - peso) + liso * peso
    tinta = np.median(t[ndimage.binary_erosion(m, iterations=2)], axis=0)
    return limpio, m, tinta


def letra(ch, alto, n):
    """Máscara de la letra, con «alto» px de altura de mayúscula, centrada en un cuadro de n px (a 4×)."""
    S = 4; f = ImageFont.truetype(FUENTE, 100); h = f.getbbox('H'); f = ImageFont.truetype(FUENTE, round(100 * alto * S / (h[3] - h[1])))
    grueso = round(alto * S * .022); b = f.getbbox(ch, stroke_width=grueso); g = f.getbbox('H', stroke_width=grueso)
    im = Image.new('L', (n * S, n * S)); ImageDraw.Draw(im).text(((n * S - (b[2] - b[0])) / 2 - b[0], (n * S - (g[3] - g[1])) / 2 - g[1]), ch, font=f, fill=255, stroke_width=grueso, stroke_fill=255)
    return np.asarray(im, float) / 255


def pinta(t, ch, alto, tinta):
    """Letra vidriada con canto: sombra corta, borde iluminado arriba a la izquierda y un brillo."""
    n = t.shape[0]; S = 4; m = letra(ch, alto, n); d = ndimage.distance_transform_edt(m > .5); canto = max(2., alto * S * .07)
    h = np.sqrt(np.clip(1 - (1 - np.minimum(d / canto, 1)) ** 2, 0, 1)); h = ndimage.gaussian_filter(h, canto * .25); gy, gx = np.gradient(h * canto)
    nz = 1 / np.sqrt(gx ** 2 + gy ** 2 + 1); luz = np.array([-.55, -.65, .52]); luz /= np.linalg.norm(luz); dif = (-gx * luz[0] - gy * luz[1] + luz[2]) * nz - luz[2]
    media = luz + [0, 0, 1]; media /= np.linalg.norm(media); br = np.clip((-gx * media[0] - gy * media[1] + media[2]) * nz, 0, 1) ** 40 * (h > .05) * (h < .97)
    col = tinta[None, None, :] * (1 + .75 * np.clip(dif, -.8, 1))[..., None]; col = col + (np.array([255, 250, 240]) - col) * np.clip(br * .65 + np.clip(dif, 0, 1) * .12, 0, 1)[..., None]
    baja = lambda z: z.reshape(n, S, n, S, -1).mean((1, 3)); a = baja(m[..., None]); c = baja(col * m[..., None]) / np.maximum(a, 1e-4)
    s = np.roll(np.roll(a[..., 0], max(1, n // 60), 0), max(1, n // 90), 1); s = ndimage.gaussian_filter(s, max(1, n / 110)) * .38
    t = t * (1 - (s * (1 - a[..., 0]))[..., None]); return t * (1 - a) + c * a


def main():
    nombre, letras = sys.argv[1], sys.argv[2].upper(); sal = sys.argv[3] if len(sys.argv) > 3 else os.environ.get('DECO', '/tmp/deco/final'); assert len(letras) == 16, 'hacen falta 16 letras'
    for base, nuevo in (('taza', f'taza_{nombre}'), ('taza_on', f'taza_{nombre}_on'), ('taza_c', f'taza_{nombre}_c')):
        J = json.load(open(f'{sal}/{base}.json')); im = np.asarray(Image.open(f'{sal}/{base}.png').convert('RGBA'), float).copy(); M = 320; im = np.pad(im, ((M, M), (M, M), (0, 0)), 'edge'); trozos, altos = [], []
        for i, p in enumerate(J['puntos']):
            x, y, k = proyecta(J, p); n = int(round(LADO * k * .80)); x0, y0 = int(round(x - n / 2)) + M, int(round(y - n / 2)) + M
            if not (M - n // 2 < x0 < J['w'] + M - n // 2 and M - n // 2 < y0 < J['h'] + M - n // 2): continue      # queda fuera de la foto
            limpio, m, tinta = borra(im[y0:y0 + n, x0:x0 + n, :3].copy())
            filas = np.where(m.any(1))[0]; altos.append((filas[-1] - filas[0] + 1) / k); trozos.append((x0, y0, n, limpio, tinta, k, i))
        alto = float(np.median(altos))
        for x0, y0, n, limpio, tinta, k, i in trozos: im[y0:y0 + n, x0:x0 + n, :3] = pinta(limpio, letras[i], alto * k, tinta)
        im = im[M:-M, M:-M]
        Image.fromarray(np.clip(im + .5, 0, 255).astype(np.uint8), 'RGBA').save(f'{sal}/{nuevo}.png')
        for ext in ('json', 'pos', 'prof'): shutil.copyfile(f'{sal}/{base}.{ext}', f'{sal}/{nuevo}.{ext}')
        if os.path.exists(f'{sal}/{base}-h.png'): shutil.copyfile(f'{sal}/{base}-h.png', f'{sal}/{nuevo}-h.png')
        print('HECHO', nuevo, 'altura de letra', round(alto, 3))


if __name__ == '__main__':
    main()
