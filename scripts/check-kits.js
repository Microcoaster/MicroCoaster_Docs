'use strict';

/* Contrôle des kits : `npm run check-kits`.
   Une seule source de quantités par kit (data/kits/<kit>.json, lots communs dans data/sets). Ce script vérifie que
   tout ce que le site affiche en découle sans contradiction :
   1. chaque pièce d'une étape existe au catalogue ;
   2. l'index du kit (::kitindex) additionne exactement les étapes, et son total est la somme des étapes hors extension ;
   3. la page du kit, en anglais et en français, a un titre « ## N. Titre » par étape, une grille ::kitstep par étape
      qui a des pièces, aucune grille pour une étape inconnue, et l'index ::kitindex ;
   4. aucune page n'écrit un tableau markdown de pièces à la main ;
   5. chaque scène 3D (data/scenes/<kit>.json) pose, à chaque étape, exactement les pièces de la liste de cette étape :
      un repère dessiné qui n'est pas dans la liste, ou l'inverse, est une erreur. */

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const catalogue = require('../src/catalogue');

const cat = catalogue.load();
const errors = [];
const fail = (where, what) => errors.push(`${where} : ${what}`);
const sum = (lines) => lines.reduce((n, l) => n + (Number(l.qty) || 0), 0);
const keyOf = (l) => `${l.part || ''}|${l.label || ''}`;
const rowKey = (l) => `${keyOf(l)}|${l.set === 'train' ? 'train' : ''}`;

function bag(lines) {
  const out = new Map();
  for (const l of lines) out.set(keyOf(l), (out.get(keyOf(l)) || 0) + (Number(l.qty) || 1));
  return out;
}

