"""El vagón de la montaña rusa de la feria, de perfil, en tres colores. Uso: vagon.py proyecto"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from plaza import *

P = sys.argv[1]; tira = Image.new('RGBA', (480, 150), (0, 0, 0, 0))
for i, c in enumerate(('#ff3a4a', '#ffc42e', '#2ec8e0')):
    S = reset(32); world('#d8c8ff', '#ffd8b0', .9); l = D.lights.new('sol', 'SUN'); l.energy = 2.6; l.color = lin('#fff2dc')[:3]; o = D.objects.new('sol', l); S.collection.objects.link(o); o.rotation_euler = (-Vector((-3, -9, 7))).to_track_quat('-Z', 'Y').to_euler()
    m = Mat('coche', c, .25, coat=1.); b = Mat('ribete', '#fff6e6', .3); n = Mat('rueda', '#241a38', .5); piel = Mat('piel', '#f0b48a', .6); pelo = Mat('pelo', '#4a2a20', .7); ropa = Mat('ropa', '#ffffff', .7)
    plate('casco', [(-.72, .18), (.56, .18), (.78, .34), (.76, .52), (.5, .66), (.3, .5), (-.6, .5), (-.74, .62)], .6, m, .08, 4)
    tube('franja', [(-.68, -.34, .34), (.7, -.34, .34)], .045, b, 6)
    for x in (-.45, .42): ball('r', (x, -.3, .13), (.13, .1, .13), n, 3); ball('e', (x, -.4, .13), .045, b, 2)
    for x in (-.36, .08): ball('torso', (x, 0, .62), (.17, .2, .22), ropa, 3); ball('cabeza', (x + .02, -.02, .94), .15, piel, 3); ball('pelo', (x - .03, .01, 1.02), (.16, .16, .11), pelo, 3); tube('brazo', [(x, -.2, .66), (x + .1, -.22, .92), (x + .2, -.2, 1.08)], .04, piel, 4)
    ortho(0, .6, 1.7, 1.275, 1.9, 0); shoot(f'/tmp/vagon{i}.png'); tira.paste(Image.open(f'/tmp/vagon{i}.png').convert('RGBA').resize((160, 120)), (i * 160, 0))
a = tira.crop((0, 0, 480, 120)); os.makedirs(f'{P}/img/plaza', exist_ok=True); a.save(f'{P}/img/plaza/vagon.webp', quality=90, alpha_quality=95, method=6); print(a.size)
