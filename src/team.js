'use strict';

/* Accès de l'équipe aux pages internes.
   Un seul mot de passe, lu dans TEAM_PASSWORD. Sans lui, personne ne peut se connecter
   et les pages internes restent introuvables pour tout le monde.
   La session est un cookie signé : aucune base, aucun compte. */

const crypto = require('crypto');
const net = require('net');

const COOKIE = 'mc_team';
// Sur une liaison chiffrée, le préfixe __Host- interdit à un autre sous-domaine de poser ou d'écraser ce cookie.
const HOST_COOKIE = `__Host-${COOKIE}`;
const DAYS = 30;
const MAX_TRIES = 5;
const LOCK_MS = 15 * 60 * 1000;
// Plafond pour tout le site, quelle que soit l'adresse : il borne un essai massif mené depuis beaucoup d'adresses.
const GLOBAL_MAX = 30;
const GLOBAL_MS = 60 * 1000;
const MAX_ENTRIES = 5000;

const sha = (text) => crypto.createHash('sha256').update(String(text)).digest();
const password = () => process.env.TEAM_PASSWORD || '';
const enabled = () => password().length >= 8;
// Sans TEAM_SECRET, la clé de signature est dérivée du mot de passe : le changer déconnecte tout le monde.
// En production, TEAM_SECRET doit être une valeur aléatoire : la changer déconnecte aussi tout le monde.
const secret = () => process.env.TEAM_SECRET || sha(`microcoaster-docs-team:${password()}`).toString('hex');
const sign = (value) => crypto.createHmac('sha256', secret()).update(value).digest('base64url');

function cookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const at = part.indexOf('=');
    if (at > 0) out[part.slice(0, at).trim()] = part.slice(at + 1).trim();
  }
  return out;
}

/** La requête vient-elle d'un membre de l'équipe connecté ? */
function signedIn(req) {
  if (!enabled()) return false;
  const jar = cookies(req);
  // En production, seul le cookie à préfixe __Host- compte.
  const value = jar[HOST_COOKIE] || (process.env.NODE_ENV === 'production' ? '' : jar[COOKIE]);
  const [expires, mark] = String(value || '').split('.');
  if (!expires || !mark || !/^\d+$/.test(expires) || Number(expires) < Date.now()) return false;
  const good = Buffer.from(sign(expires));
  const given = Buffer.from(mark);
  return good.length === given.length && crypto.timingSafeEqual(good, given);
}

function cookie(value, maxAge, secure) {
  return `${secure ? HOST_COOKIE : COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}
function open(res, secure) {
  const expires = String(Date.now() + DAYS * 86400 * 1000);
  res.append('Set-Cookie', cookie(`${expires}.${sign(expires)}`, DAYS * 86400, secure));
}
function close(res, secure) {
  res.append('Set-Cookie', cookie('', 0, secure));
}

/** Clé de comptage d'une adresse : une adresse IPv4 entière, ou le préfixe /64 d'une adresse IPv6
    (un abonné IPv6 dispose d'un préfixe entier, donc de milliards d'adresses). */
function client(ip) {
  const text = String(ip || '').replace(/%.*$/, '');
  const mapped = text.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) return mapped[1];
  if (!net.isIPv6(text)) return text;
  const [head, tail = ''] = text.split('::');
  const h = head ? head.split(':') : [];
  const t = tail ? tail.split(':') : [];
  const groups = text.includes('::') ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t] : h;
  return `${groups.slice(0, 4).map((g) => g.toLowerCase().replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

/* Essais ratés par adresse : cinq en un quart d'heure, puis un quart d'heure d'attente. */
const tries = new Map();
function locked(ip) {
  const key = client(ip);
  const entry = tries.get(key);
  if (!entry) return false;
  const now = Date.now();
  if (entry.until > now) return true;
  // Blocage terminé, ou dernier échec trop ancien : on repart de zéro.
  if (entry.until || now - entry.last > LOCK_MS) tries.delete(key);
  return false;
}
let recent = [];
function failed(ip) {
  const key = client(ip);
  const now = Date.now();
  let entry = tries.get(key);
  if (!entry || (!entry.until && now - entry.last > LOCK_MS)) entry = { count: 0, until: 0, last: now };
  entry.count += 1;
  entry.last = now;
  if (entry.count >= MAX_TRIES) entry.until = now + LOCK_MS;
  // Réinsérée en fin de table : la plus ancienne entrée est toujours la première.
  tries.delete(key);
  tries.set(key, entry);
  while (tries.size > MAX_ENTRIES) tries.delete(tries.keys().next().value);
  recent.push(now);
}
/** Trop d'essais ratés sur tout le site dans la dernière minute ? */
function busy() {
  const since = Date.now() - GLOBAL_MS;
  recent = recent.filter((at) => at > since);
  return recent.length >= GLOBAL_MAX;
}

/** Le mot de passe donné est-il le bon ? Comparaison à temps constant. */
function check(given) {
  return enabled() && typeof given === 'string' && crypto.timingSafeEqual(sha(given), sha(password()));
}

/** Un formulaire n'est accepté que s'il vient du site lui-même. */
function sameSite(req) {
  const site = req.get('sec-fetch-site');
  if (site) return site === 'same-origin';
  const origin = req.get('origin');
  if (!origin) return true;
  try {
    const host = new URL(origin).host;
    if (host === req.get('host')) return true;
    // Derrière un proxy qui réécrit Host, l'adresse publique déclarée fait foi.
    return Boolean(process.env.PUBLIC_URL) && host === new URL(process.env.PUBLIC_URL).host;
  } catch (e) {
    return false;
  }
}

module.exports = { enabled, signedIn, open, close, locked, failed, busy, check, sameSite, client, forget: (ip) => tries.delete(client(ip)), reset: () => { tries.clear(); recent = []; } };
