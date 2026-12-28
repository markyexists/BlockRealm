// Tower Tantrum online extras: the leaderboard, friends, and the warning kicked or banned players see.
// Both servers use this file: server.js (Render) and cloudflare/worker.js. They pass in how to send
// messages, close connections and save things, and call connect(), message() and closed().
//
// Each player has a friend code, like K7Q2MX, made from a secret key the game keeps on the player's device.
// The server never sees the code being typed in by anyone but its owner's game, so nobody can pretend to be someone else.

import { ipCode } from './admin.mjs';

const CAMPMAX = 600;
const TESTER = ['whiteboards'];
const LB_KEEP = 100, LB_SHOW = 50;
const MAX_FRIENDS = 100, MAX_ASKS = 50;
const CODE = /^[A-Z0-9]{6}$/;
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // no 0/O or 1/I, so codes are easy to read out

// Same word filter as the game's chat.
const BAD = /(^|[^a-z])(f+u+c+k+|s+h+i+t+|b+i+t+c+h+|c+u+n+t+|d+i+c+k+s?([^a-z]|$)|c+o+c+k+s?([^a-z]|$)|p+u+s+s+y+|p+o+r+n+|n+i+g+g+|f+a+g+(s|g|o)?|r+e+t+a+r+d+|w+h+o+r+e+|s+l+u+t+|r+a+p+e+([^a-z]|$)|k+y+s+([^a-z]|$)|a+s+s+h+o+l+e+)|fuck|asshole|nigg(er|a)|kill (yo)?ur ?self/;
const plain = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[013457@$!]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' }[c]));
const isBad = (s) => BAD.test(plain(s)) || BAD.test(plain(s).replace(/[._*\-\s]/g, ''));
// Mean words aimed at other players. The game blocks the same words before sending (index.html, MEAN).
const MEAN = /(^|[^a-z])(idiot|moron|loser|dumbass|shut ?up|stfu|hate (you|u)|go die|(you|u|ur|youre|your|ure)( are| r| a| an| so| such a| really)* (trash|garbage|ugly|fat|bad|noob|suck|sucks|annoying|worst|useless|stupid|dumb|idiot|loser))([^a-z]|$)/;
const MASKED = /(^|[^a-z])(f[^a-z\s]{1,3}c?k|sh[^a-z\s]{1,2}t|b[^a-z\s]{1,2}tch|a[^a-z\s]{1,2}hole)/;
// True for a chat message that shouldn't be sent: swearing, slurs or mean words.
export const offensive = (s) => isBad(String(s || '')) || MASKED.test(String(s || '').toLowerCase()) || MEAN.test(plain(String(s || '')).replace(/[^a-z' ]+/g, ' ').replace(/'/g, ''));
function cleanName(s) {
  const n = String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff<>]/g, '').trim().slice(0, 14);
  return !n || isBad(n) ? 'Player' : n;
}

// The friend code that belongs to a secret key.
export function friendCode(key) {
  let a = 0x811c9dc5, b = 0x01000193 ^ 0x9e3779b9;
  for (const ch of String(key) + '|tt-friends') {
    const c = ch.charCodeAt(0);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b ^ c, 0x5bd1e995) >>> 0;
  }
  let out = '', n = a, m = b;
  for (let i = 0; i < 6; i++) { out += ABC[(n ^ m) & 31]; n = Math.floor(n / 32); m = (m >>> 5) | ((m & 31) << 27); }
  return out;
}

const WHERE = { title: 'On the title screen', solo: 'Playing solo', host: 'Hosting an online game', game: 'In an online game' };

export class Hub {
  // watch: the control board's Watch. store: { get(key), put(key, value) } (may return promises).
  // board (optional): { save([scores]), drop(code) }, a second copy of the scores for the website.
  // send(c, msg), close(c), leaveAll(c), find(id) -> client. Each client has an id.
  constructor({ watch, store, board = null, send, close, leaveAll, find, now = Date.now }) {
    Object.assign(this, { watch, store, board, send, close, leaveAll, find, now });
    this.lb = [];
    this.unsaved = new Map();     // friend code -> score on its way to the website's board
    this.users = new Map();       // friend code -> { n, f: [codes], i: [asks to me], o: [my asks] }
    this.online = new Map();      // friend code -> Set of clients
    this.ready = this.load();
    this.watching = new Set();    // clients with the leaderboard open
    this.soon = new Map();        // things to send in a moment, so quick changes go out together
    this.invites = new Map();     // 'from>to' -> when, so nobody can spam invites
    watch.onChange = (p) => { if (p.fc) this.later('f:' + p.fc, 150, () => { this.tellFriends(p.fc); this.pushFriends(p.fc); }); };
    watch.onFlag = (p, key, color) => { if (color === 'red' && p.fc) this.dropScore(p.fc); };
  }

