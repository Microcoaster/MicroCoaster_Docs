'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

/* Icônes : tracés de la bibliothèque Lucide (licence ISC), lus dans le paquet
   lucide-static et insérés en ligne. Logos de marque : Simple Icons (CC0). */
const lucideDir = path.join(root, 'node_modules', 'lucide-static', 'icons');
const lucideCache = new Map();

function lucide(name) {
  if (lucideCache.has(name)) return lucideCache.get(name);
  let inner = '';
  try {
    const svg = fs.readFileSync(path.join(lucideDir, `${name}.svg`), 'utf8');
    inner = svg
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<svg[\s\S]*?>/, '')
      .replace('</svg>', '')
      .replace(/\s+/g, ' ')
      .trim();
  } catch (e) {
    console.warn(`Icône Lucide introuvable : ${name}`);
  }
  lucideCache.set(name, inner);
  return inner;
}

const simple = require('simple-icons');
const BRANDS = {
  discord: simple.siDiscord,
  github: simple.siGithub,
  instagram: simple.siInstagram,
  youtube: simple.siYoutube,
};

function icon(name, cls = '') {
  const klass = `icon${cls ? ` ${cls}` : ''}`;
  if (BRANDS[name]) {
    return `<svg class="${klass}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${BRANDS[name].path}"/></svg>`;
  }
  return `<svg class="${klass}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${lucide(name)}</svg>`;
}

/* Pictogrammes des rubriques : Phosphor, style bicolore (licence MIT), lus dans @phosphor-icons/core.
   L'aplat du fond porte la classe « duo », teinté par la feuille de style. */
const phosphorDir = path.join(root, 'node_modules', '@phosphor-icons', 'core', 'assets', 'duotone');
const GLYPHS = {
  start: 'book-open', parts: 'puzzle-piece', legacy: 'train-simple', founders: 'medal', zephyr: 'wind',
  layout: 'bezier-curve', drive: 'lightning', modules: 'circuitry', app: 'app-window', firmware: 'cpu',
  help: 'lifebuoy', forum: 'chats-circle', shop: 'shopping-bag',
};
const glyphCache = new Map();
function glyph(id) {
  if (glyphCache.has(id)) return glyphCache.get(id);
  let out = '';
  try {
    const svg = fs.readFileSync(path.join(phosphorDir, `${GLYPHS[id]}-duotone.svg`), 'utf8');
    const inner = svg.replace(/<svg[\s\S]*?>/, '').replace('</svg>', '').replace(/ opacity="0\.2"/g, ' class="duo"');
    out = `<svg class="icon glyph" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${inner}</svg>`;
  } catch (e) {
    console.warn(`Pictogramme introuvable : ${id}`);
  }
  glyphCache.set(id, out);
  return out;
}

const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* Photos : chaque visuel existe en AVIF et WebP, en plusieurs largeurs,
   plus une miniature floue servie en fond pendant le chargement. */
const PHOTOS = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'img', 'photos', 'manifest.json'), 'utf8'));

function photo(name, { alt = '', sizes = '100vw', lazy = true, cls = '' } = {}) {
  const meta = PHOTOS[name];
  if (!meta) return '';
  const set = (ext) => meta.widths.map((w) => `/img/photos/${name}-${w}.${ext} ${w}w`).join(', ');
  const largest = meta.widths[meta.widths.length - 1];
  return (
    `<picture${cls ? ` class="${cls}"` : ''}>` +
    `<source type="image/avif" srcset="${set('avif')}" sizes="${sizes}">` +
    `<source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">` +
    `<img src="/img/photos/${name}-${largest}.webp" alt="${esc(alt)}" width="${meta.w}" height="${meta.h}"` +
    `${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async">` +
    `</picture>`
  );
}

/* Cadrage des photos de tête (docs.css, .doc-photo), quand le milieu de l'image n'est pas le bon :
   top   garde le haut, où se trouve le sujet ;
   upper remonte un peu, quand le milieu couperait la tête du sujet ;
   full  montre l'image dans ses propres proportions, sans rien couper ;
   low   resserre un peu depuis le bas, pour laisser hors champ une trace du fond. */
const FRAMES = { lifthill: 'top', 'cat:legacy-python-coach-photo-1': 'upper', 't-pcb': 'full', 'switch-b': 'full', kit: 'low' };
const frame = (name) => (FRAMES[name] ? ` doc-photo-${FRAMES[name]}` : '');

module.exports = { icon, glyph, photo, frame, esc, PHOTOS };
