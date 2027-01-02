'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const compression = require('compression');

const content = require('./content');
const view = require('./view');
const catalogue = require('./catalogue');
const fitting = require('./fit');
const stock = require('./stock');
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
const SHORT = {};
const SOON = require('../data/modules-soon.json');

const strings = {};
for (const lang of LANGS) strings[lang] = deep(lang, JSON.parse(fs.readFileSync(path.join(root, 'locales', `${lang}.json`), 'utf8')));

const lookup = (lang, key) => key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), strings[lang]);

/* Empreinte des fichiers statiques : l'adresse change quand le fichier change,
   ce qui permet un cache d'un an sans jamais servir une vieille feuille. */
const assetsDir = path.join(root, 'assets');
const stamps = new Map();
function asset(file) {
  const known = stamps.get(file);
  if (production && known) return known.url;
  let url = `/${file}`;
  let mark = '';
  try {
    // Hors production, un fichier n'est relu que s'il a changé.
    const stat = fs.statSync(path.join(assetsDir, file));
    mark = `${stat.mtimeMs}/${stat.size}`;
    if (known && known.mark === mark) return known.url;
    const hash = crypto.createHash('md5').update(fs.readFileSync(path.join(assetsDir, file))).digest('hex').slice(0, 10);
    url += `?v=${hash}`;
  } catch (e) {
    /* fichier absent : adresse nue */
  }
  stamps.set(file, { url, mark });
  return url;
}
/* La même empreinte sur les images, les films et les PDF cités dans une page : une image refaite sous le même nom s'affiche tout de suite. */
const stampPage = (html) => html.replace(/\/((?:img|manuals|video)\/[\w./-]+\.(?:webp|avif|png|jpe?g|svg|pdf|mp4))(?![\w?])/g, (all, file) => asset(file));

/* Fichiers statiques réservés à l'équipe : schémas des pages internes (script et feuille de style), photos et vignettes
   des rubriques internes, et fichiers de travail que seul le serveur lit. */
const TEAM_FILES = new RegExp(
  '^/(?:' +
    'js/diagrams\\.js|css/diagrams\\.css|' +
    'img/photos/(?:t-pcb|t-launch|t-tracks|switch|switch-b|launch-dark|launch-close)-[0-9a-z]+\\.(?:webp|avif)|' +
    'img/nav/(?:modules|app|firmware)\\.webp|' +
    'img/(?:assembly/(?:assemble-|on-ride-)?eight|circuits/eight)(?:-\\d+)?\\.webp|img/manual/eight3d/.+|' +
    'img/[a-z]+/manifest\\.json|video/LISEZMOI\\.txt' +
    ')$',
  'i'
);

/** Vues 3D des pages réservées : un circuit retiré du public le temps qu'on le monte en vrai. */
const TEAM_SCENES = new Set(['eight']);

/* Adresse publique du site. Sans PUBLIC_URL, elle vient de la requête : seuls un nom d'hôte bien formé et les
   protocoles http et https sont repris, jamais un texte quelconque envoyé par le visiteur. */
const publicUrl = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
function originOf(req) {
  if (publicUrl) return publicUrl;
  const host = req.get('host') || '';
  if (!/^(?:\[[0-9a-f:]+\]|[a-z0-9.-]+)(?::\d{1,5})?$/i.test(host)) return '';
  return `${req.protocol === 'https' ? 'https' : 'http'}://${host}`;
}

