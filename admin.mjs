// Tower Tantrum control board: watches the online rooms so the game's owner can see who is playing
// and spot signs of cheating. The server (cloudflare/worker.js) uses this file.
//
// The board is at /admin. It is locked with a password: set ADMIN_KEY as a secret in Cloudflare
// (Worker > Settings > Variables and Secrets). Without it, the board stays off.
//
// What it can see: only what players send to the online rooms (names, levels, maps, online games and chat).
// The game itself runs in each player's browser, so this can't catch every cheat. It points out the signs.
// Nothing here is saved, except kicks and bans. A ban lasts one day. A kick lasts 10 minutes, and those
// 10 minutes only count down while the kicked player has the game open, so they can't wait it out offline.
// Kicked and banned players see a warning in the game that says what they did (social.mjs sends it).

const CAMPMAX = 600;                  // the highest campaign level in the game
const TESTER = ['whiteboards'];       // names that turn on the game's tester mode (everything free)
const LOG_MAX = 300;                  // how many recent events the board keeps
const BAN_TIME = 24 * 3600e3;
const KICK_TIME = 10 * 60e3;          // a kicked player can't play online for 10 minutes of having the game open
const MODES = { coop: 'co-op', pvp: 'PvP', arch: 'Sandbox Arena' };

// A short code for an internet address, so the board never stores or shows the address itself.
export function ipCode(ip) {
  let h = 0x811c9dc5;
  for (const ch of String(ip || '?') + '|tower-tantrum') { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}

const FLAGS = {
  tester: ['red', 'Is using the tester name, which makes everything in the game free'],
  level: ['red', 'Says they are on a level higher than the game has'],
  jump: ['yellow', 'Jumped up many levels very quickly'],
  speed: ['yellow', 'Moved super fast several times (a Teleport potion can also do this)'],
  flood: ['yellow', 'Sent messages too fast (spamming, or a changed game)'],
  bad: ['red', 'Sent messages the real game never sends (could be a hacked game)'],
  names: ['yellow', 'Keeps changing their name'],
};
// The same signs, as the kicked or banned player reads them in their warning.
const YOU = {
  tester: 'You used the tester name. It makes everything in the game free, so it is only for testing.',
  level: 'Your game said you were on a level higher than the game has.',
  jump: 'You jumped up a lot of levels much faster than anyone can play them.',
  speed: 'You moved super fast, again and again.',
  flood: 'Your game sent messages much too fast (spamming).',
  bad: 'Your game sent messages the real game never sends. That happens with a hacked or changed game.',
  names: 'You kept changing your name.',
};

export class Watch {
  constructor(now = Date.now) {
    this.now = now;
    this.players = new Map();   // connection id -> player
    this.log = [];
    this.bans = new Map();      // 'ip:code' or 'id:friend code' -> { kick, name, why, until (ban), left and since (kick) }
    this.started = now();
    this.peak = 0;
    this.visits = 0;
    this.fails = new Map();     // ip code -> wrong password times
    this.kicks = [];            // connection ids the server should stop
    this.freed = [];            // connection ids whose kick or ban was just lifted
    this.turned = new Map();    // block key -> when a blocked player was last turned away
    this.onFlag = null;         // social.mjs listens, to keep cheaters off the leaderboard
    this.onChange = null;       // social.mjs listens, to tell friends right away what a player is doing
  }

  add(type, text, p) {
    this.log.push({ at: this.now(), type, text, who: p ? p.id : '' });
    if (this.log.length > LOG_MAX) this.log.splice(0, this.log.length - LOG_MAX);
  }
  label(p) { return p.name || 'A player with no name'; }

  // A new connection. Returns the kick or ban that applies to it, if there is one.
  connect(id, ip, resumed) {
    const code = ipCode(ip);
    const t = this.now();
    this.players.set(id, {
      id, code, fc: '', since: t, last: t, name: '', names: [], level: 0, levelAt: 0, map: '', where: 'title', game: '',
      mode: '', host: false, msgs: 0, floods: 0, bads: 0, speeds: [], flags: {}, pos: null, chats: 0, resumed: !!resumed,
    });
    this.visits++;
    this.peak = Math.max(this.peak, this.players.size);
    if (!resumed) this.add('join', 'Someone came online', null);
    return this.block('ip:' + code);
  }
  // The game told us who the player is (their friend code). Returns the kick or ban on that code, if any.
  identify(id, fc, name) {
    const p = this.players.get(id);
    if (!p) return null;
    p.fc = fc;
    if (name && !p.name) { p.name = name; if (!p.names.includes(name)) p.names.push(name); }
    return this.block('id:' + fc);
  }
  turnedAway(key) {
    const b = this.bans.get(key), t0 = this.turned.get(key) || 0;
    if (b && this.now() - t0 > 10 * 60e3) { this.turned.set(key, this.now()); this.add(b.kick ? 'kick' : 'ban', `${b.name} came back while ${b.kick ? 'kicked' : 'banned'} and saw the warning`); }
  }

  leave(id) {
    const p = this.players.get(id);
    if (!p) return;
    this.players.delete(id);
    this.add('leave', `${this.label(p)} went offline after ${mins(this.now() - p.since)}`, p);
  }

  flag(p, key, more) {
    if (p.flags[key]) { p.flags[key].n++; return; }
    p.flags[key] = { at: this.now(), n: 1, more: more || '' };
    if (this.onFlag) try { this.onFlag(p, key, FLAGS[key][0]); } catch { /* keep going */ }
    this.add('flag', `${this.label(p)}: ${FLAGS[key][1][0].toLowerCase() + FLAGS[key][1].slice(1)}${more ? ' (' + more + ')' : ''}`, p);
  }

  // The server's flood limit stopped a message.
  flood(id) {
    const p = this.players.get(id);
    if (p && ++p.floods % 50 === 3) this.flag(p, 'flood');
  }
  // A message the game never sends: broken, too big, or for a room that doesn't exist.
  bad(id, why) {
    const p = this.players.get(id);
    if (p && ++p.bads >= 3) this.flag(p, 'bad', why);
  }

  // Every message the server accepted.
  seen(id, m) {
    const p = this.players.get(id);
    if (!p) return;
    const was = doing(p);
    this.note(p, m);
    if (this.onChange && doing(p) !== was) try { this.onChange(p); } catch { /* keep going */ }
  }
  note(p, m) {
    p.msgs++;
    p.last = this.now();
    if (m.t === 'join' && m.r.startsWith('nr:br-')) {
      p.game = m.r.slice(6);
      if (p.where !== 'host') { p.where = 'game'; this.add('game', `${this.label(p)} joined online game ${p.game.toUpperCase()}`, p); }
    } else if (m.t === 'leave' && m.r.startsWith('nr:br-')) {
      p.game = ''; p.where = 'title'; p.host = false;
    } else if (m.t === 'p' && m.d) this.state(p, m.r, m.d);
    else if (m.t === 'm' && m.d && m.d.k === 'chat' && typeof m.d.t === 'string') {
      p.chats++;
      this.add('chat', `${this.label(p)} said: ${String(m.d.t).slice(0, 160)}`, p);
    }
  }

  // social.mjs stopped a rude chat message before anyone saw it.
  chatBlocked(id, text) {
    const p = this.players.get(id);
    if (!p) return;
    p.blocked = (p.blocked || 0) + 1;
    this.add('chat', `${this.label(p)} tried to say something rude, so it was blocked: ${String(text).slice(0, 160)}`, p);
  }

  // What a player shares with a room: their name, level, map and the online game they are in.
  state(p, room, d) {
    const g = d.g && typeof d.g === 'object' ? d.g : null;
    const name = cleanName((g && g.n) || (d.lob && d.lob.n) || (d.p && d.p.n) || '');
    if (name && name !== p.name) {
      if (p.name) this.add('name', `${p.name} changed their name to ${name}`, p);
      else this.add('name', `A player is called ${name}`, p);
      p.name = name;
      if (!p.names.includes(name)) p.names.push(name);
      if (p.names.length >= 5) this.flag(p, 'names', p.names.length + ' names');
    }
    if (TESTER.includes(p.name.toLowerCase())) this.flag(p, 'tester');

    if (room === 'lobby' && g) {
      if (g.on) {
        if (p.where === 'title') p.where = 'solo';
        const lv = Math.floor(+g.w || 0);
        if (lv) this.levelUp(p, lv);
        this.move(p, +g.x, +g.z, !!g.dead);
      } else if (p.where === 'solo') { p.where = 'title'; p.pos = null; }
    }
    if (room === 'lobby' && 'lob' in d) {
      const l = d.lob;
      if (l && typeof l === 'object') {
        const was = p.host;
        p.host = true; p.where = 'host'; p.game = String(l.c || '').slice(0, 5); p.mode = MODES[l.m] || String(l.m || '');
        if (l.map) p.map = String(l.map).slice(0, 30);
        if (!was) this.add('game', `${this.label(p)} started a ${p.mode} game, code ${p.game.toUpperCase()}`, p);
      } else if (p.host) { p.host = false; if (p.where === 'host') p.where = p.game ? 'game' : 'title'; }
    }
    if (room.startsWith('nr:br-') && d.h && typeof d.h === 'object') {
      p.host = true; p.where = 'host'; p.mode = MODES[d.h.m] || p.mode;
      if (d.h.map) p.map = String(d.h.map).slice(0, 30);
    }
  }

  levelUp(p, lv) {
    const t = this.now();
    if (lv > CAMPMAX || lv < 0) this.flag(p, 'level', 'level ' + lv);
    if (p.level && lv - p.level >= 10 && t - p.levelAt < 120e3) this.flag(p, 'jump', `${p.level} to ${lv}`);
    if (lv !== p.level) { p.level = lv; p.levelAt = t; }
  }

  move(p, x, z, dead) {
    if (!isFinite(x) || !isFinite(z)) return;
    const t = this.now(), o = p.pos;
    p.pos = { x, z, t, dead };
    if (!o || o.dead || dead) return;
    const secs = Math.max(0.1, (t - o.t) / 1000), speed = Math.hypot(x - o.x, z - o.z) / secs;
    if (speed < 90) return;
    p.speeds = p.speeds.filter((s) => t - s < 60e3);
    p.speeds.push(t);
    if (p.speeds.length >= 3) this.flag(p, 'speed');
  }

  // ---- kicks and bans ----
  // Returns the block for a key, if it is still on. A kick's time only runs while the player has the game open.
  block(key) {
    const b = this.bans.get(key);
    if (!b) return null;
    if (this.left(b) > 0) return b;
    this.bans.delete(key);
    return null;
  }
  left(b) { return b.kick ? b.left - (b.since ? this.now() - b.since : 0) : b.until - this.now(); }
  keyOf(b) { for (const [k, v] of this.bans) if (v === b) return k; return ''; }
  // A kicked player's game is open (a waiting connection) or closed again: start or stop their clock.
  jailOpen(b) {
    if (!b.kick) return;
    b.jailed = (b.jailed || 0) + 1;
    if (b.jailed === 1) b.since = this.now();
  }
  jailClose(b) {
    if (!b.kick) return;
    b.jailed = Math.max(0, (b.jailed || 0) - 1);
    if (!b.jailed && b.since) { b.left -= this.now() - b.since; b.since = null; }
  }
  why(p, reason) {
    const w = Object.keys(p.flags).map((k) => YOU[k]).filter(Boolean);
    if (reason) w.unshift(String(reason).replace(/[\u0000-\u001f<>]/g, '').slice(0, 200));
    return w.length ? w : ['You broke the rules of the game.'];
  }
  ban(id, kick, reason) {
    const p = this.players.get(id);
    if (!p) return false;
    const rec = { kick: !!kick, name: this.label(p), why: this.why(p, reason), at: this.now() };
    if (kick) { rec.left = KICK_TIME; rec.since = null; rec.jailed = 0; } else rec.until = this.now() + BAN_TIME;
    const keys = kick ? [p.fc ? 'id:' + p.fc : 'ip:' + p.code] : ['ip:' + p.code, ...(p.fc ? ['id:' + p.fc] : [])];
    for (const k of keys) {
      const old = this.block(k);
      if (kick && old && !old.kick) continue;   // a ban is stronger than a kick
      this.bans.set(k, rec);
    }
    this.add(kick ? 'kick' : 'ban', `${this.label(p)} was ${kick ? 'kicked out for 10 minutes' : 'banned for one day'}${reason ? ': ' + rec.why[0] : ''}`, p);
    for (const o of this.players.values()) if ((kick ? (p.fc ? o.fc === p.fc : o.code === p.code) : (o.code === p.code || (p.fc && o.fc === p.fc)))) this.kicks.push(o.id);
    return true;
  }
  unban(key) {
    const b = this.bans.get(key);
    if (!b) return false;
    const keys = [];
    for (const [k, v] of [...this.bans]) if (v === b) { this.bans.delete(k); this.turned.delete(k); keys.push(k); }
    // Their game may still be open and waiting: it is told right away (social.mjs).
    for (const p of this.players.values()) if (keys.includes('id:' + p.fc) || keys.includes('ip:' + p.code)) this.freed.push(p.id);
    this.add('ban', `${b.name} was ${b.kick ? 'let back in' : 'unbanned'}`);
    return true;
  }
  kick(id, reason) { return this.ban(id, true, reason); }
  takeKicks() { const k = this.kicks; this.kicks = []; return k; }
  takeFreed() { const k = this.freed; this.freed = []; return k; }
  // Kicks and bans as they are saved, and read back.
  saveBans() { return [...this.bans].map(([k, b]) => [k, { ...b, left: b.kick ? this.left(b) : undefined, since: null, jailed: 0 }]); }
  loadBans(list) {
    const objs = new Map();
    for (const [k, b] of list || []) {
      const id = JSON.stringify(b);
      if (!objs.has(id)) objs.set(id, { ...b, jailed: 0, since: null });
      this.bans.set(k, objs.get(id));
    }
  }

  // ---- the board's password ----
  // Returns 'ok', 'wrong', 'locked' or 'off'.
  check(key, given, ip) {
    if (!key) return 'off';
    const code = ipCode(ip), t = this.now();
    const f = (this.fails.get(code) || []).filter((x) => t - x < 15 * 60e3);
    if (f.length >= 8) return 'locked';
    if (typeof given === 'string' && same(given, key)) { this.fails.delete(code); return 'ok'; }
    f.push(t);
    if (this.fails.size > 2000) this.fails.clear();
    this.fails.set(code, f);
    return 'wrong';
  }

  // The kick or ban a player is under right now, for the board's Unban button.
  under(p) {
    for (const k of [p.fc && 'id:' + p.fc, 'ip:' + p.code]) {
      const b = k && this.block(k);
      if (b) return { code: k, kick: b.kick, left: this.left(b) };
    }
    return null;
  }

  // Everything the board shows.
  report() {
    const t = this.now();
    const players = [...this.players.values()].map((p) => ({
      id: p.id, fc: p.fc, name: p.name, names: p.names, level: p.level, map: p.map, where: p.where, game: p.game.toUpperCase(),
      mode: p.mode, for: t - p.since, idle: t - p.last, msgs: p.msgs, chats: p.chats, blocked: p.blocked || 0, resumed: p.resumed, ban: this.under(p),
      flags: Object.entries(p.flags).map(([k, f]) => ({ key: k, color: FLAGS[k][0], text: FLAGS[k][1], more: f.more, n: f.n, at: f.at })),
    }));
    const games = new Map();
    for (const p of players) if (p.game) {
      const g = games.get(p.game) || { code: p.game, mode: '', map: '', players: [] };
      g.players.push(p.name || 'No name');
      if (p.where === 'host') { g.mode = p.mode; g.map = p.map; g.host = p.name || 'No name'; }
      games.set(p.game, g);
    }
    const bans = [], seen = new Set();
    for (const [k] of [...this.bans]) {
      const b = this.block(k);
      if (!b || seen.has(b)) continue;
      seen.add(b);
      const fcs = [...this.bans].filter(([x, v]) => v === b && x.startsWith('id:')).map(([x]) => x.slice(3));
      bans.push({ code: k, fcs, name: b.name, kick: b.kick, left: this.left(b), waiting: !!(b.kick && b.since), why: b.why });
    }
    return {
      now: t, up: t - this.started, visits: this.visits, peak: this.peak, players, games: [...games.values()],
      log: this.log.slice(-150).reverse(), bans,
    };
  }

  // Answers the board's requests. Returns { status, body }. The server closes the players in takeKicks().
  api(path, method, body, key, given, ip) {
    if (path === '/api/admin/how') return { status: 200, body: { mail: false } };
    const ok = this.check(key, given, ip);
    if (ok === 'off') return { status: 503, body: { error: 'The control board is off. Set ADMIN_KEY on the server to turn it on.' } };
    if (ok === 'locked') return { status: 429, body: { error: 'Too many wrong passwords. Wait 15 minutes, then try again.' } };
    if (ok === 'wrong') return { status: 401, body: { error: 'Wrong password.' } };
    if (path === '/api/admin/players' && method === 'GET') return { status: 200, players: true };   // social.mjs has the list
    if (path === '/api/admin/report' && method === 'GET') return { status: 200, body: this.report() };
    if (method !== 'POST' || !body || typeof body !== 'object') return { status: 400, body: { error: 'Something went wrong.' } };
    const id = String(body.id || '');
    let done = false;
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    if (path === '/api/admin/kick') done = this.kick(id, reason);
    else if (path === '/api/admin/ban') done = this.ban(id, false, reason);
    else if (path === '/api/admin/unban') done = this.unban(id);
    else return { status: 404, body: { error: 'Not found.' } };
    return done ? { status: 200, body: { ok: true } } : { status: 404, body: { error: path === '/api/admin/unban' ? 'That player is not kicked or banned any more.' : 'That player is not online any more.' } };
  }
}

// What friends see a player doing.
function doing(p) { return [p.where, p.game, p.mode, p.where === 'solo' ? p.level : 0].join('|'); }
function same(a, b) {
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
function cleanName(s) { return String(s).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 20); }
function mins(ms) { const m = Math.round(ms / 60e3); return m < 1 ? 'less than a minute' : m === 1 ? '1 minute' : m + ' minutes'; }

// The board's page.
export const PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
<title>Tower Tantrum control board</title>
<link rel="icon" sizes="48x48" href="/app/icon-48.png?v=7">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700;900&family=Rubik:wght@400;500;700&display=swap" rel="stylesheet">
<style>
:root{--ink:#14212b;--paper:#fbf6ea;--tan:#efe5cf;--red:#c0322f;--soft:#5b6770;--line:#d9ccb0;--yel:#b07a00;--ok:#2f7d3a}
*{box-sizing:border-box}[hidden]{display:none!important}
body{margin:0;background:#22313c;color:var(--ink);font:400 15px/1.45 Rubik,system-ui,sans-serif;padding:16px 12px 40px}
main{max-width:1000px;margin:0 auto;display:grid;gap:16px}
.card{background:var(--paper);border:3px solid var(--ink);border-radius:12px;box-shadow:0 5px 0 var(--ink);padding:16px 18px}
h1{margin:0;font:900 26px/1.1 Cinzel,Georgia,serif;color:#fff}h1 em{font-style:normal;color:#ffb3a8}
h2{margin:0 0 10px;font:700 17px Cinzel,Georgia,serif}
.top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.top p{margin:4px 0 0;color:#c9d4db;font-size:13px}
.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.tile{background:var(--paper);border:3px solid var(--ink);border-radius:12px;padding:10px 12px}
.tile b{display:block;font:700 28px/1.1 Rubik,sans-serif;font-variant-numeric:tabular-nums}.tile span{font-size:13px;color:var(--soft)}
.tile.warn b{color:var(--red)}
button{font:700 13px Rubik,sans-serif;border:2px solid var(--ink);border-radius:8px;background:var(--tan);color:var(--ink);padding:6px 10px;cursor:pointer;min-height:34px}
button.red{background:var(--red);color:#fff}button.free{background:var(--ok);color:#fff;font-size:15px;padding:8px 18px;min-height:40px}
.tag{display:inline-block;margin-left:8px;padding:1px 8px;border-radius:6px;background:var(--red);color:#fff;font:700 12px Rubik,sans-serif;vertical-align:2px}button:disabled{opacity:.5}
input{font:500 16px Rubik,sans-serif;padding:9px 10px;border:2px solid var(--ink);border-radius:8px;width:100%;margin:6px 0 10px}
.row{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:start;padding:10px 0;border-top:1px solid var(--line)}
.row:first-of-type{border-top:0}
.nm{font-weight:700;font-size:16px}.sub{color:var(--soft);font-size:13px}
.acts{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.flag{display:block;margin-top:5px;font-size:13px;font-weight:500;padding:3px 8px;border-radius:6px;border-left:4px solid}
.flag.red{background:#fbe3df;border-color:var(--red)}.flag.yellow{background:#fbf0d2;border-color:var(--yel)}
.empty{color:var(--soft);margin:0}
.log{list-style:none;margin:0;padding:0;max-height:420px;overflow:auto}
.log li{padding:6px 0;border-top:1px solid var(--line);font-size:14px;display:grid;grid-template-columns:64px 1fr;gap:8px}
.log li:first-child{border-top:0}.log time{color:var(--soft);font-variant-numeric:tabular-nums}
.log .flag-t,.log .ban-t,.log .kick-t{color:var(--red);font-weight:500}.log .chat-t{color:#2a4f8a}
.filters{display:flex;gap:6px;flex-wrap:wrap;margin:-2px 0 8px}.filters button[aria-pressed=true]{background:var(--ink);color:#fff}
.note{font-size:13px;color:var(--soft);margin:8px 0 0}
#err{color:var(--red);font-weight:500;margin:0}
.dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--ok);margin-right:6px}
.dot.off{background:#b9b0a0}
@media(max-width:640px){.tiles{grid-template-columns:repeat(2,1fr)}.row{grid-template-columns:1fr}.acts{justify-content:flex-start}}
</style>
</head>
<body>
<main>
  <div class="top"><div><h1>Tower Tantrum <em>control board</em></h1><p id="status">Not signed in</p></div>
    <button id="out" hidden>Sign out</button></div>

  <section class="card" id="login">
    <h2>Sign in</h2>
    <div id="ml" hidden><button class="red" id="ml-go" type="button">EMAIL ME A SIGN-IN LINK</button>
    <p class="note" id="ml-note">The email goes to the game's owner. You can open it on any device.</p>
    <form id="pf" hidden><label for="pin">Code from the email</label><input id="pin" maxlength="9" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="ABC-234" required>
    <button class="red" type="submit">SIGN IN</button></form></div>
    <form id="lf" hidden><label for="key">Password</label><input id="key" type="password" autocomplete="current-password" required>
    <button class="red" type="submit">OPEN THE BOARD</button></form>
    <p id="err" role="alert"></p>
    <p class="note" id="lf-note" hidden>This is the password saved as ADMIN_KEY on the server. Only the game's owner should know it.</p>
  </section>

  <div id="board" hidden style="display:grid;gap:16px">
    <div class="tiles">
      <div class="tile"><b id="t-on">0</b><span>online now</span></div>
      <div class="tile"><b id="t-games">0</b><span>online games</span></div>
      <div class="tile" id="t-flag-box"><b id="t-flag">0</b><span>need a look</span></div>
      <div class="tile"><b id="t-visits">0</b><span>visits since the server woke</span></div>
    </div>
    <section class="card" id="flagged-card" hidden><h2>Need a look</h2><div id="flagged"></div>
      <p class="note">These are signs, not proof. A player with a red sign is the most likely to be cheating.</p></section>
    <section class="card"><h2>Players online</h2><div id="players"></div></section>
    <section class="card"><h2>Kicked and banned players <span id="b-n"></span></h2><div id="bans"></div>
      <p class="note">Press Unban to let a player back in early. If their game is open, it lets them back online by itself within about a minute. A kick stops that player playing online for 10 minutes, and the time only counts down while their game is open. A ban blocks their internet connection for one day. Both show the player a warning that says what they did. Everyone on the same Wi-Fi is blocked too, so ban only when you are sure.</p></section>
    <section class="card"><h2>All players <span id="a-n"></span></h2>
      <div class="afind"><input id="a-q" type="search" placeholder="Search a name or friend code" aria-label="Search all players">
      <div class="filters" id="a-s"><button data-s="seen" aria-pressed="true">Last seen</button><button data-s="lv" aria-pressed="false">Highest level</button><button data-s="n" aria-pressed="false">Name</button></div></div>
      <div id="all"><p class="empty">Loading…</p></div><button id="a-more" hidden>Show more</button>
      <p class="note">Everyone who has played while connected to the internet since these lists began in v6.78, online or not.</p></section>
    <section class="card"><h2>Online games</h2><div id="games"></div></section>
    <section class="card"><h2>What happened</h2>
      <div class="filters" id="filters"><button data-f="all" aria-pressed="true">Everything</button><button data-f="flag" aria-pressed="false">Warnings</button><button data-f="chat" aria-pressed="false">Chat</button><button data-f="game" aria-pressed="false">Games</button><button data-f="join" aria-pressed="false">Coming and going</button></div>
      <ul class="log" id="log"></ul>
      <p class="note">The list starts fresh when the server goes to sleep.</p></section>
    <p class="note" style="color:#c9d4db">The board can only see what players send to the online rooms. The game runs on each player's own device, so it can't catch every cheat.</p>
  </div>
</main>
<script>
var KEY='',LINK=(/^#link=([0-9a-f]{64})$/.exec(location.hash)||[])[1]||'';try{KEY=localStorage.getItem('tt-admin-in')||sessionStorage.getItem('tt-admin')||''}catch(e){}
if(LINK)history.replaceState(null,'','/admin');
var $=function(id){return document.getElementById(id)},filter='all',last=null,timer=null,busy=false;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function ago(ms){var s=Math.round(ms/1000);if(s<60)return s+' s';var m=Math.round(s/60);if(m<60)return m+' min';var h=Math.floor(m/60);return h+' h '+(m%60)+' min'}
function clock(t){var d=new Date(t);return d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}
function call(path,body){return fetch(path,{method:body?'POST':'GET',headers:Object.assign({'Authorization':'Bearer '+KEY},body?{'Content-Type':'application/json'}:{}),body:body?JSON.stringify(body):undefined,cache:'no-store'})
  .then(function(r){return r.json().catch(function(){return{}}).then(function(d){if(!r.ok)throw{status:r.status,msg:d.error||'The server did not answer.'};return d})})}
var WHERE={title:'On the title screen',solo:'Playing solo',host:'Hosting an online game',game:'In an online game'};
function where(p){var w=WHERE[p.where]||'Online';if(p.game)w+=' '+p.game;if(p.mode)w+=' ('+p.mode+')';return w}
function tag(b){return '<span class="tag">'+(b.kick?'KICKED':'BANNED')+' · '+ago(b.left)+' left</span>'}
function free(b,n){return '<button class="free" data-unban="'+esc(b.code)+'" aria-label="Unban '+esc(n||'this player')+'">Unban</button>'}
function banOf(fc){return last&&last.bans.filter(function(b){return(b.fcs||[]).indexOf(fc)>=0})[0]}
function playerRow(p){var n=p.name?esc(p.name):'<i>No name yet</i>';
  var bits=[where(p)];if(p.level)bits.push('level '+p.level);if(p.map)bits.push(esc(p.map));bits.push('online '+ago(p.for)+(p.resumed?'+':''));if(p.fc)bits.push('friend code '+esc(p.fc));if(p.blocked)bits.push(p.blocked+' rude chat message'+(p.blocked>1?'s':'')+' blocked');
  if(p.names.length>1)bits.push('also called '+esc(p.names.filter(function(x){return x!==p.name}).join(', ')));
  var f=p.flags.map(function(x){return '<span class="flag '+x.color+'">'+esc(x.text)+(x.more?' ('+esc(x.more)+')':'')+'</span>'}).join('');
  return '<div class="row"><div><div class="nm"><span class="dot'+(p.idle>60000?' off':'')+'"></span>'+n+(p.ban?tag(p.ban):'')+'</div><div class="sub">'+bits.join(' · ')+'</div>'+f+'</div>'+
    '<div class="acts">'+(p.ban?free(p.ban,p.name):'')+(p.ban?'':'<button data-kick="'+esc(p.id)+'">Kick 10 min</button>')+(p.ban&&!p.ban.kick?'</div></div>':'<button class="red" data-ban="'+esc(p.id)+'">Ban 1 day</button></div></div>')}
function draw(d){last=d;
  $('t-on').textContent=d.players.length;$('t-games').textContent=d.games.length;$('t-visits').textContent=d.visits;
  var fl=d.players.filter(function(p){return p.flags.length}).sort(function(a,b){return b.flags.filter(function(x){return x.color=='red'}).length-a.flags.filter(function(x){return x.color=='red'}).length});
  $('t-flag').textContent=fl.length;$('t-flag-box').className='tile'+(fl.length?' warn':'');
  $('flagged-card').hidden=!fl.length;$('flagged').innerHTML=fl.map(playerRow).join('');
  var ps=d.players.slice().sort(function(a,b){return(a.name||'~').localeCompare(b.name||'~')});
  $('players').innerHTML=ps.length?ps.map(playerRow).join(''):'<p class="empty">Nobody is online right now.</p>';
  $('games').innerHTML=d.games.length?d.games.map(function(g){return '<div class="row"><div><div class="nm">Game '+esc(g.code)+(g.mode?' · '+esc(g.mode):'')+'</div><div class="sub">'+(g.map?esc(g.map)+' · ':'')+esc(g.players.join(', '))+(g.host?' · host: '+esc(g.host):'')+'</div></div></div>'}).join(''):'<p class="empty">No online games right now.</p>';
  var lg=d.log.filter(function(e){return filter=='all'||e.type==filter||(filter=='flag'&&(e.type=='ban'||e.type=='kick'))||(filter=='join'&&e.type=='leave')||(filter=='game'&&e.type=='name')});
  $('log').innerHTML=lg.length?lg.map(function(e){return '<li><time>'+clock(e.at)+'</time><span class="'+e.type+'-t">'+esc(e.text)+'</span></li>'}).join(''):'<li><span class="empty">Nothing yet.</span></li>';
  $('bans').innerHTML=d.bans.length?d.bans.map(function(b){return '<div class="row"><div><div class="nm">'+esc(b.name)+'</div><div class="sub">'+(b.kick?'Kicked · '+ago(b.left)+' left'+(b.waiting?' (counting down, their game is open)':' (paused until they open the game)'):'Banned · '+ago(b.left)+' left')+'</div><div class="sub">'+esc((b.why||[]).join(' '))+'</div></div><div class="acts">'+free(b,b.name)+'</div></div>'}).join(''):'<p class="empty">Nobody is kicked or banned right now. When someone is, their Unban button shows up here.</p>';
  $('b-n').textContent=d.bans.length?'('+d.bans.length+')':'';drawAll();
  $('status').textContent='Live · updated '+clock(d.now)+' · server awake for '+ago(d.up)+' · most online at once: '+d.peak}
function load(){if(busy)return;busy=true;call('/api/admin/report').then(function(d){$('login').hidden=true;$('board').hidden=false;$('out').hidden=false;draw(d);loadAll(d)})
  .catch(function(e){if(e&&(e.status==401||e.status==429||e.status==503)){signOut(e.msg)}else $('status').textContent='Can\\'t reach the server. Trying again…'})
  .then(function(){busy=false})}
var ALL=null,allAt=0,sortBy='seen',shown=50,onKey='';
function seen(p){if(p.on)return 'online now';if(!p.s)return 'last seen before Dec 28, 2026';var m=(ALL.now-p.s)/60000;
  return 'last seen '+(m<1?'just now':m<60?Math.floor(m)+' min ago':m<1440?Math.floor(m/60)+' h ago':new Date(p.s).toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'}))}
function drawAll(){if(!ALL)return;var q=$('a-q').value.trim().toLowerCase();
  var L=ALL.list.filter(function(p){return !q||String(p.n).toLowerCase().indexOf(q)>=0||p.c.toLowerCase()===q});
  if(sortBy=='lv')L.sort(function(a,b){return b.lv-a.lv||b.xp-a.xp});else if(sortBy=='n')L.sort(function(a,b){return String(a.n).localeCompare(String(b.n))});else L.sort(function(a,b){return(b.on||0)-(a.on||0)||b.s-a.s||b.lv-a.lv});
  $('a-n').textContent='('+ALL.total+')';$('a-more').hidden=L.length<=shown;
  $('all').innerHTML=L.length?L.slice(0,shown).map(function(p){var b=banOf(p.c),bits=[seen(p)];if(p.lv)bits.push('level '+p.lv);if(p.xp)bits.push(Number(p.xp).toLocaleString()+' XP');if(p.a)bits.push('first played '+new Date(p.a).toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'}));bits.push('friend code '+esc(p.c));
    return '<div class="row"><div><div class="nm"><span class="dot'+(p.on?'':' off')+'"></span>'+esc(p.n||'Player')+(b?tag(b):'')+'</div><div class="sub">'+bits.join(' · ')+'</div></div>'+(b?'<div class="acts">'+free(b,p.n)+'</div>':'')+'</div>'}).join(''):'<p class="empty">'+(q?'No player matches that.':'No players yet.')+'</p>'}
function loadAll(d){var k=d.players.map(function(p){return p.fc}).sort().join();if(k===onKey&&Date.now()-allAt<60000)return;onKey=k;allAt=Date.now();
  call('/api/admin/players').then(function(x){ALL=x;drawAll()}).catch(function(){if(!ALL)$('all').innerHTML='<p class="empty">The list did not load. Trying again soon.</p>'})}
$('a-q').oninput=function(){shown=50;drawAll()};$('a-more').onclick=function(){shown+=100;drawAll()};
$('a-s').onclick=function(e){var b=e.target.closest('button');if(!b)return;sortBy=b.dataset.s;[].forEach.call(this.children,function(x){x.setAttribute('aria-pressed',x===b)});drawAll()};
function start(){clearInterval(timer);load();timer=setInterval(load,3000)}
function signOut(msg){clearInterval(timer);KEY='';try{sessionStorage.removeItem('tt-admin');localStorage.removeItem('tt-admin-in')}catch(e){}$('board').hidden=true;$('login').hidden=false;$('out').hidden=true;$('status').textContent='Not signed in';$('err').textContent=msg||''}
$('lf').onsubmit=function(e){e.preventDefault();KEY=$('key').value;try{sessionStorage.setItem('tt-admin',KEY)}catch(_){}$('err').textContent='';start()};
$('out').onclick=function(){if(MAIL)call('/api/admin/leave',{}).catch(function(){});signOut('')};
var MAIL=false;
var ASK=null;try{ASK=JSON.parse(sessionStorage.getItem('tt-ask')||'null')}catch(e){}
function setAsk(a){ASK=a;try{a?sessionStorage.setItem('tt-ask',JSON.stringify(a)):sessionStorage.removeItem('tt-ask')}catch(e){}}
function ask(){if(ASK&&Date.now()-ASK.at>15*60000)setAsk(null);var w=ASK&&!LINK;$('pf').hidden=!w;$('ml-go').className=w?'':'red';$('ml-go').textContent=LINK?'OPEN THE BOARD':w?'SEND A NEW EMAIL':'EMAIL ME A SIGN-IN LINK';
  $('ml-note').textContent=LINK?'Press the button to finish signing in on this device.':w?'Sent! Type the code from the email here. If the email is on this device, you can click its link instead. Look in spam if it is not there in a minute.':"The email goes to the game's owner. You can open it on any device."}
function letIn(d){setAsk(null);KEY=d.key;try{localStorage.setItem('tt-admin-in',KEY)}catch(_){}$('pin').value='';start()}
$('pf').onsubmit=function(e){e.preventDefault();var b=this.querySelector('button');if(b.disabled||!ASK)return;b.disabled=true;$('err').textContent='';
  call('/api/admin/enter',{id:ASK.id,pin:$('pin').value}).then(letIn).catch(function(x){$('err').textContent=x.msg||'The server did not answer. Try again.';$('pin').select()}).then(function(){b.disabled=false;ask()})};
fetch('/api/admin/how',{cache:'no-store'}).then(function(r){return r.json()}).catch(function(){return{}}).then(function(d){MAIL=!!d.mail;$('ml').hidden=!MAIL;$('lf').hidden=$('lf-note').hidden=MAIL;ask()});
$('ml-go').onclick=function(){var b=this;b.disabled=true;$('err').textContent='';
  (LINK?call('/api/admin/enter',{code:LINK}).then(letIn)
    :call('/api/admin/link',{}).then(function(d){setAsk({id:d.id,at:Date.now()});ask();$('pin').focus()}))
  .catch(function(e){$('err').textContent=e.msg||'The server did not answer. Try again.'}).then(function(){LINK='';b.disabled=false;ask()})};
$('filters').onclick=function(e){var b=e.target.closest('button');if(!b)return;filter=b.dataset.f;[].forEach.call(this.children,function(x){x.setAttribute('aria-pressed',x===b)});if(last)draw(last)};
document.addEventListener('click',function(e){var b=e.target.closest('button[data-kick],button[data-ban],button[data-unban]');if(!b)return;
  var act=b.dataset.kick?'kick':b.dataset.ban?'ban':'unban',id=b.dataset.kick||b.dataset.ban||b.dataset.unban;
  var p=last&&last.players.filter(function(x){return x.id==id})[0],nm=p&&p.name||'this player';
  var reason='';
  if(act!='unban'){reason=prompt((act=='ban'?'Ban '+nm+' from online play for one day? Anyone on the same Wi-Fi is blocked too.':'Kick '+nm+' out of online play for 10 minutes? The time only counts down while their game is open.')+'\\n\\nWhy? They will see this in their warning, along with any warning signs. You can leave it empty.','');if(reason===null)return}
  b.disabled=true;call('/api/admin/'+act,{id:id,reason:reason}).then(load).catch(function(err){alert(err.msg||'That didn\\'t work.');b.disabled=false})});
if(KEY&&!LINK)start();
</script>
</body>
</html>`;
