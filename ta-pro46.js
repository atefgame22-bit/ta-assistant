// ta-pro46-v1 — hourly 2026-12-16: items 225-231
// 225 URL parameter risk scanner (tracking vs sensitive-looking params,
//     share-safe cleaned URL — never share a link carrying a token),
// 226 narration rhythm checker (sentence-length variance/monotony),
// 227 first-frame text vs script first-line alignment checker,
// 228 pinned-question variety checker (repeated openings),
// 229 chat scroll-position restore after reload (30-min window),
// 230 IME composition guard (Enter during Arabic composition never sends),
// 231 session stats (bot reply count/length/reading time, copyable).
(function () {
  'use strict';
  var L = {};

  function normAr(s) {
    return String(s || '').trim().replace(/\s+/g, ' ')
      .replace(/[ً-ٰٟ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[.,،!?؟:؛"«»()\-–—]/g, '').toLowerCase();
  }
  function words(s) { return normAr(s).split(' ').filter(Boolean); }

  // 225) A pasted link can carry tracking junk (harmless) or a live
  // token/session value (sharing it hands over access). Classify every
  // query param, score the link, and produce a share-safe version that
  // strips tracking + sensitive-looking params.
  var TRACKING = /^(utm_.*|fbclid|gclid|dclid|msclkid|igshid|igsh|si|ref|ref_src|feature|mc_cid|mc_eid|_ga|yclid|twclid|li_fat_id|mkt_tok|hsa_.*|pk_.*|matomo_.*|spm|scm|share_id|share_token)$/i;
  var SENSITIVE = /^(token|access_token|refresh_token|id_token|auth|auth_token|api_?key|key|secret|password|passwd|pwd|session|sessionid|sid|code|otp|pin|sig|signature|jwt|bearer|credential|private|reset|verify|verification)$/i;
  L.urlParamScan = function (raw) {
    var s = String(raw || '').trim();
    if (!s) return { ok: false, notes: ['الصق رابط https'] };
    var u;
    try { u = new URL(s); } catch (e) { return { ok: false, notes: ['الرابط مش صالح — لازم يبدأ بـ https://'] }; }
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return { ok: false, notes: ['بروتوكول غير مدعوم: ' + u.protocol] };
    var tracking = [], sensitive = [], opaque = [], keep = [];
    u.searchParams.forEach(function (val, name) {
      if (SENSITIVE.test(name)) sensitive.push(name);
      else if (TRACKING.test(name)) tracking.push(name);
      else if (val.length > 40 && /^[A-Za-z0-9_\-%.+/=]+$/.test(val)) opaque.push(name);
      else keep.push(name);
    });
    var clean = new URL(u.origin + u.pathname);
    u.searchParams.forEach(function (val, name) {
      if (!SENSITIVE.test(name) && !TRACKING.test(name)) clean.searchParams.set(name, val);
    });
    var notes = [];
    notes.push('النطاق: ' + u.hostname + ' — معاملات: ' + (tracking.length + sensitive.length + opaque.length + keep.length));
    if (u.protocol === 'http:') notes.push('⚠️ http مش https — الاتصال غير مشفر');
    if (sensitive.length) notes.push('🚨 معاملات حساسة (' + sensitive.join('، ') + ') — الرابط ده ممكن يدي دخول لحسابك، ما تشاركهوش أبدًا');
    if (opaque.length) notes.push('⚠️ قيم طويلة غامضة (' + opaque.join('، ') + ') — شكلها توقيع/توكن، اتعامل معاها كحساسة');
    if (tracking.length) notes.push('تتبّع (' + tracking.join('، ') + ') — آمن لكنه بيكشف مصدر الزيارة');
    if (!sensitive.length && !opaque.length && !tracking.length) notes.push('مفيش معاملات خطرة — الرابط نظيف ✓');
    notes.push('نسخة آمنة للمشاركة: ' + clean.toString());
    var score = 10 - sensitive.length * 4 - opaque.length * 2 - (u.protocol === 'http:' ? 2 : 0) - Math.min(2, tracking.length);
    return { ok: true, score: Math.max(0, score), tracking: tracking.length, sensitive: sensitive.length, opaque: opaque.length, clean: clean.toString(), notes: notes };
  };

  // 226) Narration rhythm: sentences of near-identical length sound
  // robotic and kill retention. Measure length variance; flag monotony,
  // choppiness and drag lines.
  L.rhythm = function (text) {
    var sents = String(text || '').split(/[.!؟?…\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (sents.length < 3) return { ok: false, notes: ['الصق 3 جمل على الأقل'] };
    var lens = sents.map(function (x) { return words(x).length; });
    var avg = lens.reduce(function (a, b) { return a + b; }, 0) / lens.length;
    var varr = lens.reduce(function (a, b) { return a + (b - avg) * (b - avg); }, 0) / lens.length;
    var sd = Math.sqrt(varr);
    var cv = avg ? sd / avg : 0;
    var drag = lens.filter(function (n) { return n > 22; }).length;
    var notes = [];
    notes.push(sents.length + ' جملة — متوسط ' + avg.toFixed(1) + ' كلمة، تنوّع ' + Math.round(cv * 100) + '٪');
    var score = 10;
    if (cv < 0.25) { score -= 4; notes.push('⚠️ إيقاع رتيب — الجمل شبه بعضها في الطول؛ قصّر جملة وطوّل اللي بعدها'); }
    else if (cv < 0.4) { score -= 2; notes.push('التنوّع متوسط — زوّد تباين الأطوال شوية'); }
    else notes.push('تنوّع أطوال كويس — الإيقاع حي ✓');
    if (avg < 4) { score -= 2; notes.push('⚠️ جمل قصيرة جدًا — الإحساس متقطّع'); }
    if (avg > 18) { score -= 2; notes.push('⚠️ متوسط طويل — السرد هيبقى تقيل على الودن'); }
    if (drag) { score -= drag; notes.push('⚠️ ' + drag + ' جملة أطول من 22 كلمة — قسّمها عند نقطة تنفّس'); }
    return { ok: true, score: Math.max(0, score), avg: Math.round(avg * 10) / 10, cv: Math.round(cv * 100), drag: drag, notes: notes };
  };

  // 227) The burned first-frame text should echo the script's first
  // line (same incident) without copying it word for word: 3-7 frame
  // words, 40-80% of them present in the first line.
  L.hookAlign = function (firstLine, frameText) {
    var line = words(firstLine), frame = words(frameText);
    if (!line.length || !frame.length) return { ok: false, notes: ['اكتب أول سطر في النص ونص أول إطار'] };
    var inLine = {}; line.forEach(function (w) { inLine[w] = 1; });
    var hits = frame.filter(function (w) { return inLine[w]; }).length;
    var overlap = Math.round(hits / frame.length * 100);
    var identical = normAr(firstLine) === normAr(frameText);
    var notes = [];
    notes.push('نص الإطار ' + frame.length + ' كلمة — تطابق مع أول سطر ' + overlap + '٪');
    var score = 10;
    if (frame.length < 3 || frame.length > 7) { score -= 3; notes.push('⚠️ نص الإطار المثالي 3–7 كلمات'); }
    if (identical) { score -= 3; notes.push('⚠️ نسخ حرفي من أول سطر — الصدى أحسن من النسخ، بدّل صياغة كلمة أو اتنين'); }
    else if (overlap < 40) { score -= 3; notes.push('⚠️ الإطار بيقول حاجة والسطر بيقول حاجة تانية — وحّد الحادثة'); }
    else if (overlap > 80) { score -= 1; notes.push('تطابق عالي — مقبول، لكن لمسة صياغة مختلفة بتفتح فضول أكتر'); }
    else notes.push('صدى مظبوط — نفس الحادثة بصياغة مختلفة ✓');
    return { ok: true, score: Math.max(0, score), overlap: overlap, frameWords: frame.length, notes: notes };
  };

  // 228) Pinned comment questions lose power when every video opens
  // with the same word («لو...» every time). Count opening words and
  // flag a dominant opener.
  L.questionVariety = function (text) {
    var qs = String(text || '').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (qs.length < 3) return { ok: false, notes: ['الصق 3 أسئلة تعليق على الأقل (سؤال في كل سطر)'] };
    var openers = {};
    qs.forEach(function (q) { var w = words(q)[0]; if (w) openers[w] = (openers[w] || 0) + 1; });
    var top = Object.keys(openers).sort(function (a, b) { return openers[b] - openers[a]; })[0];
    var topN = openers[top] || 0;
    var share = Math.round(topN / qs.length * 100);
    var notes = [];
    notes.push(qs.length + ' سؤال — أكتر افتتاحية «' + top + '» (' + topN + ' مرة، ' + share + '٪)');
    var score = 10;
    if (share >= 60) { score -= 5; notes.push('⚠️ افتتاحية واحدة مسيطرة — الجمهور هيحس بالتكرار؛ بدّل بين: لو / إمتى / مين / ليه / تفتكر'); }
    else if (share >= 40) { score -= 2; notes.push('تكرار ملحوظ — نوّع الافتتاحية في الأسئلة الجاية'); }
    else notes.push('تنوّع افتتاحيات كويس ✓');
    var noQ = qs.filter(function (q) { return q.indexOf('؟') < 0 && q.indexOf('?') < 0; }).length;
    if (noQ) { score -= 1; notes.push('⚠️ ' + noQ + ' سطر من غير علامة استفهام — دول مش أسئلة'); }
    return { ok: true, score: Math.max(0, score), top: top, share: share, notes: notes };
  };

  // 229) Scroll restore decision (pure): restore only a recent save
  // whose message count still matches the loaded chat.
  L.shouldRestoreScroll = function (saved, currentCount, nowMs) {
    if (!saved || typeof saved.top !== 'number' || typeof saved.count !== 'number' || typeof saved.ts !== 'number') return false;
    if (saved.top < 200) return false;
    if (Math.abs(saved.count - currentCount) > 2) return false;
    if (nowMs - saved.ts > 30 * 60 * 1000 || nowMs < saved.ts) return false;
    return true;
  };

  // 230) IME guard (pure): Enter sends only when not composing and
  // Shift is not held.
  L.shouldSendOnEnter = function (ev) {
    if (!ev || ev.key !== 'Enter') return false;
    if (ev.composing) return false;
    if (ev.shiftKey) return false;
    return true;
  };

  // 231) Session stats over bot reply texts.
  L.sessionStats = function (texts) {
    var arr = (texts || []).filter(function (t) { return String(t || '').trim().length > 0; });
    if (!arr.length) return { ok: false, notes: ['مفيش ردود لسه في الجلسة دي'] };
    var totalWords = 0, longest = 0, longestIdx = -1;
    arr.forEach(function (t, i) {
      var w = words(t).length; totalWords += w;
      if (w > longest) { longest = w; longestIdx = i; }
    });
    var avgWords = Math.round(totalWords / arr.length);
    var readMin = Math.round(totalWords / 180 * 10) / 10;
    var notes = [];
    notes.push('ردود زيكو: ' + arr.length + ' — إجمالي ' + totalWords + ' كلمة');
    notes.push('متوسط الرد: ' + avgWords + ' كلمة — أطول رد: ' + longest + ' كلمة (رقم ' + (longestIdx + 1) + ')');
    notes.push('زمن قراءة الردود كلها: ~' + readMin + ' دقيقة');
    return { ok: true, count: arr.length, totalWords: totalWords, avgWords: avgWords, longest: longest, readMin: readMin, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta46panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 225–231'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { wrap.classList.remove('open'); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) wrap.classList.remove('open'); });
  document.body.appendChild(wrap);

  function tool(title, build) {
    var s = el('div'); s.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:12px 0';
    s.appendChild(el('h4', null, title)); build(s); body.appendChild(s); return s;
  }
  function out(s) { var o = el('div'); o.style.cssText = 'font-size:13px;line-height:1.7;white-space:pre-wrap;margin-top:6px'; s.appendChild(o); return o; }
  function notesText(r) { return r.notes.map(function (n) { return '• ' + n; }).join('\n'); }
  function scored(o, r) { o.textContent = r.ok ? ('[' + r.score + '/10]\n' + notesText(r)) : notesText(r); }

  tool('225) فاحص معاملات الرابط قبل المشاركة', function (s) {
    var t = el('input'); t.placeholder = 'الصق الرابط كاملًا'; t.style.direction = 'ltr';
    var b = el('button', 'ta22btn primary', 'افحص الرابط'); var o = out(s);
    b.onclick = function () {
      var r = L.urlParamScan(t.value); scored(o, r);
      if (r.ok && r.clean) copy(r.clean, 'النسخة الآمنة اتنسخت ✓');
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('226) فاحص إيقاع جمل السرد', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص السرد'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'قيس الإيقاع'); var o = out(s);
    b.onclick = function () { scored(o, L.rhythm(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('227) توافق نص أول إطار مع أول سطر', function (s) {
    var a = el('input'); a.placeholder = 'أول سطر في النص';
    var c = el('input'); c.placeholder = 'النص المحروق على أول إطار';
    var b = el('button', 'ta22btn primary', 'قيس التوافق'); var o = out(s);
    b.onclick = function () { scored(o, L.hookAlign(a.value, c.value)); };
    s.appendChild(a); s.appendChild(c); s.appendChild(b);
  });

  tool('228) تنوّع أسئلة التعليق المثبّت', function (s) {
    var t = el('textarea'); t.placeholder = 'سؤال تعليق في كل سطر'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'افحص التنوّع'); var o = out(s);
    b.onclick = function () { scored(o, L.questionVariety(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('231) إحصائيات جلسة الشات', function (s) {
    var b = el('button', 'ta22btn primary', 'احسب من الشات الحالي'); var o = out(s);
    b.onclick = function () {
      var texts = [];
      document.querySelectorAll('#chat .msg.bot').forEach(function (m) { texts.push(m.textContent || ''); });
      var r = L.sessionStats(texts);
      o.textContent = notesText(r);
      if (r.ok) copy('إحصائيات جلسة زيكو:\n' + notesText(r), 'الإحصائيات اتنسخت ✓');
    };
    s.appendChild(b);
  });

  // 229) Save chat scroll on hide/unload; restore on load when the
  // saved state is recent and the message count still matches.
  function armScrollRestore() {
    if (window.__ta46scroll) return; window.__ta46scroll = 1;
    var chat = document.getElementById('chat'); if (!chat) return;
    function count() { return chat.querySelectorAll('.msg').length; }
    function save() {
      try { localStorage.setItem('zx_scroll46', JSON.stringify({ top: chat.scrollTop, count: count(), ts: Date.now() })); } catch (e) {}
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
    window.addEventListener('beforeunload', save);
    setTimeout(function () {
      var saved = null;
      try { saved = JSON.parse(localStorage.getItem('zx_scroll46') || 'null'); } catch (e) {}
      if (L.shouldRestoreScroll(saved, count(), Date.now()) && chat.scrollHeight > chat.clientHeight + 4) {
        chat.scrollTop = saved.top;
        if (window.__taToast) window.__taToast('رجعتك لمكان ما وقفت 📍');
      }
    }, 900);
  }

  // 230) During Arabic IME composition, Enter confirms the composed
  // text — it must never send the message half-typed.
  function armImeGuard() {
    if (window.__ta46ime) return; window.__ta46ime = 1;
    var input = document.getElementById('input'); if (!input) return;
    var composing = false;
    input.addEventListener('compositionstart', function () { composing = true; });
    input.addEventListener('compositionend', function () { composing = false; });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && composing) { e.stopPropagation(); e.stopImmediatePropagation(); }
    }, true);
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta46drawerSec')) return;
    var sec = el('div'); sec.id = 'ta46drawerSec';
    sec.appendChild(el('strong', null, '🛠️ أدوات 225–231'));
    var b = el('button', 'ta22btn', '🛠️ معاملات رابط + إيقاع سرد + توافق إطار + تنوّع أسئلة + إحصائيات');
    b.onclick = function () { wrap.classList.add('open'); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); armScrollRestore(); armImeGuard(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta46 = L;
})();
