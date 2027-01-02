'use strict';

const MarkdownIt = require('markdown-it');
const fs = require('fs');
const path = require('path');
const { icon, photo, esc } = require('./view');
const catalogue = require('./catalogue');
const diagrams = require('./diagrams');
const figures = require('./figures');
const { typo } = require('./typo');

// Dimensions des planches du manuel, relevées à la conversion.
const KIT_CIRCUITS = require('../data/kit-circuits.json'); // pour chaque kit, les circuits montés sur son lift et leurs figures
const PLATES = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'img', 'manual', 'manifest.json'), 'utf8'));

const SOON = require('../data/modules-soon.json');

/* Le contenu est écrit par l'équipe, pas par les visiteurs : le HTML y est
   permis. Trois ajouts au Markdown courant :

   :::note Titre facultatif      encarts : note, tip, warning, danger, todo
   texte
   :::

   :::steps                      liste numérotée présentée en étapes
   1. ...
   :::

   ![légende](photo:nom)         photo de la marque, servie en AVIF et WebP

   Et le catalogue des pièces (data/catalogue.json) :

   [Joint-A](part:legacy-joint-a)   lien vers une fiche, avec sa vignette
   :::parts                         liste illustrée : `quantité identifiant libellé facultatif`
   8 legacy-joint-a
   :::
   ::cards id id id                 grille de cartes
   ::kitstep 3                      pièces d'une étape du manuel du Legacy Kit
   ::kits                           tableau comparatif des kits
   ::gallery id 1,4 | légende       images d'une fiche, légende facultative
   ::shots a b | alternative | légende   vues larges hors fiche, légende facultative
   ::diagram nom                    schéma légendé (src/diagrams.js)
   ::scene kit 3 | légende          planche tirée d'une scène 3D (data/scenes/kit.json), avec le bouton « Voir en 3D »
   ::assembly joint-aa | légende    boucle animée d'un assemblage de base (assets/img/assembly, data/assemblies.json)
   ::train3d | légende              le train en 3D (assets/js/train3d.js) ; `::train3d parts | légende` : sa vue éclatée,
                                    dont les repères portent les numéros de `::kitindex train`
*/

const CALLOUTS = {
  note: 'info',
  tip: 'lightbulb',
  warning: 'triangle-alert',
  danger: 'octagon-alert',
  todo: 'circle-dashed',
};

const slugify = (text) =>
  String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'section';

/** Nom d'un lien d'agrandissement : l'action, puis ce que montre l'image. `alt` est déjà échappé. */
const zoomLabel = (labels, alt) => `${esc(labels.zoom)}${alt ? `${labels.lang === 'fr' ? '\u00a0: ' : ': '}${alt}` : ''}`;

/** Vignette d'une pièce : une case au fond commun, et l'image que `data-tone` y accorde (voir catalogue.css). */
function thumb(item, size, label) {
  const c = catalogue.cover(item, label);
  return `<span class="pthumb"><img src="${catalogue.src(c, true)}" alt="" width="${size}" height="${size}" loading="lazy" data-tone="${c.tone}"></span>`;
}

/**
 * Classe d'un tableau empilable. Sur téléphone, chaque valeur suit le nom de sa colonne : la place réservée à ces noms
 * dépend du plus long, sauf celui de la première colonne, qui ne s'affiche pas (voir catalogue.css).
 */
function stackClass(heads) {
  const longest = Math.max(...heads.slice(1).map((h) => h.length));
  return `stack${longest <= 12 ? ' stack-s' : longest > 15 ? ' stack-l' : ''}`;
}

/** Coloration du JSON côté serveur : clés, chaînes, nombres et mots réservés. Aucun script dans la page. */
function paintJson(source) {
  const token = /("(?:\\.|[^"\\\n])*")(\s*:)?|\/\/[^\n]*|\b(?:true|false|null)\b|-?\b\d+(?:\.\d+)?\b/g;
  let html = '';
  let at = 0;
  for (const m of source.matchAll(token)) {
    const kind = m[2] !== undefined ? 'key' : m[1] !== undefined ? 'str' : m[0].startsWith('//') ? 'note' : 'num';
    html += `${esc(source.slice(at, m.index))}<span class="tk-${kind}">${esc(m[1] || m[0])}</span>${m[2] || ''}`;
    at = m.index + m[0].length;
  }
  return html + esc(source.slice(at));
}

