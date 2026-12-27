'use strict';

/* Accès de l'équipe aux pages internes.
   Un seul mot de passe, lu dans TEAM_PASSWORD. Sans lui, personne ne peut se connecter
   et les pages internes restent introuvables pour tout le monde.
   La session est un cookie signé : aucune base, aucun compte. */

const crypto = require('crypto');

const COOKIE = 'mc_team';
const DAYS = 30;
const MAX_TRIES = 5;
const LOCK_MS = 15 * 60 * 1000;

const sha = (text) => crypto.createHash('sha256').update(String(text)).digest();
const password = () => process.env.TEAM_PASSWORD || '';
const enabled = () => password().length >= 8;
// La clé de signature change avec le mot de passe : le changer déconnecte tout le monde.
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
  const [expires, mark] = String(cookies(req)[COOKIE] || '').split('.');
  if (!expires || !mark || !/^\d+$/.test(expires) || Number(expires) < Date.now()) return false;
  const good = Buffer.from(sign(expires));
  const given = Buffer.from(mark);
  return good.length === given.length && crypto.timingSafeEqual(good, given);
}

function cookie(value, maxAge, secure) {
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}
function open(res, secure) {
  const expires = String(Date.now() + DAYS * 86400 * 1000);
  res.append('Set-Cookie', cookie(`${expires}.${sign(expires)}`, DAYS * 86400, secure));
}
function close(res, secure) {
  res.append('Set-Cookie', cookie('', 0, secure));
}

/* Essais ratés par adresse : cinq, puis un quart d'heure d'attente. */
const tries = new Map();
function locked(ip) {
  const entry = tries.get(ip);
  if (!entry) return false;
  if (entry.until && entry.until > Date.now()) return true;
  if (entry.until) tries.delete(ip);
  return false;
}
function failed(ip) {
  const entry = tries.get(ip) || { count: 0, until: 0 };
  entry.count += 1;
  if (entry.count >= MAX_TRIES) entry.until = Date.now() + LOCK_MS;
  tries.set(ip, entry);
  if (tries.size > 5000) tries.clear();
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
    return new URL(origin).host === req.get('host');
  } catch (e) {
    return false;
  }
}

module.exports = { enabled, signedIn, open, close, locked, failed, check, sameSite, forget: (ip) => tries.delete(ip) };
