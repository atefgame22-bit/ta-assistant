// ta-pro117-v1 — hourly 2026-12-19 Cairo: items 641-647
// 641 passive voice audit (quality: مدقق المبني للمجهول),
// 642 interaction load plan (speed: مخطط تحميل الوحدات عند التفاعل),
// 643 share link audit (browsing: مدقق أزرار المشاركة),
// 644 shot scale balance audit (production: مدقق توزيع اللقطات القريبة والواسعة),
// 645 end logo timing audit (production: مدقق توقيت ظهور الشعار الختامي),
// 646 live truncated text scan (interface: فحص النصوص المقصوصة حي),
// 647 IMEI audit (tools: مدقق أرقام IMEI).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro117-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 641) المبني للمجهول: «تم إرسال الرسالة» بيخبي مين عمل الفعل وبيضعف النص
  var PASSIVE_MARKERS = ['تم ', 'يُقال', 'قيل', 'يُعتبر', 'يُعد', 'يُستخدم', 'تُستخدم', 'استُخدم', 'أُعلن', 'نُشر', 'أُرسل', 'كُتب', 'ذُكر', 'عُرف', 'يُذكر', 'تُعتبر', 'يُلاحظ', 'أُطلق', 'يُطلق'];
  L.passiveVoiceAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق النص — المدقق بيقيس نسبة الجمل المبنية للمجهول'] };
    var sentences = src.split(/[.!؟\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!sentences.length) return { ok: false, notes: ['مفيش جمل مفهومة في النص'] };
    var passive = [], active = 0;
    sentences.forEach(function (s, i) {
      var isPassive = PASSIVE_MARKERS.some(function (m) { return s.indexOf(m) >= 0; });
      if (isPassive) passive.push(i + 1); else active++;
    });
    var ratio = passive.length / sentences.length;
    var pct = Math.round(ratio * 100);
    var score = clamp10(10 - (ratio > 0.5 ? 5 : ratio > 0.3 ? 3 : ratio > 0.15 ? 1 : 0));
    var notes = ['جمل: ' + sentences.length + ' — مبنية للمجهول: ' + passive.length + ' (' + pct + '%) — معلومة: ' + active];
    if (ratio > 0.3) notes.push('🚨 أكتر من 30% من الجمل مبنية للمجهول — الفاعل مختفي والنص بيضعف');
    else if (passive.length) notes.push('⚠️ جمل مبنية للمجهول: ' + passive.join('، ') + ' — سمِّ الفاعل لو معروف');
    if (score >= 9) notes.push('✅ الأفعال معلومة — كل جملة فاعلها واضح');
    notes.push('🔧 قائمة الجمل المجهولة اتنسخت');
    var planText = passive.length ? passive.map(function (n) { return 'جملة ' + n + ': حوّلها لفاعل واضح (مين عمل الفعل؟)'; }).join('\n') : 'مفيش جمل مبنية للمجهول';
    return { ok: true, score: score, sentences: sentences.length, passive: passive.length, passivePct: pct, planText: planText, notes: notes };
  };

  // 642) التحميل عند التفاعل: وحدة بتتفتح مرة كل عشر جلسات ما تستاهلش تتحمل مع كل فتح
  L.interactionLoadPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل وحدة — الوحدة | الحجم KB | مرات الاستخدام بالجلسة | عند التفاعل بس؟: محرر | 120 | 0.2 | أيوه'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) return;
      var size = num(p[1]), uses = num(p[2]);
      if (size === null || uses === null || size < 0 || uses < 0) return;
      var onInteraction = /أيوه|ايوه|نعم|yes/i.test(p[3]);
      rows.push({ name: p[0], size: size, uses: uses, onInteraction: onInteraction });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج وحدة مفهومة على الأقل — محرر | 120 | 0.2 | أيوه'] };
    var deferrable = rows.filter(function (r) { return r.onInteraction && r.uses < 1; });
    var heavyAlways = rows.filter(function (r) { return !r.onInteraction && r.size >= 100; });
    var savingKb = deferrable.reduce(function (a, r) { return a + r.size; }, 0);
    var score = clamp10(10 - Math.min(deferrable.length * 2, 6) - Math.min(heavyAlways.length, 2));
    var notes = ['وحدات: ' + rows.length + ' — قابلة للتحميل عند التفاعل: ' + deferrable.length + ' (توفير ' + savingKb + ' KB) — ثقيلة دائمة التحميل: ' + heavyAlways.length];
    deferrable.slice(0, 4).forEach(function (r) { notes.push('🚨 «' + r.name + '» ' + r.size + ' KB بتتستخدم ' + r.uses + ' مرة بالجلسة — حمّلها عند أول تفاعل'); });
    if (heavyAlways.length) notes.push('⚠️ وحدات ثقيلة بتتحمل دائمًا — قسّمها أو خففها');
    if (score >= 9) notes.push('✅ التحميل متوازن — الثقيل النادر مش بيبطأ الفتح');
    notes.push('🔧 خطة التحميل عند التفاعل اتنسخت');
    var planParts = deferrable.map(function (r) { return r.name + ': حمّلها عند أول تفاعل — توفير ' + r.size + ' KB من زمن الفتح'; });
    heavyAlways.forEach(function (r) { planParts.push(r.name + ': ' + r.size + ' KB دائمة — قسّمها لأجزاء أصغر'); });
    var planText = planParts.length ? planParts.join('\n') : 'التحميل متوازن — مفيش وحدات نادرة ثقيلة';
    return { ok: true, score: score, units: rows.length, deferrable: deferrable.length, heavyAlways: heavyAlways.length, savingKb: savingKb, planText: planText, notes: notes };
  };

  // 643) أزرار المشاركة: نص طويل أو رابط غير مرمّز بيكسر المشاركة على المنصة
  L.shareLinkAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشاركة — المنصة | النص المعد | الرابط: X | اقرأ القصة | https://example.com/s'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      rows.push({ platform: p[0], text: p[1], link: p[2] });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشاركة مفهومة على الأقل — X | اقرأ القصة | https://example.com/s'] };
    var emptyText = 0, longText = 0, unencoded = 0, missingLink = 0, seen = {}, dupes = 0, fixes = [];
    rows.forEach(function (r) {
      if (!r.text) { emptyText++; fixes.push(r.platform + ': ضيف نصًا معدًا للمشاركة'); }
      if (r.text.length > 280) { longText++; fixes.push(r.platform + ': النص ' + r.text.length + ' حرف — اختصره تحت 280'); }
      if (!/^https?:\/\//i.test(r.link)) { missingLink++; fixes.push(r.platform + ': الرابط مش كامل — استخدم رابطًا مطلقًا'); }
      else if (/[^\x00-\x7F]/.test(r.link) || /\s/.test(r.link)) { unencoded++; fixes.push(r.platform + ': رمّز الرابط (encodeURIComponent) قبل المشاركة'); }
      var key = r.platform.toLowerCase();
      if (seen[key]) dupes++;
      seen[key] = true;
    });
    var score = clamp10(10 - Math.min(emptyText * 2, 4) - Math.min(longText * 2, 4) - Math.min(unencoded * 2, 4) - Math.min(missingLink * 2, 4) - Math.min(dupes, 2));
    var notes = ['مشاركات: ' + rows.length + ' — بلا نص: ' + emptyText + ' — نص طويل فوق 280: ' + longText + ' — رابط غير مرمّز: ' + unencoded + ' — رابط ناقص: ' + missingLink + ' — منصة مكررة: ' + dupes];
    if (emptyText) notes.push('🚨 مشاركة بلا نص معد — المستخدم هيشارك رابطًا عاريًا');
    if (longText) notes.push('🚨 نص فوق 280 حرف هيتقطع على المنصة');
    if (unencoded) notes.push('⚠️ رابط فيه حروف غير مرمّزة — المشاركة ممكن تتكسر');
    if (score >= 9) notes.push('✅ المشاركات جاهزة — نصوص قصيرة وروابط مرمّزة');
    notes.push('🔧 إصلاحات المشاركة اتنسخت');
    var planText = fixes.length ? fixes.join('\n') : 'كل المشاركات جاهزة';
    return { ok: true, score: score, shares: rows.length, emptyText: emptyText, longText: longText, unencoded: unencoded, missingLink: missingLink, dupes: dupes, planText: planText, notes: notes };
  };

  // 644) اللقطات القريبة والواسعة: كله قريب بيخنق، وبلا واسعة المشاهد ما يعرفش هو فين
  L.shotScaleBalance = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | قريبة/متوسطة/واسعة: 1 | واسعة'] };
    var shots = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2) return;
      var v = p.slice(1).join(' ');
      if (/قريبة/.test(v)) shots.push('قريبة'); else if (/واسعة/.test(v)) shots.push('واسعة'); else if (/متوسطة/.test(v)) shots.push('متوسطة');
    });
    if (!shots.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — 1 | واسعة'] };
    var close = shots.filter(function (s) { return s === 'قريبة'; }).length;
    var wide = shots.filter(function (s) { return s === 'واسعة'; }).length;
    var closePct = Math.round(close / shots.length * 100);
    var closeRuns = 0, runLen = 0;
    shots.forEach(function (s) {
      if (s === 'قريبة') { runLen++; if (runLen === 4) closeRuns++; } else runLen = 0;
    });
    var score = clamp10(10 - (closePct >= 80 && shots.length >= 5 ? 3 : 0) - Math.min(closeRuns * 2, 4) - (wide === 0 && shots.length >= 4 ? 2 : 0));
    var notes = ['مشاهد: ' + shots.length + ' — قريبة: ' + close + ' (' + closePct + '%) — واسعة: ' + wide + ' — تتابعات قريبة طويلة: ' + closeRuns];
    if (closePct >= 80 && shots.length >= 5) notes.push('🚨 القريبة مهيمنة فوق 80% — المشاهد مخنوق في الوشوش');
    if (wide === 0 && shots.length >= 4) notes.push('⚠️ مفيش لقطة واسعة خالص — المشاهد ما يعرفش المكان');
    if (closeRuns) notes.push('⚠️ تتابع 4 لقطات قريبة فأكثر — اكسره بواسعة أو متوسطة');
    if (score >= 9) notes.push('✅ التوزيع متوازن — قريب للانفعال وواسع للمكان');
    notes.push('🔧 خطة التوزيع اتنسخت');
    var planParts = [];
    if (wide === 0 && shots.length >= 4) planParts.push('ضيف لقطة واسعة تأسيسية في الافتتاح');
    if (closeRuns) planParts.push('اكسر تتابعات القريبة بلقطة متوسطة أو واسعة');
    if (closePct >= 80 && shots.length >= 5) planParts.push('قلّل القريبة تحت 80% — حوّل بعضها لمتوسطة');
    var planText = planParts.length ? planParts.join('\n') : 'التوزيع متوازن — قريبة وواسعة ومتوسطة متنوعة';
    return { ok: true, score: score, scenes: shots.length, close: close, wide: wide, closePct: closePct, closeRuns: closeRuns, planText: planText, notes: notes };
  };

  // 645) الشعار الختامي: ظهور بدري بيزحم النهاية، وقعود قصير ما بيتلحقش
  L.endLogoTiming = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر واحد — مدة الشورت ث | ظهور الشعار من ث | إلى ث: 60 | 57 | 60 (أو الشعار: لا)'] };
    var ln = ls[0];
    var p = ln.split('|').map(function (x) { return x.trim(); });
    if (p.length < 2) return { ok: false, notes: ['محتاج مدة الشورت وموعد الشعار — 60 | 57 | 60'] };
    var duration = num(p[0]);
    if (duration === null || duration <= 0) return { ok: false, notes: ['مدة الشورت مش مفهومة — 60 | 57 | 60'] };
    var absent = /^(لا|-|—|none)$/i.test(p[1]);
    if (absent) {
      return { ok: true, score: 6, duration: duration, absent: true, dwell: 0, early: false, shortDwell: false, planText: 'ضيف شعارًا ختاميًا يظهر في آخر 3 ثوانٍ ويقعد ثانيتين على الأقل', notes: ['مدة الشورت: ' + duration + ' ث — الشعار الختامي غايب', '⚠️ بلا شعار ختامي المشاهد بينسى اسم القناة', '🔧 خطة الشعار اتنسخت'] };
    }
    var start = num(p[1]), end = p.length >= 3 ? num(p[2]) : duration;
    if (start === null || end === null) return { ok: false, notes: ['موعد الشعار مش مفهوم — 60 | 57 | 60'] };
    var dwell = r1(end - start);
    var early = start < duration - 3;
    var shortDwell = dwell < 1.5;
    var beyondEnd = end > duration;
    var score = clamp10(10 - (early ? 3 : 0) - (shortDwell ? 3 : 0) - (beyondEnd ? 3 : 0));
    var notes = ['مدة الشورت: ' + duration + ' ث — الشعار من ' + start + ' إلى ' + end + ' ث (قعود ' + dwell + ' ث)'];
    if (early) notes.push('🚨 الشعار بيظهر قبل آخر 3 ثوانٍ — بيزحم ذروة النهاية');
    if (shortDwell) notes.push('🚨 قعود الشعار أقل من 1.5 ثانية — ما بيتلحقش يتقرأ');
    if (beyondEnd) notes.push('🚨 الشعار بينتهي بعد نهاية الشورت — مستحيل');
    if (score >= 9) notes.push('✅ توقيت الشعار سليم — بيظهر في الآخر وبيقعد كفاية');
    notes.push('🔧 توقيت الشعار المصحح اتنسخ');
    var planText = 'الشعار: من ' + (duration - 3) + ' إلى ' + duration + ' ثانية (آخر 3 ثوانٍ، قعود 3 ثوانٍ)';
    return { ok: true, score: score, duration: duration, absent: false, start: start, end: end, dwell: dwell, early: early, shortDwell: shortDwell, beyondEnd: beyondEnd, planText: planText, notes: notes };
  };

  // 646) النصوص المقصوصة: نص مقصوص بلا title بيضيع معناه على المستخدم
  L.liveTruncatedScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على عناصر الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش عناصر نصية في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var truncated = 0, bad = 0, problems = [];
    samples.forEach(function (s) {
      var isTrunc = s.scrollWidth > s.clientWidth + 1 && s.overflowHidden;
      if (!isTrunc) return;
      truncated++;
      if (!s.hasTitle) { bad++; problems.push(s.id + ': نص مقصوص بلا title — المعنى الكامل ضايع'); }
    });
    var score = clamp10(10 - Math.min(bad * 2, 6));
    var notes = ['عناصر مفحوصة: ' + samples.length + ' — مقصوصة: ' + truncated + ' — مقصوصة بلا title: ' + bad];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ النصوص سليمة — المقصوص له title بيكمل معناه');
    notes.push('🔧 قائمة إصلاح القص اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'كل النصوص سليمة';
    return { ok: true, score: score, total: samples.length, truncated: truncated, bad: bad, planText: planText, notes: notes };
  };

  // 647) أرقام IMEI: 15 رقمًا بمجموع Luhn — رقم غلط بيوقع تسجيل الجهاز
  function luhnOk(digitsStr) {
    var sum = 0;
    for (var i = 0; i < digitsStr.length; i++) {
      var d = parseInt(digitsStr[digitsStr.length - 1 - i], 10);
      if (i % 2 === 1) { d = d * 2; if (d > 9) d -= 9; }
      sum += d;
    }
    return sum % 10 === 0;
  }
  L.imeiAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل رقم IMEI — مثال: 490154203237518'] };
    var tokens = src.split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج رقم IMEI واحد على الأقل — 490154203237518'] };
    var valid = 0, invalid = 0, dupes = 0, bad = [], seen = {}, cleaned = [];
    tokens.forEach(function (tk) {
      var d = digits(tk).replace(/[\s\-]/g, '');
      if (!/^\d+$/.test(d) || d.length !== 15) { invalid++; bad.push('«' + tk + '»: لازم 15 رقمًا بالظبط'); return; }
      if (!luhnOk(d)) { invalid++; bad.push('«' + tk + '»: مجموع Luhn غلط — رقم مرقّم غلط'); return; }
      valid++;
      if (cleaned.indexOf(d) < 0) cleaned.push(d);
      if (seen[d]) { dupes++; bad.push('«' + tk + '»: مكرر'); }
      seen[d] = true;
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(dupes, 2));
    var notes = ['أرقام: ' + tokens.length + ' — صالحة: ' + valid + ' — غير صالحة: ' + invalid + ' — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ الأرقام سليمة — 15 رقمًا بمجموع صحيح');
    var planText = cleaned.join('\n');
    if (planText) notes.push('🔧 الأرقام الصالحة اتنسخت');
    return { ok: true, score: score, total: tokens.length, valid: valid, invalid: invalid, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta117panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 641–647'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { closePanel(); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) closePanel(); });
  document.body.appendChild(wrap);

  var openerEl = null;
  function openPanel() { openerEl = document.activeElement || null; wrap.classList.add('open'); var first = wrap.querySelector('textarea, input, button'); if (first) setTimeout(function () { try { first.focus(); } catch (e) {} }, 60); }
  function closePanel() { wrap.classList.remove('open'); if (openerEl && document.contains(openerEl)) { try { openerEl.focus(); } catch (e) {} } openerEl = null; }
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !wrap.classList.contains('open')) return; var openPanels = document.querySelectorAll('.ta22panel.open'); if (openPanels.length && openPanels[openPanels.length - 1] !== wrap) return; closePanel(); });

  function tool(title, build) { var s = el('div'); s.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:12px 0'; s.appendChild(el('h4', null, title)); body.appendChild(s); build(s); }
  function out(s) { var o = el('div'); o.style.cssText = 'white-space:pre-wrap;font-size:13.5px;line-height:1.7;margin-top:8px'; s.appendChild(o); return o; }
  function scored(o, r) { if (!r) return; var head2 = r.ok && r.score != null ? 'التقييم: ' + r.score + '/10\n' : ''; o.textContent = head2 + (r.notes || []).map(function (n) { return '• ' + n; }).join('\n'); }

  tool('641) مدقق المبني للمجهول (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nتم إرسال الرسالة. كتب أحمد المقال.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق المبني للمجهول'); var o = out(s);
    b.onclick = function () { var r = L.passiveVoiceAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة الجمل المجهولة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('642) مخطط تحميل الوحدات عند التفاعل (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل وحدة — الوحدة | KB | استخدام/جلسة | عند التفاعل؟:\nمحرر | 120 | 0.2 | أيوه'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب تحميل التفاعل'); var o = out(s);
    b.onclick = function () { var r = L.interactionLoadPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التحميل عند التفاعل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('643) مدقق أزرار المشاركة (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشاركة — المنصة | النص | الرابط:\nX | اقرأ القصة | https://example.com/s'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق المشاركة'); var o = out(s);
    b.onclick = function () { var r = L.shareLinkAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'إصلاحات المشاركة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('644) مدقق توزيع اللقطات القريبة والواسعة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | قريبة/متوسطة/واسعة:\n1 | واسعة\n2 | قريبة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق توزيع اللقطات'); var o = out(s);
    b.onclick = function () { var r = L.shotScaleBalance(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التوزيع اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('645) مدقق توقيت ظهور الشعار الختامي (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'مدة الشورت | الشعار من | إلى:\n60 | 57 | 60'; t.style.minHeight = '60px';
    var b = el('button', 'ta22btn primary', 'دقق توقيت الشعار'); var o = out(s);
    b.onclick = function () { var r = L.endLogoTiming(t.value); scored(o, r); if (r.ok) copy(r.planText, 'توقيت الشعار المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('646) فحص النصوص المقصوصة على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص النصوص المقصوصة'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta117drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var els = document.querySelectorAll('p, div, span, h1, h2, h3, h4, button, a, li, td');
      for (var i = 0; i < els.length && samples.length < 60; i++) {
        var e = els[i];
        if (skip(e)) continue;
        var cs = window.getComputedStyle(e);
        var overflowHidden = cs.overflow === 'hidden' || cs.overflowX === 'hidden' || cs.textOverflow === 'ellipsis';
        samples.push({ id: e.id || (e.tagName.toLowerCase() + '-' + (i + 1)), scrollWidth: e.scrollWidth || 0, clientWidth: e.clientWidth || 0, overflowHidden: overflowHidden, hasTitle: !!e.getAttribute('title') });
      }
      var r = L.liveTruncatedScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح القص اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('647) مدقق أرقام IMEI (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رقم IMEI:\n490154203237518'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق IMEI'); var o = out(s);
    b.onclick = function () { var r = L.imeiAudit(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'الأرقام الصالحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta117drawerSec')) return;
    var sec = el('div'); sec.id = 'ta117drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 641–647');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta117drawerSec')) clearInterval(iv); }, 500);
})();
