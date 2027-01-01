'use strict';

/* Le stock affiché vient de la boutique : il suit ce qu'elle répond, et ne s'invente pas quand elle ne répond pas. */

const test = require('node:test');
const assert = require('node:assert');
const stock = require('../src/stock');
const catalogue = require('../src/catalogue');

const shop = (available, second = true) => async () => ({ ok: true, json: async () => ({ products: [
  { handle: 'tube-a', variants: [{ title: 'Default Title', available }] },
  { handle: 'rails-spine-replacement', variants: ['2m', '5m', '12m', '30m'].map((title, i) => ({ title, available: i ? second : true })) },
] }) });
const state = (id) => catalogue.load().byId.get(id).availability;

test('sans réponse de la boutique, le stock est inconnu', async () => {
  assert.strictEqual(state('founders-tube-a'), 'unknown');
  await assert.rejects(stock.refresh(async () => ({ ok: false, status: 429 })), /429/);
  assert.strictEqual(state('founders-tube-a'), 'unknown');
});

test('le stock suit la boutique, et une lecture ratée garde la dernière', async () => {
  await stock.refresh(shop(true, false));
  const first = stock.version();
  assert.strictEqual(state('founders-tube-a'), 'available');
  assert.strictEqual(state('legacy-rails-spine'), 'partial');
  await stock.refresh(shop(true, false));
  assert.strictEqual(stock.version(), first);
  await stock.refresh(shop(false));
  assert.notStrictEqual(stock.version(), first);
  assert.strictEqual(state('founders-tube-a'), 'soldout');
  assert.strictEqual(state('legacy-rails-spine'), 'available');
  await assert.rejects(stock.refresh(async () => ({ ok: false, status: 503 })));
  assert.strictEqual(state('founders-tube-a'), 'soldout');
  assert.strictEqual(state('founders-tube-b'), 'unknown'); // absent de la boutique
});

test('un stock trop vieux redevient inconnu', async (t) => {
  await stock.refresh(shop(true));
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 4 * 60 * 60 * 1000 });
  assert.strictEqual(stock.version(), 0);
  assert.strictEqual(state('founders-tube-a'), 'unknown');
});
