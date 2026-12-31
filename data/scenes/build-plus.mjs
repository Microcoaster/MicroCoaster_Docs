/* Construit data/scenes/legacy-plus.json : le Legacy Plus, dans l'implantation que propose plus-design.mjs.
     node data/scenes/build-plus.mjs          (à relancer après toute modification du dessin ou de build-legacy.mjs)
   Les contrôles sont ceux du Legacy Kit : emboîtements, longueur des tubes, raccords du lift, voie, collisions. S'y ajoute
   le compte des pièces : ce que le circuit utilise doit tenir dans le Legacy Kit et ses deux extensions. */
process.env.SCENE_LOG = '1';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from '../../assets/vendor/three/three.module.min.js';
import { build, control, controlTubes, controlLift, controlTrack, controlClash, V } from './build-legacy.mjs';
import { compose, marks, number, plates } from './views.mjs';
import { trainOnLift } from './tour.mjs';
import { design, TURN } from './plus-design.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), read = (f) => JSON.parse(fs.readFileSync(path.join(here, '..', f), 'utf8'));
const B = build(design());
const { pieces, PATH, LIFTPATH, chain } = B;
const failed = control(B) + controlTubes(B) + controlLift(B) + controlTrack(B) + controlClash(B);

/* ---------- Le compte ---------- Ce que contiennent les boîtes, ce que le circuit utilise. */
const LETTERS = /^(Support-[A-E]|Lift-Segment-[A-C])/;
const key = (l) => (l.label && (LETTERS.exec(l.label) || [])[1]) || l.part;
const stock = {};
const put = (box, l, qty = l.qty) => { if (l.part) ((stock[key(l)] ||= { kit: 0, length: 0, height: 0, used: 0 })[box] += qty); };
for (const step of read('kits/legacy.json').steps) if (!step.extension) for (const l of step.parts) put('kit', l);
{
  const found = {}, walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (/^legacy-(length|height)-expansion$/.test(o.id)) found[o.id] = o; Object.values(o).forEach(walk); } };
  walk(read('catalogue.json'));
  for (const box of ['length', 'height']) for (const l of found[`legacy-${box}-expansion`].includes) put(box, l);
}
for (const p of pieces) if (p.part && !p.free && !p.walk && !/^(spine|rail|screw)/.test(p.model)) put('used', p, p.instances ? p.instances.length : 1);
let short = 0;
for (const [k, s] of Object.entries(stock)) {
  const have = s.kit + s.length + s.height;
  if (!s.used) continue;
  /* Le contenu publié de la Length ne liste pas les clips de ses quatre têtes ; la photo de l'extension montée les montre. */
  if (s.used > have + (k === 'legacy-spine-clip' ? 4 : 0)) short++;
  console.log(`  ${k.padEnd(26)} kit ${String(s.kit).padStart(3)}  Length ${String(s.length).padStart(2)}  Height ${String(s.height).padStart(2)}  utilisées ${String(s.used).padStart(3)}  ${s.used > have ? 'IL EN MANQUE ' + (s.used - have) : have > s.used ? `reste ${have - s.used}` : ''}`);
}
const links = chain.links, linkStock = 195 + 60;
console.log(`voie ${Math.round(B.TRACK_LENGTH)} mm (Legacy Kit : 3068, soit ${Math.round(B.TRACK_LENGTH - 3068)} de plus pour 1200 fournis), ${B.ties.length} traverses au pas de ${B.TIE_PITCH.toFixed(2)} mm, chaîne ${links} maillons sur ${linkStock}, Track-Bridge Up-curved à ${B.MISS['Track-Bridge Up-curved à côté de la voie'].toFixed(2)} mm de la voie`);
if (failed || short || B.TRACK_LENGTH - 3068 > 1200 || links > linkStock) { console.error(`${failed} contrôle(s) hors tolérance, ${short} pièce(s) en manque`); if (!process.argv.includes('--loose')) process.exit(1); }