  async load() {
    try {
      this.lb = (await this.store.get('lb')) || [];
      this.watch.loadBans(await this.store.get('bans'));
      // The first time there is a website board, give it the scores we already have.
      if (this.board && !(await this.store.get('boardFilled')) && (!this.lb.length || await this.board.save(this.lb))) await this.store.put('boardFilled', true);
    } catch { /* start empty */ }
  }
  saveBans() { try { return this.store.put('bans', this.watch.saveBans()); } catch { return null; } }

  async user(code, make) {
    let u = this.users.get(code);
    if (!u) {
      try { u = await this.store.get('u:' + code); } catch { u = null; }
      if (!u && !make) return null;
      u = u || { n: 'Player', f: [], i: [], o: [] };
      this.users.set(code, u);
      if (this.users.size > 5000) for (const k of this.users.keys()) { if (!this.online.has(k)) { this.users.delete(k); break; } }
    }
    return u;
  }
  saveUser(code) { const u = this.users.get(code); if (u) try { return this.store.put('u:' + code, u); } catch { /* skip */ } return null; }

  // Runs something once, shortly, however many times it is asked for in between.
  later(key, ms, fn) {
    if (this.soon.has(key)) return;
    this.soon.set(key, setTimeout(() => { this.soon.delete(key); try { fn(); } catch { /* keep going */ } }, ms));
  }

  // ---- connections ----
  connect(c, ip) {
    const b = this.watch.connect(c.id, ip);
    if (b) this.jail(c, b);
  }

  // A kicked or banned player: out of every room, and their game shows the warning.
  jail(c, b) {
    if (c.jail) return;
    c.jail = b;
    this.leaveAll(c);
    this.goOffline(c);
    this.watch.jailOpen(b);
    this.watch.turnedAway(this.watch.keyOf(b));
    this.send(c, { t: 'blocked', kick: b.kick, left: Math.max(0, this.watch.left(b)), why: b.why });
    // A banned player's game doesn't need to stay connected. A kicked player's does: that is their clock running.
    if (!b.kick) this.close(c);
  }

  // Stops the players the board kicked or banned. Call after each board request.
  applyKicks() {
    let any = false;
    for (const id of this.watch.takeKicks()) {
      const c = this.find(id), p = this.watch.players.get(id);
      if (!c || !p) continue;
      const b = this.watch.block('id:' + p.fc) || this.watch.block('ip:' + p.code);
      if (b) { this.jail(c, b); any = true; if (p.fc) this.dropScore(p.fc); }
    }
    return any;
  }

  // Returns true if the message was for this file (the relay should not handle it).
  message(c, m) {
    if (c.jail) {
      // Time's up: the game reconnects and gets back in.
      if (m.t === 'again' && this.watch.left(c.jail) <= 0) this.close(c);
      return true;
    }
    // A rude chat message: nobody gets it, and the sender's game shows a friendly reminder.
    if (m.t === 'm' && m.d && m.d.k === 'chat' && offensive(m.d.t)) {
      this.watch.chatBlocked(c.id, m.d.t);
      this.send(c, { t: 'chatwarn' });
      return true;
    }
    if (m.t === 'me') { this.ready.then(() => this.me(c, m)); return true; }
    // The leaderboard: 'off' means the player closed it. While it is open, changes arrive by themselves.
    if (m.t === 'lb') {
      if (m.off) this.watching.delete(c); else { this.watching.add(c); this.ready.then(() => this.sendBoard(c)); }
      return true;
    }
    if (m.t === 'fr') { this.ready.then(() => this.friends(c, m)); return true; }
    return false;
  }

  closed(c) {
    if (c.jail) { this.watch.jailClose(c.jail); this.saveBans(); }
    this.goOffline(c);
  }

