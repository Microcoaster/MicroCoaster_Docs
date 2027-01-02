'use strict';

/* Catalogue des pièces : tout vient de data/catalogue.json.
   Un prix, un nom ou une image se corrige là, nulle part ailleurs. Le stock, lui, vient de la boutique (stock.js). */

const fs = require('fs');
const path = require('path');
const { esc } = require('./view');
const stock = require('./stock');

const file = path.join(__dirname, '..', 'data', 'catalogue.json');
const setsDir = path.join(__dirname, '..', 'data', 'sets');
const kitsDir = path.join(__dirname, '..', 'data', 'kits');
// Taille réelle des dessins du manuel (assets/img/parts) : le catalogue ne l'écrit pas.
const NAMES_FR = JSON.parse(fs.readFileSync(path.join(setsDir, 'names-fr.json'), 'utf8')); // les pièces du train, sans fiche à elles
const PART_SIZES = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'img', 'parts', 'manifest.json'), 'utf8'));

const EDITIONS = ['founders', 'collector', 'legacy'];
const TYPE_ORDER = ['kit', 'train', 'display', 'expansion', 'catwalk', 'support', 'joint', 'platform', 'foot', 'base', 'track', 'rail', 'lift', 'chain', 'fastener', 'bundle'];

/** Nom court d'une famille, pour le surtitre d'une carte sur téléphone : le nom entier y passerait sur deux lignes. */
const TYPE_SHORT = {
  support: { en: 'Beams', fr: 'Poutres' },
  track: { en: 'Track', fr: 'Voie' },
  rail: { en: 'Rails', fr: 'Rails' },
  foot: { en: 'Feet', fr: 'Pieds' },
  lift: { en: 'Lift', fr: 'Lift' },
  display: { en: 'Display', fr: 'Exposition' },
};

function availability(item) {
  if (item.kind === 'kit' || item.kind === 'collector') return 'retired';
  if (item.kind === 'kitpart') return 'kitonly';
  const v = item.variants || [];
  if (!v.length || v.some((x) => x.available === null)) return 'unknown';
  if (v.every((x) => x.available)) return 'available';
  if (v.some((x) => x.available)) return 'partial';
  return 'soldout';
}

/**
 * Fond d'une image, pour l'accorder aux autres dans une grille : pièce détourée, rendu ou dessin sur blanc, rendu sur gris uni,
 * ou photo laissée telle quelle. Les rendus larges sont sur fond noir : ils comptent comme des photos.
 */
function tone(image) {
  if (image.dir === 'parts') return 'cutout';
  if (image.white || image.view === 'drawing' || image.view === 'dimensions') return 'white';
  if (image.view === '3d' && image.w === image.h && !image.compare && !image.studio) return 'render'; // `compare`, `studio` : la vue d'un kit garde ses couleurs
  return 'photo';
}

/** Nom d'une version, tel qu'on l'affiche : la boutique écrit « 1 Segments // Starter-Kit » et « 400cm ». */
/** Nom d'une fiche dans la langue de la page : `nameFr` pour les pièces que la boutique ne nomme pas en français. */
const title = (item, lang) => (lang === 'fr' && item.nameFr) || item.name;

const versionName = (name) => (name || '').replace(/^1 Segments/, '1 Segment').replace(/(Starter|Legacy|Plus)-(?=Kit|Plus)/g, '$1 ').replace(/\s*\/\/\s*/g, ', ').replace(/(\d)(cm|mm|m)\b/g, '$1\u00a0$2');

/** Nom de pièce en HTML. Une référence courte ne se coupe pas à son trait d'union : « Lift-Segment-A » reste entier. */
const refs = (name) => esc(name).replace(/[^\s-]+(?:-[^\s-]+)+/g, (ref) => (ref.length > 14 ? ref : `<span class="ref">${ref}</span>`));

