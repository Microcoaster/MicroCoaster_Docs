'use strict';

/* Contrôle des liens de la documentation. À relancer après chaque modification du contenu :
   npm run check-links

   Le script fait trois choses, dans les deux langues.

   1. Il relit les fichiers de content/ : chaque page du sommaire existe en anglais et en français, chaque
      `part:` désigne une fiche, chaque `manual:` une planche du manifeste, chaque `::kitstep` un chapitre,
      et les deux langues ont la même suite de titres, de planches, de directives et d'encarts.
   2. Il démarre le site sur un port libre et le parcourt comme un visiteur, depuis / et /fr : chaque lien
      interne doit répondre, chaque image (src et srcset) doit exister, chaque ancre doit mener à un titre.
   3. Il vérifie que chaque page publique du sommaire est atteinte depuis le point d'entrée (start/manuals)
      en ne suivant que les liens écrits dans le texte des pages, et que chaque page reçoit au moins un lien
      depuis le texte d'une autre page.

   Il imprime un bilan et sort en code 1 à la première erreur trouvée. Aucune dépendance en plus de celles du site. */

// Le contenu est chargé une fois, comme en production : sans cela chaque requête relit tous les fichiers.
if (!process.env.NODE_ENV) process.env.NODE_ENV = 'production';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const content = require('../src/content');
const figures = require('../src/figures').load();
const catalogue = require('../src/catalogue');

const ENTRY = 'start/manuals';
const LANGS = content.LANGS;
const DEFAULT_LANG = content.DEFAULT_LANG;
const prefixOf = (lang) => (lang === DEFAULT_LANG ? '' : `/${lang}`);

const errors = [];
const fail = (where, what) => errors.push(`${where} : ${what}`);

/* ---------- 1. Les fichiers ---------- */

