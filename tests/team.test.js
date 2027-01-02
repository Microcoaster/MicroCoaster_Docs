'use strict';

/* Pages internes : introuvables pour le public partout où elles pourraient apparaître,
   visibles pour l'équipe connectée. */

const test = require('node:test');
const assert = require('node:assert');

process.env.TEAM_PASSWORD = 'mot-de-passe-de-test';
const http = require('node:http');
const { create } = require('../src/app');
const team = require('../src/team');

let server;
let base;
test.before(async () => {
  server = create().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());

const get = (path, cookie) => fetch(base + path, { redirect: 'manual', headers: cookie ? { cookie } : {} });
const signIn = async (password) => {
  const res = await fetch(`${base}/team`, { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `password=${encodeURIComponent(password)}` });
  return { status: res.status, cookie: (res.headers.get('set-cookie') || '').split(';')[0] };
};

const INTERNAL = ['/modules/overview', '/modules/switch-track-board', '/modules/audio-module', '/drive/launch-track', '/drive/smart-lift-hill', '/firmware/protocol', '/app/getting-started', '/fr/modules/led', '/layout/eight-inversions', '/fr/layout/eight-inversions'];

test('une page interne répond 404 au public', async () => {
  for (const path of INTERNAL) assert.strictEqual((await get(path)).status, 404, path);
});

test('le public ne voit aucune page interne dans le sommaire, le plan du site, la recherche ni les liens', async () => {
  const marks = /href="(\/fr)?\/(modules|firmware|app)\/|href="(\/fr)?\/drive\/(launch-track|smart-lift-hill)/;
  for (const path of ['/', '/fr', '/legacy/kits', '/drive/lift-hill', '/drive/brake-run', '/drive/coming-soon', '/fr/drive/coming-soon', '/help/troubleshooting', '/legacy/expansions', '/parts', '/search?q=switch', '/search?q=firmware']) {
    const html = await (await get(path)).text();
    assert.ok(!marks.test(html), `${path} mène à une page interne`);
  }
  const sitemap = await (await get('/sitemap.xml')).text();
  assert.ok(!/\/(modules|firmware|app)\/|launch-track|smart-lift-hill/.test(sitemap), 'plan du site');
  const index = await (await get('/search-index.en.json')).json();
  assert.ok(!index.some((entry) => /^(\/fr)?\/((modules|firmware|app)\/|drive\/(launch-track|smart-lift-hill))/.test(entry.url)), 'index de recherche');
  assert.ok(index.every((entry) => !('team' in entry)), "l'index public ne dit pas qu'il existe des pages réservées");
});

test('un mauvais mot de passe est refusé, le bon ouvre les pages internes', async () => {
  const bad = await signIn('pas-le-bon');
  assert.strictEqual(bad.status, 401);
  assert.strictEqual(bad.cookie, '');
  const good = await signIn('mot-de-passe-de-test');
  assert.strictEqual(good.status, 303);
  for (const path of INTERNAL) {
    const res = await get(path, good.cookie);
    assert.strictEqual(res.status, 200, path);
    assert.match(res.headers.get('cache-control'), /no-store/);
  }
  assert.strictEqual((await get('/modules/overview', good.cookie.replace(/.$/, 'x'))).status, 404, 'cookie falsifié');
});

test('cinq essais ratés bloquent la connexion', async () => {
  let last;
  for (let i = 0; i < 6; i++) last = await signIn('faux');
  assert.strictEqual(last.status, 429);
  assert.strictEqual((await signIn('mot-de-passe-de-test')).status, 429);
});

/* Fichiers statiques des pages internes : schémas, photos, vignettes, fichiers de travail. */
const TEAM_FILES = ['/scenes/eight.json', '/img/assembly/eight.webp', '/img/assembly/on-ride-eight-840.webp', '/img/circuits/eight-960.webp', '/img/manual/eight3d/01-840.webp', '/js/diagrams.js', '/css/diagrams.css', '/img/photos/t-pcb-800.webp', '/img/photos/t-launch-1000.avif', '/img/photos/switch-1000.webp', '/img/nav/modules.webp', '/img/nav/firmware.webp', '/img/nav/app.webp', '/img/photos/manifest.json', '/img/manual/manifest.json', '/video/LISEZMOI.txt'];

test("les fichiers des pages internes ne sont servis qu'à l'équipe", async () => {
  team.reset();
  for (const path of TEAM_FILES) assert.strictEqual((await get(path)).status, 404, path);
  for (const path of ['/', '/fr', '/legacy/manual', '/drive/lift-hill', '/parts', '/parts/kit-legacy-kit', '/search?q=switch', '/team']) {
    const html = await (await get(path)).text();
    assert.ok(!/diagrams\.(js|css)|\/img\/photos\/(t-pcb|t-launch|t-tracks|switch|launch-dark|launch-close)-|\/img\/nav\/(modules|app|firmware)\./.test(html), `${path} cite un fichier interne`);
  }
  // Les fichiers publics restent servis.
  for (const path of ['/js/docs.js', '/css/docs.css', '/img/nav/drive.webp', '/img/photos/kit-1600.avif']) assert.strictEqual((await get(path)).status, 200, path);
  const { cookie } = await signIn('mot-de-passe-de-test');
  for (const path of TEAM_FILES) {
    const res = await get(path, cookie);
    assert.strictEqual(res.status, 200, path);
    assert.match(res.headers.get('cache-control'), /no-store/, path);
  }
  const page = await (await get('/modules/switch-track', cookie)).text();
  assert.match(page, /\/js\/diagrams\.js/);
  assert.match(page, /\/css\/diagrams\.css/);
});

test("un formulaire venu d'un autre site est refusé", async () => {
  const post = (path, headers) => fetch(base + path, { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers }, body: 'password=mot-de-passe-de-test' });
  assert.strictEqual((await post('/team', { origin: 'https://evil.example' })).status, 403);
  assert.strictEqual((await post('/team', { 'sec-fetch-site': 'cross-site' })).status, 403);
  assert.strictEqual((await post('/team/logout', { origin: 'https://evil.example' })).status, 403);
  assert.strictEqual((await post('/team', { 'sec-fetch-site': 'same-origin' })).status, 303);
});

