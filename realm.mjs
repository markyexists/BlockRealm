// Kingdom Conquest: one big online world for players who beat the whole game.
// Everybody starts with a castle, hires troops, marches around, and fights other kingdoms.
// The world is split into provinces, each with a checkpoint. Beat its guards and hold it, and the province is yours.
// The server (through social.mjs) runs this file and decides everything, so a changed game can't cheat.
//
// Keeping it fair (all checked here):
//   - A castle can be raided for gold, but never taken. Beaten players come back there with a few free troops.
//   - A kingdom can't attack one less than half its size. The small one can still attack, and then the big one may fight back.
//   - After you take a checkpoint from someone, raid them or beat their army, you must leave them alone for a minute.
//   - New and just-beaten players have a shield. It ends if they attack another kingdom.
//   - Waiting around at someone else's castle sends you home.
//   - Very big kingdoms get rebellions, so nobody can own the whole world.

export const SIZE = 1800;                // the world is SIZE x SIZE steps
const GRID = 36, CELL = SIZE / GRID;     // 36 x 36 provinces: 9 lands of 12 x 12, each with 9 realms of 4 x 4
export const TICK = 100;                 // milliseconds between steps
const SEND_EVERY = 2;                    // tell the players every second step
const MAX_HUMANS = 48, KINGDOMS = 32, MIN_BOTS = 8;

//               Swordsman Archer Spearman Knight Giant
export const HP = [60, 32, 55, 130, 520];
const DPS = [6, 8, 6, 14, 38];
export const COST = [25, 35, 35, 90, 260];
export const NEED = [1, 1, 1, 2, 3];     // castle level that unlocks each troop
// How well each troop does against each other one.
const MATCH = [[1, 1.1, 1.25, .8, .9], [.9, 1, 1.35, .75, 1.3], [.85, 1, 1, 1.8, 1.4], [1.25, 1.7, .6, 1, .9], [1.3, 1.2, 1, 1, 1]];
export const UPGRADE = [0, 300, 900, 2200, 5000];   // gold to reach level 2, 3, 4, 5
const KINDS = 5, MAXLV = 5;
const HERO_HP = 260, HERO_DPS = 16;

const REACH = 13, CP_REACH = 12, HOLD = 9, TAKE_TIME = 5;      // fighting, checkpoint guards, and capturing
const CASTLE_REACH = 20, HIRE_REACH = 24, CP_HIRE = 14;
const BULLY = 2, BULLY_MIN = 4;          // kingdoms with 4+ provinces can't touch ones less than half their size
const PAIR_REST = 60e3, START_SHIELD = 60e3, BEAT_SHIELD = 40e3, RAID_SHIELD = 180e3, BEAT_REST = 4e3;
const FIGHT_BACK = 20e3;
const CAMP_NEAR = 26, CAMP_TIME = 20e3;
const REBEL_AT = 48;                     // more provinces than this and checkpoints start to rebel
const BOT_CAP = 14;
const GRACE = 20e3, IDLE = 5 * 60e3;
const BACK_MAX = 13;                     // the most provinces a returning kingdom starts with
const BOTS = ['Frost King', 'Storm King', 'Sand King', 'Plague King', 'Inferno King', 'Goblin King', 'Lich King', 'Ash King', 'War King', 'Bandit King', 'River King', 'Mountain King', 'Bone King', 'Copper King', 'Wolf King', 'Thunder King', 'Moss King', 'Salt King', 'Iron Queen', 'Thorn Queen', 'Moon Queen', 'Raven Queen', 'Coral Queen', 'Amber Queen', 'Winter Queen', 'Shadow Queen', 'Tiger Queen', 'Marsh Queen', 'Silver Queen', 'Rose Queen', 'Ember Queen', 'Sky Queen', 'Stone Queen', 'Dune Queen'];
export const LANDS = ['The Frostlands', 'Thunder Peaks', 'Crystal Reach', 'Mossy Swamp', 'Heart of the Realms', 'Golden Desert', 'Flower Fields', 'The Old Jungle', 'Ember Wastes'];
// The nine realms of each land.
export const REALMS = [
  ['Icefang', 'Snowmere', 'Whitepine', 'Frostholm', 'Glacier Bay', 'Coldwater', 'Winter Row', 'Sleetmoor', 'Polar Rise'],
  ['Boltcrag', 'Greystone', 'Eagle Heights', 'Rumble Ridge', 'Stormhold', 'Cliffwatch', 'Slate Hills', 'Highpass', 'Echo Canyon'],
  ['Amethyst', 'Glimmerdeep', 'Prism Vale', 'Shardlands', 'Geode Hollow', 'Opal Coast', 'Quartz Hills', 'Sparkfield', 'Mirror Lake'],
  ['Bogwater', 'Toadstool', 'Reedmarsh', 'Murkwood', 'Lilypad Fen', 'Rotroot', 'Foggy Mire', 'Mudbank', 'Willow Sink'],
  ['Green Meadow', 'Oakshire', 'Kingsfield', 'Riverbend', 'Old Kingdom', 'Applewood', 'Millbrook', 'Fairhaven', 'Shepherd Hills'],
  ['Sunscar', 'Dune Sea', 'Cactus Flats', 'Mirage', 'Oasis', 'Scorpion Pass', 'Red Mesa', 'Dry Gulch', 'Pyramid Plain'],
  ['Rosewood', 'Tulip Downs', 'Honeyfield', 'Petal Coast', 'Blossom Heath', 'Daisy Hill', 'Lavender Row', 'Butterfly Glen', 'Sunflower Rise'],
  ['Vinewood', 'Tiger Creek', 'Parrot Bay', 'Lost Temple', 'Canopy', 'Fern Gully', 'Monkey Ridge', 'Mango Coast', 'Deeproot'],
  ['Cinderfall', 'Magma Flats', 'Ashmoor', 'Smokestack', 'Burnt Hollow', 'Obsidian', 'Charwood', 'Lavaside', 'Furnace Hills'],
].flat();
const KEEPS = ['The Ice Keep', 'The Thunder Keep', 'The Crystal Keep', 'The Bog Keep', "Tantrum's Keep", 'The Sun Keep', 'The Rose Keep', 'The Vine Keep', 'The Ember Keep'];
const NAME_A = ['Oak', 'Iron', 'Raven', 'Stone', 'Wolf', 'Silver', 'Black', 'Red', 'High', 'Old', 'Storm', 'Bright', 'Hawk', 'Lost', 'Bear', 'Twin', 'Dusk', "King's", 'Queen\'s', 'Copper', 'Fox', 'Long', 'Broken', 'White', 'Green', 'Golden', 'Hidden', 'Windy', 'Quiet', 'Giant\'s', 'Rusty', 'Misty', 'Pine', 'Elm', 'Cold', 'North', 'South', 'Far', 'Deer', 'Badger', 'Lion', 'Star', 'Moon', 'Sun', 'Flint', 'Amber', 'Crow', 'Boar'];
const NAME_B = ['Gate', 'Watch', 'Ford', 'Hill', 'Cross', 'Hollow', 'Post', 'Bridge', 'Rest', 'Point', 'Field', 'Tower', 'Camp', 'Mill', 'Crossing', 'Wall', 'Rock', 'Corner', 'Lookout', 'Fort', 'Den', 'Market', 'Well', 'Pass', 'Landing', 'Bend', 'Yard', 'Farm', 'Arch', 'Steps'];

