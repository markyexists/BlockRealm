// Kingdom Conquest: the online map for players who beat the whole game.
// Everybody runs around one big map claiming land, like Conquer.io. The server (through social.mjs) runs this file
// and decides everything, so a changed game can't give itself land.
//
// How it plays: leave your land and you draw a trail. Get back to your land and everything you circled is yours.
// If a rival crosses your trail you lose the trail and go back to your keep, but you never lose your last 3 x 3 square.
//
// Keeping it fair (all checked here):
//   - Your keep (3 x 3 tiles) can never be taken or entered.
//   - A kingdom can't touch one less than half its size. It can't even walk on that land. The small one can fight back.
//   - After you take land from someone, or send them home, you can't touch them for 30 seconds.
//   - New, returning and just-beaten players have a shield for a few seconds.
//   - Standing around near someone else's keep sends you home.
//   - Very big kingdoms crumble at the edges, so nobody can own the whole map.

export const N = 128;                 // the map is N x N tiles
export const TICK = 140;              // milliseconds between steps (one tile each)
export const KEEP = 1;                // the keep is this many tiles each way from its middle: 3 x 3
const CELLS = N * N;
const MAX_HUMANS = 28, KINGDOMS = 9, MIN_BOTS = 2;
const GAP = 14;                       // keeps are at least this far apart
const BULLY = 2, TINY = 60;           // land of a kingdom BULLY times smaller is safe, once the bigger one has TINY tiles
const PAIR_REST = 30e3;               // after hurting someone, leave them alone this long
const START_SHIELD = 20e3, HIT_SHIELD = 10e3, HIT_REST = 2500;
const CAMP_NEAR = 6, CAMP_TIME = 5e3; // this close to another keep for this long is camping
const SOFT_CAP = Math.floor(CELLS * .14);
const BOT_CAP = Math.floor(CELLS * .045);
const GRACE = 20e3;                   // a player who drops out can come straight back
const IDLE = 5 * 60e3;                // nobody at the controls
const START_MAX = 225;                // the most land a returning kingdom starts with
const DX = [0, 0, 1, 0, -1], DZ = [0, -1, 0, 1, 0];   // stand, up, right, down, left
const BOTS = ['Frost King', 'Storm King', 'Sand King', 'Plague King', 'Inferno King', 'Goblin King', 'Lich King', 'Ash King', 'War King'];
export const COLORS = 24;

const at = (x, z) => z * N + x;
const inside = (x, z) => x >= 0 && z >= 0 && x < N && z < N;

export class Realm {
  // send(c, msg) talks to a client. load(fc) and save(fc, kingdom) keep each player's kingdom size.
  constructor({ send, load = () => null, save = () => {}, now = Date.now, rnd = Math.random, timer = true }) {
    Object.assign(this, { send, load, save, now, rnd, timer });
    this.reset();
  }
  reset() {
    this.own = new Uint8Array(CELLS);
    this.trail = new Uint8Array(CELLS);
    this.keep = new Uint8Array(CELLS);
    this.ps = new Map();              // number on the map -> player
    this.byFc = new Map();
    this.changed = new Set();         // tiles to tell everybody about
    this.lines = new Map();           // trail tiles to tell everybody about
    this.n = 0;
    clearInterval(this.iv); this.iv = null;
  }
  humans() { let n = 0; for (const p of this.ps.values()) if (!p.bot) n++; return n; }

