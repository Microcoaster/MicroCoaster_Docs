'use strict';

/* Typographie, appliquée au rendu pour ne pas dépendre de la saisie. Les textes arrivent
   ici en clair, avant l'échappement : ni code ni attribut HTML n'y passe.
   Dans les deux langues : espace insécable entre un nombre et son unité, dans les milliers, entre un jour et son mois,
   entre une quantité et ce qu'elle compte, entre GPIO ou « partie » et son numéro, dans « Web App » ; × et non x dans les dimensions ; apostrophe courbe.
   En français : espace insécable avant : ; ? ! » et après «, et avant € ou %,
   et virgule décimale devant une unité. En anglais : guillemets courbes et % collé au nombre. */

const NBSP = '\u00a0';
const UNITS = 'mm|cm|m|km|ft|V|mV|A|mA|mAh|W|GHz|MHz|kHz|Hz|Mo|Go|MB|GB|ko|kB|kg|g|s|ms|Ω|kΩ';
const DECIMAL = new RegExp(`(\\d)\\.(\\d+)(?=\\s?(?:${UNITS})\\b)`, 'g');
// Une unité s'arrête là où un mot continuerait : « 3 mètres » n'est pas « 3 m ».
const BEFORE_UNIT = new RegExp(`(\\d) (?=(?:${UNITS})(?![\\p{L}\\d]))`, 'gu');

// Une dimension s'écrit avec ×, jamais avec la lettre x. « M2x4 », sans espace, est une référence.
const TIMES = new RegExp(`(\\d(?:\\s?(?:${UNITS}))?) x (?=\\d)`, 'g');

// « 27 December », « 12 avr. » : le jour ne reste pas seul en fin de ligne.
const MONTHS =
  'January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|' +
  'janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|janv|févr|avr|juil|sept|oct|nov|déc';
const DAY = new RegExp(`(?<!\\d)(\\d{1,2}|1er) (?=(?:${MONTHS})(?!\\p{L}))`, 'gu');

// « 8 M2x4 », « 100 units » : un nombre reste avec ce qu'il compte.
const COUNTED = /(\d) (?=(?:M\d|(?:units|pieces|fasteners|unités|pièces|exemplaires)(?!\p{L})))/gu;

const common = (text) =>
  text
    .replace(TIMES, '$1 × ')
    .replace(BEFORE_UNIT, `$1${NBSP}`)
    .replace(/ × (?=\d)/g, `${NBSP}×${NBSP}`)
    .replace(/(\d) (\d{3})(?!\d)/g, `$1${NBSP}$2`)
    .replace(DAY, `$1${NBSP}`)
    .replace(COUNTED, `$1${NBSP}`)
    .replace(/\b(GPIO|[Pp]art|[Pp]artie) (?=\d)/g, `$1${NBSP}`)
    .replace(/\bWeb App\b/g, `Web${NBSP}App`)
    .replace(/(?<=[\p{L}\d])'/gu, '’');

const french = (text) =>
  common(text.replace(DECIMAL, '$1,$2'))
    .replace(/ ([:;?!»])/g, `${NBSP}$1`)
    .replace(/« /g, `«${NBSP}`)
    .replace(/(\d) (€|%)/g, `$1${NBSP}$2`);

const english = (text) =>
  common(text)
    .replace(/(\d)[ \u00a0]%/g, '$1%')
    // Un possessif qui suit un lien ou un mot en gras commence le morceau de texte.
    .replace(/^'(?=s(?![\p{L}\d]))/u, '’')
    .replace(/(^|[\s([])"(?=[^\s.,;:!?)\]])/g, '$1“')
    .replace(/"/g, '”');

/** Met un texte en forme pour sa langue. */
const typo = (lang, text) => (typeof text !== 'string' ? text : lang === 'fr' ? french(text) : english(text));

/** Applique `typo` à toutes les chaînes d'un objet de libellés. */
function deep(lang, value) {
  if (typeof value === 'string') return typo(lang, value);
  if (Array.isArray(value)) return value.map((v) => deep(lang, v));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, deep(lang, v)]));
  return value;
}

module.exports = { typo, deep };
