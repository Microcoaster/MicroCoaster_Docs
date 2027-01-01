'use strict';

/* Le stock de la boutique, lu sur sa liste publique de produits. Une lecture ratée garde la précédente pendant FRESH ; ensuite,
   ou tant que la boutique n'a pas répondu, le stock est inconnu : le site renvoie vers la boutique plutôt que d'annoncer un vieux stock. */

const SHOP = (process.env.SHOP_URL || 'https://microcoaster.com').replace(/\/$/, '');
const MINUTE = 60 * 1000, EVERY = 30 * MINUTE, FRESH = 3 * 60 * MINUTE;

let products = null; // adresse du produit -> nom de version -> en stock
let read = 0;
let count = 0;

/** La boutique écrit « 400cm /  ≈ 200 » et « Standart » : un même nom, quelle que soit la façon de l'écrire. */
const same = (name) => name.toLowerCase().replace(/standart/g, 'standard').replace(/\s+/g, ' ').trim();

const fresh = () => Boolean(products) && Date.now() - read < FRESH;

/** Change quand le stock affiché peut changer : les pages déjà préparées sont alors refaites. */
const version = () => (fresh() ? count : 0);

/** true, false, ou null si l'on ne sait pas. */
function of(handle, name) {
  const found = fresh() && products.get(handle);
  const value = found ? found.get(same(name || 'Default Title')) : undefined;
  return value === undefined ? null : value;
}

const key = (map) => JSON.stringify([...map].map(([handle, versions]) => [handle, [...versions]]).sort((a, b) => (a[0] < b[0] ? -1 : 1)));

async function refresh(get = fetch) {
  const next = new Map();
  for (let page = 1; page <= 10; page++) {
    const res = await get(`${SHOP}/products.json?limit=250&page=${page}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`la boutique répond ${res.status}`);
    const list = (await res.json()).products;
    if (!Array.isArray(list)) throw new Error('réponse inattendue de la boutique');
    for (const p of list) next.set(p.handle, new Map((p.variants || []).filter((v) => typeof v.available === 'boolean').map((v) => [same(v.title), v.available])));
    if (list.length < 250) break;
  }
  if (!next.size) throw new Error('la boutique ne montre aucun produit');
  if (!fresh() || key(next) !== key(products)) count++;
  products = next;
  read = Date.now();
}

/** Lit le stock au démarrage, puis toutes les demi-heures. */
function watch() {
  const go = () => refresh().catch((err) => console.warn(`Stock de la boutique non lu : ${err.message}`));
  go();
  setInterval(go, EVERY).unref();
}

module.exports = { of, version, refresh, watch };