  // ---- coming and going ----
  async enter(c, name) {
    const fc = c.fc;
    if (!fc || c.realmWait) return;
    c.realmWait = true;
    let old = null;
    try { old = await this.load(fc); } catch { old = null; }
    c.realmWait = false;
    if (c.realmGone || c.fc !== fc) return;
    let p = this.byFc.get(fc);
    if (p) {                            // came back, or opened the game twice: the newest one plays
      if (p.c && p.c !== c) { p.c.realm = null; this.send(p.c, { t: 'k', a: 'out', why: 'twice' }); }
      p.c = c; p.off = 0; p.name = name;
    } else {
      if (this.humans() >= MAX_HUMANS) return this.send(c, { t: 'k', a: 'out', why: 'full' });
      if (this.ps.size >= KINGDOMS && this.bots().length > MIN_BOTS) this.remove(this.bots().sort((a, b) => a.area - b.area)[0]);
      p = this.add({ name, fc, c });
      if (!p) return this.send(c, { t: 'k', a: 'out', why: 'full' });
      p.best = (old && old.best) || 0;
      p.back = Math.min(START_MAX, (old && old.size) || 0);
      if (p.back > 9) this.grow(p, p.back);
    }
    c.realm = p;
    p.input = this.now();
    this.fillBots();
    this.send(c, { t: 'k', a: 'in', id: p.id, n: N, tick: TICK, best: p.best, back: p.back > 9 ? p.back : 0, map: runs(this.own), lines: runs(this.trail), ps: [...this.ps.values()].map((q) => this.card(q)) });
    this.all({ t: 'k', a: 'new', p: this.card(p) }, p);
    if (this.timer && !this.iv) this.iv = setInterval(() => { try { this.step(); } catch (e) { console.error('realm', e); } }, TICK);
  }
  // The player closed the map or lost their connection.
  drop(c, now) {
    c.realmGone = true;
    const p = c.realm;
    c.realm = null;
    if (!p || p.c !== c) return;
    p.c = null;
    this.keepSize(p);
    if (now) this.remove(p);
    else { p.off = this.now(); this.home(p); }
    if (!this.humans()) this.reset();
  }
  message(c, m, name) {
    if (m.a === 'in') { c.realmGone = false; return this.enter(c, name); }
    const p = c.realm;
    if (!p) return null;
    if (m.a === 'd') {
      const d = m.d | 0;
      if (d < 0 || d > 4) return null;
      p.nd = d; p.input = this.now();
    } else if (m.a === 'out') this.drop(c, true);
    return null;
  }

  add({ name, fc = '', c = null, bot = false }) {
    let id = 1;
    while (this.ps.has(id)) id++;
    if (id > 250) return null;
    const spot = this.spot();
    if (!spot) return null;
    const used = new Set([...this.ps.values()].map((p) => p.col));
    let col = Math.floor(this.rnd() * COLORS);
    for (let i = 0; i < COLORS && used.has(col); i++) col = (col + 1) % COLORS;
    const t = this.now();
    const p = { id, name, fc, c, bot, col, hx: spot[0], hz: spot[1], x: spot[0], z: spot[1], d: 0, nd: 0, line: [], area: 0, best: 0, shield: t + (bot ? 0 : START_SHIELD), rest: 0, camp: 0, off: 0, input: t, pair: new Map(), plan: [], think: 0, moved: true, told: 0 };
    this.ps.set(id, p);
    if (fc) this.byFc.set(fc, p);
    for (let z = -KEEP; z <= KEEP; z++) for (let x = -KEEP; x <= KEEP; x++) { const i = at(p.hx + x, p.hz + z); this.keep[i] = id; this.set(i, id); }
    return p;
  }
  remove(p) {
    this.clearLine(p);
    for (let i = 0; i < CELLS; i++) { if (this.own[i] === p.id) this.set(i, 0); if (this.keep[i] === p.id) this.keep[i] = 0; }
    this.ps.delete(p.id);
    if (p.fc && this.byFc.get(p.fc) === p) this.byFc.delete(p.fc);
    for (const q of this.ps.values()) q.pair.delete(p.id);
    this.flush();                       // so the number can be used again without mix-ups
    this.all({ t: 'k', a: 'bye', id: p.id });
  }
  // A quiet place for a new keep: far from other keeps, on wild land if there is any.
  spot() {
    let best = null, score = -1;
    const keeps = [...this.ps.values()];
    for (let k = 0; k < 260; k++) {
      const x = 5 + Math.floor(this.rnd() * (N - 10)), z = 5 + Math.floor(this.rnd() * (N - 10));
      let near = 99;
      for (const p of keeps) near = Math.min(near, Math.max(Math.abs(p.hx - x), Math.abs(p.hz - z)));
      if (near < GAP) continue;
      let wild = 0;
      for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (!this.own[at(x + a, z + b)]) wild++;
      const s = wild * 10 + Math.min(near, 30);
      if (s > score) { score = s; best = [x, z]; }
    }
    return best;
  }
  // Gives a returning kingdom some of its land back, spreading over wild tiles around the keep.
  grow(p, size) {
    const seen = new Set([at(p.hx, p.hz)]), q = [[p.hx, p.hz]];
    for (let h = 0; h < q.length && p.area < size; h++) {
      const [x, z] = q[h], i = at(x, z);
      if (!this.own[i]) this.set(i, p.id);
      for (let d = 1; d <= 4; d++) { const a = x + DX[d], b = z + DZ[d]; if (!inside(a, b)) continue; const j = at(a, b); if (seen.has(j) || (this.own[j] && this.own[j] !== p.id)) continue; seen.add(j); q.push([a, b]); }
    }
  }
  bots() { return [...this.ps.values()].filter((p) => p.bot); }
  // Computer kingdoms keep the map lively when few players are on.
  fillBots() {
    while (this.ps.size < KINGDOMS || this.bots().length < MIN_BOTS) {
      const used = new Set(this.bots().map((b) => b.name)), name = BOTS.find((n) => !used.has(n));
      const b = name && this.add({ name, bot: true });
      if (!b) return;
      this.grow(b, 25 + Math.floor(this.rnd() * 60));
      this.all({ t: 'k', a: 'new', p: this.card(b) });
    }
  }
  keepSize(p) {
    if (p.bot || !p.fc) return;
    p.best = Math.max(p.best, p.area);
    try { this.save(p.fc, { size: p.area, best: p.best }); } catch { /* skip */ }
  }