  goOffline(c) {
    this.watching.delete(c);
    if (!c.fc) return;
    const set = this.online.get(c.fc);
    if (set) { set.delete(c); if (!set.size) { this.online.delete(c.fc); this.tellFriends(c.fc); } }
  }

  // ---- who the player is, and their score ----
  async me(c, m) {
    if (typeof m.k !== 'string' || m.k.length < 16 || m.k.length > 64) return;
    const fc = friendCode(m.k), name = cleanName(m.n);
    if (c.fc && c.fc !== fc) this.goOffline(c);
    c.fc = fc;
    const b = this.watch.identify(c.id, fc, name);
    if (b) return this.jail(c, b);
    const u = await this.user(fc, true);
    if (u.n !== name) { u.n = name; this.saveUser(fc); }
    const first = !this.online.has(fc);
    if (!this.online.has(fc)) this.online.set(fc, new Set());
    this.online.get(fc).add(c);
    this.send(c, { t: 'you', c: fc });
    if (first) this.tellFriends(fc);
    this.pushFriends(fc);
    this.score(c, fc, name, m.lv, m.xp);
  }

  score(c, fc, name, lv, xp) {
    lv = Math.floor(+lv || 0); xp = Math.max(0, Math.floor(+xp || 0));
    const p = this.watch.players.get(c.id);
    const red = p && Object.keys(p.flags).some((k) => ['tester', 'level', 'bad'].includes(k));
    if (TESTER.includes(name.toLowerCase()) || red || lv > CAMPMAX) return this.dropScore(fc);
    if (lv < 1) return;
    const old = this.lb.find((e) => e.c === fc);
    // The website keeps every player, not only the top ones. Sent once per visit, and when something changes.
    if (this.board && c.sent !== name + lv + '/' + xp) {
      c.sent = name + lv + '/' + xp;
      this.unsaved.set(fc, { c: fc, n: name, lv, xp, at: this.now() });
      this.later('board', 3000, () => { const list = [...this.unsaved.values()]; this.unsaved.clear(); if (list.length) this.board.save(list); });
    }
    if (old && old.n === name && old.lv === lv && old.xp === xp) return;
    if (old) Object.assign(old, { n: name, lv, xp, at: this.now() });
    else this.lb.push({ c: fc, n: name, lv, xp, at: this.now() });
    this.lb.sort((a, b) => b.lv - a.lv || b.xp - a.xp || a.at - b.at);
    if (this.lb.length > LB_KEEP) this.lb.length = LB_KEEP;
    this.boardChanged();
    try { this.store.put('lb', this.lb); } catch { /* skip */ }
  }
  boardChanged() { if (this.watching.size) this.later('lb', 400, () => { for (const c of this.watching) this.sendBoard(c); }); }
  dropScore(fc) {
    this.unsaved.delete(fc);
    if (this.board) this.board.drop(fc);
    const i = this.lb.findIndex((e) => e.c === fc);
    if (i < 0) return;
    this.lb.splice(i, 1);
    this.boardChanged();
    try { this.store.put('lb', this.lb); } catch { /* skip */ }
  }

  sendBoard(c) {
    const rank = c.fc ? this.lb.findIndex((e) => e.c === c.fc) + 1 : 0;
    this.send(c, {
      t: 'lb', rank, size: this.lb.length,
      list: this.lb.slice(0, LB_SHOW).map((e) => ({ c: e.c, n: e.n, lv: e.lv, xp: e.xp, on: this.online.has(e.c) ? 1 : 0 })),
    });
  }

  // ---- friends ----
  status(code) {
    const set = this.online.get(code);
    if (!set || !set.size) return { on: 0 };
    let best = null;
    for (const c of set) { const p = this.watch.players.get(c.id); if (p && (!best || p.where !== 'title')) best = p; }
    if (!best) return { on: 1 };
    let mode = best.mode;
    if (best.game && !mode) for (const p of this.watch.players.values()) if (p.game === best.game && p.where === 'host') mode = p.mode;
    return { on: 1, w: best.where, s: WHERE[best.where] || 'Online', g: (best.game || '').toUpperCase(), m: mode || '', lv: best.where === 'solo' ? best.level || 0 : 0 };
  }