function checkSources() {
  const cat = catalogue.load();
  const plates = JSON.parse(fs.readFileSync(path.join(root, 'assets', 'img', 'manual', 'manifest.json'), 'utf8'));
  const slugs = content.NAV.flatMap((section) => section.pages);
  const seen = new Set();
  let files = 0;

  /** Ce qui doit être identique d'une langue à l'autre : l'ossature de la page, sans son texte. */
  const shape = (source) => {
    const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
    const out = [];
    let fence = false;
    for (const line of body.split(/\r?\n/)) {
      if (/^```/.test(line)) fence = !fence;
      if (fence) continue;
      const heading = line.match(/^(#{2,3}) /);
      if (heading) out.push(`titre de niveau ${heading[1].length}`);
      const directive = line.match(/^::([a-z]+)\b\s*([^|]*)/);
      // Les libellés d'un `::go` se traduisent, pas ses adresses.
      if (directive && directive[1] === 'go') out.push(`::go ${[...line.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1].replace(/#.*/, '')).join(' ')}`);
      else if (directive && !line.startsWith(':::')) out.push(`::${directive[1]} ${directive[2].trim()}`.trim());
      const callout = line.match(/^:::([a-z]+)/);
      if (callout) out.push(`encart ${callout[1]}`);
      for (const plate of line.matchAll(/\]\((manual:[^)\s]+)\)/g)) out.push(plate[1]);
    }
    return out;
  };

  for (const slug of slugs) {
    if (seen.has(slug)) fail('content/nav.json', `${slug} est inscrite deux fois`);
    seen.add(slug);
    const shapes = {};
    for (const lang of LANGS) {
      const file = path.join(root, 'content', lang, `${slug}.md`);
      const where = `content/${lang}/${slug}.md`;
      if (!fs.existsSync(file)) {
        fail(where, 'le fichier manque');
        continue;
      }
      files += 1;
      const source = fs.readFileSync(file, 'utf8');
      for (const m of source.matchAll(/\]\(part:([^)\s#]+)/g)) if (!cat.byId.has(m[1])) fail(where, `part:${m[1]} ne désigne aucune fiche`);
      for (const m of source.matchAll(/\]\(manual:([^)\s]+)\)/g)) if (!plates[m[1]]) fail(where, `manual:${m[1]} n'est pas dans le manifeste des planches`);
      // Le filtre ::fit suit le tableau ligne à ligne : autant de valeurs que de lignes, et les mêmes centimètres.
      for (const m of source.matchAll(/^::fit[ \t]+(.+?)\r?\n\s*((?:\|.*(?:\r?\n|$))+)/gm)) {
        const needs = m[1].trim().split(/\s+/), rows = m[2].trim().split(/\r?\n/).slice(2).map((r) => r.split('|')[2].trim());
        if (needs.length !== rows.length) fail(where, `::fit donne ${needs.length} valeurs pour ${rows.length} lignes`);
        else rows.forEach((cell, i) => { if (/^\d+ cm$/.test(cell) && cell !== `${needs[i]} cm`) fail(where, `::fit, ligne ${i + 1} : ${needs[i]} au lieu de ${cell}`); });
      }
      if (/^::fit /m.test(source)) for (const [id, figures] of Object.values(require('../data/kit-circuits.json')).flatMap((x) => Object.entries(x))) {
        if (!fs.readFileSync(path.join(path.dirname(file), 'circuits.md'), 'utf8').includes(`::circuit ${id} |`)) fail(where, `kit-circuits.json : ${id} n'est pas dans la page des circuits`);
        for (const f of figures) if (!source.includes(`](/layout/${f}) |`)) fail(where, `kit-circuits.json : ${f} n'est pas dans le tableau`);
      }
      // Un circuit sans liste ::extra se monte avec les seules pièces de son kit : on le recompte.
      for (const m of source.matchAll(/^::figure[ \t]+(\S+)$/gm)) if (figures[m[1]] && figures[m[1]].kit && !source.includes(`::extra ${m[1]}`)) for (const l of require('../src/figures').extra(m[1], cat)) fail(where, `${m[1]} demande ${l.qty} ${l.label || l.part} de plus que son kit`);
      for (const m of source.matchAll(/^::(figure|extra)[ \t]+(\S+)$/gm)) if (!figures[m[2]]) fail(where, `::${m[1]} ${m[2]} n'a pas de fiche dans data/figures.json`);
      for (const m of source.matchAll(/^::kitstep[ \t]+(.+)$/gm)) {
        const args = m[1].trim().split(/\s+/);
        const [kit, n] = args.length > 1 ? args : [null, args[0]];
        const list = ((cat.kits[kit || 'legacy'] || {}).steps) || [];
        if (!list.some((step) => String(step.n) === n)) fail(where, `::kitstep ${m[1].trim()} ne trouve pas son chapitre`);
      }
      shapes[lang] = shape(source);
    }
    const [a, b] = LANGS.map((lang) => shapes[lang]);
    if (a && b) {
      const at = a.findIndex((item, i) => item !== b[i]);
      if (at >= 0 || a.length !== b.length) {
        const i = at >= 0 ? at : Math.min(a.length, b.length);
        fail(`${slug}`, `les deux langues n'ont pas la même ossature, à l'élément ${i + 1} : ${LANGS[0]} « ${a[i] || 'rien'} », ${LANGS[1]} « ${b[i] || 'rien'} »`);
      }
    }
  }

  // Un fichier de content/ hors du sommaire n'existe pas pour le lecteur.
  for (const lang of LANGS) {
    const dir = path.join(root, 'content', lang);
    for (const section of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!section.isDirectory()) continue;
      for (const name of fs.readdirSync(path.join(dir, section.name))) {
        if (!name.endsWith('.md')) continue;
        const slug = `${section.name}/${name.slice(0, -3)}`;
        // `retired:` en tête d'un fichier : page retirée du site, son adresse redirige (src/app.js).
        if (!seen.has(slug) && !/^---\r?\nretired: /.test(fs.readFileSync(path.join(dir, section.name, name), 'utf8'))) fail(`content/${lang}/${slug}.md`, "la page n'est pas inscrite dans content/nav.json");
      }
    }
  }
  return { files, slugs };
}

/* ---------- 2. Le site, parcouru comme un visiteur ---------- */

const decode = (text) => text.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

/** Les adresses citées par une page : liens, images et feuilles de style. */
function extract(html) {
  const links = [];
  const assets = [];
  for (const m of html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)) links.push(decode(m[1]));
  for (const m of html.matchAll(/<(?:img|source|script)\b[^>]*?\ssrc="([^"]*)"/g)) assets.push(decode(m[1]));
  for (const m of html.matchAll(/\sdata-reel="([^"]*)"/g)) assets.push(decode(m[1])); // la boucle animée, chargée par docs.js
  for (const m of html.matchAll(/<link\b[^>]*?\shref="([^"]*)"/g)) assets.push(decode(m[1]));
  for (const m of html.matchAll(/\ssrcset="([^"]*)"/g)) {
    for (const candidate of decode(m[1]).split(',')) {
      const url = candidate.trim().split(/\s+/)[0];
      if (url) assets.push(url);
    }
  }
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => decode(m[1])));
  return { links, assets, ids };
}

