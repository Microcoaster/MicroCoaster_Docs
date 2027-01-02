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
  ['joint-d', { part: 'legacy-joint-d' }],
  ['joint-f', { part: 'legacy-joint-e' }],
  ['bolts', { part: 'legacy-bolt-nut' }],
  ['hub-b', { part: 'legacy-track-b' }],
  ['hub-c', { part: 'legacy-track-c' }],
  ['tie-mount', { part: 'legacy-spine-clip' }],
  ['lift-straight', { part: 'legacy-lift-segment-b', label: 'Lift-Segment-B' }],
];
// Et celles qu'une vue du montage montre en plus : le haut du lift, les passerelles et le frein.
const MORE = [
  ['lift-top', { part: 'legacy-lift-segment-c', label: 'Lift-Segment-C' }],
  ['lift-end', { part: 'legacy-lift-top' }],
  ['brake-run', { part: 'legacy-brake-run-segment' }],
  ['catwalk-bracket', { part: 'legacy-catwalk-bracket' }],
  ['catwalk-brake', { label: 'Catwalk', pic: 'fe-catwalk' }],
  ['links', { part: 'legacy-catwalk-link' }],
  ['screw-m2x4', { part: 'legacy-m2-screws', label: 'M2x4' }],
  ['screw-m2x5', { part: 'legacy-m2-screws', label: 'M2x5' }],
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
  const crossties = Math.round((s.L - (s.parts['brake-run'] ? 203 : 0)) / KIT_TIE) - s.parts['tie-mount'] - have['legacy-track-a'];
  return [...list, { qty: crossties, part: 'legacy-track-a' }].filter((l) => l.qty > 0);
}

/** Les lignes de la liste de pièces, au format des grilles du catalogue. */
function parts(id) {
  const sheet = load()[id];
  const count = { ...sheet.parts, bolts: sheet.bolts };
  const lost = Object.keys(count).filter((m) => !PARTS.some(([model]) => model === m));
  if (lost.length) throw new Error(`${id} : pièces sans fiche : ${lost.join(', ')}`);
  const list = PARTS.filter(([model]) => count[model]).map(([model, line]) => ({ qty: count[model], ...line }));
  return [...list, { qty: 1, part: 'legacy-rails-spine', label: 'Spine', pic: 'spine' }, { qty: Math.round(sheet.L / TIE) - count['tie-mount'], part: 'legacy-track-a' }, { qty: 2, part: 'legacy-rails-spine', label: 'Rail', pic: 'rail' }];
}

