'use strict';

/* Garde-fous du contenu : chaque page existe dans les deux langues, chaque lien
   interne mène à une page et à un titre qui existent, chaque planche et chaque
   photo citée est sur le disque, et les deux langues ont la même ossature. */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const content = require('../src/content');

const root = path.join(__dirname, '..');
const strings = { en: require('../locales/en.json'), fr: require('../locales/fr.json') };
const site = content.load(strings);
const slugs = content.NAV.flatMap((section) => section.pages);
const catalogue = require('../src/catalogue');
const cat = catalogue.load();
const PART_ANCHORS = ['timeline', 'role', 'place', 'price', 'history', 'specs', 'includes', 'steps', 'used-in', 'twin', 'sources'];

test('chaque page existe en anglais et en français', () => {
  for (const lang of content.LANGS) {
    for (const slug of slugs) {
      assert.ok(fs.existsSync(path.join(root, 'content', lang, `${slug}.md`)), `${lang}/${slug}.md manque`);
    }
  }
});

test('les liens internes et leurs ancres existent', () => {
  const broken = [];
  for (const lang of content.LANGS) {
    const prefix = lang === content.DEFAULT_LANG ? '' : `/${lang}`;
    for (const [slug, page] of site[lang].pages) {
      for (const match of page.html.matchAll(/<a [^>]*href="([^"]+)"/g)) {
        const href = match[1];
        if (/^(https?:|mailto:)/.test(href)) continue;
        if (href.startsWith('/img/')) continue;
        const [target, anchor] = href.split('#');
        let dest = page;
        if (target) {
          if (prefix && !target.startsWith(`${prefix}/`)) { broken.push(`${lang}/${slug} : ${href} (sans préfixe de langue)`); continue; }
          // Le catalogue : l'index, ou une fiche et ses ancres fixes.
          const local = target.slice(prefix.length + 1).split('?')[0];
          if (local === 'parts') continue;
          if (local.startsWith('parts/')) {
            const item = cat.byId.get(local.slice(6));
            if (!item) broken.push(`${lang}/${slug} : ${href} (fiche inconnue)`);
            else if (anchor && !PART_ANCHORS.includes(anchor) && !/^step-\d+$/.test(anchor)) broken.push(`${lang}/${slug} : ${href} (ancre de fiche inconnue)`);
            continue;
          }
          dest = site[lang].pages.get(target.slice(prefix.length + 1));
          if (!dest) { broken.push(`${lang}/${slug} : ${href} (page inconnue)`); continue; }
        }
        if (anchor && !dest.toc.some((entry) => entry.id === anchor)) broken.push(`${lang}/${slug} : ${href} (ancre inconnue)`);
      }
    }
  }
  assert.deepStrictEqual(broken, []);
});

test('les images citées sont sur le disque', () => {
  const missing = [];
  for (const lang of content.LANGS) {
    for (const [slug, page] of site[lang].pages) {
      for (const match of page.html.matchAll(/(?:src|href)="(\/img\/[^"]+)"/g)) {
        if (!fs.existsSync(path.join(root, 'assets', match[1]))) missing.push(`${lang}/${slug} : ${match[1]}`);
      }
      assert.ok(!/(src|href)="(photo|manual|forum):/.test(page.html), `${lang}/${slug} : lien spécial non résolu`);
      assert.ok(!page.html.includes(':::'), `${lang}/${slug} : encart mal fermé`);
    }
  }
  assert.deepStrictEqual(missing, []);
});

