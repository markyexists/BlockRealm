// Tower Tantrum on Cloudflare. Does the same job as server.js:
// serves the music, the comments and the online rooms.
// Cloudflare serves the game page, the install page and the app files by itself, from the dist folder
// that build.mjs makes. Those visits never run this code, so they are free and unlimited.
import { DurableObject } from 'cloudflare:workers';
import comments from './comments.js';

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
    if (request.method !== 'GET' && request.method !== 'HEAD' && path !== '/api/comments') {
      return new Response('Not allowed', { status: 405 });
    }
    if (MUSIC.test(path)) return music(env, request, path);
    if (path === '/api/comments') return comments(request, env);
    if (path === '/health') return new Response('ok');
    return new Response('Not found', { status: 404 });
  },
};

// ---- Online rooms ----
// Relays each player's live state to the other players in the same room, exactly like server.js.
const MAX_STATE = 8192;      // bytes of state one player may share
const MAX_ROOMS = 16;        // rooms one player may be in at once
const MAX_PEERS = 64;        // players per room
const QUIET = 150e3;         // drop a player not heard from for this long (the game says "ping" every 25 seconds)
const ROOM_NAME = /^(lobby|nr:br-[a-z0-9]{5})$/;
const enc = new TextEncoder();

export class Relay extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // rooms: name -> Map(peerId -> client). Rebuilt from the open connections if the object woke from sleep.
    this.rooms = new Map();
    this.clients = new Map();
    this.swept = Date.now();
    // Answers "ping" without waking the object.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    for (const ws of ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (!a) continue;
      const c = this.client(ws, a.id);
      for (const [r, d] of a.rooms || []) this.addTo(c, r, d);
    }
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
  save(c) {
    // Kept with each connection, so rooms and what players shared survive the object going to sleep.
    try { c.ws.serializeAttachment({ id: c.id, rooms: [...c.rooms] }); } catch {
      // Over 16 KB: keep the rooms only. Each player's next update fills in the rest.
      try { c.ws.serializeAttachment({ id: c.id, rooms: [...c.rooms.keys()].map((r) => [r, {}]) }); } catch { /* closed */ }
    }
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

  async fetch() {
    this.sweep();
    const pair = new WebSocketPair();
    const [user, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    const c = this.client(server, crypto.randomUUID().replace(/-/g, '').slice(0, 16));
    this.save(c);
    this.send(server, { t: 'hello', peer: c.id });
    return new Response(null, { status: 101, webSocket: user });
  }

  send(ws, msg) {
    try { ws.send(JSON.stringify(msg)); } catch { /* closed */ }
  }
  broadcast(room, msg, except) {
    const members = this.rooms.get(room);
    if (!members) return;
    const text = JSON.stringify(msg);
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
    if (typeof data !== 'string' || data.length > 16 * 1024) return;
    // simple flood protection: about 60 messages a second
    const now = Date.now();
    c.budget = Math.min(120, c.budget + (now - c.last) * 0.06);
    c.last = now;
    this.sweep();
    if (c.budget < 1) return;
    c.budget -= 1;

    let m;
    try { m = JSON.parse(data); } catch { return; }
    if (!m || typeof m.r !== 'string' || !ROOM_NAME.test(m.r)) return;

    if (m.t === 'join') {
      if (c.rooms.has(m.r) || c.rooms.size >= MAX_ROOMS) return;
      const members = this.rooms.get(m.r);
      if (members && members.size >= MAX_PEERS) return;
      this.addTo(c, m.r);
      this.save(c);
      const list = [];
      for (const [id, o] of this.rooms.get(m.r)) if (id !== c.id) list.push({ peer: id, d: o.rooms.get(m.r) || {} });
      this.send(ws, { t: 'peers', r: m.r, list });
    } else if (m.t === 'p') {
      if (!c.rooms.has(m.r) || !m.d || typeof m.d !== 'object' || Array.isArray(m.d)) return;
      if (enc.encode(JSON.stringify(m.d)).length > MAX_STATE) return;
      c.rooms.set(m.r, m.d);
      this.save(c);
      this.broadcast(m.r, { t: 'p', r: m.r, peer: c.id, d: m.d }, c.id);
    } else if (m.t === 'm') {
      // a one-off message (chat, or setting up voice chat), to everyone in the room or to one player
      if (!c.rooms.has(m.r) || !m.d || typeof m.d !== 'object' || Array.isArray(m.d)) return;
      if (enc.encode(JSON.stringify(m.d)).length > MAX_STATE) return;
      const out = { t: 'm', r: m.r, peer: c.id, d: m.d };
      if (typeof m.to === 'string') {
        const members = this.rooms.get(m.r);
        const o = members && members.get(m.to);
        if (o && o.id !== c.id) this.send(o.ws, out);
      } else this.broadcast(m.r, out, c.id);
    } else if (m.t === 'leave') {
      this.leave(c, m.r);
      this.save(c);
    }
  }

  gone(ws) {
    const c = this.clients.get(ws);
    if (!c) return;
    for (const room of [...c.rooms.keys()]) this.leave(c, room);
    this.clients.delete(ws);
  }
  async webSocketClose(ws, code) {
    this.gone(ws);
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'bye'); } catch { /* already closed */ }
  }
  async webSocketError(ws) {
    this.gone(ws);
  }
}
