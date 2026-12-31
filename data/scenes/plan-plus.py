"""Le plan coté du Legacy Plus, tracé depuis la scène : contour réel de chaque pièce, vu de dessus et de côté.
   python -I -X utf8 data/scenes/plan-plus.py   (après build-plus.mjs) -> data/plans/legacy-plus.json
   Repère du dessin : X = -x, Y = -z (dessus) ou -y (côté), comme les vues 3D : l'Immelmann à gauche, le départ à droite."""
import json, struct, os
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
load = lambda name: json.load(open(os.path.join(HERE, name), encoding='utf8'))
scene, moves, legacy = load('legacy-plus.json'), load('legacy-plus-moves.json'), load('legacy.json')

# ---------- Le modèle : les triangles de chaque pièce, en millimètres ----------
blob = open(os.path.join(ROOT, 'assets' + scene['model']), 'rb').read()
size = struct.unpack('<I', blob[12:16])[0]
gltf, data = json.loads(blob[20:20 + size]), blob[28 + size:]
KIND = {5126: '<f4', 5125: '<u4', 5123: '<u2'}

def read(i):
    a = gltf['accessors'][i]; v = gltf['bufferViews'][a['bufferView']]
    n = {'SCALAR': 1, 'VEC3': 3}[a['type']]; step = v.get('byteStride')
    start = v.get('byteOffset', 0) + a.get('byteOffset', 0); kind = np.dtype(KIND[a['componentType']])
    if step and step != n * kind.itemsize:
        return np.array([np.frombuffer(data, kind, n, start + k * step) for k in range(a['count'])])
    return np.frombuffer(data, kind, a['count'] * n, start).reshape(-1, n)

def turn(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])

def triangles(node, first=True):
    out = []
    if 'mesh' in node:
        for p in gltf['meshes'][node['mesh']]['primitives']:
            v = read(p['attributes']['POSITION']) * 1000.0
            out.append(v[read(p['indices'])[:, 0].astype(int)].reshape(-1, 3, 3))
    for c in node.get('children', []):
        child = gltf['nodes'][c]; t = triangles(child, False)
        if t is None: continue
        t = t * np.array(child.get('scale', [1, 1, 1]))
        t = t @ turn(child.get('rotation', [0, 0, 0, 1])).T + np.array(child.get('translation', [0, 0, 0])) * 1000.0
        out.append(t)
    return np.concatenate(out) if out else None

NODES = {n['name']: n for n in reversed(gltf['nodes']) if 'name' in n}
CACHE = {}
def shape(model):
    if model not in CACHE: CACHE[model] = triangles(NODES[model])
    return CACHE[model]

def placed(p):
    t = shape(p['model']) * np.array([1, p.get('sy', 1), 1])
    return t @ turn(p['at'][3:7]).T + np.array(p['at'][:3])

# ---------- Contour d'une ombre : dessin en points fins, puis suivi du bord ----------
def outline(tris2d, step, keep, least=0):
    pts = tris2d.reshape(-1, 2); low = pts.min(0) - 3 * step
    w, h = (np.ceil((pts.max(0) - low) / step) + 4).astype(int)
    im = Image.new('1', (int(w), int(h))); pen = ImageDraw.Draw(im)
    for t in (tris2d - low) / step: pen.polygon([tuple(q) for q in t], fill=1, outline=1)
    a = np.array(im).astype(np.int8)
    # bords orientés entre une case pleine et une case vide, chaînés en boucles
    edges = {}
    H, W = a.shape
    for (ys, xs), e in [(np.nonzero(a & (1 - np.roll(a, 1, 0))), (0, 0, 1, 0)), (np.nonzero(a & (1 - np.roll(a, -1, 1))), (1, 0, 1, 1)), (np.nonzero(a & (1 - np.roll(a, -1, 0))), (1, 1, 0, 1)), (np.nonzero(a & (1 - np.roll(a, 1, 1))), (0, 1, 0, 0))]:
        for y, x in zip(ys.tolist(), xs.tolist()): edges.setdefault((x + e[0], y + e[1]), []).append((x + e[2], y + e[3]))
    loops = []
    while edges:
        start = next(iter(edges)); q = start; loop = []
        while True:
            loop.append(q); nxt = edges[q].pop()
            if not edges[q]: del edges[q]
            q = nxt
            if q == start or q not in edges: break
        L = np.array(loop, float)
        L = (L + np.roll(L, -1, 0)) / 2  # le milieu des bords : plus d'escalier d'un point
        area = abs(np.sum(L[:, 0] * np.roll(L[:, 1], -1) - L[:, 1] * np.roll(L[:, 0], -1))) / 2 * step * step
        if area > least and len(L) > 6: loops.append(simple(L * step + low, keep))
    return [q for q in loops if len(q) > 2]

def simple(L, eps):
    far = int(np.argmax(((L - L[0]) ** 2).sum(1)))
    def cut(p):
        keep, stack = {0, len(p) - 1}, [(0, len(p) - 1)]
        while stack:
            i, j = stack.pop()
            if j < i + 2: continue
            d = p[j] - p[i]; n = np.hypot(*d) or 1
            dist = np.abs(d[0] * (p[i + 1:j, 1] - p[i, 1]) - d[1] * (p[i + 1:j, 0] - p[i, 0])) / n
            k = int(np.argmax(dist))
            if dist[k] > eps: keep.add(i + 1 + k); stack += [(i, i + 1 + k), (i + 1 + k, j)]
        return p[sorted(keep)]
    return np.concatenate([cut(L[:far + 1])[:-1], cut(np.concatenate([L[far:], L[:1]]))[:-1]])

