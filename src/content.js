'use strict';

const fs = require('fs');
const path = require('path');
const { typo } = require('./typo');
const { renderer } = require('./markdown');
const { esc } = require('./view');
const catalogue = require('./catalogue');

const root = path.join(__dirname, '..');
const contentDir = path.join(root, 'content');

const LANGS = ['en', 'fr'];
const FORUM_URL = (process.env.FORUM_URL || 'https://forum.microcoaster.dev').replace(/\/+$/, '');
const DEFAULT_LANG = 'en';

/* Plan du site : les sections de la colonne de gauche, dans l'ordre.
   Le titre de chaque page vient de son en-tête, dans sa langue. */
const NAV = require(path.join(contentDir, 'nav.json'));

/** En-tête `--- clé: valeur ---` en tête de fichier. */
function frontmatter(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  const meta = {};
  if (!match) return { meta, body: source };
  for (const line of match[1].split(/\r?\n/)) {
    const pair = line.match(/^([\w-]+):\s*(.*)$/);
    if (pair) meta[pair[1]] = pair[2].trim();
  }
  return { meta, body: source.slice(match[0].length) };
}

/** Texte lisible d'un morceau de page. Les cellules, les puces et les légendes sont séparées par un point médian. */
const plain = (html) =>
  html
    .replace(/<div class="code-bar">[\s\S]*?<\/div>/g, ' ')
    // La coloration du code ne sépare pas des mots : ses balises partent sans laisser d'espace.
    .replace(/<span class="tk-[a-z]+">([\s\S]*?)<\/span>/g, '$1')
    // Les cartes de pièces ont chacune leur entrée dans l'index : leur nom, leur prix et leur stock n'y sont pas répétés.
    .replace(/<div class="pgrid[^"]*">[\s\S]*?<\/div>/g, ' ')
    // L'aide et les boutons d'une vue 3D ou d'une animation ne sont pas du texte de la page.
    .replace(/<p class="scene-bar"[\s\S]*?<\/p>/g, ' ')
    .replace(/<button\b[\s\S]*?<\/button>/g, ' ')
    .replace(/(<p class="callout-title">[\s\S]*?)<\/p>/g, '$1 · ')
    .replace(/<\/(?:td|th|li|figcaption|dt|dd|h3)>/g, ' · ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[^\S\u00a0]+/g, ' ') // l'espace insécable posée par typo.js reste
    .split(/ ?· ?/)
    // Une cellule vide, ou la même valeur répétée d'une case à l'autre, n'apprend rien.
    .filter((cell, i, all) => cell && cell !== all[i - 1])
    .join(' · ')
    .replace(/([.!?:;,]) · /g, '$1 ')
    .replace(/ +([,.])(?=\s|$)/g, '$1')
    .trim();

/** Un paragraphe qui finit par deux-points annonce sa liste : elle se range plus près de lui (docs.css, .prose > p.lead). */
const leads = (html) =>
  html.replace(/<p>((?:(?!<\/p>)[\s\S])*)<\/p>(?=\s*<[uo]l>)/g, (all, inner) => (/:\s*$/.test(inner.replace(/<[^>]+>/g, '')) ? `<p class="lead">${inner}</p>` : all));

function load(strings) {
  const site = {};
  for (const lang of LANGS) {
    const render = renderer({ ...strings[lang].md, lang, parts: strings[lang].parts, prefix: lang === DEFAULT_LANG ? '' : `/${lang}`, forum: FORUM_URL });
    const pages = new Map();
    const order = [];
    for (const section of NAV) {
      for (const slug of section.pages) {
        let file = path.join(contentDir, lang, `${slug}.md`);
        let fallback = false;
        if (!fs.existsSync(file)) {
          file = path.join(contentDir, DEFAULT_LANG, `${slug}.md`);
          fallback = true;
        }
        if (!fs.existsSync(file)) continue;
        const { meta, body } = frontmatter(fs.readFileSync(file, 'utf8'));
        const { html: rendered, toc, todos } = render(body);
        const html = leads(rendered);
        // Trois tableaux ou plus sous le même en-tête : leurs colonnes tombent aux mêmes endroits (docs.css, .prose-even).
        const heads = [...html.matchAll(/<thead>[\s\S]*?<\/thead>/g)].map((m) => m[0]);
        const even = heads.length > 2 && heads.every((h) => h === heads[0]);
        pages.set(slug, {
          slug,
          lang,
          fallback,
          section: section.id,
          sub: (section.sub || []).includes(slug), // une sous-page : en retrait sous la page qui la précède dans le menu
          title: typo(lang, meta.title || slug),
          nav: typo(lang, meta.nav || meta.title || slug),
          description: typo(lang, meta.description || ''),
          forum: meta.forum || 'entraide',
          status: meta.status || '',
          photo: meta.photo || '',
          thumb: meta.thumb || '', // l'image des cartes précédent et suivant, à défaut de la photo
          // Page interne : sa rubrique l'est (nav.json, "team" : toute la rubrique, ou la liste de ses pages), ou son en-tête le dit (access: team).
          team: section.team === true || [].concat(section.team || []).includes(slug) || meta.access === 'team',
          next: meta.next || '', // la page « Suivant », quand l'ordre du menu n'est pas celui du lecteur
          prev: meta.prev || '',
          updated: meta.updated || '',
          html,
          even,
          toc: meta.toc ? toc.filter((h) => h.level <= Number(meta.toc)) : toc, // `toc: 2` : les titres de niveau 3 restent hors du sommaire
          todos,
        });
        order.push(slug);
      }
    }

    // Index de recherche : une entrée par page, puis une par section de niveau 2.
    const index = [];
    for (const page of pages.values()) {
      const prefix = lang === DEFAULT_LANG ? '' : `/${lang}`;
      const url = `${prefix}/${page.slug}`;
      const { title: titles, icon } = NAV.find((s) => s.id === page.section);
      const sectionTitle = titles[lang];
      // Les listes de pièces repliées ne disent rien dans un extrait : elles restent hors de l'index.
      const parts = page.html.replace(/<details class="pfold"[\s\S]*?<\/details>/g, ' ').split(/(?=<h2 id=")/);
      index.push({ url, team: page.team, title: page.title, section: sectionTitle, icon, heading: '', text: `${page.description} ${plain(parts[0])}` });
      for (const part of parts.slice(1)) {
        const head = part.match(/^<h2 id="([^"]+)">([\s\S]*?)<\/h2>/);
        if (!head) continue;
        index.push({ url: `${url}#${head[1]}`, team: page.team, title: page.title, section: sectionTitle, icon, heading: plain(head[2]), text: plain(part.slice(head[0].length)), heads: [...part.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => plain(m[1])).join(' · ') });
      }
    }
    // Le catalogue : une entrée par fiche de pièce.
    const cat = catalogue.load();
    const pre = lang === DEFAULT_LANG ? '' : `/${lang}`;
    for (const item of cat.items) {
      const cover = catalogue.cover(item);
      index.push({
        url: `${pre}/parts/${item.id}`,
        title: catalogue.title(item, lang),
        section: strings[lang].parts.nav,
        // Deux éditions ont des pièces du même nom : l'édition suit le nom, sauf s'il la porte déjà.
        edition: item.name.includes(strings[lang].parts[item.edition]) ? '' : strings[lang].parts[item.edition],
        icon: 'shapes',
        thumb: cover && !cover.placeholder ? catalogue.src(cover, true) : '',
        tone: cover ? cover.tone : 'photo',
        heading: '',
        // Un emplacement inconnu n'apprend rien dans un extrait : la fiche le dit déjà.
        text: [item.role, item.place].filter((pair) => pair && pair.en !== 'Not documented.').map((pair) => typo(lang, pair[lang])).join(' '),
        // Cherché, mais pas montré dans l'extrait.
        extra: [cat.types[item.type][lang], item.alias, item.shopTitle].filter(Boolean).join(' '),
      });
    }
    // Une page publique ne mène pas vers une page interne : pour le public, le lien redevient du texte.
    for (const page of pages.values()) {
      if (page.team) continue;
      page.publicHtml = page.html.replace(/<a\b[^>]*\shref="([^"#]*)(#[^"]*)?"[^>]*>([\s\S]*?)<\/a>/g, (all, href, hash, text) => {
        const target = pages.get(href.startsWith(`${pre}/`) ? href.slice(pre.length + 1) : '');
        return target && target.team ? text : all;
      });
    }
    site[lang] = { pages, order, index };
  }
  return site;
}

const fold = (text) =>
  String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Le texte échappé, de `from` à `to`, avec les mots cherchés entourés de <mark>. Une marque va jusqu'à la fin du mot : « joints » en entier. `tail` dit où elle s'arrête. */
function highlight(source, words, from = 0, to = source.length, limit = Infinity, tail = /^[\p{L}\p{N}]*/u) {
  const folded = fold(source);
  // Les positions ne se correspondent que si le repli n'a pas changé la longueur du texte.
  if (folded.length !== source.length) return esc(source.slice(from, to));
  let html = '';
  let marked = 0;
  let at = from;
  while (at < to && marked < limit) {
    const next = words.map((w) => ({ w, n: folded.indexOf(w, at) })).filter((x) => x.n >= 0 && x.n + x.w.length <= to).sort((a, b) => a.n - b.n || b.w.length - a.w.length)[0];
    if (!next) break;
    const end = next.n + next.w.length;
    const stop = Math.min(to, end + source.slice(end).match(tail)[0].length);
    html += `${esc(source.slice(at, next.n))}<mark>${esc(source.slice(next.n, stop))}</mark>`;
    at = stop;
    marked += 1;
  }
  return html + esc(source.slice(at, to));
}

/** Extrait autour du premier mot trouvé, coupé entre deux mots. Il part du début du texte si le titre répond déjà à la
    recherche, sinon du début de la phrase quand elle est assez proche. */
function excerpt(source, words, titled, size = 180) {
  const folded = fold(source);
  const hits = folded.length === source.length ? words.map((w) => folded.indexOf(w)).filter((n) => n >= 0) : [];
  const first = titled || !hits.length ? 0 : Math.min(...hits);
  let from = 0;
  let cut = false;
  if (first > 60) {
    const before = source.slice(0, first);
    const start = Math.max(...['. ', '! ', '? ', ' · '].map((s) => (before.includes(s) ? before.lastIndexOf(s) + s.length : 0)));
    if (start && first - start < 90) from = start;
    else {
      from = source.indexOf(' ', first - 60) + 1;
      cut = true;
    }
  }
  let to = Math.min(source.length, from + size);
  if (to < source.length) to = Math.max(from, source.lastIndexOf(' ', to));
  const open = (end) => (end < source.length && !/[.!?]$/.test(source.slice(from, end)) ? ' …' : '');
  // Trois mots marqués suffisent à situer l'extrait ; au-delà, on ne lit plus que les marques.
  // Une référence est marquée entière : « Joint-A ».
  const part = (a, b) => highlight(source, words, a, b, 3, /^[\p{L}\p{N}]*(?:-[\p{L}\p{N}]+)*/u).replace(/ · /g, ' <i class="sep">·</i> ');
  const lead = cut ? '… ' : '';
  // Sur téléphone, l'extrait s'arrête plus tôt : à la fin d'une phrase si possible, sinon entre deux mots (docs.css, .results-rest).
  const near = source.slice(from, from + 112);
  const stop = near.search(/(?<!\d)[.!?] (?!.*(?<!\d)[.!?] )/) + 1;
  const mid = from + (stop > 55 ? stop : near.lastIndexOf(' '));
  if (to - mid < 20 || mid <= from) return lead + part(from, to) + open(to);
  return `${lead}${part(from, mid)}<span class="results-rest" data-open="${open(mid)}"><span>${part(mid, to)}${open(to)}</span></span>`;
}

/* Une lettre seule n'a de sens qu'avec le nom de sa pièce. */
const REF = /\b(joint|support|platform|feet|track|tube|crosstie|lift-segment|segment)[\s-]+([a-f])\b/g;
/* Des mots de tous les jours, et celui que le site emploie. */
const SAME = { batterie: 'accu', batteries: 'accu', pile: 'accu', piles: 'accu', battery: 'cell', notice: 'manuel', notices: 'manuel', instructions: 'manual' };

/** Recherche côté serveur (page /search, pour qui n'a pas JavaScript). `total` compte tout, `hits` s'arrête à la limite. */
function search(index, query, limit = 50) {
  // « joint d », « Joint-D » : une référence se cherche entière, pas mot par mot.
  const refs = [];
  const rest = fold(query).replace(REF, (all, name, letter) => (refs.push(`${name}-${letter}`), ' '));
  const words = [...refs, ...rest.split(/[^a-z0-9]+/).filter((w) => w.length > 1).map((w) => SAME[w] || w)];
  const whole = fold(query).replace(/[^a-z0-9]+/g, ' ').trim();
  const has = (text, w) => (refs.includes(w) ? new RegExp(`${w}(?![a-z0-9])`).test(text) : text.includes(w));
  if (!words.length) return { total: 0, hits: [] };
  const hits = [];
  for (const entry of index) {
    const title = fold(`${entry.title} ${entry.heading}`);
    const text = fold(`${entry.text} ${entry.extra || ''}`);
    const heads = fold(entry.heads || '');
    let score = 0;
    for (const w of words) {
      const inTitle = has(title, w);
      const inText = has(text, w) || has(heads, w);
      if (!inTitle && !inText) {
        score = 0;
        break;
      }
      score += (inTitle ? 6 : 0) + (inText ? 1 : 0) + (entry.heading ? 0 : 1);
    }
    // La phrase exacte d'abord : dans un titre, puis dans un sous-titre.
    if (score > 0 && whole.length > 3) {
      const flat = (x) => x.replace(/[^a-z0-9]+/g, ' ').trim();
      if (flat(fold(entry.title)) === whole) score += 40;
      else if (flat(title).includes(whole)) score += 20;
      else if (flat(heads).includes(whole)) score += 15;
    }
    if (score > 0) hits.push({ entry, score });
  }
  hits.sort((a, b) => b.score - a.score);
  const shown = ({ entry }) => {
    const title = fold(`${entry.title} ${entry.heading}`);
    return {
      ...entry,
      titleHtml: highlight(entry.title, words),
      headingHtml: highlight(entry.heading, words),
      excerpt: excerpt(entry.text, words, words.every((w) => title.includes(w))),
    };
  };
  return { total: hits.length, hits: hits.slice(0, limit).map(shown) };
}

module.exports = { load, search, NAV, LANGS, DEFAULT_LANG };