  // ---- the rules ----
  set(i, id) {
    const old = this.own[i];
    if (old === id) return;
    if (old) { const q = this.ps.get(old); if (q) q.area--; }
    if (id) this.ps.get(id).area++;
    this.own[i] = id;
    this.changed.add(i);
  }
  // Why player p can't hurt player q, or '' if they can.
  shielded(p, q) {
    const t = this.now();
    if (q.off) return 'away';
    if (q.shield > t) return 'shield';
    if (p.area > TINY && p.area > q.area * BULLY) return 'small';
    if ((p.pair.get(q.id) || 0) > t) return 'rest';
    return '';
  }
  tell(p, e, q, n) { if (p.c) this.send(p.c, { t: 'k', a: 'e', e, by: q ? q.name : '', n: n || 0 }); }
  clearLine(p) {
    for (const i of p.line) if (this.trail[i] === p.id) { this.trail[i] = 0; this.lines.set(i, 0); }
    p.line = [];
  }
  home(p) {
    this.clearLine(p);
    p.x = p.hx; p.z = p.hz; p.d = 0; p.nd = 0; p.plan = []; p.camp = 0; p.moved = true; p.jump = true;
  }
  // Player q's trail was crossed by p. They go home and keep their land.
  cut(p, q) {
    const t = this.now();
    this.home(q);
    q.rest = t + HIT_REST; q.shield = t + HIT_REST + HIT_SHIELD;
    p.pair.set(q.id, t + PAIR_REST);
    this.tell(q, 'cut', p); this.tell(p, 'got', q);
  }
  // p got back to their own land: everything inside the trail becomes theirs, except what the rules protect.
  close(p) {
    const id = p.id, can = new Map();
    const may = (i) => {
      const o = this.own[i];
      if (o === id || this.keep[i]) return false;
      if (!o) return true;
      if (!can.has(o)) can.set(o, !this.shielded(p, this.ps.get(o)));
      return can.get(o);
    };
    const mine = new Uint8Array(CELLS);
    for (let i = 0; i < CELLS; i++) if (this.own[i] === id) mine[i] = 1;
    for (const i of p.line) mine[i] = 1;
    const out = new Uint8Array(CELLS), q = [];
    const push = (i) => { if (!mine[i] && !out[i]) { out[i] = 1; q.push(i); } };
    for (let k = 0; k < N; k++) { push(k); push(CELLS - 1 - k); push(k * N); push(k * N + N - 1); }
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % N; if (x) push(i - 1); if (x < N - 1) push(i + 1); if (i >= N) push(i - N); if (i < CELLS - N) push(i + N); }
    let got = 0;
    const from = new Map();
    const line = p.line;
    this.clearLine(p);
    const take = (i) => { if (!may(i)) return; const o = this.own[i]; if (o) from.set(o, (from.get(o) || 0) + 1); this.set(i, id); got++; };
    for (const i of line) take(i);
    for (let i = 0; i < CELLS; i++) if (!out[i]) take(i);
    for (const [o, n] of from) {
      const v = this.ps.get(o);
      if (n >= 6) p.pair.set(o, this.now() + PAIR_REST);
      this.tell(v, 'lost', p, n);
    }
    if (got) this.tell(p, 'took', null, got);
    p.best = Math.max(p.best, p.area);
  }

  move(p, t) {
    if (p.rest > t) return;
    if (p.off) { if (t - p.off > GRACE) p.gone = true; return; }
    if (p.bot) this.think(p, t);
    const here = at(p.x, p.z), onOwn = this.own[here] === p.id;
    // Standing still is only for your own land, so nobody can hide on a tile and wait.
    if (p.nd || onOwn) p.d = p.nd;
    if (!p.d && !onOwn) p.d = Math.abs(p.hx - p.x) > Math.abs(p.hz - p.z) ? (p.hx > p.x ? 2 : 4) : (p.hz > p.z ? 3 : 1);
    if (p.d) {
      const x = p.x + DX[p.d], z = p.z + DZ[p.d];
      if (inside(x, z) && this.open(p, x, z, t)) {
        const i = at(x, z), tr = this.trail[i];
        p.x = x; p.z = z; p.moved = true;
        if (tr && tr !== p.id) this.cut(p, this.ps.get(tr));
        if (this.own[i] !== p.id) this.mark(p, i);
        else if (p.line.length) this.close(p);
      } else if (!onOwn) this.mark(p, here);
    } else if (!onOwn) this.mark(p, here);
    this.camping(p, t);
  }
  mark(p, i) {
    if (this.trail[i] === p.id || this.trail[i]) return;
    this.trail[i] = p.id; p.line.push(i); this.lines.set(i, p.id);
  }
  // Can p step on this tile?
  open(p, x, z, t) {
    const i = at(x, z), o = this.own[i], k = this.keep[i], tr = this.trail[i];
    const no = (why, q) => { if (p.c && t - p.told > 2500) { p.told = t; this.tell(p, 'stop', q, why); } return false; };
    if (k && k !== p.id) return no('keep', this.ps.get(k));
    if (tr && tr !== p.id) { const why = this.shielded(p, this.ps.get(tr)); if (why) return no(why, this.ps.get(tr)); }
    if (o && o !== p.id) {
      const q = this.ps.get(o), why = this.shielded(p, q);
      // Already on land that has just become protected: let them walk out.
      if (why && this.own[at(p.x, p.z)] !== o) return no(why, q);
    }
    return true;
  }
  camping(p, t) {
    let near = null;
    for (const q of this.ps.values()) if (q !== p && Math.max(Math.abs(q.hx - p.x), Math.abs(q.hz - p.z)) <= CAMP_NEAR) { near = q; break; }
    if (!near) { p.camp = Math.max(0, p.camp - TICK); return; }
    p.camp += TICK;
    if (p.camp > CAMP_TIME) { this.home(p); p.rest = t + 1000; this.tell(p, 'camp', near); }
  }
  // Kingdoms over the soft limit slowly lose tiles from their edges.
  crumble() {
    for (const p of this.ps.values()) {
      const over = p.area - SOFT_CAP;
      if (over <= 0) continue;
      const edge = [];
      for (let i = 0; i < CELLS; i++) {
        if (this.own[i] !== p.id || this.keep[i]) continue;
        const x = i % N;
        if (!x || x === N - 1 || i < N || i >= CELLS - N || this.own[i - 1] !== p.id || this.own[i + 1] !== p.id || this.own[i - N] !== p.id || this.own[i + N] !== p.id) edge.push(i);
      }
      for (let k = Math.min(edge.length, Math.ceil(over / 60)); k > 0; k--) this.set(edge[Math.floor(this.rnd() * edge.length)], 0);
      if (this.n % 200 < 8) this.tell(p, 'big');
    }
  }

  // ---- the computer kingdoms ----
  think(p, t) {
    const mine = (x, z) => inside(x, z) && this.own[at(x, z)] === p.id;
    const danger = () => { for (const q of this.ps.values()) if (q !== p && !q.off && Math.abs(q.x - p.x) + Math.abs(q.z - p.z) < 7 && !this.shielded(q, p)) return true; return false; };
    if (p.line.length) {
      // Out on a trip: follow the plan, and run home if it gets risky or something is in the way.
      if (!p.run && (p.line.length > 26 || !p.plan.length || danger())) p.run = true;
      if (!p.run) { p.nd = p.plan.shift(); if (this.ok(p, p.nd, t)) return; p.run = true; }
      let best = 0, far = 1e9;
      for (let d = 1; d <= 4; d++) {
        if (!this.ok(p, d, t)) continue;
        const x = p.x + DX[d], z = p.z + DZ[d];
        const s = mine(x, z) ? -1 : Math.abs(p.hx - x) + Math.abs(p.hz - z) + (this.rnd() < .15 ? 3 : 0) + (this.trail[at(x, z)] === p.id ? 2 : 0);
        if (s < far) { far = s; best = d; }
      }
      p.nd = best;
      return;
    }
    p.run = false;
    if (t < p.think) { p.nd = 0; return; }
    if (!p.go || !this.ok(p, p.go, t)) p.go = 1 + Math.floor(this.rnd() * 4);
    p.nd = p.go;
    const x = p.x + DX[p.go], z = p.z + DZ[p.go];
    if (!inside(x, z)) { p.go = 0; p.nd = 0; return; }
    if (mine(x, z)) { if (this.rnd() < .06) p.go = 0; return; }
    if (p.area > BOT_CAP || danger()) { p.go = 0; p.nd = 0; p.think = t + 1500 + this.rnd() * 3000; return; }
    // At the edge: plan a loop out, sideways and back.
    const out = 2 + Math.floor(this.rnd() * 5), side = 3 + Math.floor(this.rnd() * 6), turn = this.rnd() < .5 ? 1 : 3;
    const s = (p.go - 1 + turn) % 4 + 1, b = (p.go + 1) % 4 + 1;
    p.plan = [...Array(out).fill(p.go), ...Array(side).fill(s), ...Array(out + 4).fill(b)];
    p.go = 0;
    p.think = t + 1000 + this.rnd() * 3500;
  }
  ok(p, d, t) { const x = p.x + DX[d], z = p.z + DZ[d]; return !!d && inside(x, z) && this.open(p, x, z, t); }

  // ---- one step of the game ----
  step() {
    const t = this.now();
    this.n++;
    const order = [...this.ps.values()];
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    for (const p of order) if (this.ps.has(p.id)) this.move(p, t);
    for (const p of order) {
      if (p.gone) { this.keepSize(p); this.remove(p); }
      else if (p.c && t - p.input > IDLE) { const c = p.c; this.drop(c, true); this.send(c, { t: 'k', a: 'out', why: 'idle' }); }
    }
    if (!this.humans()) return this.reset();
    if (this.n % 8 === 0) this.crumble();
    if (this.n % 150 === 0) { for (const p of this.ps.values()) this.keepSize(p); this.fillBots(); }
    this.flush();
  }
  flush() {
    const t = this.now(), m = { t: 'k', a: 't' };
    const p = [];
    for (const q of this.ps.values()) {
      const f = (q.shield > t ? 1 : 0) | (q.rest > t ? 2 : 0) | (q.off ? 4 : 0);
      if (!q.moved && f === q.f) continue;
      p.push([q.id, q.x, q.z, q.d, f | (q.jump ? 8 : 0)]);
      q.moved = false; q.jump = false; q.f = f;
    }
    if (p.length) m.p = p;
    if (this.changed.size) {
      // [first tile, how many, owner, ...]
      const o = [], list = [...this.changed].sort((a, b) => a - b);
      for (const i of list) { const k = o.length; if (k && o[k - 3] + o[k - 2] === i && o[k - 1] === this.own[i]) o[k - 2]++; else o.push(i, 1, this.own[i]); }
      m.o = o; this.changed.clear();
    }
    if (this.lines.size) { m.l = [...this.lines].flat(); this.lines.clear(); }
    if (m.p || m.o || m.l) this.all(m);
  }
  all(m, except) { for (const p of this.ps.values()) if (p.c && p !== except) this.send(p.c, m); }
  card(p) { return { id: p.id, n: p.name, col: p.col, bot: p.bot ? 1 : 0, hx: p.hx, hz: p.hz, x: p.x, z: p.z, d: p.d }; }
}

// A whole map as [how many, owner, how many, owner, ...]
function runs(a) {
  const o = [];
  for (let i = 0; i < a.length;) { let j = i; while (j < a.length && a[j] === a[i]) j++; o.push(j - i, a[i]); i = j; }
  return o;
}
