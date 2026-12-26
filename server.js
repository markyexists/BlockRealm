// Bastion multiplayer server.
// Serves the game page and relays each player's live state to the other players in the same room.
// Start it with:  npm install  then  node server.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const comments = require('./comments');

const PORT = process.env.PORT || 3000;
const GAME = path.join(__dirname, 'index.html');
const MAX_STATE = 8192;      // bytes of state one player may share
const MAX_ROOMS = 16;        // rooms one player may be in at once
const MAX_PEERS = 64;        // players per room
const ROOM_NAME = /^(lobby|nr:br-[a-z0-9]{5})$/;

// The game page, with one line added that tells it where this server is.
let page = '';
function loadPage() {
  const html = fs.readFileSync(GAME, 'utf8');
  const tag = '<script>window.BR_WS=(location.protocol==="https:"?"wss://":"ws://")+location.host+"/ws";</script>';
  // These lines make the game installable as an app (see the app folder).
  // The Cloudflare version has a copy in cloudflare/worker.js: change both.
  const app = '<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/app/icon-192.png?v=5">' +
    '<link rel="apple-touch-icon" href="/app/icon-180.png?v=5"><meta name="apple-mobile-web-app-capable" content="yes">' +
    '<meta name="apple-mobile-web-app-title" content="Bastion"><meta name="theme-color" content="#14212b">' +
    '<script>if("serviceWorker" in navigator)addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})});</script>';
  page = html.replace(/<head>/i, () => '<head>' + tag + app);
}
loadPage();

// Music files. Only names found in the music folder at startup can be served.
const MUSIC = new Map();
try {
  for (const f of fs.readdirSync(path.join(__dirname, 'music'))) {
    if (f.endsWith('.mp3')) MUSIC.set('/music/' + f, fs.readFileSync(path.join(__dirname, 'music', f)));
  }
} catch { /* no music folder: the game just plays without music */ }

// The install page and app files. Only the files listed here can be served.
const APP = new Map();
for (const [url, file, type] of [
  ['/install', 'install.html', 'text/html; charset=utf-8'],
  ['/manifest.webmanifest', 'manifest.webmanifest', 'application/manifest+json'],
  ['/sw.js', 'sw.js', 'text/javascript; charset=utf-8'],
  ['/app/icon-180.png', 'icon-180.png', 'image/png'],
  ['/app/icon-192.png', 'icon-192.png', 'image/png'],
  ['/app/icon-512.png', 'icon-512.png', 'image/png'],
  ['/app/icon-maskable-512.png', 'icon-maskable-512.png', 'image/png'],
  ['/app/logo.png', 'logo.png', 'image/png'],
  ['/app/castle-wide.jpg', 'castle-wide.jpg', 'image/jpeg'],
  ['/app/castle-tall.jpg', 'castle-tall.jpg', 'image/jpeg'],
  ['/app/screen-wide.jpg', 'screen-wide.jpg', 'image/jpeg'],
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
  } else if (MUSIC.has(url)) {
    sendMusic(req, res, MUSIC.get(url));
  } else if (url === '/api/comments') {
    comments(req, res);
  } else if (url === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ok');
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
});

// rooms: name -> Map(peerId -> client)
const rooms = new Map();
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

wss.on('connection', (ws) => {
  const c = { id: crypto.randomBytes(8).toString('hex'), ws, rooms: new Map(), budget: 60, last: Date.now() };
  send(ws, { t: 'hello', peer: c.id });

  ws.on('message', (data) => {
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
    } else if (m.t === 'leave') {
      leave(c, m.r);
    }
  });

  ws.on('close', () => {
    for (const room of [...c.rooms.keys()]) leave(c, room);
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

server.listen(PORT, () => console.log(`Bastion server running on port ${PORT}`));
