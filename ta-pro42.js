// ta-pro42-v1 — Ziko panda top-center (Teva 2026-12-16 05:25 Cairo)
// Teva wants the panda avatar back: small circle centered at the very
// top of the chat screen, profile chip stays on its side in the
// header, chat remains full-height below. Build 0507 hid the panda
// entirely (#avatarWrap display:none in pro41); this patch re-shows
// it as a 48px circular crop in the slim strip under the header.
// Handles both avatar forms: the 🐼 .bigAva emoji div and the robot
// #avatar SVG. Everything else from 0507 stays (full-width 16px,
// per-message timestamps, no clock strip).
(function () {
  'use strict';
  var L = {};

  // Circle diameter clamp: Teva asked small; keep inside 44–52px.
  L.clampSize = function (px) {
    var n = Number(px) || 48;
    if (n < 44) return 44;
    if (n > 52) return 52;
    return Math.round(n);
  };

  // Emoji glyph size that fits the circle (pure): ~70% of diameter.
  L.glyphSize = function (diameter) {
    return Math.round(L.clampSize(diameter) * 0.7);
  };

  // Should this node be moved into the circle? (pure decision)
  L.shouldMove = function (isAvatarNode, insideCircle) {
    return !!isAvatarNode && !insideCircle;
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  var $ = function (id) { return document.getElementById(id); };
  var SIZE = L.clampSize(48);

  // ---- CSS overrides (loaded after pro41, wins on purpose) ----
  var css = document.createElement('style');
  css.id = 'ta-pro42-css';
  css.textContent =
    '#avatarWrap{display:flex!important;justify-content:center;align-items:center;padding:6px 0 2px!important;transform:none!important;opacity:1!important;flex-shrink:0}' +
    '.pandaCircle{width:' + SIZE + 'px;height:' + SIZE + 'px;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 35%,#2a2150,#14142c);border:2px solid rgba(124,92,255,.55);box-shadow:0 4px 16px rgba(124,92,255,.35);flex-shrink:0}' +
    '#avatarWrap .bigAva{font-size:' + L.glyphSize(SIZE) + 'px!important;line-height:1!important}' +
    '#avatar{width:44px!important;height:44px!important}' +
    'body.kb-open #avatarWrap{display:none!important}';
  document.head.appendChild(css);

  // ---- Move avatar nodes into the circle, keep them there ----
  function ensureCircle(wrap) {
    var c = wrap.querySelector(':scope > .pandaCircle');
    if (!c) {
      c = document.createElement('div');
      c.className = 'pandaCircle';
      c.setAttribute('aria-label', 'زيكو');
      wrap.appendChild(c);
    }
    return c;
  }
  function isAvatarNode(n) {
    return n && n.nodeType === 1 &&
      (n.id === 'avatar' || (n.classList && n.classList.contains('bigAva')));
  }
  function settle() {
    var wrap = $('avatarWrap');
    if (!wrap) return;
    var circle = ensureCircle(wrap);
    var kids = Array.prototype.slice.call(wrap.children);
    for (var i = 0; i < kids.length; i++) {
      var n = kids[i];
      if (L.shouldMove(isAvatarNode(n), n.parentNode === circle)) {
        circle.appendChild(n);
      }
    }
    // Neutralize legacy scroll-shrink transforms on the wrap itself.
    wrap.style.transform = '';
    wrap.style.opacity = '';
  }
  function watch() {
    var wrap = $('avatarWrap');
    if (!wrap) return;
    settle();
    // Avatar picker appends .bigAva to the wrap later; pull it in.
    var mo = new MutationObserver(function () { settle(); });
    mo.observe(wrap, { childList: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
  else watch();

  window.__ta42 = L;
})();
