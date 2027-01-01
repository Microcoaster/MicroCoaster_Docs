'use strict';
/* Les fiches des figures (directive ::figure, page layout/elements) : leurs pièces et leurs supports, lus dans data/figures.json.
   Ce fichier est écrit par `node data/assemblies/render.mjs --sheet fig-…`, qui compte les pièces de la scène : la liste ne peut pas
   contredire la vue 3D. La voie (spine, rails, traverses) se déduit de la longueur, comme pour le looping : 3 cm de marge, et une
   traverse tous les 8,75 mm, clips de spine compris. */

const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data', 'figures.json');
const TIE = 8.75, SPARE = 30;
const KIT_TIE = 10.06; // l'écart moyen des traverses d'un kit : 305 sur les 3,07 m du Legacy Kit
const beam = (x) => ({ part: 'legacy-support-beams', label: `Support-${x.toUpperCase()}` });
// Le modèle 3D de chaque pièce, dans l'ordre de la liste, et sa fiche. Le collier à embout du modèle, joint-f, est vendu sous le nom de Joint-E.
const PARTS = [
  ...['a', 'b', 'c', 'd', 'e'].map((x) => [`platform-${x}`, { part: `legacy-platform-${x}` }]),
  ...['a', 'b', 'c', 'd'].map((x) => [`foot-${x}`, { part: `legacy-feet-${x}` }]),
  ['base-hex', { part: 'legacy-fundament' }],
  ...['a', 'b', 'c', 'd', 'e'].map((x) => [`support-${x}`, beam(x)]),
  ['joint-a', { part: 'legacy-joint-a' }],
  ['joint-b', { part: 'legacy-joint-b' }],
  ['joint-c', { part: 'legacy-joint-c' }],
  ['joint-f', { part: 'legacy-joint-e' }],
  ['bolts', { part: 'legacy-bolt-nut' }],
  ['hub-b', { part: 'legacy-track-b' }],
  ['hub-c', { part: 'legacy-track-c' }],
  ['tie-mount', { part: 'legacy-spine-clip' }],
];

let cache = null, stamp = 0;
function load() {
  const at = fs.statSync(FILE).mtimeMs;
  if (!cache || at !== stamp) [cache, stamp] = [JSON.parse(fs.readFileSync(FILE, 'utf8')), at];
  return cache;
}

/** Ce qu'un circuit demande en plus de son kit, pièce par pièce. Le Legacy Plus est le Legacy Kit et ses deux extensions. */
function extra(id, cat) {
  const s = load()[id], have = {}, key = (line) => line.label && /^Support-/.test(line.label) ? line.label : line.part;
  const add = (lines) => { for (const l of lines) have[key(l)] = (have[key(l)] || 0) + Number(l.qty); };
  for (const step of cat.kits[s.kit === 'plus' ? 'legacy' : s.kit].steps) if (!step.item) add(step.parts.filter((l) => l.part && l.qty));
  if (s.kit === 'plus') for (const x of ['legacy-length-expansion', 'legacy-height-expansion']) add(cat.byId.get(x).includes.filter((l) => l.part && l.qty));
  have['legacy-bolt-nut'] = ((have['legacy-joint-a'] || 0) + (have['legacy-joint-b'] || 0)) / 2;
  const list = PARTS.map(([model, line]) => ({ qty: Math.ceil((model === 'bolts' ? s.bolts : s.parts[model] || 0) - (have[key(line)] || 0)), ...line }));
  const ties = Math.round(s.L / KIT_TIE) - s.parts['tie-mount'] - have['legacy-track-a'];
  return [...list, { qty: ties, part: 'legacy-track-a' }].filter((l) => l.qty > 0);
}

/** Les lignes de la liste de pièces, au format des grilles du catalogue. */
function parts(id) {
  const sheet = load()[id];
  const count = { ...sheet.parts, bolts: sheet.bolts };
  const lost = Object.keys(count).filter((m) => !PARTS.some(([model]) => model === m));
  if (lost.length) throw new Error(`${id} : pièces sans fiche : ${lost.join(', ')}`);
  const list = PARTS.filter(([model]) => count[model]).map(([model, line]) => ({ qty: count[model], ...line }));
  return [...list, { qty: 1, part: 'legacy-rails-spine', label: 'Spine' }, { qty: Math.round(sheet.L / TIE) - count['tie-mount'], part: 'legacy-track-a' }, { qty: 2, part: 'legacy-rails-spine', label: 'Rail' }];
}