const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const total = (a) => { let s = 0; for (let k = 0; k < KINDS; k++) s += a[k]; return s; };
export const counts = (a) => a.map((v, k) => (v > 0 ? Math.ceil(v / HP[k] - 1e-6) : 0));
const count = (a) => counts(a).reduce((s, v) => s + v, 0);
const troops = (...n) => HP.map((h, k) => h * (n[k] || 0));

// The same world every time, so players learn their way around.
let world = null;
export function makeWorld() {
  if (world) return world.map((q) => ({ ...q }));
  let seed = 20261228;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const list = [], used = new Set();
  for (let gz = 0; gz < GRID; gz++) for (let gx = 0; gx < GRID; gx++) {
    const home = gx % 2 === 0 && gz % 2 === 0, bio = Math.floor(gz / 12) * 3 + Math.floor(gx / 12), realm = bio * 9 + Math.floor(gz % 12 / 4) * 3 + Math.floor(gx % 12 / 4);
    const fort = gx % 4 === 1 && gz % 4 === 1, hollow = gx % 12 === 5 && gz % 12 === 5;
    const j = home ? 5 : 10;
    let name = '';
    if (hollow) name = KEEPS[bio];
    else if (!home) do { name = NAME_A[Math.floor(rnd() * NAME_A.length)] + ' ' + NAME_B[Math.floor(rnd() * NAME_B.length)]; } while (used.has(name));
    used.add(name);
    list.push({ i: list.length, x: Math.round((gx + .5) * CELL + (rnd() - .5) * 2 * j), z: Math.round((gz + .5) * CELL + (rnd() - .5) * 2 * j), realm, bio, kind: home ? 1 : hollow ? 3 : fort ? 2 : 0, name, near: new Set() });
  }
  // Provinces are next to each other if their land touches (each spot belongs to the closest middle).
  const S = 4, W = SIZE / S, own = new Uint16Array(W * W);
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
    let b = 0, bd = 1e9;
    const cx = Math.floor((x * S + 2) / CELL), cz = Math.floor((z * S + 2) / CELL);
    for (let j = Math.max(0, cz - 1); j <= Math.min(GRID - 1, cz + 1); j++) for (let i = Math.max(0, cx - 1); i <= Math.min(GRID - 1, cx + 1); i++) { const p = list[j * GRID + i], d = (p.x - x * S - 2) ** 2 + (p.z - z * S - 2) ** 2; if (d < bd) { bd = d; b = p.i; } }
    own[z * W + x] = b;
  }
  const edge = new Map(), touch = (a, b) => { if (a !== b) { const k = Math.min(a, b) * 5000 + Math.max(a, b); edge.set(k, (edge.get(k) || 0) + 1); } };
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) { const a = own[z * W + x]; if (x < W - 1) touch(a, own[z * W + x + 1]); if (z < W - 1) touch(a, own[z * W + W + x]); }
  for (const [k, n] of edge) if (n > 1) { const a = Math.floor(k / 5000), b = k % 5000; list[a].near.add(b); list[b].near.add(a); }
  world = list;
  return world.map((q) => ({ ...q }));
}

