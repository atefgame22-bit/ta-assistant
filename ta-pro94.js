// ta-pro94-v1 — hourly 2026-12-18 00:26 Cairo: items 480-486
// 480 time-range overlap audit (quality: مدقق تداخل الفترات الزمنية),
// 481 performance fix priority planner (speed: مخطط أولوية إصلاح الأداء),
// 482 security headers audit (browsing: مدقق ترويسات الأمان),
// 483 dramatic pause planner (production: مخطط فواصل الصمت الدرامية),
// 484 scene generation readiness (production: مدقق جاهزية المشاهد للتوليد),
// 485 live horizontal overflow scan (interface: فحص التجاوز الأفقي),
// 486 date format audit (tools: مدقق صيغ التواريخ وتوحيدها).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro94-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function normAr(s) {
    return digits(s).toLowerCase()
      .replace(/[ً-ٰٟـ]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[،؛؟]/g, ' ')
      .replace(/[^؀-ۿa-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function words(s) { return normAr(s).split(' ').filter(Boolean); }
  function yesish(s) { var n = normAr(s || ''); return n.indexOf('نعم') !== -1 || n.indexOf('جاهز') !== -1 || n.indexOf('yes') !== -1 || n.indexOf('تم') !== -1; }

  // 480) تداخل الفترات: مهمتان في نفس الوقت على نفس الشخص = خطة مستحيلة
  L.rangeOverlap = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل فترة — الاسم | 10:00-11:30'] };
    function toMin(t) {
      var m = digits(t).match(/^(\d{1,2}):(\d{2})$/);
      if (!m) return null;
      var h = parseInt(m[1], 10), mi = parseInt(m[2], 10);
      if (h > 23 || mi > 59) return null;
      return h * 60 + mi;
    }
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var parts = digits(p[1]).split('-').map(function (x) { return x.trim(); });
      if (parts.length !== 2) { invalid++; return; }
      var a = toMin(parts[0]), b = toMin(parts[1]);
      if (a === null || b === null) { invalid++; return; }
      rows.push({ name: p[0], start: a, end: b, flipped: b <= a });
    });
    if (rows.length < 2) return { ok: false, notes: ['محتاج فترتين مفهومتين على الأقل — الصيغة: مونتاج | 10:00-11:30'] };
    var flipped = rows.filter(function (r) { return r.flipped; });
    var okRows = rows.filter(function (r) { return !r.flipped; }).sort(function (x, y) { return x.start - y.start; });
    var overlaps = [], gaps = [];
    for (var i = 1; i < okRows.length; i++) {
      var prev = okRows[i - 1], cur = okRows[i];
      if (cur.start < prev.end) overlaps.push({ a: prev.name, b: cur.name, mins: prev.end - cur.start });
      else if (cur.start - prev.end >= 120) gaps.push({ a: prev.name, b: cur.name, mins: cur.start - prev.end });
    }
    var busy = 0;
    okRows.forEach(function (r) { busy += r.end - r.start; });
    var score = clamp10(10 - overlaps.length * 2 - flipped.length * 2 - invalid * 0.5);
    var notes = ['فترات: ' + rows.length + ' — متداخلة: ' + overlaps.length + ' — مقلوبة: ' + flipped.length + ' — زمن مشغول: ' + Math.floor(busy / 60) + 'س ' + (busy % 60) + 'د'];
    overlaps.slice(0, 5).forEach(function (o) { notes.push('🚨 «' + o.a + '» و«' + o.b + '» متداخلتان ' + o.mins + ' دقيقة — نفس الوقت ما يتحملش مهمتين'); });
    flipped.slice(0, 3).forEach(function (r) { notes.push('🚨 «' + r.name + '» نهايتها قبل بدايتها — فترة مقلوبة'); });
    gaps.slice(0, 3).forEach(function (g) { notes.push('📌 فجوة ' + g.mins + ' دقيقة بين «' + g.a + '» و«' + g.b + '» — وقت ضائع ممكن يتملأ'); });
    if (score >= 9) notes.push('✅ الفترات مرتبة بلا تداخل — الخطة قابلة للتنفيذ');
    notes.push('🔧 الجدول المرتب اتنسخ');
    function fmt(m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); }
    var planText = okRows.map(function (r) { return r.name + ' | ' + fmt(r.start) + '-' + fmt(r.end); }).join('\n');
    return { ok: true, score: score, rows: rows.length, overlaps: overlaps.length, flipped: flipped.length, busy: busy, planText: planText, notes: notes };
  };

  // 481) أولوية الإصلاح: إصلاح بيوفّر 800ms بجهد ساعة قبل إصلاح بيوفّر 50 بجهد يوم
  L.fixPriority = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل إصلاح — الإصلاح | توفير ms | جهد 1-5: ضغط الصور | 800 | 2'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var ms = num(p[1]), effort = num(p[2]);
      if (ms === null || ms <= 0 || effort === null || effort < 1 || effort > 5) { invalid++; return; }
      rows.push({ name: p[0], ms: ms, effort: effort, ratio: r1(ms / effort) });
    });
    if (rows.length < 2) return { ok: false, notes: ['محتاج إصلاحين مفهومين على الأقل — الصيغة: ضغط الصور | 800 | 2'] };
    var totalMs = 0;
    rows.forEach(function (r) { totalMs += r.ms; });
    var sorted = rows.slice().sort(function (a, b) { return b.ratio - a.ratio; });
    var traps = rows.filter(function (r) { return r.effort >= 4 && r.ms < 100; });
    var quickWins = rows.filter(function (r) { return r.effort <= 2 && r.ms >= 200; });
    var firstThree = sorted.slice(0, 3), firstGain = 0;
    firstThree.forEach(function (r) { firstGain += r.ms; });
    var score = clamp10(10 - traps.length - invalid * 0.5 - (quickWins.length === 0 ? 1 : 0));
    var notes = ['إصلاحات: ' + rows.length + ' — توفير كلي: ' + totalMs + 'ms — أول 3 بيجيبوا ' + firstGain + 'ms (' + Math.round(firstGain / totalMs * 100) + '%)'];
    quickWins.slice(0, 3).forEach(function (r) { notes.push('⚡ «' + r.name + '» مكسب سريع: ' + r.ms + 'ms بجهد ' + r.effort + ' — ابدأ بيه'); });
    traps.slice(0, 3).forEach(function (r) { notes.push('📌 «' + r.name + '» فخ جهد: ' + r.ms + 'ms بس بجهد ' + r.effort + ' — أجّله لآخر القائمة'); });
    if (score >= 9) notes.push('✅ خطة إصلاح متوازنة — مكاسب سريعة موجودة وبلا فخاخ جهد');
    notes.push('🔧 خطة الأولوية اتنسخت');
    var planText = sorted.map(function (r, i) { return (i + 1) + ') ' + r.name + ' — ' + r.ms + 'ms / جهد ' + r.effort + ' (نسبة ' + r.ratio + ')'; }).join('\n') + '\nأول 3 = ' + firstGain + 'ms من ' + totalMs + 'ms';
    return { ok: true, score: score, rows: rows.length, totalMs: totalMs, firstGain: firstGain, traps: traps.length, quickWins: quickWins.length, planText: planText, notes: notes };
  };

  // 482) ترويسات الأمان: موقع بلا CSP ولا HSTS بيفتح باب حقن وتنصّت
  L.securityHeaders = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الترويسات سطرًا سطرًا: Content-Security-Policy: ...'] };
    var found = {};
    ls.forEach(function (ln) {
      var idx = ln.indexOf(':');
      if (idx < 1) return;
      found[ln.slice(0, idx).trim().toLowerCase()] = ln.slice(idx + 1).trim();
    });
    if (!Object.keys(found).length) return { ok: false, notes: ['محتاج ترويسة مفهومة على الأقل — الصيغة: X-Content-Type-Options: nosniff'] };
    var CHECKS = [
      { key: 'content-security-policy', label: 'Content-Security-Policy', weight: 2.5 },
      { key: 'strict-transport-security', label: 'Strict-Transport-Security', weight: 2 },
      { key: 'x-content-type-options', label: 'X-Content-Type-Options', weight: 1.5 },
      { key: 'x-frame-options', label: 'X-Frame-Options / frame-ancestors', weight: 1.5 },
      { key: 'referrer-policy', label: 'Referrer-Policy', weight: 1.5 },
      { key: 'permissions-policy', label: 'Permissions-Policy', weight: 1 }
    ];
    var csp = found['content-security-policy'] || '';
    if (!found['x-frame-options'] && /frame-ancestors/.test(csp)) found['x-frame-options'] = 'frame-ancestors في CSP';
    var missing = [], weak = [], penalty = 0;
    CHECKS.forEach(function (c) {
      var v = found[c.key];
      if (!v) { missing.push(c.label); penalty += c.weight; return; }
      if (c.key === 'content-security-policy' && /unsafe-inline/.test(v)) { weak.push('CSP فيها unsafe-inline — بتضعف الحماية من الحقن'); penalty += 1; }
      if (c.key === 'strict-transport-security') {
        var ma = v.match(/max-age=(\d+)/);
        if (!ma || parseInt(ma[1], 10) < 15552000) { weak.push('HSTS قصيرة — max-age أقل من 180 يومًا'); penalty += 0.5; }
      }
      if (c.key === 'x-content-type-options' && v.toLowerCase() !== 'nosniff') { weak.push('X-Content-Type-Options مش nosniff'); penalty += 0.5; }
      if (c.key === 'referrer-policy' && /unsafe-url/.test(v)) { weak.push('Referrer-Policy unsafe-url بتسرب الرابط الكامل'); penalty += 0.5; }
    });
    var score = clamp10(10 - penalty);
    var notes = ['ترويسات أمان: ' + (CHECKS.length - missing.length) + '/' + CHECKS.length + ' — ناقصة: ' + missing.length + ' — ضعيفة: ' + weak.length];
    missing.slice(0, 6).forEach(function (m) { notes.push('🚨 «' + m + '» غايبة'); });
    weak.slice(0, 4).forEach(function (w) { notes.push('⚠️ ' + w); });
    if (score >= 9) notes.push('✅ ترويسات الأمان مكتملة وقوية');
    notes.push('🔧 الترويسات المقترحة اتنسخت');
    var planText = [
      'Content-Security-Policy: default-src \'self\'; frame-ancestors \'none\'',
      'Strict-Transport-Security: max-age=31536000; includeSubDomains',
      'X-Content-Type-Options: nosniff',
      'Referrer-Policy: strict-origin-when-cross-origin',
      'Permissions-Policy: camera=(), microphone=(), geolocation=()'
    ].join('\n');
    return { ok: true, score: score, present: CHECKS.length - missing.length, missing: missing.length, weak: weak.length, planText: planText, notes: notes };
  };

  // 483) فواصل الصمت: صمت قصير قبل الذروة بيشدّ، وصمت طويل في النص بيطفّش
  L.pausePlanner = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل جملة — النص | صمت قبلها ث | ذروة؟: هو سمع اسمه | 0.8 | نعم'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var pause = num(p[1]);
      if (pause === null || pause < 0) { invalid++; return; }
      rows.push({ text: p[0], pause: pause, peak: yesish(p[2] || '') });
    });
    if (rows.length < 3) return { ok: false, notes: ['محتاج 3 سطور مفهومة على الأقل — الصيغة: النص | 0.8 | نعم'] };
    var longIdle = rows.filter(function (r, i) { return r.pause > 1.2 && !r.peak && i > 0; });
    var barePeak = rows.filter(function (r) { return r.peak && r.pause < 0.3; });
    var peaks = rows.filter(function (r) { return r.peak; });
    var totalPause = 0;
    rows.forEach(function (r) { totalPause += r.pause; });
    var score = clamp10(10 - longIdle.length * 1.5 - barePeak.length * 2 - invalid * 0.5 - (peaks.length === 0 ? 1 : 0));
    var notes = ['سطور: ' + rows.length + ' — ذروات: ' + peaks.length + ' — صمت كلي: ' + r1(totalPause) + ' ث — صمت طويل بلا ذروة: ' + longIdle.length + ' — ذروة بلا صمت: ' + barePeak.length];
    barePeak.slice(0, 3).forEach(function (r) { notes.push('🚨 ذروة «' + r.text.slice(0, 40) + '» بصمت ' + r.pause + ' ث قبلها — الذروة بلا صمت بتعدي بلا شدّ، اديها 0.6–1 ث'); });
    longIdle.slice(0, 3).forEach(function (r) { notes.push('⚠️ صمت ' + r.pause + ' ث قبل «' + r.text.slice(0, 40) + '» وهو مش ذروة — صمت طويل في النص بيطفّش المشاهد'); });
    if (peaks.length === 0) notes.push('📌 ولا سطر متعلم ذروة — علّم لحظة الذروة عشان الصمت يخدمها');
    if (score >= 9) notes.push('✅ الصمت بيخدم الذروات — الشدّ في مكانه');
    notes.push('🔧 خطة الصمت المصححة اتنسخت');
    var planText = rows.map(function (r) {
      var fixed = r.peak ? Math.max(r.pause, 0.7) : Math.min(r.pause, 0.8);
      return r.text + ' | ' + fixed + ' | ' + (r.peak ? 'نعم' : 'لا');
    }).join('\n');
    return { ok: true, score: score, rows: rows.length, peaks: peaks.length, longIdle: longIdle.length, barePeak: barePeak.length, planText: planText, notes: notes };
  };

  // 484) جاهزية المشاهد: توليد مشهد بلا إطار بداية أو بلا برومبت بيحرق كريديت
  L.sceneReadiness = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | برومبت؟ | إطار بداية؟ | مرجع؟: F2 | نعم | نعم | لا'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) { invalid++; return; }
      rows.push({ name: p[0], prompt: yesish(p[1]), startFrame: yesish(p[2]), ref: yesish(p[3]) });
    });
    if (rows.length < 2) return { ok: false, notes: ['محتاج مشهدين مفهومين على الأقل — الصيغة: F2 | نعم | نعم | لا'] };
    rows.forEach(function (r) {
      r.missing = [];
      if (!r.prompt) r.missing.push('برومبت');
      if (!r.startFrame) r.missing.push('إطار بداية');
      if (!r.ref) r.missing.push('مرجع استمرارية');
    });
    var ready = rows.filter(function (r) { return r.missing.length === 0; });
    var blocked = rows.filter(function (r) { return !r.prompt || !r.startFrame; });
    var score = clamp10(10 - blocked.length * 2 - (rows.length - ready.length - blocked.length) - invalid * 0.5);
    var notes = ['مشاهد: ' + rows.length + ' — جاهزة للتوليد: ' + ready.length + ' — محظورة: ' + blocked.length];
    blocked.slice(0, 5).forEach(function (r) { notes.push('🚨 «' + r.name + '» ناقصها ' + r.missing.join(' و') + ' — التوليد دلوقتي بيحرق كريديت على الفاضي'); });
    rows.filter(function (r) { return r.missing.length === 1 && r.missing[0] === 'مرجع استمرارية'; }).slice(0, 3).forEach(function (r) {
      notes.push('⚠️ «' + r.name + '» جاهزة بس بلا مرجع استمرارية — الوجوه والأماكن ممكن تنحرف');
    });
    if (score >= 9) notes.push('✅ كل المشاهد جاهزة — التوليد يبدأ بلا هدر');
    notes.push('🔧 قائمة الناقص اتنسخت');
    var todoText = rows.filter(function (r) { return r.missing.length; }).map(function (r) { return '☐ ' + r.name + ': ' + r.missing.join('، '); }).join('\n') || 'كل المشاهد جاهزة';
    return { ok: true, score: score, rows: rows.length, ready: ready.length, blocked: blocked.length, todoText: todoText, notes: notes };
  };

  // 485) التجاوز الأفقي: عنصر أوسع من الشاشة بيخلي الصفحة تتمرجح يمين وشمال
  L.horizontalOverflow = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص الحي بيشتغل على عناصر الصفحة مباشرة'] };
    var bad = samples.filter(function (s) { return s && s.over > 0; });
    var worst = 0;
    bad.forEach(function (s) { if (s.over > worst) worst = s.over; });
    var severe = bad.filter(function (s) { return s.over > 40; });
    var score = clamp10(10 - bad.length - severe.length);
    var notes = ['عناصر مفحوصة: ' + samples.length + ' — متجاوزة الشاشة: ' + bad.length + ' — أسوأ تجاوز: ' + worst + 'px'];
    bad.slice(0, 6).forEach(function (s) { notes.push('🚨 «' + s.name + '» طالعة ' + s.over + 'px بره الشاشة — بتعمل تمرير أفقي ومرجحة في الصفحة'); });
    if (score >= 9) notes.push('✅ مفيش تجاوز أفقي — الصفحة ثابتة على عرض الشاشة');
    return { ok: true, score: score, checked: samples.length, bad: bad.length, severe: severe.length, worst: worst, notes: notes };
  };

  // 486) صيغ التواريخ: 03/04/2026 يوم ولا شهر؟ الخلط بيبوّظ أي ترتيب
  L.dateFormats = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل تاريخ: 2026-12-17'] };
    var rows = [], invalid = 0;
    var formatCount = {};
    ls.forEach(function (ln) {
      var s = digits(ln.split('|')[0].trim());
      var m, fmt = null, y, mo, d;
      if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/))) { fmt = 'ISO'; y = +m[1]; mo = +m[2]; d = +m[3]; }
      else if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) {
        fmt = 'شرطة مائلة'; d = +m[1]; mo = +m[2]; y = +m[3];
        if (d > 12 && mo <= 12) fmt = 'شرطة مائلة (يوم/شهر مؤكد)';
      } else if ((m = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/))) { fmt = 'شرطة (يوم-شهر-سنة)'; d = +m[1]; mo = +m[2]; y = +m[3]; }
      else if ((m = s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/))) { fmt = 'سنة/شهر/يوم'; y = +m[1]; mo = +m[2]; d = +m[3]; }
      else { invalid++; return; }
      var dt = new Date(Date.UTC(y, mo - 1, d));
      var real = dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
      formatCount[fmt] = (formatCount[fmt] || 0) + 1;
      var ambiguous = fmt === 'شرطة مائلة' && d <= 12;
      rows.push({ raw: s, fmt: fmt, iso: y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2), real: real, ambiguous: ambiguous });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج تاريخ مفهوم على الأقل — زي 2026-12-17'] };
    var impossible = rows.filter(function (r) { return !r.real; });
    var ambiguousRows = rows.filter(function (r) { return r.ambiguous; });
    var formats = Object.keys(formatCount).length;
    var score = clamp10(10 - impossible.length * 2 - ambiguousRows.length - (formats > 1 ? (formats - 1) * 1.5 : 0) - invalid * 0.5);
    var notes = ['تواريخ: ' + rows.length + ' — صيغ: ' + formats + ' — مستحيلة: ' + impossible.length + ' — ملتبسة: ' + ambiguousRows.length];
    impossible.slice(0, 4).forEach(function (r) { notes.push('🚨 «' + r.raw + '» تاريخ مستحيل — اليوم ده مش موجود في الشهر'); });
    ambiguousRows.slice(0, 4).forEach(function (r) { notes.push('⚠️ «' + r.raw + '» ملتبس — يوم/شهر ولا شهر/يوم؟ حوّله ISO واخلص'); });
    if (formats > 1) notes.push('⚠️ ' + formats + ' صيغ مختلطة في نفس القائمة — الترتيب والفرز هيتلخبطوا');
    if (score >= 9) notes.push('✅ التواريخ موحدة وحقيقية — الفرز والمقارنة آمنين');
    notes.push('🔧 النسخة الموحدة ISO اتنسخت');
    var fixedText = rows.filter(function (r) { return r.real; }).map(function (r) { return r.iso; }).join('\n');
    return { ok: true, score: score, rows: rows.length, formats: formats, impossible: impossible.length, ambiguous: ambiguousRows.length, fixedText: fixedText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta94panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 480–486'); h.style.flex = '1';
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

  tool('480) مدقق تداخل الفترات الزمنية (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل فترة — الاسم | البداية-النهاية:\nمونتاج | 10:00-11:30\nنشر | 11:30-12:00'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق تداخل الفترات'); var o = out(s);
    b.onclick = function () { var r = L.rangeOverlap(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الجدول المرتب اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('481) مخطط أولوية إصلاح الأداء (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل إصلاح — الإصلاح | توفير ms | جهد 1-5:\nضغط الصور | 800 | 2'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'رتب أولويات الإصلاح'); var o = out(s);
    b.onclick = function () { var r = L.fixPriority(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الأولوية اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('482) مدقق ترويسات الأمان (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق الترويسات:\nX-Content-Type-Options: nosniff\nStrict-Transport-Security: max-age=31536000'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق ترويسات الأمان'); var o = out(s);
    b.onclick = function () { var r = L.securityHeaders(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الترويسات المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('483) مخطط فواصل الصمت الدرامية (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل جملة — النص | صمت قبلها ث | ذروة؟:\nهو سمع اسمه من تحت الأرض | 0.8 | نعم'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط فواصل الصمت'); var o = out(s);
    b.onclick = function () { var r = L.pausePlanner(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الصمت اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('484) مدقق جاهزية المشاهد للتوليد (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | برومبت؟ | إطار بداية؟ | مرجع؟:\nF2 | نعم | نعم | لا'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق جاهزية المشاهد'); var o = out(s);
    b.onclick = function () { var r = L.sceneReadiness(t.value); scored(o, r); if (r.ok) copy(r.todoText, 'قائمة الناقص اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('485) فحص التجاوز الأفقي على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص التجاوز الأفقي'); var o = out(s);
    b.onclick = function () {
      var vw = window.innerWidth || document.documentElement.clientWidth;
      var samples = [];
      var els = document.querySelectorAll('body *');
      for (var i = 0; i < els.length && samples.length < 300; i++) {
        var e2 = els[i];
        if (wrap.contains(e2)) continue;
        var r = e2.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        var over = Math.round(Math.max(r.right - vw, -r.left, 0));
        var name = (e2.tagName || '').toLowerCase() + (e2.id ? '#' + e2.id : '') + (e2.className && typeof e2.className === 'string' ? '.' + e2.className.split(' ')[0] : '');
        samples.push({ name: name, over: over });
      }
      scored(o, L.horizontalOverflow(samples));
    };
    s.appendChild(b);
  });

  tool('486) مدقق صيغ التواريخ وتوحيدها (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل تاريخ:\n2026-12-17\n17/12/2026'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق صيغ التواريخ'); var o = out(s);
    b.onclick = function () { var r = L.dateFormats(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'النسخة الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta94drawerSec')) return;
    var sec = el('div'); sec.id = 'ta94drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 480–486');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta94drawerSec')) clearInterval(iv); }, 500);
})();