test('le cookie de session est fermé au script et aux autres sites', async () => {
  const res = await fetch(`${base}/team`, { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'password=mot-de-passe-de-test' });
  const cookie = res.headers.get('set-cookie');
  assert.match(cookie, /^mc_team=\d+\.[\w-]+; Path=\/; HttpOnly; SameSite=Lax; Max-Age=\d+$/);
  // Sur une liaison chiffrée : préfixe __Host- et attribut Secure.
  const sent = [];
  team.open({ append: (name, value) => sent.push(value) }, true);
  assert.match(sent[0], /^__Host-mc_team=.*; Path=\/; HttpOnly; SameSite=Lax; Max-Age=\d+; Secure$/);
});

test('la page de connexion, la recherche et les erreurs ne sont pas indexées', async () => {
  for (const path of ['/team', '/fr/team', '/search?q=lift', '/adresse-inconnue']) {
    const res = await get(path);
    assert.match(res.headers.get('x-robots-tag') || '', /noindex/, path);
    const html = await res.text();
    assert.match(html, /<meta name="robots" content="noindex/, path);
    assert.ok(!/hreflang="x-default"|rel="canonical"/.test(html), path);
  }
  const robots = await (await get('/robots.txt')).text();
  assert.match(robots, /Disallow: \/team\n/);
  assert.match(robots, /Disallow: \/fr\/team\n/);
});

test("un en-tête Host forgé n'entre ni dans le plan du site ni dans robots.txt", async () => {
  const raw = (path, host) =>
    new Promise((resolve, reject) => {
      const req = http.request({ host: '127.0.0.1', port: server.address().port, path, headers: { host } }, (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => resolve(body));
      });
      req.on('error', reject);
      req.end();
    });
  for (const host of ['evil</loc><x>', 'x"y']) {
    const sitemap = await raw('/sitemap.xml', host);
    assert.ok(!sitemap.includes('<x>') && !sitemap.includes(host), `plan du site : ${host}`);
    assert.ok(!(await raw('/robots.txt', host)).includes(host), `robots.txt : ${host}`);
  }
});

test('la limite des essais : fenêtre de temps, préfixe IPv6, plafond du site', () => {
  team.reset();
  // Une adresse IPv6 est comptée par son préfixe /64 : changer la fin de l'adresse ne remet pas le compteur à zéro.
  assert.strictEqual(team.client('2001:db8:1:2:aaaa::1'), team.client('2001:db8:1:2::ffff'));
  assert.notStrictEqual(team.client('2001:db8:1:2::1'), team.client('2001:db8:1:3::1'));
  assert.strictEqual(team.client('::ffff:192.0.2.7'), '192.0.2.7');
  for (let i = 0; i < 5; i++) team.failed(`2001:db8:1:2::${i + 1}`);
  assert.ok(team.locked('2001:db8:1:2:ffff::9'));
  assert.ok(!team.locked('2001:db8:1:3::1'));
  // Un vieil échec ne compte plus : quatre erreurs anciennes puis une récente ne bloquent pas.
  team.reset();
  const realNow = Date.now;
  try {
    Date.now = () => realNow() - 20 * 60 * 1000;
    for (let i = 0; i < 4; i++) team.failed('192.0.2.10');
    Date.now = realNow;
    team.failed('192.0.2.10');
    assert.ok(!team.locked('192.0.2.10'));
  } finally {
    Date.now = realNow;
  }
  // Beaucoup d'adresses, un essai chacune : le plafond du site finit par fermer la porte.
  team.reset();
  assert.ok(!team.busy());
  for (let i = 0; i < 30; i++) team.failed(`198.51.100.${i}`);
  assert.ok(team.busy());
  team.reset();
});