export class Realm {
  // send(c, msg) talks to a client. load(fc) and save(fc, kingdom) keep each player's kingdom.
  constructor({ send, load = () => null, save = () => {}, now = Date.now, rnd = Math.random, timer = true }) {
    Object.assign(this, { send, load, save, now, rnd, timer });
    this.reset();
  }
  reset() {
    this.land = makeWorld();
    for (const c of this.land) Object.assign(c, { o: 0, g: this.guards(c), cap: 0, by: 0, hot: 0, said: 0, dirty: false });
    this.taking = new Set();          // checkpoints being captured right now
    this.ps = new Map();              // number in the world -> player
    this.byFc = new Map();
    this.n = 0;
    clearInterval(this.iv); this.iv = null;
  }
  // The guards of a checkpoint nobody owns.
  guards(c) {
    if (c.kind === 1) return troops();
    if (c.kind === 3) return troops(24, 14, 10, 6, 3);
    if (c.kind === 2) return troops(12, 7, 3);
    return troops(5 + (c.i * 7) % 4, 2 + (c.i * 5) % 3);
  }
  // The guards an owned checkpoint grows back to by itself.
  post(c, p) { return (c.kind === 3 ? 14 : c.kind === 2 ? 9 : 4) + p.lv; }
  humans() { let n = 0; for (const p of this.ps.values()) if (!p.bot) n++; return n; }
  bots() { return [...this.ps.values()].filter((p) => p.bot); }

  // ---- coming and going ----
  async enter(c, name) {
    const fc = c.fc;
    if (!fc || c.realmWait) return;
    c.realmWait = true;
    let old = null;
    try { old = await this.load(fc); } catch { old = null; }
    c.realmWait = false;
    if (c.realmGone || c.fc !== fc) return;
    if (!old || old.v !== 2) old = null;
    let p = this.byFc.get(fc), back = 0;
    if (p) {                            // came back, or opened the game twice: the newest one plays
      if (p.c && p.c !== c) { p.c.realm = null; this.send(p.c, { t: 'k', a: 'out', why: 'twice' }); }
      p.c = c; p.off = 0; p.name = name;
    } else {
      if (this.humans() >= MAX_HUMANS) return this.send(c, { t: 'k', a: 'out', why: 'full' });
      if (this.ps.size >= KINGDOMS && this.bots().length > MIN_BOTS) this.remove(this.bots().sort((a, b) => a.n - b.n)[0]);
      p = this.add({ name, fc, c });
      if (!p) return this.send(c, { t: 'k', a: 'out', why: 'full' });
      if (old) {
        p.lv = Math.max(1, Math.min(MAXLV, old.lv | 0)); p.gold = Math.max(120, Math.min(20000, old.gold | 0)); p.best = old.best | 0;
        const T = Array.isArray(old.army) ? old.army : [];
        for (let k = 0, room = this.cap(p); k < KINDS; k++) { const v = Math.max(0, Math.min(room, T[k] | 0)); room -= v; p.army[k] = Math.max(p.army[k], v * HP[k]); }
        back = this.giveBack(p, Math.min(BACK_MAX, (old.n | 0) - 1));
      }
    }
    c.realm = p;
    p.input = this.now();
    this.fillBots();
    this.send(c, { t: 'k', a: 'in', id: p.id, v: 3, size: SIZE, grid: GRID, back, land: this.land.map((q) => [q.x, q.z, q.realm, q.kind, q.name, [...q.near]]), realms: REALMS, lands: LANDS, hp: HP, cost: COST, need: NEED, up: UPGRADE, cp: this.land.map((q) => this.spot(q)), ps: [...this.ps.values()].map((q) => this.card(q)), f: [...this.ps.values()].map((q) => this.where(q)) });
    this.all({ t: 'k', a: 'new', p: this.card(p) }, p);
    this.wallet(p);
    if (this.timer && !this.iv) this.iv = setInterval(() => { try { this.step(); } catch (e) { console.error('realm', e); } }, TICK);
  }
  // The player closed the world or lost their connection.
  drop(c, now) {
    c.realmGone = true;
    const p = c.realm;
    c.realm = null;
    if (!p || p.c !== c) return;
    p.c = null; p.dir = -1;
    this.keep(p);
    if (now) this.remove(p); else p.off = this.now();
    if (!this.humans()) this.reset();
  }
  message(c, m, name) {
    if (m.a === 'in') { c.realmGone = false; return this.enter(c, name); }
    const p = c.realm;
    if (!p) return null;
    p.input = this.now();
    if (m.a === 'd') { const d = m.d | 0; p.dir = d >= 0 && d < 64 ? d : -1; }
    else if (m.a === 'buy') this.buy(p, m.k | 0, m.n | 0);
    else if (m.a === 'up') this.upgrade(p);
    else if (m.a === 'post') this.leave(p, m.n | 0);
    else if (m.a === 'charge') this.charge(p);
    else if (m.a === 'home') this.goHome(p);
    else if (m.a === 'out') this.drop(c, true);
    return null;
  }