/* ---------- La scène ---------- Les vues montrent ce qui change : le Legacy Kit en gris, les pièces de l'étape en noir. */
const FACE = [-0.66, 0.62, -1], tagged = (...tags) => (p) => tags.includes(p.tag);
const LIFT = B.LIFT, added = LIFT[3], isAdded = (p) => p === added || p.seam === 4 || p.seam === 3;
const base = (p) => p.model.startsWith('platform-') && (p.page === 50 || p.page === 60);
const heightLegs = (p) => /^T[34][ab]$/.test(p.name || '') || /^sup:T[34]\b/.test(p.tag);
const crest = (p) => p.tag === 'sup:T2' || /^T2[a-d]$/.test(p.name || '') || LIFT.slice(3).includes(p) || p.seam >= 3 || /^(sup|head):U[123]$/.test(p.tag) || ['U1', 'U2', 'U3', 'M4:2'].includes(p.name) || (p.tag === 'post' && Math.hypot(p.m.elements[12] - B.posts['M4:2'].piece.m.elements[12], p.m.elements[14]) < 5);
const near = (on) => (p) => p.m && Math.hypot(p.m.elements[12] - B.posts[on].piece.m.elements[12], p.m.elements[14] - B.posts[on].piece.m.elements[14]) < 5;
const length = (p) => p.model !== 'tie-mount' && (/^A[1-4]/.test(p.name || '') || /^(sup|head):A[1-4]$/.test(p.tag) || (['post', 'fund'].includes(p.tag) && (near('L2:1')(p) || near('L5:0')(p))));
const later = (p) => ['mounts', 'spine', 'ties', 'splice', 'rails', 'chain'].includes(p.tag) || p.walk;
const PLATES = [
  { final: true, from: FACE },
  { step: 2, pick: base, from: FACE },
  { step: 3, pick: heightLegs, from: [1, 0.75, -1], near: 1.5 },
  { step: 4, pick: crest, from: [1, 0.6, -1], near: 1.12 },
  { step: 5, pick: length, from: [0.35, 0.7, 1], near: 1.35 },
  { step: 6, pick: (p) => ['mounts', 'spine', 'splice'].includes(p.tag), from: FACE },
  { step: 7, pick: (p) => ['ties', 'rails'].includes(p.tag), colour: true, from: FACE },
  { step: 8, pick: tagged('chain'), colour: true, from: [0.25, 0.42, -1], at: V(330, 235, 0), half: 250 },
  { step: 9, pick: (p) => p.walk, from: [0.18, 0.4, -1], at: V(340, 235, 0), half: 250 },
];
const fixed = (p) => !base(p) && !heightLegs(p) && !crest(p) && !length(p) && !later(p);
number(PLATES, pieces, fixed);
compose({ PLATES, pieces, path: PATH, lift: LIFTPATH, unitBox: [V(-85, 0, -60), V(-85, 48, 18), V(82, 56, -60), V(82, 0, 18)] });

