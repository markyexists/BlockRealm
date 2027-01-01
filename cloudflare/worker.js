// Tower Tantrum's server, on Cloudflare:
// serves the music, the comments and the online rooms.
// Cloudflare serves the game page, the install page and the app files by itself, from the dist folder
// that build.mjs makes. Those visits never run this code, so they are free and unlimited.
import { DurableObject } from 'cloudflare:workers';
import comments from './comments.js';
import { Watch, PAGE } from '../admin.mjs';
import { d1Board, leaderboard } from './leaderboard.js';
import { Hub } from '../social.mjs';
import { MailLink } from './maillink.js';
import accounts from './accounts.js';

const MUSIC = /^\/music\/[A-Za-z0-9_-]+\.mp3$/;

// Sends a track, or the part of it the browser asked for (iPhones and iPads need this).
async function music(env, request, file) {
  const url = new URL(request.url);
  url.pathname = file;
  url.search = '';
  const res = await env.ASSETS.fetch(new Request(url));
  if (!res.ok) return new Response('Not found', { status: 404 });
  const buf = new Uint8Array(await res.arrayBuffer());
  const head = { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=604800' };
  let start = 0, end = buf.length - 1, status = 200;
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') || '');
  if (m && (m[1] || m[2])) {
    if (m[1]) { start = +m[1]; if (m[2]) end = Math.min(end, +m[2]); }
    else start = Math.max(0, buf.length - +m[2]);
    if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${buf.length}` } });
    status = 206;
    head['Content-Range'] = `bytes ${start}-${end}/${buf.length}`;
  }
  head['Content-Length'] = String(end - start + 1);
  return new Response(request.method === 'HEAD' ? null : buf.subarray(start, end + 1), { status, headers: head });
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
      return env.RELAY.getByName('main').fetch(request);
    }
    // The control board: its page here, and its questions go to the Relay, which sees every player.
    if (path === '/admin') return new Response(PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
    if (path.startsWith('/api/admin/')) return env.RELAY.getByName('main').fetch(request);
    if (path.startsWith('/api/account/')) return accounts(request, env, path);
    if (request.method !== 'GET' && request.method !== 'HEAD' && path !== '/api/comments') {
      return new Response('Not allowed', { status: 405 });
    }
    if (MUSIC.test(path)) return music(env, request, path);
    if (path === '/api/comments') return comments(request, env);
    if (path === '/api/leaderboard') return leaderboard(env);
    if (path === '/health') return new Response('ok');
    return new Response('Not found', { status: 404 });
  },
};

// ---- Online rooms ----
// Relays each player's live state to the other players in the same room.
const MAX_STATE = 8192;      // bytes of state one player may share
const MAX_ROOMS = 16;        // rooms one player may be in at once
const MAX_PEERS = 64;        // players per room
const QUIET = 150e3;         // drop a player not heard from for this long (the game says "ping" every 25 seconds)
const ROOM_NAME = /^(lobby|nr:br-[a-z0-9]{5})$/;
const SAVE_EVERY = 2000;     // what players share changes many times a second, so it is kept at most this often
const KEY = /^([0-9a-f]{16})\.([0-9a-f]{32})$/;
const enc = new TextEncoder();
// True if the text is more than max bytes. Only counts the bytes when it could be close.
const tooBig = (text, max) => text.length > max || (text.length * 3 > max && enc.encode(text).length > max);

export class Relay extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // rooms: name -> Map(peerId -> client). Rebuilt from the open connections if the object woke from sleep.
    this.rooms = new Map();
    this.clients = new Map();
    this.swept = Date.now();
    // The control board's watcher (admin.mjs), and the leaderboard, friends and kick warnings (social.mjs).
    // Kicks, bans, the leaderboard and friends are kept in storage. Everything else is in memory.
    this.watch = new Watch();
    this.mail = new MailLink(env, { get: (k) => ctx.storage.get(k), put: (k, v) => ctx.storage.put(k, v) });
    this.hub = new Hub({
      watch: this.watch,
      board: d1Board(env.DB),
      store: {
        get: (k) => ctx.storage.get(k), put: (k, v) => ctx.storage.put(k, v),
        list: async (prefix) => {
          const out = [];
          for (let after; ;) {
            const part = await ctx.storage.list({ prefix, limit: 500, ...(after ? { startAfter: after } : {}) });
            for (const row of part) { out.push(row); after = row[0]; }
            if (part.size < 500) return out;
          }
        },
      },
      send: (c, msg) => { this.send(c.ws, msg); if (msg.t === 'you' || msg.t === 'blocked') this.save(c); },
      close: (c) => { try { c.ws.close(4003, 'blocked'); } catch { /* closed */ } },
      leaveAll: (c) => { for (const room of [...c.rooms.keys()]) this.leave(c, room); this.save(c); },
      find: (id) => { for (const c of this.clients.values()) if (c.id === id) return c; return null; },
    });
    // Answers "ping" without waking the object.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => {
      await this.hub.ready;
      await this.loadSecret();
      for (const ws of ctx.getWebSockets()) {
        const a = ws.deserializeAttachment();
        if (!a) continue;
        const c = this.client(ws, a.id);
        c.ip = a.ip || '';
        for (const [r, d] of a.rooms || []) this.addTo(c, r, d);
        // The object woke from sleep: tell the watcher who is still here and what they last shared.
        this.watch.connect(c.id, c.ip, true);
        const p = this.watch.players.get(c.id);
        if (p) for (const [r, d] of c.rooms) try { this.watch.state(p, r, d || {}); } catch { /* skip */ }
        const b = a.jail && this.watch.block(a.jail);
        if (b) { c.jail = b; this.watch.jailOpen(b); }
        else if (a.fc) {
          c.fc = a.fc;
          this.watch.identify(c.id, a.fc);
          if (!this.hub.online.has(a.fc)) this.hub.online.set(a.fc, new Set());
          this.hub.online.get(a.fc).add(c);
        }
      }
    });
  }

  client(ws, id) {
    const c = { id, ws, rooms: new Map(), budget: 60, last: Date.now() };
    this.clients.set(ws, c);
    return c;
  }
  addTo(c, room, state = {}) {
    let members = this.rooms.get(room);
    if (!members) { members = new Map(); this.rooms.set(room, members); }
    members.set(c.id, c);
    c.rooms.set(room, state);
  }
  // For changes that come many times a second: saves once, a moment later.
  saveSoon(c) { if (!c.saving) c.saving = setTimeout(() => this.save(c), SAVE_EVERY); }
  save(c) {
    clearTimeout(c.saving);
    c.saving = null;
    // Kept with each connection, so rooms and what players shared survive the object going to sleep.
    const who = { id: c.id, ip: c.ip, fc: c.fc || '', jail: c.jail ? this.watch.keyOf(c.jail) : '' };
    try { c.ws.serializeAttachment({ ...who, rooms: [...c.rooms] }); } catch {
      // Over 16 KB: keep the rooms only. Each player's next update fills in the rest.
      try { c.ws.serializeAttachment({ ...who, rooms: [...c.rooms.keys()].map((r) => [r, {}]) }); } catch { /* closed */ }
    }
  }

  // Every connection gets a key. A game that lost its connection shows it to come back as the same player,
  // also after an update restarted this object. Keys are signed, so nobody can come back as someone else.
  async loadSecret() {
    let raw = await this.ctx.storage.get('comeback');
    if (!raw) { raw = crypto.getRandomValues(new Uint8Array(32)); await this.ctx.storage.put('comeback', raw); }
    this.secret = await crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  }
  async keyFor(id) {
    const sig = new Uint8Array(await crypto.subtle.sign('HMAC', this.secret, enc.encode(id)));
    return id + '.' + [...sig.subarray(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  async idFrom(key) {
    const m = KEY.exec(key || '');
    return m && (await this.keyFor(m[1])) === key ? m[1] : '';
  }

  // Drops players whose connection died without saying goodbye.
  sweep() {
    const now = Date.now();
    if (now - this.swept < 30e3) return;
    this.swept = now;
    for (const [ws, c] of [...this.clients]) {
      const ping = this.ctx.getWebSocketAutoResponseTimestamp(ws);
      if (now - Math.max(c.last, ping ? ping.getTime() : 0) < QUIET) continue;
      this.gone(ws);
      try { ws.close(1001, 'quiet'); } catch { /* already closed */ }
    }
  }

  async fetch(request) {
    if (new URL(request.url).pathname.startsWith('/api/admin/')) return this.admin(request);
    this.sweep();
    const ip = request.headers.get('CF-Connecting-IP') || '';
    const id = (await this.idFrom(new URL(request.url).searchParams.get('k'))) || crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    const key = await this.keyFor(id);
    // The same player's old connection may not have noticed yet that it is dead.
    for (const [ws, o] of [...this.clients]) if (o.id === id) { this.gone(ws); try { ws.close(1001, 'replaced'); } catch { /* already closed */ } }
    const pair = new WebSocketPair();
    const [user, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    const c = this.client(server, id);
    c.ip = ip;
    this.save(c);
    this.send(server, { t: 'hello', peer: c.id, k: key });
    this.hub.connect(c, ip);
    return new Response(null, { status: 101, webSocket: user });
  }

  // The control board asks for a report, or to kick, ban or unban a player.
  async admin(request) {
    const path = new URL(request.url).pathname;
    let body = null;
    if (request.method === 'POST') { try { body = JSON.parse((await request.text()).slice(0, 2000)); } catch { body = null; } }
    const given = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
    const out = await this.answer(path, request.method, body, given, request.headers.get('CF-Connecting-IP') || '');
    if (out.players) out.body = await this.hub.players();
    this.hub.applyKicks();
    this.hub.applyFreed();
    if (request.method === 'POST' && out.status === 200) await this.hub.saveBans();
    return new Response(JSON.stringify(out.body), { status: out.status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
  }

  async answer(path, method, body, given, ip) {
    if (!this.mail.on) return this.watch.api(path, method, body, (this.env.ADMIN_KEY || '').trim(), given, ip);
    // Signing in by email is set up, so the old password no longer works.
    if (path === '/api/admin/how') return { status: 200, body: { mail: true } };
    if (path === '/api/admin/link' && method === 'POST') return this.mail.send();
    if (path === '/api/admin/enter' && method === 'POST') return body && body.id ? this.mail.enterPin(body.id, body.pin) : this.mail.enter(body && body.code);
    if (!(await this.mail.known(given))) return { status: 401, body: { error: 'Please sign in again.' } };
    if (path === '/api/admin/leave' && method === 'POST') { await this.mail.leave(given); return { status: 200, body: { ok: true } }; }
    return this.watch.api(path, method, body, given, given, ip);
  }

  send(ws, msg) {
    try { ws.send(JSON.stringify(msg)); } catch { /* closed */ }
  }
  broadcast(room, msg, except) { this.broadcastText(room, JSON.stringify(msg), except); }
  broadcastText(room, text, except) {
    const members = this.rooms.get(room);
    if (!members) return;
    for (const [id, c] of members) if (id !== except) { try { c.ws.send(text); } catch { /* closed */ } }
  }
  leave(c, room) {
    const members = this.rooms.get(room);
    if (!members || !members.has(c.id)) return;
    members.delete(c.id);
    c.rooms.delete(room);
    this.broadcast(room, { t: 'bye', r: room, peer: c.id });
    if (!members.size) this.rooms.delete(room);
  }

  async webSocketMessage(ws, data) {
    const c = this.clients.get(ws);
    if (!c) return;
    if (typeof data !== 'string' || data.length > 16 * 1024) return this.watch.bad(c.id, 'too big');
    // simple flood protection: about 60 messages a second
    const now = Date.now();
    c.budget = Math.min(120, c.budget + (now - c.last) * 0.06);
    c.last = now;
    this.sweep();
    if (c.budget < 1) return this.watch.flood(c.id);
    c.budget -= 1;

    let m;
    try { m = JSON.parse(data); } catch { if (data !== 'ping') this.watch.bad(c.id, 'broken message'); return; }
    if (m && this.hub.message(c, m)) return;   // leaderboard, friends, or a kicked player
    if (!m || typeof m.r !== 'string' || !ROOM_NAME.test(m.r)) return this.watch.bad(c.id, 'unknown room');
    // What the player shares ('p') or says ('m'), as text. Made once, checked once, and passed on as it is.
    const shares = m.t === 'p' || m.t === 'm';
    const body = shares ? JSON.stringify(m.d || null) : '';
    if (shares && tooBig(body, MAX_STATE)) return this.watch.bad(c.id, 'too big');
    this.watch.seen(c.id, m);

    if (m.t === 'join') {
      if (c.rooms.has(m.r) || c.rooms.size >= MAX_ROOMS) return;
      const members = this.rooms.get(m.r);
      if (members && members.size >= MAX_PEERS) return;
      this.addTo(c, m.r);
      this.save(c);
      const list = [];
      for (const [id, o] of this.rooms.get(m.r)) if (id !== c.id) list.push({ peer: id, d: o.rooms.get(m.r) || {} });
      this.send(ws, { t: 'peers', r: m.r, list });
    } else if (shares) {
      if (!c.rooms.has(m.r) || !m.d || typeof m.d !== 'object' || Array.isArray(m.d)) return;
      const text = `{"t":"${m.t}","r":${JSON.stringify(m.r)},"peer":"${c.id}","d":${body}}`;
      if (m.t === 'p') {
        // the player's live state: remembered for whoever joins next
        c.rooms.set(m.r, m.d);
        this.saveSoon(c);
        this.broadcastText(m.r, text, c.id);
      } else if (typeof m.to === 'string') {
        // a one-off message (chat, or setting up voice chat) to one player
        const o = this.rooms.get(m.r)?.get(m.to);
        if (o && o !== c) try { o.ws.send(text); } catch { /* closed */ }
      } else this.broadcastText(m.r, text, c.id);   // or to everyone in the room
    } else if (m.t === 'leave') {
      this.leave(c, m.r);
      this.save(c);
    }
  }

  gone(ws) {
    const c = this.clients.get(ws);
    if (!c) return;
    clearTimeout(c.saving);
    for (const room of [...c.rooms.keys()]) this.leave(c, room);
    this.clients.delete(ws);
    this.hub.closed(c);
    this.watch.leave(c.id);
  }
  async webSocketClose(ws, code) {
    this.gone(ws);
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'bye'); } catch { /* already closed */ }
  }
  async webSocketError(ws) {
    this.gone(ws);
  }
}
