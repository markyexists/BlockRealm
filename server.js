// Tower Tantrum multiplayer server.
// Serves the game page and relays each player's live state to the other players in the same room.
// Start it with:  npm install  then  node server.js
const http = require('http');
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const comments = require('./comments');
const { addTags } = require('./page');

const PORT = process.env.PORT || 3000;
const GAME = path.join(__dirname, 'index.html');
const MAX_STATE = 8192;      // bytes of state one player may share
const MAX_ROOMS = 16;        // rooms one player may be in at once
const MAX_PEERS = 64;        // players per room
const ROOM_NAME = /^(lobby|nr:br-[a-z0-9]{5})$/;
const ADMIN_KEY = (process.env.ADMIN_KEY || '').trim();

// The control board (admin.mjs) watches the rooms, and social.mjs runs the leaderboard, friends and
// kick warnings. They load before the server starts. Render forgets everything when it sleeps,
// so here the leaderboard and friends start fresh each time (Cloudflare keeps them).
let watch = null, admin = null, hub = null;
const ready = Promise.all([import('./admin.mjs'), import('./social.mjs')]).then(([m, s]) => {
  admin = m;
  watch = new m.Watch();
  hub = new s.Hub({
    watch, store: s.memoryStore(),
    send: (c, msg) => send(c.ws, msg),
    close: (c) => { try { c.ws.close(4003, 'blocked'); } catch { c.ws.terminate(); } },
    leaveAll: (c) => { for (const room of [...c.rooms.keys()]) leave(c, room); },
    find: (id) => clients.get(id),
  });
  return hub.ready;
});
const ipOf = (req) => req.headers['cf-connecting-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress;

// The game page, with the lines from page.js added (they tell it where this server is).
const page = addTags(fs.readFileSync(GAME, 'utf8'), process.env);

// Music files. Only names found in the music folder at startup can be served.
const MUSIC = new Map();
try {
  for (const f of fs.readdirSync(path.join(__dirname, 'music'))) {
    if (f.endsWith('.mp3')) MUSIC.set('/music/' + f, fs.readFileSync(path.join(__dirname, 'music', f)));
  }
} catch { /* no music folder: the game just plays without music */ }

// The Blender models (one file per detail level), stored compressed once at startup.
const MODELS = new Map();
try {
  for (const f of ['low', 'med', 'high']) {
    const raw = fs.readFileSync(path.join(__dirname, 'models', f + '.json'));
    MODELS.set('/models/' + f + '.json', { raw, gz: zlib.gzipSync(raw, { level: 9 }) });
  }
} catch { /* no models folder: the game uses its built-in shapes */ }

// The install page and app files. Only the files listed here can be served.
const APP = new Map();
for (const [url, file, type] of [
  ['/install', 'install.html', 'text/html; charset=utf-8'],
  ['/manifest.webmanifest', 'manifest.webmanifest', 'application/manifest+json'],
  ['/sw.js', 'sw.js', 'text/javascript; charset=utf-8'],
  ['/app/icon-48.png', 'icon-48.png', 'image/png'],
  ['/app/icon-96.png', 'icon-96.png', 'image/png'],
  ['/app/icon-180.png', 'icon-180.png', 'image/png'],
  ['/app/icon-192.png', 'icon-192.png', 'image/png'],
  ['/app/icon-512.png', 'icon-512.png', 'image/png'],
  ['/app/icon-maskable-512.png', 'icon-maskable-512.png', 'image/png'],
  ['/app/logo.png', 'logo.png', 'image/png'],
  ['/app/castle-wide.jpg', 'castle-wide.jpg', 'image/jpeg'],
  ['/app/castle-tall.jpg', 'castle-tall.jpg', 'image/jpeg'],
  ['/app/screen-wide.jpg', 'screen-wide.jpg', 'image/jpeg'],
  ['/app/social.jpg', 'social.jpg', 'image/jpeg'],
]) {
  try {
    const cache = /^image/.test(type) ? 'public, max-age=86400' : 'no-cache';
    APP.set(url, { body: fs.readFileSync(path.join(__dirname, 'app', file)), type, cache });
  } catch { console.warn('Missing app file: ' + file); /* the game itself still works */ }
}

// Sends a track, or the part of it the browser asked for (iPhones and iPads need this).
function sendMusic(req, res, buf) {
  const head = { 'Content-Type': 'audio/mpeg', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=604800' };
  let start = 0, end = buf.length - 1, code = 200;
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (m && (m[1] || m[2])) {
    if (m[1]) { start = +m[1]; if (m[2]) end = Math.min(end, +m[2]); }
    else start = Math.max(0, buf.length - +m[2]);
    if (start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${buf.length}` });
      return res.end();
    }
    code = 206;
    head['Content-Range'] = `bytes ${start}-${end}/${buf.length}`;
  }
  head['Content-Length'] = end - start + 1;
  res.writeHead(code, head);
  res.end(req.method === 'HEAD' ? undefined : buf.subarray(start, end + 1));
}

const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/' || url === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Agreas': '1' });
    res.end(page);
  } else if (APP.has(url.replace(/(.)\/$/, '$1'))) {
    const f = APP.get(url.replace(/(.)\/$/, '$1'));
    res.writeHead(200, { 'Content-Type': f.type, 'Cache-Control': f.cache, 'Content-Length': f.body.length });
    res.end(req.method === 'HEAD' ? undefined : f.body);
  } else if (MODELS.has(url)) {
    const m = MODELS.get(url), gz = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600', 'Content-Length': (gz ? m.gz : m.raw).length, ...(gz ? { 'Content-Encoding': 'gzip' } : {}), Vary: 'Accept-Encoding' });
    res.end(req.method === 'HEAD' ? undefined : gz ? m.gz : m.raw);
  } else if (MUSIC.has(url)) {
    sendMusic(req, res, MUSIC.get(url));
  } else if (url === '/api/comments') {
    comments(req, res);
  } else if (url === '/admin') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
    res.end(admin.PAGE);
  } else if (url.startsWith('/api/admin/')) {
    adminApi(req, res, url);
  } else if (url === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ok');
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
});

// The control board asks for a report, or to kick, ban or unban a player.
async function adminApi(req, res, url) {
  let body = null;
  if (req.method === 'POST') {
    let raw = '';
    req.setEncoding('utf8');
    for await (const part of req) { raw += part; if (raw.length > 2000) return req.destroy(); }
    try { body = JSON.parse(raw); } catch { body = null; }
  }
  const given = String(req.headers.authorization || '').replace(/^Bearer /, '');
  const out = watch.api(url, req.method, body, ADMIN_KEY, given, ipOf(req));
  if (out.players) out.body = await hub.players();
  hub.applyKicks();
  res.writeHead(out.status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(out.body));
}

// rooms: name -> Map(peerId -> client)
const rooms = new Map();
const clients = new Map();   // peerId -> client
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });

function send(ws, msg) {
  if (ws.readyState === 1) ws.send(JSON.stringify(msg));
}
function broadcast(room, msg, except) {
  const members = rooms.get(room);
  if (!members) return;
  const text = JSON.stringify(msg);
  for (const [id, c] of members) if (id !== except && c.ws.readyState === 1) c.ws.send(text);
}
function leave(c, room) {
  const members = rooms.get(room);
  if (!members || !members.has(c.id)) return;
  members.delete(c.id);
  c.rooms.delete(room);
  broadcast(room, { t: 'bye', r: room, peer: c.id });
  if (!members.size) rooms.delete(room);
}

wss.on('connection', (ws, req) => {
  const c = { id: crypto.randomBytes(8).toString('hex'), ws, rooms: new Map(), budget: 60, last: Date.now() };
  clients.set(c.id, c);
  send(ws, { t: 'hello', peer: c.id });
  hub.connect(c, ipOf(req));

  ws.on('message', (data) => {
    // simple flood protection: about 60 messages a second
    const now = Date.now();
    c.budget = Math.min(120, c.budget + (now - c.last) * 0.06);
    c.last = now;
    if (c.budget < 1) return watch.flood(c.id);
    c.budget -= 1;

    let m;
    try { m = JSON.parse(data); } catch { if (String(data) !== 'ping') watch.bad(c.id, 'broken message'); return; }
    if (m && hub.message(c, m)) return;   // leaderboard, friends, or a kicked player
    if (!m || typeof m.r !== 'string' || !ROOM_NAME.test(m.r)) return watch.bad(c.id, 'unknown room');
    if ((m.t === 'p' || m.t === 'm') && Buffer.byteLength(JSON.stringify(m.d || null)) > MAX_STATE) return watch.bad(c.id, 'too big');
    watch.seen(c.id, m);

    if (m.t === 'join') {
      if (c.rooms.has(m.r) || c.rooms.size >= MAX_ROOMS) return;
      let members = rooms.get(m.r);
      if (!members) { members = new Map(); rooms.set(m.r, members); }
      if (members.size >= MAX_PEERS) return;
      members.set(c.id, c);
      c.rooms.set(m.r, {});
      const list = [];
      for (const [id, o] of members) if (id !== c.id) list.push({ peer: id, d: o.rooms.get(m.r) || {} });
      send(ws, { t: 'peers', r: m.r, list });
    } else if (m.t === 'p') {
      if (!c.rooms.has(m.r) || !m.d || typeof m.d !== 'object' || Array.isArray(m.d)) return;
      if (Buffer.byteLength(JSON.stringify(m.d)) > MAX_STATE) return;
      c.rooms.set(m.r, m.d);
      broadcast(m.r, { t: 'p', r: m.r, peer: c.id, d: m.d }, c.id);
    } else if (m.t === 'm') {
      // a one-off message (chat, or setting up voice chat), to everyone in the room or to one player
      if (!c.rooms.has(m.r) || !m.d || typeof m.d !== 'object' || Array.isArray(m.d)) return;
      if (Buffer.byteLength(JSON.stringify(m.d)) > MAX_STATE) return;
      const out = { t: 'm', r: m.r, peer: c.id, d: m.d };
      if (typeof m.to === 'string') {
        const o = rooms.get(m.r) && rooms.get(m.r).get(m.to);
        if (o && o.id !== c.id) send(o.ws, out);
      } else broadcast(m.r, out, c.id);
    } else if (m.t === 'leave') {
      leave(c, m.r);
    }
  });

  ws.on('close', () => {
    for (const room of [...c.rooms.keys()]) leave(c, room);
    clients.delete(c.id);
    hub.closed(c);
    watch.leave(c.id);
  });
});

// drop players whose connection died without saying goodbye
setInterval(() => {
  for (const ws of wss.clients) {
    if (ws._dead) { ws.terminate(); continue; }
    ws._dead = true;
    ws.once('pong', () => { ws._dead = false; });
    try { ws.ping(); } catch { ws.terminate(); }
  }
}, 25000);

ready.then(() => server.listen(PORT, () => {
  console.log(`Tower Tantrum server running on port ${PORT}`);
  if (!ADMIN_KEY) console.log('The control board at /admin is off. Set ADMIN_KEY to turn it on.');
}));
