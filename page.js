// The lines both servers add to the top of the game page.
// Render adds them when server.js starts, Cloudflare when cloudflare/build.mjs runs.
//
// Two optional settings help while players move from one address to the other:
//   ROOMS_URL  play online through another server, e.g. wss://bastion.example.workers.dev/ws
//   MOVE_TO    show players a "Move my progress" button that takes their save to this address
// Players on the game's old Cloudflare addresses (OLD below) always get that button.
const HOME = 'https://app.towertantrum.com/';
const OLD = '/^((www\\.)?towertantrum\\.com|bastion\\.yankoholdings\\.workers\\.dev|[a-z0-9-]+\\.onrender\\.com)$/';
const APP_TAGS = '<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" sizes="48x48" href="/app/icon-48.png?v=7"><link rel="icon" sizes="192x192" href="/app/icon-192.png?v=7">' +
  '<link rel="apple-touch-icon" href="/app/icon-180.png?v=7"><meta name="apple-mobile-web-app-capable" content="yes">' +
  '<meta name="apple-mobile-web-app-title" content="Tower Tantrum">' +
  // The picture and text shown when someone shares the game's link (Discord, YouTube, messages and so on).
  '<meta name="description" content="An all-inclusive, epic tower defense by Mark Yanko and Noah Blake.">' +
  '<meta property="og:type" content="website"><meta property="og:site_name" content="Tower Tantrum"><meta property="og:title" content="Tower Tantrum">' +
  '<meta property="og:description" content="An all-inclusive, epic tower defense by Mark Yanko and Noah Blake.">' +
  '<meta property="og:image" content="https://app.towertantrum.com/app/social.jpg?v=1"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' +
  '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="https://app.towertantrum.com/app/social.jpg?v=1"><meta name="theme-color" content="#14212b">' +
  '<script>if("serviceWorker" in navigator)addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})});</script>';

function cleanURL(value, protocols, name) {
  if (!value) return '';
  try {
    const url = new URL(value.trim());
    if (protocols.includes(url.protocol)) return url.href;
  } catch { /* not a web address */ }
  console.warn(name + ' is not a ' + protocols[0] + '// address, so it is ignored');
  return '';
}

function addTags(html, env = {}) {
  const rooms = cleanURL(env.ROOMS_URL, ['wss:', 'ws:'], 'ROOMS_URL');
  const move = cleanURL(env.MOVE_TO, ['https:', 'http:'], 'MOVE_TO');
  const str = (s) => JSON.stringify(s).replace(/</g, '\\u003c');
  const tag = '<script>window.BR_WS=' + (rooms ? str(rooms) : '(/\\.onrender\\.com$/.test(location.hostname)?"wss://app.towertantrum.com/ws":(location.protocol==="https:"?"wss://":"ws://")+location.host+"/ws")') + ';' +
    (move ? 'window.BR_MOVE=' + str(move) : 'if(' + OLD + '.test(location.hostname))window.BR_MOVE=' + str(HOME)) + ';</script>';
  return html.replace(/<head>/i, () => '<head>' + tag + APP_TAGS);
}

module.exports = { addTags };
