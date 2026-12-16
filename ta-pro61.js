// ta-bottomstrip-v1 + ta-speed-v2 (client) — Teva order 2026-12-16 21:09:
// 1) Room-status badge («الغرفة: نشطة…») no longer floats over the chat:
//    it becomes a slim strip inside the composer (first row), so the
//    chat's bottom padding (calc(var(--composer-h)…)) always keeps the
//    last message clear of it. Tap-to-check and live updates unchanged.
// 2) Header profile chip hardened: «تيفا» + his photo prominent at the
//    top, photo actually renders when set (onerror -> initials «ت»).
// 3) «🧠 بيفكر بعمق» typing state shown only when the server routes the
//    reply through the thinking path (X-Ziko-Think: 1 response header).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-bottomstrip-v1';

  // Pure: typing-bubble text while the thinking route runs. Keeps the
  // elapsed-seconds suffix the main script appends.
  L.thinkLabel = function (text) {
    var s = String(text || '');
    if (s.indexOf('زيكو بيكتب') !== 0) return s;
    return s.replace('زيكو بيكتب', '🧠 بيفكر بعمق');
  };
  L.isTypingText = function (text) {
    return String(text || '').indexOf('زيكو بيكتب') === 0;
  };
  // Pure: initials fallback (Arabic-safe first letter).
  L.initials = function (name) {
    var s = String(name || '').trim();
    return s ? s.charAt(0) : 'ت';
  };
  // Pure: strip style for the badge inside the composer.
  L.stripStyle = function () {
    return 'position:static;display:block;width:100%;box-sizing:border-box;' +
      'background:rgba(124,92,255,.14);color:var(--text,#eef2ff);' +
      'border:1px solid rgba(255,255,255,.14);border-radius:10px;' +
      'padding:4px 10px;margin:0 0 6px;font-size:11.5px;font-weight:700;' +
      'cursor:pointer;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  var $ = function (id) { return document.getElementById(id); };

  // ---- CSS: header prominence at phone widths ----
  var css = document.createElement('style');
  css.id = 'ta-pro61-css';
  css.textContent =
    'header{display:flex;align-items:center;gap:8px}' +
    '.pfChip{flex-shrink:0}' +
    '.pfAva{width:42px!important;height:42px!important}' +
    '.pfName{font-size:16px!important}' +
    'header .spacer{flex:1;min-width:2px}' +
    '@media (max-width:420px){header .iconbtn{padding:6px 8px!important;font-size:13px!important}}' +
    '#composer #ta48pill{box-shadow:none!important}';
  document.head.appendChild(css);

  // ---- 1) Move the room badge into the composer as a bottom strip ----
  function syncComposerH() {
    var c = $('composer');
    if (c && c.offsetHeight) {
      document.documentElement.style.setProperty('--composer-h', c.offsetHeight + 'px');
    }
  }
  function moveBadge() {
    var pill = $('ta48pill'), composer = $('composer');
    if (!pill || !composer) return false;
    if (pill.parentNode !== composer) {
      composer.insertBefore(pill, composer.firstChild);
    }
    pill.style.cssText = L.stripStyle();
    syncComposerH();
    return true;
  }
  function watchBadge() {
    if (moveBadge()) return;
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      if (moveBadge() || tries > 40) clearInterval(iv);
    }, 250);
  }
  function watchComposerH() {
    var c = $('composer');
    if (!c) return;
    syncComposerH();
    if (typeof ResizeObserver !== 'undefined') {
      try { new ResizeObserver(syncComposerH).observe(c); } catch (e) {}
    }
    window.addEventListener('resize', syncComposerH);
  }

  // ---- 2) Header profile: photo renders, initials fallback ----
  function applyProfile61() {
    var ava = $('pfAva'), nm = $('pfName');
    if (!ava || !nm) return;
    var name = '';
    try { name = localStorage.getItem('zx_pfname') || ''; } catch (e) {}
    name = name || 'تيفا';
    if (nm.textContent !== name) nm.textContent = name;
    var photo = '';
    try { photo = localStorage.getItem('zx_pfphoto') || ''; } catch (e) {}
    if (photo) {
      var cur = ava.querySelector('img');
      if (!cur || cur.getAttribute('src') !== photo) {
        ava.innerHTML = '';
        var img = document.createElement('img');
        img.alt = name;
        img.onerror = function () { ava.textContent = L.initials(name); };
        img.src = photo;
        ava.appendChild(img);
      }
    } else if (!ava.querySelector('img')) {
      ava.textContent = L.initials(name);
    }
  }

  // ---- 3) «بيفكر بعمق» only on the server's thinking route ----
  var thinkOn = false;
  function paintThink() {
    if (!thinkOn) return;
    var chat = $('chat');
    if (!chat) return;
    var msgs = chat.querySelectorAll('.msg');
    for (var i = 0; i < msgs.length; i++) {
      var t = msgs[i].textContent || '';
      if (L.isTypingText(t)) msgs[i].textContent = L.thinkLabel(t);
    }
  }
  function watchThink() {
    var chat = $('chat');
    if (!chat) return;
    var mo = new MutationObserver(function () {
      if (!thinkOn) return;
      paintThink();
      // Typing bubble gone (reply rendered) -> thinking state over.
      var msgs = chat.querySelectorAll('.msg');
      var any = false;
      for (var i = 0; i < msgs.length; i++) {
        var t = msgs[i].textContent || '';
        if (L.isTypingText(t) || t.indexOf('🧠 بيفكر بعمق') === 0) { any = true; break; }
      }
      if (!any) thinkOn = false;
    });
    mo.observe(chat, { childList: true, characterData: true, subtree: true });
  }
  function wrapFetch() {
    if (window.__ta61FetchWrapped || typeof window.fetch !== 'function') return;
    window.__ta61FetchWrapped = true;
    var orig = window.fetch;
    window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var isChat = url.indexOf('/api/chat') >= 0;
      if (isChat) thinkOn = false;
      var p = orig.apply(this, arguments);
      if (!isChat) return p;
      return p.then(function (r) {
        try {
          if (r && r.headers && r.headers.get && r.headers.get('x-ziko-think') === '1') {
            thinkOn = true;
            paintThink();
          }
        } catch (e) {}
        return r;
      });
    };
  }

  function init() {
    watchBadge();
    watchComposerH();
    applyProfile61();
    watchThink();
    wrapFetch();
    window.addEventListener('storage', applyProfile61);
    window.addEventListener('focus', applyProfile61);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__ta61 = L;
  window.__ta61State = function () { return { thinkOn: thinkOn, badgeInComposer: !!($('ta48pill') && $('composer') && $('ta48pill').parentNode === $('composer')) }; };
})();
