// Tower Tantrum online extras: the leaderboard, friends, and the warning kicked or banned players see.
// The server (cloudflare/worker.js) uses this file. It passes in how to send
// messages, close connections and save things, and calls connect(), message() and closed().
//
// Each player has a friend code, like K7Q2MX, made from a secret key the game keeps on the player's device.
// The server never sees the code being typed in by anyone but its owner's game, so nobody can pretend to be someone else.

import { ipCode } from './admin.mjs';
import { Realm } from './realm.mjs';

const CAMPMAX = 600;
const BEAT = 150;                      // the last campaign level: beating it opens Kingdom Conquest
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
    // Kingdom Conquest, the online world for players who beat the game (realm.mjs).
    this.realm = new Realm({
      now, send,
      load: async (fc) => (await this.user(fc, true)).k || null,
      save: async (fc, k) => { const u = await this.user(fc, true); u.k = k; this.saveUser(fc); },
    });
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

  // Tells the players the board just let back in, and restarts their connection. Call after each board request.
  applyFreed() {
    for (const id of this.watch.takeFreed()) {
      const c = this.find(id);
      if (!c || !c.jail || (this.watch.keyOf(c.jail) && this.watch.left(c.jail) > 0)) continue;
      this.send(c, { t: 'blocked', kick: !!c.jail.kick, left: 0, why: [] });
      this.close(c);
    }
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
    if (m.t === 'k') { this.ready.then(() => this.kingdom(c, m)).catch(() => {}); return true; }
    if (m.t === 'lv') { this.ready.then(() => this.levels(c, m)).catch(() => {}); return true; }
    return false;
  }

  // Only players whose game has beaten the last level get into Kingdom Conquest.
  async kingdom(c, m) {
    if (m.a !== 'in') return this.realm.message(c, m);
    if (!c.fc) return this.send(c, { t: 'k', a: 'out', why: 'wait' });
    const u = await this.user(c.fc, true), lb = this.lb.find((e) => e.c === c.fc);
    if (!u.fin && !(lb && lb.lv >= BEAT) && !TESTER.includes(u.n.toLowerCase())) return this.send(c, { t: 'k', a: 'out', why: 'locked' });
    return this.realm.message(c, m, u.n);
  }

  // ---- player-made levels: publish, search, play, like ----
  async lvIndex() {
    if (!this.lvi) { try { this.lvi = (await this.store.get('lvidx')) || []; } catch { this.lvi = []; } }
    return this.lvi;
  }
  lvSave() { this.later('lvidx', 1500, () => { try { this.store.put('lvidx', this.lvi); } catch { /* skip */ } }); }
  async levels(c, m) {
    const idx = await this.lvIndex(), now = this.now();
    const reply = (o) => this.send(c, Object.assign({ t: 'lv', a: m.a, q: m.qid }, o));
    const pub = (e) => ({ id: e.id, n: e.n, an: e.an, map: e.map, tw: e.tw || '', w: e.w, pl: e.pl, cl: e.cl, lk: e.lk, t: e.t, mine: !!c.fc && e.a === c.fc });
    if (m.a === 'find') {
      const q = String(m.s || '').toLowerCase().slice(0, 30).trim();
      let L = idx.filter((e) => !q || e.id.toLowerCase() === q || e.n.toLowerCase().includes(q) || e.an.toLowerCase().includes(q));
      const sort = m.o === 'top' ? (a, b) => b.pl - a.pl || b.t - a.t : m.o === 'liked' ? (a, b) => b.lk - a.lk || b.pl - a.pl : m.o === 'mine' ? (a, b) => b.t - a.t : (a, b) => b.t - a.t;
      if (m.o === 'mine') L = L.filter((e) => c.fc && e.a === c.fc);
      L = L.slice().sort(sort).slice(0, 40);
      return reply({ list: L.map(pub), total: idx.length });
    }
    if (m.a === 'get') {
      const id = String(m.id || '').toUpperCase();
      if (!CODE.test(id)) return reply({ err: 'No level has that code.' });
      let e = null; try { e = await this.store.get('lv:' + id); } catch { e = null; }
      if (!e) return reply({ err: 'No level has that code.' });
      return reply({ lv: e.data, info: pub(idx.find((x) => x.id === id) || e) });
    }
    if (!c.fc) return reply({ err: 'Connect to the internet to share levels.' });
    if (m.a === 'pub') {
      const raw = JSON.stringify(m.lv || null);
      if (!m.lv || typeof m.lv !== 'object' || raw.length > 12000) return reply({ err: 'That level is too big to share.' });
      const n = String(m.lv.n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 28), d = String(m.lv.d || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 120);
      if (n.length < 3) return reply({ err: 'Give your level a name (at least 3 letters).' });
      if (offensive(n) || offensive(d)) return reply({ err: 'Please pick a kinder name and description.' });
      const u = await this.user(c.fc, true);
      if (now - (c.lvPubAt || 0) < 20000) return reply({ err: 'Wait a few seconds before publishing again.' });
      let id = String(m.id || '').toUpperCase(), old = CODE.test(id) ? idx.find((e) => e.id === id) : null;
      if (old && old.a !== c.fc) old = null;
      if (!old) {
        if (idx.filter((e) => e.a === c.fc).length >= 40) return reply({ err: 'You can share up to 40 levels. Delete one first.' });
        do { id = ''; for (let i = 0; i < 6; i++) id += ABC[Math.floor(Math.random() * 32)]; } while (idx.some((e) => e.id === id));
      }
      c.lvPubAt = now;
      const lv = Object.assign({}, m.lv, { n, d });
      const e = old || { id, a: c.fc, pl: 0, cl: 0, lk: 0, t: now };
      Object.assign(e, { n, an: u.n || 'Player', map: String(lv.map || 'meadow').slice(0, 12), tw: String(lv.tw || '').slice(0, 8), w: lv.win === 'survive' ? 'survive' : 'castle', u: now });
      if (!old) { idx.push(e); if (idx.length > 650) { idx.sort((a, b) => (b.pl + b.lk * 5) - (a.pl + a.lk * 5) || b.t - a.t); for (const x of idx.splice(550)) try { this.store.put('lv:' + x.id, null); } catch { /* skip */ } } }
      await this.store.put('lv:' + e.id, { id: e.id, a: e.a, an: e.an, n, data: lv, likes: old ? ((await this.store.get('lv:' + e.id)) || {}).likes || [] : [] });
      this.lvSave();
      this.watch.levelShared && this.watch.levelShared(c.id, n);
      return reply({ ok: 1, id: e.id, upd: !!old });
    }
    const id = String(m.id || '').toUpperCase(), e = CODE.test(id) ? idx.find((x) => x.id === id) : null;
    if (!e) return reply({ err: 'No level has that code.' });
    if (m.a === 'res') {
      c.lvRes = c.lvRes || new Set();
      const k = id + (m.win ? 'w' : 'p');
      if (c.lvRes.has(k)) return;
      c.lvRes.add(k);
      if (!m.win) e.pl++; else if (!c.lvRes.has(id + 'p')) { e.pl++; e.cl++; c.lvRes.add(id + 'p'); } else e.cl++;
      this.lvSave();
      return reply({ info: pub(e) });
    }
    if (m.a === 'like') {
      let full = null; try { full = await this.store.get('lv:' + id); } catch { full = null; }
      if (!full) return;
      full.likes = full.likes || [];
      if (!full.likes.includes(c.fc)) { full.likes.push(c.fc); if (full.likes.length > 3000) full.likes.shift(); e.lk++; await this.store.put('lv:' + id, full); this.lvSave(); }
      return reply({ info: pub(e) });
    }
    if (m.a === 'del') {
      if (e.a !== c.fc) return reply({ err: 'Only the maker can delete a level.' });
      idx.splice(idx.indexOf(e), 1); try { await this.store.put('lv:' + id, null); } catch { /* skip */ }
      this.lvSave();
      return reply({ ok: 1, id });
    }
  }

  closed(c) {
    if (c.jail) { this.watch.jailClose(c.jail); this.saveBans(); }
    this.goOffline(c);
  }

  goOffline(c) {
    this.realm.drop(c);
    this.watching.delete(c);
    if (!c.fc) return;
    const set = this.online.get(c.fc);
    if (set) { set.delete(c); if (!set.size) { this.online.delete(c.fc); this.tellFriends(c.fc); this.lastSeen(c.fc); } }
  }
  async lastSeen(fc) { const u = await this.user(fc); if (u) { u.s = this.now(); this.saveUser(fc); } }

  // Every player the server remembers, for the control board. Newest first.
  async players() {
    await this.ready;
    const all = new Map();
    // Players from before "last seen" was saved: the website leaderboard knows when their score last changed.
    for (const e of [...this.lb, ...((this.board && await this.board.all()) || [])]) all.set(e.c, { c: e.c, n: e.n, lv: e.lv, xp: e.xp, s: e.at });
    const add = (fc, u) => { const o = all.get(fc) || {}; all.set(fc, { c: fc, n: u.n, lv: u.lv ?? o.lv ?? 0, xp: u.xp ?? o.xp ?? 0, s: u.s || o.s || 0, a: u.a || 0 }); };
    for (const [k, u] of await this.store.list('u:')) if (u) add(k.slice(2), u);
    for (const fc of this.online.keys()) { const u = this.users.get(fc); if (u) add(fc, u); const o = all.get(fc); if (o) { o.on = 1; o.s = this.now(); } }
    const list = [...all.values()].sort((a, b) => (b.on || 0) - (a.on || 0) || b.s - a.s || b.lv - a.lv);
    return { now: this.now(), total: list.length, list: list.slice(0, 5000) };
  }

  // ---- who the player is, and their score ----
  async me(c, m) {
    if (typeof m.k !== 'string' || m.k.length < 16 || m.k.length > 64) return;
    const fc = friendCode(m.k), name = cleanName(m.n);
    if (c.fc && c.fc !== fc) this.goOffline(c);
    c.fc = fc;
    const b = this.watch.identify(c.id, fc, name);
    if (b) return this.jail(c, b);
    const isNew = !(await this.user(fc)), u = await this.user(fc, true);
    const first = !this.online.has(fc), lv = Math.max(0, Math.floor(+m.lv || 0)), xp = Math.max(0, Math.floor(+m.xp || 0));
    // For the control board's list of all players: s = last seen, a = first seen, lv and xp = what their game last said.
    if (isNew) u.a = this.now();
    if (isNew || first || u.n !== name || u.lv !== lv || u.xp !== xp) { Object.assign(u, { n: name, s: this.now(), lv, xp }); this.saveUser(fc); }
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
    if (lv >= BEAT) { const u = this.users.get(fc); if (u && !u.fin) { u.fin = 1; this.saveUser(fc); } }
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

export { ipCode };