const WORDS = {
  fr: {
    title: 'Pièces et supports',
    places: 'La place de chaque support',
    loop: (rows) => `La base, plateforme par plateforme, du bout de la ligne du lift jusqu'à l'arrière de son bloc : ${rows}.`,
    before: (rows) => `La base, première ligne, du bout de celle du lift jusqu'à la Platform-D qui s'y accroche : ${rows}.`,
    after: (rows) => `Seconde ligne, de la Platform-E accrochée en face jusqu'à l'arrière du bloc du lift : ${rows}.`,
    inner: (rows) => `La petite ligne, à l'intérieur, de la Platform-E à la Platform-D : ${rows}.`,
    thread: (rows) => `La base, première ligne, du bout de celle du lift jusqu'après le looping : ${rows}.`,
    bend: (rows) => `Le demi-tour, de là jusqu'à la Platform-D accrochée sous le looping : ${rows}.`,
    rest: (rows) => `Le retour, de la Platform-E accrochée en face jusqu'à l'arrière du bloc du lift : ${rows}.`,
    lift: 'Les supports du lift et de la descente restent ceux du kit : ils ne sont pas dans le tableau.',
    none: 'Aucun',
    cut: (cm) => `La spine et les deux rails se coupent à ${cm} cm, avec 3 cm de marge.`,
    base: (rows) => `La base, plateforme par plateforme depuis l'entrée : ${rows}.`,
    ring: (rows) => `L'anneau s'accroche à la ligne par une Platform-E et une Platform-D : ${rows}.`,
    second: (rows) => `La seconde ligne, sous l'autre côté de la voie : ${rows}.`,
    bridge: (rows) => `Le pont entre les deux, tenu par une Platform-E et une Platform-D : ${rows}.`,
    crest: 'Distance de la crête du lift',
    heads: ['N°', "Distance de l'entrée", 'Hauteur de la voie', 'Support', 'Tubes, de bas en haut', 'Posé sur'],
    kind: { post: 'Poteau droit', elbow: 'Poteau droit, coude en haut', lean: 'Poteau penché', tilt: 'Poteau penché, Track-C en haut', stub: 'Deux Joint-A, sans tube', frame: 'Chevalet en A', gantry: 'Portique', crown: 'Barre du sommet', rung: 'Barre entre deux grandes jambes' },
    legs: (t, bar) => `Deux jambes : ${t}. Barre : ${bar}`,
    brace: (n) => (n > 1 ? `${n} contrefiches` : 'une contrefiche'),
    hole: 'Plateforme',
    feet: (x, n) => `${n > 1 ? `${n} ` : ''}Feet-${x}`,
    tall: 'Les quatre jambes',
  },
  en: {
    title: 'Parts and supports',
    places: 'The place of each support',
    loop: (rows) => `The base, platform by platform, from the end of the lift line to the back of its block: ${rows}.`,
    before: (rows) => `The base, first line, from the end of the lift line to the Platform-D that clips to it: ${rows}.`,
    after: (rows) => `Second line, from the Platform-E clipped on the other side to the back of the lift block: ${rows}.`,
    inner: (rows) => `The short line inside, from the Platform-E to the Platform-D: ${rows}.`,
    thread: (rows) => `The base, first line, from the end of the lift line to just past the loop: ${rows}.`,
    bend: (rows) => `The half-turn, from there to the Platform-D clipped under the loop: ${rows}.`,
    rest: (rows) => `The return, from the Platform-E clipped on the other side to the back of the lift block: ${rows}.`,
    lift: 'The supports of the lift and of the drop stay those of the kit: they are not in the table.',
    none: 'None',
    cut: (cm) => `Cut the spine and the two rails to ${cm} cm, which leaves 3 cm to spare.`,
    base: (rows) => `The base, platform by platform from the entry: ${rows}.`,
    ring: (rows) => `The ring clips to the line with one Platform-E and one Platform-D: ${rows}.`,
    second: (rows) => `The second line, under the other side of the track: ${rows}.`,
    bridge: (rows) => `The bridge between the two, held by one Platform-E and one Platform-D: ${rows}.`,
    crest: 'Distance from the lift crest',
    heads: ['No.', 'Distance from the entry', 'Track height', 'Support', 'Tubes, bottom to top', 'Stands on'],
    kind: { post: 'Straight post', elbow: 'Straight post, elbow on top', lean: 'Leaning post', tilt: 'Leaning post, Track-C on top', stub: 'Two Joint-A, no tube', frame: 'A-frame', gantry: 'Gantry', crown: 'Bar at the top', rung: 'Bar between two long legs' },
    legs: (t, bar) => `Two legs: ${t}. Bar: ${bar}`,
    brace: (n) => (n > 1 ? `${n} braces` : 'one brace'),
    hole: 'Platform',
    feet: (x, n) => `${n > 1 ? `${n} ` : ''}Feet-${x}`,
    tall: 'The four legs',
  },
};

const chain = (s) => [...s].map((x) => x.toUpperCase()).join(' + ');
const row = (s) => [...s].map((x) => x.toUpperCase()).join(', ');

/** La fiche d'une figure, en mots : { title, notes, heads, rows }. */
function sheet(id, lang) {
  const s = load()[id];
  if (!s) return null;
  const w = WORDS[lang] || WORDS.en, cm = (mm) => `${Math.round(mm / 10)} cm`;
  const notes = s.kit ? [...s.lines.map(([kind, types]) => w[kind](row(s.kit === 'lite' ? [...types].reverse().join('') : types))), w.lift] : [...s.lines.map(([kind, types]) => w[kind === 'main' ? 'base' : kind](row(types))), w.cut(Math.round((s.L + SPARE) / 10))];
  const rows = s.supports.map((p, i) => {
    const pair = p.kind === 'frame' || p.kind === 'gantry' || p.kind === 'rung';
    const braces = (p.braces || []).map(([tubes]) => chain(tubes));
    const extra = braces.length ? `, ${w.brace(braces.length)} : ${[...new Set(braces)].join(lang === 'fr' ? ' et ' : ' and ')}` : '';
    const feet = [...(p.foot ? [[p.foot, pair ? 2 : 1]] : p.kind === 'crown' ? [] : [[null, 1]]), ...(p.braces || []).map(([, foot]) => [foot, 1])];
    const on = [...new Set(feet.map(([f]) => f))].map((f) => (f ? w.feet(f.toUpperCase(), feet.reduce((n, [g, k]) => n + (g === f ? k : 0), 0)) : w.hole)).join(', ');
    return [String(i + 1), cm(p.s), cm(p.y), w.kind[p.kind], pair ? w.legs(chain(p.tubes), chain(p.bar)) : `${chain(p.tubes) || w.none}${lang === 'fr' ? extra : extra.replace(' :', ':')}`, p.kind === 'crown' ? w.tall : on];
  });
  return { title: s.kit ? w.places : w.title, kit: s.kit, notes, heads: s.kit ? [w.heads[0], w.crest, ...w.heads.slice(2)] : w.heads, rows };
}

module.exports = { load, parts, extra, sheet };
