// Puts together the files Cloudflare serves, in the dist folder. Wrangler runs this by itself before each deploy.
// Only what is copied here goes online.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import page from '../page.js';
import { news } from './news.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = root + 'dist/';

rmSync(out, { recursive: true, force: true });
mkdirSync(out + 'app', { recursive: true });
writeFileSync(out + 'index.html', page.addTags(readFileSync(root + 'index.html', 'utf8'), process.env));
writeFileSync(out + 'version.json', JSON.stringify(news(readFileSync(root + 'index.html', 'utf8'), readFileSync(root + 'README.md', 'utf8'))));
cpSync(root + 'app/install.html', out + 'install.html');
cpSync(root + 'app/leaderboard.html', out + 'leaderboard.html');
cpSync(root + 'app/manifest.webmanifest', out + 'manifest.webmanifest');
cpSync(root + 'app/sw.js', out + 'sw.js');
for (const f of readdirSync(root + 'app')) if (/\.(png|jpg)$/.test(f)) cpSync(root + 'app/' + f, out + 'app/' + f);
mkdirSync(out + 'models');
try { for (const f of readdirSync(root + 'models')) if (/^(low|med|high)\.json$/.test(f)) cpSync(root + 'models/' + f, out + 'models/' + f); } catch { /* no models: the game uses its built-in shapes */ }
mkdirSync(out + 'music');
for (const f of readdirSync(root + 'music')) if (f.endsWith('.mp3')) cpSync(root + 'music/' + f, out + 'music/' + f);

// X-Agreas tells app/sw.js that a page really came from the game server.
writeFileSync(out + '_headers', `/
  Cache-Control: no-cache
  X-Agreas: 1
/version.json
  Cache-Control: no-cache
  Access-Control-Allow-Origin: *
/install
  Cache-Control: no-cache
/leaderboard
  Cache-Control: no-cache
/sw.js
  Cache-Control: no-cache
/manifest.webmanifest
  Cache-Control: no-cache
  Content-Type: application/manifest+json
/app/*
  Cache-Control: public, max-age=86400
/models/*
  Cache-Control: public, max-age=3600
  Content-Type: application/json
`);
