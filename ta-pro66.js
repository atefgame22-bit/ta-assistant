// ta-autoupdate-v1 — Teva order 2026-12-16 22:37: «فعّلوا صراحة التحديث
// التلقائي... أنا أدخل التطبيق ألاقيه محدّث». Auto-update end to end:
// on open, version.json (no-store, network-first in sw.js) is compared with
// the running build (app-version meta). Newer -> brief «بنحدّث زيكو…»
// state, SW registration.update(), ONE auto-reload into the new build.
// Loop guard: an attempted version is remembered (session+local); the same
// version never triggers a second reload. Mid-session: re-check every
// 3 minutes + on visibilitychange/focus/pageshow + SW controllerchange;
// reload is deferred while the composer holds text or a reply streams,
// with a small non-blocking notice, and fires at the first safe moment.
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-autoupdate-v1';
  L.CHECK_MS = 180000; // 3 minutes while open

  // ---- pure logic (unit-tested) ----
  // Versions look like 20261216-2229. Compare as strings (fixed-width date+time).
  L.isNewer = function (running, latest) {
    if (!running || !latest) return false;
    return String(latest) > String(running);
  };
  // Decide what to do given state. Returns:
  //  {action:'none'} | {action:'reload'} | {action:'defer', reason} | {action:'blocked-loop'}
  L.decide = function (s) {
    s = s || {};
    if (!L.isNewer(s.running, s.latest)) return { action: 'none' };
    if (s.attempted && String(s.attempted) === String(s.latest)) return { action: 'blocked-loop' };
    if (s.typing) return { action: 'defer', reason: 'typing' };
    if (s.streaming) return { action: 'defer', reason: 'streaming' };
    return { action: 'reload' };
  };
  // Safe moment = composer empty and nothing streaming/sending.
  L.isSafeMoment = function (s) {
    s = s || {};
    return !s.typing && !s.streaming;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = L;
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  // ---- browser wiring ----
  var ATTEMPT_KEY = 'zx_upd_attempt';
  var pendingLatest = null;
  var reloading = false;

  function runningVersion() {
    var m = document.querySelector('meta[name="app-version"]');
    return m ? m.content : '';
  }
  function attempted() {
    try { return sessionStorage.getItem(ATTEMPT_KEY) || localStorage.getItem(ATTEMPT_KEY) || ''; } catch (e) { return ''; }
  }
  function markAttempted(v) {
    try { sessionStorage.setItem(ATTEMPT_KEY, v); } catch (e) {}
    try { localStorage.setItem(ATTEMPT_KEY, v); } catch (e) {}
  }
  function composerState() {
    var inp = document.getElementById('input');
    var typing = !!(inp && inp.value && inp.value.trim().length > 0);
    var streaming = !!window.__taSending || !!document.querySelector('.msg.streaming, .streaming');
    return { typing: typing, streaming: streaming };
  }
  function notice(text) {
    var n = document.getElementById('ta66updNotice');
    if (!n) {
      n = document.createElement('div');
      n.id = 'ta66updNotice';
      n.setAttribute('dir', 'rtl');
      n.style.cssText = 'position:fixed;bottom:calc(var(--composer-h,90px) + 10px);inset-inline:12px;z-index:98;background:#10101f;color:#f2f2fa;border:1px solid #262640;border-radius:12px;padding:10px 12px;font-size:13.5px;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.45)';
      document.body.appendChild(n);
    }
    n.textContent = text;
    n.style.display = 'block';
    return n;
  }
  function updatingOverlay() {
    var n = notice('🔄 بنحدّث زيكو لآخر إصدار… ثواني ويرجع محدّث');
    n.style.bottom = 'auto'; n.style.top = '12px'; n.style.fontWeight = '700';
    return n;
  }
  function hideOldBar() {
    var b = document.getElementById('updBar');
    if (b) b.style.display = 'none';
  }
  function fillVersionDisplay() {
    var el = document.getElementById('appVer');
    if (!el) return;
    var run = runningVersion();
    el.textContent = pendingLatest ? (run + ' ← بيتركّب ' + pendingLatest) : run;
  }
  function doReload(latest) {
    if (reloading) return;
    reloading = true;
    markAttempted(latest);
    updatingOverlay();
    var go = function () {
      try { location.replace(location.pathname + '?u=' + encodeURIComponent(latest)); }
      catch (e) { location.reload(); }
    };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then(function (reg) {
        if (reg) { reg.update().catch(function () {}); }
        setTimeout(go, 350);
      }).catch(function () { go(); });
    } else go();
  }
  function maybeReload() {
    if (!pendingLatest || reloading) return;
    var d = L.decide({
      running: runningVersion(), latest: pendingLatest,
      attempted: attempted(),
      typing: composerState().typing, streaming: composerState().streaming
    });
    if (d.action === 'reload') doReload(pendingLatest);
    else if (d.action === 'defer') notice('🔄 في تحديث جديد جاهز — هيتركّب لوحده أول ما تخلّص كتابة');
    else if (d.action === 'blocked-loop') notice('🔄 التحديث اتجرّب مرة — اقفل التطبيق وافتحه وهيبقى على آخر إصدار');
  }
  function check(reason) {
    fetch('/version.json', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var latest = j && j.version ? String(j.version) : '';
        if (!latest) return;
        if (L.isNewer(runningVersion(), latest)) {
          pendingLatest = latest;
          hideOldBar();
          fillVersionDisplay();
          maybeReload();
        } else {
          pendingLatest = null;
          fillVersionDisplay();
        }
      })
      .catch(function () {});
  }
  // Safe-moment watcher: when the composer empties / stream ends, apply.
  function watchSafe() {
    var inp = document.getElementById('input');
    if (inp) {
      inp.addEventListener('input', function () { if (pendingLatest && L.isSafeMoment(composerState())) maybeReload(); });
    }
    setInterval(function () { if (pendingLatest && L.isSafeMoment(composerState())) maybeReload(); }, 4000);
  }
  // SW takeover: a new worker claiming control means a new build is live.
  if ('serviceWorker' in navigator) {
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController) { hadController = true; return; } // first install, not an update
      check('controllerchange');
    });
  }
  hideOldBar();
  fillVersionDisplay();
  check('open');
  watchSafe();
  setInterval(function () { check('interval'); }, L.CHECK_MS);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check('visible'); });
  window.addEventListener('focus', function () { check('focus'); });
  window.addEventListener('pageshow', function () { check('pageshow'); });
  window.__ta66checkUpdate = check;
})();
