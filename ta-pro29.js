// ta-pro29-v1 — hourly 2026-12-16: items 182-188
// 182 answer-first checker, 183 script word-budget planner, 184 cover-text
// A/B scorer, 185 description-question checker, 186 composer undo-last-sent,
// 187 slow-connection lite suggestion, 188 page reading-load estimator.
(function () {
  'use strict';
  var L = {};

  function wordsOf(s) { return String(s || '').trim().split(/\s+/).filter(Boolean); }
  function sentsOf(s) { return String(s || '').split(/[.!؟?\n]+/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function normDigits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function numsOf(s) {
    var m = normDigits(s).replace(/,/g, '').match(/\d+(?:\.\d+)?/g);
    return m ? m.map(function (x) { return String(parseFloat(x)); }) : [];
  }

  // 182) Answer-first: the first sentence should carry the direct answer
  // (a number, a verdict word, or a named entity from the question).
  L.answerFirst = function (question, answer) {
    var ss = sentsOf(answer); if (!ss.length) return { ok: false, score: 0, notes: ['الرد فاضي'] };
    var first = ss[0], notes = [], score = 0;
    var qNums = numsOf(question), aNums = numsOf(answer);
    var verdict = /^(أيوه|ايوه|لا|نعم|صح|غلط|تمام|ينفع|ماينفعش|Yes|No)\b/.test(first.trim());
    var hasNum = numsOf(first).length > 0;
    var qw = wordsOf(question).filter(function (w) { return w.length > 3; });
    var echo = qw.some(function (w) { return first.indexOf(w) >= 0; });
    if (hasNum || verdict) { score += 4; notes.push('أول جملة فيها إجابة مباشرة ✓'); }
    else if (echo) { score += 2; notes.push('أول جملة بتمهد بس — حط الإجابة نفسها أول حاجة'); }
    else notes.push('أول جملة مش بتجاوب — الإجابة متأخرة');
    if (wordsOf(first).length <= 22) { score += 2; notes.push('أول جملة قصيرة وواضحة ✓'); }
    else notes.push('أول جملة طويلة (' + wordsOf(first).length + ' كلمة) — قصّرها');
    var total = wordsOf(answer).length;
    if (total <= 220) score += 2; else notes.push('الرد طويل (' + total + ' كلمة) — اختصر أو قسّمه بنود');
    if (!aNums.length || /https?:\/\/|المصدر|حسب|وفق/.test(answer)) { score += 2; notes.push('الأرقام مربوطة بمصدر أو مفيش أرقام ✓'); }
    else notes.push('فيه أرقام من غير مصدر مذكور — ضيف المصدر أو علّمها تقدير');
    if (qNums.length && !aNums.length) notes.push('السؤال فيه أرقام والرد مفيهوش — راجع إنك جاوبت على المطلوب');
    if (!hasNum && !verdict && !echo) { score = Math.min(score, 5); notes.push('سقف 5/10: مفيش إجابة مباشرة في أول جملة'); }
    return { ok: true, score: Math.min(10, score), firstWords: wordsOf(first).length, totalWords: total, notes: notes };
  };

  // 183) Word budget for a target duration at 2.4 words/sec (noura pace),
  // split hook/middle/twist/end; optional script measured against budget.
  L.wordBudget = function (seconds, script) {
    var sec = Math.max(5, +seconds || 60), wps = 2.4;
    var total = Math.round(sec * wps);
    var parts = [
      { name: 'الهوك (أول 3 ثواني)', words: Math.round(3 * wps) },
      { name: 'الوسط وبناء الحدث', words: Math.round(sec * 0.55 * wps) },
      { name: 'التويست', words: Math.round(sec * 0.2 * wps) },
      { name: 'النهاية + سؤال التعليق', words: 0 }
    ];
    parts[3].words = Math.max(0, total - parts[0].words - parts[1].words - parts[2].words);
    var out = { seconds: sec, totalWords: total, parts: parts, fits: null, scriptWords: 0, diff: 0, verdict: '' };
    if (script && String(script).trim()) {
      out.scriptWords = wordsOf(script).length;
      out.diff = out.scriptWords - total;
      out.fits = Math.abs(out.diff) <= Math.round(total * 0.08);
      out.verdict = out.fits ? 'السكريبت في حدود الميزانية ✓'
        : out.diff > 0 ? 'السكريبت أطول بـ' + out.diff + ' كلمة (~' + Math.round(out.diff / wps) + ' ثانية زيادة) — اختصر'
        : 'السكريبت أقصر بـ' + (-out.diff) + ' كلمة (~' + Math.round(-out.diff / wps) + ' ثانية ناقصة) — زوّد حدث أو تفاصيل';
    }
    return out;
  };

  // 184) Cover/thumbnail text A/B: 2-4 words, curiosity hook, incident
  // verb, no moral burn, readable length.
  var INCIDENT = /سرق|هرب|مات|وقع|انكسر|اختفى|اتقبض|ضاع|اتحرق|رجع|لقى|باع|اشترى|كسب|خسر|صرخ|بكى|ضحك|فتح|قفل|دخل|خرج|خد|أخد|ادّى|ادى/;
  var BURN = /الأحلام مش للبيع|الحكمة|الدرس|العبرة|في النهاية اتعلم|الخير ينتصر|الشر يخسر|الصبر مفتاح/;
  L.coverScore = function (t) {
    var s = String(t || '').trim(); if (!s) return { score: 0, notes: ['فاضي'] };
    var w = wordsOf(s), score = 0, notes = [];
    if (w.length >= 2 && w.length <= 4) { score += 3; notes.push(w.length + ' كلمات — حجم غلاف مظبوط ✓'); }
    else notes.push(w.length + ' كلمة — الغلاف الأقوى 2–4 كلمات');
    if (/[؟?!…]/.test(s) || /ليه|إزاي|ازاي|مين|إيه|ايه/.test(s)) { score += 3; notes.push('فيه فضول مفتوح ✓'); }
    else notes.push('مفيش سؤال/فضول — جرّب صيغة استفهام أو تعليق');
    if (INCIDENT.test(s)) { score += 2; notes.push('فيه فعل حدث ✓'); }
    else notes.push('مفيش فعل حدث واضح');
    if (!BURN.test(s)) { score += 2; notes.push('مش بيحرق العبرة ✓'); }
    else notes.push('بيحرق العبرة/النهاية — شيله من الغلاف');
    return { score: Math.min(10, score), words: w.length, notes: notes };
  };
  L.coverAB = function (a, b) {
    var ra = L.coverScore(a), rb = L.coverScore(b);
    var winner = ra.score === rb.score ? 'تعادل — جرّب الاتنين على صورتين وقارن' : (ra.score > rb.score ? 'الأول أقوى' : 'التاني أقوى');
    return { a: ra, b: rb, winner: winner, best: ra.score >= rb.score ? a : b };
  };

  // 185) Description comment-question: exactly one question, opinion-choice
  // (ولا), not a closed yes/no, AI disclosure present.
  L.descQuestion = function (desc) {
    var s = String(desc || ''); if (!s.trim()) return { ok: false, score: 0, notes: ['الوصف فاضي'] };
    var notes = [], score = 0;
    var qs = (s.match(/[؟?]/g) || []).length;
    if (qs === 1) { score += 3; notes.push('سؤال واحد بالظبط ✓'); }
    else notes.push(qs === 0 ? 'مفيش سؤال تعليق — ضيف سؤال واحد' : 'فيه ' + qs + ' أسئلة — خليه سؤال واحد مركز');
    var qline = s.split(/\n/).filter(function (x) { return /[؟?]/.test(x); })[0]
      || sentsOf(s).filter(function (x) { return /لو كنت|تختار/.test(x); })[0] || '';
    if (qs && /ولا/.test(qline)) { score += 3; notes.push('سؤال اختيار رأي (ولا) — بيجيب تعليقات ✓'); }
    else if (qs && /^(هل|ينفع|تقدر)\s/.test(qline.trim())) notes.push('السؤال مقفول (أيوه/لا) — حوّله لاختيار رأي بـ«ولا»');
    else if (qs) { score += 1; notes.push('السؤال مفتوح — زوّد اختيار «ولا» عشان يقوى'); }
    if (wordsOf(qline).length && wordsOf(qline).length <= 18) { score += 2; notes.push('السؤال قصير وسهل ✓'); }
    else if (qs) notes.push('السؤال طويل — قصّره تحت 18 كلمة');
    if (/ذكاء اصطناعي|AI-generated|محتوى مولّد|تم إنشاؤه بالذكاء/.test(s)) { score += 2; notes.push('إفصاح الذكاء الاصطناعي موجود ✓'); }
    else notes.push('إفصاح الذكاء الاصطناعي ناقص — ضيف سطر الإفصاح');
    return { ok: true, score: Math.min(10, score), questions: qs, notes: notes };
  };

  // 186) Undo-last-sent: pure state helpers (UI captures the sent text).
  L.undoState = function (lastSent, currentDraft) {
    var can = !!(lastSent && String(lastSent).trim());
    return { canUndo: can, restored: can ? String(lastSent) : String(currentDraft || ''), label: can ? '↩️ رجّع آخر رسالة بعتّها' : '' };
  };

  // 187) Slow-connection lite suggestion from Network Information API shape.
  L.liteAdvice = function (conn) {
    if (!conn) return { suggest: false, reason: 'مفيش بيانات اتصال' };
    var et = String(conn.effectiveType || '');
    if (conn.saveData) return { suggest: true, reason: 'وضع توفير البيانات شغال' };
    if (et === 'slow-2g' || et === '2g') return { suggest: true, reason: 'الاتصال بطيء (' + et + ')' };
    if (et === '3g') return { suggest: true, reason: 'الاتصال 3G — الوضع الخفيف أسرع' };
    return { suggest: false, reason: 'الاتصال كويس (' + (et || 'غير معروف') + ')' };
  };

  // 188) Reading load for pasted page text: minutes at ~180 wpm Arabic,
  // quick skim vs deep read verdict.
  L.readingLoad = function (text) {
    var ws = wordsOf(text); if (!ws.length) return { ok: false };
    var ss = sentsOf(text);
    var minutes = Math.round(ws.length / 180 * 10) / 10;
    var skim = Math.max(1, Math.round(ws.length / 450));
    var verdict = minutes <= 2 ? 'قراءة سريعة — اقراه كله' : minutes <= 6 ? 'متوسط — اقرا الملخص الأول وبعدين العمق' : 'تقيل — الملخص والنقاط الأساسية الأول، والباقي عند الحاجة';
    return { ok: true, words: ws.length, sentences: ss.length, minutes: minutes, skimMinutes: skim, verdict: verdict };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt) { if (navigator.clipboard) navigator.clipboard.writeText(txt); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta29panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🧪 أدوات 182–188'); h.style.flex = '1';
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

  tool('182) مدقّق «الإجابة أولًا» في الردود', function (s) {
    var q = el('input'); q.placeholder = 'السؤال';
    var a = el('textarea'); a.placeholder = 'الصق الرد'; a.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'دقّق'); var o = out(s);
    b.onclick = function () {
      var r = L.answerFirst(q.value, a.value);
      o.textContent = r.ok ? ('[' + r.score + '/10] أول جملة ' + r.firstWords + ' كلمة | الرد كله ' + r.totalWords + ' كلمة\n' + r.notes.map(function (n) { return '• ' + n; }).join('\n')) : 'الرد فاضي.';
    };
    s.appendChild(q); s.appendChild(a); s.appendChild(b);
  });

  tool('183) مخطط ميزانية كلمات السكريبت', function (s) {
    var sec = el('input'); sec.type = 'number'; sec.placeholder = 'المدة المستهدفة بالثواني (60 للشورت)';
    var t = el('textarea'); t.placeholder = 'الصق السكريبت (اختياري للمقارنة)'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'خطّط'); var o = out(s);
    b.onclick = function () {
      var r = L.wordBudget(sec.value, t.value);
      var txt = 'الميزانية: ' + r.totalWords + ' كلمة لـ' + r.seconds + ' ثانية (2.4 كلمة/ث)\n' + r.parts.map(function (p) { return '• ' + p.name + ': ' + p.words + ' كلمة'; }).join('\n');
      if (r.fits !== null) txt += '\nسكريبتك: ' + r.scriptWords + ' كلمة — ' + r.verdict;
      o.textContent = txt; copy(txt);
    };
    s.appendChild(sec); s.appendChild(t); s.appendChild(b);
  });

  tool('184) مقارنة نص غلاف A/B', function (s) {
    var a = el('input'); a.placeholder = 'نص الغلاف الأول';
    var bIn = el('input'); bIn.placeholder = 'نص الغلاف التاني';
    var b = el('button', 'ta22btn primary', 'قارن'); var o = out(s);
    b.onclick = function () {
      var r = L.coverAB(a.value, bIn.value);
      o.textContent = 'الأول [' + r.a.score + '/10]: ' + r.a.notes.join(' | ') + '\nالتاني [' + r.b.score + '/10]: ' + r.b.notes.join(' | ') + '\n🏆 ' + r.winner;
      if (r.best) copy(r.best);
    };
    s.appendChild(a); s.appendChild(bIn); s.appendChild(b);
  });

  tool('185) مدقّق سؤال التعليق في الوصف', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق وصف الفيديو كله'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'دقّق'); var o = out(s);
    b.onclick = function () {
      var r = L.descQuestion(t.value);
      o.textContent = r.ok ? ('[' + r.score + '/10] أسئلة: ' + r.questions + '\n' + r.notes.map(function (n) { return '• ' + n; }).join('\n')) : 'الوصف فاضي.';
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('188) مقياس حمل القراءة لنص صفحة', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص الصفحة'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'قيّم'); var o = out(s);
    b.onclick = function () {
      var r = L.readingLoad(t.value);
      o.textContent = r.ok ? ('كلمات: ' + r.words + ' | جمل: ' + r.sentences + '\nقراءة كاملة: ~' + r.minutes + ' دقيقة | تصفح سريع: ~' + r.skimMinutes + ' دقيقة\n' + r.verdict) : 'النص فاضي.';
    };
    s.appendChild(t); s.appendChild(b);
  });

  // 186) Undo last sent: capture composer text at send-click (capture phase,
  // before the app clears it), show a restore pill for 20s.
  var lastSent = '';
  function showUndo() {
    var old = document.getElementById('ta29undo'); if (old) old.remove();
    var st = L.undoState(lastSent, '');
    if (!st.canUndo) return;
    var b = el('button', 'ta22btn', st.label);
    b.id = 'ta29undo';
    b.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:70;box-shadow:0 8px 24px rgba(0,0,0,.5)';
    b.onclick = function () {
      var inp = document.getElementById('input');
      if (inp) { inp.value = st.restored; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.focus(); }
      b.remove();
    };
    document.body.appendChild(b);
    setTimeout(function () { if (b.parentNode) b.remove(); }, 20000);
  }
  document.addEventListener('click', function (e) {
    var send = document.getElementById('send');
    if (send && (e.target === send || send.contains(e.target))) {
      var inp = document.getElementById('input');
      if (inp && inp.value.trim()) { lastSent = inp.value; setTimeout(showUndo, 300); }
    }
  }, true);

  // 187) Slow-connection lite suggestion (once per session).
  function liteCheck() {
    try {
      if (sessionStorage.getItem('ta29lite')) return;
      var adv = L.liteAdvice(navigator.connection || null);
      if (!adv.suggest) return;
      sessionStorage.setItem('ta29lite', '1');
      var bar = el('div');
      bar.style.cssText = 'position:fixed;left:12px;right:12px;bottom:150px;z-index:70;background:var(--panel,#12182b);border:1px solid var(--line,#2a3352);border-radius:14px;padding:10px 12px;font-size:13px;display:flex;gap:8px;align-items:center;box-shadow:0 10px 30px rgba(0,0,0,.5)';
      bar.appendChild(el('span', null, '📶 ' + adv.reason + ' — فعّل الوضع الخفيف؟'));
      var yes = el('button', 'ta22btn primary', 'فعّله');
      yes.onclick = function () {
        try { localStorage.setItem('zx_lite', '1'); } catch (e) {}
        var st = el('style'); st.textContent = '*{animation:none!important;transition:none!important;box-shadow:none!important}';
        document.head.appendChild(st); bar.remove();
      };
      var no = el('button', 'ta22btn', 'لأ'); no.onclick = function () { bar.remove(); };
      bar.appendChild(yes); bar.appendChild(no);
      document.body.appendChild(bar);
      setTimeout(function () { if (bar.parentNode) bar.remove(); }, 15000);
    } catch (e) {}
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta29drawerSec')) return;
    var sec = el('div'); sec.id = 'ta29drawerSec';
    sec.appendChild(el('strong', null, '🧪 أدوات 182–188'));
    var b = el('button', 'ta22btn', '🧪 إجابة أولًا + ميزانية كلمات + غلاف A/B');
    b.onclick = function () { wrap.classList.add('open'); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); setTimeout(liteCheck, 2500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta29 = L;
})();
