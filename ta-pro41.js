// ta-pro41-v1 — Ziko UI batch (Teva 2026-12-16 05:04, from his screenshot)
// 1) Personal profile chip at the very top (Teva photo + name «تيفا»,
//    small Ziko wordmark beside it) replacing the big header block.
// 2) Big center panda/avatar removed from the chat area — avatar lives
//    small in the header only; chat is full-height for messages.
// 3) Full-width layout: messages use the full screen width, larger
//    fuller font (16px, line-height 1.8).
// 4) Top clock/date strip removed; each message carries a small
//    HH:MM Cairo timestamp instead.
(function () {
  'use strict';
  var L = {};

  // Cairo HH:MM (24h) for a Date/epoch; pure for tests.
  L.fmtCairo = function (d) {
    var dt = d instanceof Date ? d : new Date(d);
    if (isNaN(dt.getTime())) return '';
    try {
      return dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Cairo' });
    } catch (e) {
      var h = dt.getHours(), m = dt.getMinutes();
      return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
    }
  };

  // Stamp decision: first sighting wins; re-stamps reuse the stored ts
  // (streaming paint wipes the span, the original time must survive).
  L.stampFor = function (storedTs, nowMs) {
    var ts = storedTs ? Number(storedTs) : 0;
    if (!ts || isNaN(ts)) ts = nowMs;
    return { ts: ts, label: L.fmtCairo(ts) };
  };

  // Initials avatar text from a display name (first letter, Arabic-safe).
  L.initials = function (name) {
    var s = String(name || '').trim();
    if (!s) return 'ت';
    return s.charAt(0);
  };

  // Photo resize plan: fit within max px, keep aspect (pure).
  L.fitSize = function (w, h, max) {
    w = Number(w) || 0; h = Number(h) || 0; max = Number(max) || 160;
    if (!w || !h) return { w: max, h: max };
    var s = Math.min(1, max / Math.max(w, h));
    return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  var $ = function (id) { return document.getElementById(id); };

  // ---- CSS overrides (loaded last, wins over pro37 theme) ----
  var css = document.createElement('style');
  css.id = 'ta-pro41-css';
  css.textContent =
    '#clock{display:none!important}' +
    '#avatarWrap{display:none!important}' +
    'header{padding:8px 12px!important}' +
    '.pfChip{display:flex;align-items:center;gap:9px;min-width:0}' +
    '.pfAva{width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,#7c5cff,#00d4ff);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:17px;color:#fff;overflow:hidden;flex-shrink:0;border:2px solid rgba(255,255,255,.28);box-shadow:0 4px 16px rgba(124,92,255,.4)}' +
    '.pfAva img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.pfMeta{min-width:0;line-height:1.25}' +
    '.pfName{font-size:15px;font-weight:800;white-space:nowrap}' +
    '.pfSub{font-size:11px;color:var(--mut,#9a9ab8);letter-spacing:1.5px;font-weight:700}' +
    '#chat{padding:12px 8px!important;gap:10px!important}' +
    '#chat .msg{max-width:97%!important;font-size:16px!important;line-height:1.8!important;padding:11px 13px!important}' +
    '.ta-time{display:block;font-size:10.5px;opacity:.6;margin-top:5px;text-align:end;direction:ltr;font-weight:600}' +
    '#pfSettingsSec input[type=file]{width:100%;padding:8px;border-radius:8px;background:var(--panel2,#17172a);color:var(--txt,#f2f2fa);border:1px solid var(--line,#262640)}';
  document.head.appendChild(css);

  // ---- Profile chip (photo + name from localStorage) ----
  function applyProfile() {
    var ava = $('pfAva'), nm = $('pfName');
    if (!ava || !nm) return;
    var name = '';
    try { name = localStorage.getItem('zx_pfname') || ''; } catch (e) {}
    name = name || 'تيفا';
    nm.textContent = name;
    var photo = '';
    try { photo = localStorage.getItem('zx_pfphoto') || ''; } catch (e) {}
    if (photo) {
      ava.innerHTML = '';
      var img = document.createElement('img');
      img.src = photo; img.alt = name;
      ava.appendChild(img);
    } else {
      ava.textContent = L.initials(name);
    }
  }

  // ---- Settings: profile photo + name upload ----
  function injectSettings() {
    var panel = $('settingsPanel');
    if (!panel || $('pfSettingsSec')) return;
    var sec = document.createElement('div');
    sec.id = 'pfSettingsSec';
    sec.innerHTML =
      '<h3>👤 الملف الشخصي</h3>' +
      '<p style="font-size:12.5px;color:var(--mut,#9a9ab8);margin-bottom:6px">صورتك واسمك اللي بيظهروا فوق في الشات.</p>' +
      '<input id="pfNameIn" maxlength="30" style="width:100%;padding:10px;border-radius:8px;margin-bottom:6px" placeholder="اسمك (تيفا)">' +
      '<input id="pfPhotoIn" type="file" accept="image/*">' +
      '<button class="chip" id="pfSave" style="margin-top:8px">💾 حفظ الملف الشخصي</button>' +
      '<div id="pfMsg" style="font-size:12.5px;margin-top:6px;color:var(--mut,#9a9ab8)"></div>';
    var pinH = null;
    var hs = panel.querySelectorAll('h3');
    for (var i = 0; i < hs.length; i++) { if (hs[i].textContent.indexOf('PIN') >= 0) { pinH = hs[i]; break; } }
    if (pinH) pinH.parentNode.insertBefore(sec, pinH); else panel.appendChild(sec);

    var nameIn = $('pfNameIn'), photoIn = $('pfPhotoIn'), msg = $('pfMsg');
    try { nameIn.value = localStorage.getItem('zx_pfname') || 'تيفا'; } catch (e) { nameIn.value = 'تيفا'; }
    $('pfSave').onclick = function () {
      var name = (nameIn.value || '').trim() || 'تيفا';
      try { localStorage.setItem('zx_pfname', name); } catch (e) {}
      var f = photoIn.files && photoIn.files[0];
      if (!f) { applyProfile(); msg.textContent = '✅ اتحفظ الاسم'; return; }
      var rd = new FileReader();
      rd.onload = function () {
        var im = new Image();
        im.onload = function () {
          var s = L.fitSize(im.width, im.height, 160);
          var cv = document.createElement('canvas');
          cv.width = s.w; cv.height = s.h;
          cv.getContext('2d').drawImage(im, 0, 0, s.w, s.h);
          try {
            localStorage.setItem('zx_pfphoto', cv.toDataURL('image/jpeg', 0.85));
            applyProfile();
            msg.textContent = '✅ اتحفظت الصورة والاسم';
          } catch (e) { msg.textContent = '⚠️ الصورة كبيرة على التخزين المحلي — جرّب صورة أصغر'; }
        };
        im.onerror = function () { msg.textContent = '⚠️ ما قدرتش أقرا الصورة دي'; };
        im.src = rd.result;
      };
      rd.onerror = function () { msg.textContent = '⚠️ ما قدرتش أقرا الملف'; };
      rd.readAsDataURL(f);
    };
  }

  // ---- Per-message timestamps ----
  function stamp(el) {
    if (!el || !el.classList || !el.classList.contains('msg')) return;
    if (el.querySelector(':scope > .ta-time')) return;
    var s = L.stampFor(el.dataset.taTs, Date.now());
    el.dataset.taTs = String(s.ts);
    var sp = document.createElement('span');
    sp.className = 'ta-time';
    sp.textContent = s.label;
    el.appendChild(sp);
  }
  function stampAll() {
    var msgs = document.querySelectorAll('#chat .msg');
    for (var i = 0; i < msgs.length; i++) stamp(msgs[i]);
  }
  function watchChat() {
    var chat = $('chat');
    if (!chat) return;
    stampAll();
    var mo = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var added = muts[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          var n = added[j];
          if (n.nodeType === 1 && n.classList && n.classList.contains('msg')) stamp(n);
        }
      }
    });
    mo.observe(chat, { childList: true });
    // Streaming paint replaces textContent and wipes the span; re-stamp
    // on a slow tick reusing the stored ts (original time survives).
    setInterval(stampAll, 1500);
  }

  function init() {
    applyProfile();
    injectSettings();
    watchChat();
    var chip = document.querySelector('.pfChip');
    if (chip) chip.style.cursor = 'pointer';
    if (chip) chip.title = 'الملف الشخصي والإعدادات';
    if (chip) chip.onclick = function () { var m = $('menuBtn'); if (m) m.click(); };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__ta41 = L;
})();