/** La même liste, avec les pièces Founders : chaque tête de support y tient déjà la spine, sans clip. */
const FOUNDERS = { 'legacy-brake-run-segment': { label: 'Brake-Run', pic: 'fe-brake-run' }, 'legacy-catwalk-bracket': { label: 'Catwalk-Bracket', pic: 'fe-catwalk-bracket' }, 'legacy-bolt-nut': { label: 'M3 + nut', pic: 'fe-m3' }, 'legacy-track-a': { part: 'founders-crosstie-a-pack', label: 'Crosstie-A' }, 'legacy-track-b': { part: 'founders-crosstie-b' }, 'legacy-track-c': { part: 'founders-crosstie-c' } };
const founders = (lines) => lines.filter((l) => l.part !== 'legacy-spine-clip').map(({ qty, part, label, pic }) => {
  if (!part) return { qty, label, pic };
  if (FOUNDERS[part]) return { qty, ...FOUNDERS[part] };
  if (part === 'legacy-support-beams') return { qty, part: `founders-tube-${label.slice(-1).toLowerCase()}` };
  if (part === 'legacy-rails-spine') return { qty, part: label === 'Spine' ? 'founders-track-spine' : 'founders-rails', label };
  return { qty, part: part.replace('legacy-feet-', 'founders-platform-extension-').replace('legacy-', 'founders-') };
});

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
    lift: (heads) => `Les supports du lift${heads ? ' et de la descente' : ''} restent ceux du kit : ils ne sont pas dans le tableau.`,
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
    uneven: (a, b, bar) => `Jambe gauche : ${a}. Jambe droite : ${b}. Barre : ${bar}`,
    brace: (n) => (n > 1 ? `${n} jambes de force` : 'une jambe de force'),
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
    lift: (heads) => `The supports of the lift${heads ? ' and of the drop' : ''} stay those of the kit: they are not in the table.`,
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
    uneven: (a, b, bar) => `Left leg: ${a}. Right leg: ${b}. Bar: ${bar}`,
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
  const g = GUIDE[lang] || GUIDE.en, known = s.supports.some((p) => p.at);
  const notes = s.kit ? [...s.lines.map(([kind, types]) => w[kind](row(s.kit === 'lite' ? [...types].reverse().join('') : types))), w.lift(s.heads)] : [...s.lines.map(([kind, types]) => w[kind === 'main' ? 'base' : kind](row(types))), w.cut(Math.round((s.L + SPARE) / 10))];
  const rows = s.supports.map((p, i) => {
    const pair = p.kind === 'frame' || p.kind === 'gantry' || p.kind === 'rung';
    const braces = (p.braces || []).map(([tubes]) => chain(tubes));
    const extra = braces.length ? `, ${w.brace(braces.length)} : ${[...new Set(braces)].join(lang === 'fr' ? ' et ' : ' and ')}` : '';
    const feet = [...(p.foot ? [[p.foot, pair ? 2 : 1]] : p.kind === 'crown' ? [] : [[null, 1]]), ...(p.braces || []).map(([, foot]) => [foot, 1])];
    const on = [...new Set(feet.map(([f]) => f))].map((f) => (f ? w.feet(f.toUpperCase(), feet.reduce((n, [g, k]) => n + (g === f ? k : 0), 0)) : w.hole)).join(', ');
    return [String(i + 1), cm(p.s), cm(p.y), w.kind[p.kind], pair ? (p.other ? w.uneven(...sides(p).map(chain), chain(p.bar)) : w.legs(chain(p.tubes), chain(p.bar))) : `${chain(p.tubes) || w.none}${lang === 'fr' ? extra : extra.replace(' :', ':')}`, p.kind === 'crown' ? w.tall : known ? g.on(p.foot ? w.feet(p.foot.toUpperCase(), pair ? 2 : 1) : '', spot(s, g, p.at), p.foot && sideOf(g, pair, p.at[2])) : on].map((x, k) => (k === 5 ? x[0].toUpperCase() + x.slice(1) : x));
  });
  return { title: s.kit ? w.places : w.title, kit: s.kit, notes, heads: s.kit ? [w.heads[0], w.crest, ...w.heads.slice(2)] : w.heads, rows };
}