function build(labels) {
  const md = new MarkdownIt({ html: true, linkify: true, typographer: false });

  // Liens externes : nouvel onglet, sans fuite du référent.
  const linkOpen = md.renderer.rules.link_open || ((tokens, i, opts, env, self) => self.renderToken(tokens, i, opts));
  md.renderer.rules.link_open = (tokens, i, opts, env, self) => {
    const href = tokens[i].attrGet('href') || '';
    // Liens internes écrits sans préfixe de langue : `/legacy/parts` devient `/fr/legacy/parts`.
    if (labels.prefix && href.startsWith('/') && !href.startsWith(`${labels.prefix}/`) && !/^\/(img|css|js|fonts|manuals)\//.test(href)) {
      tokens[i].attrSet('href', labels.prefix + href);
    }
    // `forum:tickets/new` pointe vers le forum, dont l'adresse dépend de l'environnement.
    if (href.startsWith('forum:')) {
      tokens[i].attrSet('href', `${labels.forum}/${href.slice(6).replace(/^\/+/, '')}`);
      tokens[i].attrSet('rel', 'noopener');
      tokens[i].attrSet('class', 'ext');
    }
    if (/^https?:\/\//.test(href)) {
      tokens[i].attrSet('rel', 'noopener');
      tokens[i].attrSet('class', 'ext');
    }
    // `part:identifiant` : lien vers la fiche de la pièce, précédé de sa vignette.
    if (href.startsWith('part:')) {
      const item = labels.cat.byId.get(href.slice(5));
      if (!item) return linkOpen(tokens, i, opts, env, self);
      tokens[i].attrSet('href', `${labels.prefix}/parts/${item.id}`);
      tokens[i].attrSet('class', 'partlink');
      return `${linkOpen(tokens, i, opts, env, self)}${thumb(item, 22)}`;
    }
    return linkOpen(tokens, i, opts, env, self);
  };

  // Un tableau écrit `| | |` n'a pas d'en-tête : on retire la ligne vide et on le marque « clé / valeur ».
  md.core.ruler.push('keyvalue_tables', (state) => {
    const tokens = state.tokens;
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].type !== 'thead_open') continue;
      const end = tokens.findIndex((t, n) => n > i && t.type === 'thead_close');
      const empty = tokens.slice(i, end).every((t) => t.type !== 'inline' || !t.content.trim());
      if (!empty) continue;
      tokens.splice(i, end - i + 1);
      for (let n = i - 1; n >= 0; n--) {
        if (tokens[n].type === 'table_open') {
          tokens[n].meta = { ...tokens[n].meta, keyvalue: true };
          break;
        }
      }
    }
  });

  // Typographie de la langue, sur le texte courant seulement (jamais le code).
  md.core.ruler.push('typo', (state) => {
    for (const block of state.tokens) {
      if (block.type !== 'inline') continue;
      for (const token of block.children) if (token.type === 'text') token.content = typo(labels.lang, token.content);
    }
  });

  // Tableaux de trois colonnes ou plus : chaque cellule porte le nom de sa colonne, pour s'empiler sur téléphone.
  // La première sert de titre à la fiche : elle ne porte ce nom que si elle n'est qu'un nombre (une broche, par exemple).
  md.core.ruler.push('stacked_tables', (state) => {
    let heads = null;
    let table = null;
    let column = 0;
    state.tokens.forEach((token, i) => {
      const text = () => state.tokens[i + 1].children.filter((t) => t.type === 'text' || t.type === 'code_inline').map((t) => t.content).join('');
      if (token.type === 'table_open') {
        table = token;
        heads = [];
      } else if (token.type === 'th_open') {
        token.attrSet('scope', 'col');
        heads.push(text());
      } else if (token.type === 'tr_open') column = 0;
      else if (token.type === 'td_open') {
        if (heads.length > 2) {
          table.meta = { ...table.meta, stack: stackClass(heads) };
          if (heads[column] && (column || /^\d+$/.test(text()))) token.attrSet('data-label', heads[column]);
          const cell = state.tokens[i + 1].children;
          // Un nom de page ou de module seul dans sa case ne se coupe pas en deux.
          if (cell.length === 3 && cell[0].type === 'link_open' && text().length <= 24) token.attrSet('class', 'solo');
          if (!column) markSource(cell, state.Token);
        }
        column += 1;
      }
    });
  });

  // « (owners) » à la fin d'un sujet dit d'où vient la ligne : une mention sous le sujet, pas une partie de son nom.
  function markSource(cell, Token) {
    const last = cell[cell.length - 1];
    const m = last && last.type === 'text' && last.content.match(/^(.*\S) \((owners|propriétaires)\)$/);
    if (!m) return;
    last.content = `${m[1]} `;
    const note = new Token('html_inline', '', 0);
    note.content = `<span class="src">${m[2] === 'owners' ? 'Reported by owners' : 'Signalé par des propriétaires'}</span>`;
    cell.push(note);
  }

  // Titres : ancre stable, et relevé pour le sommaire de la page.
  md.renderer.rules.heading_open = (tokens, i, opts, env, self) => {
    const level = Number(tokens[i].tag.slice(1));
    if (level === 2 || level === 3) {
      const text = tokens[i + 1].children.filter((t) => t.type === 'text' || t.type === 'code_inline').map((t) => t.content).join('');
      let id = slugify(text);
      env.ids = env.ids || new Set();
      for (let n = 2; env.ids.has(id); n++) id = `${slugify(text)}-${n}`;
      env.ids.add(id);
      tokens[i].attrSet('id', id);
      env.toc = env.toc || [];
      env.toc.push({ level, id, text });
    }
    return self.renderToken(tokens, i, opts);
  };

  // Tableaux : défilement horizontal sur petit écran.
  md.renderer.rules.table_open = (tokens, i) => {
    const { keyvalue, stack } = tokens[i].meta || {};
    return `<div class="table-wrap"><table${keyvalue ? ' class="kv"' : stack ? ` class="${stack}"` : ''}>`;
  };
  md.renderer.rules.table_close = () => '</table></div>';

  // Une image seule dans son paragraphe devient une figure : sans le paragraphe autour, qui ne peut pas en contenir.
  const lone = (token) => Boolean(token && token.type === 'inline' && token.children && token.children.length === 1 && token.children[0].type === 'image');
  md.renderer.rules.paragraph_open = (tokens, i, opts, env, self) => (lone(tokens[i + 1]) ? '' : self.renderToken(tokens, i, opts));
  md.renderer.rules.paragraph_close = (tokens, i, opts, env, self) => (lone(tokens[i - 1]) ? '' : self.renderToken(tokens, i, opts));

  // Images : `photo:nom` pour une photo de la marque.
  md.renderer.rules.image = (tokens, i) => {
    const src = tokens[i].attrGet('src') || '';
    const alt = tokens[i].content || '';
    if (src.startsWith('photo:')) {
      const pic = photo(src.slice(6), { alt, sizes: '(max-width: 900px) 100vw, 820px' });
      return `<figure class="figure">${pic}${alt ? `<figcaption>${esc(typo(labels.lang, alt))}</figcaption>` : ''}</figure>`;
    }
    // `manual:legacy/07` : une planche du manuel officiel, agrandie au clic.
    if (src.startsWith('manual:')) {
      const base = `/img/manual/${src.slice(7)}`;
      const [pw, ph] = PLATES[src.slice(7)] || [1680, 1198];
      return (
        `<figure class="figure plate"><a href="${base}-1680.webp" data-zoom aria-label="${zoomLabel(labels, esc(alt))}">` +
        `<img src="${base}-840.webp" srcset="${base}-840.webp ${pw / 2}w, ${base}-1680.webp ${pw}w" sizes="(max-width: 700px) 100vw, 640px" ` +
        `alt="${esc(alt)}" width="${pw}" height="${ph}" loading="lazy" decoding="async"><span class="plate-zoom">${icon('maximize-2')}</span></a>` +
        `${alt ? `<figcaption>${esc(typo(labels.lang, alt))}</figcaption>` : ''}</figure>`
      );
    }
    return `<figure class="figure"><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy">${alt ? `<figcaption>${esc(typo(labels.lang, alt))}</figcaption>` : ''}</figure>`;
  };

  // Blocs de code : étiquette de langage et bouton de copie.
  md.renderer.rules.fence = (tokens, i) => {
    const lang = (tokens[i].info || '').trim().split(/\s+/)[0];
    return (
      `<div class="code"><div class="code-bar"><span>${esc(lang || 'text')}</span>` +
      `<button type="button" class="code-copy" data-copy>${icon('copy')}<span aria-live="polite">${esc(labels.copy)}</span></button></div>` +
      `<pre><code>${lang === 'json' ? paintJson(tokens[i].content) : esc(tokens[i].content)}</code></pre></div>`
    );
  };

  return md;
}

/* ---------- Catalogue : morceaux de HTML insérés dans les pages ---------- */

/** Texte du catalogue dans la langue de la page : une chaîne commune aux deux langues, ou une paire { en, fr }. */
const pair = (labels, value) => typo(labels.lang, typeof value === 'string' ? value : value ? value[labels.lang] || value.en || '' : '');

function partLine(labels, line) {
  const part = line.part ? labels.cat.byId.get(line.part) : null;
  const { label, qty: count } = catalogue.about(line, labels.lang);
  const name = catalogue.refs(label || (part ? catalogue.title(part, labels.lang) : ''));
  const qty = count ? `<b>${esc(count)} ×</b>` : '';
  if (!part) return `<li><span class="plist-plain">${line.thumb && labels.cat.byId.has(line.thumb) ? thumb(labels.cat.byId.get(line.thumb), 56, label) : line.pic ? `<span class="pthumb"><img src="/img/parts/${esc(line.pic)}.webp" alt="" width="56" height="56" data-tone="light" loading="lazy"></span>` : '<span class="pthumb pthumb-none"></span>'}${qty}<span>${name}</span></span></li>`;
  const own = line.pic ? `<span class="pthumb"><img src="/img/parts/${esc(line.pic)}.webp" alt="" width="56" height="56" data-tone="light" loading="lazy"></span>` : thumb(part, 56, label);
  return `<li><a href="${labels.prefix}/parts/${part.id}">${own}${qty}<span>${name}</span></a></li>`;
}
const partList = (labels, lines) => `<ul class="plist">${lines.map((l) => partLine(labels, l)).join('')}</ul>`;

/** Les pièces d'une étape posées par une vue de la scène 3D, dans l'ordre de la liste de l'étape. */
const kitScenes = new Map();
function viewParts(kit, step, view) {
  if (!kitScenes.has(kit)) kitScenes.set(kit, JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'scenes', `${kit}.json`), 'utf8')));
  const drawn = (kitScenes.get(kit).steps.find((s) => s.n === step.n) || { parts: [] }).parts.filter((p) => p.plate === view);
  return step.parts
    .map((line) => ({ ...line, qty: drawn.filter((p) => p.part === line.part && (p.label || '') === (line.label || '')).reduce((n, p) => n + (p.qty || 1), 0) }))
    .filter((line) => line.qty);
}