  add({ name, fc = '', c = null, bot = false }) {
    let id = 1;
    while (this.ps.has(id)) id++;
    // A free castle with room around it, close enough to other kingdoms to have somebody to fight. The world is huge,
    // so most of the computer kings settle around the players, and the rest live anywhere.
    const free = this.land.filter((q) => q.kind === 1 && !q.o);
    if (!free.length) return null;
    const all = [...this.ps.values()], people = all.filter((p) => !p.bot), anywhere = bot && this.rnd() < .35;
    let home = null, score = -1e9;
    for (const q of free) {
      let near = 1e9, person = 1e9;
      for (const p of all) near = Math.min(near, dist(p.hx, p.hz, q.x, q.z));
      for (const p of people) person = Math.min(person, dist(p.hx, p.hz, q.x, q.z));
      let wild = 0;
      for (const j of q.near) if (this.land[j].kind !== 1 && !this.land[j].o) wild++;
      let s = wild * 30 + Math.min(near, 150) * 1.5 + this.rnd() * 60;
      if (people.length && !anywhere) s -= Math.max(0, person - 200) * 1.5;
      else if (anywhere) s += this.rnd() * 400;
      else s -= dist(q.x, q.z, SIZE / 2, SIZE / 2) * .15;    // the first player starts around the middle
      if (s > score) { score = s; home = q; }
    }
    const used = new Set([...this.ps.values()].map((p) => p.col));
    let col = 0;                        // colors next to each other in the list look very different
    while (used.has(col)) col++;
    const t = this.now();
    const p = {
      id, name, fc, c, bot, col, home: home.i, hx: home.x, hz: home.z, x: home.x, z: home.z + 15, dir: -1, face: 16,
      army: troops(8, 4), hp: HERO_HP, gold: 120, lv: 1, n: 1, best: 1, wall: 0, wallHit: 0,
      shield: t + (bot ? 0 : START_SHIELD), raidSafe: 0, rest: 0, camp: 0, off: 0, input: t, pair: new Map(), mad: new Map(),
      chargeTo: 0, chargeAt: 0, hit: 0, tgt: 0, think: 0, goal: null, told: 0, moved: true, jump: true, homeAt: 0,
    };
    p.wall = this.wallMax(p);
    home.o = id; home.dirty = true;
    this.ps.set(id, p);
    if (fc) this.byFc.set(fc, p);
    return p;
  }
  remove(p) {
    for (const c of this.land) if (c.o === p.id) { c.o = 0; c.g = this.guards(c); c.cap = 0; c.by = 0; c.dirty = true; } else if (c.by === p.id) { c.by = 0; c.cap = 0; c.dirty = true; }
    this.ps.delete(p.id);
    if (p.fc && this.byFc.get(p.fc) === p) this.byFc.delete(p.fc);
    for (const q of this.ps.values()) { q.pair.delete(p.id); q.mad.delete(p.id); }
    this.flush();                       // so the number can be used again without mix-ups
    this.all({ t: 'k', a: 'bye', id: p.id });
  }
  // A returning kingdom gets some provinces back, as long as nobody owns them now.
  giveBack(p, n) {
    let got = 0;
    const q = [p.home], seen = new Set(q);
    for (let h = 0; h < q.length && got < n; h++) for (const j of this.land[q[h]].near) {
      if (seen.has(j) || got >= n) continue;
      seen.add(j);
      const c = this.land[j];
      if (c.kind || c.o) continue;
      this.own(c, p); got++; q.push(j);
    }
    return got;
  }
  own(c, p) {
    const old = this.ps.get(c.o);
    if (old) old.n--;
    c.o = p ? p.id : 0; c.cap = 0; c.by = 0; c.dirty = true;
    if (p) { p.n++; p.best = Math.max(p.best, p.n); c.g = troops(Math.ceil(this.post(c, p) / 2)); } else c.g = this.guards(c);
  }
  // Computer kingdoms keep the world busy when few players are on.
  fillBots() {
    while (this.ps.size < KINGDOMS || this.bots().length < MIN_BOTS) {
      const used = new Set(this.bots().map((b) => b.name)), names = BOTS.filter((n) => !used.has(n)), name = names[Math.floor(this.rnd() * names.length)];
      const b = name && this.add({ name, bot: true });
      if (!b) return;
      this.giveBack(b, Math.floor(this.rnd() * 3));
      this.all({ t: 'k', a: 'new', p: this.card(b) });
    }
  }
  keep(p) {
    if (p.bot || !p.fc) return;
    try { this.save(p.fc, { v: 2, lv: p.lv, gold: Math.floor(p.gold), n: p.n, best: p.best, army: counts(p.army) }); } catch { /* skip */ }
  }

