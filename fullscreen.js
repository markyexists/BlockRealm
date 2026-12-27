// Tower Tantrum fullscreen helper
// Google Sites puts embeds inside an iframe that does not allow fullscreen,
// so requestFullscreen() silently fails there. This script:
//   1. Tries real fullscreen normally (works on the Render site directly).
//   2. If the game is inside an iframe (Google Sites) and fullscreen is blocked,
//      it opens the game in its own tab, where fullscreen works.
//   3. In that new tab it shows a "Tap to go fullscreen" screen, because
//      browsers only allow fullscreen right after a click or tap.
//
// Usage: add  <script src="fullscreen.js"></script>  before </body>.
// A small fullscreen button appears in the bottom-left corner.
// To use your own button instead:  myButton.onclick = window.towerTantrumFullscreen;  (the older names still work too)

(function () {
  var GAME_URL = "https://app.towertantrum.com/";

  var inIframe;
  try { inIframe = window.self !== window.top; } catch (e) { inIframe = true; }

  function fsEnabled() {
    return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  }
  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }
  function enterFs() {
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return Promise.reject(new Error("no fullscreen api"));
    var result = req.call(el);
    return result && result.then ? result : Promise.resolve();
  }
  function exitFs() {
    var ex = document.exitFullscreen || document.webkitExitFullscreen;
    if (ex) ex.call(document);
  }
  function openOwnTab() {
    var url = (/(^|\.)(onrender\.com|workers\.dev|towertantrum\.com)$/.test(location.hostname) ? location.href.split("#")[0] : GAME_URL);
    url += (url.indexOf("?") === -1 ? "?" : "&") + "fs=1";
    var w = window.open(url, "_blank");
    if (!w) {
      // Popup blocked: fall back to navigating the top page if we can.
      try { window.top.location.href = url; } catch (e) { location.href = url; }
    }
  }

  function toggleFullscreen() {
    if (isFullscreen()) { exitFs(); return; }
    if (inIframe && !fsEnabled()) { openOwnTab(); return; }
    enterFs().catch(function () {
      if (inIframe) openOwnTab();
    });
  }
  window.towerTantrumFullscreen = toggleFullscreen;
  window.bastionFullscreen = toggleFullscreen; // old name, kept so existing pages keep working
  window.agreasFullscreen = toggleFullscreen; // old name, kept so existing pages keep working
  window.blockrealmFullscreen = toggleFullscreen; // old name, kept so existing pages keep working

  function addButton() {
    var b = document.createElement("button");
    b.id = "br-fs-btn";
    b.type = "button";
    b.title = "Fullscreen";
    b.setAttribute("aria-label", "Fullscreen");
    b.innerHTML =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
    b.style.cssText =
      "position:fixed;left:12px;bottom:12px;z-index:99999;width:40px;height:40px;" +
      "display:flex;align-items:center;justify-content:center;border-radius:8px;" +
      "border:2px solid #2a2a2a;background:rgba(250,244,232,.92);color:#2a2a2a;" +
      "cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.35);padding:0;";
    b.addEventListener("click", function (e) { e.stopPropagation(); toggleFullscreen(); });
    document.body.appendChild(b);

    function sync() { b.style.display = isFullscreen() ? "none" : "flex"; }
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
  }

  // Opened from Google Sites with ?fs=1: ask for one tap, then go fullscreen.
  function addTapOverlay() {
    if (!/[?&]fs=1\b/.test(location.search) || inIframe) return;
    var o = document.createElement("div");
    o.style.cssText =
      "position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;" +
      "background:rgba(0,0,0,.6);cursor:pointer;";
    o.innerHTML =
      '<div style="background:#faf4e8;border:3px solid #2a2a2a;border-radius:12px;padding:24px 32px;' +
      'font:700 22px Georgia,serif;color:#2a2a2a;text-align:center;">Tap to play fullscreen</div>';
    o.addEventListener("click", function () {
      enterFs().catch(function () {});
      o.remove();
    });
    document.body.appendChild(o);
  }

  function init() { addButton(); addTapOverlay(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
