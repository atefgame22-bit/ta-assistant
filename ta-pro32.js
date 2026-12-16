// زيكو fix batch (Teva 2026-12-16 02:13): smooth chat perf + version display.
// Marker: ta-pro32-v1
(function () {
  // PURE-FNS-START
  function taUiCfgSanitize(j) {
    var out = { paintMs: 50, stepMode: 'message' };
    if (j && typeof j === 'object') {
      var p = Math.round(Number(j.paintMs));
      if (isFinite(p)) out.paintMs = Math.max(0, Math.min(200, p));
      if (j.stepMode === 'viewport' || j.stepMode === 'message') out.stepMode = j.stepMode;
    }
    return out;
  }
  // PURE-FNS-END

  // 1) Version display: single source of truth = /version.json (no-store).
  //    Falls back to the embedded app-version meta (the running build).
  function fillVersion() {
    var el = document.getElementById('appVer');
    if (!el) return;
    var meta = document.querySelector('meta[name="app-version"]');
    var running = meta ? meta.content : '';
    fetch('/version.json', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { el.textContent = (j && j.version) || running || '?'; })
      .catch(function () { el.textContent = running || '?'; });
  }
  fillVersion();
  var menuBtn = document.getElementById('menuBtn');
  if (menuBtn) menuBtn.addEventListener('click', fillVersion);

  // 2) UI/perf config written by Ziko's self-dev cycles (ta_ui_cfg.json in
  //    room storage). Bounded values only; applied on load.
  window.__taPaintMs = 50;
  fetch('https://rcclxmgraxdrmuluyckr.supabase.co/storage/v1/object/public/room-files/chat/ta_ui_cfg.json', { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      var cfg = taUiCfgSanitize(j);
      window.__taPaintMs = cfg.paintMs;
      window.__taStepMode = cfg.stepMode;
    })
    .catch(function () { /* defaults stay */ });

  // 3) Jump arrows: keyboard-safe position + 44px touch targets (390px path).
  var st = document.createElement('style');
  st.textContent =
    '#taJump15{bottom:calc(var(--composer-h,76px) + var(--kb-inset,0px) + 14px) !important}' +
    '#taJump15 button{min-width:46px;min-height:46px;font-size:18px;border-radius:14px;box-shadow:0 4px 16px rgba(0,0,0,.35)}' +
    '#chat{overscroll-behavior:contain}' +
    '.msg{overflow-wrap:anywhere}';
  document.head.appendChild(st);
})();