/** Image d'un lien partagé : la première de la page. Une animation donne son image fixe ; sans image, la photo du kit. */
function shareImage(html) {
  for (const [, file] of String(html || '').matchAll(/["' ](\/img\/(?:assembly|catalogue|photos|manual)\/[\w./-]+\.webp)/g)) {
    const still = file.replace(/^(\/img\/(?:assembly|manual)\/.+?)(?:-840|-1680)?\.webp$/, '$1-1680.webp');
    if (!/-480\.webp$/.test(still) && fs.existsSync(path.join(root, 'assets', still))) return still;
  }
  return '/img/photos/kit-1600.webp';
}

/** Une description de page tient en 160 caractères : au-delà, elle s'arrête à la fin d'une phrase, sinon d'un mot. */
function brief(text) {
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  if (flat.length <= 160) return flat;
  const cut = flat.slice(0, 160);
  const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('.\u00a0'));
  return stop > 60 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

function create() {
  const app = express();
  app.disable('x-powered-by');
  app.set('view engine', 'ejs');
  app.set('views', path.join(root, 'views'));
  // En production le site est derrière le proxy de l'hébergeur : sans cela, tous les visiteurs partagent une adresse.
  // TRUST_PROXY ne compte que s'il est un entier d'au moins 1 : « 0 » ou « false » coupent la confiance, comme on s'y attend.
  const declared = (process.env.TRUST_PROXY || '').trim();
  const hops = /^\d+$/.test(declared) ? Number(declared) : /^(false|no|off)$/i.test(declared) ? 0 : production ? 1 : 0;
  if (declared && !/^(\d+|false|no|off)$/i.test(declared)) console.warn(`TRUST_PROXY illisible (« ${declared} ») : valeur par défaut gardée (${hops}).`);
  if (hops) app.set('trust proxy', hops);
  if (production && !process.env.PUBLIC_URL) console.warn("PUBLIC_URL manque : l'adresse du site est déduite de l'en-tête Host de chaque requête.");
  if (production && team.enabled() && !process.env.TEAM_SECRET) console.warn('TEAM_SECRET manque : la clé du cookie d\'équipe est dérivée du mot de passe.');

  // Hors production, le contenu est relu au plus toutes les deux secondes : on écrit, on recharge. Partout, il l'est quand le stock de la boutique change.
  const reread = (load) => {
    let value = load();
    let read = Date.now();
    let shop = stock.version();
    return () => {
      if (shop !== stock.version() || (!production && Date.now() - read > 2000)) {
        shop = stock.version();
        value = load();
        read = Date.now();
      }
      return value;
    };
  };
  const current = reread(() => content.load(strings));
  const cat = reread(catalogue.load);

  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy':
        "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    });
    // Le site de production n'est servi qu'en HTTPS : le navigateur ne doit plus jamais tenter le HTTP.
    if (production) res.set('Strict-Transport-Security', 'max-age=31536000');
    next();
  });
  app.use(compression());
  // L'équipe connectée voit les pages internes : ses réponses ne sont jamais mises en cache par un intermédiaire.
  app.use((req, res, next) => {
    req.team = team.signedIn(req);
    if (req.team) res.set('Cache-Control', 'private, no-store');
    next();
  });
  app.use((req, res, next) => {
    const send = res.send;
    res.send = function sendStamped(body) {
      if (typeof body !== 'string' || !/html/.test(this.get('Content-Type') || 'html')) return send.call(this, body);
      // Une page est toujours revérifiée : après une publication, personne ne reste sur l'ancienne.
      if (!this.get('Cache-Control')) this.set('Cache-Control', 'no-cache');
      return send.call(this, stampPage(body));
    };
    next();
  });
  const statics = express.static(assetsDir, {
    index: false,
    maxAge: production ? '365d' : 0,
    immutable: production,
    setHeaders: (res, file) => {
      if (file.endsWith('.avif')) res.setHeader('Content-Type', 'image/avif');
      // Les modèles 3D sont demandés par les scripts, sans empreinte : le navigateur vérifie à chaque fois s'ils ont changé.
      if (production && !res.getHeader('Cache-Control') && /\.(glb|bin)$/.test(file)) res.setHeader('Cache-Control', 'public, no-cache');
      // Un an de cache seulement pour une adresse qui porte une empreinte (?v=) : une image remplacée sous le même nom
      // doit arriver chez les visiteurs en un jour, pas en un an.
      if (production && !res.getHeader('Cache-Control') && !('v' in res.req.query)) res.setHeader('Cache-Control', 'public, max-age=86400');
    },
  });
  // Les fichiers des pages internes ne sont servis qu'à l'équipe : pour le public, ils n'existent pas.
  app.use((req, res, next) => (!req.team && TEAM_FILES.test(req.path) ? next() : statics(req, res, next)));

  // Les scènes 3D des pages de montage (data/scenes/<kit>.json), lues par assets/js/scene.js.
  app.get('/scenes/:kit([a-z0-9-]+).json', (req, res, next) => {
    if (!req.team && TEAM_SCENES.has(req.params.kit)) return next();
    res.sendFile(path.join(root, 'data', 'scenes', `${req.params.kit}.json`), { cacheControl: false, headers: { 'Cache-Control': production ? 'public, no-cache' : 'no-store' } }, (err) => err && next());
  });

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
    // Les modules à venir : le public voit leur nom et un cadenas, l'équipe a leurs pages.
    if (!req.team) {
      const modules = sections.find((s) => s.id === 'drive');
      // `before` : la page devant laquelle le module se range ; sans elle, il va à la fin.
      if (modules) for (const m of SOON) {
        const at = modules.pages.findIndex((p) => p.slug === m.before);
        modules.pages.splice(at < 0 ? modules.pages.length : at, 0, { slug: `drive/coming-soon#${m.id}`, nav: typo(lang, m.name[lang]), locked: true });
      }
    }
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
      ['start/manuals', 'coaster', 'manual'],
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
      origin: originOf(req),
      // Adresse de référence de la page : sans paramètres, pour que les filtres et la recherche ne fassent pas des doublons.
      canonical: url((slug || '').split('?')[0]),
      title: '',
      description: '',
      q: '',
    };
  }


  const langOf = (req) => (LANGS.includes(req.params.lang) ? req.params.lang : DEFAULT_LANG);
  const langPath = `/:lang(${LANGS.filter((l) => l !== DEFAULT_LANG).join('|')})?`;

  /** L'index de recherche, sans les pages internes pour le public. */
  // Le champ `team` n'est pas envoyé au public : il dirait qu'il existe des pages réservées.
  const indexFor = (req, lang) => (req.team ? current()[lang].index : current()[lang].index.filter((entry) => !entry.team).map(({ team: internal, ...entry }) => entry));

  /* Connexion de l'équipe : un mot de passe, un cookie signé. */
  const form = express.urlencoded({ extended: false, limit: '2kb' });
  const secure = (req) => production || req.secure;
  const teamPage = (req, res, state, status = 200) => {
    const lang = langOf(req);
    res.set({ 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' });
    res.status(status).render('team', { ...locals(req, lang, 'team'), title: lookup(lang, 'team.title'), state, enabled: team.enabled(), noindex: true });
  };
  app.get(`${langPath}/team`, (req, res) => teamPage(req, res, ''));
  app.post(`${langPath}/team`, form, (req, res) => {
    if (!team.sameSite(req)) return res.status(403).type('text/plain').send('Forbidden');
    if (!team.enabled()) return teamPage(req, res, '', 503);
    if (team.locked(req.ip) || team.busy()) return teamPage(req, res, 'locked', 429);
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
    const closed = LANGS.map((lang) => `Disallow: ${prefix(lang)}/team\n`).join('');
    res.type('text/plain').send(`User-agent: *\nAllow: /\n${closed}Sitemap: ${originOf(req)}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = originOf(req);
    const urls = [];
    for (const lang of LANGS) {
      urls.push(`${origin}${prefix(lang) || '/'}`);
      // Le plan du site ne cite que les pages publiques.
      for (const slug of current()[lang].order) if (!current()[lang].pages.get(slug).team) urls.push(`${origin}${prefix(lang)}/${slug}`);
      urls.push(`${origin}${prefix(lang)}/parts`);
      for (const item of cat().items) urls.push(`${origin}${prefix(lang)}/parts/${item.id}`);
    }
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${view.esc(u)}</loc></url>`).join('\n')}\n</urlset>\n`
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
    res.set('X-Robots-Tag', 'noindex');
    res.render('search', { ...locals(req, lang, q ? `search?q=${encodeURIComponent(q)}` : 'search'), title: lookup(lang, 'search.title'), q, results: found.hits, total: found.total, noindex: true });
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
    // Deux éditions ont des pièces du même nom : l'édition suit le nom, sauf s'il la porte déjà (comme dans la recherche).
    const edition = lookup(lang, `parts.${item.edition}`);
    const named = !edition || item.name.includes(edition) ? catalogue.title(item, lang) : `${catalogue.title(item, lang)} · ${edition}`;
    const role = item.role ? typo(lang, item.role[lang]) : '';
    res.render('part', { ...locals(req, lang, `parts/${item.id}`), title: named, description: brief(`${named.replace(' · ', ', ')}. ${role}`), item, fit: fitting.fit(item, lang), chapter: (kit, n) => fitting.chapter(kit, n, (slug) => current()[lang].pages.get(slug)), image: shareImage(`"${catalogue.src(catalogue.cover(item))}"`) });
  });

  app.get(langPath, (req, res) => {
    const lang = langOf(req);
    res.render('home', { ...locals(req, lang, ''), title: '', description: lookup(lang, 'site.description') });
  });

  // Le manuel tenait sur trois pages : leurs anciennes adresses mènent au manuel entier.
  app.get(`${langPath}/legacy/manual-:part(structure|track|chain)`, (req, res) => res.redirect(301, `${prefix(langOf(req))}/legacy/manual`));

  // L'accu du lift avait sa page : il est traité sur celle du lift.
  app.get(`${langPath}/drive/batteries`, (req, res) => res.redirect(301, `${prefix(langOf(req))}/drive/lift-hill#${langOf(req) === 'fr' ? 'l-accu' : 'the-cell'}`));

  // « Tout en bosses » a laissé sa place à un circuit du même kit, au tracé différent.
  app.get(`${langPath}/founders/looping`, (req, res) => res.redirect(301, `${prefix(langOf(req))}/founders/overview`));
  app.get(`${langPath}/founders/circuit`, (req, res) => res.redirect(301, `${prefix(langOf(req))}/founders/layout`));
  app.get(`${langPath}/layout/hills`, (req, res) => res.redirect(301, `${prefix(langOf(req))}/layout/under-lift`));

  // Le nom d'une rubrique seul dans l'adresse mène à sa première page publique.
  const DOORS = { start: 'start/generations', founders: 'founders/overview', legacy: 'legacy/kits', layout: 'layout/circuits', drive: 'drive/coming-soon', zephyr: 'zephyr/overview', help: 'help/troubleshooting' };
  app.get(`${langPath}/:door(${Object.keys(DOORS).join('|')})`, (req, res) => res.redirect(302, `${prefix(langOf(req))}/${DOORS[req.params.door]}`));
  app.get('/en', (req, res) => res.redirect(302, '/'));
  // Page dissoute en janvier 2027 : ses conseils sont sur les pages des gestes.
  // Cette page montrait les mêmes pièces que le catalogue.
  app.get(`${langPath}/legacy/parts`, (req, res) => res.redirect(301, `${prefix(langOf(req))}/parts?edition=legacy&group=part`));
  app.get(`${langPath}/legacy/tips`, (req, res) => res.redirect(301, `${prefix(langOf(req))}/legacy/track`));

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
      description: brief(page.description),
      image: shareImage(page.html),
      page: req.team || !page.publicHtml ? page : { ...page, html: page.publicHtml },
      previous: page.prev ? data.pages.get(page.prev) : at > 0 ? data.pages.get(order[at - 1]) : null,
      following: page.next ? data.pages.get(page.next) : at < order.length - 1 ? data.pages.get(order[at + 1]) : null,
    });
  });

  app.use((req, res) => {
    const first = req.path.split('/')[1];
    const lang = LANGS.includes(first) ? first : DEFAULT_LANG;
    // Une page d'erreur n'a ni traduction ni adresse de référence, et ne s'indexe pas.
    res.status(404).set('X-Robots-Tag', 'noindex').render('error', { ...locals(req, lang, ''), title: lookup(lang, 'error.title'), noindex: true, alone: true });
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
