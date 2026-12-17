// ta-pro77-v1 — hourly 2026-12-17 05:26 Cairo: items 361-367
// 361 unit-conversion audit (quality: مدقق تحويلات الوحدات),
// 362 static-cache planner (speed: مخطط كاش الملفات الثابتة),
// 363 link syntax audit (browsing: فاحص صياغة الروابط),
// 364 shot-variety audit (production: مدقق تنوع اللقطات),
// 365 title-promise audit (production: مدقق وعد العنوان),
// 366 live image audit (interface: فحص الصور على الجهاز),
// 367 number-separator audit (quality: مدقق فواصل الأعداد).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro77-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }

  // 361) تحويلات الوحدات: الدقيقة ٦٠ ثانية مش ١٠٠ — الغلط في العامل بيبوّظ أي خطة
  var UNITS = [
    { group: 'time', base: 'ثانية', map: { 'ثانية': 1, 'ثواني': 1, 'ثوان': 1, 'ث': 1, 'sec': 1, 's': 1, 'دقيقة': 60, 'دقائق': 60, 'دقيقه': 60, 'min': 60, 'ساعة': 3600, 'ساعات': 3600, 'hour': 3600, 'h': 3600 } },
    { group: 'size', base: 'KB', map: { 'kb': 1, 'كيلوبايت': 1, 'mb': 1024, 'ميجا': 1024, 'ميجابايت': 1024, 'gb': 1048576, 'جيجا': 1048576, 'جيجابايت': 1048576, 'tb': 1073741824 } },
    { group: 'length', base: 'متر', map: { 'متر': 1, 'أمتار': 1, 'm': 1, 'سم': 0.01, 'سنتيمتر': 0.01, 'cm': 0.01, 'كم': 1000, 'كيلومتر': 1000, 'km': 1000 } }
  ];
  function parseQty(s) {
    var d = digits(s || '');
    var m = d.match(/(-?\d[\d,.]*)\s*([^\d\s|]+)?/);
    if (!m) return null;
    var v = parseFloat(m[1].replace(/,/g, ''));
    var u = (m[2] || '').trim().toLowerCase();
    for (var i = 0; i < UNITS.length; i++) {
      if (Object.prototype.hasOwnProperty.call(UNITS[i].map, u)) return { value: v, unit: u, factor: UNITS[i].map[u], group: UNITS[i].group };
    }
    return { value: v, unit: u, factor: null, group: null };
  }
  L.unitAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق التحويلات — سطر لكل تحويل بصيغة: 2.5 دقيقة | 150 ثانية'] };
    var results = []; var bad = 0; var parsed = 0;
    ls.forEach(function (ln) {
      var parts = ln.split('|');
      if (parts.length < 2) return;
      var a = parseQty(parts[0]); var b = parseQty(parts.slice(1).join('|'));
      if (!a || !b || a.factor === null || b.factor === null) return;
      parsed++;
      if (a.group !== b.group) {
        bad++;
        results.push({ line: ln, ok: false, expected: null, note: '❌ ' + ln + ' — وحدتان من مجموعتين مختلفتين، مفيش تحويل بينهم' });
        return;
      }
      var expected = a.value * a.factor / b.factor;
      var tol = Math.max(Math.abs(expected) * 0.01, 0.51);
      var okEq = Math.abs(b.value - expected) <= tol;
      if (!okEq) bad++;
      var ratio = expected !== 0 ? r2(b.value / expected) : 0;
      var hint = '';
      if (!okEq && Math.abs(ratio - 100 / 60) < 0.05) hint = ' — شكلك ضربت في ١٠٠ بدل ٦٠';
      else if (!okEq && Math.abs(ratio - 1000 / 1024) < 0.02) hint = ' — خلط بين ١٠٠٠ و١٠٢٤ في أحجام الملفات';
      else if (!okEq && Math.abs(ratio - 10) < 0.1) hint = ' — صفر زيادة أو ناقص (عامل ١٠)';
      results.push({
        line: ln, ok: okEq, expected: r2(expected),
        note: okEq ? '✅ ' + ln + ' — تحويل سليم' : '❌ ' + ln + ' — الصح ' + r2(expected) + ' ' + b.unit + hint
      });
    });
    if (!parsed) return { ok: false, notes: ['ما لقيتش تحويلات مفهومة — الصيغة: قيمة وحدة | قيمة وحدة (مثال: 2.5 دقيقة | 150 ثانية)'] };
    var notes = ['تحويلات اتفحصت: ' + parsed + ' — سليمة: ' + (parsed - bad) + ' — غلط: ' + bad];
    results.slice(0, 8).forEach(function (r) { notes.push(r.note); });
    if (!bad) notes.push('✅ كل التحويلات بعواملها الصح — الخطط المبنية عليها سليمة');
    else notes.push('⚠️ صلّح التحويلات الغلط قبل ما تبني عليها مواعيد أو أحجام — عامل واحد غلط بيحرّف الخطة كلها');
    return { ok: true, score: clamp10((parsed - bad) / parsed * 10), parsed: parsed, bad: bad, results: results, notes: notes };
  };

  // 362) مخطط الكاش: كل زيارة من غير كاش بتعيد تنزيل نفس الملفات
  L.cachePlan = function (text, visitsText, hitText) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الملفات الثابتة — سطر لكل ملف بصيغة: الاسم | الحجم KB'] };
    var files = []; var totalKB = 0;
    ls.forEach(function (ln) {
      var parts = ln.split('|');
      var size = num(parts.length > 1 ? parts.slice(1).join('|') : ln);
      if (size === null || size <= 0) return;
      var name = parts.length > 1 ? parts[0].trim() : ('ملف ' + (files.length + 1));
      files.push({ name: name, kb: size });
      totalKB += size;
    });
    if (!files.length) return { ok: false, notes: ['ما لقيتش أحجام صالحة — الصيغة: الاسم | الحجم بالكيلوبايت'] };
    var visits = num(visitsText) || 20; if (visits <= 0) visits = 20;
    var hit = num(hitText); if (hit === null || hit < 0 || hit > 100) hit = 80;
    var savedKB = totalKB * visits * hit / 100;
    var savedMB = r1(savedKB / 1024);
    var secsPerVisit = r2(totalKB * 8 / 10000); // 10 Mbps ≈ 1250 KB/s → KB*8/10000 s
    var savedSecsVisit = r2(secsPerVisit * hit / 100);
    var big = files.filter(function (f) { return f.kb >= 200; });
    var score = clamp10(4 + Math.min(4, savedMB >= 50 ? 4 : savedMB >= 10 ? 3 : savedMB >= 2 ? 2 : 1) + (big.length ? 2 : 0));
    var notes = ['ملفات: ' + files.length + ' — الحجم الكلي: ' + Math.round(totalKB) + ' KB — زيارات/يوم: ' + visits + ' — نسبة إصابة الكاش: ' + hit + '%'];
    notes.push('💾 توفير يومي: ' + savedMB + ' MB تنزيل — و' + savedSecsVisit + ' ثانية من كل زيارة على 10 Mbps');
    files.slice().sort(function (a, b) { return b.kb - a.kb; }).slice(0, 5).forEach(function (f) {
      notes.push('📄 ' + f.name + ': ' + Math.round(f.kb) + ' KB' + (f.kb >= 200 ? ' — كاش أولًا بلا نقاش' : ''));
    });
    if (big.length) notes.push('🎯 ' + big.length + ' ملف فوق ٢٠٠ KB — دول أولوية الكاش؛ الباقي كاشه مكسب صغير');
    notes.push('⚠️ الكاش من غير بصمة إصدار في اسم الملف أو نسخة خدمة بيقدّم نسخ قديمة — اربطه برقم الإصدار');
    if (savedMB < 2) notes.push('ℹ️ التوفير اليومي صغير — الكاش هنا راحة مش ضرورة، ركّز على حجم الصفحة نفسه');
    else notes.push('✅ التوفير يستاهل — فعّل كاش الملفات الثابتة مع تجديد عند كل إصدار');
    var copyText = files.filter(function (f) { return f.kb >= 50; }).map(function (f) { return f.name; }).join('\n');
    return { ok: true, score: score, files: files, totalKB: Math.round(totalKB), savedMB: savedMB, savedSecsVisit: savedSecsVisit, big: big.length, notes: notes, copyText: copyText };
  };

  // 363) صياغة الروابط: رابط شكله صح بس مكسور في التفاصيل بيضيّع الوصول
  L.linkSyntax = function (text) {
    var raw = String(text || '');
    if (!raw.trim()) return { ok: false, notes: ['الصق النص أو الروابط — سطر لكل رابط أو نص فيه روابط'] };
    var tokens = raw.split(/\s+/).filter(function (t) { return /(https?:\/\/|www\.)/i.test(t); });
    if (!tokens.length) return { ok: false, notes: ['ما لقيتش روابط في النص — لازم تبدأ بـ http أو www'] };
    var results = []; var bad = 0;
    tokens.forEach(function (tok) {
      var issues = [];
      var glued = /[.,،؛:!?؟)\]]$/.test(tok);
      if (glued) issues.push('علامة ترقيم ملزوقة في آخر الرابط — هتكسر الوصول');
      var clean = tok.replace(/[.,،؛:!?؟)\]]+$/, '');
      if (/^www\./i.test(clean)) issues.push('من غير مخطط https — بعض التطبيقات مش هتفتحه كرابط');
      if (/^http:\/\//i.test(clean)) issues.push('http مش https — المتصفح هيحذّر أو يحوّل');
      var afterHost = clean.replace(/^https?:\/\//i, '');
      var slashAt = afterHost.indexOf('/');
      if (slashAt >= 0 && afterHost.slice(slashAt).indexOf('//') >= 0) issues.push('شرطة مزدوجة في المسار — بعض الخوادم بترجع 404');
      if (/[^\x00-\x7F]/.test(clean)) issues.push('حروف غير لاتينية خام في الرابط — لازم ترميز %XX عشان يتنسخ صح');
      if (clean.length > 200) issues.push('الرابط أطول من ٢٠٠ حرف — قابل للقصّ في النسخ والمشاركة');
      var parses = true;
      try { new URL(/^www\./i.test(clean) ? 'https://' + clean : clean); } catch (e) { parses = false; }
      if (!parses) issues.push('الرابط مش بيتحلل كعنوان صالح أصلًا');
      var okEq = !issues.length;
      if (!okEq) bad++;
      results.push({ link: tok, ok: okEq, issues: issues, note: okEq ? '✅ ' + tok.slice(0, 60) + ' — صياغة سليمة' : '❌ ' + tok.slice(0, 60) + ' — ' + issues.join('؛ ') });
    });
    var notes = ['روابط اتفحصت: ' + tokens.length + ' — سليمة: ' + (tokens.length - bad) + ' — فيها عيوب: ' + bad];
    results.slice(0, 8).forEach(function (r) { notes.push(r.note); });
    if (!bad) notes.push('✅ كل الروابط نضيفة الصياغة — تنفع تتنشر وتتنسخ بأمان');
    else notes.push('⚠️ صلّح العيوب دي قبل النشر — رابط واحد مكسور بيقفل باب الوصول كله');
    return { ok: true, score: clamp10((tokens.length - bad) / tokens.length * 10), parsed: tokens.length, bad: bad, results: results, notes: notes };
  };

  // 364) تنوع اللقطات: ثلاث لقطات من نوع واحد ورا بعض بتنيّم العين
  var SHOT_MAP = {
    'قريبة': 'قريبة', 'كلوز': 'قريبة', 'close': 'قريبة', 'واسعة': 'واسعة', 'عامة': 'واسعة', 'wide': 'واسعة',
    'حركة': 'حركة', 'متحركة': 'حركة', 'motion': 'حركة', 'ثابتة': 'ثابتة', 'صورة': 'ثابتة', 'still': 'ثابتة',
    'نص': 'نص', 'عنوان': 'نص', 'text': 'نص', 'وجه': 'وجه', 'face': 'وجه'
  };
  L.shotVariety = function (text) {
    var ls = lines(text);
    if (ls.length < 3) return { ok: false, notes: ['الصق اللقطات — سطر لكل لقطة بصيغة: النوع | الثواني (مثال: قريبة | 4)'] };
    var shots = []; var totalSec = 0; var counts = {}; var secByType = {};
    ls.forEach(function (ln) {
      var parts = ln.split('|');
      var rawType = (parts[0] || '').trim().toLowerCase();
      var type = SHOT_MAP[rawType] || rawType || 'غير مصنفة';
      var secs = num(parts.length > 1 ? parts.slice(1).join('|') : '') || 0;
      shots.push({ type: type, secs: secs });
      counts[type] = (counts[type] || 0) + 1;
      secByType[type] = (secByType[type] || 0) + secs;
      totalSec += secs;
    });
    var types = Object.keys(counts);
    var runs = []; var runType = null; var runLen = 0;
    shots.forEach(function (s) {
      if (s.type === runType) runLen++;
      else { if (runLen >= 3) runs.push({ type: runType, len: runLen }); runType = s.type; runLen = 1; }
    });
    if (runLen >= 3) runs.push({ type: runType, len: runLen });
    var motionSec = (secByType['حركة'] || 0);
    var motionPct = totalSec ? r1(motionSec / totalSec * 100) : 0;
    var dominant = types.slice().sort(function (a, b) { return counts[b] - counts[a]; })[0];
    var dominantPct = r1(counts[dominant] / shots.length * 100);
    var score = clamp10(10 - Math.min(4, runs.length * 2) - (types.length < 3 ? 3 : types.length < 4 ? 1 : 0) - (dominantPct > 60 ? 2 : 0));
    var notes = ['لقطات: ' + shots.length + ' — أنواع: ' + types.length + ' (' + types.join('، ') + ') — الزمن الكلي: ' + r1(totalSec) + ' ث'];
    notes.push('🎬 النوع الغالب: ' + dominant + ' (' + dominantPct + '% من اللقطات) — نسبة الحركة زمنيًا: ' + motionPct + '%');
    runs.forEach(function (r) { notes.push('⚠️ ' + r.len + ' لقطات «' + r.type + '» ورا بعض — اكسرها بلقطة من نوع تاني'); });
    if (types.length < 3) notes.push('⚠️ أقل من ٣ أنواع لقطات — العين هتحس إن المشهد واقف؛ زوّد قريبة أو واسعة');
    if (dominantPct > 60) notes.push('⚠️ نوع واحد فوق ٦٠٪ — التنويع شكلي بس؛ بدّل لقطتين على الأقل');
    if (totalSec && (motionPct < 25 || motionPct > 75)) notes.push('ℹ️ نسبة الحركة ' + motionPct + '% — المستهدف المعتاد حوالين النص (٤٠–٦٠٪) عشان التوازن بين الحيوية والتكلفة');
    if (!runs.length && types.length >= 3 && dominantPct <= 60) notes.push('✅ التنوع متوازن ومفيش ركود بصري — اللقطات هتشد العين لآخر ثانية');
    return { ok: true, score: score, shots: shots.length, types: types.length, runs: runs, motionPct: motionPct, dominant: dominant, dominantPct: dominantPct, notes: notes };
  };

  // 365) وعد العنوان: كل كلمة مفتاحية في العنوان لازم تلاقيها في النص
  var STOP = ['اللي', 'الذي', 'التي', 'في', 'من', 'إلى', 'على', 'عن', 'ما', 'لا', 'لم', 'لن', 'هو', 'هي', 'كان', 'مع', 'بعد', 'قبل', 'عند', 'بين', 'غير', 'كل', 'أي', 'ده', 'دي', 'كده', 'عشان', 'لما', 'لو', 'ولا', 'بس'];
  function normWord(w) {
    return digits(w).replace(/[\u064B-\u0652]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/^(ال|و|ف|ب|ل)/, '').replace(/[^\u0600-\u06FFa-zA-Z0-9]/g, '');
  }
  L.titlePromise = function (title, script) {
    var t = String(title || '').trim(); var sc = String(script || '').trim();
    if (!t || !sc) return { ok: false, notes: ['اكتب العنوان فوق والنص تحته — الفحص بيقارن وعد العنوان بالمحتوى الفعلي'] };
    var words = t.split(/\s+/).map(normWord).filter(function (w) { return (w.length >= 3 || /^\d+$/.test(w)) && STOP.indexOf(w) < 0; });
    var uniq = []; words.forEach(function (w) { if (uniq.indexOf(w) < 0) uniq.push(w); });
    if (!uniq.length) return { ok: false, notes: ['العنوان ما فيهوش كلمات مفتاحية كفاية للفحص — اكتب عنوانًا فيه وعد واضح'] };
    var scriptNorm = ' ' + sc.split(/\s+/).map(normWord).join(' ') + ' ';
    var scriptDigits = digits(sc);
    var found = []; var missing = [];
    uniq.forEach(function (w) {
      if (/^\d+$/.test(w)) { (scriptDigits.indexOf(w) >= 0 ? found : missing).push(w); }
      else if (scriptNorm.indexOf(w) >= 0) found.push(w);
      else missing.push(w);
    });
    var coverage = r1(found.length / uniq.length * 100);
    var score = coverage >= 100 ? 10 : coverage >= 80 ? 8 : coverage >= 60 ? 6 : coverage >= 40 ? 4 : 2;
    var notes = ['كلمات وعد في العنوان: ' + uniq.length + ' — موجودة في النص: ' + found.length + ' — التغطية: ' + coverage + '%'];
    if (found.length) notes.push('✅ اتحقق: ' + found.join('، '));
    if (missing.length) notes.push('❌ وعد ما اتحققش: ' + missing.join('، ') + ' — العنوان بيعد بحاجة النص ما بيقدمهاش');
    if (coverage >= 100) notes.push('✅ العنوان بيوصّل اللي النص بيقدمه فعلًا — وعد صادق بيبني ثقة');
    else if (coverage >= 60) notes.push('⚠️ غطّي الكلمات الناقصة في النص أو شيلها من العنوان — نص الوعد الكداب بيقتل الاحتفاظ');
    else notes.push('❌ العنوان في وادي والنص في وادي — ده كليك بيت؛ أعد صياغة العنوان من النص نفسه');
    return { ok: true, score: score, coverage: coverage, found: found, missing: missing, notes: notes };
  };

  // 366) فحص الصور حي: بديل نصي وأبعاد وحجم فعلي مقابل المعروض
  L.imageAudit = function (samples) {
    if (!Array.isArray(samples) || !samples.length) return { ok: false, notes: ['مفيش صور اتقاست — شغّل الفحص من الصفحة نفسها'] };
    var noAlt = 0; var noDims = 0; var oversized = 0; var eagerLate = 0; var flagged = [];
    samples.forEach(function (s, i) {
      var issues = [];
      if (!s.alt) { noAlt++; issues.push('من غير نص بديل (alt)'); }
      if (!s.hasDims) { noDims++; issues.push('من غير أبعاد معلنة — الصفحة هتتنطط وهي بتحمّل'); }
      if (s.naturalW && s.displayW && s.naturalW > s.displayW * 2) { oversized++; issues.push('أكبر من المعروض بأكتر من الضعف (' + s.naturalW + 'px مقابل ' + s.displayW + 'px) — بايتات ضايعة'); }
      if (i >= 3 && s.loading !== 'lazy') { eagerLate++; issues.push('بتتحمّل فورًا وهي تحت — خليها lazy'); }
      if (issues.length) flagged.push({ index: i + 1, issues: issues });
    });
    var score = clamp10(10 - Math.min(3, noAlt) - Math.min(3, noDims) - Math.min(2, oversized) - Math.min(2, eagerLate));
    var notes = ['صور اتفحصت: ' + samples.length + ' — بلا بديل: ' + noAlt + ' — بلا أبعاد: ' + noDims + ' — أكبر من اللازم: ' + oversized + ' — تحميل فوري متأخر: ' + eagerLate];
    flagged.slice(0, 5).forEach(function (f) { notes.push('⚠️ صورة ' + f.index + ': ' + f.issues.join('؛ ')); });
    if (!flagged.length) notes.push('✅ الصور مظبوطة — بديل وأبعاد وحجم وتحميل كسول في مكانه');
    else notes.push('🔧 الإصلاح: alt وصفي لكل صورة، width/height ثابتين، نسخة بحجم العرض، وlazy للي تحت الشاشة');
    return { ok: true, score: score, total: samples.length, noAlt: noAlt, noDims: noDims, oversized: oversized, eagerLate: eagerLate, flagged: flagged.length, notes: notes };
  };

  // 367) فواصل الأعداد: خلط الفاصلة العشرية وفاصلة الآلاف بيغيّر قيمة الرقم
  L.separatorAudit = function (text) {
    var raw = digits(String(text || ''));
    if (!raw.trim()) return { ok: false, notes: ['الصق النص أو الأعداد — الفحص بيدور على خلط فواصل العشرات والآلاف'] };
    var nums = raw.match(/\d[\d.,٫٬]*\d|\d/g) || [];
    if (!nums.length) return { ok: false, notes: ['ما لقيتش أعداد في النص'] };
    var dotDec = 0; var commaDec = 0; var arDec = 0; var commaThou = 0; var arThou = 0; var ambiguous = [];
    nums.forEach(function (n) {
      if (n.indexOf('٫') >= 0) arDec++;
      if (n.indexOf('٬') >= 0) arThou++;
      if (/^\d+\.\d+$/.test(n)) dotDec++;
      if (/^\d+,\d{1,2}$/.test(n)) commaDec++;
      if (/^\d{1,3}(,\d{3})+$/.test(n)) commaThou++;
      if (/^\d{1,3},\d{3}$/.test(n) && commaDec > 0) ambiguous.push(n);
      if (/^\d+\.\d{3}$/.test(n) && dotDec > 0 && commaThou > 0) ambiguous.push(n);
    });
    var decStyles = (dotDec ? 1 : 0) + (commaDec ? 1 : 0) + (arDec ? 1 : 0);
    var thouStyles = (commaThou ? 1 : 0) + (arThou ? 1 : 0);
    var mixed = decStyles > 1 || thouStyles > 1;
    var score = clamp10(10 - (decStyles > 1 ? 4 : 0) - (thouStyles > 1 ? 3 : 0) - Math.min(3, ambiguous.length));
    var notes = ['أعداد اتفحصت: ' + nums.length + ' — عشرية بنقطة: ' + dotDec + ' — عشرية بفاصلة: ' + commaDec + ' — عشرية عربية (٫): ' + arDec + ' — آلاف بفاصلة: ' + commaThou + ' — آلاف عربية (٬): ' + arThou];
    ambiguous.slice(0, 5).forEach(function (n) { notes.push('⚠️ «' + n + '» ملتبسة — القارئ مش هيعرف دي آلاف ولا عشرية في ظل الخلط ده'); });
    if (decStyles > 1) notes.push('❌ أكتر من أسلوب فاصلة عشرية في نفس النص — 1.5 و1,5 جنب بعض بيقلبوا قيمة الرقم عند أي قارئ أو برنامج');
    if (thouStyles > 1) notes.push('❌ خلط فواصل آلاف (فاصلة لاتينية وعربية) — وحّد الأسلوب');
    if (!mixed && !ambiguous.length) notes.push('✅ أسلوب فواصل واحد ثابت — الأعداد بتتقرا صح من أول مرة');
    else notes.push('🔧 وحّد: نقطة للعشرية وفاصلة للآلاف (أو العربي بالكامل) — النسخة الموحدة اتنسخت');
    var copyText = raw.replace(/٫/g, '.').replace(/٬/g, ',').replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2');
    return { ok: true, score: score, total: nums.length, dotDec: dotDec, commaDec: commaDec, arDec: arDec, commaThou: commaThou, arThou: arThou, ambiguous: ambiguous, mixed: mixed, notes: notes, copyText: copyText };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta77panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 361–367'); h.style.flex = '1';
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

  tool('361) مدقق تحويلات الوحدات (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل تحويل — قيمة وحدة | قيمة وحدة:\n2.5 دقيقة | 150 ثانية\n1.5 GB | 1536 MB'; t.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'دقق التحويلات'); var o = out(s);
    b.onclick = function () { scored(o, L.unitAudit(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('362) مخطط كاش الملفات الثابتة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ملف — الاسم | الحجم KB:\nta-pro77.js | 27\nindex.html | 101'; t.style.minHeight = '65px';
    var v = el('input'); v.placeholder = 'زيارات في اليوم (الافتراضي 20)'; v.inputMode = 'numeric';
    var hit = el('input'); hit.placeholder = 'نسبة إصابة الكاش ٪ (الافتراضي 80)'; hit.inputMode = 'numeric';
    var b = el('button', 'ta22btn primary', 'احسب توفير الكاش'); var o = out(s);
    b.onclick = function () { var r = L.cachePlan(t.value, v.value, hit.value); scored(o, r); if (r.ok && r.copyText) copy(r.copyText, 'قائمة ملفات الكاش اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(v); s.appendChild(hit); s.appendChild(b);
  });

  tool('363) فاحص صياغة الروابط (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق روابط أو نص فيه روابط — الفحص بيمسك الترقيم الملزوق والشرط المزدوجة وhttp'; t.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'افحص الروابط'); var o = out(s);
    b.onclick = function () { scored(o, L.linkSyntax(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('364) مدقق تنوع اللقطات (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل لقطة — النوع | الثواني:\nقريبة | 4\nحركة | 6\nثابتة | 3'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'دقق التنوع'); var o = out(s);
    b.onclick = function () { scored(o, L.shotVariety(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('365) مدقق وعد العنوان (إنتاج)', function (s) {
    var ti = el('input'); ti.placeholder = 'العنوان — مثال: الست اللي دفعت تمن غلطة السوق';
    var t = el('textarea'); t.placeholder = 'نص القصة أو السكريبت كامل'; t.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'قارن الوعد بالنص'); var o = out(s);
    b.onclick = function () { scored(o, L.titlePromise(ti.value, t.value)); };
    s.appendChild(ti); s.appendChild(t); s.appendChild(b);
  });

  tool('366) فحص صور الصفحة على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الصور دلوقتي'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var imgs = document.querySelectorAll('img');
      for (var i = 0; i < imgs.length && samples.length < 200; i++) {
        var im = imgs[i];
        samples.push({
          alt: (im.getAttribute('alt') || '').trim(),
          hasDims: !!(im.getAttribute('width') && im.getAttribute('height')),
          naturalW: im.naturalWidth || 0,
          displayW: Math.round(im.getBoundingClientRect().width) || 0,
          loading: im.getAttribute('loading') || ''
        });
      }
      scored(o, L.imageAudit(samples));
    };
    s.appendChild(b);
  });

  tool('367) مدقق فواصل الأعداد (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص أو أعداد — الفحص بيمسك خلط 1.5 و1,5 وفواصل الآلاف'; t.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'دقق الفواصل'); var o = out(s);
    b.onclick = function () { var r = L.separatorAudit(t.value); scored(o, r); if (r.ok && r.mixed) copy(r.copyText, 'النسخة الموحدة الفواصل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta77drawerSec')) return;
    var sec = el('div'); sec.id = 'ta77drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 361–367');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta77drawerSec')) clearInterval(iv); }, 500);
})();
