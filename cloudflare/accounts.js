// Player accounts: a name, a password and the saved progress, kept in the D1 database "tower-tantrum".
// Signing in works on every device. The game (TTACC in index.html) sends its progress here while you play.
// No email and nothing else about a player is saved. The password itself is never saved: the game makes a
// fingerprint of it, and only a slow fingerprint of that (PBKDF2) is kept. The same goes for sign-ins (SHA-256).
//   POST /api/account/join  { name, salt, hash, ps }   makes an account
//   POST /api/account/in    { name, pw }               signs in, sends the progress
//   POST /api/account/get   { token, rev }             sends the progress if it is newer than rev
//   POST /api/account/put   { token, rev, id, ps }     saves it. If another device saved first: 409 and the newer one
//   POST /api/account/out   { token }                  signs out
// "rev" counts saves. "ids" are the last saves, so a device whose answer got lost knows that its save arrived.
const STAY = 180 * 24 * 3600e3, MAX = 400e3, ROUNDS = 100000;
const HEAD = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' };
const TABLES = [
  'CREATE TABLE IF NOT EXISTS accounts (key TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, salt TEXT NOT NULL, lock TEXT NOT NULL, proof TEXT NOT NULL, ps TEXT NOT NULL, rev INTEGER NOT NULL, ids TEXT NOT NULL, made INTEGER NOT NULL, seen INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS signins (print TEXT PRIMARY KEY, key TEXT NOT NULL, until INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS signins_key ON signins (key)',
  'CREATE TABLE IF NOT EXISTS tries (k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL)',
];
const enc = (t) => new TextEncoder().encode(t);
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const random = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async (t) => hex(await crypto.subtle.digest('SHA-256', enc(t)));
const say = (status, body) => new Response(JSON.stringify(body), { status, headers: HEAD });
const isName = (n) => typeof n === 'string' && /^[A-Za-z0-9_ -]{3,14}$/.test(n) && n === n.trim();

async function slow(hash, lock) {
  const key = await crypto.subtle.importKey('raw', enc(hash), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc(lock), iterations: ROUNDS }, key, 256));
}
function same(a, b) { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; }

// The same three fingerprints as the game (jsHash and hashPw in index.html), because older accounts use the older ones.
export async function gameHash(kind, salt, name, pw) {
  const txt = salt + '|' + name.toLowerCase() + '|' + pw;
  if (kind === 's') return sha(txt);
  let h1 = 0x811c9dc5, h2 = 0x1b873593, h3 = 0x9e3779b9;
  if (kind === 'x') {
    for (let r = 0; r < 3000; r++) for (let i = 0; i < txt.length; i++) { h1 = Math.imul(h1 ^ txt.charCodeAt(i), 16777619); h2 = Math.imul(h2 ^ (h1 >>> 5), 2246822519); }
    return 'x' + (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16);
  }
  for (let r = 0; r < 4000; r++) for (let i = 0; i < txt.length; i++) { const c = txt.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ (h1 >>> 5), 2246822519); h3 = Math.imul(h3 ^ (h2 >>> 11) ^ r, 3266489917); }
  return 'j' + [h1, h2, h3].map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
const kindOf = (h) => (h[0] === 'j' || h[0] === 'x' ? h[0] : 's');

let ready = null;
const busy = new Map();   // saves in the last minute for each account, so nobody can flood the database

async function tooMany(db, k, max) {
  const r = await db.prepare('SELECT n, until FROM tries WHERE k = ?1').bind(k).first();
  return !!r && r.until > Date.now() && r.n >= max;
}
const count = (db, k, life) => { const t = Date.now(); return db.prepare(
  'INSERT INTO tries (k, n, until) VALUES (?1, 1, ?2) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN until > ?3 THEN n + 1 ELSE 1 END, until = CASE WHEN until > ?3 THEN until ELSE ?2 END').bind(k, t + life, t).run(); };

async function letIn(db, key) {
  const token = random(32), t = Date.now();
  await db.batch([
    db.prepare('DELETE FROM signins WHERE until < ?1').bind(t),
    db.prepare('DELETE FROM tries WHERE until < ?1').bind(t),
    db.prepare('INSERT INTO signins (print, key, until) VALUES (?1, ?2, ?3)').bind(await sha(token), key, t + STAY),
  ]);
  return token;
}
async function who(db, token) {
  if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) return null;
  const t = Date.now(), print = await sha(token);
  const r = await db.prepare('SELECT a.key, a.rev, a.ids, s.until FROM signins s JOIN accounts a ON a.key = s.key WHERE s.print = ?1 AND s.until > ?2').bind(print, t).first();
  if (r && r.until - t < STAY / 2) await db.prepare('UPDATE signins SET until = ?2 WHERE print = ?1').bind(print, t + STAY).run();
  return r;
}
const load = async (db, key) => { const r = await db.prepare('SELECT ps, rev, ids FROM accounts WHERE key = ?1').bind(key).first(); return { rev: r.rev, ids: JSON.parse(r.ids), ps: JSON.parse(r.ps) }; };

