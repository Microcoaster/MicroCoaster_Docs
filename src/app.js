'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const compression = require('compression');

const content = require('./content');
const view = require('./view');
const catalogue = require('./catalogue');
const team = require('./team');
const { typo, deep } = require('./typo');

const root = path.join(__dirname, '..');
const production = process.env.NODE_ENV === 'production';
const { LANGS, DEFAULT_LANG, NAV } = content;

const LINKS = {
  site: 'https://microcoaster.com',
  app: 'https://app.microcoaster.dev',
  forum: (process.env.FORUM_URL || 'https://forum.microcoaster.dev').replace(/\/$/, ''),
  discord: process.env.DISCORD_URL || 'https://discord.gg/microcoaster',
  github: 'https://github.com/Microcoaster',
  instagram: 'https://www.instagram.com/microcoaster/',
  youtube: 'https://www.youtube.com/@microcoaster/videos',
};

/* Les forums vers lesquels une page peut renvoyer (clé `forum:` de son en-tête). */
const FORUMS = {
  entraide: { en: 'Help', fr: 'Entraide' },
  legacy: { en: 'Legacy Series', fr: 'Legacy Series' },
  founders: { en: 'Founders Edition', fr: 'Founders Edition' },
  zephyr: { en: 'Zephyr', fr: 'Zephyr' },
  circuits: { en: 'Layouts & track design', fr: 'Circuits et tracés' },
  'impression-3d': { en: '3D printing', fr: 'Impression 3D' },
  propulsion: { en: 'Lift Hill & Launch Track', fr: 'Lift Hill et Launch Track' },
  'switch-track': { en: 'Switch Track', fr: 'Switch Track' },
  effets: { en: 'Effects: smoke, audio, light', fr: 'Effets : fumée, son, lumière' },
  'web-app': { en: 'Web App', fr: 'Web App' },
  firmware: { en: 'ESP32 & tinkering', fr: 'ESP32 et bricolage' },
};

/* Nom court d'une rubrique, pour la barre étroite du téléphone. Les autres y tiennent en entier. */
const SHORT = { drive: { en: 'Lift and launch', fr: 'Lift et launch' } };

const strings = {};
for (const lang of LANGS) strings[lang] = deep(lang, JSON.parse(fs.readFileSync(path.join(root, 'locales', `${lang}.json`), 'utf8')));

const lookup = (lang, key) => key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), strings[lang]);

/* Empreinte des fichiers statiques : l'adresse change quand le fichier change,
   ce qui permet un cache d'un an sans jamais servir une vieille feuille. */
const assetsDir = path.join(root, 'assets');
const stamps = new Map();
function asset(file) {
  if (production && stamps.has(file)) return stamps.get(file);
  let url = `/${file}`;
  try {
    const hash = crypto.createHash('md5').update(fs.readFileSync(path.join(assetsDir, file))).digest('hex').slice(0, 10);
    url += `?v=${hash}`;
  } catch (e) {
    /* fichier absent : adresse nue */
  }
  stamps.set(file, url);
  return url;
}