  // ---- money, troops and castles ----
  cap(p) { return Math.min(90, 16 + p.lv * 8 + p.n * 2); }
  income(p) {
    let g = 3 + p.lv;
    const per = new Map();
    for (const c of this.land) if (c.o === p.id && c.kind !== 1) { g += c.kind === 3 ? 6 : c.kind === 2 ? 3 : 1.2; per.set(c.realm, (per.get(c.realm) || 0) + 1); }
    for (const n of per.values()) if (n === 12) g += 10;     // a whole realm: a crown and a bonus
    return g;
  }
  crowns(p) { const per = new Map(), o = []; for (const c of this.land) if (c.o === p.id && c.kind !== 1) per.set(c.realm, (per.get(c.realm) || 0) + 1); for (const [r, n] of per) if (n === 12) o.push(r); return o; }
  wallMax(p) { return 3000 + p.lv * 2500; }
  // Where the player can hire: their castle, or a checkpoint they own.
  camp(p) {
    if (dist(p.x, p.z, p.hx, p.hz) < HIRE_REACH) return this.land[p.home];
    for (const c of this.land) if (c.o === p.id && c.kind !== 1 && dist(p.x, p.z, c.x, c.z) < CP_HIRE) return c;
    return null;
  }
  buy(p, k, n) {
    if (!(k >= 0 && k < KINDS) || n < 1) return this.tell(p, 'no', null, 0, 'what');
    if (p.lv < NEED[k]) return this.tell(p, 'no', null, NEED[k], 'level');
    if (!this.camp(p)) return this.tell(p, 'no', null, 0, 'far');
    const room = this.cap(p) - count(p.army);
    if (room < 1) return this.tell(p, 'no', null, 0, 'room');
    n = Math.min(n, 10, room, Math.floor(p.gold / COST[k]));
    if (n < 1) return this.tell(p, 'no', null, 0, 'gold');
    p.gold -= n * COST[k]; p.army[k] += n * HP[k]; p.moved = true;
    this.tell(p, 'hired', null, n, k); this.wallet(p);
  }
  upgrade(p) {
    if (p.lv >= MAXLV) return;
    if (dist(p.x, p.z, p.hx, p.hz) > HIRE_REACH) return this.tell(p, 'no', null, 0, 'castle');
    if (p.gold < UPGRADE[p.lv]) return this.tell(p, 'no', null, 0, 'gold');
    p.gold -= UPGRADE[p.lv]; p.lv++; p.wall = this.wallMax(p);
    this.all({ t: 'k', a: 'lv', id: p.id, lv: p.lv });
    this.tell(p, 'grew', null, p.lv); this.wallet(p);
  }
  // Leaves some troops to guard a checkpoint, a fair mix of what's in the army.
  leave(p, n) {
    const c = this.camp(p);
    if (!c || c.kind === 1) return this.tell(p, 'no', null, 0, 'post');
    n = Math.max(1, Math.min(10, n));
    let left = 0;
    for (; left < n; left++) {
      if (count(p.army) < 2 || count(c.g) >= 40) break;
      let k = 0;
      for (let j = 1; j < KINDS; j++) if (p.army[j] / HP[j] > p.army[k] / HP[k]) k = j;
      const v = Math.min(p.army[k], HP[k]);
      p.army[k] -= v; c.g[k] += v;
    }
    if (left) { c.dirty = true; p.moved = true; this.tell(p, 'posted', null, left); }
  }
  charge(p) {
    const t = this.now();
    if (t < p.chargeAt || p.rest > t) return;
    p.chargeTo = t + 5000; p.chargeAt = t + 20000; p.moved = true;
  }
  goHome(p) {
    const t = this.now();
    if (p.rest > t || t - p.hit < 6000) return this.tell(p, 'no', null, 0, 'fight');
    if (t < p.homeAt) return this.tell(p, 'no', null, Math.ceil((p.homeAt - t) / 1000), 'wait');
    p.homeAt = t + 45e3; this.toCastle(p);
  }
  toCastle(p) { p.x = p.hx; p.z = p.hz + 15; p.dir = -1; p.camp = 0; p.goal = null; p.tgt = 0; p.moved = true; p.jump = true; }
  wallet(p) { if (p.c) this.send(p.c, { t: 'k', a: 'w', g: Math.floor(p.gold), i: Math.round(this.income(p) * 10) / 10, cap: this.cap(p), lv: p.lv, best: p.best, wall: Math.round(p.wall / this.wallMax(p) * 100), cr: this.crowns(p), rest: [...p.pair].filter(([, v]) => v > this.now()).map(([k]) => k) }); }
  tell(p, e, q, n, k) { if (p && p.c) this.send(p.c, { t: 'k', a: 'e', e, by: q ? q.name : '', n: n || 0, k: k === undefined ? '' : k }); }

  // ---- the rules ----
  // Why p can't hurt q right now, or '' if they can. self: p is only defending their own army.
  safe(p, q, self) {
    const t = this.now();
    if (q.off) return 'away';
    if (self && (p.mad.get(q.id) || 0) > t) return '';
    if (q.shield > t) return 'shield';
    if (p.n >= BULLY_MIN && p.n > q.n * BULLY) return 'small';
    if ((p.pair.get(q.id) || 0) > t) return 'rest';
    return '';
  }
  // Why p can't take this checkpoint, or ''.
  closed(p, c) {
    if (c.kind === 1) return 'castle';
    if (c.o === p.id) return 'mine';
    if (c.o) { const why = this.safe(p, this.ps.get(c.o)); if (why) return why; }
    for (const j of c.near) if (this.land[j].o === p.id) return '';
    return 'far';
  }
  // p attacks q's things: p loses their own shield, and q may fight back.
  provoke(p, q) { const t = this.now(); if (p.shield > t) { p.shield = 0; p.moved = true; } q.mad.set(p.id, t + FIGHT_BACK); }

