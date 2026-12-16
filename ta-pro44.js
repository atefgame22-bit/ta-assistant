// ta-pro44-v1 — Ziko layout fix (Teva screenshot 2026-12-16 06:02 Cairo:
// «بتعلق كدا» — composer floating mid-screen over messages, scroll
// arrows overlapping message text, message tops clipped at the chat top).
//
// Root cause (composer float): ta-pro16 computeInset assumed an overlay
// keyboard whenever the input was focused with no viewport signal
// (kbH = 42% of baseline). When Teva dismisses the keyboard by gesture /
// system back, focus is RETAINED, the viewport returns to full height,
// yet the assumption kept --kb-inset ≈ 42% forever — composer fixed at
// bottom:336px, floating mid-screen, kb-open stuck (panda strip hidden).
// Fix: inset comes ONLY from real signals (VirtualKeyboard rect or
// visualViewport shrink vs a maintained baseline); focus alone never
// lifts the composer; blur/focusout settles through the close animation
// (0/120/300/600ms); a 1s watchdog re-syncs if any event was missed;
// baseline re-anchors on orientation/pageshow/visibility return.
// --app-h now tracks layout innerHeight (index syncH used vv.height,
// double-shrinking the shell in resize mode); the inset alone lifts.
// Arrows: fixed side rail (inset-inline-end) + #chat padding-inline-end
// reserves the rail so message text never runs under the buttons;
// container hides entirely when the chat does not scroll.
// Top clip: #chat padding-top + scroll-padding-top + .msg
// scroll-margin-top (16px) so the first visible message clears the
// header/panda strip.
(function () {
  'use strict';
  var L = {};
  L.TOP_PAD = 16;
  L.RAIL_PAD = 64; // 44px button + 8px edge margin + 12px gap
  L.KB_MIN = 80;   // below this, viewport wobble (URL bar) is not a keyboard

  // Keyboard math (pure). s: {baseline, innerH, vvH, vvTop, vkH, focused}
  // kbTotal = real keyboard height signal; layoutShrunk = how much the
  // layout viewport already shrank (resizes-content mode), so the fixed
  // composer only needs the remainder as bottom inset.
  L.computeKb = function (s) {
    var baseline = Number(s.baseline) || 0;
    var innerH = Number(s.innerH) || 0;
    var vvH = Number(s.vvH) || innerH;
    var vkH = Math.max(0, Number(s.vkH) || 0);
    var layoutShrunk = Math.max(0, baseline - innerH);
    var vvShrink = Math.max(0, baseline - vvH);
    var kbTotal = Math.max(vkH, vvShrink);
    if (!s.focused && vkH <= L.KB_MIN) {
      // No focus => no keyboard, whatever stale geometry says.
      return { inset: 0, kbTotal: 0, open: false, layoutShrunk: layoutShrunk };
    }
    if (kbTotal <= L.KB_MIN) {
      // Focused but viewport back at baseline: keyboard was dismissed
      // with focus retained — inset MUST be 0 (the 06:02 float bug).
      return { inset: 0, kbTotal: kbTotal, open: false, layoutShrunk: layoutShrunk };
    }
    var inset = Math.max(0, Math.round(kbTotal - layoutShrunk));
    return { inset: inset, kbTotal: Math.round(kbTotal), open: true, layoutShrunk: layoutShrunk };
  };

  // Baseline maintenance (pure): re-anchor when the keyboard is known
  // closed; grow on taller layouts; reset flag (orientation) forces it.
  L.nextBaseline = function (s) {
    var baseline = Number(s.baseline) || 0;
    var innerH = Number(s.innerH) || 0;
    if (innerH <= 0) return baseline;
    if (s.reset) return innerH;
    if (innerH > baseline) return innerH;
    if (!s.focused && (Number(s.vkH) || 0) <= L.KB_MIN) return innerH;
    return baseline;
  };

  // Arrow visibility (pure): hide the rail when the chat cannot scroll;
  // dim the exhausted direction at each edge.
  L.arrowState = function (scrollTop, scrollHeight, clientHeight) {
    var max = Math.max(0, scrollHeight - clientHeight);
    return {
      scrollable: max > 4,
      upEnabled: scrollTop > 40,
      downEnabled: (max - scrollTop) > 40,
      max: max
    };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  var $ = function (id) { return document.getElementById(id); };

  // ---- CSS overrides (loaded last, wins over pro16/pro37/pro41) ----
  var css = document.createElement('style');
  css.id = 'ta-pro44-css';
  css.textContent =
    '#composer{position:fixed!important;left:0;right:0;bottom:var(--kb-inset,0px)!important;z-index:45}' +
    '#chat{padding-top:' + L.TOP_PAD + 'px!important;padding-inline-end:' + L.RAIL_PAD + 'px!important;padding-bottom:calc(var(--composer-h,76px) + var(--kb-inset,0px) + 14px)!important;scroll-padding-top:' + L.TOP_PAD + 'px;scroll-padding-bottom:calc(var(--composer-h,76px) + var(--kb-inset,0px) + 14px)}' +
    '#chat .msg{scroll-margin-top:' + L.TOP_PAD + 'px}' +
    '#taJump15{inset-inline-end:8px!important;bottom:calc(var(--composer-h,76px) + var(--kb-inset,0px) + 12px)!important;z-index:60!important;pointer-events:none}' +
    '#taJump15 button{pointer-events:auto;width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important}' +
    '#taDrawerBtn{right:10px!important;left:auto!important;bottom:calc(var(--composer-h,76px) + var(--kb-inset,0px) + 12px)!important}/*ta-fab-rail-v1*/' +
    '#taNewPill{bottom:calc(var(--composer-h,76px) + var(--kb-inset,0px) + 12px)!important}';
  document.head.appendChild(css);

  // ---- Keyboard / viewport sync (single source of truth) ----
  var baseline = window.innerHeight || 0;
  var vkH = 0;
  var appliedInset = -1;
  var input = $('input');
  var chat = $('chat');

  if (navigator.virtualKeyboard) {
    try {
      navigator.virtualKeyboard.overlaysContent = true;
      navigator.virtualKeyboard.addEventListener('geometrychange', function () {
        var r = navigator.virtualKeyboard.boundingRect;
        vkH = r ? r.height : 0;
        sync();
      });
    } catch (e) { /* viewport math fallback */ }
  }

  function nearBottom() {
    if (!chat) return true;
    return (chat.scrollHeight - chat.scrollTop - chat.clientHeight) < 240;
  }
  function toEnd() {
    if (!chat) return;
    requestAnimationFrame(function () { chat.scrollTop = chat.scrollHeight; });
  }
  function measureComposer() {
    var c = $('composer');
    if (c && c.offsetHeight) {
      document.documentElement.style.setProperty('--composer-h', c.offsetHeight + 'px');
    }
  }

  function sync(resetBaseline) {
    var vv = window.visualViewport;
    var focused = !!(input && document.activeElement === input);
    var s = {
      baseline: baseline,
      innerH: window.innerHeight || 0,
      vvH: vv ? vv.height : (window.innerHeight || 0),
      vvTop: vv ? vv.offsetTop : 0,
      vkH: vkH,
      focused: focused,
      reset: !!resetBaseline
    };
    baseline = L.nextBaseline(s);
    s.baseline = baseline;
    var r = L.computeKb(s);
    document.documentElement.style.setProperty('--kb-inset', r.inset + 'px');
    // Layout height is the shell height; the inset alone lifts the
    // composer (index syncH set vv.height, double-shrinking in resize mode).
    document.documentElement.style.setProperty('--app-h', s.innerH + 'px');
    document.body.classList.toggle('kb-open', r.open);
    document.body.classList.toggle('kb', r.open);
    appliedInset = r.inset;
    measureComposer();
    if (r.open && nearBottom()) toEnd();
    paintArrows();
    return r;
  }

  function settle(resetBaseline) {
    sync(resetBaseline);
    setTimeout(function () { sync(resetBaseline); }, 120);
    setTimeout(function () { sync(resetBaseline); }, 300);
    setTimeout(function () { sync(resetBaseline); }, 600);
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', function () { sync(); });
    window.visualViewport.addEventListener('scroll', function () { sync(); });
  }
  window.addEventListener('resize', function () { sync(); });
  window.addEventListener('orientationchange', function () { settle(true); });
  window.addEventListener('pageshow', function () { settle(true); });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) settle(false);
  });
  if (input) {
    input.addEventListener('focus', function () { settle(false); setTimeout(toEnd, 340); });
    input.addEventListener('blur', function () { settle(false); });
    input.addEventListener('focusout', function () { settle(false); });
  }
  // Watchdog: any missed event (focus-retained dismissal on some
  // WebViews fires nothing) self-heals within a second.
  setInterval(function () {
    var vv = window.visualViewport;
    var focused = !!(input && document.activeElement === input);
    var r = L.computeKb({
      baseline: baseline,
      innerH: window.innerHeight || 0,
      vvH: vv ? vv.height : (window.innerHeight || 0),
      vvTop: vv ? vv.offsetTop : 0,
      vkH: vkH,
      focused: focused
    });
    if (Math.abs(r.inset - appliedInset) > 2) sync();
  }, 1000);

  // ---- Arrows: rail paint (runs after pro15/pro37 listeners) ----
  function paintArrows() {
    var wrap = $('taJump15');
    if (!chat || !wrap) return;
    var jt = $('taJumpTop'), jb = $('taJumpBot');
    if (!jt || !jb) return;
    var s = L.arrowState(chat.scrollTop, chat.scrollHeight, chat.clientHeight);
    wrap.style.display = s.scrollable ? 'flex' : 'none';
    jt.style.display = 'block';
    jb.style.display = 'block';
    jt.classList.toggle('ta-dim', !s.upEnabled);
    jb.classList.toggle('ta-dim', !s.downEnabled);
    jt.setAttribute('aria-disabled', s.upEnabled ? 'false' : 'true');
    jb.setAttribute('aria-disabled', s.downEnabled ? 'false' : 'true');
  }
  if (chat) {
    chat.addEventListener('scroll', paintArrows, { passive: true });
    if (window.MutationObserver) {
      var queued = false;
      new MutationObserver(function () {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () { queued = false; paintArrows(); });
      }).observe(chat, { childList: true });
    }
  }
  window.addEventListener('resize', paintArrows);

  function init() {
    input = $('input') || input;
    chat = $('chat') || chat;
    sync(true);
    setTimeout(function () { sync(true); }, 600);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__ta44 = { v: 'ta-pro44-v1', computeKb: L.computeKb, nextBaseline: L.nextBaseline, arrowState: L.arrowState, sync: sync, paintArrows: paintArrows };
})();
