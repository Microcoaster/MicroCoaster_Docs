'use strict';

/* Relève tous les encarts « à compléter » (:::todo) du contenu et les écrit
   dans A-COMPLETER.md, page par page. À relancer après chaque modification :
   npm run gaps */

const fs = require('fs');
const path = require('path');
const content = require('../src/content');

const root = path.join(__dirname, '..');
const strings = {
  en: require('../locales/en.json'),
  fr: require('../locales/fr.json'),
};

const site = content.load(strings);
const lang = site.fr ? 'fr' : content.DEFAULT_LANG;
const out = [
  '# À compléter',
  '',
  'Liste générée par `npm run gaps` à partir des encarts `:::todo` du contenu. Ne pas modifier à la main :',
  'corriger la page concernée, retirer son encart, puis relancer la commande.',
  '',
];

let total = 0;
for (const section of content.NAV) {
  const rows = [];
  for (const slug of section.pages) {
    const page = site[lang].pages.get(slug);
    if (!page || !page.todos.length) continue;
    rows.push(`### ${page.title}`, '', `Fichiers : \`content/en/${slug}.md\` et \`content/fr/${slug}.md\``, '');
    for (const todo of page.todos) {
      total += 1;
      const text = todo.lines.join(' ').replace(/\s+/g, ' ').trim();
      const title = todo.title || 'À compléter';
      rows.push(`- [ ] **${title}${/[?!.]$/.test(title) ? '' : '.'}** ${text}`);
    }
    rows.push('');
  }
  if (rows.length) out.push(`## ${section.title[lang] || section.title.en}`, '', ...rows);
}

out.splice(4, 0, `${total} points ouverts.`, '');
fs.writeFileSync(path.join(root, 'A-COMPLETER.md'), `${out.join('\n').trimEnd()}\n`);
console.log(`${total} points à compléter, écrits dans A-COMPLETER.md`);
