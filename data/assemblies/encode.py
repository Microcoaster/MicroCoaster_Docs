"""Encode les images rendues par render.mjs : la boucle animée <id>.webp et l'image fixe <id>-840/-1680.webp.
   python -I -X utf8 encode.py <dossier des images> <dossier de sortie> <id> <images par seconde> <largeur> <fondu en secondes>
   La boucle se referme par un fondu de l'assemblage terminé vers les pièces séparées : pas de saut au raccord."""
import glob
import os
import sys
from PIL import Image, ImageChops

src, out, name, fps, width, fade = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]), float(sys.argv[6])
QUALITY = int(os.environ.get('ASSEMBLY_QUALITY', '86'))
frames = []
for f in sorted(glob.glob(os.path.join(src, 'f*.png'))):
    im = Image.open(f).convert('RGB')
    frames.append(im.resize((width, round(width * im.height / im.width)), Image.LANCZOS))
# Les images identiques qui se suivent (les temps d'arrêt) n'en font qu'une, plus longue.
kept, durations = [], []
step = round(1000 / fps)
for im in frames:  # les temps d'arrêt
    if kept and ImageChops.difference(kept[-1], im).getbbox() is None:
        durations[-1] += step
    else:
        kept.append(im)
        durations.append(step)
# Le fondu de fermeture : cinq images, deux fois plus longues.
n = 5 if fade else 0  # sans durée : la boucle se referme d'elle-même
kept += [Image.blend(frames[-1], frames[0], (i + 1) / (n + 1)) for i in range(n)]
durations += [round(1000 * fade / max(n, 1))] * n
# Une image clé toutes les quatre images au plus : sans cela, les pièces en mouvement laissent une traînée sur le fond
# et les fondus se pavent de petits carrés.
target = os.path.join(out, f'{name}.webp')
# ASSEMBLY_KEY=all : chaque image est entière. À employer quand tout le cadre bouge (on-ride) : une image partielle
# laisse des rectangles visibles dans le dégradé du ciel.
kmin, kmax = (0, 1) if os.environ.get('ASSEMBLY_KEY') == 'all' else (2, 4)
kept[0].save(target, save_all=True, append_images=kept[1:], duration=durations, loop=0, quality=QUALITY, method=6, kmin=kmin, kmax=kmax)
still = Image.open(os.path.join(src, 'still.png')).convert('RGB')
for w in (1680, 840):
    still.resize((w, round(w * still.height / still.width)), Image.LANCZOS).save(os.path.join(out, f'{name}-{w}.webp'), quality=86, method=6)
print(f'{name}: {len(kept)} images, {sum(durations) / 1000:.1f} s, {os.path.getsize(target) / 1024:.0f} Ko')
