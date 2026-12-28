// Player comments for the Cloudflare version (same as comments.js, which Render uses).
// They are saved in one GitHub thread. Delete a comment on GitHub and it leaves the page too.
//
// To let players post without a GitHub account, run:  npx wrangler secret put COMMENTS_TOKEN
// and paste a fine-grained GitHub token for this repo only, with "Issues: Read and write".
// Never put the token in the code. Without it, the page still shows comments and links to the thread.
let REPO, ISSUE, TOKEN = '', API, OWNER, THREAD;
function setup(env) {
  if (API) return;
  REPO = env.COMMENTS_REPO || 'markyexists/Tower-Tantrum';
  ISSUE = +(env.COMMENTS_ISSUE || 1);
  TOKEN = String(env.COMMENTS_TOKEN || '').trim();
  API = (env.COMMENTS_API || 'https://api.github.com') + '/repos/' + REPO + '/issues/' + ISSUE;
  OWNER = REPO.split('/')[0].toLowerCase();
  THREAD = 'https://github.com/' + REPO + '/issues/' + ISSUE;
}
const MAX_NAME = 20, MAX_TEXT = 400, SHOW = 50;
const fresh = () => (TOKEN ? 60e3 : 5 * 60e3);
const HOUR = 3600e3;

// Swear words and slurs, also when written with numbers, symbols or stretched letters.
const BAD = /(^|[^a-z])(f+u+c+k+|s+h+i+t+|b+i+t+c+h+|c+u+n+t+|d+i+c+k+s?([^a-z]|$)|c+o+c+k+s?([^a-z]|$)|p+u+s+s+y+|p+o+r+n+|n+i+g+g+|f+a+g+(s|g|o)?|r+e+t+a+r+d+|w+h+o+r+e+|s+l+u+t+|r+a+p+e+([^a-z]|$)|k+y+s+([^a-z]|$)|a+s+s+h+o+l+e+)|fuck|asshole|nigg(er|a)|kill (yo)?ur ?self/;
const plain = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[013457@$!]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' }[c]));
const isBad = (s) => BAD.test(plain(s)) || BAD.test(plain(s).replace(/[._*\-]/g, ''));
const LINK = /https?:|www\.|\b[a-z0-9-]+\.(com|net|org|gg|io|tv|co|me|xyz|ru|app|dev|link)\b/i;
const PRIVATE = /[^\s@]+@[^\s@]+\.[a-z]{2,}|(\d[\s().-]*){9,}/i;

