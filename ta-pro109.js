// ta-pro109-v1 — hourly 2026-12-18 19:55 Cairo: items 585-591
// 585 subheading audit (quality: مدقق العناوين الفرعية),
// 586 lazy module plan (speed: مخطط تحميل الوحدات المؤجلة),
// 587 cookie attribute audit (browsing: مدقق خصائص ملفات التعريف),
// 588 face framing audit (production: مدقق تأطير الوجوه في الإطار),
// 589 audio scene duration match audit (production: مدقق تطابق مدة الصوت والمشهد),
// 590 live obscured content scan (interface: فحص المحتوى المحجوب حي),
// 591 country code audit (tools: مدقق أكواد الدول).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro109-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 585) العناوين الفرعية: عنوان طويل أو مرقم غلط أو بلا معنى بيخلي القارئ يعدي القسم كله
  L.subheadingAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل عنوان فرعي — المدقق بيقيس الطول والترقيم والتكرار'] };
    var tooLong = 0, tooShort = 0, numbered = 0, badNumbering = 0, dupes = 0, vague = 0, bad = [], seen = {};
    var VAGUE = ['مقدمة', 'نظرة عامة', 'تفاصيل', 'أخرى', 'معلومات', 'الموضوع'];
    var expectedNum = 1;
    ls.forEach(function (h) {
      var clean = h.replace(/^#+\s*/, '');
      var issues = [];
      if (clean.length > 60) { tooLong++; issues.push('طوله ' + clean.length + ' حرف — فوق 60 بيتقص من الفهرس'); }
      if (clean.length < 4) { tooShort++; issues.push('قصير زيادة — مش بيقول حاجة'); }
      var m = clean.match(/^(\d+)[.\-)]\s*/);
      if (m) {
        numbered++;
        var n = parseInt(m[1], 10);
        if (n !== expectedNum) { badNumbering++; issues.push('ترقيمه ' + n + ' والمتوقع ' + expectedNum); }
        expectedNum = n + 1;
      }
      var key = clean.replace(/^\d+[.\-)]\s*/, '').toLowerCase();
      if (seen[key]) { dupes++; issues.push('مكرر — عنوانين زي بعض بيضيعوا القارئ'); }
      seen[key] = true;
      if (VAGUE.indexOf(key) >= 0) { vague++; issues.push('عنوان غامض — قول القسم ده بيجاوب على إيه'); }
      if (issues.length) bad.push('«' + clean + '»: ' + issues.join('؛ '));
    });
    var mixedNumbering = numbered > 0 && numbered < ls.length ? 1 : 0;
    var score = clamp10(10 - Math.min(tooLong, 3) - Math.min(tooShort, 2) - Math.min(badNumbering, 3) - Math.min(dupes, 2) - Math.min(vague, 2) - (mixedNumbering ? 1 : 0));
    var notes = ['عناوين: ' + ls.length + ' — طويلة: ' + tooLong + ' — قصيرة: ' + tooShort + ' — ترقيم غلط: ' + badNumbering + ' — مكررة: ' + dupes + ' — غامضة: ' + vague + ' — ترقيم مختلط: ' + (mixedNumbering ? 'أيوه' : 'لا')];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (mixedNumbering) notes.push('⚠️ عناوين مرقمة وعناوين لا — وحّد الأسلوب');
    if (score >= 9) notes.push('✅ العناوين واضحة ومرقمة صح — الفهرس بيشد');
    notes.push('🔧 العناوين المنظفة اتنسخت');
    var planText = ls.map(function (h, i) {
      var clean = h.replace(/^#+\s*/, '').replace(/^\d+[.\-)]\s*/, '');
      if (clean.length > 60) clean = clean.slice(0, 57) + '…';
      return (numbered > 0 ? (i + 1) + '. ' : '') + clean;
    }).join('\n');
    return { ok: true, score: score, total: ls.length, tooLong: tooLong, tooShort: tooShort, badNumbering: badNumbering, dupes: dupes, vague: vague, mixedNumbering: mixedNumbering, planText: planText, notes: notes };
  };

  // 586) الوحدات المؤجلة: وحدة بتتفتح مرة في الشهر محملة في كل فتح بتهدر زمن الكل
  L.lazyModulePlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل وحدة — الاسم | الحجم KB | مرات الفتح في الجلسة: محرر صور | 90 | 0.1'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var kb = num(p[1]), opens = num(p[2]);
      if (kb === null || opens === null || kb < 0 || opens < 0) return;
      rows.push({ name: p[0], kb: kb, opens: opens });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج وحدة مفهومة على الأقل — محرر صور | 90 | 0.1'] };
    var deferrable = rows.filter(function (r) { return r.opens < 0.5 && r.kb >= 20; });
    var savingsKb = r1(deferrable.reduce(function (s, r) { return s + r.kb; }, 0));
    var estMsSaved = Math.round(savingsKb * 0.35);
    var heavyFrequent = rows.filter(function (r) { return r.opens >= 2 && r.kb > 150; }).length;
    var score = clamp10(10 - Math.min(deferrable.length, 4) - Math.min(heavyFrequent, 2));
    var notes = ['وحدات: ' + rows.length + ' — قابلة للتأجيل: ' + deferrable.length + ' بتوفير ' + savingsKb + ' KB (~' + estMsSaved + 'ms) — تقيلة ومتكررة: ' + heavyFrequent];
    deferrable.slice(0, 5).forEach(function (r) { notes.push('⚠️ «' + r.name + '» ' + r.kb + ' KB وبتتفتح ' + r.opens + ' مرة في الجلسة — حمّلها عند أول طلب بس'); });
    if (heavyFrequent) notes.push('⚠️ ' + heavyFrequent + ' وحدة تقيلة وبتتفتح كتير — قسّمها داخليًا بدل تأجيلها');
    if (score >= 9) notes.push('✅ التحميل على قد الاستخدام — مفيش هدر');
    notes.push('🔧 خطة التأجيل اتنسخت');
    var planText = rows.slice().sort(function (a, b) { return a.opens - b.opens; }).map(function (r) {
      return r.name + ': ' + r.kb + ' KB — فتحات/جلسة ' + r.opens + ' — ' + (r.opens < 0.5 && r.kb >= 20 ? 'تأجيل: import() عند أول طلب' : 'تحميل فوري');
    }).join('\n') + '\nالتوفير: ' + savingsKb + ' KB من أول فتح';
    return { ok: true, score: score, modules: rows.length, deferrable: deferrable.length, savingsKb: savingsKb, estMsSaved: estMsSaved, heavyFrequent: heavyFrequent, planText: planText, notes: notes };
  };

  // 587) خصائص الكوكيز: جلسة بلا HttpOnly بتتسرق بسكربت، وبلا SameSite بتتفتح لهجمات CSRF
  L.cookieAttributeAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل كوكي — الاسم | الخصائص: session | HttpOnly; Secure; SameSite=Lax'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      rows.push({ name: p[0], attrs: p[1] || '' });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج كوكي مفهوم على الأقل — session | HttpOnly; Secure'] };
    var sessionNoHttpOnly = 0, noSecure = 0, noSameSite = 0, longLived = 0, bad = [];
    rows.forEach(function (r) {
      var a = r.attrs.toLowerCase();
      var isSession = /session|auth|token|sid/i.test(r.name);
      var issues = [];
      if (isSession && !/httponly/.test(a)) { sessionNoHttpOnly++; issues.push('كوكي جلسة بلا HttpOnly — أي سكربت يقدر يسرقها'); }
      if (!/secure/.test(a)) { noSecure++; issues.push('بلا Secure — بتتبعت على http مكشوفة'); }
      if (!/samesite/.test(a)) { noSameSite++; issues.push('بلا SameSite — معرضة لهجمات CSRF'); }
      var m = a.match(/max-age\s*=\s*(\d+)/);
      if (m && parseInt(m[1], 10) > 31536000) { longLived++; issues.push('عمرها فوق سنة — قلّله على قد الحاجة'); }
      if (issues.length) bad.push(r.name + ': ' + issues.join('؛ '));
    });
    var score = clamp10(10 - Math.min(sessionNoHttpOnly * 3, 6) - Math.min(noSecure, 3) - Math.min(noSameSite, 3) - Math.min(longLived, 1));
    var notes = ['كوكيز: ' + rows.length + ' — جلسة بلا HttpOnly: ' + sessionNoHttpOnly + ' — بلا Secure: ' + noSecure + ' — بلا SameSite: ' + noSameSite + ' — عمر فوق سنة: ' + longLived];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ الكوكيز مقفلة — الجلسة محمية من السرقة والـ CSRF');
    notes.push('🔧 الخصائص المقترحة اتنسخت');
    var planText = rows.map(function (r) {
      var isSession = /session|auth|token|sid/i.test(r.name);
      return r.name + ': ' + (isSession ? 'HttpOnly; Secure; SameSite=Lax; Path=/' : 'Secure; SameSite=Lax; Path=/');
    }).join('\n');
    return { ok: true, score: score, total: rows.length, sessionNoHttpOnly: sessionNoHttpOnly, noSecure: noSecure, noSameSite: noSameSite, longLived: longLived, planText: planText, notes: notes };
  };

  // 588) تأطير الوجوه: وجه مقصوص عند الحافة أو صغير زيادة بيضيع تعبير الذروة
  L.faceFramingAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل إطار — الإطار | نسبة الوجه من العرض % | الوجه مقصوص؟: F1 | 35 | لا'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var pct = num(p[1]);
      if (pct === null || pct < 0 || pct > 100) return;
      var clipped = /أيوه|نعم|yes/i.test(p[2]);
      rows.push({ name: p[0], pct: pct, clipped: clipped });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج إطار مفهوم على الأقل — F1 | 35 | لا'] };
    var clippedCount = rows.filter(function (r) { return r.clipped; }).length;
    var tooSmall = rows.filter(function (r) { return r.pct < 10; }).length;
    var tooBig = rows.filter(function (r) { return r.pct > 70; }).length;
    var inconsistent = 0;
    for (var i = 1; i < rows.length; i++) { if (Math.abs(rows[i].pct - rows[i - 1].pct) > 30) inconsistent++; }
    var score = clamp10(10 - Math.min(clippedCount * 2, 6) - Math.min(tooSmall, 3) - Math.min(tooBig, 2) - Math.min(inconsistent, 2));
    var notes = ['إطارات: ' + rows.length + ' — وجوه مقصوصة: ' + clippedCount + ' — صغيرة تحت 10%: ' + tooSmall + ' — كبيرة فوق 70%: ' + tooBig + ' — قفزات حجم: ' + inconsistent];
    rows.forEach(function (r) {
      if (r.clipped) notes.push('🚨 «' + r.name + '»: الوجه مقصوص عند الحافة — وسّع التأطير');
      else if (r.pct < 10) notes.push('⚠️ «' + r.name + '»: الوجه ' + r.pct + '% بس — التعبير مش هيبان على الموبايل');
    });
    if (inconsistent) notes.push('⚠️ ' + inconsistent + ' قفزة حجم وجه فوق 30% بين إطارين — قرّب الأحجام');
    if (score >= 9) notes.push('✅ الوجوه مؤطرة صح — التعبير واصل في كل إطار');
    notes.push('🔧 قائمة إصلاح التأطير اتنسخت');
    var planText = rows.map(function (r) {
      var fixes = [];
      if (r.clipped) fixes.push('وسّع التأطير عشان الوجه يكمل');
      if (r.pct < 10) fixes.push('قرّب الكاميرا — الوجه لازم 20-50%');
      if (r.pct > 70) fixes.push('بعّد شوية — الوجه خنق الإطار');
      return r.name + ' (' + r.pct + '%): ' + (fixes.length ? fixes.join('؛ ') : 'سليم');
    }).join('\n');
    return { ok: true, score: score, frames: rows.length, clipped: clippedCount, tooSmall: tooSmall, tooBig: tooBig, inconsistent: inconsistent, planText: planText, notes: notes };
  };

  // 589) مدة الصوت والمشهد: صوت أطول من المشهد بيقطع، وصمت ذيل طويل بيخلي المشهد ميت
  L.audioSceneDurationMatch = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | مدة الصوت ث | مدة المشهد ث: الافتتاحية | 4.2 | 5'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var audio = num(p[1]), scene = num(p[2]);
      if (audio === null || scene === null || audio < 0 || scene <= 0) return;
      rows.push({ name: p[0], audio: audio, scene: scene, diff: r1(audio - scene) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — الافتتاحية | 4.2 | 5'] };
    var overrun = rows.filter(function (r) { return r.diff > 0.3; }).length;
    var deadTail = rows.filter(function (r) { return r.diff < -1.5; }).length;
    var tight = rows.filter(function (r) { return Math.abs(r.diff) <= 0.3; }).length;
    var totalAudio = r1(rows.reduce(function (s, r) { return s + r.audio; }, 0));
    var totalScene = r1(rows.reduce(function (s, r) { return s + r.scene; }, 0));
    var score = clamp10(10 - Math.min(overrun * 2, 6) - Math.min(deadTail, 3));
    var notes = ['مشاهد: ' + rows.length + ' — صوت أطول من المشهد: ' + overrun + ' — ذيل صمت فوق 1.5 ث: ' + deadTail + ' — متطابقة: ' + tight + ' — صوت كلي ' + totalAudio + ' ث مقابل مشاهد ' + totalScene + ' ث'];
    rows.forEach(function (r) {
      if (r.diff > 0.3) notes.push('🚨 «' + r.name + '»: الصوت أطول بـ ' + r.diff + ' ث — هيتقطع أو هيمد المشهد غصب');
      else if (r.diff < -1.5) notes.push('⚠️ «' + r.name + '»: صمت ذيل ' + Math.abs(r.diff) + ' ث — قصّر المشهد أو زوّد نَفَس مقصود');
    });
    if (score >= 9) notes.push('✅ الصوت على قد المشاهد — مفيش قطع ولا هواء ميت');
    notes.push('🔧 مدد المشاهد المصححة اتنسخت');
    var planText = rows.map(function (r) {
      var fixed = Math.max(1, r1(r.audio + 0.4));
      return r.name + ': صوت ' + r.audio + ' ث ← مشهد ' + fixed + ' ث (نَفَس 0.4)';
    }).join('\n');
    return { ok: true, score: score, scenes: rows.length, overrun: overrun, deadTail: deadTail, tight: tight, totalAudio: totalAudio, totalScene: totalScene, planText: planText, notes: notes };
  };

  // 590) محتوى محجوب: شريط ثابت بيغطي آخر الشاشة بيخلي آخر سطر أو زرار مش باين
  L.liveObscuredScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على عناصر الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش عناصر في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var obscured = 0, clippedBottom = 0, bad = [];
    samples.forEach(function (s) {
      if (s.obscuredPct && s.obscuredPct >= 50) { obscured++; bad.push(s.name + ': ' + s.obscuredPct + '% منه محجوب — شريط ثابت بيغطيه'); }
      else if (s.obscuredPct && s.obscuredPct > 0) { obscured++; bad.push(s.name + ': ' + s.obscuredPct + '% محجوب جزئيًا'); }
      if (s.clippedBottom) { clippedBottom++; bad.push(s.name + ': مقصوص من تحت — آخره مش باين'); }
    });
    var score = clamp10(10 - Math.min(obscured * 2, 6) - Math.min(clippedBottom, 3));
    var notes = ['عناصر: ' + samples.length + ' — محجوبة: ' + obscured + ' — مقصوصة من تحت: ' + clippedBottom];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ مفيش حاجة محجوبة — كل المحتوى باين');
    notes.push('🔧 قائمة إصلاح الحجب اتنسخت');
    var planText = samples.map(function (s) {
      var fixes = [];
      if (s.obscuredPct > 0) fixes.push('زوّد scroll-padding أو padding-bottom على قد الشريط الثابت');
      if (s.clippedBottom) fixes.push('راجع overflow والارتفاعات الثابتة');
      return s.name + ': ' + (fixes.length ? fixes.join('؛ ') : 'سليم');
    }).join('\n');
    return { ok: true, score: score, total: samples.length, obscured: obscured, clippedBottom: clippedBottom, planText: planText, notes: notes };
  };

  // 591) أكواد الدول: كود دولة غلط بيوقع الشحن والتحقق من العناوين
  var COUNTRIES = { EG: 'EGY', US: 'USA', GB: 'GBR', SA: 'SAU', AE: 'ARE', KW: 'KWT', QA: 'QAT', JO: 'JOR', MA: 'MAR', TN: 'TUN', DZ: 'DZA', LY: 'LBY', SD: 'SDN', IQ: 'IRQ', LB: 'LBN', SY: 'SYR', YE: 'YEM', OM: 'OMN', BH: 'BHR', PS: 'PSE', FR: 'FRA', DE: 'DEU', ES: 'ESP', IT: 'ITA', PT: 'PRT', NL: 'NLD', CH: 'CHE', AT: 'AUT', BE: 'BEL', SE: 'SWE', NO: 'NOR', DK: 'DNK', FI: 'FIN', PL: 'POL', GR: 'GRC', TR: 'TUR', RU: 'RUS', UA: 'UKR', CN: 'CHN', JP: 'JPN', KR: 'KOR', IN: 'IND', PK: 'PAK', BD: 'BGD', TH: 'THA', MY: 'MYS', ID: 'IDN', PH: 'PHL', VN: 'VNM', SG: 'SGP', HK: 'HKG', AU: 'AUS', NZ: 'NZL', CA: 'CAN', MX: 'MEX', BR: 'BRA', AR: 'ARG', ZA: 'ZAF', NG: 'NGA', KE: 'KEN', GH: 'GHA', ET: 'ETH', IR: 'IRN', IL: 'ISR', AF: 'AFG' };
  L.countryCodeAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل كود دولة — مثال: EG أو EGY'] };
    var tokens = src.split(/[\n,،\s]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج كود دولة واحد على الأقل — EG'] };
    var alpha3Values = Object.keys(COUNTRIES).map(function (k) { return COUNTRIES[k]; });
    var badShape = 0, unknown = 0, wrongCase = 0, dupes = 0, bad = [], seen = {}, normalized = [];
    tokens.forEach(function (tk) {
      var shapeOk = /^[A-Za-z]{2,3}$/.test(tk);
      if (!shapeOk) { badShape++; bad.push('«' + tk + '»: مش 2-3 حروف — ISO 3166 حرفين أو تلاتة'); return; }
      var upper = tk.toUpperCase();
      if (tk !== upper) { wrongCase++; bad.push('«' + tk + '»: حروف صغيرة — الكود بيبقى كبير (' + upper + ')'); }
      var known = upper.length === 2 ? !!COUNTRIES[upper] : alpha3Values.indexOf(upper) >= 0;
      if (!known) { unknown++; bad.push('«' + tk + '»: مش في قائمة الدول المعروفة — اتأكد منه'); }
      var alpha2 = upper.length === 2 ? upper : Object.keys(COUNTRIES).filter(function (k) { return COUNTRIES[k] === upper; })[0] || upper;
      if (seen[alpha2]) { dupes++; bad.push('«' + tk + '»: نفس الدولة مكررة (' + alpha2 + ')'); }
      seen[alpha2] = true;
      if (known && normalized.indexOf(alpha2) < 0) normalized.push(alpha2);
    });
    var score = clamp10(10 - Math.min(badShape * 2, 6) - Math.min(unknown, 3) - Math.min(wrongCase, 2) - Math.min(dupes, 1));
    var notes = ['أكواد: ' + tokens.length + ' — شكل غلط: ' + badShape + ' — غير معروفة: ' + unknown + ' — حالة حروف غلط: ' + wrongCase + ' — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ الأكواد سليمة — كل دولة معروفة وموحدة');
    var planText = normalized.join('\n');
    if (planText) notes.push('🔧 الأكواد الموحدة alpha-2 اتنسخت');
    return { ok: true, score: score, total: tokens.length, badShape: badShape, unknown: unknown, wrongCase: wrongCase, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta109panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 585–591'); h.style.flex = '1';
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

  tool('585) مدقق العناوين الفرعية (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل عنوان:\n1. البداية\n2. الذروة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق العناوين الفرعية'); var o = out(s);
    b.onclick = function () { var r = L.subheadingAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'العناوين المنظفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('586) مخطط تحميل الوحدات المؤجلة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل وحدة — الاسم | KB | فتحات/جلسة:\nمحرر صور | 90 | 0.1'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب التأجيل'); var o = out(s);
    b.onclick = function () { var r = L.lazyModulePlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التأجيل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('587) مدقق خصائص ملفات التعريف (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل كوكي — الاسم | الخصائص:\nsession | HttpOnly; Secure; SameSite=Lax'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الكوكيز'); var o = out(s);
    b.onclick = function () { var r = L.cookieAttributeAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الخصائص المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('588) مدقق تأطير الوجوه في الإطار (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل إطار — الإطار | نسبة الوجه % | مقصوص؟:\nF1 | 35 | لا'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق تأطير الوجوه'); var o = out(s);
    b.onclick = function () { var r = L.faceFramingAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة إصلاح التأطير اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('589) مدقق تطابق مدة الصوت والمشهد (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | صوت ث | مشهد ث:\nالافتتاحية | 4.2 | 5'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق تطابق المدد'); var o = out(s);
    b.onclick = function () { var r = L.audioSceneDurationMatch(t.value); scored(o, r); if (r.ok) copy(r.planText, 'مدد المشاهد المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('590) فحص المحتوى المحجوب على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الحجب'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('button, a, input, textarea, [role="button"]');
      var vh = window.innerHeight || 800;
      for (var i = 0; i < els.length; i++) {
        var e = els[i];
        if (wrap.contains(e)) continue;
        var r = e.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        var obscuredPct = 0;
        if (cx >= 0 && cy >= 0 && cx < window.innerWidth && cy < vh) {
          var top = document.elementFromPoint(cx, cy);
          if (top && top !== e && !e.contains(top) && !top.contains(e)) obscuredPct = 100;
        }
        var name = e.id ? (e.tagName.toLowerCase() + '#' + e.id) : (e.tagName.toLowerCase() + ' ' + (samples.length + 1));
        samples.push({ name: name, obscuredPct: obscuredPct, clippedBottom: r.bottom > vh && r.top < vh && obscuredPct === 100 });
      }
      var r2 = L.liveObscuredScan(samples);
      scored(o, r2);
      if (r2.ok) copy(r2.planText, 'قائمة إصلاح الحجب اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('591) مدقق أكواد الدول (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل كود دولة:\nEG\nSAU'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق أكواد الدول'); var o = out(s);
    b.onclick = function () { var r = L.countryCodeAudit(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'الأكواد الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta109drawerSec')) return;
    var sec = el('div'); sec.id = 'ta109drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 585–591');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta109drawerSec')) clearInterval(iv); }, 500);
})();