const report = [];
for (const kit of Object.values(cat.kits)) {
  const base = kit.steps.filter((s) => !s.extension);

  // 1. Pièces connues, quantités entières.
  for (const step of kit.steps) {
    for (const line of step.parts) {
      if (line.part && !cat.byId.has(line.part)) fail(`${kit.id}, étape ${step.n}`, `pièce inconnue ${line.part}`);
      if (!line.part && !line.label) fail(`${kit.id}, étape ${step.n}`, 'ligne sans pièce ni nom');
      if (!Number.isInteger(line.qty) || line.qty < 1) fail(`${kit.id}, étape ${step.n}`, `quantité invalide pour ${keyOf(line)}`);
    }
    const seen = new Set();
    for (const line of step.parts) {
      if (seen.has(keyOf(line))) fail(`${kit.id}, étape ${step.n}`, `ligne en double : ${keyOf(line)}`);
      seen.add(keyOf(line));
    }
  }

  // 2. Index = somme des étapes.
  const index = cat.kitIndex(kit);
  const total = cat.kitTotal(kit);
  if (sum(index) !== sum(base.flatMap((s) => s.parts))) fail(kit.id, "l'index n'additionne pas les étapes");
  if (sum(index) !== total) fail(kit.id, `total ${total} différent de l'index ${sum(index)}`);
  for (const row of index) {
    const expected = base.reduce((n, s) => n + sum(s.parts.filter((l) => rowKey(l) === rowKey(row))), 0);
    if (row.qty !== expected) fail(kit.id, `index : ${keyOf(row)} vaut ${row.qty}, les étapes donnent ${expected}`);
  }

  // 3. La page du kit, dans les deux langues.
  for (const lang of ['en', 'fr']) {
    const file = path.join(root, 'content', lang, `${kit.page}.md`);
    if (!fs.existsSync(file)) {
      fail(kit.id, `page absente : content/${lang}/${kit.page}.md`);
      continue;
    }
    const text = fs.readFileSync(file, 'utf8');
    const where = `content/${lang}/${kit.page}.md`;
    const shown = [...text.matchAll(/^::kitstep\s+(?:([a-z-]+)\s+)?(\S+)\s*$/gm)].filter((m) => (m[1] || 'legacy') === kit.id).map((m) => m[2]);
    // `::kitstep lite 1 4` : les pièces de la vue 4 seulement. Les vues d'une étape doivent alors poser toutes ses pièces.
    const byView = [...text.matchAll(/^::kitstep\s+([a-z-]+)\s+(\S+)\s+(\d+)\s*$/gm)].filter((m) => m[1] === kit.id);
    const sceneOf = path.join(root, 'data', 'scenes', `${kit.id}.json`);
    if (byView.length && fs.existsSync(sceneOf)) {
      const scene = JSON.parse(fs.readFileSync(sceneOf, 'utf8'));
      for (const n of new Set(byView.map((m) => m[2]))) {
        const listed = byView.filter((m) => m[2] === n).map((m) => Number(m[3])).sort((a, b) => a - b);
        const drawn = [...new Set((scene.steps.find((st) => String(st.n) === n) || { parts: [] }).parts.filter((p) => p.part).map((p) => p.plate))].sort((a, b) => a - b);
        if (String(listed) !== String(drawn)) fail(where, `étape ${n} : grilles des vues ${listed}, la scène pose des pièces aux vues ${drawn}`);
        else shown.push(n);
      }
      // Une vue peut céder sa place à l'animation du même geste : celle-ci doit alors être sur la page.
      const animated = { legacy: { 34: 'glue-brake', 36: 'walk-set', 41: 'glue-lift', 42: 'walk-lift', 43: 'walk-lift', 44: 'walk-lift' } }[kit.id] || {};
      for (const plate of scene.plates) {
        const loop = animated[plate.n];
        if (!new RegExp(loop ? `^::assembly\\s+${loop}\\s` : `^::scene\\s+${kit.id}\\s+${plate.n}\\s`, 'm').test(text)) fail(where, loop ? `animation ${loop} absente de la page` : `vue 3D ${plate.n} absente de la page`);
      }
    }
    for (const step of kit.steps) {
      const has = shown.includes(String(step.n));
      if (step.include === 'train') {
        if (has) fail(where, `grille ::kitstep ${step.n} : le train se montre sur sa page, /legacy/train`);
        continue;
      }
      if (step.parts.length && !has && text.includes(`::figure fig-${kit.id} parts`)) { // une figure : sa liste vient de data/figures.json, et les deux doivent dire la même chose
        const sum = (list) => list.reduce((n, l) => n + Number(l.qty), 0), figure = require('../src/figures').parts(`fig-${kit.id}`);
        if (sum(figure) !== sum(step.parts)) fail(where, `${sum(figure)} pièces dans data/figures.json, ${sum(step.parts)} dans data/kits/${kit.id}.json`);
        continue;
      }
      if (step.parts.length && !has) fail(where, `pas de grille ::kitstep pour l'étape ${step.n}`);
      if (!step.parts.length && has) fail(where, `grille ::kitstep pour l'étape ${step.n}, qui n'a pas de pièce`);
      if (kit.item && !new RegExp(`^##+ .*${String(step.title[lang]).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'm').test(text)) {
        fail(where, `pas de titre « ${step.n}. ${step.title[lang]} »`);
      }
    }
    for (const n of shown) if (!kit.steps.some((s) => String(s.n) === n)) fail(where, `::kitstep ${n} : étape inconnue`);
    if (kit.item && kit.steps.length && !new RegExp(`^::kitindex\\s+${kit.id}\\s*$`, 'm').test(text)) fail(where, "pas d'index ::kitindex");
  }

  // 5. La scène 3D, si le kit en a une.
  const sceneFile = path.join(root, 'data', 'scenes', `${kit.id}.json`);
  let scenes = 0;
  if (fs.existsSync(sceneFile)) {
    const scene = JSON.parse(fs.readFileSync(sceneFile, 'utf8'));
    for (const st of scene.steps || []) {
      const step = kit.steps.find((s) => String(s.n) === String(st.n));
      if (!step && (kit.views || []).includes(st.n)) continue; // une vue sans liste : circuit terminé, chaîne, passerelles
      if (!step) {
        fail(`scène ${kit.id}`, `étape ${st.n} inconnue du kit`);
        continue;
      }
      scenes++;
      const drawn = bag((st.parts || []).filter((p) => p.part || p.label));
      const listed = bag(step.parts);
      for (const [k, n] of drawn) if ((listed.get(k) || 0) !== n) fail(`scène ${kit.id}, étape ${st.n}`, `${k} : ${n} dessiné(s), ${listed.get(k) || 0} dans la liste`);
      for (const [k, n] of listed) if (!drawn.has(k) && !step.include) fail(`scène ${kit.id}, étape ${st.n}`, `${k} : ${n} dans la liste, aucun dessiné`);
    }
  }
  report.push(`  ${kit.id.padEnd(8)} ${String(kit.steps.length).padStart(2)} étapes, ${String(index.length).padStart(2)} lignes d'index, total ${String(total).padStart(4)}${cat.kitTotal(kit, true) ? `, extension ${cat.kitTotal(kit, true)}` : ''}${scenes ? `, ${scenes} étapes en 3D` : ''}`);
}

// 4. Pas de tableau de pièces écrit à la main.
for (const lang of ['en', 'fr']) {
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  for (const file of walk(path.join(root, 'content', lang)).filter((f) => f.endsWith('.md'))) {
    const rows = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((l) => /^\|\s*\[[^\]]+\]\(part:[^)]+\)\s*\|\s*(about |environ )?\d+\s*\|\s*$/.test(l));
    if (rows.length > 1) fail(path.relative(root, file), `${rows.length} lignes de tableau de pièces écrites à la main : utiliser ::kitstep`);
  }
}

console.log('Kits');
for (const line of report) console.log(line);
console.log(`  erreurs  ${errors.length}`);
for (const e of errors) console.log(`  - ${e}`);
process.exit(errors.length ? 1 : 0);
