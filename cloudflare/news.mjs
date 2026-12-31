// The version and the news of the game, taken from index.html and README.md, so nobody has to write them twice.
// build.mjs saves this as version.json. The website shows it, and an open game reads it to notice a new version.
const plain = (s) => s.replace(/\s*\((?:`[^`]*`(?:,\s*)?)+\)/g, '').replace(/[*`]/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim();
const cut = (s, n) => { if (s.length <= n) return s; const t = s.slice(0, n), d = t.lastIndexOf('. '); return d > 50 ? t.slice(0, d + 1) : t.slice(0, t.lastIndexOf(' ')) + '…'; };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function news(html, readme, max = 4) {
  const v = (/class="ver">v([\d.]+)</.exec(html) || [])[1];
  if (!v) throw new Error('No version number in index.html');
  const list = [];
  const part = (readme.split('## Current version')[1] || '').split(/\n## /)[0];
  for (const block of part.split(/\n(?=\*\*v[\d.]+)/)) {
    const m = /^\s*\*\*v([\d.]+)(?::\s*([^*]+))?\*\*:?\s*([^\n]*)/.exec(block);
    if (!m) continue;
    const rest = m[3].trim(), first = /^\*\*(.+?)\*\*/.exec(rest);
    const title = plain(m[2] || (first && first.index === 0 ? first[1] : rest.split(/(?<=[.:!])\s/)[0])).replace(/[.:,]$/, '');
    const points = [...block.matchAll(/^- (.+)$/gm)].map((p) => cut(plain(p[1]), 190)).slice(0, 5);
    if (!points.length && rest) { const b = plain(first && first.index === 0 ? rest.slice(first[0].length) : rest.slice(rest.split(/(?<=[.:!])\s/)[0].length)).replace(/^[,.:]\s*/, ''); if (b) points.push(cap(cut(b, 220))); }
    list.push({ v: m[1], title: cap(title), points });
    if (list.length === max) break;
  }
  return { version: v, news: list };
}
