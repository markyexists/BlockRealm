// Bastion on Cloudflare. Does the same job as server.js:
// serves the game page, the install page, app files and music, the comments, and the online rooms.
import { DurableObject } from 'cloudflare:workers';
import comments from './comments.js';

const TAG = '<script>window.BR_WS=(location.protocol==="https:"?"wss://":"ws://")+location.host+"/ws";</script>';
// These lines make the game installable as an app (see the app folder). Keep them the same as in server.js.
const APP_TAGS = '<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/app/icon-192.png?v=4">' +
  '<link rel="apple-touch-icon" href="/app/icon-180.png?v=4"><meta name="apple-mobile-web-app-capable" content="yes">' +
  '<meta name="apple-mobile-web-app-title" content="Bastion"><meta name="theme-color" content="#14212b">' +
  '<script>if("serviceWorker" in navigator)addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})});</script>';

// Web address -> file in the repo, plus how long browsers may keep it.
const FILES = {
  '/install': ['/app/install.html', 'text/html; charset=utf-8', 'no-cache'],
  '/manifest.webmanifest': ['/app/manifest.webmanifest', 'application/manifest+json', 'no-cache'],
  '/sw.js': ['/app/sw.js', 'text/javascript; charset=utf-8', 'no-cache'],
};
// Any picture in the app folder, so new icons and images work without changing this file.
const APP_FILE = /^\/app\/[A-Za-z0-9_-]+\.(png|jpg)$/;
const MUSIC = /^\/music\/[A-Za-z0-9_-]+\.mp3$/;

// Asks the static files for one file.
async function asset(env, request, file, type, cache) {
  const url = new URL(request.url);
  url.pathname = file;
  url.search = '';
  const res = await env.ASSETS.fetch(new Request(url));
  if (!res.ok) return new Response('Not found', { status: 404 });
  const out = new Response(request.method === 'HEAD' ? null : res.body, res);
  if (type) out.headers.set('Content-Type', type);
  if (cache) out.headers.set('Cache-Control', cache);
  return out;
}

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

async function gamePage(env, request) {
  const url = new URL(request.url);
  url.pathname = '/index.html';
  const res = await env.ASSETS.fetch(new Request(url));
  if (!res.ok) return new Response('Game file missing', { status: 500 });
  const html = (await res.text()).replace(/<head>/i, () => '<head>' + TAG + APP_TAGS);
  return new Response(request.method === 'HEAD' ? null : html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Agreas': '1' },
  });
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    const clean = path.replace(/(.)\/$/, '$1');
    if (path === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
      return env.RELAY.getByName('main').fetch(request);
    }
    if (request.method !== 'GET' && request.method !== 'HEAD' && path !== '/api/comments') {
      return new Response('Not allowed', { status: 405 });
    }
    if (path === '/' || path === '/index.html') return gamePage(env, request);
    if (FILES[clean]) return asset(env, request, ...FILES[clean]);
    if (APP_FILE.test(path)) return asset(env, request, path, null, 'public, max-age=86400');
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
const ROOM_NAME = /^(lobby|nr:br-[a-z0-9]{5})$/;
const enc = new TextEncoder();

export class Relay extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // rooms: name -> Map(peerId -> client). Rebuilt from the open connections if the object woke from sleep.
    this.rooms = new Map();
    this.clients = new Map();
    for (const ws of ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (!a) continue;
      const c = this.client(ws, a.id);
      for (const r of a.rooms || []) this.addTo(c, r);
    }
  }

  client(ws, id) {
    const c = { id, ws, rooms: new Map(), budget: 60, last: Date.now() };
    this.clients.set(ws, c);
    return c;
  }
  addTo(c, room) {
    let members = this.rooms.get(room);
    if (!members) { members = new Map(); this.rooms.set(room, members); }
    members.set(c.id, c);
    c.rooms.set(room, {});
  }
  save(c) {
    // Small note kept with each connection, so rooms survive the object going to sleep.
    try { c.ws.serializeAttachment({ id: c.id, rooms: [...c.rooms.keys()] }); } catch { /* too big: rooms rebuild on next join */ }
  }

  async fetch() {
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
      this.broadcast(m.r, { t: 'p', r: m.r, peer: c.id, d: m.d }, c.id);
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
