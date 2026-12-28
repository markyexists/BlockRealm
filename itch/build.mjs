// Puts together the files for the itch.io page, in the dist-itch folder.
// GitHub runs this by itself for each new version (.github/workflows/itch.yml).
// To make the files yourself:  node itch/build.mjs
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOMS = 'wss://app.towertantrum.com/ws'; // itch.io players join the same online rooms as everybody else
const root = fileURLToPath(new URL('../', import.meta.url));
const out = root + 'dist-itch/';

let html = readFileSync(root + 'index.html', 'utf8');
const version = (/<title>Tower Tantrum v([\d.]+)<\/title>/.exec(html) || [])[1];
if (!version) throw new Error('No version number in the <title> of index.html');
if (!/<head>/i.test(html)) throw new Error('No <head> in index.html');

// itch.io keeps the game in a subfolder, so addresses can't start with "/".
html = html.replace(/\b(src|href)=(["'])\/(?!\/)/g, '$1=$2');
html = html.replace(/<head>/i, () => '<head><script>window.BR_WS=' + JSON.stringify(ROOMS) + ';</script>');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
writeFileSync(out + 'index.html', html);
writeFileSync(root + 'dist-itch-version.txt', version);
const copy = (dir, ok) => {
  mkdirSync(out + dir);
  for (const f of readdirSync(root + dir)) if (ok.test(f)) cpSync(root + dir + '/' + f, out + dir + '/' + f);
};
copy('app', /\.png$/);
copy('models', /^(low|med|high)\.json$/);
copy('music', /\.mp3$/);

// Stop here, before anything is uploaded, if the page asks for a picture that isn't in the folder.
for (const [, file] of html.matchAll(/\b(?:src|href)=["'](app\/[^"'?#]+)/g)) {
  if (!existsSync(out + file)) throw new Error('index.html uses ' + file + ', but it is not in the itch.io files');
}
console.log('Tower Tantrum v' + version + ' is ready for itch.io in dist-itch');