const clean = (s) => String(s == null ? '' : s).replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, '')
  .replace(/`/g, "'").replace(/\n{3,}/g, '\n\n').trim();

function check(body) {
  const name = clean(body.name).replace(/\s+/g, ' ') || 'Player';
  const text = clean(body.text);
  if (text.length < 3) return { error: 'Write a comment first.' };
  if (text.length > MAX_TEXT) return { error: `Keep it under ${MAX_TEXT} letters.` };
  if (name.length > MAX_NAME) return { error: `Keep your name under ${MAX_NAME} letters.` };
  if (isBad(name) || isBad(text)) return { error: 'Please take out the bad language and try again.' };
  if (LINK.test(name + ' ' + text)) return { error: 'Comments can\'t have links in them.' };
  if (PRIVATE.test(name + ' ' + text)) return { error: 'Please don\'t share emails or phone numbers here.' };
  return { name, text };
}

function gh(url, opt = {}) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'tower-tantrum-game', 'X-GitHub-Api-Version': '2022-11-28' };
  if (TOKEN) headers.Authorization = 'Bearer ' + TOKEN;
  if (opt.body) headers['Content-Type'] = 'application/json';
  return fetch(url, { ...opt, headers, signal: AbortSignal.timeout(10000) }).then((r) => {
    if (!r.ok) throw new Error('GitHub answered ' + r.status);
    return r.json();
  });
}

const MARK = /^<!--bastion:([A-Za-z0-9+/=]+)-->/;
function read(c) {
  let name = (c.user && c.user.login) || 'Player', text = clean(String(c.body || '').replace(/<!--[\s\S]*?-->/g, ''));
  const m = MARK.exec(c.body || '');
  // Only trust the hidden name when the comment really was posted by this server's account.
  if (m && c.user && c.user.login.toLowerCase() === OWNER) {
    try { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]), (ch) => ch.charCodeAt(0)))); name = clean(o.n); text = clean(o.t); } catch { return null; }
  } else if (LINK.test(text) || PRIVATE.test(text)) return null;
  if (!text || isBad(text) || isBad(name)) return null;
  return { id: c.id, name: name.slice(0, 40), text: text.slice(0, MAX_TEXT), at: c.created_at };
}

let cache = { at: 0, items: [], ok: false }, loading = null;
function list() {
  if (Date.now() - cache.at < fresh()) return Promise.resolve(cache);
  return loading || (loading = (async () => {
    try {
      const last = Math.max(1, Math.ceil(((await gh(API)).comments || 0) / 100));
      let all = await gh(`${API}/comments?per_page=100&page=${last}`);
      if (last > 1 && all.length < SHOW) all = (await gh(`${API}/comments?per_page=100&page=${last - 1}`)).concat(all);
      cache = { at: Date.now(), items: all.map(read).filter(Boolean).reverse().slice(0, SHOW), ok: true };
    } catch (e) {
      console.warn('Could not load comments: ' + e.message);
      cache = { ...cache, at: Date.now() - fresh() + 30e3 }; // keep what we have, try again in 30 seconds
    }
    loading = null;
    return cache;
  })());
}

// Slows down spam: one comment every 20 seconds and 6 an hour per player, 60 an hour in total.
// (Counted per Cloudflare location, so it is a little looser than on Render.)
const seen = new Map();
let total = [];
function tooFast(ip) {
  const now = Date.now(), mine = (seen.get(ip) || []).filter((t) => now - t < HOUR);
  total = total.filter((t) => now - t < HOUR);
  if ((mine.length && now - mine[mine.length - 1] < 20e3) || mine.length >= 6 || total.length >= 60) return true;
  if (seen.size > 5000) seen.clear();
  mine.push(now); total.push(now); seen.set(ip, mine);
  return false;
}

const json = (code, data) => new Response(JSON.stringify(data), {
  status: code, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});
const b64 = (s) => { let out = ''; for (const b of new TextEncoder().encode(s)) out += String.fromCharCode(b); return btoa(out); };

async function handle(request) {
  if (request.method === 'GET' || request.method === 'HEAD') {
    const c = await list();
    return json(200, { open: !!TOKEN, ok: c.ok, thread: THREAD, items: c.items });
  }
  if (request.method !== 'POST') return json(405, { error: 'Not allowed.' });
  let origin = '';
  try { origin = new URL(request.headers.get('Origin') || '').host; } catch { /* no origin */ }
  if (origin !== new URL(request.url).host || !/^application\/json/.test(request.headers.get('Content-Type') || '')) {
    return json(403, { error: 'Please comment from the game\'s page.' });
  }
  if (!TOKEN) return json(503, { error: 'Comments aren\'t open yet.' });
  const raw = await request.text();
  if (raw.length > 6000) return json(413, { error: 'That comment is too long.' });
  let body;
  try { body = JSON.parse(raw); } catch { body = null; }
  if (!body || typeof body !== 'object') return json(400, { error: 'Something went wrong. Try again.' });
  const c = check(body);
  if (c.error) return json(400, c);
  if (tooFast(request.headers.get('CF-Connecting-IP') || 'unknown')) return json(429, { error: 'Slow down a little, then try again.' });
  try {
    const hidden = b64(JSON.stringify({ n: c.name, t: c.text }));
    // The code block stops names and #numbers from pinging people on GitHub.
    const made = await gh(API + '/comments', { method: 'POST', body: JSON.stringify({ body: `<!--bastion:${hidden}-->\n\`\`\`text\n${c.name}: ${c.text}\n\`\`\`` }) });
    const item = { id: made.id, name: c.name, text: c.text, at: made.created_at };
    cache.items = [item, ...cache.items].slice(0, SHOW);
    return json(201, { item });
  } catch (e) {
    console.warn('Could not save a comment: ' + e.message);
    return json(502, { error: 'Your comment didn\'t save. Try again in a minute.' });
  }
}

export default function comments(request, env) {
  setup(env);
  return handle(request).catch((e) => {
    console.warn('Comments error: ' + e.message);
    return json(500, { error: 'Something went wrong. Try again.' });
  });
}