test('les deux langues ont la même ossature', () => {
  const count = (html, re) => (html.match(re) || []).length;
  const diff = [];
  for (const slug of slugs) {
    const en = site.en.pages.get(slug);
    const fr = site.fr.pages.get(slug);
    const shape = (page) => [
      page.toc.length,
      page.todos.length,
      count(page.html, /<tr>/g),
      count(page.html, /<img /g),
      count(page.html, /<pre/g),
      count(page.html, /class="callout/g),
    ].join('/');
    if (shape(en) !== shape(fr)) diff.push(`${slug} : en ${shape(en)}, fr ${shape(fr)} (titres/à compléter/lignes de tableau/images/blocs de code/encarts)`);
  }
  assert.deepStrictEqual(diff, []);
});

/* ---------- Catalogue des pièces ---------- */

test('catalogue : chaque produit du relevé de la boutique a sa fiche, et les totaux concordent', () => {
  const shop = JSON.parse(fs.readFileSync(path.join(root, 'data', 'shop-snapshot-2026-12-27.json'), 'utf8'));
  const handles = new Set(cat.items.map((i) => i.handle).filter(Boolean));
  const orphans = shop.products.map((p) => p.handle).filter((h) => !handles.has(h));
  assert.deepStrictEqual(orphans, [], 'produits de la boutique sans fiche');
  const inCollection = (name) => cat.items.filter((i) => (i.collections || []).includes(name)).length;
  for (const name of ['founders-edition-parts-collection', 'legacy-series-spare-parts', 'legacy-series-expansions']) {
    assert.strictEqual(inCollection(name), shop.collections[name].handles.length, `total de la collection ${name}`);
  }
});

test('catalogue : chaque fiche a une image vérifiée sur le disque, un rôle dans les deux langues et des références valides', () => {
  const problems = [];
  for (const item of cat.items) {
    if (!item.images.length && !(item.noImage && item.noImage.en && item.noImage.fr)) problems.push(`${item.id} : sans image, et sans explication`);
    for (const image of item.images) {
      for (const small of [true, false]) {
        if (!fs.existsSync(path.join(root, 'assets', catalogue.src(image, small)))) problems.push(`${item.id} : ${catalogue.src(image, small)} manque`);
      }
    }
    for (const key of ['role', 'place']) {
      if (!item[key] || !item[key].en || !item[key].fr) problems.push(`${item.id} : ${key} manquant`);
    }
    if (!['shop', 'manual', 'shape', 'unknown'].includes(item.basis)) problems.push(`${item.id} : origine du texte non précisée`);
    for (const line of item.includes || []) if (line.part && !cat.byId.has(line.part)) problems.push(`${item.id} : contient ${line.part}, inconnue`);
    if (item.twin && !cat.byId.has(item.twin)) problems.push(`${item.id} : jumelle ${item.twin} inconnue`);
    for (const v of item.variants || []) if (typeof v.price !== 'number' || !(v.price > 0)) problems.push(`${item.id} : prix invalide`);
  }
  for (const step of cat.legacyKitSteps) for (const line of step.parts) if (line.part && !cat.byId.has(line.part)) problems.push(`étape ${step.n} : ${line.part} inconnue`);
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(cat.meta.priced) && cat.meta.currency === 'EUR', 'date de relevé et devise');
  assert.deepStrictEqual(problems, []);
});

test('catalogue : l\'index et chaque fiche répondent dans les deux langues', async () => {
  const app = require('../src/app').create();
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const bad = [];
    for (const prefix of ['', '/fr']) {
      for (const url of [`${prefix}/parts`, `${prefix}/parts?edition=founders&type=joint`, ...cat.items.map((i) => `${prefix}/parts/${i.id}`)]) {
        const res = await fetch(base + url);
        const html = await res.text();
        if (res.status !== 200) bad.push(`${url} : ${res.status}`);
        for (const m of html.matchAll(/(?:src|href)="(\/img\/[^"?]+)/g)) if (!fs.existsSync(path.join(root, 'assets', m[1]))) bad.push(`${url} : ${m[1]} manque`);
      }
    }
    assert.deepStrictEqual(bad, []);
  } finally {
    server.close();
  }
});

test('chaque galerie cite une fiche et des images qui existent', () => {
  // `::gallery id 1,3` choisit les images par leur rang dans la fiche : un rang sans image disparaîtrait de la page sans rien dire.
  const problems = [];
  for (const lang of content.LANGS) {
    for (const slug of slugs) {
      const source = fs.readFileSync(path.join(root, 'content', lang, `${slug}.md`), 'utf8');
      for (const match of source.matchAll(/^::gallery\s+(\S+)[ \t]*([\d,]*)/gm)) {
        const item = cat.byId.get(match[1]);
        if (!item) problems.push(`${lang}/${slug} : fiche ${match[1]} inconnue`);
        else for (const n of match[2].split(',').filter(Boolean).map(Number)) if (!item.images[n - 1]) problems.push(`${lang}/${slug} : ${match[1]} n'a pas d'image ${n}`);
      }
    }
  }
  assert.deepStrictEqual(problems, []);
});

test('catalogue : le total écrit des étapes du Legacy Kit est la somme des étapes', () => {
  if (!('legacyKitStepTotal' in cat)) return;
  const sum = cat.legacyKitSteps.reduce((total, step) => total + step.parts.reduce((n, line) => n + (Number(line.qty) || 0), 0), 0);
  assert.strictEqual(cat.legacyKitStepTotal, sum);
});
