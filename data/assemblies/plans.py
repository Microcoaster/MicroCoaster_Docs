"""Les vues d'ensemble des circuits (directive ::circuit), du rendu aux fichiers du site :
     node data/assemblies/render.mjs --shots <dossier> view-classic end     (SHOT_WIDTH=1920)
     python data/assemblies/plans.py <dossier>
"""
import glob
import os
import sys

from PIL import Image

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'img', 'circuits')
os.makedirs(out, exist_ok=True)
for path in glob.glob(os.path.join(sys.argv[1], 'view-*-end.png')):
    name = os.path.basename(path)[5:-8]
    picture = Image.open(path).convert('RGB')
    for width in (480, 960):
        small = picture.resize((width, round(width * picture.height / picture.width)), Image.LANCZOS)
        small.save(os.path.join(out, f'{name}-{width}.webp'), quality=88, method=6)
