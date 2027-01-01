'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

/* Icônes : tracés de la bibliothèque Lucide (licence ISC), lus dans le paquet
   lucide-static et insérés en ligne. Logos de marque : Simple Icons (CC0). */
const lucideDir = path.join(root, 'node_modules', 'lucide-static', 'icons');
const lucideCache = new Map();

/* Pictogramme maison : le tracé d'un coaster (lift, descente, looping, sortie) sur poteaux fins.
   Repris de l'icône Lucide « roller-coaster », avec une voie épaisse et des poteaux légers. */
const OWN = {
  coaster: '<path stroke-width="1" d="M3 7.3V20.6M6 4.8V20.6M9 7.5V20.6M12 11.8V20.6M15 13.6V20.6M18 13.6V20.6M21 12.4V20.6"/><g stroke-width="2.2"><path d="M1 16.5C2 10 3 4.5 5.5 4.5S9.5 8.5 11.5 11s3 2.5 5 2.5c2.500 0 4.500-1 6.500-3"/><circle cx="16.5" cy="9.25" r="4.25"/></g>',
};

function lucide(name) {
  if (OWN[name]) return OWN[name];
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

/* Vignette d'une rubrique : une vraie photo ou un dessin officiel de la marque (assets/img/nav).
   Une rubrique sans image qui lui corresponde garde son icône au trait. */
const navDir = path.join(root, 'assets', 'img', 'nav');
const NAV_PICS = new Set(fs.existsSync(navDir) ? fs.readdirSync(navDir).map((f) => f.replace(/\.webp$/, '')) : []);
const navPic = (id) => (NAV_PICS.has(id) ? `/img/nav/${id}.webp` : '');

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
   high  garde le quart du haut, pour une photo en hauteur ;
   upper remonte un peu, quand le milieu couperait la tête du sujet ;
   full  montre l'image dans ses propres proportions, sans rien couper ;
   low   resserre un peu depuis le bas, pour laisser hors champ une trace du fond. */
const FRAMES = { 'legacy-curve': 'high', 'cat:legacy-python-coach-photo-1': 'upper', 't-pcb': 'full', 'switch-b': 'full', kit: 'low' };
const frame = (name) => (FRAMES[name] ? ` doc-photo-${FRAMES[name]}` : '');

module.exports = { icon, navPic, photo, frame, esc, PHOTOS };