/** Les boutons d'une vue 3D, et la barre qui l'ouvre : pour les planches des manuels comme pour les figures. */
function sceneTools(labels, run, build) {
  const fr = labels.lang === 'fr';
  const tool = (action, name, label) => `<button type="button" data-scene-do="${action}" aria-label="${label}" title="${label}">${icon(name)}</button>`;
  return (
    `<div class="scene-tools" hidden>${run ? tool('pause', 'pause', fr ? 'Mettre en pause' : 'Pause') + tool('play', 'play', fr ? 'Reprendre' : 'Resume') : ''}${tool('in', 'plus', fr ? 'Zoom avant' : 'Zoom in')}${tool('out', 'minus', fr ? 'Zoom arrière' : 'Zoom out')}` +
    `${build ? tool('build', 'hammer', fr ? 'Monter pièce par pièce' : 'Build it piece by piece') : ''}${tool('reset', 'rotate-ccw', fr ? 'Revenir à la vue de départ' : 'Back to the starting view')}${tool('close', 'image', fr ? "Revenir à l'image" : 'Back to the image')}</div>`
  );
}
/** Arrête une boucle animée, puis la relance (docs.js). Sans script, ou avec moins d'animations : rien. */
function loopButton(labels) {
  const fr = labels.lang === 'fr';
  return `<button type="button" class="loop-btn" data-loop hidden aria-label="${fr ? "Mettre l'animation en pause" : 'Pause the animation'}" data-other="${fr ? "Reprendre l'animation" : 'Resume the animation'}">${icon('pause', 'loop-on')}${icon('play', 'loop-off')}</button>`;
}
function sceneBar(labels) {
  const fr = labels.lang === 'fr';
  return (
    `<p class="scene-bar" hidden><button type="button" class="scene-open" data-scene-open>${icon('rotate-3d')}<span>${fr ? 'Voir en 3D' : 'View in 3D'}</span></button>` +
    `<span class="scene-hint" hidden>${esc(typo(labels.lang, fr ? 'Glissez pour tourner. Pincez, ou Ctrl + molette, pour zoomer.' : 'Drag to turn. Pinch, or Ctrl + wheel, to zoom.'))}</span></p>`
  );
}

/** `solo` : la grille ne montre qu'une édition, déjà nommée par la page ; le surtitre ne garde que la famille. */
function partCard(labels, item, solo) {
  const c = catalogue.cover(item);
  const type = esc(pair(labels, labels.cat.types[item.type]));
  const short = solo ? null : labels.cat.typesShort[item.type];
  const family = short ? `<span class="pcard-type">${type}</span><span class="pcard-type-s">${esc(pair(labels, short))}</span>` : type;
  const price = item.from === null ? '' : `<span class="pcard-price">${item.to !== item.from ? `<small>${esc(labels.parts.from)}</small> ` : ''}${catalogue.money(labels.lang, item.from, labels.cat.meta.currency)}</span>`;
  return (
    `<a class="pcard" data-type="${item.type}" data-avail="${item.availability}" href="${labels.prefix}/parts/${item.id}"><span class="pcard-img${c.placeholder ? ' pcard-noimg' : ''}">${c.placeholder ? `<i>${esc(labels.parts.noimage)}</i>` : ''}<img src="${catalogue.src(c, true)}" alt="" width="480" height="480" loading="lazy" decoding="async" data-tone="${c.tone}"></span>` +
    `<span class="pcard-body"><span class="pcard-ed pcard-ed-${item.edition}">${solo ? '' : `<b>${esc(labels.parts[item.edition].split(' ')[0])}</b> · `}${family}</span><strong>${esc(item.label)}</strong>` +
    `<span class="pcard-meta">${price}<span class="stock stock-${item.availability}">${esc(labels.parts[`a_${item.availability}`])}</span></span></span></a>`
  );
}

/** Légendes des vidéos hébergées : titre, date et lien vers la publication d'origine. */
const videos = () => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'videos.json'), 'utf8'));

/** Largeur d'une image WebP, lue dans son en-tête : elle ne change pas tant que le serveur tourne. */
const widths = new Map();
function webpWidth(file) {
  if (!widths.has(file)) {
    const head = Buffer.alloc(30);
    const fd = fs.openSync(file, 'r');
    fs.readSync(fd, head, 0, 30, 0);
    fs.closeSync(fd);
    const kind = head.toString('latin1', 12, 16);
    widths.set(file, kind === 'VP8X' ? head.readUIntLE(24, 3) + 1 : kind === 'VP8L' ? (head.readUInt32LE(21) & 0x3fff) + 1 : head.readUInt16LE(26) & 0x3fff);
  }
  return widths.get(file);
}

/** Ligne sous une galerie : la légende s'il y en a une, puis le crédit. */
const credit = (labels, caption) => (caption ? `<p class="pcredit"><span>${esc(typo(labels.lang, caption))}</span></p>` : '');

/**
 * Attributs `src` et `srcset` d'une image du catalogue : la vignette de 480 px, et l'image entière pour les écrans
 * denses ou les cases larges, où la vignette seule paraît floue. Une image allongée, recadrée en carré, part de l'entière.
 */
function sharp(im, sizes) {
  const small = catalogue.src(im, true);
  const full = catalogue.src(im);
  if (!im.w || full === small) return `src="${small}"`;
  if (Math.max(im.w / im.h, im.h / im.w) > 1.5) return `src="${full}"`;
  return `src="${small}" srcset="${small} 480w, ${full} ${im.w}w" sizes="${sizes}"`;
}

function kitsTable(labels) {
  const order = ['lite', 'entry', 'mid', 'top'];
  const kits = labels.cat.items.filter((i) => i.kind === 'kit' && order.includes(i.tier)).sort((a, b) => order.indexOf(a.tier) - order.indexOf(b.tier));
  if (!kits.length) return '';
  const cur = labels.cat.meta.currency;
  const h = labels.parts;
  const unknown = '<span class="faint">?</span>';
  // Un mot plus large que sa colonne sur téléphone : on dit où le couper, tous les navigateurs ne le savent pas.
  const text = (v) => esc(pair(labels, v)).replace(/Précommande/g, 'Pré\u00adcommande');
  // Les lignes communes : celles que tous les kits renseignent, dans l'ordre du premier.
  const keys = (kits[0].specs || []).map((sp) => pair(labels, sp.k)).filter((key) => kits.every((k) => (k.specs || []).some((sp) => pair(labels, sp.k) === key)));
  const spec = (k, key) => text(k.specs.find((sp) => pair(labels, sp.k) === key).v);
  // Le premier montant annoncé et sa date ; la phrase entière est dans l'historique de la fiche.
  const first = (k) => {
    for (const e of k.priceHistory || []) {
      const amount = pair(labels, e.what).match(/€\s?\d[\d.,]*\d|\d(?:[\d\s.,]*\d)?\s?€/);
      if (amount) return `<span class="kits-price">${esc(amount[0])}</span><br><small>${esc(typo(labels.lang, catalogue.when(labels.lang, e.date)))}</small>`;
    }
    return unknown;
  };
  const euro = (value) => catalogue.money(labels.lang, value, cur, true);
  const last = (k) => (k.from === null ? unknown : `<span class="kits-price">${euro(k.from)}${k.from === k.to ? '' : ` – ${euro(k.to)}`}</span>`);
  // Dans le tableau, tous les kits ont la même prise de vue : l'image 3D marquée `compare`.
  const img = (k) => {
    const c = k.images.find((im) => im.compare) || catalogue.cover(k);
    return c.placeholder
      ? `<span class="kits-noimg">${esc(h.v_none)}</span>`
      : `<span class="kits-img"><img ${sharp(c, '220px')} alt="" width="480" height="480" loading="lazy"></span>`;
  };
  const row = (label, cell) => `<tr><th scope="row">${esc(label)}</th>${kits.map((k) => `<td>${cell(k)}</td>`).join('')}</tr>`;
  const head = kits.map((k) => `<th scope="col"><a href="${labels.prefix}/parts/${k.id}">${img(k)}<span class="kits-name">${esc(k.name)}</span></a><small>${esc(h[`tier_${k.tier}`] || '')}</small></th>`).join('');
  const rows = [...keys.map((key) => row(key, (k) => spec(k, key))), row(h.period, (k) => (k.period ? text(k.period) : unknown)), row(h.launch_price, first), row(h.last_price, last)];
  // Sur téléphone, le tableau déborde : la phrase le dit, la colonne coupée le montre.
  return `<p class="kits-hint">${icon('move-horizontal')}${esc(h.kits_hint)}</p><div class="kits-box" data-more-right><div class="table-wrap"><table class="kits-table"><thead><tr><td></td>${head}</tr></thead><tbody>${rows.join('')}</tbody></table></div></div>`;
}