function create() {
  const app = express();
  app.disable('x-powered-by');
  app.set('view engine', 'ejs');
  app.set('views', path.join(root, 'views'));
  // En production le site est derrière le proxy de l'hébergeur : sans cela, tous les visiteurs partagent une adresse.
  if (process.env.TRUST_PROXY || production) app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);

  let site = content.load(strings);
  // Hors production, le contenu est relu à chaque requête : on écrit, on recharge.
  const current = () => (production ? site : (site = content.load(strings)));
  let parts = catalogue.load();
  const cat = () => (production ? parts : (parts = catalogue.load()));

  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy':
        "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    });
    next();
  });
  app.use(compression());
  // L'équipe connectée voit les pages internes : ses réponses ne sont jamais mises en cache par un intermédiaire.
  app.use((req, res, next) => {
    req.team = team.signedIn(req);
    if (req.team) res.set('Cache-Control', 'private, no-store');
    next();
  });
  app.use(
    express.static(assetsDir, {
      index: false,
      maxAge: production ? '365d' : 0,
      immutable: production,
      setHeaders: (res, file) => {
        if (file.endsWith('.avif')) res.setHeader('Content-Type', 'image/avif');
      },
    })
  );

  const prefix = (lang) => (lang === DEFAULT_LANG ? '' : `/${lang}`);

  /** Variables communes à toutes les pages. */
  function locals(req, lang, slug) {
    const data = current()[lang];
    const t = (key) => lookup(lang, key) ?? lookup(DEFAULT_LANG, key) ?? key;
    const url = (target = '') => `${prefix(lang)}/${target}`.replace(/\/$/, '') || '/';
    const sections = NAV.map((section) => ({
      id: section.id,
      icon: section.icon,
      title: section.title[lang],
      short: (SHORT[section.id] || section.title)[lang],
      pages: section.pages.filter((s) => data.pages.has(s)).map((s) => data.pages.get(s)).filter((p) => req.team || !p.team),
    })).filter((section) => section.pages.length);
    // Le catalogue des pièces n'est pas du Markdown : sa rubrique est ajoutée ici.
    sections.splice(1, 0, {
      id: 'parts',
      icon: 'puzzle',
      title: t('parts.nav'),
      short: t('parts.nav'),
      pages: [
        { slug: 'parts', nav: t('parts.all') },
        { slug: 'parts?edition=founders', nav: t('parts.nav_founders') },
        { slug: 'parts?edition=legacy&group=part', nav: t('parts.nav_legacy') },
        { slug: 'parts?group=expansion', nav: t('parts.nav_expansions') },
        { slug: 'parts?group=kit,train', nav: t('parts.nav_kits') },
      ],
    });
    const catalog = cat();
    // Où aller depuis une page sans résultat : la phrase courte vient des libellés (search.go), comme le titre s'il en a un
    // plus court que celui de la page.
    const SHORTCUTS = [
      ['legacy/manual', 'coaster', 'manual'],
      ['help/troubleshooting', 'wrench', 'troubleshooting'],
      ['help/support', 'shield-check', 'support'],
    ];
    const shortcuts = [
      { slug: 'parts', icon: 'puzzle', title: t('parts.nav'), text: t('search.go.parts') },
      ...SHORTCUTS.filter(([s]) => data.pages.has(s) && (req.team || !data.pages.get(s).team)).map(([s, icon, key]) => ({ slug: s, icon, title: lookup(lang, `search.go.${key}_title`) || data.pages.get(s).title, text: t(`search.go.${key}`) })),
    ];
    return {
      lang,
      langs: LANGS.map((code) => ({ code, name: strings[code].name, url: `${prefix(code)}/${slug || ''}`.replace(/\/$/, '') || '/' })),
      t,
      url,
      sections,
      shortcuts,
      links: LINKS,
      forumUrl: (key) => `${LINKS.forum}/f/${FORUMS[key] ? key : 'entraide'}`,
      forumName: (key) => typo(lang, (FORUMS[key] || FORUMS.entraide)[lang]),
      asset,
      icon: view.icon,
      navPic: view.navPic,
      photo: view.photo,
      photoFrame: view.frame,
      cat: catalog,
      money: (value) => catalogue.money(lang, value, catalog.meta.currency),
      cover: catalogue.cover,
      partSrc: catalogue.src,
      tr: (pair) => (typeof pair === 'string' ? typo(lang, pair) : pair ? typo(lang, pair[lang] || pair[DEFAULT_LANG] || '') : ''),
      // Deux-points entre un libellé et sa valeur : précédé d'une espace insécable en français.
      colon: lang === 'fr' ? '\u00a0: ' : ': ',
      when: (iso) => typo(lang, catalogue.when(lang, iso)),
      day: (iso) => typo(lang, new Date(`${iso}T12:00:00Z`).toLocaleDateString(catalogue.locale(lang), { day: 'numeric', month: 'long', year: 'numeric' })),
      slug: slug || '',
      team: req.team,
      has: (s) => data.pages.has(s) && (req.team || !data.pages.get(s).team),
      origin: (process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, ''),
      title: '',
      description: '',
      q: '',
    };
  }


  const langOf = (req) => (LANGS.includes(req.params.lang) ? req.params.lang : DEFAULT_LANG);
  const langPath = `/:lang(${LANGS.filter((l) => l !== DEFAULT_LANG).join('|')})?`;

  /** L'index de recherche, sans les pages internes pour le public. */
  const indexFor = (req, lang) => (req.team ? current()[lang].index : current()[lang].index.filter((entry) => !entry.team));

  /* Connexion de l'équipe : un mot de passe, un cookie signé. */
  const form = express.urlencoded({ extended: false, limit: '2kb' });
  const secure = (req) => production || req.secure;
  const teamPage = (req, res, state, status = 200) => {
    const lang = langOf(req);
    res.set('Cache-Control', 'private, no-store');
    res.status(status).render('team', { ...locals(req, lang, 'team'), title: lookup(lang, 'team.title'), state, enabled: team.enabled() });
  };
  app.get(`${langPath}/team`, (req, res) => teamPage(req, res, ''));
  app.post(`${langPath}/team`, form, (req, res) => {
    if (!team.sameSite(req)) return res.status(403).type('text/plain').send('Forbidden');
    if (!team.enabled()) return teamPage(req, res, '', 503);
    if (team.locked(req.ip)) return teamPage(req, res, 'locked', 429);
    if (!team.check(req.body && req.body.password)) {
      team.failed(req.ip);
      return teamPage(req, res, team.locked(req.ip) ? 'locked' : 'wrong', 401);
    }
    team.forget(req.ip);
    team.open(res, secure(req));
    res.redirect(303, `${prefix(langOf(req))}/team`);
  });
  app.post(`${langPath}/team/logout`, form, (req, res) => {
    if (!team.sameSite(req)) return res.status(403).type('text/plain').send('Forbidden');
    team.close(res, secure(req));
    res.redirect(303, `${prefix(langOf(req))}/team`);
  });

  app.get('/robots.txt', (req, res) => {
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /team\nSitemap: ${locals(req, DEFAULT_LANG).origin}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = locals(req, DEFAULT_LANG).origin;
    const urls = [];
    for (const lang of LANGS) {
      urls.push(`${origin}${prefix(lang) || '/'}`);
      // Le plan du site ne cite que les pages publiques.
      for (const slug of current()[lang].order) if (!current()[lang].pages.get(slug).team) urls.push(`${origin}${prefix(lang)}/${slug}`);
      urls.push(`${origin}${prefix(lang)}/parts`);
      for (const item of cat().items) urls.push(`${origin}${prefix(lang)}/parts/${item.id}`);
    }
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`
    );
  });

  app.get('/search-index.:lang.json', (req, res, next) => {
    if (!LANGS.includes(req.params.lang)) return next();
    if (!req.team) res.set('Cache-Control', production ? 'public, max-age=3600' : 'no-store');
    res.json(indexFor(req, req.params.lang));
  });

  app.get(`${langPath}/search`, (req, res) => {
    const lang = langOf(req);
    const q = str(req.query.q).slice(0, 100).trim();
    const found = q ? content.search(indexFor(req, lang), q) : { total: 0, hits: [] };
    res.render('search', { ...locals(req, lang, q ? `search?q=${encodeURIComponent(q)}` : 'search'), title: lookup(lang, 'search.title'), q, results: found.hits, total: found.total });
  });

  /* Catalogue : index filtrable, puis une fiche par pièce. Les filtres passent
     par l'adresse, donc ils marchent aussi sans JavaScript. */
  const GROUPS = ['part', 'expansion', 'train', 'kit'];
  // Un paramètre d'adresse n'est lu que s'il est une chaîne : `?q[]=` ou `?q[x]=` en font un tableau ou un objet.
  const str = (value) => (typeof value === 'string' ? value : '');
  const pick = (value, allowed) => str(value).split(',').filter((v) => allowed.includes(v));
  app.get(`${langPath}/parts`, (req, res) => {
    const lang = langOf(req);
    const data = cat();
    const filters = {
      edition: pick(req.query.edition, catalogue.EDITIONS)[0] || '',
      group: pick(req.query.group, GROUPS),
      type: pick(req.query.type, data.typeOrder)[0] || '',
      avail: pick(req.query.avail, ['available', 'soldout', 'retired', 'kitonly'])[0] || '',
      q: str(req.query.q).slice(0, 60).trim(),
    };
    const query = Object.entries({ edition: filters.edition, group: filters.group.join(','), type: filters.type, avail: filters.avail, q: filters.q })
      .filter(([, v]) => v)
      .map(([k, v]) => `${k}=${k === 'q' ? encodeURIComponent(v) : v}`)
      .join('&');
    const common = locals(req, lang, query ? `parts?${query}` : 'parts');
    // Une entrée du menu donne son nom à l'onglet : « Kits et trains », pas « Catalogue des pièces ».
    const entry = query && common.sections.find((s) => s.id === 'parts').pages.find((p) => p.slug === common.slug);
    res.render('parts', {
      ...common,
      title: entry ? entry.nav : lookup(lang, 'parts.title'),
      description: lookup(lang, 'parts.lede'),
      filters,
    });
  });

  app.get(`${langPath}/parts/:id`, (req, res, next) => {
    const lang = langOf(req);
    const item = cat().byId.get(req.params.id);
    if (!item) return next();
    res.render('part', { ...locals(req, lang, `parts/${item.id}`), title: item.name, description: item.role ? item.role[lang] : '', item });
  });

  app.get(langPath, (req, res) => {
    const lang = langOf(req);
    res.render('home', { ...locals(req, lang, ''), description: lookup(lang, 'site.description') });
  });

  // Le manuel tenait sur trois pages : leurs anciennes adresses mènent au manuel entier.
  app.get(`${langPath}/legacy/manual-:part(structure|track|chain)`, (req, res) => res.redirect(301, `${prefix(langOf(req))}/legacy/manual`));

  app.get(`${langPath}/:section/:page`, (req, res, next) => {
    const lang = langOf(req);
    const slug = `${req.params.section}/${req.params.page}`;
    const data = current()[lang];
    const page = data.pages.get(slug);
    // Une page interne n'existe pas pour le public : même réponse que pour une adresse inconnue.
    if (!page || (page.team && !req.team)) return next();
    const order = data.order.filter((s) => req.team || !data.pages.get(s).team);
    const at = order.indexOf(slug);
    res.render('doc', {
      ...locals(req, lang, slug),
      title: page.title,
      description: page.description,
      page: req.team || !page.publicHtml ? page : { ...page, html: page.publicHtml },
      previous: at > 0 ? data.pages.get(order[at - 1]) : null,
      following: at < order.length - 1 ? data.pages.get(order[at + 1]) : null,
    });
  });

  app.use((req, res) => {
    const first = req.path.split('/')[1];
    const lang = LANGS.includes(first) ? first : DEFAULT_LANG;
    res.status(404).render('error', { ...locals(req, lang, ''), title: lookup(lang, 'error.title') });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    // Une adresse mal formée (encodage invalide) est une erreur du client, pas une panne.
    if (err.status >= 400 && err.status < 500) return res.status(err.status).type('text/plain').send('Bad request');
    console.error(err);
    res.status(500).type('text/plain').send('Internal error');
  });

  return app;
}

module.exports = { create };
