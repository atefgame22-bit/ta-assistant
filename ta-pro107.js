// ta-pro107-v1 — hourly 2026-12-18 19:55 Cairo: items 571-577
// 571 narrative tense audit (quality: مدقق اتساق زمن السرد),
// 572 code splitting plan (speed: مخطط تقسيم الحزم البرمجية),
// 573 cache header audit (browsing: مدقق ترويسات التخزين المؤقت),
// 574 interior exterior balance audit (production: مدقق توازن المشاهد الداخلية والخارجية),
// 575 short ending audit (production: مدقق جودة نهاية الشورت),
// 576 live motion scan (interface: فحص حركة الشاشة حي),
// 577 IP address audit (tools: مدقق عناوين IP).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro107-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 571) زمن السرد: خلط ماضي ومضارع في نفس المشهد بلا علامة فلاش باك بيخلي القارئ يتلخبط إمتى الحدث
  var PAST_MARKERS = ['كان', 'كانت', 'حدث', 'ذهب', 'قال', 'دخل', 'خرج', 'رأى', 'سمع', 'وقف', 'جلس', 'فتح', 'أغلق'];
  var PRESENT_MARKERS = ['يحدث', 'يذهب', 'يقول', 'يدخل', 'يخرج', 'يرى', 'يسمع', 'يقف', 'يجلس', 'يفتح', 'يغلق', 'الآن', 'دلوقتي'];
  var FLASH_MARKERS = ['قبل', 'زمان', 'ذكريات', 'تذكر', 'رجع بذاكرته', 'فلاش'];
  L.narrativeTenseAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد أو جملة — المدقق بيقيس خلط الماضي والمضارع والفلاش باك بلا علامة'] };
    var rows = ls.map(function (ln) {
      var past = PAST_MARKERS.filter(function (m) { return ln.indexOf(m) >= 0; }).length;
      var present = PRESENT_MARKERS.filter(function (m) { return ln.indexOf(m) >= 0; }).length;
      var flash = FLASH_MARKERS.some(function (m) { return ln.indexOf(m) >= 0; });
      var tense = past > present ? 'past' : (present > past ? 'present' : 'mixed');
      return { text: ln, past: past, present: present, flash: flash, tense: tense };
    });
    var mixed = rows.filter(function (r) { return r.tense === 'mixed' && r.past > 0 && r.present > 0; }).length;
    var flips = 0;
    for (var i = 1; i < rows.length; i++) {
      if (rows[i].tense !== 'mixed' && rows[i - 1].tense !== 'mixed' && rows[i].tense !== rows[i - 1].tense && !rows[i].flash && !rows[i - 1].flash) flips++;
    }
    var flashNoMark = 0;
    rows.forEach(function (r, i) {
      if (i > 0 && r.tense === 'past' && rows[i - 1].tense === 'present' && !r.flash) flashNoMark++;
    });
    var score = clamp10(10 - Math.min(mixed * 2, 4) - Math.min(flips, 3) - Math.min(flashNoMark, 3));
    var notes = ['سطور: ' + rows.length + ' — سطور مختلطة الزمن: ' + mixed + ' — قلبات زمن بلا علامة: ' + flips + ' — فلاش باك بلا علامة: ' + flashNoMark];
    rows.forEach(function (r, i) {
      if (r.tense === 'mixed' && r.past > 0 && r.present > 0) notes.push('🚨 سطر ' + (i + 1) + ': ماضي ومضارع مختلطين — وحّد الزمن أو علّم الانتقال');
    });
    if (flips) notes.push('⚠️ ' + flips + ' قلبة زمن من غير علامة انتقال — ضيف «قبل كده» أو وحّد الزمن');
    if (flashNoMark) notes.push('⚠️ ' + flashNoMark + ' رجوع للماضي بعد مضارع بلا علامة — ده فلاش باك صامت بيتلخبط');
    if (score >= 9) notes.push('✅ زمن السرد متسق — القارئ عارف إمتى كل حدث');
    notes.push('🔧 خريطة أزمنة السطور اتنسخت');
    var planText = rows.map(function (r, i) {
      return 'سطر ' + (i + 1) + ': ' + (r.tense === 'past' ? 'ماضي' : r.tense === 'present' ? 'مضارع' : 'مختلط') + (r.flash ? ' (فيه علامة زمن)' : '');
    }).join('\n');
    return { ok: true, score: score, total: rows.length, mixed: mixed, flips: flips, flashNoMark: flashNoMark, planText: planText, notes: notes };
  };

  // 572) تقسيم الحزم: كود نادر الاستخدام محمل في أول فتح بيأخر الكل على الفاضي
  L.codeSplittingPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل وحدة — الاسم | الحجم KB | نسبة الاستخدام %: محرر | 180 | 10'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var kb = num(p[1]), use = num(p[2]);
      if (kb === null || use === null || kb < 0 || use < 0 || use > 100) return;
      rows.push({ name: p[0], kb: kb, use: use });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج وحدة مفهومة على الأقل — محرر | 180 | 10'] };
    var totalKb = r1(rows.reduce(function (s, r) { return s + r.kb; }, 0));
    var lazyCandidates = rows.filter(function (r) { return r.use < 30 && r.kb >= 30; });
    var savingsKb = r1(lazyCandidates.reduce(function (s, r) { return s + r.kb; }, 0));
    var bigBundle = rows.filter(function (r) { return r.kb > 200; }).length;
    var estMsSaved = Math.round(savingsKb * 0.35);
    var score = clamp10(10 - Math.min(lazyCandidates.length, 4) - Math.min(bigBundle, 3) - (totalKb > 600 ? 1 : 0));
    var notes = ['وحدات: ' + rows.length + ' — الحجم الكلي: ' + totalKb + ' KB — مرشحة للتأجيل: ' + lazyCandidates.length + ' بتوفير ' + savingsKb + ' KB (~' + estMsSaved + 'ms) — وحدات فوق 200 KB: ' + bigBundle];
    lazyCandidates.slice(0, 5).forEach(function (r) { notes.push('⚠️ «' + r.name + '» ' + r.kb + ' KB وبتتستخدم ' + r.use + '% بس — حمّلها عند الطلب'); });
    if (bigBundle) notes.push('⚠️ ' + bigBundle + ' وحدة فوق 200 KB — قسّمها أو حمّل أجزاءها عند الحاجة');
    if (score >= 9) notes.push('✅ الحزم مقسمة صح — أول فتح بيحمل اللي بيستخدم بس');
    notes.push('🔧 خطة التقسيم اتنسخت');
    var planText = rows.slice().sort(function (a, b) { return a.use - b.use; }).map(function (r) {
      return r.name + ': ' + r.kb + ' KB — استخدام ' + r.use + '% — ' + (r.use < 30 && r.kb >= 30 ? 'تأجيل (dynamic import)' : 'يبقى في الحزمة الأساسية');
    }).join('\n') + '\nالتوفير عند التأجيل: ' + savingsKb + ' KB (~' + estMsSaved + 'ms من أول فتح)';
    return { ok: true, score: score, modules: rows.length, totalKb: totalKb, lazyCount: lazyCandidates.length, savingsKb: savingsKb, bigBundle: bigBundle, estMsSaved: estMsSaved, planText: planText, notes: notes };
  };

  // 573) ترويسات التخزين: ثابت بلا كاش بيتحمل كل مرة، وHTML بكاش طويل بيخلي التحديثات ما توصلش
  L.cacheHeaderAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مورد — المسار | Cache-Control: /app.js | public, max-age=31536000, immutable'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      rows.push({ path: p[0], header: p[1] || '' });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مورد مفهوم على الأقل — /app.js | public, max-age=3600'] };
    var noCacheStatic = 0, longHtml = 0, hashedNoImmutable = 0, shortStatic = 0, bad = [];
    rows.forEach(function (r) {
      var h = r.header.toLowerCase();
      var isHtml = /\.html?$/.test(r.path) || r.path === '/';
      var isStatic = /\.(js|css|png|jpe?g|svg|woff2?|webp|ico)$/.test(r.path);
      var hashed = /[.-][0-9a-f]{6,}\./i.test(r.path);
      var m = h.match(/max-age\s*=\s*(\d+)/);
      var maxAge = m ? parseInt(m[1], 10) : null;
      var issues = [];
      if (isStatic && (/no-store/.test(h) || /no-cache/.test(h) || maxAge === 0)) { noCacheStatic++; issues.push('ثابت بلا كاش — بيتحمل من الصفر كل زيارة'); }
      if (isStatic && maxAge !== null && maxAge > 0 && maxAge < 86400) { shortStatic++; issues.push('كاش ثابت أقل من يوم — طوّله'); }
      if (hashed && !/immutable/.test(h)) { hashedNoImmutable++; issues.push('اسم فيه بصمة بلا immutable — ضيفها والكاش يبقى سنة بأمان'); }
      if (isHtml && maxAge !== null && maxAge > 300) { longHtml++; issues.push('HTML بكاش طويل — التحديثات مش هتوصل، خليه قصير أو no-cache'); }
      if (issues.length) bad.push(r.path + ': ' + issues.join('؛ '));
    });
    var score = clamp10(10 - Math.min(noCacheStatic * 2, 4) - Math.min(longHtml * 2, 4) - Math.min(hashedNoImmutable, 2) - Math.min(shortStatic, 2));
    var notes = ['موارد: ' + rows.length + ' — ثابت بلا كاش: ' + noCacheStatic + ' — HTML بكاش طويل: ' + longHtml + ' — مبصوم بلا immutable: ' + hashedNoImmutable + ' — كاش قصير: ' + shortStatic];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ التخزين مضبوط — الثابت بيتكاش والصفحة بتتحدث');
    notes.push('🔧 الترويسات المقترحة اتنسخت');
    var planText = rows.map(function (r) {
      var isHtml = /\.html?$/.test(r.path) || r.path === '/';
      var hashed = /[.-][0-9a-f]{6,}\./i.test(r.path);
      var suggested = isHtml ? 'no-cache' : (hashed ? 'public, max-age=31536000, immutable' : 'public, max-age=86400');
      return r.path + ': Cache-Control: ' + suggested;
    }).join('\n');
    return { ok: true, score: score, total: rows.length, noCacheStatic: noCacheStatic, longHtml: longHtml, hashedNoImmutable: hashedNoImmutable, shortStatic: shortStatic, planText: planText, notes: notes };
  };

  // 574) داخلي وخارجي: شورت كله في أوضة واحدة بيخنق، وتبديل سريع بلا تأسيس بيضيع المشاهد
  L.interiorExteriorBalance = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | داخلي أو خارجي: الأوضة | داخلي'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var kind = /خارج/.test(p[1]) ? 'ext' : (/داخل/.test(p[1]) ? 'int' : null);
      if (!kind) return;
      rows.push({ name: p[0], kind: kind });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — الأوضة | داخلي'] };
    var intCount = rows.filter(function (r) { return r.kind === 'int'; }).length;
    var extCount = rows.length - intCount;
    var intPct = Math.round(intCount / rows.length * 100);
    var allInt = extCount === 0 && rows.length >= 3;
    var allExt = intCount === 0 && rows.length >= 3;
    var switches = 0;
    for (var i = 1; i < rows.length; i++) { if (rows[i].kind !== rows[i - 1].kind) switches++; }
    var rapidSwitch = switches >= 3 ? switches - 1 : 0;
    var extNoEstablish = rows.length > 1 && rows[0].kind === 'int' && rows[1].kind === 'ext' && rows.length >= 3 ? 0 : 0;
    var score = clamp10(10 - (allInt ? 3 : 0) - (allExt ? 2 : 0) - Math.min(rapidSwitch, 3));
    var notes = ['مشاهد: ' + rows.length + ' — داخلي: ' + intCount + ' (' + intPct + '%) — خارجي: ' + extCount + ' — تبديلات سريعة: ' + rapidSwitch];
    if (allInt) notes.push('🚨 الشورت كله داخلي — مكان واحد بيخنق العين، اخرج بمشهد خارجي واحد على الأقل');
    if (allExt) notes.push('⚠️ الشورت كله خارجي — مفيش لحظة حميمية داخلية، مشهد داخلي واحد بيعمّق');
    if (rapidSwitch) notes.push('⚠️ ' + rapidSwitch + ' تبديل داخلي/خارجي متتالي بسرعة — المشاهد بيضيع مكانه، ثبّت مشهدين ورا بعض في نفس النوع');
    if (score >= 9) notes.push('✅ التوازن مضبوط — تنوع أماكن من غير تشتيت');
    notes.push('🔧 خريطة الأماكن اتنسخت');
    var planText = rows.map(function (r, i) { return (i + 1) + '. ' + r.name + ' — ' + (r.kind === 'int' ? 'داخلي' : 'خارجي'); }).join('\n');
    return { ok: true, score: score, scenes: rows.length, intCount: intCount, extCount: extCount, intPct: intPct, allInt: allInt, allExt: allExt, rapidSwitch: rapidSwitch, planText: planText, notes: notes };
  };

  // 575) نهاية الشورت: نهاية بلا سؤال أو لوب بتخلي المشاهد يمشي، وتلخيص مكرر بيحرق الإحساس
  L.shortEndingAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل سطر في آخر الشورت — آخر 3 سطور على الأقل'] };
    var tail = ls.slice(-3);
    var lastLine = ls[ls.length - 1];
    var hasQuestion = tail.some(function (l) { return /[؟?]/.test(l); });
    var hasLoop = /من الأول|تاني|يرجع|بدأنا|نفس/.test(tail.join(' '));
    var subscribeAsk = tail.some(function (l) { return /اشترك|تابعنا|لايك/.test(l); });
    var moralBurned = tail.some(function (l) { return /العبرة|المغزى|اتعلمنا|الدرس/.test(l); });
    var summaryRepeat = false;
    if (ls.length >= 4) {
      var firstWords = ls[0].split(/\s+/).slice(0, 3).join(' ');
      summaryRepeat = tail.some(function (l) { return firstWords && l.indexOf(firstWords) >= 0; });
    }
    var openEnding = !hasQuestion && !hasLoop;
    var score = clamp10(10 - (openEnding ? 3 : 0) - (moralBurned ? 2 : 0) - (subscribeAsk ? 1 : 0) - (summaryRepeat ? 1 : 0));
    var notes = ['سطور النهاية: ' + tail.length + ' — سؤال محروق: ' + (hasQuestion ? 'أيوه' : 'لا') + ' — لوب: ' + (hasLoop ? 'أيوه' : 'لا') + ' — مغزى محروق: ' + (moralBurned ? 'أيوه' : 'لا') + ' — طلب اشتراك: ' + (subscribeAsk ? 'أيوه' : 'لا')];
    if (openEnding) notes.push('🚨 النهاية بلا سؤال تعليق ولا لوب — المشاهد هيمشي من غير ما يعلّق أو يعيد');
    if (moralBurned) notes.push('⚠️ المغزى محروق في النهاية — سيب المشاهد يستنتجه، الحرق بيقتل التعليقات');
    if (subscribeAsk) notes.push('⚠️ طلب اشتراك في النهاية — القاعدة: المثبّت بس لحد ما القناة تكبر');
    if (summaryRepeat) notes.push('⚠️ النهاية بتلخص البداية حرفيًا — التلخيص المكرر بيطفّي الإحساس');
    if (score >= 9) notes.push('✅ النهاية قوية — سؤال أو لوب بيشد التعليق والإعادة');
    notes.push('🔧 نهاية مقترحة اتنسخت');
    var planText = tail.join('\n') + (hasQuestion ? '' : '\n+ سؤال تعليق محروق: «إنت كنت هتعمل إيه لو مكانه؟»') + (hasLoop ? '' : '\n+ لوب بصري: آخر إطار يطابق أول إطار');
    return { ok: true, score: score, hasQuestion: hasQuestion, hasLoop: hasLoop, openEnding: openEnding, moralBurned: moralBurned, subscribeAsk: subscribeAsk, summaryRepeat: summaryRepeat, planText: planText, notes: notes };
  };

  // 576) حركة لا نهائية كتير بتشتت وبتوجع اللي عندهم حساسية حركة
  L.liveMotionScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على عناصر الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش عناصر متحركة في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var infinite = 0, longAnim = 0, manyAnimated = samples.length > 10, bad = [];
    samples.forEach(function (s) {
      if (s.infinite) { infinite++; bad.push(s.name + ': حركة لا نهائية — بتشتت العين على طول'); }
      if (s.durationMs && s.durationMs > 1000) { longAnim++; bad.push(s.name + ': حركة ' + s.durationMs + 'ms — فوق ثانية بتبان بطيئة'); }
    });
    var score = clamp10(10 - Math.min(infinite, 4) - Math.min(longAnim, 2) - (manyAnimated ? 1 : 0));
    var notes = ['عناصر متحركة: ' + samples.length + ' — لا نهائية: ' + infinite + ' — بطيئة فوق ثانية: ' + longAnim + ' — ازدحام حركة: ' + (manyAnimated ? 'أيوه' : 'لا')];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (manyAnimated) notes.push('⚠️ أكتر من 10 عناصر متحركة في شاشة واحدة — الحركة بتفقد معناها');
    if (score >= 9) notes.push('✅ الحركة هادية ومقصودة — مفيش تشتيت');
    notes.push('🔧 قائمة تهدئة الحركة اتنسخت');
    var planText = samples.map(function (s) {
      var fixes = [];
      if (s.infinite) fixes.push('خليها تتوقف بعد مرتين أو عند التفاعل');
      if (s.durationMs && s.durationMs > 1000) fixes.push('قصّرها تحت 400ms');
      return s.name + ': ' + (fixes.length ? fixes.join('؛ ') : 'سليمة');
    }).join('\n') + '\nضيف @media (prefers-reduced-motion: reduce) لتهدئة الحركة لمن يطلبها';
    return { ok: true, score: score, total: samples.length, infinite: infinite, longAnim: longAnim, manyAnimated: manyAnimated, planText: planText, notes: notes };
  };

  // 577) عناوين IP: عنوان مكسور بيوقع الاتصال، والخاص في مكان العام بيبان غلط إعدادات
  L.ipAddressAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل عنوان IP — مثال: 192.168.1.1'] };
    var tokens = src.split(/[\n,،\s]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج عنوان واحد على الأقل'] };
    var badV4 = 0, badV6 = 0, privateCount = 0, dupes = 0, bad = [], seen = {}, normalized = [];
    function isPrivateV4(parts) {
      var a = parts[0], b = parts[1];
      return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a === 127;
    }
    tokens.forEach(function (tk) {
      var isV6Shape = tk.indexOf(':') >= 0;
      if (isV6Shape) {
        var groups = tk.split(':');
        var doubleColon = (tk.match(/::/g) || []).length;
        var validGroups = groups.every(function (g) { return g === '' || /^[0-9a-fA-F]{1,4}$/.test(g); });
        var okV6 = validGroups && doubleColon <= 1 && groups.length <= 8;
        if (!okV6) { badV6++; bad.push('«' + tk + '»: IPv6 مكسور — مجموعات hex لحد 4 خانات و:: واحدة بس'); return; }
        var norm6 = tk.toLowerCase();
        if (seen[norm6]) { dupes++; bad.push('«' + tk + '»: مكرر'); }
        seen[norm6] = true;
        if (normalized.indexOf(norm6) < 0) normalized.push(norm6);
        return;
      }
      var parts = tk.split('.');
      var okV4 = parts.length === 4 && parts.every(function (p) { return /^\d{1,3}$/.test(p) && parseInt(p, 10) <= 255 && !(p.length > 1 && p.charAt(0) === '0'); });
      if (!okV4) { badV4++; bad.push('«' + tk + '»: IPv4 مكسور — 4 أرقام 0-255 بلا صفر بادئ'); return; }
      var nums = parts.map(function (p) { return parseInt(p, 10); });
      if (isPrivateV4(nums)) privateCount++;
      var norm = nums.join('.');
      if (seen[norm]) { dupes++; bad.push('«' + tk + '»: مكرر'); }
      seen[norm] = true;
      if (normalized.indexOf(norm) < 0) normalized.push(norm);
    });
    var score = clamp10(10 - Math.min(badV4 * 2, 6) - Math.min(badV6 * 2, 6) - Math.min(dupes, 2));
    var notes = ['عناوين: ' + tokens.length + ' — IPv4 مكسور: ' + badV4 + ' — IPv6 مكسور: ' + badV6 + ' — عناوين خاصة: ' + privateCount + ' — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (privateCount) notes.push('ℹ️ ' + privateCount + ' عنوان خاص (شبكة داخلية) — لو ده إعداد عام، راجع إنه مقصود');
    if (score >= 9) notes.push('✅ العناوين سليمة — الصيغة والتفرد تمام');
    var planText = normalized.join('\n');
    if (planText) notes.push('🔧 العناوين المطبّعة اتنسخت');
    return { ok: true, score: score, total: tokens.length, badV4: badV4, badV6: badV6, privateCount: privateCount, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta107panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 571–577'); h.style.flex = '1';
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

  tool('571) مدقق اتساق زمن السرد (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل جملة:\nالبطل دخل البيت\nهو يفتح الباب الآن'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق زمن السرد'); var o = out(s);
    b.onclick = function () { var r = L.narrativeTenseAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خريطة الأزمنة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('572) مخطط تقسيم الحزم البرمجية (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل وحدة — الاسم | الحجم KB | الاستخدام %:\nمحرر | 180 | 10'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب تقسيم الحزم'); var o = out(s);
    b.onclick = function () { var r = L.codeSplittingPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التقسيم اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('573) مدقق ترويسات التخزين المؤقت (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مورد — المسار | Cache-Control:\n/app.js | public, max-age=31536000, immutable'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الترويسات'); var o = out(s);
    b.onclick = function () { var r = L.cacheHeaderAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الترويسات المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('574) مدقق توازن المشاهد الداخلية والخارجية (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | داخلي أو خارجي:\nالأوضة | داخلي\nالشارع | خارجي'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق توازن الأماكن'); var o = out(s);
    b.onclick = function () { var r = L.interiorExteriorBalance(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خريطة الأماكن اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('575) مدقق جودة نهاية الشورت (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطور آخر الشورت:\nالبطل وقف قدام الباب\nإنت كنت هتعمل إيه لو مكانه؟'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق نهاية الشورت'); var o = out(s);
    b.onclick = function () { var r = L.shortEndingAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'النهاية المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('576) فحص حركة الشاشة على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الحركة'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('body *');
      var count = 0;
      for (var i = 0; i < els.length && count < 60; i++) {
        var e = els[i];
        if (wrap.contains(e)) continue;
        var cs = window.getComputedStyle(e);
        var animName = cs.animationName;
        if (!animName || animName === 'none') continue;
        var dur = parseFloat(cs.animationDuration) || 0;
        var infinite = /infinite/.test(cs.animationIterationCount || '');
        var name = e.id ? (e.tagName.toLowerCase() + '#' + e.id) : (e.tagName.toLowerCase() + ' ' + (count + 1));
        samples.push({ name: name, infinite: infinite, durationMs: Math.round(dur * 1000) });
        count++;
      }
      var r = L.liveMotionScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة تهدئة الحركة اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('577) مدقق عناوين IP (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل عنوان:\n192.168.1.1\n8.8.8.8'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق العناوين'); var o = out(s);
    b.onclick = function () { var r = L.ipAddressAudit(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'العناوين المطبّعة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta107drawerSec')) return;
    var sec = el('div'); sec.id = 'ta107drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 571–577');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta107drawerSec')) clearInterval(iv); }, 500);
})();