  async listFor(code) {
    const u = await this.user(code, true);
    const row = async (k) => { const o = await this.user(k); return { c: k, n: o ? o.n : 'Player' }; };
    return {
      t: 'fr',
      f: await Promise.all(u.f.map(async (k) => ({ ...(await row(k)), ...this.status(k) }))),
      i: await Promise.all(u.i.map(row)),
      o: await Promise.all(u.o.map(row)),
    };
  }
  async pushFriends(code, note) {
    const set = this.online.get(code);
    if (!set || !set.size) return;
    const msg = await this.listFor(code);
    if (note) msg.note = note;
    for (const c of set) this.send(c, msg);
  }
  async tellFriends(code) {
    const u = await this.user(code);
    if (u) for (const k of u.f) this.pushFriends(k);
  }

  async friends(c, m) {
    const me = c.fc;
    if (!me) return;
    const them = String(m.c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (m.a === 'get') return this.pushFriends(me);
    if (m.a === 'inv') return this.invite(c, me, them);
    if (!CODE.test(them)) return this.pushFriends(me, 'A friend code has 6 letters and numbers.');
    if (them === me) return this.pushFriends(me, "That's your own friend code!");
    const u = await this.user(me, true), o = await this.user(them);
    if (!o) return this.pushFriends(me, 'No player has that friend code. Check it and try again.');
    const del = (list, k) => { const i = list.indexOf(k); if (i >= 0) list.splice(i, 1); };
    let note = '', tell = '';
    if (m.a === 'add') {
      if (u.f.includes(them)) note = `${o.n} is already your friend.`;
      else if (u.i.includes(them)) { this.befriend(u, o, me, them); note = `You and ${o.n} are friends now!`; tell = `${u.n} said yes! You are friends now.`; }
      else if (u.o.includes(them)) note = `You already asked ${o.n}. They need to say yes.`;
      else if (u.f.length >= MAX_FRIENDS) note = `You can have up to ${MAX_FRIENDS} friends.`;
      else if (o.i.length >= MAX_ASKS) note = `${o.n} has too many friend requests right now.`;
      else { u.o.push(them); o.i.push(me); note = `Friend request sent to ${o.n}. They need to say yes.`; }
    } else if (m.a === 'ok') {
      if (!u.i.includes(them)) return this.pushFriends(me);
      if (u.f.length >= MAX_FRIENDS) note = `You can have up to ${MAX_FRIENDS} friends.`;
      else { this.befriend(u, o, me, them); note = `You and ${o.n} are friends now!`; tell = `${u.n} said yes! You are friends now.`; }
    } else if (m.a === 'no') { del(u.i, them); del(o.o, me); }
    else if (m.a === 'undo') { del(u.o, them); del(o.i, me); }
    else if (m.a === 'rm') { del(u.f, them); del(o.f, me); note = `${o.n} is not your friend any more.`; }
    else return;
    this.saveUser(me); this.saveUser(them);
    this.pushFriends(me, note);
    this.pushFriends(them, tell);
  }
  // Asks a friend to join the online game this player is in. Only friends can, and only for a game they're really in.
  async invite(c, me, them) {
    const u = await this.user(me, true), p = this.watch.players.get(c.id), to = this.online.get(them);
    if (!u.f.includes(them) || !p || !p.game) return;
    const o = await this.user(them), name = o ? o.n : 'Your friend';
    if (!to || !to.size) return this.pushFriends(me, `${name} is offline now.`);
    const key = me + '>' + them, t = this.now();
    if (t - (this.invites.get(key) || 0) < 15e3) return this.pushFriends(me, `You just invited ${name}. Give them a moment.`);
    if (this.invites.size > 2000) this.invites.clear();
    this.invites.set(key, t);
    const st = this.status(me);
    for (const x of to) this.send(x, { t: 'inv', c: me, n: u.n, g: st.g, m: st.m });
    this.pushFriends(me, `Invite sent to ${name}!`);
  }
  befriend(u, o, me, them) {
    u.i = u.i.filter((x) => x !== them); u.o = u.o.filter((x) => x !== them); if (!u.f.includes(them)) u.f.push(them);
    o.i = o.i.filter((x) => x !== me); o.o = o.o.filter((x) => x !== me); if (!o.f.includes(me)) o.f.push(me);
  }
}

// A store that keeps everything in memory (Render, whose files are wiped when it sleeps).
export function memoryStore() {
  const m = new Map();
  return { get: (k) => (m.has(k) ? JSON.parse(m.get(k)) : null), put: (k, v) => { m.set(k, JSON.stringify(v)); } };
}

export { ipCode };
