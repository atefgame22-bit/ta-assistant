// ta-pro100-v1 — hourly 2026-12-18 06:26 Cairo: items 522-528
// 522 Arabic punctuation audit (quality: مدقق علامات الترقيم العربية),
// 523 page weight budget (speed: مخطط ميزانية حجم الصفحة),
// 524 title tag audit (browsing: مدقق عناوين الصفحات),
// 525 first-3-seconds hook audit (production: مدقق خطاف أول 3 ثوانٍ),
// 526 wardrobe continuity audit (production: مدقق استمرارية الملابس),
// 527 live text contrast scan (interface: فحص تباين النصوص حي),
// 528 keyword & hashtag audit (tools: مدقق الكلمات المفتاحية والهاشتاج).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro100-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function normWord(w) {
    return String(w || '').replace(/[^\u0600-\u06FFa-zA-Z0-9]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
  }
  function hasArabic(s) { return /[\u0600-\u06FF]/.test(String(s || '')); }

  // 522) الترقيم العربي: مسافة قبل «؟» بتفصلها عن جملتها، و؟ اللاتينية في نص عربي بتتلخبط
  L.punctuationAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق النص العربي — المدقق بيقيس مسافات الترقيم والتكرار وعلامة النهاية'] };
    var spaceBefore = (src.match(/\s+[؟،.!؛:]/g) || []).length;
    var doubles = (src.match(/([؟!،؛])\1+/g) || []).length;
    var missingFinal = !/[.؟!?…»"')\]]$/.test(src);
    var latinQ = hasArabic(src) ? (src.match(/\?/g) || []).length : 0;
    var latinComma = hasArabic(src) ? (src.match(/,/g) || []).length : 0;
    var openQ = (src.match(/«/g) || []).length, closeQ = (src.match(/»/g) || []).length;
    var dq = (src.match(/"/g) || []).length;
    var quoteMismatch = Math.abs(openQ - closeQ) + (dq % 2);
    var score = clamp10(10 - Math.min(spaceBefore, 3) - doubles - (missingFinal ? 2 : 0) - (latinQ ? 1 : 0) - (latinComma ? 1 : 0) - Math.min(quoteMismatch, 2));
    var notes = ['مسافات قبل علامات الترقيم: ' + spaceBefore + ' — علامات مكررة: ' + doubles + ' — نهاية بلا علامة: ' + (missingFinal ? 'أيوه' : 'لا') + ' — ؟/, لاتينية في نص عربي: ' + (latinQ + latinComma) + ' — تنصيص غير متوازن: ' + quoteMismatch];
    if (spaceBefore) notes.push('🚨 علامة ترقيم منفصلة بمسافة عن جملتها — في العربي العلامة بتلزق في الكلمة اللي قبلها');
    if (doubles) notes.push('⚠️ علامات مكررة زي «؟؟» — علامة واحدة بتكفي والزحمة بتضعف الوقع');
    if (missingFinal) notes.push('🚨 النص واقف بلا علامة نهاية — القارئ مش عارف الجملة خلصت ولا لسه');
    if (latinQ || latinComma) notes.push('⚠️ علامات لاتينية (? ,) جوه نص عربي — استبدلها بـ ؟ و ، عشان الاتجاه ما يتلخبطش');
    if (quoteMismatch) notes.push('⚠️ تنصيص مفتوح بلا قفل («/») — اقفل كل اقتباس بدأته');
    if (score >= 9) notes.push('✅ الترقيم نضيف — كل علامة في مكانها');
    notes.push('🔧 النص المصحح اتنسخ');
    var fixed = src.replace(/\s+([؟،.!؛:])/g, '$1').replace(/([؟!،؛])\1+/g, '$1');
    if (hasArabic(fixed)) fixed = fixed.replace(/\?/g, '؟').replace(/,/g, '،');
    if (missingFinal) fixed += '.';
    return { ok: true, score: score, spaceBefore: spaceBefore, doubles: doubles, missingFinal: missingFinal, latinMarks: latinQ + latinComma, quoteMismatch: quoteMismatch, planText: fixed, notes: notes };
  };

  // 523) ميزانية حجم الصفحة: فوق 1.5 MB الصفحة بتتقل على موبايل الشارع، وفئة واحدة مهيمنة هي أول هدف
  L.pageWeight = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل فئة — الفئة | KB: JS | 350'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var kb = num(p[1]);
      if (kb === null || kb < 0) { invalid++; return; }
      var cat = p[0].toLowerCase();
      var key = /js|جافا|سكريبت/.test(cat) ? 'JS' : /css|ستايل|تنسيق/.test(cat) ? 'CSS' : /صو|image|img/.test(cat) ? 'صور' : /خط|font/.test(cat) ? 'خطوط' : /فيديو|video/.test(cat) ? 'فيديو' : /html/.test(cat) ? 'HTML' : p[0];
      rows.push({ name: key, kb: kb });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج فئة مفهومة على الأقل — JS | 350'] };
    var total = rows.reduce(function (s, r) { return s + r.kb; }, 0);
    function kbOf(k) { return rows.filter(function (r) { return r.name === k; }).reduce(function (s, r) { return s + r.kb; }, 0); }
    var jsKb = kbOf('JS'), imgKb = kbOf('صور'), fontKb = kbOf('خطوط');
    var sorted = rows.slice().sort(function (a, b) { return b.kb - a.kb; });
    var dominant = total > 300 && sorted[0].kb / total > 0.6 ? sorted[0] : null;
    var overBy = Math.max(0, Math.round(total - 1500));
    var score = clamp10(10 - (total > 1500 ? 2 : 0) - (total > 2500 ? 2 : 0) - (jsKb > 400 ? 1 : 0) - (imgKb > 800 ? 1 : 0) - (fontKb > 200 ? 1 : 0) - (dominant ? 1 : 0));
    var notes = ['الحجم الكلي: ' + Math.round(total) + ' KB من ميزانية 1500 — زيادة عن الميزانية: ' + overBy + ' KB — JS: ' + Math.round(jsKb) + ' — صور: ' + Math.round(imgKb) + ' — خطوط: ' + Math.round(fontKb)];
    if (total > 2500) notes.push('🚨 فوق 2.5 MB — على شبكة موبايل ضعيفة أغلب الزوار هيمشوا قبل الفتح');
    else if (total > 1500) notes.push('⚠️ فوق ميزانية 1.5 MB بـ ' + overBy + ' KB — خفف من أكبر فئة الأول');
    if (jsKb > 400) notes.push('⚠️ JS ' + Math.round(jsKb) + ' KB فوق 400 — التنفيذ بيجمد اللمس، قسّم وأجّل اللي مش حرج');
    if (imgKb > 800) notes.push('⚠️ صور ' + Math.round(imgKb) + ' KB فوق 800 — اضغط وحوّل WebP واعمل srcset');
    if (fontKb > 200) notes.push('⚠️ خطوط ' + Math.round(fontKb) + ' KB فوق 200 — وزن أو اتنين بيكفوا غالبًا');
    if (dominant) notes.push('⚠️ «' + dominant.name + '» واخدة ' + Math.round(dominant.kb / total * 100) + '% من الصفحة — هي أول هدف للتخفيف');
    if (score >= 9) notes.push('✅ الوزن تحت الميزانية — صفحة خفيفة على الموبايل');
    notes.push('🔧 خطة التخفيف اتنسخت');
    var caps = { 'JS': 400, 'صور': 800, 'خطوط': 200 };
    var planText = sorted.map(function (r) {
      var cap = caps[r.name];
      var cut = cap && r.kb > cap ? ' ← خفف ' + Math.round(r.kb - cap) + ' KB لحد ' + cap : '';
      return r.name + ': ' + Math.round(r.kb) + ' KB (' + (total ? Math.round(r.kb / total * 100) : 0) + '%)' + cut;
    }).join('\n') + (overBy ? '\nالمطلوب إجمالًا: −' + overBy + ' KB للرجوع للميزانية' : '');
    return { ok: true, score: score, totalKb: Math.round(total), overBy: overBy, jsKb: Math.round(jsKb), imgKb: Math.round(imgKb), fontKb: Math.round(fontKb), dominant: dominant ? dominant.name : '', planText: planText, notes: notes };
  };

  // 524) عناوين الصفحات: عنوان فوق 60 حرف بيتقص في نتائج البحث، ومكرر بيخلي الصفحات تتنافس
  L.titleAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML فيه <title> أو سطر لكل صفحة — الصفحة | العنوان'] };
    var titles = [], m;
    var tRe = /<title[^>]*>([\s\S]*?)<\/title>/gi;
    while ((m = tRe.exec(src)) !== null) titles.push(m[1].replace(/\s+/g, ' ').trim());
    var fromHtml = titles.length > 0;
    if (!titles.length) {
      lines(src).forEach(function (ln) {
        var p = ln.split('|').map(function (x) { return x.trim(); });
        if (p.length >= 2 && p[1]) titles.push(p[1]);
        else if (p[0]) titles.push(p[0]);
      });
    }
    if (!titles.length) return { ok: false, notes: ['محتاج عنوان واحد على الأقل — <title>بطاطس | حكايات رعب</title>'] };
    var missing = fromHtml ? 0 : 0;
    if (/<html/i.test(src) && !fromHtml) missing = 1;
    var seen = {}, dupes = 0, long = 0, short = 0, stuffing = 0, bad = [];
    titles.forEach(function (t, i) {
      var key = normWord(t);
      if (seen[key]) { dupes++; bad.push('عنوان ' + (i + 1) + ' مكرر حرفيًا — كل صفحة ليها عنوانها'); }
      seen[key] = true;
      if (t.length > 60) { long++; bad.push('عنوان ' + (i + 1) + ': ' + t.length + ' حرف — هيتقص في نتائج البحث بعد ~60'); }
      if (t.length < 10) { short++; bad.push('عنوان ' + (i + 1) + ': ' + t.length + ' حروف بس — قصير لدرجة إنه ما بيوصفش الصفحة'); }
      var wc = {};
      t.split(/\s+/).map(normWord).filter(function (w) { return w.length >= 3; }).forEach(function (w) { wc[w] = (wc[w] || 0) + 1; });
      var stuffed = Object.keys(wc).filter(function (w) { return wc[w] >= 3; });
      if (stuffed.length) { stuffing++; bad.push('عنوان ' + (i + 1) + ': كلمة «' + stuffed[0] + '» مكررة ' + wc[stuffed[0]] + ' مرات — حشو كلمات بيضعف الثقة'); }
    });
    var score = clamp10(10 - long - short - dupes * 2 - stuffing - missing * 3);
    var notes = ['عناوين: ' + titles.length + ' — طويلة فوق 60: ' + long + ' — قصيرة تحت 10: ' + short + ' — مكررة: ' + dupes + ' — حشو: ' + stuffing + (missing ? ' — عنوان غايب خالص: 1' : '')];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ العناوين مظبوطة — وصفية وفي حدود العرض');
    notes.push('🔧 العناوين المقصوصة بأمان اتنسخت');
    var planText = titles.map(function (t) {
      if (t.length <= 60) return t;
      var cut = t.slice(0, 60);
      var sp = cut.lastIndexOf(' ');
      return (sp > 30 ? cut.slice(0, sp) : cut) + '…';
    }).join('\n');
    return { ok: true, score: score, titles: titles.length, long: long, short: short, dupes: dupes, stuffing: stuffing, missing: missing, planText: planText, notes: notes };
  };

  // 525) خطاف أول 3 ثوانٍ: الحادث لازم يبان في أول 3 ثوانٍ، والكشف المبكر بيحرق باقي الشورت
  L.hookAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل عنصر — الثانية | النوع (حادث/شخصية/سؤال/كشف/شعار) | وصف: 0 | حادث | الباب اتفتح لوحده'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2) { invalid++; return; }
      var sec = num(p[0]);
      if (sec === null || sec < 0) { invalid++; return; }
      var type = p[1] || '';
      var kind = /حادث|صدم|incident/i.test(type) ? 'incident' : /كشف|حقيق|reveal/i.test(type) ? 'reveal' : /سؤال|question/i.test(type) ? 'question' : /شعار|مقدم|logo|intro/i.test(type) ? 'intro' : /شخصي|بطل|character/i.test(type) ? 'character' : 'other';
      rows.push({ sec: sec, kind: kind, desc: p[2] || '' });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج عنصر مفهوم على الأقل — 0 | حادث | الباب اتفتح لوحده'] };
    rows.sort(function (a, b) { return a.sec - b.sec; });
    var incidents = rows.filter(function (r) { return r.kind === 'incident'; });
    var firstIncident = incidents.length ? incidents[0].sec : null;
    var lateIncident = firstIncident === null || firstIncident > 3;
    var introFirst = rows.some(function (r) { return r.kind === 'intro' && r.sec < 3; });
    var questionEarly = rows.some(function (r) { return r.kind === 'question' && r.sec <= 5; });
    var earlyReveal = rows.some(function (r) { return r.kind === 'reveal' && r.sec <= 3; });
    var characterEarly = rows.some(function (r) { return r.kind === 'character' && r.sec <= 5; });
    var score = clamp10(10 - (lateIncident ? 3 : 0) - (introFirst ? 2 : 0) - (earlyReveal ? 2 : 0) - (questionEarly ? 0 : 1) - (characterEarly ? 0 : 1));
    var notes = ['عناصر: ' + rows.length + ' — أول حادث عند: ' + (firstIncident === null ? 'مش موجود' : firstIncident + ' ث') + ' — سؤال مفتوح بدري: ' + (questionEarly ? 'أيوه' : 'لا') + ' — كشف مبكر: ' + (earlyReveal ? 'أيوه' : 'لا') + ' — شعار/مقدمة في الأول: ' + (introFirst ? 'أيوه' : 'لا')];
    if (firstIncident === null) notes.push('🚨 مفيش حادث خالص — الشورت بيبدأ بلا حدث يشد');
    else if (firstIncident > 3) notes.push('🚨 الحادث عند ' + firstIncident + ' ثوانٍ — المشاهد بيقرر في أول 3، قدّم الحادث للثانية صفر');
    if (introFirst) notes.push('🚨 شعار أو مقدمة في أول 3 ثوانٍ — دي ثواني الحادث مش التعريف');
    if (earlyReveal) notes.push('🚨 الكشف في أول 3 ثوانٍ بيحرق باقي الشورت — أجّله لبعد نص المدة');
    if (!questionEarly) notes.push('⚠️ مفيش سؤال مفتوح في أول 5 ثوانٍ — الوعد اللي بيخلي المشاهد يكمل ناقص');
    if (!characterEarly) notes.push('⚠️ الشخصية بتظهر متأخر — المشاهد محتاج وش يرتبط بيه بدري');
    if (score >= 9) notes.push('✅ الخطاف ماسك — حادث فوري وسؤال مفتوح وكشف محفوظ');
    notes.push('🔧 خط زمني مصحح اتنسخ');
    var planText = rows.map(function (r) {
      var fix = '';
      if (r.kind === 'incident' && r.sec > 3) fix = ' ← انقله لـ 0 ث';
      if (r.kind === 'reveal' && r.sec <= 3) fix = ' ← أجّله لثانية 40+';
      if (r.kind === 'intro' && r.sec < 3) fix = ' ← احذفه من البداية أو انقله للنهاية';
      return r.sec + ' ث | ' + r.kind + (r.desc ? ' | ' + r.desc : '') + fix;
    }).join('\n');
    return { ok: true, score: score, firstIncident: firstIncident, lateIncident: lateIncident, introFirst: introFirst, earlyReveal: earlyReveal, questionEarly: questionEarly, planText: planText, notes: notes };
  };

  // 526) استمرارية الملابس: اللبس بيتبدل بين المشاهد بلا سبب مكتوب = انحراف توليد المشاهد بيلقطه
  L.wardrobeAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل ظهور — الشخصية | المشهد | اللبس/اللون | سبب التغيير (اختياري): البطل | 1 | قميص أزرق'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var scene = num(p[1]);
      if (scene === null) { invalid++; return; }
      rows.push({ who: p[0], scene: scene, outfit: p[2], note: p[3] || '' });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج ظهور مفهوم على الأقل — البطل | 1 | قميص أزرق'] };
    var byWho = {};
    rows.forEach(function (r) { (byWho[r.who] = byWho[r.who] || []).push(r); });
    var unexplained = 0, conflicts = 0, changes = 0, singletons = 0, bad = [];
    Object.keys(byWho).forEach(function (who) {
      var arr = byWho[who].slice().sort(function (a, b) { return a.scene - b.scene; });
      if (arr.length === 1) singletons++;
      for (var i = 1; i < arr.length; i++) {
        var prev = arr[i - 1], cur = arr[i];
        if (normWord(cur.outfit) === normWord(prev.outfit)) continue;
        if (cur.scene === prev.scene) {
          conflicts++;
          bad.push(who + ' في مشهد ' + cur.scene + ' بلبسين مختلفين في نفس المشهد — مستحيل، واحد منهم غلط');
          continue;
        }
        changes++;
        if (!cur.note) {
          unexplained++;
          bad.push(who + ': اللبس اتبدل من «' + prev.outfit + '» لـ «' + cur.outfit + '» في مشهد ' + cur.scene + ' بلا سبب مكتوب');
        }
      }
    });
    var score = clamp10(10 - unexplained * 2 - conflicts * 2 - (singletons > 1 ? 1 : 0));
    var notes = ['شخصيات: ' + Object.keys(byWho).length + ' — ظهورات: ' + rows.length + ' — تبديلات لبس: ' + changes + ' — بلا سبب: ' + unexplained + ' — تعارضات نفس المشهد: ' + conflicts];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (unexplained) notes.push('⚠️ كل تبديل لبس محتاج سبب في القصة (مطر، وقت عدى، مكان اتغير) — أو ثبّت اللبس في برومبت التوليد');
    if (score >= 9) notes.push('✅ الملابس ثابتة أو مفسّرة — الاستمرارية سليمة');
    notes.push('🔧 خط الملابس الزمني اتنسخ');
    var planText = Object.keys(byWho).map(function (who) {
      var arr = byWho[who].slice().sort(function (a, b) { return a.scene - b.scene; });
      return who + ': ' + arr.map(function (r) { return 'م' + r.scene + ' ' + r.outfit + (r.note ? ' (' + r.note + ')' : ''); }).join(' ← ');
    }).join('\n');
    return { ok: true, score: score, characters: Object.keys(byWho).length, changes: changes, unexplained: unexplained, conflicts: conflicts, planText: planText, notes: notes };
  };

  // 527) تباين النصوص حي: نص تحت 4.5:1 بيختفي على شاشة موبايل في الشمس
  function parseColor(c) {
    if (Array.isArray(c) && c.length >= 3) return [c[0], c[1], c[2]];
    var m = String(c || '').match(/(\d+)\D+(\d+)\D+(\d+)/);
    return m ? [+m[1], +m[2], +m[3]] : null;
  }
  function luminance(rgb) {
    var f = rgb.map(function (v) { var s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
    return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
  }
  L.contrastRatio = function (fg, bg) {
    var a = parseColor(fg), b = parseColor(bg);
    if (!a || !b) return null;
    var la = luminance(a), lb = luminance(b);
    var hi = Math.max(la, lb), lo = Math.min(la, lb);
    return r2((hi + 0.05) / (lo + 0.05));
  };
  L.liveContrast = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على نصوص الصفحة الحية'] };
    var fails = 0, severe = 0, worst = null, bad = [];
    samples.forEach(function (s) {
      var ratio = L.contrastRatio(s.fg, s.bg);
      if (ratio === null) return;
      if (worst === null || ratio < worst) worst = ratio;
      var need = s.large ? 3 : 4.5;
      if (ratio < need) {
        fails++;
        var sev = ratio < (s.large ? 2 : 3);
        if (sev) severe++;
        bad.push(s.name + ': تباين ' + ratio + ':1 والمطلوب ' + need + ':1' + (sev ? ' — شبه مختفي' : ''));
      }
    });
    var score = clamp10(10 - fails - severe);
    var notes = ['نصوص مفحوصة: ' + samples.length + ' — تحت الحد: ' + fails + ' — شديدة: ' + severe + (worst !== null ? ' — أضعف تباين: ' + worst + ':1' : '')];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (fails) notes.push('⚠️ الحل: غمّق النص أو فتّح الخلفية لحد ما النسبة تعدي 4.5:1 (3:1 للنص الكبير)');
    if (score >= 9) notes.push('✅ التباين سليم — النص بيقرأ في الشمس');
    return { ok: true, score: score, total: samples.length, fails: fails, severe: severe, worst: worst, notes: notes };
  };

  // 528) الكلمات المفتاحية والهاشتاج: مكرر وغامض بيضيّع مكان كلمات بتجيب بحث فعلي
  var VAGUE = ['حلو', 'جميل', 'رائع', 'فيديو', 'جديد', 'best', 'amazing', 'video', 'new', 'cool'];
  L.keywordAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر أو فاصلة لكل كلمة مفتاحية أو هاشتاج — مثال: رعب مصري'] };
    var tokens = src.split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج كلمة مفتاحية واحدة على الأقل'] };
    var seen = {}, dupes = 0, hashtags = 0, vague = 0, long = 0, bad = [];
    tokens.forEach(function (tk) {
      var isTag = tk.charAt(0) === '#';
      if (isTag) hashtags++;
      var key = normWord(tk.replace(/^#/, ''));
      if (seen[key]) { dupes++; bad.push('«' + tk + '» مكررة — التكرار ما بيضيفش وصول'); }
      seen[key] = true;
      if (tk.length > 30) { long++; bad.push('«' + tk.slice(0, 20) + '…» فوق 30 حرف — طويلة على بحث فعلي'); }
      var words = tk.replace(/^#/, '').split(/\s+/).map(normWord);
      if (words.some(function (w) { return VAGUE.indexOf(w) >= 0; })) { vague++; bad.push('«' + tk + '» غامضة — حددها بحاجة الناس بتدور عليها فعلًا'); }
    });
    var score = clamp10(10 - dupes - Math.min(vague, 3) - long - (hashtags > 5 ? 2 : 0) - (tokens.length > 15 ? 1 : 0) - (tokens.length < 3 ? 1 : 0));
    var notes = ['كلمات: ' + tokens.length + ' — هاشتاج: ' + hashtags + ' — مكررة: ' + dupes + ' — غامضة: ' + vague + ' — طويلة: ' + long];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (hashtags > 5) notes.push('⚠️ أكتر من 5 هاشتاج بيبان سبام — خليك في 3–5 مركزة');
    if (tokens.length < 3) notes.push('⚠️ أقل من 3 كلمات — قليل على تغطية بحث، ضيف صيغ تانية لموضوعك');
    if (score >= 9) notes.push('✅ الكلمات مركزة — كل واحدة بتجيب بحث');
    notes.push('🔧 القائمة المنظفة اتنسخت');
    var seen2 = {}, clean = [], tagCount = 0;
    tokens.forEach(function (tk) {
      var key = normWord(tk.replace(/^#/, ''));
      if (seen2[key]) return;
      seen2[key] = true;
      var words = tk.replace(/^#/, '').split(/\s+/).map(normWord);
      if (words.some(function (w) { return VAGUE.indexOf(w) >= 0; })) return;
      if (tk.charAt(0) === '#') { tagCount++; if (tagCount > 5) return; }
      clean.push(tk);
    });
    return { ok: true, score: score, total: tokens.length, dupes: dupes, hashtags: hashtags, vague: vague, long: long, planText: clean.join('\n'), notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta100panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 522–528'); h.style.flex = '1';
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

  tool('522) مدقق علامات الترقيم العربية (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nالبطل دخل البير. الصوت جاي من تحت؟'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الترقيم'); var o = out(s);
    b.onclick = function () { var r = L.punctuationAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'النص المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('523) مخطط ميزانية حجم الصفحة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل فئة — الفئة | KB:\nJS | 350'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب ميزانية الحجم'); var o = out(s);
    b.onclick = function () { var r = L.pageWeight(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التخفيف اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('524) مدقق عناوين الصفحات (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق HTML أو سطر لكل صفحة — الصفحة | العنوان:\nالرئيسية | بطاطس | حكايات رعب مصرية'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق العناوين'); var o = out(s);
    b.onclick = function () { var r = L.titleAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'العناوين اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('525) مدقق خطاف أول 3 ثوانٍ (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل عنصر — الثانية | النوع | وصف:\n0 | حادث | الباب اتفتح لوحده'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الخطاف'); var o = out(s);
    b.onclick = function () { var r = L.hookAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الخط الزمني اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('526) مدقق استمرارية الملابس (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ظهور — الشخصية | المشهد | اللبس | سبب التغيير:\nالبطل | 1 | قميص أزرق'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق استمرارية الملابس'); var o = out(s);
    b.onclick = function () { var r = L.wardrobeAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خط الملابس اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('527) فحص تباين النصوص على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص التباين'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('p, h1, h2, h3, h4, span, a, button, li, div');
      for (var i = 0; i < els.length && samples.length < 200; i++) {
        var e = els[i];
        if (wrap.contains(e)) continue;
        var direct = '';
        for (var j = 0; j < e.childNodes.length; j++) { if (e.childNodes[j].nodeType === 3) direct += e.childNodes[j].textContent; }
        if (!direct.trim()) continue;
        var cs = getComputedStyle(e);
        var bg = cs.backgroundColor, node = e;
        while ((!bg || bg === 'transparent' || /rgba\(\s*0,\s*0,\s*0,\s*0\)/.test(bg)) && node.parentElement) { node = node.parentElement; bg = getComputedStyle(node).backgroundColor; }
        if (!bg || bg === 'transparent' || /rgba\(\s*0,\s*0,\s*0,\s*0\)/.test(bg)) bg = 'rgb(255,255,255)';
        var size = parseFloat(cs.fontSize) || 16;
        var bold = parseInt(cs.fontWeight, 10) >= 700 || cs.fontWeight === 'bold';
        samples.push({
          name: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + ' «' + direct.trim().slice(0, 20) + '»',
          fg: cs.color, bg: bg, large: size >= 24 || (size >= 19 && bold)
        });
      }
      scored(o, L.liveContrast(samples));
    };
    s.appendChild(b);
  });

  tool('528) مدقق الكلمات المفتاحية والهاشتاج (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل كلمة مفتاحية أو هاشتاج:\nرعب مصري\n#بطاطس'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الكلمات المفتاحية'); var o = out(s);
    b.onclick = function () { var r = L.keywordAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'القائمة المنظفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta100drawerSec')) return;
    var sec = el('div'); sec.id = 'ta100drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 522–528');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta100drawerSec')) clearInterval(iv); }, 500);
})();