/* Le montage d'une figure, étape par étape, avec ses propres chiffres : la page n'a plus rien à faire chercher ailleurs que le geste. */
const GUIDE = {
  fr: {
    nth: (n) => (n === 1 ? '1er' : `${n}e`),
    lane: { main: 'plateforme #', ring: "plateforme # de l'anneau", second: 'plateforme # de la seconde ligne', bridge: 'plateforme # du pont' },
    hole: (n) => `${n === 1 ? '1er' : `${n}e`} trou`,
    left: 'à gauche', right: 'à droite', both: 'un de chaque côté',
    on: (foot, where, side) => `${foot ? `${foot}, ` : ''}${where}${side ? `, ${side}` : ''}`,
    steps: {
      base: 'La base', feet: 'Les pieds', hex: 'Les Fundament', supports: 'Les supports', heads: 'Les têtes', spine: 'La spine', crossties: 'Les traverses', rails: 'Les rails', last: 'Le réglage',
    },
    base: (n, rows) => `Liez les ${n} plateformes dans cet ordre : ${rows}.`,
    bend: 'La ligne tourne : suivez la courbe de la voie, en tournant chaque plateforme dans le même sens.',
    ring: (rows) => `Montez ensuite l'anneau, et accrochez-le à la ligne par une Platform-E et une Platform-D : ${rows}.`,
    second: (rows) => `Montez la seconde ligne dans le même ordre, à côté de la première : ${rows}.`,
    bridge: (rows) => `Reliez les deux par le pont : une Platform-E, puis ${rows}, puis une Platform-D.`,
    feet: (list) => `Accrochez-les dans les fentes des plateformes : ${list}.`,
    hex: (feet, holes) => `Pressez-en ${feet ? `un sur chaque pied (${feet})${holes ? ', et ' : ''}` : ''}${holes ? `un dans le trou de chaque plateforme qui porte un support (${holes})` : ''}.`,
    intro: 'Assemblez chacun à plat sur la table, puis plantez-le dans son Fundament. Laissez les boulons un peu lâches.',
    no: (i, cm) => `Support ${i}, à ${cm} de l'entrée`,
    post: (t) => `un tube droit (${t}).`,
    elbow: (t) => `un tube droit (${t}), et un coude de deux Joint-A en haut.`,
    lean: (t) => `un coude de deux Joint-A dans le Fundament, le tube (${t}), et un second coude en haut.`,
    stub: () => 'deux Joint-A boulonnés, sans tube.',
    frame: (t, bar) => `deux jambes (${t}), un coude de deux Joint-A à chaque bout, et une barre (${bar}) entre les deux. Enfilez le Joint-E sur la barre avant de la fermer.`,
    gantry: (t, bar) => `deux jambes (${t}), un coude de deux Joint-A à chaque bout, et une barre (${bar}) en haut. Enfilez le Joint-E sur la barre avant de la fermer. Le train passera entre les jambes.`,
    brace: (t) => `Ajoutez-lui deux jambes de force (${t}) : un coude en bas, un Joint-A sur un Joint-B enfilé sur le poteau en haut.`,
    each: (t) => `${t} chacune`,
    uneven: (a, b) => `${a} à gauche, ${b} à droite`,
    joined: 'Deux tubes bout à bout se joignent avec un Joint-C.',
    tower: [
      (t) => `**Les deux jambes du côté de la montée.** Chacune est faite de ${t}, avec un coude de deux Joint-A dans le Fundament. Enfilez-y un Joint-B pour la barre du milieu, puis fermez le haut par un Joint-A.`,
      (bar) => `**La barre du sommet.** Enfilez sur un tube (${bar}) les quatre Joint-B des jambes et le Joint-E de la tête, puis boulonnez-y les deux jambes.`,
      (bar) => `**La barre du milieu.** Une barre (${bar}) entre les deux jambes, tenue par leurs Joint-B, avec un Joint-E pour la tête. Tenez l'ensemble : l'autre côté le calera.`,
      (t, bar) => `**L'autre côté.** Les deux jambes de la descente (${t} chacune), puis leur barre (${bar}).`,
    ],
    c: (list) => `Un Track-C sur ${list}.`, b: (list) => `Un Track-B, enfoncé sur le joint déjà en place, sur ${list}.`,
    which: (l) => (l.length > 1 ? `les supports ${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : `le support ${l[0]}`),
    spine: (cm, n) => `Coupez-la à ${cm} cm. Posez-la de tête en tête depuis l'entrée, et fixez-la avec ${n} clips de spine : elle se courbe à mesure.`,
    crossties: (n) => `Clipsez les ${n} Track-A entre les clips, à écart régulier : un peu moins de 9 mm de l'une à l'autre.`,
    rails: (cm) => `Coupez-en deux à ${cm} cm. Pressez le premier dans les traverses d'un bout à l'autre, puis le second.`,
    last: (n) => `Inclinez les têtes pour que la voie ne force nulle part, puis serrez les ${n} boulons à la clé Allen. Poussez le train à la main sur toute la figure.`,
    tools: [['tool-allen', 'Clé Allen'], ['tool-blade', 'Cutter'], ['tool-tape', 'Mètre ruban']],
    head: 'Posé sur',
    brief: { H: 'Hauteur', L: 'Longueur de voie', box: 'Place au sol', ends: 'Hauteur de la voie', bolts: 'Boulons à serrer', need: 'Descente à prévoir avant', turns: 'Inversions', exit: 'Sortie', track: 'Système de voie' },
    needs: { launch: "Un launch : un lift n'y suffit pas", self: 'Aucune : elle est la descente', flat: "Aucune : elle ne monte pas", high: 'Aucune : elle part de haut' }, exits: { same: 'Dans le même sens', half: 'Demi-tour', back: 'Par où le train est venu' },
    ends: (a, b) => (a === b ? `${a} à l'entrée et à la sortie` : `${a} à l'entrée, ${b} à la sortie`),
  },
  en: {
    nth: (n) => ['', '1st', '2nd', '3rd'][n] || `${n}th`,
    lane: { main: 'platform #', ring: 'platform # of the ring', second: 'platform # of the second line', bridge: 'platform # of the bridge' },
    hole: (n) => `${['', '1st', '2nd', '3rd'][n]} hole`,
    left: 'on the left', right: 'on the right', both: 'one on each side',
    on: (foot, where, side) => `${foot ? `${foot}, ` : ''}${where}${side ? `, ${side}` : ''}`,
    steps: {
      base: 'The base', feet: 'The feet', hex: 'The Fundaments', supports: 'The supports', heads: 'The heads', spine: 'The spine', crossties: 'The crossties', rails: 'The rails', last: 'The adjustment',
    },
    base: (n, rows) => `Link the ${n} platforms in this order: ${rows}.`,
    bend: 'The line turns: follow the curve of the track, turning each platform the same way.',
    ring: (rows) => `Then build the ring, and clip it to the line with one Platform-E and one Platform-D: ${rows}.`,
    second: (rows) => `Build the second line in the same order, next to the first: ${rows}.`,
    bridge: (rows) => `Join the two with the bridge: a Platform-E, then ${rows}, then a Platform-D.`,
    feet: (list) => `Clip them into the slots of the platforms: ${list}.`,
    hex: (feet, holes) => `Press ${feet ? `one onto each foot (${feet})${holes ? ', and ' : ''}` : ''}${holes ? `one into the hole of each platform that carries a support (${holes})` : ''}.`,
    intro: 'Assemble each one flat on the table, then plant it in its Fundament. Leave the bolts slightly loose.',
    no: (i, cm) => `Support ${i}, ${cm} from the entry`,
    post: (t) => `a straight tube (${t}).`,
    elbow: (t) => `a straight tube (${t}), and an elbow of two Joint-A on top.`,
    lean: (t) => `an elbow of two Joint-A in the Fundament, the tube (${t}), and a second elbow on top.`,
    stub: () => 'two Joint-A bolted together, no tube.',
    frame: (t, bar) => `two legs (${t}), an elbow of two Joint-A at each end, and a bar (${bar}) between them. Slide the Joint-E onto the bar before you close it.`,
    gantry: (t, bar) => `two legs (${t}), an elbow of two Joint-A at each end, and a bar (${bar}) on top. Slide the Joint-E onto the bar before you close it. The train will run between the legs.`,
    brace: (t) => `Add two braces to it (${t}): an elbow at the bottom, a Joint-A on a Joint-B slid onto the post at the top.`,
    each: (t) => `${t} each`,
    uneven: (a, b) => `${a} on the left, ${b} on the right`,
    joined: 'Two tubes end to end are joined with a Joint-C.',
    tower: [
      (t) => `**The two legs on the climb side.** Each one is made of ${t}, with an elbow of two Joint-A in the Fundament. Slide a Joint-B onto it for the middle bar, then close the top with a Joint-A.`,
      (bar) => `**The bar at the top.** Slide the four Joint-B of the legs and the Joint-E of the head onto a tube (${bar}), then bolt the two legs to it.`,
      (bar) => `**The middle bar.** A bar (${bar}) between the two legs, held by their Joint-B, with a Joint-E for the head. Hold the whole thing: the other side will brace it.`,
      (t, bar) => `**The other side.** The two legs of the drop (${t} each), then their bar (${bar}).`,
    ],
    c: (list) => `A Track-C on ${list}.`, b: (list) => `A Track-B, pushed onto the joint already in place, on ${list}.`,
    which: (l) => (l.length > 1 ? `supports ${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : `support ${l[0]}`),
    spine: (cm, n) => `Cut it to ${cm} cm. Lay it from head to head, starting at the entry, and hold it with ${n} spine clips: it bends as you go.`,
    crossties: (n) => `Clip on the ${n} Track-A between the clips, evenly spaced: a little under 9 mm from one to the next.`,
    rails: (cm) => `Cut two to ${cm} cm. Press the first one into the crossties from end to end, then the second.`,
    last: (n) => `Tilt the heads so that the track is not forced anywhere, then tighten the ${n} bolts with the Allen key. Push the train by hand over the whole element.`,
    tools: [['tool-allen', 'Allen key'], ['tool-blade', 'Utility knife'], ['tool-tape', 'Tape measure']],
    head: 'Stands on',
    brief: { H: 'Height', L: 'Track length', box: 'Floor space', ends: 'Track height', bolts: 'Bolts to tighten', need: 'Drop needed before it', turns: 'Inversions', exit: 'Exit', track: 'Track system' },
    needs: { launch: 'A launch: a lift is not enough', self: 'None: it is the drop', flat: 'None: it does not climb', high: 'None: it starts high up' }, exits: { same: 'Same way', half: 'Half-turn', back: 'The way the train came in' },
    ends: (a, b) => (a === b ? `${a} at the entry and at the exit` : `${a} at the entry, ${b} at the exit`),
  },
};

/** « plateforme 3, 1er trou » : où tombe une place [rang, trou, côté]. Seule la Platform-C a trois trous. */
function spot(s, g, [rank, hole]) {
  let i = rank;
  for (const [kind, types] of s.lines) { if (i < types.length) return `${(g.lane[kind] || g.lane.main).replace('#', i + 1)}${types[i] === 'c' ? `, ${g.hole(hole + 1)}` : ''}`; i -= types.length; }
  throw new Error('place hors de la base');
}
const sideOf = (g, pair, side) => (pair ? g.both : side > 0 ? g.left : g.right);
const PAIR = (p) => p.kind === 'frame' || p.kind === 'gantry' || p.kind === 'rung';
const sides = (p) => ((p.at ? p.at[2] : 1) > 0 ? [p.tubes, p.other] : [p.other, p.tubes]); // [à gauche, à droite]
const tubes = (t) => [...t].map((x) => `Support-${x.toUpperCase()}`).join(' + ');

/** Les étapes d'une figure : [[titre, phrases, sous-étapes]]. Rien si la fiche ne dit pas où vont ses supports. */
function guide(id, lang) {
  const s = load()[id], g = GUIDE[lang] || GUIDE.en;
  if (!s || !s.supports.length || !s.supports.some((p) => p.at)) return null;
  const cm = (mm) => `${Math.round(mm / 10)} cm`, cut = Math.round((s.L + SPARE) / 10), P = s.supports, line = Object.fromEntries(s.lines), list = (t) => (t.match(/(.)\1*/g) || []).map((x) => `${x.length > 1 ? `${x.length} ` : ''}Platform-${x[0].toUpperCase()}`).join(', ');
  const feet = [], holes = [];
  for (const p of P) {
    if (p.at) { if (p.foot) feet.push([p.foot, spot(s, g, p.at), sideOf(g, PAIR(p), p.at[2]), PAIR(p) ? 2 : 1]); else holes.push(spot(s, g, p.at)); }
    for (const [, foot, at] of p.braces || []) { if (foot) feet.push([foot, spot(s, g, at), sideOf(g, false, at[2]), 1]); else holes.push(spot(s, g, at)); }
  }
  const steps = [[g.steps.base, [g.base(line.main.length, list(line.main)), ...(s.bend ? [g.bend] : []), ...['ring', 'second', 'bridge'].filter((k) => line[k]).map((k) => g[k](list(line[k])))]]];
  if (feet.length) steps.push([g.steps.feet, [], feet.map(([foot, where, side, n]) => `${n} Feet-${foot.toUpperCase()} : ${where}, ${side}`.replace(' :', lang === 'fr' ? ' :' : ':'))]);
  steps.push([g.steps.hex, [g.hex(feet.reduce((n, f) => n + f[3], 0), holes.join(' ; ').replace(/ ;/g, lang === 'fr' ? ' ;' : ';'))]]);
  const rung = P.filter((p) => p.kind === 'rung'), crown = P.find((p) => p.kind === 'crown'), small = P.filter((p) => p.kind !== 'rung' && p.kind !== 'crown');
  const tall = crown ? [g.tower[0](tubes(rung[0].tubes)), g.tower[1](tubes(crown.tubes)), g.tower[2](tubes(rung[0].bar)), g.tower[3](tubes(rung[1].tubes), tubes(rung[1].bar))] : [];
  const one = small.map((p) => `**${g.no(P.indexOf(p) + 1, cm(p.s))}.** ${((t) => t[0].toUpperCase() + t.slice(1))(g[p.kind === 'tilt' ? 'lean' : p.kind](p.other ? g.uneven(...sides(p).map(tubes)) : PAIR(p) ? g.each(tubes(p.tubes)) : tubes(p.tubes || ''), p.bar && tubes(p.bar)))}${p.braces && p.braces.length ? ` ${g.brace(tubes(p.braces[0][0]))}` : ''}`);
  const joined = P.some((p) => [p.tubes, p.bar, ...(p.braces || []).map((b) => b[0])].some((t) => t && t.length > 1));
  steps.push([g.steps.supports, [g.intro, ...(joined ? [g.joined] : [])], [...tall, ...one]]);
  const c = P.flatMap((p, i) => (p.kind === 'post' || p.kind === 'tilt' ? [i + 1] : [])), b = P.flatMap((p, i) => (p.kind === 'post' || p.kind === 'tilt' ? [] : [i + 1]));
  steps.push([g.steps.heads, [...(c.length ? [g.c(g.which(c))] : []), ...(b.length ? [g.b(g.which(b))] : [])]]);
  steps.push([g.steps.spine, [g.spine(cut, s.parts['tie-mount'])]], [g.steps.crossties, [g.crossties(Math.round(s.L / TIE) - s.parts['tie-mount'])]], [g.steps.rails, [g.rails(cut)]], [g.steps.last, [g.last(s.bolts)]]);
  return steps;
}

/* Ce que la scène ne dit pas : la descente à prévoir avant, en cm (ou `launch`, `self` : elle est la descente, `flat` : pas de montée,
   `high` : elle part de haut), le nombre d'inversions, et par où le train ressort. Le tableau de layout/elements donne les mêmes valeurs. */
const FACTS = {
  'fig-camelback': [21, 0, 'same'], 'fig-bunny': [12, 0, 'same'], 'fig-double-down': ['self', 0, 'same'], 'fig-top-hat': [24, 0, 'same'], 'fig-top-hat-tall': [37, 0, 'same'], 'fig-top-hat-launch': ['launch', 0, 'same'],
  'fig-helix': ['high', 0, 'same'], 'fig-s-curve': ['flat', 0, 'same'], 'fig-overbank': [19, 0, 'half'], 'fig-looping': [43, 1, 'same'], 'fig-heartline-roll': [6, 1, 'same'], 'fig-corkscrew': [20, 1, 'same'], 'fig-zero-g': [23, 1, 'same'], 'fig-stall': [23, 1, 'same'],
  'fig-cobra-roll': [25, 2, 'half'], 'fig-sea-serpent': [25, 2, 'same'], 'fig-immelmann': [25, 1, 'half'], 'fig-dive-loop': [20, 1, 'half'], 'fig-spike': ['launch', 0, 'back'],
};
/** Les mesures d'une figure, lues dans sa scène : [[nom, valeur]]. */
function brief(id, lang) {
  const s = load()[id], g = GUIDE[lang] || GUIDE.en, cm = (mm) => `${Math.round(mm / 10)} cm`, m = (mm) => `${(mm / 1000).toFixed(2).replace('.', lang === 'fr' ? ',' : '.')} m`;
  const [need, turns, exit] = FACTS[id];
  return [[g.brief.need, typeof need === 'number' ? `${need} cm` : g.needs[need]], [g.brief.H, cm(s.H)], [g.brief.L, m(s.L)], ...(s.box ? [[g.brief.box, `${Math.round(Math.max(...s.box) / 10)} × ${cm(Math.min(...s.box))}`], [g.brief.ends, g.ends(cm(s.ends[0]), cm(s.ends[1]))]] : []), [g.brief.turns, String(turns)], [g.brief.exit, g.exits[exit]], [g.brief.bolts, String(s.bolts)], [g.brief.track, 'Legacy Series']];
}
const tools = (lang) => (GUIDE[lang] || GUIDE.en).tools;

/* Le montage d'un circuit, vue par vue (directive ::build) : les vues et leurs pièces viennent de sa scène (data/scenes/<id>.json), écrite
   par data/assemblies/steps.js. Les plateformes et les supports portent le même numéro sur les images et dans le texte. */
const BUILD = {
  fr: {
    base: (n) => `Liez les ${n} plateformes dans l'ordre de leurs numéros, de 1 à ${n}, en partant du bout de la ligne du lift. La lettre est le modèle de la plateforme : 1 C, c'est une Platform-C.`,
    loop: 'La dernière se referme sur le bloc du lift.',
    lite: (n) => `Liez les ${n} plateformes dans l'ordre de leurs numéros, de 1 à ${n}. La lettre est le modèle de la plateforme : 1 C, c'est une Platform-C. La boucle se referme sur la ligne du lift.`,
    inner: (a, b) => `La petite ligne, de ${a} à ${b}, passe à l'intérieur : une Platform-E l'accroche à la grande au départ, une Platform-D à l'arrivée.`,
    after: (a, b) => `La première ligne s'accroche à celle du lift par une Platform-D. La seconde, de ${a} à ${b}, repart en face, d'une Platform-E, et se referme sur le bloc du lift.`,
    rest: (a, b) => `Une Platform-D accroche la fin du demi-tour à la première ligne. Le retour, de ${a} à ${b}, repart en face, d'une Platform-E, et se referme sur le bloc du lift.`,
    spurs: {
      loop: (a, b) => `De ${a} à ${b}, la grande ligne part du bout de celle du lift et se referme sur son bloc.`,
      side: (a, b) => `De ${a} à ${b}, une ligne passe de l'autre côté du lift. Une Platform-E l'accroche à la ligne du lift, une Platform-D à la grande ligne.`,
      inner: (a, b) => `De ${a} à ${b}, l'anneau. Une Platform-E et une Platform-D l'accrochent à la grande ligne.`,
      spur: (a, b) => `De ${a} à ${b}, un bout de ligne sous la première descente, accroché par une Platform-E.`,
    },
    range: (a, b) => `Plateformes ${a} à ${b}`,
    alt: (a, b) => `La base vue de dessus : les plateformes ${a} à ${b}, chacune avec son numéro et sa lettre`,
    supports: "Chaque support a son numéro, au-dessus de sa tête, et la lettre de chaque tube. Montez-les dans l'ordre, puis tournez chaque tête dans l'axe de la voie.",
    group: (a, b) => (a === b ? `Support ${a}` : `Supports ${a} à ${b}`),
    view: (a, b) => (a === b ? `Le support ${a} en place` : `Les supports ${a} à ${b} en place sur la base, avec la lettre de leurs tubes`),
    on: (n, hole) => `plateforme ${n}${hole ? `, ${hole === 1 ? '1er' : `${hole}e`} trou` : ''}`,
    high: (cm) => `Voie à ${cm}.`,
  },
  en: {
    base: (n) => `Link the ${n} platforms in the order of their numbers, from 1 to ${n}, starting at the end of the lift line. The letter is the type of platform: 1 C is a Platform-C.`,
    loop: 'The last one closes the loop on the lift unit.',
    lite: (n) => `Link the ${n} platforms in the order of their numbers, from 1 to ${n}. The letter is the type of platform: 1 C is a Platform-C. The loop closes on the lift line.`,
    inner: (a, b) => `The short line, from ${a} to ${b}, runs inside: a Platform-E clips it to the large one at the start, a Platform-D at the end.`,
    after: (a, b) => `The first line clips to that of the lift with a Platform-D. The second, from ${a} to ${b}, leaves from the other side, from a Platform-E, and closes on the lift unit.`,
    rest: (a, b) => `A Platform-D clips the end of the half-turn to the first line. The return, from ${a} to ${b}, leaves from the other side, from a Platform-E, and closes on the lift unit.`,
    spurs: {
      loop: (a, b) => `From ${a} to ${b}, the main line starts at the end of the lift line and closes on the lift unit.`,
      side: (a, b) => `From ${a} to ${b}, a line runs on the other side of the lift. A Platform-E clips it to the lift line, a Platform-D to the main line.`,
      inner: (a, b) => `From ${a} to ${b}, the ring. A Platform-E and a Platform-D clip it to the main line.`,
      spur: (a, b) => `From ${a} to ${b}, a short length of line under the first drop, clipped on by a Platform-E.`,
    },
    range: (a, b) => `Platforms ${a} to ${b}`,
    alt: (a, b) => `The base seen from above: platforms ${a} to ${b}, each with its number and its letter`,
    supports: 'Each support has its number, above its head, and the letter of each tube. Build them in order, then turn each head in line with the track.',
    group: (a, b) => (a === b ? `Support ${a}` : `Supports ${a} to ${b}`),
    view: (a, b) => (a === b ? `Support ${a} in place` : `Supports ${a} to ${b} in place on the base, with the letter of their tubes`),
    on: (n, hole) => `platform ${n}${hole ? `, ${hole === 1 ? '1st' : hole === 2 ? '2nd' : '3rd'} hole` : ''}`,
    high: (cm) => `Track at ${cm}.`,
  },
};

/** Les pièces que pose une vue, au format des grilles du catalogue. */
function pieces(scene, n) {
  const count = {};
  for (const l of scene.steps.flatMap((s) => s.parts)) if (l.plate === n) count[l.model] = (count[l.model] || 0) + 1;
  count.bolts = Math.ceil(((count['joint-a'] || 0) + (count['joint-b'] || 0)) / 2);
  count.links = (count['catwalk-link'] || 0) + (count['catwalk-link-top'] || 0);
  return [...PARTS, ...MORE].filter(([model]) => count[model]).map(([model, line]) => ({ qty: count[model], ...line }));
}

/** Les mêmes phrases, avec les noms de la Founders Edition. */
const named = (x) => (typeof x === 'string' ? x.replace(/Feet-/g, 'Platform-Extension-').replace(/Track-C/g, 'Crosstie-C') : Array.isArray(x) ? x.map(named) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === 'parts' ? v : named(v)])) : x);