function timeline(labels, edition = '') {
  // `::timeline legacy` : seulement les dates de cette génération.
  const rows = (labels.cat.timeline || []).filter((e) => !edition || e.edition === edition).map((e) => {
    const part = e.part ? labels.cat.byId.get(e.part) : null;
    const what = esc(pair(labels, e.what));
    const link = part ? ` <a class="partlink" href="${labels.prefix}/parts/${part.id}">${thumb(part, 22)}${esc(catalogue.title(part, labels.lang))}</a>` : '';
    return `<li><time datetime="${esc(e.date)}">${esc(typo(labels.lang, catalogue.when(labels.lang, e.date)))}</time><p>${what}${link}</p></li>`;
  });
  return `<ol class="ptimeline">${rows.join('')}</ol>`;
}

/** Renvoi vers la fiche d'un produit : même texte partout, son nom reste lu. */
const sheetLink = (labels, id) =>
  `<a class="pgo" href="${labels.prefix}/parts/${id}">${esc(labels.parts.sheet)}<span class="sr-only">${labels.lang === 'fr' ? '\u00a0: ' : ': '}${esc(labels.cat.byId.get(id).name)}</span>${icon('arrow-right')}</a>`;

/** Une ligne `::nom arguments` devient un bloc tiré du catalogue. */
function directive(name, args, labels) {
  const cat = labels.cat;
  if (name === 'cards') {
    const items = args.split(/\s+/).map((id) => cat.byId.get(id)).filter(Boolean);
    return `<div class="pgrid">${items.map((i) => partCard(labels, i)).join('')}</div>`;
  }
  // `::grid legacy joint,platform` : toutes les fiches d'une édition et de ces types.
  if (name === 'grid') {
    const [edition, types = ''] = args.split(/\s+/);
    const wanted = types.split(',').filter(Boolean);
    const items = cat.items.filter((i) => i.edition === edition && (i.kind !== 'kit' || wanted.includes('kit')) && (!wanted.length || wanted.includes(i.type)));
    items.sort((a, b) => wanted.indexOf(a.type) - wanted.indexOf(b.type) || a.name.localeCompare(b.name));
    return `<div class="pgrid">${items.map((i) => partCard(labels, i, true)).join('')}</div>`;
  }
  // `::soon` : les modules à venir. Leurs pages sont réservées à l'équipe : pour le public, content.js retire le lien et laisse le nom.
  if (name === 'soon') {
    const shut = labels.lang === 'fr' ? 'À venir' : 'Coming soon';
    const cards = SOON.map((m) => { const title = esc(pair(labels, m.name)); return `<li id="${m.id}"><b>${m.page ? `<a href="${labels.prefix}/${m.page}">${title}</a>` : title}</b><p>${esc(pair(labels, m.text))}</p><span class="soon-lock" title="${shut}">${icon('lock')}<span class="sr-only">${shut}</span></span></li>`; });
    return `<ul class="soon">${cards.join('')}</ul>`;
  }
  // `::names` : la même pièce sous ses trois noms (boutique Legacy, Founders, sources du manuel).
  if (name === 'names') {
    const link = (i, text) => `<a class="partlink" href="${labels.prefix}/parts/${i.id}">${thumb(i, 22)}${esc(text || catalogue.title(i, labels.lang))}</a>`;
    const rows = cat.items
      .filter((i) => i.edition === 'legacy' && i.kind === 'part' && (i.twin || i.alias))
      .map((i) => {
        const twin = i.twin ? cat.byId.get(i.twin) : null;
        const fe = i.id === 'legacy-support-beams' ? `<a href="${labels.prefix}/parts?edition=founders&amp;type=support">Tube-A … Tube-E</a>` : twin ? link(twin) : '';
        return `<tr><td>${link(i)}</td><td data-label="${esc(labels.parts.n_founders)}">${fe}</td><td data-label="${esc(labels.parts.n_manual)}">${i.alias ? `<code>${esc(i.alias)}</code>` : ''}</td></tr>`;
      });
    const h = labels.parts;
    return `<div class="table-wrap"><table class="${stackClass([h.n_legacy, h.n_founders, h.n_manual])}"><thead><tr><th scope="col">${esc(h.n_legacy)}</th><th scope="col">${esc(h.n_founders)}</th><th scope="col">${esc(h.n_manual)}</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  }
  // `::includes id` : le contenu d'un lot ou d'une extension, pièce par pièce.
  if (name === 'includes') {
    const item = cat.byId.get(args.trim());
    return item && item.includes && item.includes.length ? `<p class="plist-title">${esc(labels.parts.includes)}</p>\n${partList(labels, item.includes)}` : '';
  }
  // `::box founders-kit tube,joint` : ce que contient la boîte d'un kit, en grandes images, pour les pièces dont la clé contient un de ces mots.
  if (name === 'box') {
    const [id, words = ''] = args.trim().split(/\s+/), item = cat.byId.get(id);
    const lines = ((item && item.includes) || []).filter((l) => words.split(',').some((w) => `${l.pic || ''} ${l.part || ''}`.includes(w)));
    return `<ul class="pgrid pbox">${lines
      .map((line) => {
        const part = line.part ? cat.byId.get(line.part) : null, { label, qty } = catalogue.about(line, labels.lang), name = label || catalogue.title(part, labels.lang);
        const src = line.pic ? `/img/parts/${line.pic}-480.webp` : catalogue.src(catalogue.cover(part, label), true);
        const inside = `<span class="pcard-img"><img src="${esc(src)}" alt="" width="480" height="480" data-tone="white" loading="lazy" decoding="async"></span><span class="pcard-body"><b>${esc(qty)} ×</b> <span>${catalogue.refs(name)}</span></span>`;
        return `<li>${part ? `<a class="pcard" href="${labels.prefix}/parts/${part.id}">${inside}</a>` : `<span class="pcard">${inside}</span>`}</li>`;
      })
      .join('')}</ul>`;
  }
  // `::prices id` : les prix relevés sur la boutique, variante par variante. `sheet` y ajoute le renvoi vers la fiche.
  if (name === 'prices') {
    const [id, sheet] = args.trim().split(/\s+/);
    const item = cat.byId.get(id);
    if (!item || !item.variants || !item.variants.length) return '';
    const h = labels.parts;
    // Un seul prix, sans nom de version : une ligne, pas un tableau qui répète le titre de la section.
    if (item.variants.length === 1 && !item.variants[0].name) {
      const state = item.availability === 'retired' ? 'retired' : item.variants[0].state;
      return `<p class="pprice"><b>${catalogue.money(labels.lang, item.variants[0].price, cat.meta.currency)}</b><span class="stock stock-${state}">${esc(h[`a_${state}`])}</span>${sheet ? sheetLink(labels, id) : ''}</p>`;
    }
    const rows = item.variants.map(
      (v) => `<tr><td>${esc(!v.name || v.name === 'Default Title' ? catalogue.title(item, labels.lang) : typo(labels.lang, v.label))}</td><td class="num">${catalogue.money(labels.lang, v.price, cat.meta.currency)}</td><td><span class="stock stock-${item.availability === 'retired' ? 'retired' : v.state}">${esc(h[`a_${item.availability === 'retired' ? 'retired' : v.state}`])}</span></td></tr>`
    );
    return `<div class="table-wrap"><table class="ptable pprices"><thead><tr><th scope="col">${esc(h.variant)}</th><th scope="col" class="num">${esc(h.price)}</th><th scope="col">${esc(h.avail)}</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>${sheet ? `<p class="pgo-line">${sheetLink(labels, id)}</p>` : ''}`;
  }
  // `::gallery id 1,3,5` : quelques images officielles d'une fiche, agrandissables.
  if (name === 'gallery') {
    const [target, caption = ''] = args.split('|').map((x) => x.trim());
    const [id, picks = ''] = target.split(/\s+/);
    const item = cat.byId.get(id);
    if (!item) return '';
    const wanted = picks.split(',').filter(Boolean).map(Number);
    const images = wanted.length ? wanted.map((n) => item.images[n - 1]).filter(Boolean) : item.images;
    const alt = (im) => {
      const same = images.filter((x) => x.view === im.view);
      return esc(`${catalogue.title(item, labels.lang)}, ${(labels.parts[`v_${im.view}`] || '').toLowerCase()}${same.length > 1 ? ` ${same.indexOf(im) + 1}` : ''}`);
    };
    // Des images toutes larges gardent leur format au lieu d'être recadrées en carré.
    const wide = images.every((im) => im.w && im.w / im.h > 1.5);
    // Une image seule marquée `whole` se montre entière et plus petite, au lieu d'être recadrée en largeur.
    const whole = images.length === 1 && images[0].whole;
    return `<div class="pgallery pgallery-${Math.min(images.length, 3)}${wide ? ' pgallery-wide' : ''}${whole ? ' pgallery-whole' : ''}">${images
      .map((im) => `<a href="${catalogue.src(im)}" data-zoom aria-label="${zoomLabel(labels, alt(im))}"><img ${sharp(im, images.length === 1 ? '(max-width: 900px) 100vw, 900px' : '(max-width: 700px) 50vw, 450px')} alt="${alt(im)}" width="480" height="480" loading="lazy" decoding="async"></a>`)
      .join('')}</div>${credit(labels, caption)}`;
  }
  if (name === 'kitstep') {
    // `::kitstep 3` : Legacy Kit. `::kitstep starter 3` : un autre kit, lu dans data/kits/<kit>.json.
    // `::kitstep starter 3 12` : les seules pièces que pose la vue 3D 12 de cette étape, comptées dans la scène du kit.
    const [kit, n, only] = args.trim().split(/\s+/).length > 1 ? args.trim().split(/\s+/) : ['legacy', args.trim()];
    const step = ((cat.kits[kit] || {}).steps || []).find((st) => String(st.n) === n);
    if (step && only) return partList(labels, viewParts(kit, step, Number(only))).replace('class="plist"', 'class="plist plist-step"');
    return step ? partList(labels, step.parts) : '';
  }
  if (name === 'kitindex') {
    // `::kitindex starter` : l'index des pièces d'un kit, calculé sur ses étapes. Il ne peut pas contredire les grilles.
    // Les lignes sont rangées par famille, une famille par bloc repliable ; le train, commun à tous les kits, tient
    // en une ligne qui renvoie à sa page. `::kitindex train` : la liste du train seule, d'un bloc.
    const id = args.trim();
    const head = labels.parts.index_head;
    const fam = labels.parts.index_families;
    const picOf = (row, part, label) =>
      part && !row.pic
        ? thumb(part, 56, label)
        : row.thumb && cat.byId.has(row.thumb)
          ? thumb(cat.byId.get(row.thumb), 56, label)
          : row.pic
            ? `<span class="pthumb"><img src="/img/parts/${esc(row.pic)}.webp" alt="" width="56" height="56" data-tone="light" loading="lazy"></span>`
            : '<span class="pthumb pthumb-none"></span>';
    const line = (row, where) => {
      const part = row.part ? cat.byId.get(row.part) : null;
      const { label } = catalogue.about(row, labels.lang);
      const title = catalogue.refs(label || (part ? catalogue.title(part, labels.lang) : ''));
      return `<tr><td class="kindex-pic">${picOf(row, part, label)}</td><td>${part ? `<a href="${labels.prefix}/parts/${part.id}">${title}</a>` : title}</td><td class="kindex-q"><b>${esc(row.qty)}</b></td>${where === null ? '' : `<td class="kindex-w">${where}</td>`}</tr>`;
    };
    if (id === 'train') {
      const rows = cat.sets.train;
      const total = rows.reduce((n, r) => n + r.qty, 0);
      // Le numéro d'une ligne est son rang dans la liste : c'est celui que porte son repère sur la vue éclatée (::train3d parts).
      const numbered = (r, i) => line(r, null).replace('<tr>', `<tr id="train-part-${i + 1}"><td class="kindex-n">${i + 1}</td>`);
      return `<div class="table-wrap"><table class="kindex kindex-numbered"><thead><tr><th scope="col">${esc(head[0])}</th><th></th><th scope="col">${esc(head[1])}</th><th scope="col">${esc(head[2])}</th></tr></thead><tbody>${rows.map(numbered).join('')}</tbody><tfoot><tr><td></td><td></td><td>${esc(head[4])}</td><td class="kindex-q"><b>${total}</b></td></tr></tfoot></table></div>`;
    }
    const kit = cat.kits[id];
    if (!kit) return '';
    const page = `${labels.prefix}/${kit.page}`;
    const stepLink = (n) => `<a href="${page}#${slugify(`${n}. ${pair(labels, kit.steps.find((s) => s.n === n).title)}`)}">${esc(n)}</a>`;
    const groups = new Map(Object.keys(fam).map((k) => [k, []]));
    const FAMILY = { platform: 'base', foot: 'base', base: 'base', joint: 'structure', support: 'structure', catwalk: 'structure', lift: 'lift', track: 'track', rail: 'track', fastener: 'fasteners' };
    for (const row of cat.kitIndex(kit)) {
      const part = row.part ? cat.byId.get(row.part) : null;
      const key = row.set === 'train' ? 'train' : row.set === 'chain' ? 'lift' : /^M\d/.test(row.label || '') ? 'fasteners' : (part && FAMILY[part.type]) || 'structure';
      groups.get(key).push(row);
    }
    const blocks = [...groups].filter(([, rows]) => rows.length).map(([key, rows]) => {
      const qty = rows.reduce((n, r) => n + r.qty, 0);
      if (key === 'train') {
        const steps = [...new Set(rows.flatMap((r) => r.steps))];
        return `<div class="kindex-fam kindex-train"><span class="kindex-name">${esc(fam[key])}</span><span class="kindex-sum"><b>${qty}</b> ${esc(labels.parts.index_pieces)}</span><a href="${labels.prefix}/legacy/train#${slugify(labels.parts.index_train_anchor)}">${esc(labels.parts.index_train)}</a></div>`;
      }
      return `<details class="kindex-fam"><summary><span class="kindex-name">${esc(fam[key])}</span><span class="kindex-sum"><b>${qty}</b> ${esc(labels.parts.index_pieces)}</span></summary><div class="table-wrap"><table class="kindex"><thead><tr><th></th><th>${esc(head[1])}</th><th>${esc(head[2])}</th><th>${esc(head[3])}</th></tr></thead><tbody>${rows.map((r) => line(r, r.steps.map(stepLink).join(', '))).join('')}</tbody></table></div></details>`;
    });
    return `<div class="kindex-box">${blocks.join('')}<div class="kindex-fam kindex-total"><span class="kindex-name">${esc(head[4])}</span><span class="kindex-sum"><b>${cat.kitTotal(kit)}</b> ${esc(labels.parts.index_pieces)}</span></div></div>`;
  }
  // `::go [Libellé](/page) | [Libellé](part:id)` : où aller depuis une section. Une seule forme, qu'il y ait un lien ou trois.
  if (name === 'go') {
    const links = [...args.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)].map(([, text, to]) => {
      const href = labels.prefix + (to.startsWith('part:') ? `/parts/${to.slice(5)}` : to);
      return `<a class="pgo" href="${esc(href)}">${esc(typo(labels.lang, text))}${icon('arrow-right')}</a>`;
    });
    return links.length ? `<p class="pgo-line">${links.join('')}</p>` : '';
  }
  if (name === 'sheet') return cat.byId.has(args.trim()) ? `<p class="pgo-line">${sheetLink(labels, args.trim())}</p>` : '';
  if (name === 'kits') return kitsTable(labels);
  if (name === 'timeline') return timeline(labels, args.trim());
  if (name === 'shots') {
    // `::shots fichier fichier | texte alternatif | légende` : images officielles hors fiche, rangées dans img/catalogue.
    // Ce sont des vues larges : la première occupe toute la largeur quand leur nombre est impair.
    // `::shots photo fichier…` : des photos au format 3/2, recadrées moins fort que les vues larges.
    const [files, alt = '', caption = ''] = args.split('|').map((x) => x.trim());
    const dir = path.join(__dirname, '..', 'assets', 'img', 'catalogue');
    const names = files.split(/\s+/).filter((f) => /^[a-z0-9-]+$/.test(f) && fs.existsSync(path.join(dir, `${f}.webp`)));
    if (!names.length) return '';
    const photo = /^photo\s/.test(files);
    const sources = (f, n) => {
      const [small, full] = [`${f}-480.webp`, `${f}.webp`];
      const sizes = n === 0 && names.length % 2 ? '(max-width: 900px) 100vw, 736px' : '(max-width: 900px) 50vw, 362px';
      return `src="/img/catalogue/${small}" srcset="/img/catalogue/${small} ${webpWidth(path.join(dir, small))}w, /img/catalogue/${full} ${webpWidth(path.join(dir, full))}w" sizes="${sizes}"`;
    };
    return `<div class="pgallery pshots${photo ? ' pshots-photo' : ''}">${names
      .map((f, n) => `<a href="/img/catalogue/${f}.webp" data-zoom aria-label="${zoomLabel(labels, `${esc(alt)}${names.length > 1 ? ` (${n + 1})` : ''}`)}"><img ${sources(f, n)} alt="${esc(alt)}${names.length > 1 ? ` (${n + 1})` : ''}" width="1000" height="${photo ? 667 : 430}" loading="lazy" decoding="async"></a>`)
      .join('')}</div>${credit(labels, caption)}`;
  }
  if (name === 'model') {
    // `::model fichier | nom | précision | description | poids` : une variante à télécharger, avec son image officielle.
    // Plusieurs lignes de suite forment une liste. Sans image sur le disque, rien ne s'affiche.
    const [file = '', title = '', spec = '', text = '', size = ''] = args.split('|').map((x) => x.trim());
    const dir = path.join(__dirname, '..', 'assets', 'img', 'catalogue');
    if (!/^[a-z0-9-]+$/.test(file) || !fs.existsSync(path.join(dir, `${file}.webp`))) return '';
    const say = (x) => esc(typo(labels.lang, x));
    return (
      `<div class="pmodel"><a href="/img/catalogue/${file}.webp" data-zoom aria-label="${zoomLabel(labels, esc(title))}">` +
      `<img src="/img/catalogue/${file}-480.webp" alt="${esc(title)}" width="480" height="${Math.round((480 * 2) / 3)}" loading="lazy"></a>` +
      `<div class="pmodel-body"><strong>${say(title)}</strong>${spec ? `<span class="pmodel-spec">${say(spec)}</span>` : ''}` +
      `${text ? `<p>${say(text)}</p>` : ''}${size ? `<small>${say(size)}</small>` : ''}</div></div>`
    );
  }
  if (name === 'extra') {
    // `::extra classic` : les pièces qu'un circuit demande en plus de son kit, comptées dans sa scène 3D (src/figures.js).
    return figures.sheet(args.trim(), labels.lang) ? partList(labels, figures.extra(args.trim(), cat)) : '';
  }
  if (name === 'figure') {
    // `::figure fig-camelback parts` : une partie de la fiche d'une figure, lue dans data/figures.json (src/figures.js) : brief (ses
    // mesures), parts (ses pièces), tools (ses outils), supports (la place de chacun) ou steps (le montage). Sans rien : base et supports.
    const [id, part, edition] = args.trim().split(/\s+/), sheet = figures.sheet(id, labels.lang); // `founders` en plus : avec les pièces Founders
    if (!sheet) return '';
    const say = (x) => esc(typo(labels.lang, x)), rich = (x) => say(x).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    const grid = (heads, rows, cls) => `<div class="table-wrap"><table class="${cls}"><thead><tr>${heads.map((h) => `<th scope="col">${say(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td${i ? ` data-label="${say(heads[i])}"` : ''}>${say(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    if (part === 'parts') return partList(labels, edition === 'founders' ? figures.founders(figures.parts(id)) : figures.parts(id));
    if (part === 'tools') return `<ul class="plist">${figures.tools(labels.lang).map(([pic, label]) => `<li><span class="plist-plain">${pic ? `<span class="pthumb"><img src="/img/parts/${pic}.webp" alt="" width="56" height="56" data-tone="light" loading="lazy"></span>` : ''}<span>${say(label)}</span></span></li>`).join('')}</ul>`;
    if (part === 'brief') return `<div class="table-wrap"><table><tbody>${figures.brief(id, labels.lang).map(([k, v]) => `<tr><th scope="row">${say(k)}</th><td>${say(v)}</td></tr>`).join('')}</tbody></table></div>`;
    if (part === 'steps') {
      const steps = figures.guide(id, labels.lang) || [];
      return `<ol class="fsteps">${steps.map(([title, text, subs]) => `<li><strong>${say(title)}.</strong> ${text.map(rich).join(' ')}${subs && subs.length ? `<ul>${subs.map((x) => `<li>${rich(x)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ol>`;
    }
    const table = sheet.rows.length ? grid(sheet.heads, sheet.rows, stackClass(sheet.heads)) : '';
    if (part === 'supports') return `<div class="pfigure">${table}</div>`;
    return `<div class="pfigure">${sheet.notes.map((n) => `<p>${say(n)}</p>`).join('')}${table}</div>`;
  }
  if (name === 'fit') {
    // Le kit choisi montre aussi ses circuits (data/kit-circuits.json ; noms et mesures : la page layout/circuits), et chaque ligne du tableau dit dans lequel voir la figure.
    // `::fit 21 12 - 24` : le filtre du tableau des figures qui suit. Une valeur par ligne du tableau : la descente qu'il faut avant la
    // figure, en centimètres ; un tiret pour celles qui partent d'un launch. Les hauteurs des kits vont de la crête du lift au point le
    // plus bas de leur voie (data/scenes), moins 4 cm : une figure entre à 9 cm de la table, la descente d'un kit finit à 5. Sans script, rien ne s'affiche et le tableau reste entier.
    const fr = labels.lang === 'fr', kits = [['Starter Kit Lite', 6], ['Starter Kit', 16], ['Legacy Kit', 25], ['Legacy Plus', 37]];
    const needs = args.trim().split(/\s+/).map((v) => (/^\d+$/.test(v) ? v : '')).join(',');
    const read = (page) => fs.readFileSync(path.join(__dirname, '..', 'content', labels.lang, 'layout', `${page}.md`), 'utf8');
    const lines = Object.fromEntries([...read('circuits').matchAll(/^::circuit ([a-z]+) \| (\S+) \| ([^|]+) \| ([^|]+) \|/gm)].map(([, id, slug, title, spec]) => [id, { slug, title: title.trim(), spec: spec.trim() }]));
    const names = Object.fromEntries([...read('elements').matchAll(/^\| \[([^\]]+)\]\(\/layout\/([a-z0-9-]+)\)/gm)].map(([, title, slug]) => [slug, title]));
    const say = (x) => esc(typo(labels.lang, x)), see = {};
    const shown = kits.map(([kit]) => `<div class="pfit-kit" data-kit="${kit}" hidden><p>${say(fr ? `Les circuits avec le lift du ${kit}` : `Layouts with the ${kit} lift`)}</p><ul>${Object.entries(KIT_CIRCUITS[kit]).map(([id, figures]) => {
      const c = lines[id];
      figures.forEach((f) => ((see[kit] ||= {})[f] ||= []).push([c.title, `${labels.prefix}/${c.slug}`]));
      return `<li><a href="${labels.prefix}/${c.slug}"><img src="/img/circuits/${id}-480.webp" alt="" width="960" height="600" loading="lazy" decoding="async"><span><strong>${say(c.title)}</strong><small>${say(figures.map((f) => names[f]).join(', ') || (fr ? 'Virages et bosses' : 'Turns and hills'))}</small></span></a></li>`;
    }).join('')}</ul></div>`).join('');
    return (
      `<div class="pfit" data-see="${esc(JSON.stringify(see))}" data-where="${fr ? 'À voir dans' : 'See it in'}" data-none="${fr ? 'Aucun circuit' : 'No layout'}" data-fit="${needs}" data-one="${fr ? '1 figure passe' : '1 element gets through'}" data-many="${fr ? '# figures passent' : '# elements get through'}" data-all="${fr ? 'Toutes les figures' : 'All the elements'}" data-own="${fr ? 'En plus petit' : 'Smaller'}" hidden>` +
      `<div class="pview-tabs" role="group" aria-label="${fr ? 'Votre kit' : 'Your kit'}"><button type="button" aria-pressed="true">${fr ? 'Toutes' : 'All'}</button>${kits.map(([kit, cm]) => `<button type="button" data-drop="${cm}" aria-pressed="false">${kit}</button>`).join('')}</div>` +
      `<label class="pfit-drop"><span>${fr ? 'Descente disponible' : 'Drop available'}</span><input type="range" min="5" max="45" value="45"><output></output></label><p class="pfit-count" aria-live="polite"></p>${shown}</div>`
    );
  }
  if (name === 'circuit') {
    // `::circuit classic | layout/classic | nom | précision | description` : un circuit à construire, avec sa vue d'ensemble
    // (assets/img/circuits) ou, pour un nom en fig-…, l'image d'une figure (assets/img/assembly). Les lignes qui se suivent forment une grille. La carte entière mène à la page.
    const [file = '', slug = '', title = '', spec = '', text = ''] = args.split('|').map((x) => x.trim());
    const say = (x) => esc(typo(labels.lang, x));
    const shot = file.replace(/^img-/, '');
    const fig = /^(fig|img)-[a-z-]+$/.test(file) && fs.existsSync(path.join(__dirname, '..', 'assets', 'img', 'assembly', `${shot}-840.webp`));
    const pic = fig ? `<img src="/img/assembly/${shot}-840.webp" sizes="(max-width: 640px) 100vw, 362px" alt="" width="840" height="525" loading="lazy" decoding="async">` : `<img src="/img/circuits/${file}-480.webp" srcset="/img/circuits/${file}-480.webp 480w, /img/circuits/${file}-960.webp 960w" sizes="(max-width: 640px) 100vw, 362px" alt="" width="960" height="600" loading="lazy" decoding="async">`;
    if (!fig && (!/^[a-z-]+$/.test(file) || !fs.existsSync(path.join(__dirname, '..', 'assets', 'img', 'circuits', `${file}-960.webp`)))) return '';
    return (
      `<div class="ccard"><a href="${labels.prefix}/${slug}">${pic}` +
      `<span class="ccard-body"><strong>${say(title)}</strong><span class="ccard-spec">${say(spec)}</span><span class="ccard-text">${say(text)}</span></span></a></div>`
    );
  }
  if (name === 'video') {
    // `::video nom` lit assets/video/nom.mp4, nom.jpg comme image d'attente, et sa légende dans data/videos.json.
    // Sans fichier, rien ne s'affiche.
    // Un film tourné dans chaque langue porte son code : nom-fr.mp4, nom-en.mp4.
    const film = args.trim().replace(/[^a-z0-9-]/gi, '');
    const dir = path.join(__dirname, '..', 'assets', 'video');
    const file = film && fs.existsSync(path.join(dir, `${film}-${labels.lang}.mp4`)) ? `${film}-${labels.lang}` : film;
    if (!file || !fs.existsSync(path.join(dir, `${file}.mp4`))) return '';
    const poster = fs.existsSync(path.join(dir, `${file}.jpg`)) ? ` poster="/video/${file}.jpg"` : '';
    const meta = videos()[film];
    const caption = meta
      ? `<strong>${esc(pair(labels, meta.title))}</strong>`
      : '';
    return `<figure class="pvideo${meta && meta.wide ? ' is-wide' : ''}"><video controls playsinline preload="metadata"${poster}${meta ? ` aria-label="${esc(pair(labels, meta.title))}"` : ''}><source src="/video/${file}.mp4" type="video/mp4"></video>${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`;
  }
  if (name === 'build') {
    // `::build compact base` et `::build compact supports` : le montage d'un circuit, vue par vue (src/figures.js, build).
    const [id, part] = args.trim().split(/\s+/), made = figures.build(id, labels.lang);
    const say = (x) => esc(typo(labels.lang, x)), rich = (x) => say(x).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'), view = (n, alt) => directive(`scene`, `${id} ${n} sans | ${alt}`, labels);
    // `::build eight 3 | texte` : une seule vue et ses pièces ; `frein` : la dernière, celle du segment de freinage.
    if (/^(\d+|frein)/.test(part)) { const n = part === 'frein' ? made.last : Number(part); return `${view(n, args.split('|')[1].trim())}${partList(labels, made.view(n))}`; }
    if (part === 'base') return `<p>${made.base.text.map(say).join(' ')}</p>${made.base.views.map((v) => `${v.title ? `<h4>${say(v.title)}</h4>` : ''}${view(v.n, v.alt)}${partList(labels, v.parts)}`).join('')}`;
    return `<p>${say(made.supports.text)}</p>${made.supports.views.map((v) => `<h4>${say(v.title)}</h4>${view(v.n, v.alt)}<ul>${v.lines.map((x) => `<li>${rich(x)}</li>`).join('')}</ul>${partList(labels, v.parts)}`).join('')}`;
  }
  if (name === 'scene') {
    // `::scene lite 3 | légende` : une planche de montage faite en 3D. L'image fixe (assets/img/manual/lite3d/03) s'agrandit
    // au clic comme une planche du manuel ; le bouton, que assets/js/scene.js fait apparaître, la remplace par la scène.
    const [target = '', caption = ''] = args.split('|').map((x) => x.trim());
    // `::scene lite 3 sans | texte` : le texte ne sert que de description, quand la phrase de l'étape dit déjà tout.
    // `::scene lite 1 roule | texte` : la scène démarre seule et le train fait le tour du circuit.
    const [kit = '', n = '', mode = ''] = target.split(/\s+/);
    const quiet = mode === 'sans';
    const run = mode === 'roule';
    const key = `${kit}3d/${n.padStart(2, '0')}`;
    if (!/^[a-z0-9-]+$/.test(kit) || !/^\d+$/.test(n) || !PLATES[key]) return '';
    const fr = labels.lang === 'fr';
    const base = `/img/manual/${key}`;
    const [pw, ph] = PLATES[key];
    const alt = esc(caption);
    return (
      `<figure class="figure plate scene" data-scene="${kit}" data-plate="${Number(n)}" data-src="/scenes/${kit}.json"${run ? ' data-run' : ''}><div class="scene-stage">` +
      `<a href="${base}-1680.webp" data-zoom aria-label="${zoomLabel(labels, alt)}">` +
      `<img src="${base}-840.webp" srcset="${base}-840.webp ${pw / 2}w, ${base}-1680.webp ${pw}w" sizes="(max-width: 700px) 100vw, 640px" ` +
      `alt="${alt}" width="${pw}" height="${ph}" ${run ? '' : 'loading="lazy" '}decoding="async"><span class="plate-zoom">${icon('maximize-2')}</span></a>` +
      `${sceneTools(labels, run, run)}</div>` +
      sceneBar(labels) +
      `${caption && !quiet ? `<figcaption>${esc(typo(labels.lang, caption))}</figcaption>` : ''}</figure>`
    );
  }
  if (name === 'train3d') {
    // `::train3d | légende` : le train monté. `::train3d parts | légende` : sa vue éclatée, avec les repères de l'index.
    // L'image fixe (assets/img/train3d) s'agrandit au clic ; le bouton, que assets/js/train3d.js fait apparaître, la
    // remplace par le train en 3D. La liste cachée donne au script les noms et les quantités de `::kitindex train`.
    const [target = '', caption = ''] = args.split('|').map((x) => x.trim());
    const kind = target === 'parts' ? 'parts' : 'train';
    const base = `/img/train3d/${kind}`;
    if (target && target !== 'parts') return '';
    if (!fs.existsSync(path.join(__dirname, '..', 'assets', 'img', 'train3d', `${kind}-1680.webp`))) return '';
    const say = labels.parts.train3d;
    const alt = esc(caption);
    const tool = (action, name, label) => `<button type="button" data-train3d-do="${action}" aria-label="${esc(label)}" title="${esc(label)}">${icon(name)}</button>`;
    const toggle = (action, off, on) => `<button type="button" class="train3d-btn" data-train3d-do="${action}" data-live data-off="${esc(off)}" data-on="${esc(on)}" aria-pressed="false" hidden><span>${esc(off)}</span></button>`;
    const lines = cat.sets.train.map((r, i) => `<li data-n="${i + 1}" data-qty="${esc(r.qty)}">${esc(catalogue.about(r, labels.lang).label)}</li>`).join('');
    return (
      `<figure class="figure plate train3d" data-train3d="${kind}"><div class="train3d-frame"><div class="train3d-stage">` +
      `<a href="${base}-1680.webp" data-zoom aria-label="${zoomLabel(labels, alt)}">` +
      `<img src="${base}-840.webp" srcset="${base}-840.webp 840w, ${base}-1680.webp 1680w" sizes="(max-width: 700px) 100vw, 640px" ` +
      `alt="${alt}" width="1680" height="945" loading="lazy" decoding="async"><span class="plate-zoom">${icon('maximize-2')}</span></a>` +
      `<div class="train3d-tools" data-live hidden>${tool('in', 'plus', say.zoom_in)}${tool('out', 'minus', say.zoom_out)}${kind === 'train' ? tool('build', 'hammer', labels.lang === 'fr' ? 'Monter pièce par pièce' : 'Build it piece by piece') : ''}` +
      `${tool('reset', 'rotate-ccw', say.reset)}${tool('close', 'image', say.close)}</div>` +
      `<button type="button" class="train3d-btn train3d-back" data-train3d-do="back" hidden>${icon('arrow-left')}<span>${esc(say.back)}</span></button></div>` +
      `<div class="train3d-card" aria-live="polite" hidden></div></div>` +
      `<p class="train3d-bar" hidden><button type="button" class="train3d-btn" data-train3d-open>${icon('rotate-3d')}<span>${esc(say.open)}</span></button>` +
      `${toggle('explode', say.explode, say.assemble)}${toggle('harness', say.raise, say.lower)}` +
      `<span class="train3d-hint" data-live hidden>${esc(typo(labels.lang, say.hint))}</span></p>` +
      `<ol class="train3d-lines" hidden>${lines}</ol>` +
      `${caption ? `<figcaption>${esc(typo(labels.lang, caption))}</figcaption>` : ''}</figure>`
    );
  }
  if (name === 'assembly') {
    // `::assembly joint-aa | légende` : la boucle animée d'un assemblage de base (assets/img/assembly/<id>.webp, faite par
    // data/assemblies/render.mjs). La page part avec l'image fixe de l'assemblage terminé ;
    // docs.js va chercher la boucle quand le lecteur s'en approche. Qui a demandé moins d'animations garde l'image fixe.
    const [id = '', caption = ''] = args.split('|').map((x) => x.trim());
    const dir = path.join(__dirname, '..', 'assets', 'img', 'assembly');
    if (!/^[a-z0-9-]+$/.test(id) || !fs.existsSync(path.join(dir, `${id}.webp`)) || !fs.existsSync(path.join(dir, `${id}-840.webp`))) return '';
    const base = `/img/assembly/${id}`;
    const undo = id === 'take-apart', model = undo ? 'compact' : id; // le démontage : la scène du circuit, rejouée à l'envers
    const solid = fs.existsSync(path.join(__dirname, '..', 'data', 'scenes', `${model}.json`)); // une vue 3D existe : le bouton, et la scène à la place de l'image
    return (
      `<figure class="figure assembly${solid ? ` scene" data-scene="${id}" data-plate="1" data-src="/scenes/${model}.json" data-run="click"${undo ? ' data-undo' : ''}><div class="scene-stage">` : '">'}<picture>` +
      `<source media="(prefers-reduced-motion: reduce)" srcset="${base}-840.webp 840w, ${base}-1680.webp 1680w" sizes="(max-width: 600px) 100vw, 512px">` +
      `<img src="${base}-840.webp" data-reel="${base}.webp" alt="${esc(caption)}" width="840" height="525" loading="lazy" decoding="async"></picture>${loopButton(labels)}${solid ? `${sceneTools(labels, true, id !== 'founders-lift')}</div>${sceneBar(labels)}` : ''}` +
      `${caption ? `<figcaption>${esc(typo(labels.lang, caption))}</figcaption>` : ''}</figure>`
    );
  }
  // `::diagram nom` : schéma légendé, défini dans src/diagrams.js.
  if (name === 'diagram') return diagrams.render(args.trim(), labels.lang);
  return null;
}

/**
 * « Page: [Produit](part:id). » seul sur sa ligne devient un renvoi vers la fiche. Quand la section donne aussi les prix
 * du produit, il les rejoint : le prix, le stock et la fiche se lisent au même endroit.
 */
function sheetLines(source, labels) {
  return source
    .split(/^(?=## )/m)
    .map((section) =>
      section.replace(/^(?:Page(?: of the kit)?|Fiche(?: du kit)?)\s*: \[[^\]]+\]\(part:([\w-]+)\)\.[ \t]*$/gm, (line, id) => {
        if (!labels.cat.byId.has(id)) return line;
        return new RegExp(`^::prices ${id}\\s*$`, 'm').test(section) ? `::moved ${id}` : `::sheet ${id}`;
      })
    )
    .map((section) => {
      const moved = [...section.matchAll(/^::moved (\S+)$/gm)].map((m) => m[1]);
      return moved.reduce((text, id) => text.replace(`::moved ${id}`, '').replace(new RegExp(`^::prices ${id}[ \\t]*$`, 'm'), `::prices ${id} sheet`), section);
    })
    .join('');
}

/** Remplace les lignes `:::type titre` et `:::` par du HTML de bloc. */
function containers(source, labels, env) {
  source = sheetLines(source, labels);
  const out = [];
  const stack = [];
  let inFence = false;
  let parts = null;
  for (const line of source.split(/\r?\n/)) {
    if (/^```/.test(line)) inFence = !inFence;
    if (parts) {
      if (/^:::\s*$/.test(line)) {
        out.push('', partList(labels, parts), '');
        parts = null;
      } else {
        const m = line.trim().match(/^(?:(≈?\s*\d+)\s+)?(\S+)(?:\s+(.*))?$/);
        if (m) parts.push(labels.cat.byId.has(m[2]) ? { qty: m[1], part: m[2], label: m[3] } : { qty: m[1], label: [m[2], m[3]].filter(Boolean).join(' ') });
      }
      continue;
    }
    if (!inFence && /^:::parts\s*$/.test(line)) {
      parts = [];
      continue;
    }
    const single = !inFence && line.match(/^::(\w+)(?:\s+(.*))?$/);
    if (single) {
      const html = directive(single[1], single[2] || '', labels);
      if (html !== null) {
        out.push('', html, '');
        continue;
      }
    }
    const open = !inFence && line.match(/^:::(\w+)\s*(.*)$/);
    if (open) {
      const [, type, rest] = open;
      if (type === 'steps') {
        out.push('', '<div class="steps">', '');
        stack.push('steps');
      } else if (CALLOUTS[type]) {
        const title = rest.trim() || labels[type];
        if (type === 'todo') {
          env.todos = env.todos || [];
          env.todos.push({ title, lines: [] });
        }
        out.push(
          '',
          `<div class="callout callout-${type}"><p class="callout-title">${icon(CALLOUTS[type])}<span>${esc(typo(labels.lang, title))}</span></p>`,
          ''
        );
        stack.push(type);
      } else out.push(line);
      continue;
    }
    if (!inFence && /^:::\s*$/.test(line) && stack.length) {
      stack.pop();
      out.push('', '</div>', '');
      continue;
    }
    if (stack[stack.length - 1] === 'todo') env.todos[env.todos.length - 1].lines.push(line);
    out.push(line);
  }
  return out.join('\n');
}

function renderer(labels) {
  labels = { ...labels, cat: catalogue.load() };
  const md = build(labels);
  return (source) => {
    const env = {};
    const html = md.render(containers(source, labels, env), env).replace(/(?:<div class="ccard">[\s\S]*?<\/a><\/div>\s*)+/g, (run) => `<div class="ccards">${run}</div>\n`);
    return { html, toc: env.toc || [], todos: env.todos || [] };
  };
}

module.exports = { renderer, slugify };