const r2 = (x) => Math.round(x * 100) / 100, r5 = (x) => Math.round(x * 1e5) / 1e5;
const pq = (m) => { const p = V(), q = new T.Quaternion(); m.decompose(p, q, V()); return [r2(p.x), r2(p.y), r2(p.z), r5(q.x), r5(q.y), r5(q.z), r5(q.w)]; };
const line = (piece) => {
  const out = { model: piece.model, plate: piece.plate };
  if (piece.part && !piece.free) out.part = piece.part;
  if (piece.label && !piece.free) out.label = piece.label;
  else if (piece.free && /^support-/.test(piece.model)) out.letter = piece.label.slice(-1);
  if (piece.instances) out.qty = piece.instances.length; else if (piece.qty) out.qty = piece.qty;
  if (piece.sy) out.sy = r5(piece.sy);
  if (piece.length) out.length = piece.length;
  if (piece.bend) out.bend = piece.bend;
  Object.assign(out, marks(piece));
  if (piece.instances) out.instances = piece.instances.map(pq); else if (!['spine', 'rail'].includes(piece.model)) out.at = pq(piece.m);
  return out;
};
const sample = (q) => [r2(q.P.x), r2(q.P.y), r2(q.P.z), r5(q.n.x), r5(q.n.y), r5(q.n.z)];
const scene = {
  kit: 'legacy-plus', units: 'mm', model: '/models/legacy-kit.glb', extent: 1050,
  train: await trainOnLift(100), plates: plates(PLATES),
  track: { gauge: 18, railRadius: 1.7, spineOffset: -10.8, spineRadius: 2, spine: B.SPINES, path: PATH.map(sample), lift: LIFTPATH.map(sample), length: Math.round(B.TRACK_LENGTH), liftLength: Math.round((LIFTPATH.length - 1) * 2) },
  chain: { pitch: Math.round((chain.loop / chain.links) * 1000) / 1000, loop: Math.round(chain.loop * 10) / 10, links: chain.links },
  steps: PLATES.map((d) => ({ n: d.n, parts: pieces.filter((p) => p.plate === d.n).map(line) })),
  overview: [],
};
fs.writeFileSync(path.join(here, 'legacy-plus.json'), `${JSON.stringify(scene)}\n`);

/* ---------- Le passage du Legacy Kit au Legacy Plus ---------- Pour la boucle `plus-grow` : d'où vient chaque pièce. Une pièce
   commune garde son nom d'une version à l'autre ; elle part de sa place dans le Legacy Kit (`was`). Les autres arrivent
   (`box` : de quelle boîte), et celles que la hauteur remplace s'en vont (`gone`). */
const L = build({}), names = (list) => { const seen = {}, out = new Map(); for (const p of list) { if (!p.m || p.instances || later(p)) continue; const z = p.tag === 'sup:T2' ? Math.sign(Math.round(p.m.elements[14])) : 0, k = `${p.tag}|${p.name || ''}|${p.model}|${z}`; // les deux jambes de la crête ne s'échangent pas
    seen[k] = (seen[k] || 0) + 1; out.set(`${k}|${seen[k]}`, p); } return out; };
const now = names(pieces), old = names(L.pieces);
/* Les segments du lift : le Lift-Segment-B ajouté est le troisième ; les segments du haut glissent avec la crête. */
/* Le chevalet de la crête et le haut du lift se démontent, puis se remontent plus haut. */
const rebuilt = (p) => /^sup:T2/.test(p.tag) || p.name === 'T2d' || /^(sup|head):U[12]$/.test(p.tag) || (p.tag === 'lift' && LIFT.indexOf(p) > 2 && p !== added);
const parts = [];
for (const [k, p] of now) { const o = old.get(k), row = line(p); delete row.plate; delete row.on; delete row.apart; if (o && rebuilt(p)) row.again = true; if (o) row.was = [...pq(o.m), r5(o.sy || 1)]; else row.box = heightLegs(p) || p === added || /^sup:T2/.test(p.tag) || p.name === 'X1' ? 'height' : 'length'; parts.push(row); }
const gone = [...old].filter(([k]) => !now.has(k)).map(([, p]) => { const row = line(p); delete row.plate; delete row.on; delete row.apart; return row; });
fs.writeFileSync(path.join(here, 'legacy-plus-moves.json'), `${JSON.stringify({ turn: { angle: TURN, from: L.platforms.N1.from.toArray().map(r2), to: B.platforms.N1.from.toArray().map(r2) }, parts, gone })}\n`);
console.log(`passage : ${parts.filter((p) => p.was).length} pièces communes, ${parts.filter((p) => !p.was).length} qui arrivent, ${gone.length} qui s'en vont`);
{ const n = {}; for (const p of parts.filter((x) => !x.was)) n[`${p.box} ${p.label || p.model}`] = (n[`${p.box} ${p.label || p.model}`] || 0) + 1; console.log(n); }
