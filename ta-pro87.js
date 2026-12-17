// ta-pro87-v1 — hourly 2026-12-17 17:26 Cairo: items 431-437
// 431 promise tracker (quality: متتبع الوعود المعلقة),
// 432 unused-bytes planner (speed: مخطط حذف البايتات غير المستخدمة),
// 433 JSON-LD structured-data audit (browsing: مدقق البيانات المنظمة),
// 434 props-continuity audit (production: مدقق استمرارية الإكسسوارات),
// 435 caption-timing audit (production: مدقق توقيت ظهور الترجمة),
// 436 focus-visibility scan (interface: فحص وضوح التركيز),
// 437 cron-expression audit (tools: مدقق تعابير Cron).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro87-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function normAr(s) {
    return digits(s).toLowerCase()
      .replace(/[ً-ٰٟـ]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[،؛؟]/g, ' ')
      .replace(/[^؀-ۿa-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function parseClock(s) {
    var m = digits(String(s || '')).match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    var h = +m[1], mi = +m[2];
    if (h > 23 || mi > 59) return null;
    return h * 60 + mi;
  }
  function fmtClock(mins) {
    var h = Math.floor(mins / 60), m = mins % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  // 431) الوعود المعلقة: وعد «هنشرح بعدين» من غير موعد بيتحول لثقة مكسورة
  L.promiseTracker = function (text, nowMinutes) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الوعود — سطر لكل وعد: الوعد | الموعد HH:MM | الحالة (تم/معلق)'] };
    var now = (typeof nowMinutes === 'number') ? nowMinutes : null;
    if (now === null) { var d = new Date(); now = d.getHours() * 60 + d.getMinutes(); }
    var promises = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var due = parseClock(p[1]);
      var st = normAr(p[2]);
      var done = st === 'تم' || st === 'done' || st === 'منجز';
      var pending = st === 'معلق' || st === 'pending' || st === 'لسه';
      if (due === null || (!done && !pending)) { invalid++; return; }
      promises.push({ label: p[0], due: due, done: done });
    });
    if (!promises.length) return { ok: false, notes: ['ما لقيتش وعود مفهومة — الصيغة: الوعد | 19:00 | معلق'] };
    var overdue = promises.filter(function (p) { return !p.done && p.due < now; });
    var pendingList = promises.filter(function (p) { return !p.done; });
    var doneCount = promises.length - pendingList.length;
    var score = clamp10(10 - overdue.length * 2.5 - (pendingList.length - overdue.length) * 0.5 - invalid * 0.5);
    var notes = ['وعود: ' + promises.length + ' — منجزة: ' + doneCount + ' — معلقة: ' + pendingList.length + ' — فات موعدها ولسه معلقة: ' + overdue.length + ' (الآن ' + fmtClock(now) + ')'];
    overdue.slice(0, 5).forEach(function (p) { notes.push('🚨 «' + p.label + '» كان موعده ' + fmtClock(p.due) + ' ولسه معلق — أنجزه دلوقتي أو حدد موعدًا جديدًا معلنًا'); });
    if (score >= 9) notes.push('✅ كل وعد إما منجز أو موعده لسه جاي — الثقة محفوظة');
    if (pendingList.length) notes.push('🔧 قائمة الوعود المعلقة اتنسخت');
    return { ok: true, score: score, promises: promises.length, done: doneCount, pending: pendingList.length, overdue: overdue.length, invalid: invalid, pendingText: pendingList.map(function (p) { return p.label + ' | ' + fmtClock(p.due) + ' | معلق'; }).join('\n'), notes: notes };
  };

  // 432) البايتات غير المستخدمة: كود بيتحمل وما بيشتغلش بيدفع تمنه كل زائر
  L.unusedBytes = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الملفات — سطر لكل ملف: الملف | الحجم KB | نسبة الاستخدام %'] };
    var files = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var kb = num(p[1]), used = num(p[2]);
      if (kb === null || used === null || kb <= 0 || used < 0 || used > 100) { invalid++; return; }
      files.push({ name: p[0], kb: kb, used: used, unusedKb: Math.round(kb * (100 - used) / 100) });
    });
    if (!files.length) return { ok: false, notes: ['ما لقيتش ملفات مفهومة — الصيغة: app.js | 300 | 25'] };
    var totalKb = 0, unusedTotal = 0, heavy = [];
    files.forEach(function (f) { totalKb += f.kb; unusedTotal += f.unusedKb; if (f.unusedKb >= 50) heavy.push(f); });
    var unusedRatio = totalKb ? unusedTotal / totalKb : 0;
    var savedSec = r1(unusedTotal * 8 / 1000 / 10);
    var score = clamp10(10 - unusedRatio * 12 - heavy.length - invalid * 0.5);
    var notes = ['ملفات: ' + files.length + ' — حجم كلي: ' + Math.round(totalKb) + ' KB — غير مستخدم: ' + unusedTotal + ' KB (' + Math.round(unusedRatio * 100) + '%) — توفير عند الحذف: ~' + savedSec + ' ثانية على 10 Mbps'];
    heavy.slice(0, 5).forEach(function (f) { notes.push('⚠️ «' + f.name + '» فيه ' + f.unusedKb + ' KB غير مستخدم من ' + Math.round(f.kb) + ' — احذف الجزء الميت أو أجّل تحميله لحد ما يلزم'); });
    if (score >= 9) notes.push('✅ اللي بيتحمل بيشتغل — لا بايتات ميتة تذكر');
    if (heavy.length) notes.push('🔧 قائمة الحذف والتأجيل اتنسخت');
    return { ok: true, score: score, files: files.length, totalKb: Math.round(totalKb), unusedKb: unusedTotal, unusedRatio: r2(unusedRatio), heavy: heavy.length, savedSec: savedSec, invalid: invalid, planText: heavy.map(function (f) { return f.name + ': احذف أو أجّل ' + f.unusedKb + ' KB غير مستخدم (الاستخدام ' + f.used + '%)'; }).join('\n'), notes: notes };
  };

  // 433) البيانات المنظمة JSON-LD: محركات البحث بتقرأ الحقول الناقصة كصفحة ناقصة
  var LD_REQUIRED = {
    'videoobject': ['name', 'description', 'thumbnailurl', 'uploaddate', 'duration'],
    'article': ['headline', 'author', 'datepublished'],
    'faqpage': ['mainentity'],
    'product': ['name', 'offers'],
    'event': ['name', 'startdate', 'location']
  };
  L.jsonLd = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق البيانات — أول سطر: النوع | VideoObject، وبعده سطر لكل حقل: الحقل | القيمة'] };
    var type = null, fields = {}, invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var key = p[0].toLowerCase().replace(/\s+/g, '');
      if (key === 'النوع' || key === 'type' || key === '@type') { type = p[1]; return; }
      fields[key] = p[1];
    });
    if (!type) return { ok: false, notes: ['ما لقيتش سطر النوع — ابدأ بـ: النوع | VideoObject'] };
    var req = LD_REQUIRED[type.toLowerCase().replace(/\s+/g, '')] || null;
    var missing = [];
    if (req) req.forEach(function (r) { if (!fields[r]) missing.push(r); });
    var badDuration = false, badDate = false, insecureThumb = false;
    if (fields.duration && !/^PT(\d+H)?(\d+M)?(\d+S)?$/.test(fields.duration.toUpperCase())) badDuration = true;
    ['uploaddate', 'datepublished', 'startdate'].forEach(function (k) {
      if (fields[k] && isNaN(Date.parse(fields[k]))) badDate = true;
    });
    if (fields.thumbnailurl && fields.thumbnailurl.indexOf('https://') !== 0) insecureThumb = true;
    var obj = { '@context': 'https://schema.org', '@type': type };
    Object.keys(fields).forEach(function (k) { obj[k] = fields[k]; });
    var snippet = '<script type="application/ld+json">\n' + JSON.stringify(obj, null, 2) + '\n</' + 'script>';
    var score = clamp10(10 - missing.length * 2 - (badDuration ? 2 : 0) - (badDate ? 2 : 0) - (insecureThumb ? 1 : 0) - (req ? 0 : 1) - invalid * 0.5);
    var notes = ['النوع: ' + type + ' — حقول: ' + Object.keys(fields).length + ' — مطلوبة ناقصة: ' + missing.length + (missing.length ? ' (' + missing.join('، ') + ')' : '')];
    if (missing.length) notes.push('🚨 حقول مطلوبة ناقصة (' + missing.join('، ') + ') — النتيجة الغنية مش هتظهر من غيرها');
    if (badDuration) notes.push('⚠️ المدة «' + fields.duration + '» مش بصيغة ISO 8601 — الصح زي PT1M30S');
    if (badDate) notes.push('⚠️ تاريخ غير صالح — استخدم صيغة 2026-12-17');
    if (insecureThumb) notes.push('ℹ️ الصورة المصغرة مش https — محركات البحث ممكن تتجاهلها');
    if (!req) notes.push('ℹ️ نوع غير معروف عندي — اتدققت الصيغ العامة بس، راجع متطلبات النوع ده بنفسك');
    if (score >= 9) notes.push('✅ البيانات المنظمة كاملة الصيغ — جاهزة للصق في الصفحة');
    notes.push('🔧 كود JSON-LD اتنسخ');
    return { ok: true, score: score, type: type, missing: missing, badDuration: badDuration, badDate: badDate, insecureThumb: insecureThumb, invalid: invalid, snippetText: snippet, notes: notes };
  };

  // 434) استمرارية الإكسسوارات: كوباية تختفي مشهد وترجع من غير سبب بتفضح التركيب
  L.propsContinuity = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق المشاهد — سطر لكل مشهد: المشهد | الإكسسوارات مفصولة بفواصل | ملاحظة (اختياري)'] };
    var scenes = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var props = p[1].split(/[,،]/).map(function (x) { return normAr(x); }).filter(Boolean);
      scenes.push({ label: p[0], props: props, note: normAr(p[2] || '') });
    });
    if (scenes.length < 2) return { ok: false, notes: ['محتاج مشهدين على الأقل عشان الاستمرارية تبان'] };
    var allProps = {};
    scenes.forEach(function (s) { s.props.forEach(function (pr) { allProps[pr] = true; }); });
    var breaks = [], fleeting = [];
    Object.keys(allProps).forEach(function (pr) {
      var presence = scenes.map(function (s) { return s.props.indexOf(pr) !== -1; });
      var count = presence.filter(Boolean).length;
      if (count === 1) {
        var idx = presence.indexOf(true);
        if (idx > 0 && idx < scenes.length - 1 && !scenes[idx].note) fleeting.push({ prop: pr, scene: scenes[idx].label });
      }
      for (var i = 1; i < scenes.length; i++) {
        if (presence[i] && !presence[i - 1]) {
          var seenBefore = presence.slice(0, i).indexOf(true) !== -1;
          if (seenBefore && scenes[i].note.indexOf('عوده') === -1 && scenes[i].note.indexOf('جديد') === -1) {
            breaks.push({ prop: pr, scene: scenes[i].label });
          }
        }
      }
    });
    var score = clamp10(10 - breaks.length * 2.5 - fleeting.length - invalid * 0.5);
    var notes = ['مشاهد: ' + scenes.length + ' — إكسسوارات متتبعة: ' + Object.keys(allProps).length + ' — عودات بلا تفسير: ' + breaks.length + ' — ظهور وحيد في المنتصف: ' + fleeting.length];
    breaks.slice(0, 5).forEach(function (b) { notes.push('🚨 «' + b.prop + '» رجع في مشهد «' + b.scene + '» بعد غيابه بلا ملاحظة عودة — المشاهد هيلاحظ، ضيف سببًا بصريًا أو ملاحظة'); });
    fleeting.slice(0, 5).forEach(function (f) { notes.push('⚠️ «' + f.prop + '» ظهر في «' + f.scene + '» بس واختفى — لو مش مقصود كتفصيلة عابرة، خليه يستمر أو احذفه'); });
    if (score >= 9) notes.push('✅ كل إكسسوار بيظهر ويغيب بسبب — الاستمرارية سليمة');
    return { ok: true, score: score, scenes: scenes.length, props: Object.keys(allProps).length, breaks: breaks.length, fleeting: fleeting.length, invalid: invalid, notes: notes };
  };

  // 435) توقيت الترجمة: ترجمة تسبق الكلام بتحرق المفاجأة، وتتأخر بتضيّع المعنى
  L.captionTiming = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق المقاطع — سطر لكل مقطع: المقطع | بداية الكلام بالثواني | بداية الترجمة بالثواني'] };
    var segs = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var speech = num(p[1]), cap = num(p[2]);
      if (speech === null || cap === null || speech < 0 || cap < 0) { invalid++; return; }
      segs.push({ label: p[0], speech: speech, cap: cap, lag: r2(cap - speech) });
    });
    if (!segs.length) return { ok: false, notes: ['ما لقيتش مقاطع مفهومة — الصيغة: المقطع | 12.5 | 12.8'] };
    var late = segs.filter(function (s) { return s.lag > 0.5; });
    var early = segs.filter(function (s) { return s.lag < -0.3; });
    var avgLag = r2(segs.reduce(function (a, s) { return a + s.lag; }, 0) / segs.length);
    var worst = segs.slice().sort(function (a, b) { return Math.abs(b.lag) - Math.abs(a.lag); })[0];
    var score = clamp10(10 - late.length * 1.5 - early.length * 2 - (Math.abs(avgLag) > 0.3 ? 1 : 0) - invalid * 0.5);
    var notes = ['مقاطع: ' + segs.length + ' — متأخرة فوق 0.5 ث: ' + late.length + ' — سابقة للكلام فوق 0.3 ث: ' + early.length + ' — متوسط الانحراف: ' + avgLag + ' ث — أسوأ مقطع: «' + worst.label + '» بانحراف ' + worst.lag + ' ث'];
    if (early.length) notes.push('🚨 ' + early.length + ' ترجمة بتظهر قبل الكلام — القارئ هيعرف الجملة قبل ما تتقال، وده بيحرق المفاجآت');
    if (late.length) notes.push('⚠️ ' + late.length + ' ترجمة متأخرة عن صوتها — العين والأذن هيتخانقوا، قدّمها لبداية الكلام');
    if (score >= 9) notes.push('✅ الترجمة ماشية مع الصوت — لا سبق ولا تأخير');
    notes.push('🔧 توقيتات مصححة اتنسخت');
    return { ok: true, score: score, segments: segs.length, late: late.length, early: early.length, avgLag: avgLag, invalid: invalid, fixedText: segs.map(function (s) { return s.label + ' | ' + s.speech + ' | ' + s.speech; }).join('\n'), notes: notes };
  };

  // 436) وضوح التركيز: عنصر ياخد التركيز من غير أي علامة بصرية بيضيّع مستخدم الكيبورد
  L.focusVisibility = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['ما لقيتش عناصر قابلة للتركيز أقيس وضوحها'] };
    var els = samples.filter(function (s) { return s; });
    if (!els.length) return { ok: true, score: 10, elements: 0, invisible: 0, notes: ['ما فيش عناصر قابلة للتركيز', '✅ لا تركيز خفي'] };
    var flagged = [];
    els.forEach(function (s) {
      var hasOutline = s.outlineStyle && s.outlineStyle !== 'none' && (s.outlineWidth || 0) > 0;
      var bs = String(s.boxShadow || '').trim().toLowerCase();
      var hasShadow = !!bs && bs.indexOf('none') === -1;
      if (!hasOutline && !hasShadow) flagged.push({ label: s.label || 'عنصر' });
    });
    var score = clamp10(10 - flagged.length * 1.5);
    var notes = ['عناصر قابلة للتركيز مفحوصة: ' + els.length + ' — تركيزها غير مرئي: ' + flagged.length];
    flagged.slice(0, 6).forEach(function (f) { notes.push('⚠️ «' + f.label + '» بياخد التركيز من غير إطار ولا ظل — مستخدم الكيبورد مش هيعرف هو واقف فين، ضيف :focus-visible واضح'); });
    if (score >= 9) notes.push('✅ كل عنصر تركيزه باين — التنقل بالكيبورد آمن');
    return { ok: true, score: score, elements: els.length, invisible: flagged.length, flagged: flagged, notes: notes };
  };

  // 437) تعابير Cron: خانة واحدة غلط بتسكت مهمة مجدولة من غير ما حد يحس
  var CRON_FIELDS = [
    { name: 'الدقيقة', min: 0, max: 59 },
    { name: 'الساعة', min: 0, max: 23 },
    { name: 'يوم الشهر', min: 1, max: 31 },
    { name: 'الشهر', min: 1, max: 12 },
    { name: 'يوم الأسبوع', min: 0, max: 7 }
  ];
  function parseCronField(f, spec) {
    var set = {};
    var parts = f.split(',');
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i];
      var step = 1;
      var slash = part.indexOf('/');
      if (slash !== -1) {
        step = parseInt(part.slice(slash + 1), 10);
        if (isNaN(step) || step <= 0) return null;
        part = part.slice(0, slash);
      }
      var lo, hi;
      if (part === '*') { lo = spec.min; hi = spec.max; }
      else if (/^\d+-\d+$/.test(part)) { var ab = part.split('-'); lo = +ab[0]; hi = +ab[1]; }
      else if (/^\d+$/.test(part)) { lo = hi = +part; }
      else return null;
      if (lo < spec.min || hi > spec.max || lo > hi) return null;
      for (var v = lo; v <= hi; v += step) set[v] = true;
    }
    return set;
  }
  L.cronCheck = function (expr, baseMs) {
    var e = digits(String(expr || '')).trim();
    if (!e) return { ok: false, notes: ['اكتب تعبير Cron من 5 خانات — مثال: 26 17 * * *'] };
    var parts = e.split(/\s+/);
    if (parts.length !== 5) return { ok: false, notes: ['التعبير لازم 5 خانات (دقيقة ساعة يوم-شهر شهر يوم-أسبوع) — لقيت ' + parts.length] };
    var sets = [], bad = [];
    for (var i = 0; i < 5; i++) {
      var s = parseCronField(parts[i], CRON_FIELDS[i]);
      if (!s) bad.push(CRON_FIELDS[i].name + ' («' + parts[i] + '»)');
      sets.push(s);
    }
    if (bad.length) return { ok: false, notes: ['خانات غير صالحة: ' + bad.join('، ') + ' — راجع النطاقات: دقيقة 0-59، ساعة 0-23، يوم شهر 1-31، شهر 1-12، يوم أسبوع 0-7'] };
    var dowSet = sets[4];
    if (dowSet[7]) { dowSet[0] = true; }
    var base = (typeof baseMs === 'number') ? baseMs : Date.now();
    var runs = [];
    var cursor = new Date(base);
    cursor.setSeconds(0, 0);
    cursor = new Date(cursor.getTime() + 60000);
    var limit = 60 * 24 * 400;
    for (var step = 0; step < limit && runs.length < 3; step++) {
      var domMatch = !!sets[2][cursor.getDate()];
      var dowMatch = !!dowSet[cursor.getDay()];
      var dayOk;
      if (parts[2] !== '*' && parts[4] !== '*') dayOk = domMatch || dowMatch;
      else dayOk = domMatch && dowMatch;
      if (sets[0][cursor.getMinutes()] && sets[1][cursor.getHours()] && sets[3][cursor.getMonth() + 1] && dayOk) {
        runs.push(cursor.toISOString());
      }
      cursor = new Date(cursor.getTime() + 60000);
    }
    var never = runs.length === 0;
    var score = never ? 3 : 10;
    var notes = ['التعبير صالح في خاناته الخمس'];
    if (never) notes.push('🚨 التعبير صالح الشكل لكنه مش هيشتغل أبدًا خلال 400 يوم — غالبًا يوم شهر مستحيل في شهره (زي 31 فبراير)');
    else notes.push('⏰ أقرب 3 تشغيلات: ' + runs.map(function (r) { return r.slice(0, 16).replace('T', ' '); }).join('، '));
    if (score >= 9) notes.push('✅ الجدولة هتشتغل فعلًا — المواعيد القادمة محسوبة');
    return { ok: true, score: score, nextRuns: runs, never: never, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta87panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 431–437'); h.style.flex = '1';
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

  tool('431) متتبع الوعود المعلقة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل وعد — الوعد | الموعد | الحالة:\nتقرير الأرقام | 19:00 | معلق\nالشورت الجديد | 22:00 | معلق'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'تتبع الوعود'); var o = out(s);
    b.onclick = function () { var r = L.promiseTracker(t.value); scored(o, r); if (r.ok && r.pendingText) copy(r.pendingText, 'الوعود المعلقة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('432) مخطط حذف البايتات غير المستخدمة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ملف — الملف | KB | نسبة الاستخدام:\napp.js | 300 | 25\nstyle.css | 80 | 90'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'ابنِ خطة الحذف'); var o = out(s);
    b.onclick = function () { var r = L.unusedBytes(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'خطة الحذف اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('433) مدقق البيانات المنظمة JSON-LD (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'أول سطر النوع وبعده الحقول:\nالنوع | VideoObject\nname | عنوان الفيديو\nduration | PT1M30S'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق JSON-LD'); var o = out(s);
    b.onclick = function () { var r = L.jsonLd(t.value); scored(o, r); if (r.ok) copy(r.snippetText, 'كود JSON-LD اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('434) مدقق استمرارية الإكسسوارات (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الإكسسوارات | ملاحظة:\nالشارع | كوباية, مفتاح\nالبير | مفتاح\nالنهاية | كوباية, مفتاح'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الاستمرارية'); var o = out(s);
    b.onclick = function () { scored(o, L.propsContinuity(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('435) مدقق توقيت ظهور الترجمة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مقطع — المقطع | بداية الكلام | بداية الترجمة:\nافتتاحية | 0.2 | 0.3\nالانعكاس | 45.0 | 44.4'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق توقيت الترجمة'); var o = out(s);
    b.onclick = function () { var r = L.captionTiming(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'التوقيتات المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('436) فحص وضوح التركيز على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص وضوح التركيز'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('button, a[href], input, textarea, select, [tabindex]');
      var prev = document.activeElement;
      for (var i = 0; i < els.length && samples.length < 30; i++) {
        var e2 = els[i];
        if (wrap.contains(e2)) continue;
        try { e2.focus(); } catch (err) {}
        var cs = null;
        try { cs = window.getComputedStyle(e2); } catch (err) {}
        if (!cs) continue;
        var label = (e2.getAttribute('aria-label') || e2.textContent || e2.id).trim().slice(0, 24) || e2.tagName;
        samples.push({ label: label, outlineStyle: cs.outlineStyle, outlineWidth: parseFloat(cs.outlineWidth) || 0, boxShadow: cs.boxShadow });
      }
      if (prev && document.contains(prev)) { try { prev.focus(); } catch (err) {} }
      scored(o, L.focusVisibility(samples));
    };
    s.appendChild(b);
  });

  tool('437) مدقق تعابير Cron (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'تعبير Cron من 5 خانات:\n26 17 * * *'; t.style.minHeight = '55px';
    var b = el('button', 'ta22btn primary', 'دقق تعبير Cron'); var o = out(s);
    b.onclick = function () { scored(o, L.cronCheck(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta87drawerSec')) return;
    var sec = el('div'); sec.id = 'ta87drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 431–437');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta87drawerSec')) clearInterval(iv); }, 500);
})();