async function crawl(base) {
  const pages = new Map(); // adresse sans ancre -> { status, ids, html }
  const assets = new Map(); // adresse -> code de réponse
  const queue = [];
  const anchors = []; // [page d'où part le lien, adresse visée, ancre]
  const count = { links: 0, images: 0, anchors: 0 };

  const isPage = (url) => !/^\/(?:img|css|js|fonts|video)\//.test(url) && !/\.[a-z0-9]{2,5}(?:\?|$)/i.test(url);

  async function visit(url) {
    const res = await fetch(base + url, { redirect: 'manual' });
    const type = res.headers.get('content-type') || '';
    const entry = { status: res.status, ids: new Set(), follow: [] };
    pages.set(url, entry);
    if (res.status >= 300 && res.status < 400) {
      // Une ancienne adresse redirigée : la cible doit exister elle aussi.
      const target = res.headers.get('location') || '';
      await res.arrayBuffer();
      if (target.startsWith('/')) entry.follow.push([target, url]);
      return entry;
    }
    const html = type.includes('text/html') ? await res.text() : (await res.arrayBuffer(), '');
    if (res.status !== 200 || !html) return entry;
    const found = extract(html);
    entry.ids = found.ids;
    // Une adresse à paramètres (filtre du catalogue, recherche) doit répondre, mais ses liens sont ceux de la page sans paramètre.
    const leaf = url.includes('?');
    for (const href of found.links) {
      if (!href || /^(?:https?:|mailto:|tel:)/.test(href)) continue;
      if (href.startsWith('#')) {
        count.links += 1;
        if (href.length > 1) anchors.push([url, url, href.slice(1)]);
        continue;
      }
      if (!href.startsWith('/') || href.startsWith('//')) {
        fail(url, `lien non résolu « ${href} »`);
        continue;
      }
      count.links += 1;
      const [target, anchor] = href.split('#');
      if (isPage(target)) {
        if (anchor) anchors.push([url, target, anchor]);
        if (!leaf || !target.includes('?')) entry.follow.push([target, url]);
      } else if (!assets.has(target)) assets.set(target, { from: url });
    }
    for (const src of found.assets) {
      if (!src || /^(?:https?:|data:)/.test(src)) continue;
      count.images += 1;
      if (!src.startsWith('/')) {
        fail(url, `image non résolue « ${src} »`);
        continue;
      }
      if (!assets.has(src)) assets.set(src, { from: url });
    }
    return entry;
  }

  const from = new Map();
  for (const lang of LANGS) {
    const start = prefixOf(lang) || '/';
    queue.push(start);
    from.set(start, '(départ)');
  }
  while (queue.length) {
    const batch = queue.splice(0, 8);
    const entries = await Promise.all(batch.map((url) => visit(url)));
    for (const entry of entries) {
      for (const [target, origin] of entry.follow) {
        if (from.has(target)) continue;
        from.set(target, origin);
        queue.push(target);
      }
    }
  }
  for (const [url, entry] of pages) {
    if (entry.status >= 400) fail(from.get(url), `lien cassé vers ${url} (réponse ${entry.status})`);
  }
  for (const [origin, target, anchor] of anchors) {
    count.anchors += 1;
    const entry = pages.get(target);
    if (!entry || entry.status !== 200) continue; // déjà signalé comme lien cassé
    let id = anchor;
    try {
      id = decodeURIComponent(anchor);
    } catch (e) {
      /* ancre laissée telle quelle */
    }
    if (!entry.ids.has(id)) fail(origin, `ancre inconnue ${target}#${anchor}`);
  }
  const list = [...assets.keys()];
  while (list.length) {
    await Promise.all(
      list.splice(0, 16).map(async (url) => {
        const res = await fetch(base + url, { method: 'HEAD' });
        if (res.status !== 200) fail(assets.get(url).from, `fichier manquant ${url} (réponse ${res.status})`);
      })
    );
  }
  return { pages, assets: assets.size, count };
}

