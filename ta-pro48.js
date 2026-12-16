// ta-hub-watch-v1 — Teva order 2026-12-16 08:26 Cairo: Ziko follows the
// Team Hub room continuously. While this app is open it ticks the server
// hub-watch every 2 minutes (and on return-to-app), so Ziko participates
// in active room conversation and checks a quiet room at least every
// 5 minutes. Server ticks also arrive from Vercel Schedules (*/15) and
// cron slots when the app is closed. The pill shows live watch state;
// tapping it forces an immediate tick. Gates unchanged: the server tick
// only runs the existing follow pipeline (drafts/suggestions, zero
// publishing, zero spending, zero permission requests).
(function () {
  'use strict';
  var MARK = 'ta-hub-watch-v1';
  var POLL_MS = 120000; // 2 minutes while the app is open
  var MIN_GAP_MS = 30000; // client-side throttle for focus/visibility ticks
  var lastTickAt = 0;
  var lastState = null;
  var inflight = false;

  function token() {
    try { return localStorage.getItem('zx_token') || ''; } catch (e) { return ''; }
  }
  function fmtTime(ms) {
    if (!ms) return '—';
    try {
      return new Date(ms).toLocaleTimeString('ar-EG', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: false });
    } catch (e) { return '—'; }
  }
  function pillText(st) {
    if (!st) return '👁️ متابعة الغرفة…';
    var mode = st.mode === 'active' ? 'نشطة 🟢' : 'هادية ⚪';
    var t = '👁️ الغرفة: ' + mode + ' • فحص ' + fmtTime(st.lastCheckAt);
    if (st.newCount) t += ' • جديد ' + st.newCount;
    if (st.followed) t += ' • شاركت';
    if (st.openTasks) t += ' • مهام ' + st.openTasks;
    return t;
  }
  function render() {
    var pill = document.getElementById('ta48pill');
    if (!pill) return;
    if (!token()) { pill.style.display = 'none'; return; }
    pill.style.display = 'block';
    pill.textContent = pillText(lastState);
    pill.title = 'متابعة غرفة الفريق [' + MARK + '] — دوس للفحص الفوري';
  }
  function tick(force) {
    var tok = token();
    if (!tok || inflight) { render(); return Promise.resolve(null); }
    var now = Date.now();
    if (!force && now - lastTickAt < MIN_GAP_MS) return Promise.resolve(lastState);
    lastTickAt = now;
    inflight = true;
    return fetch('/api/cron?slot=hubfollow&manual=1', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: tok, manual: true, slot: 'hubfollow' })
    }).then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (j) {
        inflight = false;
        if (j && j.ok) {
          lastState = {
            mode: j.mode || (lastState && lastState.mode) || 'quiet',
            lastCheckAt: j.lastCheckAt || (lastState && lastState.lastCheckAt) || null,
            newCount: j.newCount || 0,
            followed: !!j.followed,
            openTasks: j.openTasks || 0
          };
        }
        render();
        return j;
      })
      .catch(function () { inflight = false; render(); return null; });
  }
  function build() {
    if (document.getElementById('ta48pill')) return;
    var pill = document.createElement('button');
    pill.id = 'ta48pill';
    pill.type = 'button';
    pill.style.cssText = 'position:fixed;bottom:132px;left:10px;z-index:55;display:none;' +
      'background:var(--surface,#1b2436);color:var(--text,#eef2ff);border:1px solid var(--line,#ffffff2a);' +
      'border-radius:999px;padding:7px 12px;font-size:12.5px;font-weight:700;cursor:pointer;' +
      'box-shadow:0 4px 14px #00000055;max-width:78vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
    pill.addEventListener('click', function () {
      pill.textContent = '👁️ بفحص الغرفة دلوقتي…';
      tick(true);
    });
    document.body.appendChild(pill);
    render();
  }
  function start() {
    build();
    tick(true);
    setInterval(function () { if (!document.hidden) tick(false); }, POLL_MS);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(false); });
    window.addEventListener('focus', function () { tick(false); });
    window.addEventListener('pageshow', function () { tick(false); });
    window.addEventListener('online', function () { tick(true); });
  }
  window.__zikoHubWatch = { mark: MARK, tick: tick, state: function () { return lastState; }, pollMs: POLL_MS };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
