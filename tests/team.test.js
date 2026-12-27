'use strict';

/* Pages internes : introuvables pour le public partout où elles pourraient apparaître,
   visibles pour l'équipe connectée. */

const test = require('node:test');
const assert = require('node:assert');

process.env.TEAM_PASSWORD = 'mot-de-passe-de-test';
const { create } = require('../src/app');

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

const INTERNAL = ['/modules/overview', '/modules/switch-track-board', '/modules/audio-module', '/drive/launch-track', '/firmware/protocol', '/app/getting-started', '/fr/modules/led'];

test('une page interne répond 404 au public', async () => {
  for (const path of INTERNAL) assert.strictEqual((await get(path)).status, 404, path);
});

test('le public ne voit aucune page interne dans le sommaire, le plan du site, la recherche ni les liens', async () => {
  const marks = /href="(\/fr)?\/(modules|firmware|app)\/|href="(\/fr)?\/drive\/launch-track/;
  for (const path of ['/', '/fr', '/legacy/kits', '/drive/lift-hill', '/drive/batteries', '/help/troubleshooting', '/legacy/expansions', '/parts', '/search?q=switch', '/search?q=firmware']) {
    const html = await (await get(path)).text();
    assert.ok(!marks.test(html), `${path} mène à une page interne`);
  }
  const sitemap = await (await get('/sitemap.xml')).text();
  assert.ok(!/\/(modules|firmware|app)\/|launch-track/.test(sitemap), 'plan du site');
  const index = await (await get('/search-index.en.json')).json();
  assert.ok(!index.some((entry) => /^\/(modules|firmware|app)\/|launch-track/.test(entry.url)), 'index de recherche');
  assert.ok(index.every((entry) => !entry.team));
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