/** Ligne d'une composition : la boutique colle « (≈) » au nom de la pièce, mais c'est la quantité qui est approchée. */
function about(line, lang) {
  const label = String((lang === 'fr' && NAMES_FR[line.label]) || line.label || '');
  const near = /\s*\(≈\)$/.test(label);
  return { label: label.replace(/\s*\(≈\)$/, ''), qty: line.qty ? `${near ? '≈' : ''}${line.qty}` : '' };
}

/** Total d'un kit : la somme des quantités de ses étapes. Les étapes marquées `extension` sont comptées à part. */
function kitTotal(kit, extension = false) {
  return kit.steps.filter((s) => !!s.extension === extension).reduce((sum, s) => sum + s.parts.reduce((n, l) => n + (Number(l.qty) || 0), 0), 0);
}

/** Index d'un kit : une ligne par pièce (et par repère), sa quantité totale et les étapes où elle sert. Hors extensions. */
function kitIndex(kit) {
  const rows = new Map();
  for (const step of kit.steps.filter((s) => !s.extension)) {
    for (const line of step.parts) {
      const key = `${line.part || ''}|${line.label || ''}|${line.set === 'train' ? 'train' : ''}`;
      if (!rows.has(key)) rows.set(key, { ...line, qty: 0, steps: [] });
      const row = rows.get(key);
      row.qty += Number(line.qty) || 0;
      if (!row.steps.includes(step.n)) row.steps.push(step.n);
    }
  }
  return [...rows.values()];
}

function load() {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const byId = new Map();
  for (const item of data.items) {
    for (const v of item.variants || []) v.available = stock.of(item.handle, v.name);
    for (const v of item.variants || []) v.state = v.available === null ? 'unknown' : v.available ? 'available' : 'soldout';
    item.availability = availability(item);
    item.group = item.kind === 'kit' ? 'kit' : item.kind === 'train' || item.kind === 'collector' ? 'train' : item.kind === 'expansion' ? 'expansion' : 'part';
    const prices = (item.variants || []).map((v) => v.price);
    item.from = prices.length ? Math.min(...prices) : null;
    item.to = prices.length ? Math.max(...prices) : null;
    for (const v of item.variants || []) v.label = versionName(v.name);
    item.usedIn = [];
    // Nom affiché dans une carte : « V-Track-System » ne se coupe pas à ses traits d'union.
    item.label = item.name.replace(/V-Track-System/g, 'V\u2011Track\u2011System');
    // Une image, une note ou une caractéristique marquée `hidden` ou `internal` reste dans les données et ne s'affiche pas.
    item.images = item.images.filter((image) => !image.hidden);
    if (item.specs) item.specs = item.specs.filter((sp) => !sp.internal);
    if (item.notes) item.notes = item.notes.filter((n) => !n.internal);
    for (const image of item.images) {
      image.dir = image.dir || 'catalogue';
      image.tone = tone(image);
      // Dimensions annoncées au navigateur. Le format de la scène, lui, ne dépend que de `w` et `h` écrits dans le catalogue.
      image.size = image.w ? [image.w, image.h] : (image.dir === 'parts' && PART_SIZES[image.file]) || [640, 640];
    }
    byId.set(item.id, item);
  }
  // Index inverse : depuis une pièce, les kits et extensions qui la contiennent.
  const push = (partId, entry) => {
    const part = byId.get(partId);
    if (!part) return;
    const same = part.usedIn.find((u) => u.id === entry.id && u.step === entry.step);
    if (same) {
      same.qty += entry.qty;
      if (same.label !== entry.label) same.label = '';
    }
    else part.usedIn.push(entry);
  };
  for (const item of data.items) {
    for (const line of item.includes || []) if (line.part) push(line.part, { id: item.id, qty: line.qty, label: line.label || '' });
  }
  // Les kits : une seule source par kit (data/kits/<kit>.json) pour les étapes, l'index et les totaux.
  data.kits = {};
  data.sets = {};
  for (const name of fs.readdirSync(kitsDir).filter((f) => f.endsWith('.json')).sort()) {
    const kit = JSON.parse(fs.readFileSync(path.join(kitsDir, name), 'utf8'));
    data.kits[kit.id] = kit;
    // `include` : les pièces d'une étape viennent d'un lot commun (data/sets), par exemple "train" ou "chain.legacy".
    for (const step of kit.steps) {
      if (!step.include) continue;
      const [set, key] = step.include.split('.');
      const lot = JSON.parse(fs.readFileSync(path.join(setsDir, `${set}.json`), 'utf8'));
      step.parts = (key ? lot[key] : lot).map((line) => ({ ...line, set }));
      data.sets[set] = lot;
    }
    if (kit.item && byId.has(kit.item) && kit.steps.some((s) => s.parts.length)) byId.get(kit.item).steps = true;
    for (const step of kit.steps) {
      if (!kit.item) break;
      for (const line of step.parts) if (line.part) push(line.part, { id: kit.item, step: step.n, extension: Boolean(step.extension), qty: line.qty, label: line.label || '' });
    }
  }
  data.legacyKitSteps = data.kits.legacy.steps;
  data.kitOf = (itemId) => Object.values(data.kits).find((k) => k.item === itemId);
  data.kitTotal = kitTotal;
  data.kitIndex = kitIndex;
  data.byId = byId;
  // Les gabarits reçoivent le catalogue, pas ce module.
  data.refs = refs;
  data.about = about;
  data.title = title;
  data.typesShort = TYPE_SHORT;
  data.items.sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) || EDITIONS.indexOf(a.edition) - EDITIONS.indexOf(b.edition) || a.name.localeCompare(b.name));
  data.typeOrder = TYPE_ORDER.filter((t) => data.items.some((i) => i.type === t));
  return data;
}

