"""Les images du montage d'un circuit : plates.py <dossier des PNG> <assets/img/manual> <nom>. Écrit <nom>/NN-840.webp et NN-1680.webp, et leur taille dans manifest.json."""
import json
import sys
from pathlib import Path

from PIL import Image

src, out, name = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
(out / name).mkdir(exist_ok=True)
index = json.loads((out / 'manifest.json').read_text('utf8'))
for key in [k for k in index if k.startswith(f'{name}/')]:
    del index[key]
for png in sorted(src.glob('*.png')):
    image = Image.open(png).convert('RGB')
    for width in (840, 1680):
        image.resize((width, round(image.height * width / image.width)), Image.LANCZOS).save(out / name / f'{png.stem}-{width}.webp', quality=86, method=6)
    index[f'{name}/{png.stem}'] = [1680, round(image.height * 1680 / image.width)]
(out / 'manifest.json').write_text(json.dumps(index, indent=1, ensure_ascii=False) + '\n', 'utf8', newline='\n')
print(name, len(list(src.glob('*.png'))), 'vues')
