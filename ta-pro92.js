// ta-pro92-v1 — hourly 2026-12-17 22:26 Cairo: items 466-472
// 466 shares-sum audit (quality: مدقق مجموع النسب المئوية),
// 467 startup budget planner (speed: مخطط ميزانية زمن بدء التشغيل),
// 468 viewport/charset meta audit (browsing: مدقق وسوم viewport والترميز),
// 469 burned-question timing audit (production: مدقق توقيت سؤال التعليق المحروق),
// 470 voice/music balance audit (production: مدقق توازن التعليق والموسيقى),
// 471 live form-label scan (interface: فحص تسميات حقول النماذج),
// 472 semver audit (tools: مدقق ترتيب الإصدارات SemVer).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro92-v1';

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

  // 466) مجموع النسب: حصص المفروض تجمع 100% — 90% يعني فيه حصة ضايعة محدش سمّاها
  L.sharesSum = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل حصة — الاسم | النسبة: يوتيوب | 60'] };
    var rows = [], invalid = 0;
    var seen = {};
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var pct = num(p[1]);
      if (pct === null) { invalid++; return; }
      var key = normAr(p[0]);
      rows.push({ name: p[0], pct: pct, impossible: pct < 0 || pct > 100, duplicate: !!seen[key] });
      seen[key] = true;
    });
    if (rows.length < 2) return { ok: false, notes: ['محتاج حصتين مفهومتين على الأقل — الصيغة: يوتيوب | 60'] };
    var sum = 0;
    rows.forEach(function (r) { sum += r.pct; });
    sum = r1(sum);
    var diff = r1(sum - 100);
    var dev = Math.abs(diff);
    var impossible = rows.filter(function (r) { return r.impossible; });
    var duplicates = rows.filter(function (r) { return r.duplicate; });
    var sumPenalty = dev <= 1 ? 0 : dev <= 5 ? 2 : dev <= 15 ? 3.5 : 5;
    var score = clamp10(10 - impossible.length * 2 - duplicates.length * 1.5 - sumPenalty - invalid * 0.5);
    var notes = ['حصص: ' + rows.length + ' — المجموع: ' + sum + '% — الفرق عن 100: ' + (diff > 0 ? '+' : '') + diff];
    if (diff < -1) notes.push('🚨 المجموع ' + sum + '% بس — فيه ' + r1(-diff) + '% ضايعة محدش سمّاها (حصة ناقصة أو رقم غلط)');
    if (diff > 1) notes.push('🚨 المجموع ' + sum + '% فوق 100 — فيه عدّ مزدوج أو حصص متداخلة');
    impossible.slice(0, 3).forEach(function (r) { notes.push('🚨 «' + r.name + '» نسبتها ' + r.pct + '% — مستحيلة لحصة من كل'); });
    duplicates.slice(0, 3).forEach(function (r) { notes.push('⚠️ «' + r.name + '» مكررة — نفس الحصة اتعدّت مرتين'); });
    if (score >= 9) notes.push('✅ الحصص بتجمع 100% — الصورة كاملة بلا فجوات');
    notes.push('🔧 الحصص الموحّدة على 100 اتنسخت');
    var correctedText;
    if (sum > 0) {
      correctedText = rows.map(function (r) { return r.name + ' | ' + r1(r.pct * 100 / sum); }).join('\n');
      if (diff < -1) correctedText += '\nغير محدد | ' + r1(-diff) + ' (الحصة الضايعة — سمّيها أو صحّح رقم)';
    } else {
      correctedText = 'المجموع صفر — راجع الأرقام قبل التوحيد';
    }
    return { ok: true, score: score, rows: rows.length, sum: sum, diff: diff, impossible: impossible.length, duplicates: duplicates.length, correctedText: correctedText, notes: notes };
  };

  // 467) ميزانية بدء التشغيل: سكربتات التنفيذ على الخيط الرئيسي قبل أول تفاعل
  L.startupBudget = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل سكربت — السكربت | زمن التنفيذ ms | حرج؟: app.js | 600 | لا'] };
    var scripts = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var ms = num(p[1]);
      if (ms === null || ms < 0) { invalid++; return; }
      var critN = normAr(p[2] || '');
      var critical = critN.indexOf('نعم') !== -1 || critN.indexOf('حرج') !== -1 || critN.indexOf('yes') !== -1 || critN.indexOf('critical') !== -1;
      scripts.push({ name: p[0], ms: ms, critical: critical, heavy: ms > 250 });
    });
    if (scripts.length < 2) return { ok: false, notes: ['محتاج سكربتين مفهومين على الأقل — الصيغة: app.js | 600 | لا'] };
    var total = 0, deferSaving = 0;
    scripts.forEach(function (s) { total += s.ms; if (!s.critical) deferSaving += s.ms; });
    var heavyNonCritical = scripts.filter(function (s) { return s.heavy && !s.critical; });
    var heavyCritical = scripts.filter(function (s) { return s.heavy && s.critical; });
    var totalPenalty = total > 2000 ? 3 : total > 1200 ? 1.5 : 0;
    var score = clamp10(10 - totalPenalty - heavyNonCritical.length * 1.5 - heavyCritical.length * 0.5 - invalid * 0.5);
    var notes = ['سكربتات: ' + scripts.length + ' — زمن تنفيذ كلي: ' + total + 'ms — قابل للتأجيل: ' + deferSaving + 'ms'];
    if (total > 2000) notes.push('🚨 زمن البدء ' + total + 'ms فوق ميزانية ثانيتين — الصفحة بتتجمد قبل أول لمسة');
    else if (total > 1200) notes.push('⚠️ زمن البدء ' + total + 'ms — قرب الميزانية، أي إضافة هتعديها');
    heavyNonCritical.slice(0, 4).forEach(function (s) { notes.push('⚠️ «' + s.name + '» ' + s.ms + 'ms ومش حرج — أجّله بـ defer أو قسّمه، توفير فوري ' + s.ms + 'ms'); });
    heavyCritical.slice(0, 3).forEach(function (s) { notes.push('📌 «' + s.name + '» ' + s.ms + 'ms وحرج — ما يتأجلش، بس يستاهل تقسيم أو تخفيف'); });
    if (score >= 9) notes.push('✅ بدء التشغيل خفيف — الخيط الرئيسي فاضي للتفاعل بسرعة');
    notes.push('🔧 خطة التأجيل اتنسخت');
    var planText = scripts.map(function (s) {
      if (s.critical) return s.name + ' (' + s.ms + 'ms): يبقى' + (s.heavy ? ' — قسّمه أو خففه' : '');
      return s.name + ' (' + s.ms + 'ms): defer' + (s.heavy ? ' — أولوية عالية' : ' — اختياري');
    }).join('\n') + '\nتوفير التأجيل: ' + deferSaving + 'ms من ' + total + 'ms';
    return { ok: true, score: score, scripts: scripts.length, total: total, deferSaving: deferSaving, heavyNonCritical: heavyNonCritical.length, planText: planText, notes: notes };
  };

  // 468) وسوم viewport والترميز: بلا viewport الموبايل بيعرض الصفحة مصغرة كأنها كمبيوتر
  L.viewportMeta = function (text) {
    var html = String(text || '');
    if (html.indexOf('<') === -1) return { ok: false, notes: ['الصق بداية كود HTML (جزء الـ head) عشان أدقق وسوم viewport والترميز'] };
    var vpM = html.match(/<meta\b[^>]*name\s*=\s*["']viewport["'][^>]*>/i);
    var viewportMissing = !vpM;
    var content = '';
    if (vpM) { var cM = vpM[0].match(/content\s*=\s*["']([^"']*)["']/i); content = cM ? cM[1].toLowerCase() : ''; }
    var noDeviceWidth = !viewportMissing && content.indexOf('width=device-width') === -1;
    var zoomBlocked = false;
    if (!viewportMissing) {
      if (/user-scalable\s*=\s*(no|0)/.test(content)) zoomBlocked = true;
      var msM = content.match(/maximum-scale\s*=\s*([0-9.]+)/);
      if (msM && parseFloat(msM[1]) < 2) zoomBlocked = true;
    }
    var csIdx = html.search(/<meta\b[^>]*charset/i);
    var charsetMissing = csIdx === -1;
    var charsetLate = !charsetMissing && csIdx > 1024;
    var score = clamp10(10 - (viewportMissing ? 3 : 0) - (zoomBlocked ? 2.5 : 0) - (charsetMissing ? 2 : 0) - (noDeviceWidth ? 2 : 0) - (charsetLate ? 1.5 : 0));
    var notes = ['viewport: ' + (viewportMissing ? 'غايب' : 'موجود') + ' — ترميز: ' + (charsetMissing ? 'غايب' : charsetLate ? 'متأخر' : 'مبكر') + ' — تكبير: ' + (zoomBlocked ? 'محظور' : 'مسموح')];
    if (viewportMissing) notes.push('🚨 لا وسم viewport — الموبايل هيعرض الصفحة مصغرة بنص صغير لا يقرأ');
    if (noDeviceWidth) notes.push('⚠️ viewport بلا width=device-width — العرض مش هيطابق شاشة الجهاز');
    if (zoomBlocked) notes.push('🚨 التكبير محظور (user-scalable=no أو maximum-scale صغير) — بيكسر إمكانية الوصول لضعاف النظر');
    if (charsetMissing) notes.push('⚠️ لا وسم charset — المتصفح بيخمن الترميز والعربي ممكن يطلع مشوهًا');
    if (charsetLate) notes.push('⚠️ charset بعد أول 1024 حرف — لازم يكون في أول الـ head قبل أي محتوى');
    if (score >= 9) notes.push('✅ وسوم البداية سليمة — عرض موبايل صحيح وتكبير مسموح وترميز مبكر');
    notes.push('🔧 الوسوم المصححة اتنسخت');
    var fixedText = '<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">';
    return { ok: true, score: score, viewportMissing: viewportMissing, noDeviceWidth: noDeviceWidth, zoomBlocked: zoomBlocked, charsetMissing: charsetMissing, charsetLate: charsetLate, fixedText: fixedText, notes: notes };
  };

  // 469) سؤال التعليق المحروق: سؤال في أول الشورت بيتنسي، وفي آخره بيشد التعليق
  L.burnedQuestion = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر للسؤال — السؤال | بداية ث | نهاية ث | مدة الشورت: هتفتح البير؟ | 55 | 60 | 60'] };
    var rows = [], invalid = 0, total = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) { invalid++; return; }
      var start = num(p[1]), end = num(p[2]), dur = num(p[3]);
      if (start === null || end === null || dur === null || end <= start || dur <= 0) { invalid++; return; }
      if (dur > total) total = dur;
      rows.push({ q: p[0], start: start, end: end, dur: dur, len: r1(end - start) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج سطر سؤال مفهوم — الصيغة: هتفتح البير؟ | 55 | 60 | 60'] };
    rows.forEach(function (r) {
      r.early = r.end < total - 5;
      r.short = r.len < 3;
      r.pastEnd = r.end > total;
    });
    var early = rows.filter(function (r) { return r.early; }).length;
    var short = rows.filter(function (r) { return r.short; }).length;
    var pastEnd = rows.filter(function (r) { return r.pastEnd; }).length;
    var multiple = rows.length > 1;
    var score = clamp10(10 - early * 2 - short * 2 - pastEnd * 2 - (multiple ? 1.5 : 0) - invalid * 0.5);
    var notes = ['أسئلة: ' + rows.length + ' — مدة الشورت: ' + total + ' ث — مبكرة: ' + early + ' — قصيرة القراءة: ' + short];
    rows.slice(0, 4).forEach(function (r) {
      if (r.early) notes.push('⚠️ «' + r.q + '» بيختفي عند ' + r.end + ' ث والشورت ' + total + ' ث — السؤال لازم يقعد لآخر الشورت عشان المشاهد يعلق وهو شايفه');
      if (r.short) notes.push('⚠️ «' + r.q + '» بيقعد ' + r.len + ' ث بس — أقل من 3 ثوانٍ ما بيتلحقش يقرأ');
      if (r.pastEnd) notes.push('🚨 «' + r.q + '» بينتهي عند ' + r.end + ' ث بعد نهاية الشورت (' + total + ') — توقيت مستحيل');
    });
    if (multiple) notes.push('📌 أكتر من سؤال محروق (' + rows.length + ') — القاعدة سؤال واحد مثبّت بس، الباقي بيزحم');
    if (score >= 9) notes.push('✅ السؤال في آخر الشورت وبيقعد كفاية — على قاعدة التعليق المثبّت');
    notes.push('🔧 توقيت السؤال المصحح اتنسخ');
    var first = rows[0];
    var planText = first.q + ' | ' + Math.max(0, total - 5) + ' | ' + total + ' | ' + total;
    return { ok: true, score: score, rows: rows.length, total: total, early: early, short: short, pastEnd: pastEnd, multiple: multiple, planText: planText, notes: notes };
  };

  // 470) توازن الصوت: موسيقى قريبة من مستوى التعليق بتخنق الكلام مهما كان الـ LUFS سليم
  L.audioBalance = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | تعليق dB | موسيقى dB | مؤثرات dB: البير | -16 | -28 | -24'] };
    var scenes = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var voice = num(p[1]), music = num(p[2]);
      if (voice === null || music === null) { invalid++; return; }
      var fx = p.length >= 4 ? num(p[3]) : null;
      var gap = r1(voice - music);
      scenes.push({
        name: p[0], voice: voice, music: music, fx: fx, gap: gap,
        masks: gap < 8, buried: gap > 25, fxLoud: fx !== null && fx > voice - 3
      });
    });
    if (scenes.length < 2) return { ok: false, notes: ['محتاج مشهدين مفهومين على الأقل — الصيغة: البير | -16 | -28 | -24'] };
    var masks = scenes.filter(function (s) { return s.masks; });
    var buried = scenes.filter(function (s) { return s.buried; });
    var fxLoud = scenes.filter(function (s) { return s.fxLoud; });
    var score = clamp10(10 - masks.length * 2.5 - fxLoud.length * 1.5 - buried.length - invalid * 0.5);
    var notes = ['مشاهد: ' + scenes.length + ' — موسيقى بتخنق التعليق: ' + masks.length + ' — مؤثرات صاخبة: ' + fxLoud.length + ' — موسيقى مدفونة: ' + buried.length];
    masks.slice(0, 4).forEach(function (s) { notes.push('🚨 «' + s.name + '» الفرق بين التعليق والموسيقى ' + s.gap + ' dB بس — محتاج 8 على الأقل (ducking) وإلا الكلام بيضيع'); });
    fxLoud.slice(0, 3).forEach(function (s) { notes.push('⚠️ «' + s.name + '» المؤثرات ' + s.fx + ' dB بتنافس التعليق ' + s.voice + ' dB — اخفضها تحت الكلام بـ 6 على الأقل'); });
    buried.slice(0, 3).forEach(function (s) { notes.push('📌 «' + s.name + '» الموسيقى مدفونة بفرق ' + s.gap + ' dB — كأنها مش موجودة، ارفعها أو شيلها'); });
    if (score >= 9) notes.push('✅ التوازن سليم — التعليق واضح والموسيقى تحت الكلام');
    notes.push('🔧 مستويات مصححة اتنسخت');
    var planText = scenes.map(function (s) {
      var m = s.masks || s.buried ? r1(s.voice - 12) : s.music;
      var f = s.fx === null ? '' : ' | ' + (s.fxLoud ? r1(s.voice - 6) : s.fx);
      return s.name + ' | ' + s.voice + ' | ' + m + f;
    }).join('\n');
    return { ok: true, score: score, scenes: scenes.length, masks: masks.length, fxLoud: fxLoud.length, buried: buried.length, planText: planText, notes: notes };
  };

  // 471) تسميات الحقول: حقل بلا label بيبقى لغز لقارئ الشاشة، والـ placeholder بيختفي مع الكتابة
  L.formLabels = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص الحي بيشتغل على حقول الصفحة مباشرة'] };
    var unlabelled = [], placeholderOnly = [];
    samples.forEach(function (s) {
      if (!s) return;
      if (s.labelled) return;
      if (s.placeholderOnly) placeholderOnly.push(s.name || 'حقل');
      else unlabelled.push(s.name || 'حقل');
    });
    var score = clamp10(10 - unlabelled.length * 2 - placeholderOnly.length * 1.5);
    var notes = ['حقول: ' + samples.length + ' — بلا تسمية: ' + unlabelled.length + ' — placeholder بس: ' + placeholderOnly.length];
    unlabelled.slice(0, 5).forEach(function (n) { notes.push('🚨 حقل «' + n + '» بلا label ولا aria-label — قارئ الشاشة بيقوله «حقل تحرير» وخلاص'); });
    placeholderOnly.slice(0, 5).forEach(function (n) { notes.push('⚠️ حقل «' + n + '» معتمد على الـ placeholder — بيختفي أول ما المستخدم يكتب، ضيف label ثابت'); });
    if (score >= 9) notes.push('✅ كل الحقول مسماة — النموذج مفهوم بأي وسيلة تنقل');
    return { ok: true, score: score, fields: samples.length, unlabelled: unlabelled.length, placeholderOnly: placeholderOnly.length, notes: notes };
  };

  // 472) الإصدارات SemVer: نزول من 2.0.0 لـ 1.0.0 بيكسر التحديث التلقائي عند المستخدمين
  L.semverAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل إصدار بالترتيب الزمني: 1.2.3'] };
    var RE = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/;
    var rows = ls.map(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      var v = p[0];
      var m = v.match(RE);
      if (!m) return { v: v, valid: false };
      return { v: v, valid: true, major: +m[1], minor: +m[2], patch: +m[3], pre: m[4] || null };
    });
    var valid = rows.filter(function (r) { return r.valid; });
    if (!valid.length) return { ok: false, notes: ['محتاج إصدار SemVer مفهوم على الأقل — الصيغة: 1.2.3'] };
    function cmp(a, b) {
      if (a.major !== b.major) return a.major - b.major;
      if (a.minor !== b.minor) return a.minor - b.minor;
      if (a.patch !== b.patch) return a.patch - b.patch;
      if (!a.pre && b.pre) return 1;
      if (a.pre && !b.pre) return -1;
      return 0;
    }
    var downgrades = 0;
    for (var i = 1; i < valid.length; i++) { if (cmp(valid[i], valid[i - 1]) < 0) downgrades++; }
    var invalid = rows.length - valid.length;
    var prereleases = valid.filter(function (r) { return r.pre; }).length;
    var zeroMajor = valid.filter(function (r) { return r.major === 0; }).length;
    var sorted = valid.slice().sort(cmp);
    var latest = sorted[sorted.length - 1];
    var score = clamp10(10 - invalid * 2.5 - downgrades * 2 - (zeroMajor ? 1 : 0));
    var notes = ['إصدارات: ' + rows.length + ' — صالحة: ' + valid.length + ' — نزولات: ' + downgrades + ' — الأحدث: ' + latest.v];
    rows.filter(function (r) { return !r.valid; }).slice(0, 4).forEach(function (r) { notes.push('🚨 «' + r.v + '» مش SemVer صالح — لازم 3 أرقام بلا صفر بادئ (زي 1.2.3)'); });
    if (downgrades) notes.push('🚨 فيه ' + downgrades + ' نزول إصدار في التسلسل — التحديث التلقائي هيعتبره تراجعًا ومش هيوصله');
    if (prereleases) notes.push('📌 إصدارات تجريبية (prerelease): ' + prereleases + ' — بتتوزع قبل الرسمي، تأكد إنها مقصودة');
    if (zeroMajor) notes.push('📌 إصدارات 0.x: ' + zeroMajor + ' — في SemVer يعني واجهة غير مستقرة، أي تغيير ممكن يكسر');
    if (score >= 9) notes.push('✅ تسلسل الإصدارات سليم — صاعد وبلا صيغ مكسورة');
    notes.push('🔧 الترتيب الصاعد اتنسخ');
    var sortedText = sorted.map(function (r) { return r.v; }).join('\n') + '\nالأحدث: ' + latest.v;
    return { ok: true, score: score, versions: rows.length, valid: valid.length, invalid: invalid, downgrades: downgrades, prereleases: prereleases, latest: latest.v, sortedText: sortedText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta92panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 466–472'); h.style.flex = '1';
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

  tool('466) مدقق مجموع النسب المئوية (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل حصة — الاسم | النسبة:\nyoutube | 60\nfacebook | 30'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق المجموع'); var o = out(s);
    b.onclick = function () { var r = L.sharesSum(t.value); scored(o, r); if (r.ok) copy(r.correctedText, 'الحصص الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('467) مخطط ميزانية زمن بدء التشغيل (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل سكربت — السكربت | ms | حرج؟:\napp.js | 1300 | لا\ncore.js | 100 | نعم'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'ابنِ خطة البدء'); var o = out(s);
    b.onclick = function () { var r = L.startupBudget(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التأجيل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('468) مدقق وسوم viewport والترميز (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق بداية HTML:\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الوسوم'); var o = out(s);
    b.onclick = function () { var r = L.viewportMeta(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'الوسوم المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('469) مدقق توقيت سؤال التعليق المحروق (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر للسؤال — السؤال | بداية | نهاية | مدة الشورت:\nهتفتح البير ولا تمشي؟ | 55 | 60 | 60'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق توقيت السؤال'); var o = out(s);
    b.onclick = function () { var r = L.burnedQuestion(t.value); scored(o, r); if (r.ok) copy(r.planText, 'التوقيت المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('470) مدقق توازن التعليق والموسيقى (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | تعليق | موسيقى | مؤثرات:\nالبير | -16 | -18 | -30\nالبيت | -16 | -28 | -24'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التوازن'); var o = out(s);
    b.onclick = function () { var r = L.audioBalance(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المستويات المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('471) فحص تسميات حقول النماذج على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص تسميات الحقول'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('input, select, textarea');
      for (var i = 0; i < els.length && samples.length < 80; i++) {
        var e = els[i];
        if (wrap.contains(e)) continue;
        var type = (e.getAttribute('type') || '').toLowerCase();
        if (type === 'hidden' || type === 'submit' || type === 'button' || type === 'reset' || type === 'image') continue;
        var id = e.getAttribute('id') || '';
        var hasLabel = false;
        if (id && document.querySelector('label[for="' + id + '"]')) hasLabel = true;
        var p = e.parentElement;
        while (p && !hasLabel) { if (p.tagName === 'LABEL') hasLabel = true; p = p.parentElement; }
        var aria = (e.getAttribute('aria-label') || '').trim() || (e.getAttribute('aria-labelledby') || '').trim();
        var labelled = hasLabel || !!aria;
        var ph = (e.getAttribute('placeholder') || '').trim();
        samples.push({
          name: (e.getAttribute('name') || id || ph || type || e.tagName).slice(0, 24),
          labelled: labelled,
          placeholderOnly: !labelled && !!ph
        });
      }
      scored(o, L.formLabels(samples));
    };
    s.appendChild(b);
  });

  tool('472) مدقق ترتيب الإصدارات SemVer (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل إصدار بالترتيب:\n1.2.3\n1.3.0\n2.0.0'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الإصدارات'); var o = out(s);
    b.onclick = function () { var r = L.semverAudit(t.value); scored(o, r); if (r.ok) copy(r.sortedText, 'الترتيب الصاعد اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta92drawerSec')) return;
    var sec = el('div'); sec.id = 'ta92drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 466–472');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta92drawerSec')) clearInterval(iv); }, 500);
})();