  // One side hits the other for dt seconds. a, d: health of each kind of troop. Returns the damage that got past the troops.
  strike(a, d, dt, far, boost = 0, times = 1) {
    let all = 0;
    const n = [];
    for (let k = 0; k < KINDS; k++) { n[k] = d[k] / HP[k]; all += n[k]; }
    let out = 0;
    const lose = [0, 0, 0, 0, 0];
    for (let k = 0; k < KINDS; k++) {
      if (!a[k] || (far && k !== 1)) continue;
      const hit = Math.pow(a[k] / HP[k], .92) * DPS[k] * dt * times;
      if (!all) { out += hit; continue; }
      for (let j = 0; j < KINDS; j++) lose[j] += hit * MATCH[k][j] * n[j] / all;
    }
    const hero = boost * dt * times;
    if (all) for (let j = 0; j < KINDS; j++) lose[j] += hero * n[j] / all; else out += hero;
    for (let j = 0; j < KINDS; j++) { if (lose[j] > d[j]) out += (lose[j] - d[j]) * .5; d[j] = Math.max(0, d[j] - lose[j]); }
    return out;
  }
  power(p, t, q) {
    let m = p.chargeTo > t ? 1.4 : 1;
    const c = this.at(p.x, p.z);
    if (c && c.o === p.id) m *= 1.15;                 // fighting on your own land
    if (q && q.n > p.n) m *= 1.1;                     // the smaller kingdom fights harder
    return m;
  }
  at(x, z) {
    let b = null, bd = 1e9;
    const gx = Math.floor(x / CELL), gz = Math.floor(z / CELL);
    for (let j = gz - 1; j <= gz + 1; j++) for (let i = gx - 1; i <= gx + 1; i++) { if (i < 0 || j < 0 || i >= GRID || j >= GRID) continue; const c = this.land[j * GRID + i], d = (c.x - x) ** 2 + (c.z - z) ** 2; if (d < bd) { bd = d; b = c; } }
    return b;
  }
  hurtHero(p, dmg, by) {
    if (dmg <= 0) return;
    p.hp -= dmg;
    if (p.hp <= 0) this.beaten(p, by);
  }
  beaten(p, by) {
    const t = this.now();
    if (by) {
      const loot = Math.floor(p.gold * .25);
      p.gold -= loot; by.gold += loot;
      by.pair.set(p.id, t + PAIR_REST);
      this.tell(by, 'won', p, loot); this.tell(p, 'beat', by, loot); this.wallet(by);
    } else this.tell(p, 'beat', null, 0);
    p.army = troops(8, 3); p.hp = HERO_HP; p.rest = t + BEAT_REST; p.shield = t + BEAT_REST + BEAT_SHIELD; p.mad.clear();
    this.toCastle(p); this.wallet(p);
  }

  // Away from any fight, armies travel fast. The world is big!
  riding(p, t) { return t - p.hit > 5000; }

  move(p, t, dt) {
    if (p.rest > t || p.dir < 0) return;
    const n = counts(p.army);
    let v = 11;
    if (n[4]) v = 9.5; else if (n[3] && n[3] >= n[0] + n[1] + n[2]) v = 13;
    if (p.chargeTo > t) v *= 1.45; else if (this.riding(p, t)) v *= 1.6;
    const a = p.dir / 64 * Math.PI * 2;
    let x = p.x + Math.cos(a) * v * dt, z = p.z + Math.sin(a) * v * dt;
    p.face = p.dir;
    x = Math.max(4, Math.min(SIZE - 4, x)); z = Math.max(4, Math.min(SIZE - 4, z));
    // Castles and checkpoint towers are solid.
    const c = this.at(x, z);
    if (c) {
      const h = c.kind === 1 ? (c.o ? 11 : 6) : c.kind ? 4.5 : 2.6, dx = x - c.x, dz = z - c.z;
      if (Math.abs(dx) < h && Math.abs(dz) < h) { if (h - Math.abs(dx) < h - Math.abs(dz)) x = c.x + (dx < 0 ? -h : h); else z = c.z + (dz < 0 ? -h : h); }
    }
    if (x !== p.x || z !== p.z) { p.x = x; p.z = z; p.moved = true; }
  }