/* ---------- 3. Le point d'entrée et les liens du texte ---------- */

function checkReach(site) {
  let reached = 0;
  for (const lang of LANGS) {
    const prefix = prefixOf(lang);
    const pages = site[lang].pages;
    const open = [...pages.values()].filter((page) => !page.team);
    const out = new Map();
    const incoming = new Map(open.map((page) => [page.slug, 0]));
    for (const page of open) {
      const targets = new Set();
      for (const m of (page.publicHtml || page.html).matchAll(/<a\b[^>]*?\shref="([^"#]*)(?:#[^"]*)?"/g)) {
        const href = m[1];
        if (!href.startsWith(`${prefix}/`)) continue;
        const slug = href.slice(prefix.length + 1).split('?')[0];
        if (slug !== page.slug && incoming.has(slug)) targets.add(slug);
      }
      out.set(page.slug, targets);
      for (const slug of targets) incoming.set(slug, incoming.get(slug) + 1);
    }
    if (!incoming.has(ENTRY)) {
      fail(`${lang}/${ENTRY}`, "le point d'entrée n'existe pas");
      continue;
    }
    const seen = new Set([ENTRY]);
    const todo = [ENTRY];
    while (todo.length) for (const next of out.get(todo.pop())) if (!seen.has(next)) (seen.add(next), todo.push(next));
    reached += seen.size;
    for (const page of open) {
      if (!seen.has(page.slug)) fail(`${lang}/${page.slug}`, `la page n'est pas atteinte depuis ${ENTRY} par les liens du texte`);
      if (page.slug !== ENTRY && !incoming.get(page.slug)) fail(`${lang}/${page.slug}`, "aucune autre page n'y mène par un lien dans son texte");
    }
  }
  return reached;
}

/* ---------- Bilan ---------- */

async function main() {
  const { files, slugs } = checkSources();

  const strings = {};
  for (const lang of LANGS) strings[lang] = JSON.parse(fs.readFileSync(path.join(root, 'locales', `${lang}.json`), 'utf8'));
  const site = content.load(strings);
  const reached = checkReach(site);

  // Les avertissements de démarrage du site (adresse publique, mot de passe d'équipe) ne concernent pas ce contrôle.
  const warn = console.warn;
  console.warn = () => {};
  const app = require('../src/app.js').create();
  console.warn = warn;
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  let result;
  try {
    result = await crawl(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.close();
  }

  // Chaque page publique du sommaire doit avoir été trouvée par le parcours, dans chaque langue.
  let open = 0;
  for (const lang of LANGS) {
    for (const page of site[lang].pages.values()) {
      if (page.team) continue;
      open += 1;
      if (!result.pages.has(`${prefixOf(lang)}/${page.slug}`)) fail(`${lang}/${page.slug}`, `la page n'est pas atteinte depuis ${prefixOf(lang) || '/'}`);
    }
  }

  const unique = [...new Set(errors)];
  console.log('Contrôle des liens');
  console.log(`  fichiers de contenu relus      ${files} (${slugs.length} pages au sommaire, ${LANGS.join(' et ')})`);
  console.log(`  pages publiques du sommaire    ${open}, dont ${reached} atteintes depuis ${ENTRY} par les liens du texte`);
  console.log(`  adresses visitées              ${result.pages.size}`);
  console.log(`  liens internes vérifiés        ${result.count.links}`);
  console.log(`  ancres vérifiées               ${result.count.anchors}`);
  console.log(`  images et fichiers vérifiés    ${result.count.images} citations, ${result.assets} fichiers distincts`);
  console.log(`  erreurs                        ${unique.length}`);
  if (unique.length) {
    console.log('');
    for (const line of unique.sort()) console.log(`  - ${line}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