/** { base: { text, views: [{ n, title, alt, parts }] }, supports: { text, views: [{ n, title, alt, lines, parts }] } } */
function build(id, lang) {
  const s = load()[id], w = WORDS[lang] || WORDS.en, b = BUILD[lang] || BUILD.en, scene = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'scenes', `${id}.json`), 'utf8'));
  const types = s.lines.map(([, t]) => t.length), N = types.reduce((a, n) => a + n, 0), lite = s.kit === 'lite', fe = s.kit === 'founders', placed = (from, n) => (fe ? founders(pieces(from, n)) : pieces(from, n)), F = 3 + (scene.lead || 0), kinds = s.lines.map(([kind]) => kind), from = N - types[types.length - 1] + 1, last = kinds[kinds.length - 1];
  const all = s.lines.map(([, t]) => t).join(''), cm = (mm) => `${Math.round(mm / 10)} cm`;
  const spurs = kinds.includes('spur') && s.lines.map(([kind, t], i) => { const a = types.slice(0, i).reduce((x, n) => x + n, 1); return b.spurs[kind](a, a + t.length - 1); });
  const text = spurs ? [b.base(N), ...spurs] : lite ? [b.lite(N)] : [b.base(N), ...(last === 'loop' ? [b.loop] : b[last] ? [b[last](from, N)] : [])];
  const where = ([rank, hole]) => b.on(lite ? N - rank : rank + 1, all[rank] === 'c' ? (lite ? 3 - hole : hole + 1) : 0);
  const line = (p, i) => {
    const pair = PAIR(p), feet = p.foot ? `${w.feet(p.foot.toUpperCase(), pair ? 2 : 1)}, ${where(p.at)}` : where(p.at), sep = lang === 'fr' ? ' : ' : ': ';
    const braces = (p.braces || []).map(([t, foot, at]) => `${chain(t)} (${foot ? `${w.feet(foot.toUpperCase(), 1)}, ` : ''}${where(at)})`);
    const body = pair ? `. ${p.other ? w.uneven(...sides(p).map(chain), chain(p.bar)) : w.legs(chain(p.tubes), chain(p.bar))}` : p.tubes ? `${sep}${chain(p.tubes)}` : '';
    return `**${i + 1}.** ${w.kind[p.kind]}${lang === 'fr' ? body : body.replace(/ : /g, ': ')}. ${feet[0].toUpperCase()}${feet.slice(1)}.${braces.length ? ` ${((t) => t[0].toUpperCase() + t.slice(1))(w.brace(braces.length))}${sep}${braces.join(lang === 'fr' ? ' et ' : ' and ')}.` : ''} ${b.high(cm(p.y))}`;
  };
  const made = {
    view: (n) => placed(scene, n),
    last: scene.plates[scene.plates.length - 1].n,
    base: { text, views: scene.lays.map(([x, y], k) => ({ n: F + k, title: scene.lays.length > 1 ? b.range(x, y) : '', alt: b.alt(x, y), parts: placed(scene, F + k) })) },
    supports: { text: b.supports, views: scene.views.map(([x, y], k) => ({ n: F + scene.lays.length + k, title: b.group(x, y), alt: b.view(x, y), lines: s.supports.slice(x - 1, y).map((p, i) => line(p, x - 1 + i)), parts: placed(scene, F + scene.lays.length + k) })) },
  };
  return fe ? { ...made, base: named(made.base), supports: named(made.supports) } : made;
}

module.exports = { build, founders, load, parts, extra, sheet, guide, brief, tools };
