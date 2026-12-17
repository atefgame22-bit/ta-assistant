// ta-pro90-v1 — hourly 2026-12-17 20:26 Cairo: items 452-458
// 452 metric-consistency audit (quality: مدقق اتساق المؤشرات المكررة),
// 453 TTI budget planner (speed: مخطط ميزانية زمن التفاعل),
// 454 image-alt audit (browsing: مدقق نصوص alt للصور),
// 455 scene-balance audit (production: مدقق توازن زمن المشاهد),
// 456 generation checklist (production: مدقق اكتمال التوليد مقابل الخطة),
// 457 tap-target size scan (interface: فحص أحجام أهداف اللمس),
// 458 project-path audit (tools: مدقق بنية مسارات المشروع).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro90-v1';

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

  // 452) اتساق المؤشرات: نفس الرقم مكتوب 2,492 في أول التقرير و2,484 في آخره
  L.metricConsistency = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل ذكر — المؤشر | القيمة | الوحدة: مشاهدات | 2492 | مشاهدة'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var v = num(p[1]);
      if (v === null) { invalid++; return; }
      rows.push({ name: p[0], key: normAr(p[0]), value: v, unit: p[2] ? normAr(p[2]) : '' });
    });
    if (rows.length < 2) return { ok: false, notes: ['محتاج ذكرين مفهومين على الأقل — الصيغة: مشاهدات | 2492 | مشاهدة'] };
    var groups = {};
    rows.forEach(function (r) { (groups[r.key] = groups[r.key] || []).push(r); });
    var conflicts = [], unitMismatch = [], repeated = 0;
    Object.keys(groups).forEach(function (k) {
      var g = groups[k];
      if (g.length < 2) return;
      repeated++;
      var vals = g.map(function (r) { return r.value; });
      var distinct = vals.filter(function (v, i) { return vals.indexOf(v) === i; });
      var units = g.map(function (r) { return r.unit; }).filter(Boolean).filter(function (u, i, a) { return a.indexOf(u) === i; });
      if (distinct.length > 1) conflicts.push({ name: g[0].name, values: distinct });
      if (units.length > 1) unitMismatch.push({ name: g[0].name, units: units });
    });
    var score = clamp10(10 - conflicts.length * 2.5 - unitMismatch.length * 2 - invalid * 0.5);
    var notes = ['أذكار: ' + rows.length + ' — مؤشرات: ' + Object.keys(groups).length + ' — مكررة: ' + repeated + ' — متضاربة القيم: ' + conflicts.length];
    conflicts.slice(0, 4).forEach(function (c) { notes.push('🚨 «' + c.name + '» مكتوب بقيم مختلفة: ' + c.values.join(' و') + ' — رقم واحد صح والباقي لازم يتصلح قبل النشر'); });
    unitMismatch.slice(0, 3).forEach(function (u) { notes.push('⚠️ «' + u.name + '» وحداته مختلفة (' + u.units.join(' / ') + ') — وحّد الوحدة قبل المقارنة'); });
    if (score >= 9) notes.push('✅ المؤشرات متسقة — كل رقم بيقول نفس الكلام في كل مرة');
    notes.push('🔧 قائمة المؤشرات الموحدة اتنسخت');
    return { ok: true, score: score, mentions: rows.length, metrics: Object.keys(groups).length, conflicts: conflicts.length, unitMismatch: unitMismatch.length, summaryText: Object.keys(groups).map(function (k) { var g = groups[k]; return g[0].name + ': ' + g[0].value + (g[0].unit ? ' ' + g[0].unit : '') + (g.length > 1 ? ' (×' + g.length + ')' : ''); }).join('\n'), notes: notes };
  };

  // 453) زمن التفاعل: الصفحة باينة لكن الموبايل مشغول بتنفيذ JS ومش بيرد على اللمس
  L.ttiBudget = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل ملف JS — الملف | حجمه KB | زمن تنفيذه ms (اختياري): app.js | 180 | 120'] };
    var files = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var kb = num(p[1]);
      if (kb === null || kb <= 0) { invalid++; return; }
      var exec = p.length >= 3 ? num(p[2]) : null;
      var estimated = exec === null || exec < 0;
      if (estimated) exec = kb * 0.35; // تقدير موبايل متوسط: تحليل+تنفيذ
      files.push({ name: p[0], kb: kb, exec: r1(exec), estimated: estimated, longTask: exec > 50 });
    });
    if (files.length < 2) return { ok: false, notes: ['محتاج ملفين مفهومين على الأقل — من غير زمن تنفيذ بيتحسب تقدير 0.35ms لكل KB'] };
    var totalKb = 0, totalExec = 0;
    files.forEach(function (f) { totalKb += f.kb; totalExec += f.exec; });
    totalExec = r1(totalExec);
    var longTasks = files.filter(function (f) { return f.longTask; });
    var biggest = files.slice().sort(function (a, b) { return b.exec - a.exec; })[0];
    var heavy = totalKb > 300, slow = totalExec > 1000;
    var score = clamp10(10 - longTasks.length * 1.5 - (heavy ? 2 : 0) - (slow ? 2 : 0) - invalid * 0.5);
    var notes = ['ملفات: ' + files.length + ' — حجم JS كلي: ' + r1(totalKb) + ' KB — زمن تنفيذ كلي: ' + totalExec + 'ms — مهام طويلة (>50ms): ' + longTasks.length];
    longTasks.slice(0, 4).forEach(function (f) { notes.push('⚠️ «' + f.name + '» تنفيذه ' + f.exec + 'ms' + (f.estimated ? ' (تقديري)' : '') + ' — مهمة طويلة بتجمّد اللمس، قسّمه أو أجّله'); });
    if (heavy) notes.push('⚠️ JS كلي فوق 300 KB — على موبايل متوسط التحليل وحده بياكل ثانية');
    if (slow) notes.push('🚨 زمن التنفيذ الكلي فوق ثانية — الصفحة باينة ومش بترد، أجل غير الحرج لما بعد التفاعل');
    if (score >= 9) notes.push('✅ ميزانية التفاعل سليمة — لا مهام طويلة ولا حمل زائد');
    notes.push('🔧 خطة التقسيم والتأجيل اتنسخت');
    var plan = files.slice().sort(function (a, b) { return b.exec - a.exec; }).map(function (f) {
      return f.name + ' (' + f.kb + ' KB، ' + f.exec + 'ms): ' + (f.longTask ? 'قسّم أو أجّل لما بعد أول تفاعل' : 'خليه زي ما هو');
    }).join('\n');
    return { ok: true, score: score, files: files.length, totalKb: r1(totalKb), totalExec: totalExec, longTasks: longTasks.length, heavy: heavy, slow: slow, biggest: biggest.name, planText: plan, notes: notes };
  };

  // 454) نص alt: صورة بلا وصف بتختفي عند قارئ الشاشة وبتضيع من بحث الصور
  L.altAudit = function (text) {
    var html = String(text || '');
    var tags = html.match(/<img\b[^>]*>/gi) || [];
    if (!tags.length) return { ok: false, notes: ['الصق كود HTML فيه وسوم <img> عشان أدقق نصوص alt'] };
    var missing = [], filenameLike = [], generic = [], tooLong = [], decorative = 0, okCount = 0;
    tags.forEach(function (tag) {
      var srcM = tag.match(/src\s*=\s*["']([^"']*)["']/i);
      var src = srcM ? srcM[1] : '';
      var base = src.split('/').pop().split('?')[0];
      var altM = tag.match(/alt\s*=\s*["']([^"']*)["']/i);
      if (!altM) { missing.push(base || 'img'); return; }
      var alt = altM[1].trim();
      if (!alt) { decorative++; return; }
      var low = alt.toLowerCase();
      var isFile = /\.(jpe?g|png|gif|webp|svg|avif)$/i.test(alt) || (base && low === base.toLowerCase());
      var isGeneric = /^(image|photo|picture|img|صورة|صوره)$/i.test(alt) || /^(image|photo|picture) of\b/i.test(alt) || /^صورة\s/.test(alt);
      if (isFile) filenameLike.push(alt);
      else if (isGeneric) generic.push(alt);
      else if (alt.length > 125) tooLong.push(base || alt.slice(0, 20));
      else okCount++;
    });
    var score = clamp10(10 - missing.length * 2 - filenameLike.length * 1.5 - generic.length - tooLong.length * 0.5);
    var notes = ['صور: ' + tags.length + ' — سليمة: ' + okCount + ' — بلا alt: ' + missing.length + ' — زخرفية (alt فارغ): ' + decorative];
    if (missing.length) notes.push('🚨 صور بلا alt أصلًا: ' + missing.slice(0, 4).join('، ') + ' — قارئ الشاشة بيعدي عليها صامت');
    if (filenameLike.length) notes.push('⚠️ alt هو اسم الملف نفسه (' + filenameLike.slice(0, 3).join('، ') + ') — ده مش وصف، اكتب اللي في الصورة');
    if (generic.length) notes.push('⚠️ alt عام زي «صورة» أو «image of» — بيضيع وقت القارئ، صِف المحتوى مباشرة');
    if (tooLong.length) notes.push('📌 alt أطول من 125 حرف في: ' + tooLong.slice(0, 3).join('، ') + ' — اختصره لوصف واحد مركز');
    if (score >= 9) notes.push('✅ نصوص alt سليمة — كل صورة موصوفة أو معلّمة زخرفية بصدق');
    notes.push('🔧 قائمة الإصلاح اتنسخت');
    var fix = [];
    missing.forEach(function (b) { fix.push(b + ': أضف alt يصف المحتوى (أو alt="" لو زخرفية فعلًا)'); });
    filenameLike.forEach(function (a) { fix.push(a + ': استبدل اسم الملف بوصف حقيقي'); });
    generic.forEach(function (a) { fix.push('«' + a + '»: احذف المقدمة العامة وصِف المحتوى'); });
    tooLong.forEach(function (b) { fix.push(b + ': اختصر alt لأقل من 125 حرف'); });
    return { ok: true, score: score, images: tags.length, missing: missing.length, filenameLike: filenameLike.length, generic: generic.length, tooLong: tooLong.length, decorative: decorative, okCount: okCount, fixText: fix.length ? fix.join('\n') : 'لا إصلاحات مطلوبة', notes: notes };
  };

  // 455) توازن المشاهد: مشهد واحد واكل نص الشورت وباقي المشاهد ومضات
  L.sceneBalance = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | ثوانيه: البير | 8'] };
    var scenes = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var d = num(p[1]);
      if (d === null || d <= 0) { invalid++; return; }
      scenes.push({ name: p[0], dur: d });
    });
    if (scenes.length < 3) return { ok: false, notes: ['محتاج 3 مشاهد مفهومة على الأقل — الصيغة: البير | 8'] };
    var total = 0;
    scenes.forEach(function (s) { total += s.dur; });
    total = r1(total);
    var longest = scenes.slice().sort(function (a, b) { return b.dur - a.dur; })[0];
    var share = total > 0 ? r1(longest.dur / total * 100) : 0;
    var dominant = share > 30;
    var flash = scenes.filter(function (s) { return s.dur < 2; });
    var outOfRange = total < 40 || total > 62;
    var score = clamp10(10 - (dominant ? 2.5 : 0) - flash.length * 1.5 - (outOfRange ? 2 : 0) - invalid * 0.5);
    var notes = ['مشاهد: ' + scenes.length + ' — مدة كلية: ' + total + ' ث — أطول مشهد: «' + longest.name + '» ' + longest.dur + ' ث (' + share + '%)'];
    if (dominant) notes.push('⚠️ «' + longest.name + '» واكل ' + share + '% من الشورت — فوق 30% بيبقى هو الفيديو وباقي المشاهد ديكور');
    flash.slice(0, 4).forEach(function (s) { notes.push('⚠️ «' + s.name + '» ' + s.dur + ' ث بس — ومضة أقل من ثانيتين ما بتتلحقش تتشاف'); });
    if (outOfRange) notes.push('📌 المدة الكلية ' + total + ' ث بره نطاق الشورت 40–62 ث — راجع خطة المشاهد قبل التوليد');
    if (score >= 9) notes.push('✅ توازن المشاهد سليم — لا مشهد مهيمن ولا ومضات');
    notes.push('🔧 مدد مقترحة متوازنة اتنسخت');
    var cap = total * 0.3;
    var planText = scenes.map(function (s) {
      var nd = s.dur;
      if (s === longest && dominant) nd = r1(cap);
      if (nd < 2) nd = 2;
      return s.name + ' | ' + nd + (nd !== s.dur ? ' (كان ' + s.dur + ')' : '');
    }).join('\n');
    return { ok: true, score: score, scenes: scenes.length, total: total, longestShare: share, dominant: dominant, flash: flash.length, outOfRange: outOfRange, planText: planText, notes: notes };
  };

  // 456) اكتمال التوليد: الخطة 10 مشاهد واللي اتولد 7 — الناقص بيبان وقت المونتاج
  L.genChecklist = function (text) {
    var raw = String(text || '');
    var parts = raw.split(/^\s*-{3,}\s*$/m);
    if (parts.length < 2) return { ok: false, notes: ['قائمتين مفصولين بسطر --- — فوق: المشاهد المخططة، تحت: اللي اتولد فعلًا'] };
    var planned = lines(parts[0]), generated = lines(parts[1]);
    if (!planned.length) return { ok: false, notes: ['قائمة المخطط فاضية — سطر لكل مشهد مخطط فوق سطر ---'] };
    function key(s) { return normAr(s.split('|')[0]); }
    var planKeys = planned.map(key);
    var genKeys = generated.map(key);
    var missing = planned.filter(function (p) { return genKeys.indexOf(key(p)) === -1; });
    var extra = generated.filter(function (g) { return planKeys.indexOf(key(g)) === -1; });
    var seen = {}, dups = [];
    genKeys.forEach(function (k, i) { if (seen[k]) dups.push(generated[i]); seen[k] = true; });
    var done = planned.length - missing.length;
    var pct = planned.length ? Math.round(done / planned.length * 100) : 0;
    var score = clamp10(10 - missing.length * 2 - extra.length - dups.length * 1.5);
    var notes = ['مخطط: ' + planned.length + ' — اتولد: ' + generated.length + ' — اكتمل: ' + done + '/' + planned.length + ' (' + pct + '%)'];
    missing.slice(0, 5).forEach(function (m) { notes.push('🚨 ناقص: «' + m.split('|')[0].trim() + '» مخطط ولسه ما اتولدش'); });
    extra.slice(0, 4).forEach(function (e) { notes.push('⚠️ زائد: «' + e.split('|')[0].trim() + '» اتولد وهو مش في الخطة — كريديت راح بره الخطة'); });
    dups.slice(0, 3).forEach(function (d) { notes.push('📌 مكرر في المتولد: «' + d.split('|')[0].trim() + '» — اتولد مرتين؟'); });
    if (score >= 9 && !missing.length) notes.push('✅ التوليد كامل على الخطة — جاهز للمونتاج');
    notes.push('🔧 قائمة الناقص اتنسخت');
    return { ok: true, score: score, planned: planned.length, generated: generated.length, missing: missing.length, extra: extra.length, dups: dups.length, pct: pct, remainingText: missing.length ? missing.join('\n') : 'لا ناقص — الخطة كاملة', notes: notes };
  };

  // 457) أحجام أهداف اللمس: زر 20px على الموبايل بيتصاب بالغلط أو ما بيتصابش
  L.tapTargetSize = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص الحي بيشتغل على أزرار وروابط الصفحة مباشرة'] };
    if (!samples.length) return { ok: true, score: 10, targets: 0, small: 0, severe: 0, notes: ['ما فيش أهداف لمس مفحوصة', '✅ لا أهداف صغيرة'] };
    var small = [], severe = [];
    samples.forEach(function (s) {
      var w = (s && typeof s.w === 'number') ? s.w : 0;
      var h = (s && typeof s.h === 'number') ? s.h : 0;
      if (w <= 0 || h <= 0) return;
      var label = String((s && s.label) || 'عنصر').slice(0, 24);
      if (w < 24 || h < 24) severe.push({ label: label, w: Math.round(w), h: Math.round(h) });
      else if (w < 44 || h < 44) small.push({ label: label, w: Math.round(w), h: Math.round(h) });
    });
    var score = clamp10(10 - severe.length * 2 - small.length);
    var notes = ['أهداف مفحوصة: ' + samples.length + ' — أصغر من 44px: ' + small.length + ' — حرجة أصغر من 24px: ' + severe.length];
    severe.slice(0, 4).forEach(function (s) { notes.push('🚨 «' + s.label + '» مقاسه ' + s.w + '×' + s.h + 'px — تحت حد 24px، الإصبع مش هيصيبه بثقة'); });
    small.slice(0, 4).forEach(function (s) { notes.push('⚠️ «' + s.label + '» مقاسه ' + s.w + '×' + s.h + 'px — تحت 44px المريحة للإصبع'); });
    if (score >= 9) notes.push('✅ أهداف اللمس مريحة — كلها 44px أو أكبر');
    return { ok: true, score: score, targets: samples.length, small: small.length, severe: severe.length, notes: notes };
  };

  // 458) مسارات المشروع: مجلدات عميقة وأسماء ملفات مكررة بتضيّع أي حد بيشتغل بعدك
  L.pathAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق مسارات الملفات — سطر لكل مسار: src/app.js'] };
    var paths = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|')[0].trim();
      if (!p) { invalid++; return; }
      paths.push(p);
    });
    if (paths.length < 2) return { ok: false, notes: ['محتاج مسارين على الأقل عشان أقارن البنية'] };
    var deep = [], spaced = [], backslash = [], upperExt = [];
    var baseCount = {};
    paths.forEach(function (p) {
      var norm = p.replace(/\\/g, '/');
      var segs = norm.split('/').filter(Boolean);
      if (segs.length > 5) deep.push(p);
      if (/\s/.test(p) || /[؀-ۿ]/.test(p)) spaced.push(p);
      if (p.indexOf('\\') !== -1) backslash.push(p);
      var base = segs[segs.length - 1] || '';
      var extM = base.match(/\.([A-Za-z0-9]+)$/);
      if (extM && extM[1] !== extM[1].toLowerCase()) upperExt.push(p);
      var bk = base.toLowerCase();
      baseCount[bk] = (baseCount[bk] || 0) + 1;
    });
    var dupBases = Object.keys(baseCount).filter(function (k) { return baseCount[k] > 1; });
    var score = clamp10(10 - deep.length - spaced.length * 1.5 - dupBases.length - backslash.length - upperExt.length * 0.5 - invalid * 0.5);
    var notes = ['مسارات: ' + paths.length + ' — عميقة (>5 مستويات): ' + deep.length + ' — بمسافات/عربي: ' + spaced.length + ' — أسماء مكررة: ' + dupBases.length];
    deep.slice(0, 3).forEach(function (p) { notes.push('⚠️ مسار عميق: ' + p + ' — فوق 5 مستويات بيصعب الوصول والمراجعة'); });
    spaced.slice(0, 3).forEach(function (p) { notes.push('⚠️ مسافة أو عربي في المسار: ' + p + ' — بيكسر أدوات وروابط'); });
    dupBases.slice(0, 4).forEach(function (b) { notes.push('📌 اسم ملف مكرر في أكتر من مكان: ' + b + ' — أي نسخة هي الحقيقية؟'); });
    if (backslash.length) notes.push('📌 مسارات بشرطة ويندوز الخلفية: ' + backslash.length + ' — وحّدها لشرطة أمامية');
    if (upperExt.length) notes.push('📌 امتدادات بحروف كبيرة: ' + upperExt.length + ' — على خوادم لينكس .JPG مش .jpg');
    if (score >= 9) notes.push('✅ بنية المسارات نظيفة — قصيرة وموحدة وبلا تكرار ملتبس');
    notes.push('🔧 المسارات المنظفة اتنسخت');
    var fixedText = paths.map(function (p) {
      var f = p.replace(/\\/g, '/').replace(/\s+/g, '-');
      f = f.replace(/\.([A-Za-z0-9]+)$/, function (m, e) { return '.' + e.toLowerCase(); });
      return f;
    }).join('\n');
    return { ok: true, score: score, paths: paths.length, deep: deep.length, spaced: spaced.length, dupBases: dupBases.length, backslash: backslash.length, upperExt: upperExt.length, fixedText: fixedText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta90panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 452–458'); h.style.flex = '1';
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

  tool('452) مدقق اتساق المؤشرات المكررة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ذكر — المؤشر | القيمة | الوحدة:\nمشاهدات | 2492 | مشاهدة\nمشاهدات | 2484 | مشاهدة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الاتساق'); var o = out(s);
    b.onclick = function () { var r = L.metricConsistency(t.value); scored(o, r); if (r.ok) copy(r.summaryText, 'المؤشرات الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('453) مخطط ميزانية زمن التفاعل (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ملف JS — الملف | KB | تنفيذ ms:\napp.js | 180 | 120\ncharts.js | 90'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'ابنِ الميزانية'); var o = out(s);
    b.onclick = function () { var r = L.ttiBudget(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التقسيم اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('454) مدقق نصوص alt للصور (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق HTML فيه صور:\n<img src="well.jpg">\n<img src="house.jpg" alt="بيت قديم وقت الغروب">'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق النصوص'); var o = out(s);
    b.onclick = function () { var r = L.altAudit(t.value); scored(o, r); if (r.ok) copy(r.fixText, 'قائمة الإصلاح اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('455) مدقق توازن زمن المشاهد (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | ثوانيه:\nالبير | 8\nالبيت | 6'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التوازن'); var o = out(s);
    b.onclick = function () { var r = L.sceneBalance(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المدد المتوازنة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('456) مدقق اكتمال التوليد مقابل الخطة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'المخطط فوق --- والمتولد تحتها:\nF1 البيت\nF2 البير\n---\nF1 البيت'; t.style.minHeight = '95px';
    var b = el('button', 'ta22btn primary', 'دقق الاكتمال'); var o = out(s);
    b.onclick = function () { var r = L.genChecklist(t.value); scored(o, r); if (r.ok) copy(r.remainingText, 'قائمة الناقص اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('457) فحص أحجام أهداف اللمس على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص أحجام اللمس'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('button, a[href], input, select, textarea, [role="button"]');
      for (var i = 0; i < els.length && samples.length < 80; i++) {
        if (wrap.contains(els[i])) continue;
        var r = els[i].getBoundingClientRect();
        if (!r || r.width <= 0 || r.height <= 0) continue;
        samples.push({ label: (els[i].textContent || els[i].getAttribute('aria-label') || els[i].tagName).trim().slice(0, 24) || els[i].tagName, w: r.width, h: r.height });
      }
      scored(o, L.tapTargetSize(samples));
    };
    s.appendChild(b);
  });

  tool('458) مدقق بنية مسارات المشروع (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مسار:\nsrc/app.js\nsrc/deep/nested/folder/very/deep/file.js'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق المسارات'); var o = out(s);
    b.onclick = function () { var r = L.pathAudit(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'المسارات المنظفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta90drawerSec')) return;
    var sec = el('div'); sec.id = 'ta90drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 452–458');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta90drawerSec')) clearInterval(iv); }, 500);
})();