  // Everyone fights whoever is closest and allowed.
  fight(t, dt) {
    const P = [...this.ps.values()].filter((p) => !p.off && p.rest <= t);
    for (const p of P) {
      let q = null, bd = REACH;
      for (const o of P) {
        if (o === p) continue;
        const d = dist(p.x, p.z, o.x, o.z);
        if (d >= bd || this.safe(p, o, true)) continue;
        // Nobody starts a fight with someone who isn't allowed to hit them, unless they charge.
        if ((p.mad.get(o.id) || 0) < t && p.chargeTo < t && this.safe(o, p)) continue;
        bd = d; q = o;
      }
      const old = p.tgt; p.tgt = 0;
      if (q) {
        this.provoke(p, q);
        const past = this.strike(p.army, q.army, dt, bd > 8, bd > 8 ? 0 : HERO_DPS, this.power(p, t, q));
        p.tgt = q.id; p.hit = q.hit = t; q.moved = p.moved = true;
        this.hurtHero(q, past, p);
      } else this.siege(p, t, dt);
      if (old !== p.tgt) p.moved = true;
    }
    // Checkpoint guards hit back.
    // (An army within reach of a checkpoint is always closer to it than to any other, so at() finds the right one.)
    const here = new Map();
    for (const p of P) { const c = this.at(p.x, p.z); if (c && c.kind !== 1 && dist(p.x, p.z, c.x, c.z) < CP_REACH) { if (!here.has(c)) here.set(c, []); here.get(c).push(p); } }
    const quiet = this.n % 40 === 0;
    for (const c of quiet ? this.land : new Set([...here.keys(), ...this.taking])) {
      if (c.kind === 1) continue;
      const has = total(c.g) > 0;
      let who = null, bd = CP_REACH, held = false, taker = null;
      for (const p of here.get(c) || []) {
        const d = dist(p.x, p.z, c.x, c.z);
        if (p.id === c.o) { held = true; continue; }
        if (this.closed(p, c)) continue;
        if (d < bd) { bd = d; who = p; }
        if (d < HOLD && !taker) taker = p; else if (d < HOLD && taker) held = true;     // two attackers: nobody gets it yet
      }
      if (has) {
        if (who) { const past = this.strike(c.g, who.army, dt, bd > 9, 0, c.o ? 1.1 : .9); who.moved = true; who.hit = t; this.hurtHero(who, past, this.ps.get(c.o)); }
        if (c.cap) { c.cap = 0; c.by = 0; c.dirty = true; }
      } else if (taker && !held) {
        if (c.by !== taker.id) { c.by = taker.id; c.cap = 0; }
        c.cap += dt / TAKE_TIME; c.dirty = true;
        if (c.cap >= 1) this.take(taker, c, t);
      } else if (c.cap && !held) { c.cap = Math.max(0, c.cap - dt / TAKE_TIME); c.dirty = true; }
      if (c.cap) this.taking.add(c); else this.taking.delete(c);
      // Guards slowly come back when it's quiet.
      if (quiet && t - c.hot > 8000) {
        const p = this.ps.get(c.o);
        if (p) { if (count(c.g) < this.post(c, p)) { c.g[count(c.g) % 3 === 2 ? 1 : 0] += HP[count(c.g) % 3 === 2 ? 1 : 0]; c.dirty = true; } }
        else { const full = this.guards(c); if (total(c.g) < total(full)) { for (let k = 0; k < KINDS; k++) c.g[k] = Math.min(full[k], c.g[k] + full[k] * .12); c.dirty = true; } }
      }
    }
  }
  // p fights a checkpoint's guards or a castle.
  siege(p, t, dt) {
    const c = this.at(p.x, p.z);
    if (!c) return;
    const d = dist(p.x, p.z, c.x, c.z);
    if (c.kind !== 1) {
      if (d >= CP_REACH) return;
      const why = this.closed(p, c);
      if (why) { if (d < HOLD && why !== 'mine') this.warn(p, why, c, t); return; }
      const q = this.ps.get(c.o);
      if (q) { this.provoke(p, q); if (t - c.said > 25e3) { c.said = t; this.tell(q, 'alarm', p, 0, c.name); } }
      if (total(c.g) > 0) { this.strike(p.army, c.g, dt, d > 9, d > 9 ? 0 : HERO_DPS, this.power(p, t, q) * (p.army[4] > 0 ? 1.1 : 1)); p.tgt = 1000 + c.i; p.hit = c.hot = t; p.moved = true; c.dirty = true; }
      return;
    }
    const q = this.ps.get(c.o);
    if (!q || q === p || d >= CASTLE_REACH) return;
    // Raiding a castle needs a charge first, so nobody does it by accident while riding past.
    if (p.raid !== q.id) { if (p.chargeTo <= t) return; p.raid = q.id; }
    const why = q.raidSafe > t ? 'raided' : this.safe(p, q);
    if (why) { this.warn(p, why, q, t); p.raid = 0; return; }
    this.provoke(p, q);
    if (t - q.wallHit > 20e3) this.tell(q, 'siege', p);
    q.wallHit = t;
    q.wall -= this.strike(p.army, [0, 0, 0, 0, 0], dt, d > 17, HERO_DPS, this.power(p, t, q) * (1 + p.army[4] / HP[4] * .15));
    const past = this.strike(troops(3 + q.lv * 2, 4 + q.lv * 3), p.army, dt, false, 0, 1);
    p.tgt = 10000 + q.id; p.hit = t; p.moved = true;
    if (q.wall <= 0) {
      const loot = Math.floor(q.gold * .35) + 40 * q.lv;
      q.gold = Math.max(0, q.gold - loot); p.gold += loot;
      q.wall = this.wallMax(q) * .5; q.raidSafe = t + RAID_SHIELD; p.pair.set(q.id, t + PAIR_REST); p.raid = 0; p.tgt = 0;
      this.tell(p, 'raid', q, loot); this.tell(q, 'raided', p, loot); this.wallet(p); this.wallet(q);
      this.toCastle(p);
    }
    this.hurtHero(p, past, q);
  }
  warn(p, why, q, t) { if (t - p.told > 6000) { p.told = t; this.tell(p, 'stop', this.ps.get(q.o) || (q.hx ? q : null), 0, why); } }
  take(p, c, t) {
    const q = this.ps.get(c.o);
    if (q) { p.pair.set(q.id, t + PAIR_REST); this.tell(q, 'lost', p, 0, c.name); }
    this.own(c, p);
    c.hot = t;
    const bonus = c.kind === 3 ? 600 : c.kind === 2 ? 150 : 40;
    p.gold += bonus;
    this.tell(p, 'took', q, bonus, c.name);
    if (this.crowns(p).includes(c.realm)) this.all({ t: 'k', a: 'e', e: 'crown', by: p.name, n: 0, k: REALMS[c.realm] });
    this.wallet(p); if (q) this.wallet(q);
  }
  camping(p, t) {
    let near = null;
    for (const q of this.ps.values()) if (q !== p && dist(p.x, p.z, q.hx, q.hz) < CAMP_NEAR) near = q;
    if (!near) { p.camp = Math.max(0, p.camp - TICK); if (p.raid) p.raid = 0; return; }
    if (t - p.hit < 1500) return;
    p.camp += TICK;
    if (p.camp > CAMP_TIME) { this.toCastle(p); this.tell(p, 'camp', near); }
  }
  // Troops rest and heal on their own land. Only the wounded heal: lost troops have to be hired again.
  heal(p, t) {
    if (t - p.hit < 5000) return;
    const c = this.at(p.x, p.z), home = c && c.o === p.id;
    if (p.hp < HERO_HP) { p.hp = Math.min(HERO_HP, p.hp + (home ? 25 : 8)); p.moved = true; }
    if (home) for (let k = 0; k < KINDS; k++) { const r = p.army[k] % HP[k]; if (r > 1e-6) p.army[k] += Math.min(HP[k] - r, HP[k] * .2); }
    if (t - p.wallHit > 15e3) p.wall = Math.min(this.wallMax(p), p.wall + this.wallMax(p) * .02);
  }
  // Kingdoms that own too much: a checkpoint on the edge breaks away.
  rebel(p) {
    if (p.n <= REBEL_AT) return;
    const L = this.land.filter((c) => c.o === p.id && c.kind !== 1 && [...c.near].some((j) => this.land[j].o !== p.id));
    const c = L[Math.floor(this.rnd() * L.length)];
    if (c) { this.own(c, null); this.tell(p, 'rebel', null, 0, c.name); }
  }