num = lambda v: ('%.1f' % v).rstrip('0').rstrip('.').replace('-0', '0') if abs(v) < 0.05 else ('%.1f' % v).rstrip('0').rstrip('.')
path = lambda loops: ''.join('M' + ' '.join(f'{num(x)} {num(y)}' for x, y in q) + 'z' for q in loops)
line = lambda pts: 'M' + ' '.join(f'{num(x)} {num(y)}' for x, y in pts)

TOP, SIDE = (lambda v: np.stack([-v[..., 0], -v[..., 2]], -1)), (lambda v: np.stack([-v[..., 0], -v[..., 1]], -1))
parts = moves['parts']; box = lambda p: p.get('box', 'kit')
out = {'shapes': {}, 'top': {}, 'side': {}}

# Dessus : plateformes, pieds, pièces du lift et du freinage
def flat(p):  # un contour par forme, tourné ensuite à sa place
    m = p['model']
    if m not in out['shapes']: out['shapes'][m] = path(outline(TOP(shape(m)), 0.25, 0.3, 4))
    c, s = turn(p['at'][3:7])[0, 0], turn(p['at'][3:7])[2, 0]
    flip = turn(p['at'][3:7])[1, 1] < 0
    assert not flip, m
    return [m, round(-p['at'][0], 1), round(-p['at'][2], 1), round(float(np.degrees(np.arctan2(s, c))), 1), box(p)]

ground = [p for p in parts if p['model'].startswith(('platform', 'foot', 'base-hex')) and p['at'][1] < 30]
out['top']['pieces'] = [flat(p) for p in sorted(ground, key=lambda p: (p['model'] != 'base-hex', p['model'].startswith('platform')))]
letters = []
for p in ground:
    if p['model'] == 'base-hex': continue
    t = TOP(placed(p)).reshape(-1, 2)
    if p['model'].startswith('platform'): at = (t.min(0) + t.max(0)) / 2 if False else TOP((np.array(p['at'][:3]) + turn(p['at'][3:7]) @ ((shape(p['model']).reshape(-1, 3).min(0) + shape(p['model']).reshape(-1, 3).max(0)) / 2))[None])[0]
    else: at = min((TOP(np.array(q['at'][:3])[None])[0] for q in ground if q['model'] == 'base-hex'), key=lambda c: np.min(np.hypot(*(t - c).T)) + np.hypot(*(np.array(c) - TOP(np.array(p['at'][:3])[None])[0])) * 1e-3)
    letters.append([p['model'][-1].upper(), round(float(at[0]), 1), round(float(at[1]), 1), box(p), 'foot' if p['model'].startswith('foot') else 'platform'])
out['top']['letters'] = letters
high = [p for p in parts if p['model'].startswith(('lift', 'brake-run'))]
out['top']['over'] = {k: path(outline(TOP(np.concatenate([placed(p) for p in high if box(p) == k])), 0.5, 0.45, 60)) for k in ('kit', 'height')}

# Côté : toute la structure, par boîte
out['side']['bodies'] = {k: path(outline(SIDE(np.concatenate([placed(p) for p in parts if box(p) == k])), 0.6, 0.5, 40)) for k in ('kit', 'height', 'length')}

# La voie : les deux rails, à leur vraie place
T = scene['track']
P = np.array(T['lift'][:-1] + T['path'][:-1]); C, N = P[:, :3], P[:, 3:6]
tangent = np.roll(C, -1, 0) - np.roll(C, 1, 0); tangent /= np.linalg.norm(tangent, axis=1)[:, None]
across = np.cross(tangent, N); across /= np.linalg.norm(across, axis=1)[:, None]
for view, V in (('top', TOP), ('side', SIDE)):
    out[view]['rails'] = ''.join(line(simple(V(C + across * s * T['gauge'] / 2), 0.25)) + 'z' for s in (-1, 1))
    out[view]['spine'] = ''.join(line(simple(V(np.array(T['path'])[a:b + 1, :3] + np.array(T['path'])[a:b + 1, 3:6] * T['spineOffset']), 0.3)) for a, b in T['spine'])

# Les cotes, mesurées sur les pièces et la voie
def extent(ps, track):
    v = np.concatenate([placed(p).reshape(-1, 3) for p in ps] + [np.array(track['path'])[:, :3], np.array(track['lift'])[:, :3]])
    return v.min(0), v.max(0)
lo, hi = extent(parts, T)
old = [dict(p, at=p['was'][:7], sy=p['was'][7] if len(p['was']) > 7 else 1) for p in parts if 'was' in p] + moves['gone']
lo0, hi0 = extent(old, legacy['track'])
crest = lambda t: max(q[1] for q in t['lift'] + t['path'])
out['size'] = {'low': [round(float(v), 1) for v in lo], 'high': [round(float(v), 1) for v in hi], 'crest': round(crest(T), 1), 'track': T['length'],
               'before': {'low': [round(float(v), 1) for v in lo0], 'high': [round(float(v), 1) for v in hi0], 'crest': round(crest(legacy['track']), 1), 'track': legacy['track']['length']}}
os.makedirs(os.path.join(ROOT, 'data', 'plans'), exist_ok=True)
text = json.dumps(out, separators=(',', ':'))
open(os.path.join(ROOT, 'data', 'plans', 'legacy-plus.json'), 'w', encoding='utf8', newline='').write(text + '\n')
print(len(text), 'octets', out['size'], {k: len(v) for k, v in out['shapes'].items()}, {k: len(v) for k, v in out['side']['bodies'].items()})
