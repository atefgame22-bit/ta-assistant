// ta-pro120-v1 — hourly 2026-12-19 Cairo: items 662-668
// 662 double negation audit (quality: مدقق النفي المزدوج),
// 663 JSON payload plan (speed: مخطط ضغط بيانات JSON),
// 664 print style audit (browsing: مدقق أنماط الطباعة),
// 665 lower third audit (production: مدقق تسلسل ظهور الأسماء),
// 666 motion cut audit (production: مدقق القطع على الحركة),
// 667 live nav current scan (interface: فحص حالة التنقل الحالية حي),
// 668 invoice number audit (tools: مدقق أرقام الفواتير والطلبات).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro120-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 662) النفي المزدوج: «مش هروح لا» نفيان في جملة بيلخبطوا المعنى، ونص كله نفي بيبان سلبي
  var NEG_TOKENS = { 'مش': 1, 'لا': 1, 'لم': 1, 'لن': 1, 'غير': 1, 'بدون': 1, 'أبدا': 1, 'أبدًا': 1, 'مو': 1, 'مب': 1, 'ليس': 1, 'ليست': 1 };
  L.doubleNegationAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق النص — المدقق بيقيس النفي المزدوج وكثافة النفي'] };
    var sentences = src.split(/[.!؟\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!sentences.length) return { ok: false, notes: ['مفيش جمل مفهومة في النص'] };
    var doubleNeg = [], negSentences = 0;
    sentences.forEach(function (s, i) {
      var toks = s.split(/\s+/).map(function (w) { return w.replace(/[.,!?؟،؛:«»"()]/g, ''); }).filter(Boolean);
      var negs = toks.filter(function (w) { return NEG_TOKENS[w]; }).length;
      if (negs >= 1) negSentences++;
      if (negs >= 2) doubleNeg.push(i + 1);
    });
    var ratio = negSentences / sentences.length;
    var ratioHigh = ratio > 0.5 && sentences.length >= 4;
    var score = clamp10(10 - Math.min(doubleNeg.length * 2, 6) - (ratioHigh ? 2 : 0));
    var notes = ['جمل: ' + sentences.length + ' — نفي مزدوج: ' + doubleNeg.length + ' — جمل منفية: ' + negSentences + ' (' + Math.round(ratio * 100) + '%)'];
    if (doubleNeg.length) notes.push('🚨 نفي مزدوج في جمل: ' + doubleNeg.join('، ') + ' — نفيان بيلخبطوا المعنى');
    if (ratioHigh) notes.push('⚠️ أكتر من نص الجمل منفية — النص بيبان سلبي، اقلب بعضها لإثبات');
    if (score >= 9) notes.push('✅ النفي متوازن — واضح ومش ملخبط');
    notes.push('🔧 قائمة الجمل الملتبسة اتنسخت');
    var planText = doubleNeg.length ? doubleNeg.map(function (n) { return 'جملة ' + n + ': شيل نفيًا واحدًا وسيب المعنى واضح'; }).join('\n') : 'مفيش نفي مزدوج — المعاني واضحة';
    return { ok: true, score: score, sentences: sentences.length, doubleNeg: doubleNeg.length, negSentences: negSentences, ratioHigh: ratioHigh, planText: planText, notes: notes };
  };

  // 663) ضغط JSON: مفاتيح طويلة مكررة وحقول فارغة بتضخم كل رد من الخادم
  L.jsonPayloadPlan = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق JSON — المدقق بيقيس المفاتيح الطويلة والحقول الفارغة'] };
    var data;
    try { data = JSON.parse(src); } catch (e) { return { ok: false, notes: ['JSON مش صالح — صلّح الصيغة الأول وبعدين قيس الضغط'] }; }
    var keyCounts = {}, emptyFields = [], totalKeys = 0;
    function walk(v, path) {
      if (Array.isArray(v)) { v.forEach(function (item, i) { walk(item, path + '[' + i + ']'); }); return; }
      if (v && typeof v === 'object') {
        Object.keys(v).forEach(function (k) {
          totalKeys++;
          keyCounts[k] = (keyCounts[k] || 0) + 1;
          var val = v[k];
          var isEmpty = val === null || val === '' || (Array.isArray(val) && val.length === 0) || (val && typeof val === 'object' && !Array.isArray(val) && Object.keys(val).length === 0);
          if (isEmpty) emptyFields.push(path ? path + '.' + k : k);
          walk(val, path ? path + '.' + k : k);
        });
      }
    }
    walk(data, '');
    var longKeys = Object.keys(keyCounts).filter(function (k) { return k.length > 12; });
    var savingChars = longKeys.reduce(function (a, k) { return a + (k.length - 2) * keyCounts[k]; }, 0) + emptyFields.length * 8;
    var bytes = src.length;
    var score = clamp10(10 - Math.min(emptyFields.length, 3) - Math.min(longKeys.length, 3) - (bytes > 5000 ? 2 : bytes > 2000 ? 1 : 0));
    var notes = ['حجم الرد: ' + bytes + ' حرف — مفاتيح: ' + totalKeys + ' — مفاتيح طويلة فوق 12: ' + longKeys.length + ' — حقول فارغة: ' + emptyFields.length + ' — توفير تقديري: ' + savingChars + ' حرف'];
    if (longKeys.length) notes.push('⚠️ مفاتيح طويلة مكررة: ' + longKeys.slice(0, 3).join('، ') + ' — اختصرها أو وحّدها');
    if (emptyFields.length) notes.push('⚠️ ' + emptyFields.length + ' حقل فارغ بيتبعت على الفاضي — احذفه من الرد');
    if (score >= 9) notes.push('✅ الرد مضغوط — مفاتيح قصيرة وبلا حقول فارغة');
    notes.push('🔧 خطة الضغط اتنسخت');
    var planParts = longKeys.map(function (k, i) { return k + ' → k' + (i + 1) + ' (بيتكرر ' + keyCounts[k] + ' مرة)'; });
    emptyFields.slice(0, 5).forEach(function (f) { planParts.push('احذف الحقل الفارغ: ' + f); });
    var planText = planParts.length ? planParts.join('\n') : 'الرد مضغوط — مفيش ضغط إضافي مطلوب';
    return { ok: true, score: score, bytes: bytes, totalKeys: totalKeys, longKeys: longKeys.length, emptyFields: emptyFields.length, savingChars: savingChars, planText: planText, notes: notes };
  };

  // 664) أنماط الطباعة: صفحة بتتطبع بخلفيات داكنة وبلا روابط ظاهرة بتضيع على الورق
  L.printStyleAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML أو CSS الصفحة — المدقق بيقيس أنماط الطباعة'] };
    var printIdx = src.search(/@media\s+print/i);
    var hasPrintLink = /media\s*=\s*["']print["']/i.test(src);
    var hasPrint = printIdx >= 0 || hasPrintLink;
    if (!hasPrint) {
      return { ok: true, score: 6, hasPrint: false, hasColor: false, hasLinkUrl: false, hasBreak: false, planText: '@media print { body { color: #000; background: #fff; } a[href]::after { content: " (" attr(href) ")"; } .card { break-inside: avoid; } }', notes: ['أنماط طباعة: غايبة خالص', '⚠️ الصفحة هتتطبع زي ما هي على الشاشة — خلفيات داكنة وروابط مخفية', '🔧 قالب طباعة جاهز اتنسخ'] };
    }
    var region = printIdx >= 0 ? src.slice(printIdx) : src;
    var hasColor = /color\s*:/i.test(region);
    var hasLinkUrl = /attr\(href\)/i.test(region);
    var hasBreak = /break-inside|page-break/i.test(region);
    var score = clamp10(10 - (hasColor ? 0 : 2) - (hasLinkUrl ? 0 : 2) - (hasBreak ? 0 : 1));
    var notes = ['أنماط طباعة: موجودة — ألوان مضبوطة للورق: ' + (hasColor ? 'أيوه' : 'لا') + ' — روابط ظاهرة بعناوينها: ' + (hasLinkUrl ? 'أيوه' : 'لا') + ' — تحكم في كسر الصفحات: ' + (hasBreak ? 'أيوه' : 'لا')];
    if (!hasColor) notes.push('⚠️ ألوان الطباعة مش مضبوطة — نص فاتح على ورق أبيض بيضيع');
    if (!hasLinkUrl) notes.push('⚠️ الروابط بتتطبع بلا عناوينها — ضيف attr(href) بعد كل رابط');
    if (!hasBreak) notes.push('⚠️ مفيش تحكم في كسر الصفحات — الكروت هتتقطع بين صفحتين');
    if (score >= 9) notes.push('✅ الطباعة سليمة — ألوان ورقية وروابط ظاهرة وكسر متحكم فيه');
    notes.push('🔧 إصلاحات الطباعة اتنسخت');
    var fixes = [];
    if (!hasColor) fixes.push('ضيف color: #000 وخلفية بيضاء في @media print');
    if (!hasLinkUrl) fixes.push('ضيف a[href]::after { content: " (" attr(href) ")"; }');
    if (!hasBreak) fixes.push('ضيف break-inside: avoid للكروت والجداول');
    var planText = fixes.length ? fixes.join('\n') : 'الطباعة سليمة — مفيش إصلاح مطلوب';
    return { ok: true, score: score, hasPrint: true, hasColor: hasColor, hasLinkUrl: hasLinkUrl, hasBreak: hasBreak, planText: planText, notes: notes };
  };

  // 665) أسماء الشاشة: اسم بيظهر قبل صاحبه أو بيقعد ثانية واحدة بيضيع على المشاهد
  L.lowerThirdAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل اسم — الاسم | ظهور الشخصية ث | ظهور الاسم ث | اختفاء الاسم ث: أحمد | 2 | 2 | 5'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) return;
      var charStart = num(p[1]), nameStart = num(p[2]), nameEnd = num(p[3]);
      if (charStart === null || nameStart === null || nameEnd === null) return;
      rows.push({ name: p[0], charStart: charStart, nameStart: nameStart, nameEnd: nameEnd, dwell: r1(nameEnd - nameStart) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج اسم مفهوم على الأقل — أحمد | 2 | 2 | 5'] };
    var beforeChar = rows.filter(function (r) { return r.nameStart < r.charStart; });
    var shortDwell = rows.filter(function (r) { return r.dwell < 2; });
    var overlaps = 0;
    for (var i = 0; i < rows.length; i++) for (var j = i + 1; j < rows.length; j++) {
      if (rows[i].nameStart < rows[j].nameEnd && rows[j].nameStart < rows[i].nameEnd) overlaps++;
    }
    var score = clamp10(10 - Math.min(beforeChar.length * 3, 6) - Math.min(shortDwell.length * 2, 4) - Math.min(overlaps * 2, 4));
    var notes = ['أسماء: ' + rows.length + ' — ظهرت قبل صاحبها: ' + beforeChar.length + ' — قعود أقل من ثانيتين: ' + shortDwell.length + ' — تداخلات: ' + overlaps];
    beforeChar.slice(0, 3).forEach(function (r) { notes.push('🚨 اسم «' + r.name + '» بيظهر عند ' + r.nameStart + ' ث قبل صاحبه (' + r.charStart + ' ث)'); });
    if (shortDwell.length) notes.push('⚠️ اسم بيقعد أقل من ثانيتين — ما بيتلحقش يتقرأ');
    if (overlaps) notes.push('⚠️ اسمان ظاهرين مع بعض — المشاهد بيتلخبط مين مين');
    if (score >= 9) notes.push('✅ الأسماء سليمة — كل اسم مع صاحبه وبيقعد كفاية');
    notes.push('🔧 توقيتات الأسماء المصححة اتنسخت');
    var planText = rows.map(function (r) { var st = Math.max(r.nameStart, r.charStart); return r.name + ': من ' + st + ' إلى ' + Math.max(r.nameEnd, st + 2) + ' ثانية'; }).join('\n');
    return { ok: true, score: score, names: rows.length, beforeChar: beforeChar.length, shortDwell: shortDwell.length, overlaps: overlaps, planText: planText, notes: notes };
  };

  // 666) القطع على الحركة: قطع من حركة سريعة يمين لحركة سريعة شمال بيخبط عين المشاهد
  L.motionCutAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل لقطة — اللقطة | اتجاه الحركة | السرعة: 1 | يمين | سريعة'] };
    var shots = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3) return;
      var dir = /يمين/.test(p[1]) ? 'يمين' : /شمال/.test(p[1]) ? 'شمال' : /ثابت/.test(p[1]) ? 'ثابت' : null;
      var speed = /سريعة/.test(p[2]) ? 'سريعة' : /بطيئة/.test(p[2]) ? 'بطيئة' : /ساكنة/.test(p[2]) ? 'ساكنة' : null;
      if (!dir || !speed) return;
      shots.push({ dir: dir, speed: speed });
    });
    if (!shots.length) return { ok: false, notes: ['محتاج لقطة مفهومة على الأقل — 1 | يمين | سريعة'] };
    var mismatches = 0, mismatchAt = [];
    for (var i = 1; i < shots.length; i++) {
      var a = shots[i - 1], b = shots[i];
      var opposite = (a.dir === 'يمين' && b.dir === 'شمال') || (a.dir === 'شمال' && b.dir === 'يمين');
      if (opposite && a.speed === 'سريعة' && b.speed === 'سريعة') { mismatches++; mismatchAt.push(i + 1); }
    }
    var staticRun = false, runLen = 0;
    shots.forEach(function (s) { if (s.speed === 'ساكنة') { runLen++; if (runLen >= 3) staticRun = true; } else runLen = 0; });
    var score = clamp10(10 - Math.min(mismatches * 3, 6) - (staticRun ? 2 : 0));
    var notes = ['لقطات: ' + shots.length + ' — قطعات متعاكسة سريعة: ' + mismatches + ' — تتابع سكون 3+: ' + (staticRun ? 'أيوه' : 'لا')];
    mismatchAt.forEach(function (n) { notes.push('🚨 القطعة عند اللقطة ' + n + ': اتجاه معاكس بسرعة — العين بتتخبط'); });
    if (staticRun) notes.push('⚠️ 3 لقطات ساكنة ورا بعض — الإيقاع بينام');
    if (score >= 9) notes.push('✅ القطعات سلسة — الحركة مكملة في اتجاهها');
    notes.push('🔧 خطة إصلاح القطعات اتنسخت');
    var planParts = mismatchAt.map(function (n) { return 'اللقطة ' + n + ': وحّد اتجاه الحركة مع اللي قبلها أو بطّئ القطعة'; });
    if (staticRun) planParts.push('اكسر تتابع السكون بلقطة متحركة');
    var planText = planParts.length ? planParts.join('\n') : 'القطعات سلسة — مفيش إصلاح مطلوب';
    return { ok: true, score: score, shots: shots.length, mismatches: mismatches, staticRun: staticRun, planText: planText, notes: notes };
  };

  // 667) حالة التنقل الحالية: رابط الصفحة الحالية بلا aria-current بيضيّع مستخدم قارئ الشاشة
  L.liveNavCurrentScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على روابط التنقل في الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش روابط تنقل في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var currentLinks = samples.filter(function (s) { return s.isCurrentPage; });
    var ariaCount = samples.filter(function (s) { return s.ariaCurrent; }).length;
    var missingCurrent = currentLinks.length > 0 && !currentLinks.some(function (s) { return s.ariaCurrent; });
    var multi = ariaCount > 1;
    var wrong = samples.filter(function (s) { return s.ariaCurrent && !s.isCurrentPage; });
    var problems = [];
    if (missingCurrent) currentLinks.forEach(function (s) { problems.push(s.id + ': رابط الصفحة الحالية بلا aria-current="page"'); });
    wrong.forEach(function (s) { problems.push(s.id + ': aria-current على رابط مش الصفحة الحالية'); });
    if (multi) problems.push('aria-current مستخدم ' + ariaCount + ' مرات — لازم مرة واحدة بس');
    var score = clamp10(10 - (missingCurrent ? 3 : 0) - (multi ? 3 : 0) - Math.min(wrong.length * 2, 4));
    var notes = ['روابط تنقل: ' + samples.length + ' — الصفحة الحالية بلا aria-current: ' + (missingCurrent ? 'أيوه' : 'لا') + ' — aria-current على رابط غلط: ' + wrong.length + ' — تكرار aria-current: ' + (multi ? 'أيوه' : 'لا')];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ التنقل سليم — الصفحة الحالية معلّمة صح');
    notes.push('🔧 قائمة إصلاح التنقل اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'التنقل سليم — aria-current في مكانه';
    return { ok: true, score: score, total: samples.length, missingCurrent: missingCurrent, multi: multi, wrong: wrong.length, planText: planText, notes: notes };
  };

  // 668) أرقام الفواتير: فجوة في التسلسل أو رقم مكرر بيوقع المحاسبة
  L.invoiceNumberAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل رقم فاتورة أو طلب — مثال: INV-1001'] };
    var tokens = src.split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج رقم فاتورة واحد على الأقل — INV-1001'] };
    var valid = 0, invalid = 0, dupes = 0, bad = [], seen = {}, prefixes = {}, numbers = [];
    tokens.forEach(function (tk) {
      var m = digits(tk).match(/^([A-Za-z]+)[\-_/]?(\d+)$/);
      if (!m) { invalid++; bad.push('«' + tk + '»: صيغة غلط — بادئة حروف ورقم (INV-1001)'); return; }
      valid++;
      var prefix = m[1].toUpperCase();
      prefixes[prefix] = true;
      var n = parseInt(m[2], 10);
      numbers.push(n);
      var key = prefix + '-' + n;
      if (seen[key]) { dupes++; bad.push('«' + tk + '»: مكرر'); }
      seen[key] = true;
    });
    var prefixCount = Object.keys(prefixes).length;
    var uniqueNums = numbers.filter(function (n, i) { return numbers.indexOf(n) === i; }).sort(function (a, b) { return a - b; });
    var gaps = 0, missingNums = [];
    if (uniqueNums.length >= 2) {
      var min = uniqueNums[0], max = uniqueNums[uniqueNums.length - 1];
      gaps = (max - min + 1) - uniqueNums.length;
      for (var n = min; n <= max && missingNums.length < 10; n++) if (uniqueNums.indexOf(n) < 0) missingNums.push(n);
    }
    var score = clamp10(10 - Math.min(invalid * 2, 4) - Math.min(dupes * 2, 4) - Math.min(gaps, 3) - (prefixCount > 1 ? 2 : 0));
    var notes = ['أرقام: ' + tokens.length + ' — صالحة: ' + valid + ' — غير صالحة: ' + invalid + ' — مكررة: ' + dupes + ' — فجوات في التسلسل: ' + gaps + ' — بادئات: ' + prefixCount];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (gaps) notes.push('⚠️ أرقام ناقصة في التسلسل: ' + missingNums.join('، '));
    if (prefixCount > 1) notes.push('⚠️ بادئات مختلطة — وحّد نمط الترقيم');
    if (score >= 9) notes.push('✅ الترقيم سليم — تسلسل كامل بلا فجوات ولا تكرار');
    var planParts = missingNums.map(function (n) { return 'الرقم الناقص: ' + n + ' — اتأكد إنه مش فاتورة ضايعة'; });
    if (dupes) planParts.push('أرقام مكررة — راجع سجل الفواتير');
    var planText = planParts.length ? planParts.join('\n') : 'التسلسل كامل — مفيش أرقام ناقصة';
    notes.push('🔧 تقرير التسلسل اتنسخ');
    return { ok: true, score: score, total: tokens.length, valid: valid, invalid: invalid, dupes: dupes, gaps: gaps, prefixes: prefixCount, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta120panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 662–668'); h.style.flex = '1';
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

  tool('662) مدقق النفي المزدوج (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nمش هروح لا بكرة. ذهب الولد إلى السوق.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق النفي'); var o = out(s);
    b.onclick = function () { var r = L.doubleNegationAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة الجمل الملتبسة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('663) مخطط ضغط بيانات JSON (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق JSON:\n{"userDisplayName":"أحمد","note":null}'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب ضغط JSON'); var o = out(s);
    b.onclick = function () { var r = L.jsonPayloadPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الضغط اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('664) مدقق أنماط الطباعة (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق CSS الصفحة:\n@media print { body { color: #000; } }'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الطباعة'); var o = out(s);
    b.onclick = function () { var r = L.printStyleAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'إصلاحات الطباعة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('665) مدقق تسلسل ظهور الأسماء (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل اسم — الاسم | الشخصية | الاسم من | إلى:\nأحمد | 2 | 2 | 5'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الأسماء'); var o = out(s);
    b.onclick = function () { var r = L.lowerThirdAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'توقيتات الأسماء المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('666) مدقق القطع على الحركة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل لقطة — اللقطة | الاتجاه | السرعة:\n1 | يمين | سريعة\n2 | شمال | سريعة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق القطعات'); var o = out(s);
    b.onclick = function () { var r = L.motionCutAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة إصلاح القطعات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('667) فحص حالة التنقل الحالية على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص التنقل'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta120drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var links = document.querySelectorAll('nav a[href]');
      for (var i = 0; i < links.length && samples.length < 40; i++) {
        var a = links[i];
        if (skip(a)) continue;
        var path = '';
        try { path = new URL(a.href).pathname; } catch (e) { path = a.getAttribute('href') || ''; }
        samples.push({ id: a.id || ('nav-' + (i + 1)), isCurrentPage: path === window.location.pathname, ariaCurrent: a.hasAttribute('aria-current') });
      }
      var r = L.liveNavCurrentScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح التنقل اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('668) مدقق أرقام الفواتير والطلبات (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رقم فاتورة:\nINV-1001\nINV-1002'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الفواتير'); var o = out(s);
    b.onclick = function () { var r = L.invoiceNumberAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'تقرير التسلسل اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta120drawerSec')) return;
    var sec = el('div'); sec.id = 'ta120drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 662–668');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta120drawerSec')) clearInterval(iv); }, 500);
})();