/** Un prix. `short` laisse tomber les décimales d'un montant rond, pour les colonnes étroites. */
const money = (lang, value, currency, short) =>
  new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-IE', { style: 'currency', currency, minimumFractionDigits: short && Number.isInteger(value) ? 0 : 2 }).format(value);

/**
 * Image principale d'une pièce : le rendu 3D ou la photo d'abord, sinon le dessin. Les cinq tubes Legacy partagent une
 * fiche : dans une liste de montage, `label` (« Support-C ») donne le dessin du manuel qui montre lequel prendre.
 */
function cover(item, label) {
  if (item.id === 'legacy-support-beams' && /^Support-[A-E]$/.test(label || '')) return { dir: 'parts', file: label.toLowerCase(), view: 'manual', tone: 'cutout' };
  const order = ['3d', 'photo', 'manual', 'drawing', 'dimensions', 'guide', 'teaser'];
  const flagged = (i) => (i.note ? 1 : 0);
  // Aucune image officielle retrouvée : un emplacement neutre, jamais l'image d'un autre modèle.
  if (!item.images.length) return { dir: 'catalogue', file: 'placeholder', view: 'none', tone: 'photo', placeholder: true };
  // `cover` : l'image choisie à la main, pour une vue large qui remplirait mal un carré.
  const chosen = item.images.find((i) => i.cover);
  if (chosen) return chosen;
  return [...item.images].sort((a, b) => flagged(a) - flagged(b) || order.indexOf(a.view) - order.indexOf(b.view))[0];
}

const src = (image, small) => `/img/${image.dir}/${image.file}${small && image.dir === 'catalogue' ? '-480' : ''}.webp`;

/** Langue de mise en forme des dates : l'anglais du site écrit « 27 December 2026 », pas « December 27 ». */
const locale = (lang) => (lang === 'fr' ? 'fr-FR' : 'en-GB');

/** Une date du catalogue, complète ou réduite au mois : « 12 avr. 2025 », « mai 2023 ». */
function when(lang, iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!m) return String(y);
  const date = new Date(Date.UTC(y, m - 1, d || 1, 12));
  // Une date ne se coupe pas en fin de ligne.
  const keep = (text) => (d ? text.replace(/ /g, '\u00a0') : text);
  return keep(date.toLocaleDateString(locale(lang), d ? { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' } : { month: 'long', year: 'numeric', timeZone: 'UTC' }));
}

module.exports = { title, EDITIONS, locale, when, load, money, cover, refs, about, tone, src, file };