export default async function accounts(request, env, path) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...HEAD, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type' } });
  if (request.method !== 'POST') return say(405, { error: 'Not allowed' });
  const db = env.DB;
  if (!db) return say(503, { error: 'Accounts are not working right now. Try again later.' });
  try {
    if (+request.headers.get('Content-Length') > MAX) return say(413, { error: 'Too big' });
    const text = await request.text();
    if (text.length > MAX) return say(413, { error: 'Too big' });
    let m = null;
    try { m = JSON.parse(text); } catch { /* below */ }
    if (!m || typeof m !== 'object') return say(400, { error: 'Bad request' });
    if (!ready) ready = db.batch(TABLES.map((q) => db.prepare(q))).catch((e) => { ready = null; throw e; });
    await ready;
    const what = path.slice('/api/account/'.length), okPs = m.ps && typeof m.ps === 'object' && !Array.isArray(m.ps);
    const ip = 'ip:' + (await sha('tt|' + (request.headers.get('CF-Connecting-IP') || ''))).slice(0, 24);

    if (what === 'join') {
      if (!isName(m.name) || typeof m.salt !== 'string' || !/^[0-9a-f]{1,64}$/.test(m.salt) || typeof m.hash !== 'string' || !/^[0-9a-jx]{8,64}$/.test(m.hash) || !okPs) return say(400, { error: 'Bad request' });
      const key = m.name.toLowerCase(), old = await db.prepare('SELECT name, lock, proof, salt FROM accounts WHERE key = ?1').bind(key).first();
      if (old) {
        // Asked twice because the first answer got lost: it is the same account.
        if (old.salt === m.salt && !(await tooMany(db, ip, 30))) {
          if (same(await slow(m.hash, old.lock), old.proof)) return say(200, { name: old.name, token: await letIn(db, key), ...(await load(db, key)) });
          await count(db, ip, 900e3);
        }
        return say(409, { error: 'That username is already taken.' });
      }
      // A whole school can share one address, so this is high.
      if (await tooMany(db, 'new' + ip, 80)) return say(429, { error: 'Too many new accounts from here. Try again in an hour.' });
      await count(db, 'new' + ip, 3600e3);
      const lock = random(16), t = Date.now();
      const r = await db.prepare('INSERT OR IGNORE INTO accounts (key, name, kind, salt, lock, proof, ps, rev, ids, made, seen) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 1, ?8, ?9, ?9)')
        .bind(key, m.name, kindOf(m.hash), m.salt, lock, await slow(m.hash, lock), JSON.stringify(m.ps), '[]', t).run();
      if (!r.meta.changes) return say(409, { error: 'That username is already taken.' });
      return say(200, { name: m.name, token: await letIn(db, key), rev: 1, ids: [], ps: m.ps });
    }

    if (what === 'in') {
      if (typeof m.name !== 'string' || typeof m.pw !== 'string' || m.name.length > 40 || m.pw.length > 200) return say(400, { error: 'Bad request' });
      const key = m.name.trim().toLowerCase(), nk = 'name:' + key;
      if (await tooMany(db, ip, 30) || await tooMany(db, nk, 20)) return say(429, { error: 'Too many wrong passwords. Wait 15 minutes and try again.' });
      const a = await db.prepare('SELECT key, name, kind, salt, lock, proof FROM accounts WHERE key = ?1').bind(key).first();
      if (!a) return say(404, { error: 'No account' });
      if (!same(await slow(await gameHash(a.kind, a.salt, a.name, m.pw), a.lock), a.proof)) {
        await count(db, ip, 900e3); await count(db, nk, 900e3);
        return say(401, { error: 'Wrong password.' });
      }
      return say(200, { name: a.name, token: await letIn(db, key), ...(await load(db, key)) });
    }

    const a = await who(db, m.token);
    if (!a) return say(401, { error: 'Please sign in again.' });
    if (what === 'out') { await db.prepare('DELETE FROM signins WHERE print = ?1').bind(await sha(m.token)).run(); return say(200, { ok: true }); }
    if (what === 'get') return a.rev === m.rev ? say(200, { rev: a.rev }) : say(200, await load(db, a.key));
    if (what === 'put') {
      if (!okPs || !Number.isInteger(m.rev) || typeof m.id !== 'string' || !/^[0-9a-z]{6,24}$/.test(m.id)) return say(400, { error: 'Bad request' });
      const t = Date.now(), b = busy.get(a.key);
      if (b && t - b.t < 60e3) { if (++b.n > 40) return say(429, { error: 'Too fast' }); } else { if (busy.size > 5000) busy.clear(); busy.set(a.key, { t, n: 1 }); }
      const ids = [...JSON.parse(a.ids), m.id].slice(-20);
      const r = await db.prepare('UPDATE accounts SET ps = ?3, rev = rev + 1, ids = ?4, seen = ?5 WHERE key = ?1 AND rev = ?2').bind(a.key, m.rev, JSON.stringify(m.ps), JSON.stringify(ids), t).run();
      return r.meta.changes ? say(200, { rev: m.rev + 1 }) : say(409, await load(db, a.key));
    }
    return say(404, { error: 'Not found' });
  } catch (e) {
    console.warn('Accounts: ' + (e && e.message));
    return say(503, { error: 'Accounts are not working right now. Try again later.' });
  }
}
