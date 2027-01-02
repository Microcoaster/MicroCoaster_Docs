'use strict';

/**
 * De la fiche d'une pièce à la section qui montre son geste : [page, ancre en français, ancre en anglais].
 * Une ancre absente ouvre la page en haut. `scripts/check-links.js` vérifie que chaque ancre existe.
 */
const base = (fr, en) => ['founders/base', fr, en], lift = (fr, en) => ['founders/lift', fr, en], track = (fr, en) => ['founders/track', fr, en];
const basics = (fr, en) => ['legacy/basics', fr, en], more = (fr, en) => ['legacy/expansions', fr, en];

const POST = base('monter-un-support', 'building-a-support');
const BRACE = base('etayer-un-support', 'bracing-a-support');
const LINK = base('relier-et-rallonger-les-supports', 'linking-and-extending-supports');
const SIDE = base('ajouter-une-ligne-sur-le-cote', 'adding-a-line-on-the-side');
const ELBOW = basics('joint-a-sur-joint-a', 'joint-a-to-joint-a');
const PLATES = basics('la-liaison-des-plateformes', 'the-platform-connection');
const FEET = basics('feet-a-sur-platform-a', 'feet-a-to-platform-a');
const HEADS = basics('track-b-et-track-c', 'track-b-and-track-c');
const SPINE = ['legacy/track', 'la-spine', 'the-spine'];
const SEGMENT = ['drive/lift-hill', 'ajouter-un-segment', 'adding-a-segment'];
const BRIDGES = more('les-ponts-de-voie', 'track-bridges');
const CATWALK = more('passerelle-du-lift', 'catwalk-for-the-lift-hill');

const BY_ID = {
  'founders-joint-b': BRACE, 'founders-joint-c': LINK, 'founders-joint-f': LINK, 'founders-joint-e': lift('porter-le-lift', 'carrying-the-lift'), 'founders-joint-d': null,
  'founders-platform-d': SIDE, 'founders-platform-e': SIDE, 'founders-crosstie-b': POST, 'founders-crosstie-c': POST,
  'founders-track-bundles': track('raccorder-deux-troncons', 'joining-two-sections'), 'founders-train-maveriq': ['founders/train'], 'founders-kit': ['founders/overview'],
  'legacy-joint-a': ELBOW, 'legacy-bolt-nut': ELBOW, 'legacy-joint-b': basics('joint-a-sur-joint-b', 'joint-a-to-joint-b'), 'legacy-joint-c': basics('joint-c', 'joint-c'),
  'legacy-joint-d': ['legacy/manual', '2-2-petit-chevalet-et-pied-du-lift', '2-2-small-trestle-and-foot-of-the-lift'],
  'legacy-support-beams': basics('les-cinq-longueurs-de-supports', 'the-five-support-lengths'), 'legacy-track-b': HEADS, 'legacy-track-c': HEADS,
  'legacy-track-a': ['legacy/track', 'les-traverses', 'the-crossties'], 'legacy-spine-clip': SPINE, 'legacy-rails-spine': SPINE,
  'legacy-track-bridge': BRIDGES, 'legacy-track-bridges': BRIDGES, 'legacy-track-bundles': more('les-lots-de-voie', 'track-bundles'),
  'legacy-python-coach': ['legacy/train', 'montage', 'assembly'], 'legacy-brake-run-segment': ['drive/brake-run'],
  'legacy-brake-run-expansion': more('brake-run-expansion', 'brake-run-expansion'), 'legacy-height-expansion': more('height-expansion', 'height-expansion'), 'legacy-length-expansion': more('length-expansion', 'length-expansion'),
  'legacy-lift-catwalk': CATWALK, 'legacy-catwalk-bracket': CATWALK, 'legacy-catwalk-link': CATWALK,
};
const BY_TYPE = {
  founders: {
    support: POST, joint: POST, base: POST, foot: BRACE, platform: base('accrocher-les-plateformes', 'hooking-the-platforms-together'),
    track: track('de-la-spine-au-train', 'from-the-spine-to-the-train'), rail: track('de-la-spine-au-train', 'from-the-spine-to-the-train'),
    lift: lift('visser-les-segments', 'screwing-the-segments-together'), chain: lift('la-chaine', 'the-chain'),
  },
  legacy: { platform: PLATES, foot: FEET, base: FEET, lift: SEGMENT },
};
const MANUALS = { 'kit-starter-kit-lite': 'legacy/lite-manual', 'kit-starter-kit': 'legacy/starter-manual', 'kit-legacy-kit': 'legacy/manual' };

/** Le chemin, sans préfixe de langue, de la section qui montre la pièce en place ; null si aucune ne la montre. */
function fit(item, lang) {
  const at = item.id in BY_ID ? BY_ID[item.id] : (BY_TYPE[item.edition] || {})[item.type];
  if (!at) return null;
  const anchor = at[lang === 'fr' ? 1 : 2];
  return anchor ? `${at[0]}#${anchor}` : at[0];
}

/** Le chapitre `n` du manuel d'un kit : `legacy/manual#2-monter-le-lift`. `page` rend une page par son adresse. */
function chapter(kit, n, page) {
  const slug = MANUALS[kit], doc = slug && page(slug);
  const id = doc && (doc.html.match(new RegExp(`<h2[^>]* id="(${Number(n)}-[^"]+)"`)) || [])[1];
  return id ? `${slug}#${id}` : null;
}

module.exports = { fit, chapter };
