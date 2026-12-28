// Signing in to the control board with a link sent by email, instead of a password.
// It is on when the Worker has a secret named ADMIN_EMAIL (where links are sent) and the MAIL binding.
// The email also has a short code, for signing in on a different device from the one with the email. It only
// works in the browser that asked for it, and only for a few tries, so nobody can guess it.
// Links and sign-ins are random codes. Only their fingerprints (SHA-256) are saved, never the codes.
const LINK_LIFE = 15 * 60e3;        // a link works for 15 minutes, once
const STAY = 30 * 24 * 3600e3;      // a browser stays signed in for 30 days
const GAP = 60e3, PER_HOUR = 5;     // one email a minute, five an hour
const BOARD = 'https://app.towertantrum.com/admin';   // fixed, so nobody can make the email point somewhere else
const FROM = { email: 'board@towertantrum.com', name: 'Tower Tantrum' };

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const newCode = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const print = async (code) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code)));
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', TRIES = 5;   // no 0/O or 1/I; 32 letters, so every byte is fair
const newPin = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => ABC[b & 31]).join('');
const isCode = (c) => typeof c === 'string' && /^[0-9a-f]{64}$/.test(c);

export class MailLink {
  // store: { get, put } saved storage. now: the clock (tests change it).
  constructor(env, store, now = Date.now) { this.env = env; this.store = store; this.now = now; }

  get on() { return !!(this.env.MAIL && (this.env.ADMIN_EMAIL || '').trim()); }

  async list(name) { const t = this.now(); return ((await this.store.get(name)) || []).filter((x) => x.until > t); }

  // Emails a new link to the owner.
  async send() {
    const t = this.now(), sent = ((await this.store.get('mail:sent')) || []).filter((x) => t - x < 3600e3);
    if (sent.length && t - sent[sent.length - 1] < GAP) return { status: 429, body: { error: 'A link was just sent. Check your email, or wait a minute to send another.' } };
    if (sent.length >= PER_HOUR) return { status: 429, body: { error: 'Too many links were sent this hour. The newest one still works for 15 minutes.' } };
    await this.store.put('mail:sent', [...sent, t]);
    const code = newCode(), url = BOARD + '#link=' + code, id = newCode(), pin = newPin(), nice = pin.slice(0, 3) + '-' + pin.slice(3);
    const row = { print: await print(code), id, pin: await print(id + pin), tries: 0, until: t + LINK_LIFE };
    const links = await this.list('mail:links');
    await this.store.put('mail:links', [...links, row]);
    try {
      await this.env.MAIL.send({
        to: this.env.ADMIN_EMAIL.trim(), from: FROM,
        subject: 'Sign in to your control board',
        text: `Open the Tower Tantrum control board on this device:\n\n${url}\n\nSigning in on another device? Type this code there: ${nice}\n\nThey work once, for 15 minutes. If you didn't ask for this, ignore this email. Never give the code or link to anyone.`,
        html: `<p>Open the Tower Tantrum control board on this device:</p><p><a href="${url}" style="display:inline-block;padding:12px 20px;background:#c9403a;color:#fff;font-weight:bold;text-decoration:none">Sign in</a></p><p>Signing in on another device? Type this code there:</p><p style="font:bold 28px monospace;letter-spacing:3px">${nice}</p><p>They work once, for 15 minutes. If you didn't ask for this, ignore this email. Never give the code or link to anyone.</p>`,
      });
    } catch (e) {
      console.error('Sign-in email failed:', e && e.code, e && e.message);
      await this.store.put('mail:sent', sent);
      return { status: 502, body: { error: 'The email could not be sent (' + String((e && e.code) || 'unknown problem').slice(0, 60) + ').' } };
    }
    return { status: 200, body: { sent: true, id } };
  }

  // Swaps the short code for a sign-in. id is what send() gave the browser that asked.
  async enterPin(id, typed) {
    const pin = String(typed || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const p = isCode(id) ? await print(id + pin) : '';
    const links = await this.list('mail:links'), l = p && links.find((x) => x.id === id);
    if (!l || l.tries >= TRIES) return { status: 401, body: { error: 'That code is too old or was tried too many times. Send a new email.', over: true } };
    if (l.pin !== p) {
      l.tries++;
      await this.store.put('mail:links', links);
      return { status: 401, body: { error: "That code isn't right. Check the newest email and try again." } };
    }
    return this.letIn(links, l);
  }

  // Swaps a link's code for a sign-in. Each link works once.
  async enter(code) {
    const p = isCode(code) ? await print(code) : '', links = await this.list('mail:links');
    if (!p || !links.some((l) => l.print === p)) return { status: 401, body: { error: 'That link was already used or is too old. Send a new one.' } };
    return this.letIn(links, links.find((l) => l.print === p));
  }

  async letIn(links, used) {
    await this.store.put('mail:links', links.filter((l) => l !== used));
    const key = newCode(), all = await this.list('mail:in');
    await this.store.put('mail:in', [...all, { print: await print(key), until: this.now() + STAY }].slice(-10));
    return { status: 200, body: { key } };
  }

  async known(key) { if (!isCode(key)) return false; const p = await print(key); return (await this.list('mail:in')).some((x) => x.print === p); }

  async leave(key) { if (!isCode(key)) return; const p = await print(key); await this.store.put('mail:in', (await this.list('mail:in')).filter((x) => x.print !== p)); }
}