  // ---- the computer kingdoms ----
  think(p, t) {
    const aim = (x, z, stop) => { const d = dist(p.x, p.z, x, z); p.dir = d < stop ? -1 : (Math.round(Math.atan2(z - p.z, x - p.x) / Math.PI / 2 * 64) + 64) % 64; return d < stop; };
    if (p.goal && this.n % 10) { if (p.goal.x !== undefined) aim(p.goal.x, p.goal.z, p.goal.stop); return; }
    if (this.n % 10) return;
    const n = count(p.army), here = this.camp(p);
    // Hire whenever there's a camp close by.
    if (here && n < this.cap(p) - 2) for (const k of [3, 0, 1, 2, 4].sort(() => this.rnd() - .5)) if (p.lv >= NEED[k] && p.gold >= COST[k] * 2) { this.buy(p, k, 3); break; }
    if (p.lv < 4 && p.gold > UPGRADE[p.lv] * 1.4 && dist(p.x, p.z, p.hx, p.hz) < HIRE_REACH) this.upgrade(p);
    if (n < 8 && p.tgt < 1000) { p.goal = { x: p.hx, z: p.hz + 15, stop: 3 }; p.think = t + 8000; return; }
    if (p.goal && p.goal.c !== undefined) {
      const c = this.land[p.goal.c];
      if (!this.closed(p, c) && total(p.army) > total(c.g) * .5) { if (t < p.goal.end) return; }
      p.goal = null;
    }
    if (t < p.think) return;
    p.think = t + 4000 + this.rnd() * 9000;
    if (p.n >= BOT_CAP) { const m = this.land.filter((c) => c.o === p.id), c = m[Math.floor(this.rnd() * m.length)]; p.goal = { x: c.x + 5, z: c.z + (c.kind === 1 ? 15 : 7), stop: 3 }; return; }
    let best = null, bs = 1e9;
    for (const c of this.land) {
      if (this.closed(p, c)) continue;
      const need = total(c.g) * 1.35;
      if (total(p.army) < need) continue;
      const s = dist(p.x, p.z, c.x, c.z) + (c.o ? 60 : 0) + this.rnd() * 40;
      if (s < bs) { bs = s; best = c; }
    }
    if (best) p.goal = { x: best.x + 4, z: best.z + 5, stop: 2.5, c: best.i, end: t + 60e3 };
    else p.goal = { x: p.hx, z: p.hz + 15, stop: 3 };
  }

  // ---- one step of the game ----
  step() {
    const t = this.now(), dt = TICK / 1000;
    this.n++;
    for (const p of [...this.ps.values()]) {
      if (p.off) { if (t - p.off > GRACE) { this.keep(p); this.remove(p); } continue; }
      if (p.bot) this.think(p, t);
      this.move(p, t, dt);
      this.camping(p, t);
      if (p.c && t - p.input > IDLE) { const c = p.c; this.drop(c, true); this.send(c, { t: 'k', a: 'out', why: 'idle' }); }
    }
    if (!this.humans()) return this.reset();
    this.fight(t, dt);
    if (this.n % 10 === 0) for (const p of this.ps.values()) { p.gold = Math.min(20000, p.gold + (p.off ? 0 : this.income(p))); this.heal(p, t); this.wallet(p); }
    if (this.n % 300 === 0) { for (const p of this.ps.values()) { this.keep(p); this.rebel(p); } this.fillBots(); }
    if (this.n % SEND_EVERY === 0) this.flush();
  }
  // [number, x, z, facing (64 steps), flags, hero health %, who they fight, troops...]
  where(p) {
    const t = this.now();
    const f = (p.shield > t ? 1 : 0) | (p.rest > t ? 2 : 0) | (p.off ? 4 : 0) | (p.jump ? 8 : 0) | (p.chargeTo > t ? 16 : 0) | (p.dir >= 0 ? 32 : 0) | (this.riding(p, t) ? 64 : 0);
    return [p.id, Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10, p.face, f, Math.max(0, Math.round(p.hp / HERO_HP * 100)), p.tgt, ...counts(p.army)];
  }
  // [province, owner, guards, how far captured %, by whom]
  spot(c) { return [c.i, c.o, count(c.g), Math.round(c.cap * 100), c.by]; }
  flush() {
    const m = { t: 'k', a: 't' }, f = [], cp = [];
    for (const p of this.ps.values()) {
      const w = this.where(p), key = w.join();
      if (key !== p.key) { p.key = key; f.push(w); }
      p.jump = false;
    }
    for (const c of this.land) if (c.dirty) { c.dirty = false; const w = this.spot(c), key = w.join(); if (key !== c.key) { c.key = key; cp.push(w); } }
    if (f.length) m.f = f;
    if (cp.length) m.c = cp;
    if (m.f || m.c) this.all(m);
  }
  all(m, except) { for (const p of this.ps.values()) if (p.c && p !== except) this.send(p.c, m); }
  card(p) { return { id: p.id, n: p.name, col: p.col, bot: p.bot ? 1 : 0, home: p.home, lv: p.lv }; }
}
