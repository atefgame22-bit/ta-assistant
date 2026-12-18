// ta-pro102-v1 — hourly 2026-12-18 14:26 Cairo: items 536-542
// 536 Arabic address-form audit (quality: مدقق صيغ المخاطبة),
// 537 font loading plan (speed: مخطط تحميل الخطوط),
// 538 URL slug audit (browsing: مدقق روابط الصفحات),
// 539 sound-effect density audit (production: مدقق كثافة المؤثرات الصوتية),
// 540 lighting continuity audit (production: مدقق استمرارية الإضاءة),
// 541 live video captions scan (interface: فحص ترجمة الفيديوهات حي),
// 542 JSON audit (tools: مدقق JSON).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro102-v1';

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

  // 536) صيغ المخاطبة: حضرتك في سطر وانت في اللي بعده بيخلي القارئ مش عارف النص بيكلم مين
  var FORMAL = ['حضرتك', 'حضرتكم', 'سيادتك', 'حضراتكم'];
  var INFORMAL = ['انت', 'انتي'];
  var PLURAL = ['انتم', 'حضراتكم', 'حضرتكم'];
  var FEM_IMP = ['اكتبي', 'اضغطي', 'افتحي', 'اختاري', 'شوفي'];
  var MASC_IMP = ['اكتب', 'اضغط', 'افتح', 'اختر', 'شوف'];
  L.addressFormAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق النص — المدقق بيقيس خلط الرسمي والعامي والمذكر والمؤنث والمفرد والجمع في المخاطبة'] };
    function formsOf(ln) {
      var words = ln.split(/\s+/).map(function (w) { return normWord(w.replace(/[\u064B-\u065F\u0670]/g, '')); }).filter(Boolean);
      var f = { formal: 0, informal: 0, plural: 0, femImp: 0, mascImp: 0, singular: 0 };
      words.forEach(function (w) {
        if (FORMAL.indexOf(w) >= 0) f.formal++;
        if (INFORMAL.indexOf(w) >= 0) f.informal++;
        if (PLURAL.indexOf(w) >= 0) f.plural++;
        if (FEM_IMP.indexOf(w) >= 0) f.femImp++;
        if (MASC_IMP.indexOf(w) >= 0) f.mascImp++;
        if ((FORMAL.indexOf(w) >= 0 && PLURAL.indexOf(w) < 0) || INFORMAL.indexOf(w) >= 0 || FEM_IMP.indexOf(w) >= 0 || MASC_IMP.indexOf(w) >= 0) f.singular++;
      });
      return f;
    }
    var tot = { formal: 0, informal: 0, plural: 0, femImp: 0, mascImp: 0, singular: 0 };
    var perLine = ls.map(function (ln) {
      var f = formsOf(ln);
      Object.keys(tot).forEach(function (k) { tot[k] += f[k]; });
      return { ln: ln, f: f };
    });
    var mixedRegister = tot.formal > 0 && tot.informal > 0;
    var mixedGender = tot.mascImp > 0 && tot.femImp > 0;
    var mixedNumber = tot.singular > 0 && tot.plural > 0;
    var score = clamp10(10 - (mixedRegister ? 3 : 0) - (mixedGender ? 3 : 0) - (mixedNumber ? 2 : 0));
    var dominant = (tot.formal >= tot.informal ? 'رسمي' : 'عامي') + ' ' + (tot.femImp > tot.mascImp ? 'مؤنث' : 'مذكر') + ' ' + (tot.plural > tot.singular ? 'جمع' : 'مفرد');
    var notes = ['رسمي: ' + tot.formal + ' — عامي: ' + tot.informal + ' — جمع: ' + tot.plural + ' — أوامر مذكرة: ' + tot.mascImp + ' — أوامر مؤنثة: ' + tot.femImp + ' — خلط رسمي وعامي: ' + (mixedRegister ? 'أيوه' : 'لا') + ' — خلط مذكر ومؤنث: ' + (mixedGender ? 'أيوه' : 'لا') + ' — خلط مفرد وجمع: ' + (mixedNumber ? 'أيوه' : 'لا')];
    if (mixedRegister) notes.push('🚨 النص بيخاطب القارئ بـ«حضرتك» مرة وبـ«انت» مرة — وحّد السجل من أول سطر لآخره');
    if (mixedGender) notes.push('🚨 أوامر مذكرة ومؤنثة في نفس النص (اكتب/اكتبي) — اختار صيغة واحدة أو خاطب بالجمع');
    if (mixedNumber) notes.push('⚠️ مفرد وجمع في نفس النص — القارئ واحد ولا جماعة؟ ثبّت العدد');
    if (score >= 9) notes.push('✅ المخاطبة موحدة — صوت واحد بيكلم القارئ من الأول للآخر');
    notes.push('🔧 الأسطر المعلّمة بصيغها اتنسخت');
    var planText = perLine.map(function (r) {
      var tags = [];
      if (r.f.formal) tags.push('رسمي ×' + r.f.formal);
      if (r.f.informal) tags.push('عامي ×' + r.f.informal);
      if (r.f.plural) tags.push('جمع ×' + r.f.plural);
      if (r.f.mascImp) tags.push('أمر مذكر ×' + r.f.mascImp);
      if (r.f.femImp) tags.push('أمر مؤنث ×' + r.f.femImp);
      return r.ln + '  [' + (tags.length ? tags.join('، ') : 'بلا مخاطبة') + ']';
    }).join('\n') + '\nوحّد المخاطبة على: ' + dominant;
    return { ok: true, score: score, formal: tot.formal, informal: tot.informal, plural: tot.plural, mascImp: tot.mascImp, femImp: tot.femImp, mixedRegister: mixedRegister, mixedGender: mixedGender, mixedNumber: mixedNumber, dominant: dominant, planText: planText, notes: notes };
  };

  // 537) تحميل الخطوط: كل وزن زيادة KB على الشبكة، وfont-display: block بيخفي النص لحد ما الخط يوصل
  L.fontLoadingPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل خط — الخط | عدد الأوزان | الحجم KB | font-display: Cairo | 4 | 120 | swap'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var weights = num(p[1]), size = num(p[2]);
      if (weights === null || weights < 1 || size === null || size < 0) { invalid++; return; }
      var display = (p[3] || '').toLowerCase();
      var badDisplay = !display || display === '—' || display === '-' || display === 'block';
      var saving = weights > 2 ? Math.round(size * (weights - 2) / weights) : 0;
      rows.push({ name: p[0], weights: weights, size: size, display: display, badDisplay: badDisplay, saving: saving });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج خط مفهوم على الأقل — Cairo | 2 | 80 | swap'] };
    var total = rows.reduce(function (s, r) { return s + r.size; }, 0);
    var heavyWeights = rows.filter(function (r) { return r.weights > 3; }).length;
    var badDisplay = rows.filter(function (r) { return r.badDisplay; }).length;
    var heavyFamily = rows.filter(function (r) { return r.size > 150; }).length;
    var totalSaving = rows.reduce(function (s, r) { return s + r.saving; }, 0);
    var score = clamp10(10 - Math.min(heavyWeights, 2) - Math.min(badDisplay, 3) - Math.min(heavyFamily, 2) - (total > 300 ? 2 : 0));
    var notes = ['خطوط: ' + rows.length + ' — الحجم الكلي: ' + Math.round(total) + ' KB — أوزان تقيلة فوق 3: ' + heavyWeights + ' — font-display غلط: ' + badDisplay + ' — عائلات فوق 150 KB: ' + heavyFamily + ' — توفير ممكن: ' + totalSaving + ' KB'];
    rows.forEach(function (r) {
      if (r.weights > 3) notes.push('⚠️ «' + r.name + '» بـ ' + r.weights + ' أوزان — وزن 400 و700 بيغطوا أغلب الصفحات، والباقي وزن على الشبكة');
      if (r.badDisplay) notes.push('🚨 «' + r.name + '» font-display: ' + (r.display || 'غير محدد') + ' — النص بيختفي لحد ما الخط يوصل، خليها swap');
      if (r.size > 150) notes.push('⚠️ «' + r.name + '» ' + Math.round(r.size) + ' KB لوحده — فوق 150 KB لخط واحد كتير على الموبايل');
    });
    if (total > 300) notes.push('🚨 الخطوط كلها ' + Math.round(total) + ' KB فوق 300 — أول رسم للنص بيستنى على الشبكة');
    if (score >= 9) notes.push('✅ الخطوط خفيفة — النص بيظهر فورًا والخط بيبدّل بهدوء');
    notes.push('🔧 خطة تخفيف الخطوط اتنسخت');
    var planText = rows.map(function (r) {
      return r.name + ': خلي وزن 400 و700 بس، font-display: swap' + (r.saving ? ' — توفير تقريبي ' + r.saving + ' KB' : ' — الحجم الحالي مقبول');
    }).join('\n') + (totalSaving ? '\nالتوفير الإجمالي التقريبي: ' + totalSaving + ' KB' : '');
    return { ok: true, score: score, families: rows.length, totalKb: Math.round(total), heavyWeights: heavyWeights, badDisplay: badDisplay, heavyFamily: heavyFamily, totalSaving: totalSaving, planText: planText, notes: notes };
  };

  // 538) روابط الصفحات: حروف كبيرة وشرطات سفلية وعربي خام في الرابط بيكسروا المشاركة والبحث
  L.slugAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل رابط أو slug — مثال: https://example.com/posts/my-post'] };
    var slugs = ls.map(function (ln) {
      var s = ln.split(/[?#]/)[0].replace(/\/+$/, '');
      if (s.indexOf('/') >= 0) s = s.slice(s.lastIndexOf('/') + 1);
      return s;
    }).filter(function (s) { return s.length > 0; });
    if (!slugs.length) return { ok: false, notes: ['محتاج slug واحد على الأقل — my-post'] };
    var upper = 0, under = 0, spacey = 0, nonAscii = 0, long = 0, doubleHyphen = 0, bad = [];
    slugs.forEach(function (s, i) {
      var tag = 'رابط ' + (i + 1) + ' «' + s.slice(0, 30) + (s.length > 30 ? '…' : '') + '»';
      if (/[A-Z]/.test(s)) { upper++; bad.push(tag + ': حروف كبيرة — الروابط حساسة لحالة الحرف وبتتكرر بنسختين'); }
      if (s.indexOf('_') >= 0) { under++; bad.push(tag + ': شرطة سفلية — جوجل بيقرأ الشرطة العادية فاصل كلمات، السفلية لأ'); }
      if (s.indexOf(' ') >= 0) { spacey++; bad.push(tag + ': مسافات — بتتحول لـ %20 وبتكسر النسخ والمشاركة'); }
      if (/[^\x00-\x7F]/.test(s)) { nonAscii++; bad.push(tag + ': حروف غير لاتينية — محتاجة percent-encoding أو نقل صوتي (transliteration)'); }
      if (s.length > 60) { long++; bad.push(tag + ': ' + s.length + ' حرف — فوق 60 بيبقى صعب القراءة والمشاركة'); }
      if (s.indexOf('--') >= 0) { doubleHyphen++; bad.push(tag + ': شرطات مكررة -- — علامة توليد تلقائي مش مظبوط'); }
    });
    var score = clamp10(10 - Math.min(upper, 2) - Math.min(under, 2) - Math.min(spacey, 2) - Math.min(nonAscii, 2) - Math.min(long, 2) - Math.min(doubleHyphen, 1));
    var notes = ['روابط: ' + slugs.length + ' — حروف كبيرة: ' + upper + ' — شرطة سفلية: ' + under + ' — مسافات: ' + spacey + ' — غير لاتينية: ' + nonAscii + ' — طويلة فوق 60: ' + long + ' — شرطات مكررة: ' + doubleHyphen];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (nonAscii) notes.push('⚠️ الـ slug العربي بيتنسخ في المشاركة كرموز %D8… — اعمل نسخة لاتينية قصيرة أو اقبل الترميز بوعي');
    if (score >= 9) notes.push('✅ الروابط نضيفة — صغيرة ومقروءة وقابلة للمشاركة');
    notes.push('🔧 الروابط المنظفة اتنسخت');
    var planText = slugs.map(function (s) {
      return s.toLowerCase().replace(/_/g, '-').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
    }).join('\n');
    return { ok: true, score: score, slugs: slugs.length, upper: upper, under: under, spacey: spacey, nonAscii: nonAscii, long: long, doubleHyphen: doubleHyphen, planText: planText, notes: notes };
  };

  // 539) كثافة المؤثرات: أكتر من 3 مؤثرات في 10 ثوانٍ زحمة بتغطي على الصوت، وفراغ فوق 15 ثانية موت للتوتر
  L.sfxDensityAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مؤثر — الثانية | المؤثر: 5 | صوت باب'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[1]) { invalid++; return; }
      var sec = num(p[0]);
      if (sec === null || sec < 0) { invalid++; return; }
      rows.push({ sec: sec, name: p[1] });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مؤثر مفهوم على الأقل — 5 | صوت باب'] };
    rows.sort(function (a, b) { return a.sec - b.sec; });
    var span = rows.length > 1 ? rows[rows.length - 1].sec - rows[0].sec : 0;
    var crowded = 0;
    rows.forEach(function (r, i) {
      var c = rows.filter(function (x) { return x.sec >= r.sec && x.sec < r.sec + 10; }).length;
      if (c > 3) crowded++;
    });
    var dryGaps = 0;
    if (span >= 30) {
      for (var i = 1; i < rows.length; i++) if (rows[i].sec - rows[i - 1].sec > 15) dryGaps++;
    }
    var counts = {};
    rows.forEach(function (r) { var k = normWord(r.name); counts[k] = (counts[k] || 0) + 1; });
    var repeated = Object.keys(counts).filter(function (k) { return counts[k] >= 3; });
    var repeats = repeated.length;
    var score = clamp10(10 - Math.min(crowded, 3) - Math.min(dryGaps, 2) - Math.min(repeats, 2));
    var kept = [], dropped = 0;
    rows.forEach(function (r) {
      var inWin = kept.filter(function (k) { return k.sec > r.sec - 10; }).length;
      if (inWin < 3) kept.push(r); else dropped++;
    });
    var notes = ['مؤثرات: ' + rows.length + ' — المدى: ' + span + ' ث — نوافذ مزدحمة: ' + crowded + ' — فراغات جافة فوق 15 ث: ' + dryGaps + ' — مؤثرات مكررة 3+: ' + repeats];
    if (crowded) notes.push('🚨 نوافذ فيها أكتر من 3 مؤثرات في 10 ثوانٍ — المؤثرات بتغطي على بعضها وعلى الصوت، خفف لـ 3 بالكتير');
    if (dryGaps) notes.push('⚠️ فراغات فوق 15 ثانية بلا أي مؤثر — التوتر بيقع، وزّع مؤثر خفيف أو موسيقى تحتية');
    if (repeats) notes.push('⚠️ مؤثر بيتكرر 3 مرات أو أكتر — الأذن بتلقط التكرار وبيبقى رخيص، نوّع المصدر');
    if (score >= 9) notes.push('✅ الكثافة متوازنة — كل مؤثر ليه لحظته');
    notes.push('🔧 الخط الزمني المخفف اتنسخ');
    var planText = kept.map(function (r) { return r.sec + ' | ' + r.name; }).join('\n') + (dropped ? '\n(اتشال ' + dropped + ' مؤثر من النوافذ المزدحمة)' : '');
    return { ok: true, score: score, effects: rows.length, span: span, crowded: crowded, dryGaps: dryGaps, repeats: repeats, dropped: dropped, planText: planText, notes: notes };
  };

  // 540) استمرارية الإضاءة: الضوء بيقلب من اليمين لليسار بين مشهدين متتاليين بيبان كأنه مكان تاني
  L.lightingContinuity = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | اتجاه الضوء | الشدة: 1 | يمين | قوية'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3) { invalid++; return; }
      var scene = num(p[0]);
      if (scene === null) { invalid++; return; }
      var d = normWord(p[1]);
      var dir = /يمين/.test(d) ? 'يمين' : /يسار/.test(d) ? 'يسار' : /امامي/.test(d) ? 'أمامي' : /خلفي/.test(d) ? 'خلفي' : '';
      var inten = normWord(p[2]);
      var level = /قوي/.test(inten) ? 3 : /متوسط/.test(inten) ? 2 : /ضعيف/.test(inten) ? 1 : 0;
      if (!dir || !level) { invalid++; return; }
      rows.push({ scene: scene, dir: dir, level: level });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — 1 | يمين | قوية'] };
    rows.sort(function (a, b) { return a.scene - b.scene; });
    var flips = 0, jolts = 0, bad = [];
    for (var i = 1; i < rows.length; i++) {
      if (rows[i].dir !== rows[i - 1].dir) { flips++; bad.push('مشهد ' + rows[i - 1].scene + '←' + rows[i].scene + ': الضوء قلب من ' + rows[i - 1].dir + ' لـ ' + rows[i].dir); }
      if (Math.abs(rows[i].level - rows[i - 1].level) === 2) { jolts++; bad.push('مشهد ' + rows[i - 1].scene + '←' + rows[i].scene + ': الشدة قفزت من ' + (rows[i - 1].level === 3 ? 'قوية' : 'ضعيفة') + ' لـ ' + (rows[i].level === 3 ? 'قوية' : 'ضعيفة') + ' مرة واحدة'); }
    }
    var score = clamp10(10 - Math.min(flips, 3) - Math.min(jolts, 3) - (flips >= 3 && rows.length <= 5 ? 1 : 0));
    var dirCount = {};
    rows.forEach(function (r) { dirCount[r.dir] = (dirCount[r.dir] || 0) + 1; });
    var majority = Object.keys(dirCount).sort(function (a, b) { return dirCount[b] - dirCount[a]; })[0];
    var levelName = { 3: 'قوية', 2: 'متوسطة', 1: 'ضعيفة' };
    var smoothed = [];
    rows.forEach(function (r, i) {
      var lvl = r.level;
      if (i > 0) {
        var prev = smoothed[i - 1].level;
        if (lvl > prev + 1) lvl = prev + 1;
        if (lvl < prev - 1) lvl = prev - 1;
      }
      smoothed.push({ scene: r.scene, dir: majority, level: lvl });
    });
    var notes = ['مشاهد: ' + rows.length + ' — قلبات اتجاه: ' + flips + ' — قفزات شدة: ' + jolts + ' — الاتجاه الغالب: ' + majority];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (flips) notes.push('⚠️ ثبّت اتجاه الضوء في برومبت التوليد أو اكتب سبب القلبة (الكاميرا عدت المحور مثلًا)');
    if (jolts) notes.push('⚠️ الشدة بتتدرج خطوة خطوة: قوية ← متوسطة ← ضعيفة، القفزة المباشرة بتفضح القطع');
    if (score >= 9) notes.push('✅ الإضاءة مستمرة — المكان واحد من أول مشهد لآخره');
    notes.push('🔧 التسلسل المنعّم اتنسخ');
    var planText = smoothed.map(function (r) { return r.scene + ' | ' + r.dir + ' | ' + levelName[r.level]; }).join('\n');
    return { ok: true, score: score, scenes: rows.length, flips: flips, jolts: jolts, majorityDirection: majority, planText: planText, notes: notes };
  };

  // 541) ترجمة الفيديوهات حي: فيديو بلا <track> صامت للي مش سامع، وautoplay بلا كتم بيخض الزائر
  L.liveVideoCaptions = function (samples) {
    if (!Array.isArray(samples) || !samples.length) return { ok: false, notes: ['الفحص بيشتغل على فيديوهات الصفحة الحية — مفيش فيديوهات هنا دلوقتي'] };
    var noTrack = 0, autoplayNoMute = 0, noControls = 0, bad = [];
    samples.forEach(function (s) {
      var name = s.name || 'فيديو';
      if (!s.hasTrack) { noTrack++; bad.push(name + ': بلا مسار ترجمة <track> — اللي مش سامع أو في مكان دوشة مش هيتابع'); }
      if (s.autoplay && !s.muted) { autoplayNoMute++; bad.push(name + ': بيشتغل تلقائيًا بصوت — بيخض الزائر وبيتوقف في أغلب المتصفحات'); }
      if (!s.hasControls && !s.autoplay) { noControls++; bad.push(name + ': بلا أدوات تحكم — الزائر مش عارف يوقف أو يرجع'); }
    });
    var score = clamp10(10 - Math.min(noTrack, 3) - Math.min(autoplayNoMute * 2, 4) - Math.min(noControls, 2));
    var notes = ['فيديوهات مفحوصة: ' + samples.length + ' — بلا ترجمة: ' + noTrack + ' — تشغيل تلقائي بصوت: ' + autoplayNoMute + ' — بلا تحكم: ' + noControls];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (noTrack) notes.push('⚠️ الحل: ضيف <track kind="captions"> بملف WebVTT، والترجمة المحروقة في الصورة مش بديل عن المسار');
    if (score >= 9) notes.push('✅ الفيديوهات مترجمة ومهذبة — بتشتغل لما الزائر يقرر');
    return { ok: true, score: score, total: samples.length, noTrack: noTrack, autoplayNoMute: autoplayNoMute, noControls: noControls, notes: notes };
  };

  // 542) JSON: مفتاح مكرر بيتلغي بصمت، وفاصلة زايدة بتوقع الملف كله عند أول قراءة
  L.jsonAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق نص JSON — المدقق بيقيس العمق والمفاتيح المكررة والفواصل الزايدة'] };
    var trailingCommas = (src.match(/,\s*[}\]]/g) || []).length;
    var parsed, parseErr = null;
    try { parsed = JSON.parse(src); } catch (e) { parseErr = e; }
    if (parseErr) {
      var posM = /position\s+(\d+)/.exec(String(parseErr.message || ''));
      var pos = posM ? parseInt(posM[1], 10) : 0;
      var upto = src.slice(0, Math.min(pos, src.length)).split('\n');
      var errorLine = posM ? upto.length : 1;
      var errorCol = posM ? upto[upto.length - 1].length + 1 : 1;
      var lineText = src.split('\n')[errorLine - 1] || '';
      var notes = ['JSON غير صالح — الخطأ عند سطر ' + errorLine + ' عمود ' + errorCol + ' — فواصل زايدة: ' + trailingCommas];
      notes.push('🚨 الملف مش هيتقرأ أصلًا — صلّح مكان المؤشر الأول وبعدين دقق تاني');
      if (trailingCommas) notes.push('⚠️ فيه فاصلة قبل قوس الإغلاق — JSON ما بيقبلش فواصل زايدة زي جافاسكريبت');
      notes.push('🔧 السطر اللي فيه الخطأ اتنسخ');
      var planText = lineText + '\n' + new Array(errorCol).join(' ') + '^';
      return { ok: true, valid: false, score: 2, errorLine: errorLine, errorCol: errorCol, trailingCommas: trailingCommas, planText: planText, notes: notes };
    }
    var type = Array.isArray(parsed) ? 'array' : (parsed === null || typeof parsed !== 'object') ? 'primitive' : 'object';
    var keyCount = 0;
    function depthOf(v) {
      if (v === null || typeof v !== 'object') return 0;
      var max = 0;
      var vals = Array.isArray(v) ? v : Object.keys(v).map(function (k) { keyCount++; return v[k]; });
      vals.forEach(function (c) { var d = depthOf(c); if (d > max) max = d; });
      return max + 1;
    }
    var depth = depthOf(parsed);
    var dupes = 0, stack = [], inStr = false, esc = false, strStart = -1;
    for (var i = 0; i < src.length; i++) {
      var ch = src[i];
      if (inStr) {
        if (esc) { esc = false; continue; }
        if (ch === '\\') { esc = true; continue; }
        if (ch === '"') {
          inStr = false;
          var j = i + 1;
          while (j < src.length && /\s/.test(src[j])) j++;
          if (src[j] === ':' && stack.length) {
            var key = src.slice(strStart + 1, i);
            if (stack[stack.length - 1][key]) dupes++;
            else stack[stack.length - 1][key] = true;
          }
        }
        continue;
      }
      if (ch === '"') { inStr = true; strStart = i; }
      else if (ch === '{') stack.push({});
      else if (ch === '}') stack.pop();
    }
    var score = clamp10(10 - Math.min(dupes * 2, 4) - Math.min(trailingCommas, 2) - (depth > 8 ? 1 : 0));
    var typeAr = type === 'object' ? 'كائن' : type === 'array' ? 'مصفوفة' : 'قيمة بسيطة';
    var notes = ['JSON صالح — النوع: ' + typeAr + ' — العمق: ' + depth + ' — مفاتيح: ' + keyCount + ' — مفاتيح مكررة: ' + dupes + ' — فواصل زايدة: ' + trailingCommas];
    if (dupes) notes.push('🚨 مفتاح مكرر في نفس الكائن — القيمة الأخيرة بتكسب والأولى بتضيع بصمت');
    if (depth > 8) notes.push('⚠️ العمق فوق 8 مستويات — التنقل في البيانات بيبقى صعب، فكّر في تسطيح البنية');
    if (score >= 9) notes.push('✅ JSON نضيف — بيقرأ من أول مرة وبلا مفاجآت');
    notes.push('🔧 النسخة المنسقة اتنسخت');
    return { ok: true, valid: true, score: score, type: type, depth: depth, keyCount: keyCount, duplicateKeys: dupes, trailingCommas: trailingCommas, planText: JSON.stringify(parsed, null, 2), notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta102panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 536–542'); h.style.flex = '1';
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

  tool('536) مدقق صيغ المخاطبة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nحضرتك اكتب اسمك هنا'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق المخاطبة'); var o = out(s);
    b.onclick = function () { var r = L.addressFormAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الأسطر المعلّمة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('537) مخطط تحميل الخطوط (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل خط — الخط | الأوزان | KB | font-display:\nCairo | 4 | 120 | swap'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط تحميل الخطوط'); var o = out(s);
    b.onclick = function () { var r = L.fontLoadingPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الخطوط اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('538) مدقق روابط الصفحات (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رابط أو slug:\nhttps://example.com/posts/my-post'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الروابط'); var o = out(s);
    b.onclick = function () { var r = L.slugAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الروابط المنظفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('539) مدقق كثافة المؤثرات الصوتية (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مؤثر — الثانية | المؤثر:\n5 | صوت باب'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق كثافة المؤثرات'); var o = out(s);
    b.onclick = function () { var r = L.sfxDensityAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الخط المخفف اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('540) مدقق استمرارية الإضاءة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | اتجاه الضوء | الشدة:\n1 | يمين | قوية'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق استمرارية الإضاءة'); var o = out(s);
    b.onclick = function () { var r = L.lightingContinuity(t.value); scored(o, r); if (r.ok) copy(r.planText, 'التسلسل المنعّم اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('541) فحص ترجمة الفيديوهات على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص ترجمة الفيديوهات'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var vids = document.querySelectorAll('video');
      for (var i = 0; i < vids.length; i++) {
        var v = vids[i];
        if (wrap.contains(v)) continue;
        samples.push({
          name: 'video' + (v.id ? '#' + v.id : ' ' + (i + 1)),
          hasTrack: !!v.querySelector('track'),
          autoplay: !!v.autoplay,
          muted: !!v.muted,
          hasControls: !!v.controls
        });
      }
      scored(o, L.liveVideoCaptions(samples));
    };
    s.appendChild(b);
  });

  tool('542) مدقق JSON (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق JSON:\n{"title": "بطاطس", "views": 1200}'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق JSON'); var o = out(s);
    b.onclick = function () { var r = L.jsonAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'النسخة المنسقة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta102drawerSec')) return;
    var sec = el('div'); sec.id = 'ta102drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 536–542');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta102drawerSec')) clearInterval(iv); }, 500);
})();
