// ta-pro74-v1 — hourly 2026-12-17 02:26 Cairo: items 340-346
// 340 step-by-step arithmetic verifier (quality: مدقق الحسابات خطوة بخطوة),
// 341 page-weight load budget (speed: ميزانية وزن الصفحة وزمن التحميل),
// 342 link harvest + classify (browsing: حصاد الروابط وتصنيفها),
// 343 daily publish-slot planner (production: مخطط مواعيد نشر اليوم),
// 344 character-consistency checker (production: اتساق الشخصية بين المشاهد),
// 345 live font-size audit (interface: فحص أحجام الخطوط على الجهاز),
// 346 production filename auditor (tools: مدقق أسماء ملفات الإنتاج).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro74-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }

  // 340) مدقق الحسابات: كل سطر «أ عملية ب = ج» يتحسب من جديد ويتقارن
  L.arithCheck = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الحسابات — سطر لكل خطوة بصيغة: 997516 / 24 = 41563'] };
    var re = /(-?\d[\d,.]*)\s*([+\-xX×*\/÷])\s*(-?\d[\d,.]*)\s*=\s*(-?\d[\d,.]*)/;
    var results = []; var bad = 0; var parsed = 0;
    ls.forEach(function (ln) {
      var m = digits(ln).match(re);
      if (!m) return;
      parsed++;
      var a = parseFloat(m[1].replace(/,/g, '')); var b = parseFloat(m[3].replace(/,/g, ''));
      var claimed = parseFloat(m[4].replace(/,/g, ''));
      var op = m[2]; var exp = null;
      if (op === '+') exp = a + b;
      else if (op === '-') exp = a - b;
      else if (op === '/' || op === '÷') exp = b === 0 ? null : a / b;
      else exp = a * b;
      if (exp === null) { results.push({ line: ln, ok: false, note: '❌ قسمة على صفر في: ' + ln }); bad++; return; }
      var tol = Math.max(0.01, Math.abs(exp) * 0.005);
      var okEq = Math.abs(exp - claimed) <= tol;
      if (!okEq) bad++;
      results.push({ line: ln, ok: okEq, expected: r2(exp), claimed: claimed,
        note: okEq ? '✅ ' + ln : '❌ ' + ln + ' — الصح ' + r2(exp) + ' (فرق ' + r2(Math.abs(exp - claimed)) + ')' });
    });
    if (!parsed) return { ok: false, notes: ['ما لقيتش ولا معادلة — الصيغة: رقم عملية رقم = رقم (العمليات + − × ÷)'] };
    var score = clamp10((parsed - bad) / parsed * 10);
    var notes = ['معادلات اتفحصت: ' + parsed + ' — صح: ' + (parsed - bad) + ' — غلط: ' + bad];
    results.slice(0, 8).forEach(function (r) { notes.push(r.note); });
    if (!bad) notes.push('✅ كل خطوة حسابية سليمة — الأرقام دي تقدر تطلع في تقرير');
    else notes.push('⚠️ صلّح الأسطر الغلط قبل ما الأرقام تطلع — غلطة حساب واحدة بتضرب مصداقية التقرير كله');
    return { ok: true, score: score, parsed: parsed, bad: bad, results: results, notes: notes };
  };

  // 341) ميزانية وزن الصفحة: حجم كل ملف ← زمن تحميل فعلي على 4G/3G وتوفير الضغط
  L.pageWeight = function (text, budgetKB) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الملفات — سطر لكل ملف: الاسم والحجم (مثال: ta-pro74.js 24) والحجم بالكيلوبايت، أو اكتب MB بعد الرقم'] };
    var budget = num(budgetKB) || 1500;
    var files = [];
    ls.forEach(function (ln) {
      var m = digits(ln).match(/^(.*?)[\s:]+(-?\d[\d,.]*)\s*(kb|mb|كيلوبايت|ميجا)?\s*$/i);
      if (!m) return;
      var v = parseFloat(m[2].replace(/,/g, ''));
      if (isNaN(v) || v < 0) return;
      var unit = (m[3] || 'kb').toLowerCase();
      var kb = (unit === 'mb' || unit === 'ميجا') ? v * 1024 : v;
      files.push({ name: (m[1] || 'ملف').trim(), kb: r1(kb) });
    });
    if (!files.length) return { ok: false, notes: ['ما قدرتش أقرأ أي سطر — الصيغة: اسم الملف وبعده الحجم (مثال: index.html 180)'] };
    var total = files.reduce(function (s, f) { return s + f.kb; }, 0);
    var sorted = files.slice().sort(function (a, b) { return b.kb - a.kb; });
    var textKB = files.filter(function (f) { return /\.(js|css|html|json|txt|svg)$/i.test(f.name); })
      .reduce(function (s, f) { return s + f.kb; }, 0);
    var gzipSaving = r1(textKB * 0.65);
    var t4 = r1(total * 8 / 5000); var t3 = r1(total * 8 / 400);
    var over = total > budget;
    var score = clamp10(over ? Math.max(1, 10 - (total - budget) / budget * 10) : 10 - Math.max(0, (total / budget - 0.6)) * 5);
    var notes = ['ملفات: ' + files.length + ' — الوزن الكلي: ' + r1(total) + 'KB من ميزانية ' + budget + 'KB (' + r1(total / budget * 100) + '٪)'];
    notes.push('⏱️ زمن التحميل التقريبي: 4G ≈ ' + t4 + ' ثانية — 3G ≈ ' + t3 + ' ثانية');
    sorted.slice(0, 3).forEach(function (f) { notes.push('📦 ' + f.name + ': ' + f.kb + 'KB (' + r1(f.kb / total * 100) + '٪ من الوزن)'); });
    if (gzipSaving > 0) notes.push('🗜️ ضغط gzip للنصوص (JS/CSS/HTML) يوفّر ≈ ' + gzipSaving + 'KB — الوزن يبقى ' + r1(total - gzipSaving) + 'KB');
    if (over) notes.push('❌ فوق الميزانية بـ ' + r1(total - budget) + 'KB — ابدأ بأكبر ملف فوق، هو أسرع مكسب');
    else notes.push('✅ جوه الميزانية — الصفحة تفتح بسرعة على موبايل ببيانات عادية');
    return { ok: true, score: score, totalKB: r1(total), files: files, t4g: t4, t3g: t3, gzipSaving: gzipSaving, notes: notes };
  };

  // 342) حصاد الروابط: استخراج كل الروابط من نص، إزالة التكرار، تصنيف النوع
  L.linkHarvest = function (text) {
    var t = String(text || '');
    if (t.trim().length < 10) return { ok: false, notes: ['الصق النص اللي فيه الروابط — هطلّع كل رابط وأصنّفه وأنضّف التكرار'] };
    var re = /(https?:\/\/[^\s<>"'\)\]]+|www\.[^\s<>"'\)\]]+)/g;
    var raw = t.match(re) || [];
    if (!raw.length) return { ok: false, notes: ['مفيش ولا رابط في النص — الروابط لازم تبدأ بـ http أو www'] };
    function clean(u) { return u.replace(/[.,،؛:!?؟»«]+$/, ''); }
    function stripTrack(u) {
      var x = clean(u);
      var parts = x.split('#'); var frag = parts.length > 1 ? '#' + parts.slice(1).join('#') : '';
      var q = parts[0].split('?');
      if (q.length > 1) {
        var keep = q[1].split('&').filter(function (p) { return !/^(utm_|fbclid|gclid|ref=|si=)/.test(p); });
        x = q[0] + (keep.length ? '?' + keep.join('&') : '');
      }
      return x + frag;
    }
    function keyOf(u) {
      var x = clean(u).toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '');
      x = x.split('#')[0];
      var parts = x.split('?');
      if (parts[1]) {
        var keep = parts[1].split('&').filter(function (p) { return !/^(utm_|fbclid|gclid|ref=|si=)/.test(p); });
        x = parts[0] + (keep.length ? '?' + keep.join('&') : '');
      }
      return x.replace(/\/$/, '');
    }
    function domainOf(u) { var m = clean(u).toLowerCase().match(/^(?:https?:\/\/)?(?:www\.)?([^\/:?#]+)/); return m ? m[1] : ''; }
    function classify(d) {
      if (/(youtube\.com|youtu\.be|tiktok\.com|vimeo\.com|dailymotion)/.test(d)) return 'فيديو';
      if (/(facebook\.com|instagram\.com|threads\.net|twitter\.com|x\.com|telegram|t\.me|whatsapp)/.test(d)) return 'سوشيال';
      if (/(\.gov(\.|$)|gov\.eg|\.edu(\.|$)|\.mil(\.|$))/.test(d)) return 'رسمي';
      if (/(github\.com|gitlab|stackoverflow|npmjs|pypi)/.test(d)) return 'كود/تقني';
      if (/(wikipedia\.org| Britannica)/i.test(d)) return 'مرجعي';
      return 'أخرى';
    }
    var seen = {}; var uniq = []; var dups = 0;
    raw.forEach(function (u) {
      var k = keyOf(u);
      if (seen[k]) { dups++; return; }
      seen[k] = 1;
      var d = domainOf(u);
      uniq.push({ url: stripTrack(u), domain: d, type: classify(d) });
    });
    var domains = {}; uniq.forEach(function (x) { domains[x.domain] = 1; });
    var byType = {}; uniq.forEach(function (x) { byType[x.type] = (byType[x.type] || 0) + 1; });
    var score = clamp10(10 - Math.min(5, dups) - (uniq.length && Object.keys(domains).length === 1 && uniq.length > 3 ? 3 : 0));
    var notes = ['روابط اتلقطت: ' + raw.length + ' — فريدة بعد التنضيف: ' + uniq.length + ' — مكررة اتشالت: ' + dups + ' — نطاقات مختلفة: ' + Object.keys(domains).length];
    Object.keys(byType).forEach(function (ty) { notes.push('🏷️ ' + ty + ': ' + byType[ty]); });
    uniq.slice(0, 6).forEach(function (x) { notes.push('🔗 [' + x.type + '] ' + x.domain); });
    if (Object.keys(domains).length === 1 && uniq.length > 3) notes.push('⚠️ كل الروابط من نطاق واحد — التنويع بيقوّي أي تقرير أو بحث');
    notes.push('✅ القائمة النضيفة اتنسخت — الصقها في التقرير أو الغرفة على طول');
    var copyText = uniq.map(function (x) { return x.url; }).join('\n');
    return { ok: true, score: score, found: raw.length, uniq: uniq, dups: dups, domains: Object.keys(domains).length, notes: notes, copyText: copyText };
  };

  // 343) مخطط مواعيد النشر: كل موعد فاضل له قد إيه، وهل الشغل يلحق؟
  L.slotPlan = function (slotsText, nowText, needMin) {
    var ls = lines(String(slotsText || '').replace(/،/g, '\n').replace(/,/g, '\n'));
    if (!ls.length) return { ok: false, notes: ['اكتب المواعيد — سطر لكل موعد بصيغة 16:15 وممكن اسم بعده (مثال: 16:15 شورت أول)'] };
    function toMin(s) {
      var m = digits(s).match(/(\d{1,2})[:.](\d{2})/);
      if (!m) return null;
      var h = parseInt(m[1], 10); var mi = parseInt(m[2], 10);
      if (h > 23 || mi > 59) return null;
      return h * 60 + mi;
    }
    var now = toMin(nowText || '');
    if (now === null) return { ok: false, notes: ['اكتب الوقت الحالي بصيغة 14:30 عشان أحسب الفاضل لكل موعد'] };
    var need = num(needMin) || 45;
    var slots = [];
    ls.forEach(function (ln) {
      var t = toMin(ln);
      if (t === null) return;
      var name = ln.replace(/^\s*\d{1,2}[:.]\d{2}\s*[-–—:]?\s*/, '').trim() || 'نشر';
      slots.push({ time: t, name: name, until: t - now, slack: t - now - need });
    });
    if (!slots.length) return { ok: false, notes: ['ما لقيتش مواعيد صالحة — الصيغة 16:15 (ساعة:دقائق)'] };
    slots.sort(function (a, b) { return a.time - b.time; });
    var okCount = 0; var notes = [];
    slots.forEach(function (s) {
      var hh = String(Math.floor(s.time / 60)).padStart(2, '0') + ':' + String(s.time % 60).padStart(2, '0');
      if (s.until < 0) notes.push('⏰ ' + hh + ' ' + s.name + ': الموعد عدى من ' + (-s.until) + ' دقيقة — اتسجل فوات، ما يتعوّضش بالكلام');
      else if (s.slack >= 0) { okCount++; notes.push('✅ ' + hh + ' ' + s.name + ': فاضل ' + s.until + ' دقيقة، الشغل محتاج ' + need + ' — هامش أمان ' + s.slack + ' دقيقة'); }
      else notes.push('⚠️ ' + hh + ' ' + s.name + ': فاضل ' + s.until + ' دقيقة والشغل محتاج ' + need + ' — ناقص ' + (-s.slack) + ' دقيقة، ابدأ دلوقتي أو قلّل النطاق');
    });
    var score = clamp10(okCount / slots.length * 10);
    notes.unshift('مواعيد: ' + slots.length + ' — تلحق بهامش: ' + okCount + ' (زمن تجهيز محسوب: ' + need + ' دقيقة للواحد)');
    return { ok: true, score: score, slots: slots, okCount: okCount, notes: notes };
  };

  // 344) اتساق الشخصية: نفس الشخص بنفس الوصف في كل مشهد؟
  var COLORS = ['احمر', 'أحمر', 'ازرق', 'أزرق', 'اخضر', 'أخضر', 'اسود', 'أسود', 'ابيض', 'أبيض', 'اصفر', 'أصفر', 'بني', 'رمادي', 'وردي', 'ذهبي', 'فضي', 'برتقالي', 'بنفسجي'];
  var CLOTH = ['قميص', 'فستان', 'جاكيت', 'عباية', 'عبايه', 'بدلة', 'بدله', 'تيشيرت', 'حجاب', 'جلباب', 'جلابية', 'بنطلون', 'تنورة', 'معطف', 'كاب', 'طاقية'];
  var AGES = ['طفل', 'طفلة', 'شاب', 'شابة', 'عجوز', 'عجوزة', 'رجل', 'ست', 'بنت', 'ولد', 'مراهق', 'رضيع'];
  function hasWord(text, w) {
    var t = ' ' + String(text || '').replace(/[.,،!?؟:؛"«»()\-–—\[\]\n]/g, ' ') + ' ';
    return t.indexOf(' ' + w + ' ') >= 0 || t.indexOf(' ' + w + 'ال ') >= 0 || t.indexOf('ال' + w + ' ') >= 0;
  }
  L.charConsistency = function (text) {
    var ls = lines(text);
    if (ls.length < 2) return { ok: false, notes: ['الصق برومبتات المشاهد — سطر لكل مشهد (مشهدين على الأقل)'] };
    function pick(list, s) { for (var i = 0; i < list.length; i++) if (hasWord(s, list[i])) return list[i]; return null; }
    var scenes = ls.map(function (ln, i) {
      return { n: i + 1, color: pick(COLORS, ln), cloth: pick(CLOTH, ln), age: pick(AGES, ln) };
    });
    function modal(key) {
      var c = {};
      scenes.forEach(function (s) { if (s[key]) c[s[key]] = (c[s[key]] || 0) + 1; });
      var best = null; var bn = 0;
      Object.keys(c).forEach(function (k) { if (c[k] > bn) { bn = c[k]; best = k; } });
      return best;
    }
    var mc = modal('color'); var mcl = modal('cloth'); var ma = modal('age');
    var issues = []; var clean = 0;
    scenes.forEach(function (s) {
      var bad = false;
      if (!s.color && !s.cloth && !s.age) { issues.push('⚠️ مشهد ' + s.n + ': مفيهوش وصف شخصية أصلًا — المحرك هيخترع شخص جديد'); bad = true; }
      if (mc && s.color && s.color !== mc) { issues.push('❌ مشهد ' + s.n + ': لون «' + s.color + '» ضد الغالب «' + mc + '» — نفس الشخص لازم يفضل بنفس اللون'); bad = true; }
      if (mcl && s.cloth && s.cloth !== mcl) { issues.push('⚠️ مشهد ' + s.n + ': لبس «' + s.cloth + '» ضد الغالب «' + mcl + '» — لو مش تغيير مقصود في القصة، وحّده'); bad = true; }
      if (ma && s.age && s.age !== ma) { issues.push('❌ مشهد ' + s.n + ': سن «' + s.age + '» ضد الغالب «' + ma + '» — الشخص كبر أو صغر من غير سبب'); bad = true; }
      if (!bad) clean++;
    });
    var anchor = [ma, mcl, mc].filter(Boolean).join(' + ') || 'مش باين';
    var score = clamp10(clean / scenes.length * 10);
    var notes = ['مشاهد: ' + scenes.length + ' — متسقة: ' + clean + ' — مرساة الشخصية الغالبة: ' + anchor];
    issues.slice(0, 8).forEach(function (x) { notes.push(x); });
    if (!issues.length) notes.push('✅ الشخصية ثابتة من أول مشهد لآخره — كرر المرساة دي حرفيًا في كل برومبت جديد');
    else notes.push('🔧 الإصلاح: الصق المرساة «' + anchor + '» في أول كل مشهد ناقص أو متضارب، من غير ما تعيد كتابة المشهد');
    return { ok: true, score: score, scenes: scenes, issues: issues, anchor: anchor, notes: notes, copyText: anchor };
  };

  // 345) فحص أحجام الخطوط: نصوص أصغر من 12px على الموبايل ما تتقراش
  L.fontAudit = function (samples) {
    if (!Array.isArray(samples) || !samples.length) return { ok: false, notes: ['مفيش عينات نص اتقاست — شغّل الفحص من الصفحة نفسها'] };
    var sizes = samples.map(function (s) { return num(s && s.size); }).filter(function (x) { return x !== null && x > 0; });
    if (!sizes.length) return { ok: false, notes: ['العينات مفيهاش أحجام صالحة'] };
    var small = samples.filter(function (s) { var v = num(s && s.size); return v !== null && v < 12; });
    var sorted = sizes.slice().sort(function (a, b) { return a - b; });
    var median = sorted[Math.floor(sorted.length / 2)];
    var score = clamp10(10 - Math.min(6, small.length) - (median < 13 ? 2 : 0));
    var notes = ['عناصر نص اتقاست: ' + sizes.length + ' — أصغر حجم: ' + sorted[0] + 'px — الوسيط: ' + median + 'px — تحت 12px: ' + small.length];
    small.slice(0, 5).forEach(function (s) { notes.push('⚠️ نص صغير ' + num(s.size) + 'px' + (s.text ? ': «' + String(s.text).slice(0, 30) + '»' : '')); });
    if (!small.length) notes.push('✅ كل النصوص 12px أو أكبر — تتقرا على الموبايل من غير تقريب');
    else notes.push('🔧 ارفع النصوص الصغيرة لـ 12.5px على الأقل — دي أرخص ترقية وضوح');
    return { ok: true, score: score, count: sizes.length, small: small.length, median: median, min: sorted[0], notes: notes };
  };

  // 346) مدقق أسماء ملفات الإنتاج: هوية الملف لازم تبقى واضحة من اسمه
  L.fileAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق أسماء الملفات — سطر لكل ملف (مثال: story15_v03.mp4)'] };
    var EXT = ['mp4', 'mp3', 'wav', 'srt', 'png', 'jpg', 'jpeg', 'txt', 'json', 'md', 'webp', 'webm'];
    var seen = {}; var results = []; var clean = 0;
    var versions = {};
    ls.forEach(function (name) {
      var issues = [];
      var base = name.split(/[\\/]/).pop();
      if (/\s/.test(base)) issues.push('فيه مسافات');
      if (/[\u0600-\u06FF]/.test(base)) issues.push('فيه عربي — الأدوات والرفع بيتلخبطوا');
      var dot = base.lastIndexOf('.');
      var ext = dot > 0 ? base.slice(dot + 1).toLowerCase() : '';
      if (!ext || EXT.indexOf(ext) < 0) issues.push('امتداد مش معروف أو ناقص');
      var stem = dot > 0 ? base.slice(0, dot) : base;
      var vm = stem.match(/[_-]v(\d+)$/i) || stem.match(/[_-](\d{2,})$/);
      if (!vm) issues.push('مفيهوش رقم إصدار (_v03)');
      if (seen[base.toLowerCase()]) issues.push('اسم مكرر');
      seen[base.toLowerCase()] = 1;
      if (vm) {
        var fam = stem.replace(/[_-]v?\d+$/i, '');
        versions[fam] = versions[fam] || [];
        versions[fam].push(parseInt(vm[1], 10));
      }
      var fixed = base.replace(/\s+/g, '_');
      if (!/[\u0600-\u06FF]/.test(fixed) && !vm && ext) fixed = fixed.slice(0, dot) + '_v01.' + ext;
      if (!issues.length) clean++;
      results.push({ name: name, ok: !issues.length, issues: issues, fixed: fixed });
    });
    var notes = ['ملفات: ' + ls.length + ' — نضيفة: ' + clean + ' — محتاجة إصلاح: ' + (ls.length - clean)];
    results.filter(function (r) { return !r.ok; }).slice(0, 8).forEach(function (r) {
      notes.push('⚠️ ' + r.name + ': ' + r.issues.join('، ') + (r.fixed !== r.name ? ' ← اقتراح: ' + r.fixed : ''));
    });
    Object.keys(versions).forEach(function (fam) {
      var vs = versions[fam].slice().sort(function (a, b) { return a - b; });
      for (var i = 1; i < vs.length; i++) {
        if (vs[i] === vs[i - 1]) notes.push('❌ عائلة «' + fam + '» فيها إصدار v' + vs[i] + ' مكرر — ملفين بنفس الهوية، واحد فيهم هيتلخبط في النشر');
      }
    });
    if (clean === ls.length) notes.push('✅ كل الأسماء نضيفة ومرقمة — أي ملف يتعرف من اسمه قبل ما يتفتح');
    var copyText = results.map(function (r) { return r.fixed; }).join('\n');
    return { ok: true, score: clamp10(clean / ls.length * 10), results: results, clean: clean, notes: notes, copyText: copyText };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta74panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 340–346'); h.style.flex = '1';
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

  tool('340) مدقق الحسابات خطوة بخطوة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل معادلة — مثال:\n997516 / 24 = 41563\n1400 + 499 = 1899'; t.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'دقق الحسابات'); var o = out(s);
    b.onclick = function () { scored(o, L.arithCheck(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('341) ميزانية وزن الصفحة وزمن التحميل (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ملف: الاسم والحجم بالكيلوبايت — مثال:\nindex.html 180\nta-pro74.js 24\nicon-512.png 90'; t.style.minHeight = '70px';
    var bd = el('input'); bd.placeholder = 'الميزانية KB (الافتراضي 1500)'; bd.inputMode = 'decimal';
    var b = el('button', 'ta22btn primary', 'احسب الوزن'); var o = out(s);
    b.onclick = function () { scored(o, L.pageWeight(t.value, bd.value)); };
    s.appendChild(t); s.appendChild(bd); s.appendChild(b);
  });

  tool('342) حصاد الروابط وتصنيفها (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق أي نص فيه روابط — هطلعها كلها، أشيل المكرر، وأصنفها'; t.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'احصد الروابط'); var o = out(s);
    b.onclick = function () { var r = L.linkHarvest(t.value); scored(o, r); if (r.ok) copy(r.copyText, 'القائمة النضيفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('343) مخطط مواعيد نشر اليوم (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل موعد — مثال:\n16:15 شورت أول\n20:00 شورت تاني\n22:00 رعب'; t.style.minHeight = '65px';
    var now = el('input'); now.placeholder = 'الوقت الحالي (مثال 14:30)'; now.inputMode = 'numeric';
    var need = el('input'); need.placeholder = 'دقائق تجهيز الواحد (الافتراضي 45)'; need.inputMode = 'decimal';
    var b = el('button', 'ta22btn primary', 'خطط اليوم'); var o = out(s);
    b.onclick = function () { scored(o, L.slotPlan(t.value, now.value, need.value)); };
    s.appendChild(t); s.appendChild(now); s.appendChild(need); s.appendChild(b);
  });

  tool('344) اتساق الشخصية بين المشاهد (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد فيه وصف الشخصية — مثال:\nشاب لابس قميص أزرق في السوق\nنفس الشاب بقميص أزرق بيجري'; t.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'افحص الاتساق'); var o = out(s);
    b.onclick = function () { var r = L.charConsistency(t.value); scored(o, r); if (r.ok && r.anchor !== 'مش باين') copy(r.copyText, 'مرساة الشخصية اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('345) فحص أحجام الخطوط على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'قيس الخطوط دلوقتي'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('body *');
      for (var i = 0; i < els.length && samples.length < 300; i++) {
        var e = els[i];
        var txt = '';
        for (var j = 0; j < e.childNodes.length; j++) { if (e.childNodes[j].nodeType === 3) txt += e.childNodes[j].textContent; }
        if (!txt.trim()) continue;
        var r = e.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        samples.push({ size: parseFloat(getComputedStyle(e).fontSize), text: txt.trim() });
      }
      scored(o, L.fontAudit(samples));
    };
    s.appendChild(b);
  });

  tool('346) مدقق أسماء ملفات الإنتاج (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ملف — مثال:\nstory15_v03.mp4\nranking best.mp4'; t.style.minHeight = '65px';
    var b = el('button', 'ta22btn primary', 'دقق الأسماء'); var o = out(s);
    b.onclick = function () { var r = L.fileAudit(t.value); scored(o, r); if (r.ok) copy(r.copyText, 'الأسماء المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta74drawerSec')) return;
    var sec = el('div'); sec.id = 'ta74drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 340–346');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta74drawerSec')) clearInterval(iv); }, 500);
})();
