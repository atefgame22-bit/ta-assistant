// ta-pro121-v1 — hourly 2026-12-19 Cairo: items 669-675
// 669 question mark audit (quality: مدقق علامات الاستفهام),
// 670 request batch plan (speed: مخطط تجميع طلبات الشبكة),
// 671 button type audit (browsing: مدقق نوع الأزرار في النماذج),
// 672 character contrast audit (production: مدقق تباين الشخصية والخلفية),
// 673 effect timing audit (production: مدقق توقيت المؤثرات البصرية),
// 674 live details scan (interface: فحص عناصر التفاصيل حي),
// 675 E.164 audit (tools: مدقق أرقام الهواتف الدولية).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro121-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }

  // 669) علامات الاستفهام: سؤال بلا «؟» بيعدي على القارئ كأنه خبر، و«؟» بلا أداة استفهام بتلخبط
  var Q_STARTERS = { 'هل': 1, 'ما': 1, 'من': 1, 'أين': 1, 'اين': 1, 'متى': 1, 'متي': 1, 'كيف': 1, 'لماذا': 1, 'كم': 1, 'ماذا': 1, 'أي': 1, 'اي': 1 };
  L.questionMarkAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق النص — المدقق بيقيس علامات الاستفهام الناقصة واليتيمة'] };
    var sentences = [];
    var re = /([^.!؟?\n]+)([.!؟?])?/g, m;
    while ((m = re.exec(src)) !== null) {
      var content = m[1].trim();
      if (!content) continue;
      sentences.push({ text: content, term: m[2] || '' });
    }
    if (!sentences.length) return { ok: false, notes: ['مفيش جمل مفهومة في النص'] };
    var missing = [], orphan = [];
    sentences.forEach(function (s, i) {
      var first = s.text.split(/\s+/)[0].replace(/^[«"(\[]+|[»"),،؛:]+$/g, '');
      var startsQ = !!Q_STARTERS[first] || ((first.charAt(0) === 'و' || first.charAt(0) === 'ف') && !!Q_STARTERS[first.slice(1)]);
      var hasQ = s.term === '؟' || s.term === '?';
      if (startsQ && !hasQ) missing.push(i + 1);
      else if (hasQ && !startsQ) orphan.push(i + 1);
    });
    var score = clamp10(10 - Math.min(missing.length * 2, 6) - Math.min(orphan.length, 3));
    var notes = ['جمل: ' + sentences.length + ' — أسئلة بلا علامة استفهام: ' + missing.length + ' — علامات استفهام يتيمة: ' + orphan.length];
    missing.slice(0, 4).forEach(function (n) { notes.push('🚨 جملة ' + n + ': «' + sentences[n - 1].text + '» سؤال بلا «؟»'); });
    orphan.slice(0, 3).forEach(function (n) { notes.push('⚠️ جملة ' + n + ': «؟» بلا أداة استفهام في أولها'); });
    if (score >= 9) notes.push('✅ علامات الاستفهام سليمة — كل سؤال معلّم صح');
    notes.push('🔧 الجمل المصححة اتنسخت');
    var planParts = missing.map(function (n) { return 'جملة ' + n + ': ' + sentences[n - 1].text + '؟'; });
    orphan.forEach(function (n) { planParts.push('جملة ' + n + ': ضيف أداة استفهام في أولها أو بدّل «؟» بنقطة'); });
    var planText = planParts.length ? planParts.join('\n') : 'علامات الاستفهام سليمة — مفيش تصحيح مطلوب';
    return { ok: true, score: score, sentences: sentences.length, missing: missing.length, orphan: orphan.length, planText: planText, notes: notes };
  };

  // 670) تجميع الطلبات: طلبات شبكة ورا بعض بتجمع أزمنتها، ودفعة واحدة بتاخد أطول زمن بس
  L.requestBatchPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل طلب شبكة — الاسم | زمن الرحلة ms: جلب البيانات | 120'] };
    var reqs = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var ms = num(p[1]);
      if (ms === null || ms < 0) return;
      reqs.push({ name: p[0], ms: ms });
    });
    if (!reqs.length) return { ok: false, notes: ['محتاج طلب مفهوم على الأقل — جلب البيانات | 120'] };
    var total = reqs.reduce(function (a, r) { return a + r.ms; }, 0);
    var longest = Math.max.apply(null, reqs.map(function (r) { return r.ms; }));
    var saving = reqs.length > 1 ? total - longest : 0;
    var slow = reqs.filter(function (r) { return r.ms > 300; });
    var score = clamp10(10 - (reqs.length > 10 ? 2 : 0) - Math.min(slow.length, 3) - (saving > 1000 ? 1 : 0));
    var notes = ['طلبات: ' + reqs.length + ' — المجموع: ' + total + 'ms — الأطول: ' + longest + 'ms — التوفير بالتجميع: ' + saving + 'ms — بطيئة فوق 300ms: ' + slow.length];
    slow.slice(0, 4).forEach(function (r) { notes.push('⚠️ طلب بطيء: «' + r.name + '» ' + r.ms + 'ms — راجع سببه'); });
    if (reqs.length > 10) notes.push('⚠️ أكتر من 10 طلبات — كل طلب زيادة بيكلف رحلة كاملة');
    if (score >= 9) notes.push('✅ الطلبات خفيفة — مفيش بطء ولا تجزئة مكلفة');
    notes.push('🔧 خطة التجميع اتنسخت');
    var planParts = [];
    if (reqs.length > 1) planParts.push('ادمج ' + reqs.length + ' طلبات في دفعة واحدة: ' + total + 'ms ← ' + longest + 'ms (توفير ' + saving + 'ms)');
    else planParts.push('طلب واحد — التجميع مش هيوفر حاجة');
    slow.forEach(function (r) { planParts.push('طلب بطيء: ' + r.name + ' (' + r.ms + 'ms) — صغّر الرد أو خزّنه مؤقتًا'); });
    return { ok: true, score: score, requests: reqs.length, total: total, longest: longest, saving: saving, slow: slow.length, planText: planParts.join('\n'), notes: notes };
  };

  // 671) نوع الأزرار: زر داخل نموذج بلا type بيبقى submit وبيبعت النموذج بالغلط
  L.buttonTypeAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML — المدقق بيقيس أزرار النماذج بلا type'] };
    var buttons = 0, missing = 0, bad = 0, outsideOk = 0, fixes = [], depth = 0;
    var re = /<form\b[^>]*>|<\/form\s*>|<button\b([^>]*)>/gi, m;
    while ((m = re.exec(src)) !== null) {
      var tag = m[0].toLowerCase();
      if (tag.indexOf('</form') === 0) { if (depth > 0) depth--; continue; }
      if (tag.indexOf('<form') === 0) { depth++; continue; }
      buttons++;
      var attrs = m[1] || '';
      var tm = attrs.match(/type\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      if (!tm) {
        if (/type\s*=/i.test(attrs)) { bad++; fixes.push('زر ' + buttons + ': type فارغ — <button type="button"' + (attrs.replace(/type\s*=\s*/i, '').trim() ? ' ' + attrs.replace(/type\s*=\s*/i, '').trim() : '') + '>'); }
        else if (depth > 0) { missing++; fixes.push('زر ' + buttons + ' (داخل نموذج): <button type="button"' + (attrs.trim() ? ' ' + attrs.trim() : '') + '>'); }
        else outsideOk++;
      } else {
        var val = (tm[1] != null ? tm[1] : tm[2] != null ? tm[2] : tm[3]).toLowerCase();
        if (val !== 'submit' && val !== 'button' && val !== 'reset') {
          bad++;
          fixes.push('زر ' + buttons + ': type غلط «' + val + '» — <button ' + attrs.replace(/type\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i, 'type="button"').trim() + '>');
        }
      }
    }
    if (!buttons) return { ok: false, notes: ['مفيش أزرار في الـ HTML — المدقق مالقاش حاجة يفحصها'] };
    var score = clamp10(10 - Math.min(missing * 2, 6) - Math.min(bad * 2, 4));
    var notes = ['أزرار: ' + buttons + ' — داخل نماذج بلا type: ' + missing + ' — type غلط: ' + bad + ' — خارج نماذج بلا type (سليمة): ' + outsideOk];
    if (missing) notes.push('🚨 ' + missing + ' زر داخل نموذج بلا type — كلهم submit وبيبعتوا النموذج بالغلط');
    if (bad) notes.push('⚠️ ' + bad + ' زر بـ type غلط — القيم الصح: submit أو button أو reset');
    if (score >= 9) notes.push('✅ الأزرار سليمة — كل زر معلّم بنوعه الصح');
    notes.push('🔧 الوسوم المصححة اتنسخت');
    var planText = fixes.length ? fixes.join('\n') : 'الأزرار سليمة — مفيش تصحيح مطلوب';
    return { ok: true, score: score, buttons: buttons, missingType: missing, badType: bad, outsideOk: outsideOk, planText: planText, notes: notes };
  };

  // 672) تباين الشخصية: ملابس قريبة من لون الخلفية بتخلي الشخصية تدوب في المشهد
  function parseHex(s) {
    var h = String(s || '').trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(h)) h = h.split('').map(function (c) { return c + c; }).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function luminance(rgb) {
    var lin = rgb.map(function (c) { var v = c / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  }
  function contrastRatio(a, b) {
    var l1 = luminance(a), l2 = luminance(b);
    var hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }
  L.characterContrastAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | لون الملابس hex | لون الخلفية hex: مشهد1 | #000000 | #FFFFFF'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var cloth = parseHex(p[1]), bg = parseHex(p[2]);
      if (!cloth || !bg) return;
      rows.push({ scene: p[0], cloth: p[1], bg: p[2], bgRgb: bg, ratio: contrastRatio(cloth, bg) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — مشهد1 | #000000 | #FFFFFF'] };
    var blend = rows.filter(function (r) { return r.ratio < 2.5; });
    var weak = rows.filter(function (r) { return r.ratio >= 2.5 && r.ratio <= 3.5; });
    var minRatio = Math.min.apply(null, rows.map(function (r) { return r.ratio; }));
    var score = clamp10(10 - Math.min(blend.length * 3, 6) - Math.min(weak.length, 3));
    var notes = ['مشاهد: ' + rows.length + ' — ذائبة تحت 2.5: ' + blend.length + ' — ضعيفة 2.5–3.5: ' + weak.length + ' — أقل تباين: ' + r2(minRatio)];
    blend.slice(0, 4).forEach(function (r) { notes.push('🚨 «' + r.scene + '»: تباين ' + r2(r.ratio) + ' — الشخصية بتذوب في الخلفية'); });
    weak.slice(0, 3).forEach(function (r) { notes.push('⚠️ «' + r.scene + '»: تباين ' + r2(r.ratio) + ' — ضعيف، الشخصية باينة بصعوبة'); });
    if (score >= 9) notes.push('✅ التباين سليم — الشخصية منفصلة عن الخلفية في كل مشهد');
    notes.push('🔧 ألوان الملابس المقترحة اتنسخت');
    var planParts = blend.map(function (r) {
      var white = contrastRatio(parseHex('#FFFFFF'), r.bgRgb), dark = contrastRatio(parseHex('#111111'), r.bgRgb);
      var pick = white >= dark ? '#FFFFFF' : '#111111';
      return r.scene + ': بدّل الملابس إلى ' + pick + ' (تباين ' + r2(Math.max(white, dark)) + ' بدل ' + r2(r.ratio) + ')';
    });
    weak.forEach(function (r) { planParts.push(r.scene + ': ارفع التباين فوق 3.5 — غمّق الملابس أو افتح الخلفية'); });
    var planText = planParts.length ? planParts.join('\n') : 'التباين سليم — مفيش تعديل ألوان مطلوب';
    return { ok: true, score: score, scenes: rows.length, blend: blend.length, weak: weak.length, minRatio: r2(minRatio), planText: planText, notes: notes };
  };

  // 673) توقيت المؤثرات: مؤثر يسبق حدثه بيحرق المفاجأة، والمتأخر بيبان كأنه غلطة
  L.effectTimingAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مؤثر — المؤثر | لحظة الحدث ث | بدء المؤثر ث | نهاية المؤثر ث: فلاش | 5 | 5 | 6'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) return;
      var ev = num(p[1]), st = num(p[2]), en = num(p[3]);
      if (ev === null || st === null || en === null) return;
      rows.push({ name: p[0], event: ev, start: st, end: en, duration: r1(en - st) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مؤثر مفهوم على الأقل — فلاش | 5 | 5 | 6'] };
    var early = rows.filter(function (r) { return r.event - r.start > 0.2 + 1e-9; });
    var late = rows.filter(function (r) { return r.start - r.event > 0.5 + 1e-9; });
    var longFx = rows.filter(function (r) { return r.duration > 3 + 1e-9; });
    var score = clamp10(10 - Math.min(early.length * 3, 6) - Math.min(late.length * 2, 4) - Math.min(longFx.length, 2));
    var notes = ['مؤثرات: ' + rows.length + ' — تسبق الحدث: ' + early.length + ' — متأخرة: ' + late.length + ' — طويلة فوق 3ث: ' + longFx.length];
    early.slice(0, 3).forEach(function (r) { notes.push('🚨 «' + r.name + '» بيبدأ عند ' + r.start + ' ث قبل الحدث (' + r.event + ' ث) — بيحرق المفاجأة'); });
    late.slice(0, 3).forEach(function (r) { notes.push('⚠️ «' + r.name + '» بيبدأ عند ' + r.start + ' ث بعد الحدث (' + r.event + ' ث) — متأخر'); });
    if (longFx.length) notes.push('⚠️ مؤثر أطول من 3 ثواني — بيشد انتباه المشاهد بعيد عن القصة');
    if (score >= 9) notes.push('✅ التوقيتات سليمة — كل مؤثر على حدثه بالظبط');
    notes.push('🔧 التوقيتات المصححة اتنسخت');
    var planParts = rows.filter(function (r) { return r.event - r.start > 0.2 + 1e-9 || r.start - r.event > 0.5 + 1e-9 || r.duration > 3 + 1e-9; })
      .map(function (r) { return r.name + ': البدء ' + r.event + ' ث — النهاية ' + r1(r.event + Math.min(r.duration, 3)) + ' ث'; });
    var planText = planParts.length ? planParts.join('\n') : 'التوقيتات سليمة — مفيش تصحيح مطلوب';
    return { ok: true, score: score, effects: rows.length, early: early.length, late: late.length, longFx: longFx.length, planText: planText, notes: notes };
  };

  // 674) عناصر التفاصيل: details بلا summary بتظهر للمستخدم بلا عنوان يضغط عليه
  L.liveDetailsScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على عناصر details في الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش عناصر details في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var noSummary = samples.filter(function (s) { return !s.hasSummary; });
    var emptySummary = samples.filter(function (s) { return s.hasSummary && !String(s.summaryText || '').trim(); });
    var problems = [];
    noSummary.forEach(function (s) { problems.push(s.id + ': details بلا summary — ضيف عنوانًا يضغط عليه المستخدم'); });
    emptySummary.forEach(function (s) { problems.push(s.id + ': summary فارغ النص — اكتب عنوانًا واضحًا'); });
    var score = clamp10(10 - Math.min(noSummary.length * 3, 6) - Math.min(emptySummary.length * 2, 4));
    var notes = ['عناصر details: ' + samples.length + ' — بلا summary: ' + noSummary.length + ' — summary فارغ: ' + emptySummary.length];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ التفاصيل سليمة — كل عنصر له عنوان واضح');
    notes.push('🔧 قائمة إصلاح التفاصيل اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'التفاصيل سليمة — كل عنصر له summary واضح';
    return { ok: true, score: score, total: samples.length, noSummary: noSummary.length, emptySummary: emptySummary.length, planText: planText, notes: notes };
  };

  // 675) أرقام E.164: رقم دولي بصيغة صارمة (+ ثم 7–15 رقمًا) بيعدي على أي نظام اتصال
  L.e164Audit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل رقم هاتف دولي — مثال: +201001234567'] };
    var tokens = src.split(/[\n,،;؛]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج رقم هاتف واحد على الأقل — +201001234567'] };
    var valid = 0, invalid = 0, spaced = 0, dupes = 0, bad = [], cleaned = [], seen = {};
    tokens.forEach(function (tk) {
      var d = digits(tk);
      var norm = d.replace(/[\s\-()]/g, '');
      var hasSep = /[\s\-()]/.test(d);
      if (!/^\+[1-9]\d{6,14}$/.test(norm)) { invalid++; bad.push('«' + tk + '»: مش بصيغة E.164 — + ثم 7–15 رقمًا وأول رقم مش صفر'); return; }
      if (seen[norm]) { dupes++; bad.push('«' + tk + '»: مكرر بعد التطبيع (' + norm + ')'); }
      seen[norm] = true;
      if (hasSep) { spaced++; cleaned.push(tk + ' ← ' + norm); }
      else valid++;
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(spaced, 2) - Math.min(dupes * 2, 4));
    var notes = ['أرقام: ' + tokens.length + ' — صالحة: ' + valid + ' — غير صالحة: ' + invalid + ' — بمسافات/شرطات: ' + spaced + ' — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (spaced) notes.push('⚠️ أرقام بمسافات أو شرطات — الصيغة الصارمة بلا فواصل، بس قابلة للتنظيف');
    if (score >= 9) notes.push('✅ الأرقام سليمة — كلها بصيغة E.164 الصارمة');
    notes.push('🔧 النسخ المنظفة اتنسخت');
    var planParts = cleaned.map(function (c) { return 'النسخة المنظفة: ' + c; });
    if (dupes) planParts.push('أرقام مكررة بعد التطبيع — احذف التكرار');
    if (invalid) planParts.push('أرقام غير صالحة — ضيف + وكود الدولة وشيل الصفر الأول');
    var planText = planParts.length ? planParts.join('\n') : 'كل الأرقام بصيغة E.164 سليمة';
    return { ok: true, score: score, total: tokens.length, valid: valid, invalid: invalid, spaced: spaced, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta121panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 669–675'); h.style.flex = '1';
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

  tool('669) مدقق علامات الاستفهام (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nهل ذهبت إلى السوق. ذهب الولد.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق علامات الاستفهام'); var o = out(s);
    b.onclick = function () { var r = L.questionMarkAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الجمل المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('670) مخطط تجميع طلبات الشبكة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل طلب — الاسم | زمن الرحلة ms:\nجلب البيانات | 120\nجلب الصور | 400'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط التجميع'); var o = out(s);
    b.onclick = function () { var r = L.requestBatchPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التجميع اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('671) مدقق نوع الأزرار في النماذج (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق HTML:\n<form><button>إرسال</button></form>'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الأزرار'); var o = out(s);
    b.onclick = function () { var r = L.buttonTypeAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الوسوم المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('672) مدقق تباين الشخصية والخلفية (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الملابس | الخلفية:\nمشهد1 | #000000 | #FFFFFF'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التباين'); var o = out(s);
    b.onclick = function () { var r = L.characterContrastAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'ألوان الملابس المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('673) مدقق توقيت المؤثرات البصرية (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مؤثر — المؤثر | الحدث | البدء | النهاية:\nفلاش | 5 | 4 | 6'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التوقيت'); var o = out(s);
    b.onclick = function () { var r = L.effectTimingAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'التوقيتات المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('674) فحص عناصر التفاصيل على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص التفاصيل'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta121drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var items = document.querySelectorAll('details');
      for (var i = 0; i < items.length && samples.length < 40; i++) {
        var dEl = items[i];
        if (skip(dEl)) continue;
        var summary = null;
        for (var j = 0; j < dEl.children.length; j++) { if (dEl.children[j].tagName === 'SUMMARY') { summary = dEl.children[j]; break; } }
        samples.push({ id: dEl.id || ('details-' + (i + 1)), hasSummary: !!summary, summaryText: summary ? summary.textContent : '' });
      }
      var r = L.liveDetailsScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح التفاصيل اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('675) مدقق أرقام الهواتف الدولية E.164 (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رقم هاتف دولي:\n+201001234567'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الأرقام'); var o = out(s);
    b.onclick = function () { var r = L.e164Audit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'النسخ المنظفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta121drawerSec')) return;
    var sec = el('div'); sec.id = 'ta121drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 669–675');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta121drawerSec')) clearInterval(iv); }, 500);
})();
