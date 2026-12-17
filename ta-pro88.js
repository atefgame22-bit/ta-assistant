// ta-pro88-v1 — hourly 2026-12-17 18:26 Cairo: items 438-444
// 438 decision-matrix audit (quality: مدقق مصفوفة القرار),
// 439 request-batching planner (speed: مخطط تجميع الطلبات الصغيرة),
// 440 robots.txt audit (browsing: مدقق ملف robots.txt),
// 441 camera-angle coverage (production: مدقق تغطية زوايا الكاميرا),
// 442 character-entrance timing (production: مدقق توقيت دخول الشخصيات),
// 443 Arabic letter-spacing scan (interface: فحص تباعد الحروف العربية),
// 444 regex-safety audit (tools: مدقق سلامة التعابير المنتظمة).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro88-v1';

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
  function splitCsv(s) { return String(s || '').split(/[,،]/).map(function (x) { return x.trim(); }).filter(Boolean); }

  // 438) مصفوفة القرار: خيار فائز بفرق شعرة أو خلية ناقصة بيقلب القرار كله
  L.decisionMatrix = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['أول سطر المعايير وبعده سطر لكل خيار بدرجاته من 10: معايير | جودة, سرعة, تكلفة'] };
    var criteria = null, options = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var head = normAr(p[0]);
      if (head === 'معايير' || head === 'criteria') { criteria = splitCsv(p[1]); return; }
      var raw = splitCsv(p[1]);
      var scores = raw.map(function (x) { var n = num(x); return (n === null || n < 0 || n > 10) ? null : n; });
      options.push({ name: p[0], scores: scores });
    });
    if (!criteria || criteria.length < 2) return { ok: false, notes: ['ما لقيتش سطر معايير بمعيارين على الأقل — الصيغة: معايير | جودة, سرعة'] };
    if (options.length < 2) return { ok: false, notes: ['القرار محتاج خيارين على الأقل للمقارنة — لقيت ' + options.length] };
    var missingCells = 0;
    options.forEach(function (o) {
      var sum = 0;
      for (var i = 0; i < criteria.length; i++) {
        var v = (i < o.scores.length) ? o.scores[i] : null;
        if (v === null) missingCells++; else sum += v;
      }
      o.avg = r2(sum / criteria.length);
      o.full = [];
      for (var j = 0; j < criteria.length; j++) o.full.push((j < o.scores.length && o.scores[j] !== null) ? o.scores[j] : 0);
    });
    var sorted = options.slice().sort(function (a, b) { return b.avg - a.avg; });
    var winner = sorted[0], second = sorted[1];
    var margin = r2(winner.avg - second.avg);
    var tie = margin < 0.3;
    var dominated = [];
    options.forEach(function (o) {
      var isDom = options.some(function (b) {
        if (b === o) return false;
        var allGe = true, anyGt = false;
        for (var i = 0; i < criteria.length; i++) {
          if (b.full[i] < o.full[i]) allGe = false;
          if (b.full[i] > o.full[i]) anyGt = true;
        }
        return allGe && anyGt;
      });
      if (isDom) dominated.push(o.name);
    });
    var score = clamp10(10 - missingCells * 1.5 - (tie ? 2 : 0) - dominated.length * 0.5 - invalid * 0.5);
    var notes = ['معايير: ' + criteria.length + ' — خيارات: ' + options.length + ' — الفائز: «' + winner.name + '» بمتوسط ' + winner.avg + ' وفرق ' + margin + ' عن «' + second.name + '»'];
    if (tie) notes.push('⚠️ الفرق أقل من 0.3 — ده تعادل عملي، القرار محتاج معيارًا فاصلًا أو درجات أدق قبل الحسم');
    if (missingCells) notes.push('⚠️ خلايا درجات ناقصة: ' + missingCells + ' — اتحسبت صفرًا، أكملها قبل اعتماد الفائز');
    dominated.slice(0, 4).forEach(function (n) { notes.push('📌 «' + n + '» مهزوم في كل المعايير أو مساوٍ فيها — خيار مستبعد بلا نقاش'); });
    if (score >= 9) notes.push('✅ فائز واضح بلا خلايا ناقصة — القرار جاهز للاعتماد');
    notes.push('🔧 المصفوفة مرتبة اتنسخت');
    return { ok: true, score: score, winner: winner.name, winnerAvg: winner.avg, margin: margin, tie: tie, missingCells: missingCells, dominated: dominated.length, dominatedNames: dominated, options: options.length, criteria: criteria.length, matrixText: sorted.map(function (o, i) { return (i + 1) + ') ' + o.name + ' — متوسط ' + o.avg + ' (' + o.full.join(', ') + ')'; }).join('\n'), notes: notes };
  };

  // 439) تجميع الطلبات: عشرين طلبًا صغيرًا بيدفعوا عشرين زمن انتظار على الفاضي
  L.requestBatching = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق المجموعات — سطر لكل مجموعة: المجموعة | عدد الطلبات | متوسط الحجم KB | زمن الانتظار ms'] };
    var groups = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) { invalid++; return; }
      var count = num(p[1]), kb = num(p[2]), rtt = num(p[3]);
      if (count === null || kb === null || rtt === null || count < 1 || kb <= 0 || rtt <= 0) { invalid++; return; }
      count = Math.round(count);
      groups.push({ name: p[0], count: count, kb: kb, rtt: rtt, savedMs: (count - 1) * rtt, totalMs: count * rtt + count * kb * 0.8 });
    });
    if (!groups.length) return { ok: false, notes: ['ما لقيتش مجموعات مفهومة — الصيغة: صور | 20 | 5 | 100'] };
    var totalMs = 0, savableMs = 0, candidates = [];
    groups.forEach(function (g) {
      totalMs += g.totalMs; savableMs += g.savedMs;
      if (g.kb < 10 && g.count >= 5) candidates.push(g);
    });
    var ratio = totalMs ? savableMs / totalMs : 0;
    var score = clamp10(10 - ratio * 9 - invalid * 0.5);
    var notes = ['مجموعات: ' + groups.length + ' — زمن حالي تقديري: ' + Math.round(totalMs) + 'ms — قابل للتوفير بالتجميع: ' + Math.round(savableMs) + 'ms (' + Math.round(ratio * 100) + '%)'];
    candidates.slice(0, 5).forEach(function (g) { notes.push('⚠️ «' + g.name + '»: ' + g.count + ' طلبًا صغيرًا (' + g.kb + ' KB) — اجمعها في طلب واحد وتوفر ~' + Math.round(g.savedMs) + 'ms'); });
    if (score >= 9) notes.push('✅ الطلبات مجمعة أصلًا — زمن الانتظار مش بياكل التحميل');
    if (savableMs > 0) notes.push('🔧 خطة التجميع اتنسخت');
    return { ok: true, score: score, groups: groups.length, savableMs: Math.round(savableMs), totalMs: Math.round(totalMs), ratio: r2(ratio), candidates: candidates.length, planText: groups.filter(function (g) { return g.count > 1; }).map(function (g) { return g.name + ': اجمع ' + g.count + ' طلبًا في طلب واحد — توفير ~' + Math.round(g.savedMs) + 'ms'; }).join('\n'), notes: notes };
  };

  // 440) robots.txt: سطر واحد غلط بيقفل الموقع كله قدام محركات البحث
  L.robotsCheck = function (text) {
    var raw = String(text || '');
    var ls = lines(raw);
    if (!ls.length) return { ok: false, notes: ['الصق محتوى robots.txt كاملًا'] };
    var groups = [], current = null, sitemaps = [], hasUA = false;
    ls.forEach(function (ln) {
      var clean = ln.split('#')[0].trim();
      if (!clean) return;
      var m = clean.match(/^([^:]+):\s*(.*)$/);
      if (!m) return;
      var key = m[1].trim().toLowerCase(), val = m[2].trim();
      if (key === 'user-agent') {
        hasUA = true;
        if (!current || current.rules > 0) { current = { uas: [], disallows: [], allows: [], crawlDelay: null, rules: 0 }; groups.push(current); }
        current.uas.push(val.toLowerCase());
      } else if (key === 'sitemap') {
        sitemaps.push(val);
      } else if (current) {
        current.rules++;
        if (key === 'disallow') current.disallows.push(val);
        else if (key === 'allow') current.allows.push(val);
        else if (key === 'crawl-delay') { var cd = num(val); if (cd !== null) current.crawlDelay = cd; }
      }
    });
    if (!hasUA) return { ok: false, notes: ['ما لقيتش أي سطر User-agent — ده مش robots.txt مفهوم'] };
    var blockedAll = groups.some(function (g) {
      return g.uas.indexOf('*') !== -1 && g.disallows.some(function (d) { return d === '/' || d === '/*'; });
    });
    var missingSitemap = sitemaps.length === 0;
    var badSitemap = sitemaps.some(function (s) { return !/^https:\/\//i.test(s); });
    var crawlDelayHigh = groups.some(function (g) { return g.crawlDelay !== null && g.crawlDelay > 10; });
    var seenUa = {}, dupUA = false;
    groups.forEach(function (g) { g.uas.forEach(function (u) { if (seenUa[u]) dupUA = true; seenUa[u] = true; }); });
    var score = clamp10(10 - (blockedAll ? 6 : 0) - (missingSitemap ? 2 : 0) - (badSitemap ? 2 : 0) - (crawlDelayHigh ? 1 : 0) - (dupUA ? 1 : 0));
    var notes = ['مجموعات وكلاء: ' + groups.length + ' — خرائط موقع: ' + sitemaps.length];
    if (blockedAll) notes.push('🚨 Disallow: / لكل الوكلاء — الموقع كله مقفول قدام محركات البحث، ده أخطر سطر في الملف');
    if (missingSitemap) notes.push('⚠️ ما فيش سطر Sitemap — محركات البحث هتخمن صفحاتك بدل ما تقراها من الخريطة');
    if (badSitemap) notes.push('⚠️ خريطة موقع مش https مطلقة — لازم رابط كامل آمن');
    if (crawlDelayHigh) notes.push('⚠️ Crawl-delay فوق 10 ثوانٍ — الزحف هيبقى بطيئًا جدًا والصفحات الجديدة تتأخر في الفهرسة');
    if (dupUA) notes.push('📌 نفس الوكيل مكرر في أكثر من مجموعة — ادمجهم عشان القواعد ما تتضاربش');
    if (score >= 9) notes.push('✅ الملف سليم — الزحف مفتوح والخريطة معلنة');
    var fixed = ls.map(function (ln) {
      if (blockedAll && /^\s*disallow\s*:\s*\/\*?\s*$/i.test(ln.split('#')[0])) return 'Disallow:';
      if (/^\s*sitemap\s*:/i.test(ln)) {
        var v = ln.split(':').slice(1).join(':').trim();
        if (/^http:\/\//i.test(v)) return 'Sitemap: https://' + v.slice(7);
        if (!/^https:\/\//i.test(v)) return 'Sitemap: https://example.com/' + v.replace(/^\//, '');
      }
      return ln;
    });
    if (missingSitemap) fixed.push('Sitemap: https://example.com/sitemap.xml');
    notes.push('🔧 نسخة مصححة اتنسخت (بدّل example.com بدومينك)');
    return { ok: true, score: score, blockedAll: blockedAll, missingSitemap: missingSitemap, badSitemap: badSitemap, crawlDelayHigh: crawlDelayHigh, dupUA: dupUA, sitemaps: sitemaps.length, fixedText: fixed.join('\n'), notes: notes };
  };

  // 441) زوايا الكاميرا: ذروة عاطفية من زاوية واسعة بتضيع وش الممثل
  var ANGLES = [
    { key: 'close2', words: ['قريبه جدا', 'قريبة جدا'] },
    { key: 'close', words: ['قريبه', 'قريبة'] },
    { key: 'wide', words: ['واسعه', 'واسعة', 'عامه', 'عامة'] },
    { key: 'medium', words: ['متوسطه', 'متوسطة'] },
    { key: 'high', words: ['علويه', 'علوية'] },
    { key: 'low', words: ['منخفضه', 'منخفضة'] },
    { key: 'ots', words: ['كتف'] },
    { key: 'pov', words: ['ذاتيه', 'ذاتية'] }
  ];
  function angleOf(s) {
    var n = normAr(s);
    for (var i = 0; i < ANGLES.length; i++) {
      for (var j = 0; j < ANGLES[i].words.length; j++) {
        if (n.indexOf(normAr(ANGLES[i].words[j])) !== -1) return ANGLES[i].key;
      }
    }
    return null;
  }
  L.cameraAngles = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | الزاوية | العاطفة 1-10'] };
    var scenes = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var ang = angleOf(p[1]), emo = num(p[2]);
      if (!ang || emo === null || emo < 1 || emo > 10) { invalid++; return; }
      scenes.push({ name: p[0], angle: ang, emotion: emo });
    });
    if (scenes.length < 3) return { ok: false, notes: ['محتاج 3 مشاهد مفهومة على الأقل — الزوايا: واسعة/متوسطة/قريبة/قريبة جدا/علوية/منخفضة/فوق الكتف/ذاتية'] };
    var peakMiss = scenes.filter(function (s) { return s.emotion >= 8 && s.angle !== 'close' && s.angle !== 'close2'; });
    var runs = 0, runLen = 1;
    for (var i = 1; i < scenes.length; i++) {
      if (scenes[i].angle === scenes[i - 1].angle) runLen++; else { if (runLen >= 3) runs++; runLen = 1; }
    }
    if (runLen >= 3) runs++;
    var noEstablishing = scenes[0].angle !== 'wide';
    var uniq = {};
    scenes.forEach(function (s) { uniq[s.angle] = true; });
    var uniqueCount = Object.keys(uniq).length;
    var lowDiversity = scenes.length >= 6 && uniqueCount < 3;
    var score = clamp10(10 - peakMiss.length * 2 - runs * 1.5 - (noEstablishing ? 2 : 0) - (lowDiversity ? 1 : 0) - invalid * 0.5);
    var notes = ['مشاهد: ' + scenes.length + ' — زوايا مختلفة: ' + uniqueCount + ' — ذروات بلا قريبة: ' + peakMiss.length + ' — تكرارات 3+: ' + runs];
    peakMiss.slice(0, 4).forEach(function (s) { notes.push('⚠️ «' + s.name + '» عاطفته ' + s.emotion + ' لكن زاويته مش قريبة — الذروة محتاجة وش الممثل قريبًا'); });
    if (runs) notes.push('⚠️ نفس الزاوية 3 مرات ورا بعض — العين بتمل، اكسرها بزاوية مختلفة');
    if (noEstablishing) notes.push('⚠️ أول مشهد مش واسعة — المشاهد محتاج يعرف المكان قبل ما يقرب');
    if (lowDiversity) notes.push('📌 تنوع زوايا ضعيف لمشاهد كتير — ضيف علوية أو فوق الكتف');
    if (score >= 9) notes.push('✅ تغطية زوايا متوازنة — الذروات قريبة والمكان معروف من الأول');
    return { ok: true, score: score, scenes: scenes.length, peakMiss: peakMiss.length, runs: runs, noEstablishing: noEstablishing, uniqueAngles: uniqueCount, notes: notes };
  };

  // 442) دخول الشخصيات: بطل بيظهر بعد 12 ثانية يعني هوك ضايع
  L.characterEntrances = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['أول سطر المدة الكلية وبعده سطر لكل شخصية: المدة | 60'] };
    var duration = null, chars = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var head = normAr(p[0]);
      if (head === 'المده' || head === 'duration') { duration = num(p[1]); return; }
      if (p.length < 3) { invalid++; return; }
      var first = num(p[1]), count = num(p[2]);
      if (first === null || count === null || first < 0 || count < 1) { invalid++; return; }
      chars.push({ name: p[0], first: first, scenes: Math.round(count) });
    });
    if (duration === null || duration <= 0) return { ok: false, notes: ['ما لقيتش سطر مدة صالح — الصيغة: المدة | 60'] };
    if (!chars.length) return { ok: false, notes: ['ما لقيتش شخصيات مفهومة — الصيغة: البطل | 1 | 20'] };
    var protagonist = chars.slice().sort(function (a, b) { return b.scenes - a.scenes; })[0];
    var lateProtagonist = protagonist.first > 5;
    var lateEntrances = chars.filter(function (c) { return c.first > duration * 0.75; });
    var fleeting = chars.filter(function (c) { return c.scenes === 1; });
    var tooMany = chars.length > 6;
    var score = clamp10(10 - (lateProtagonist ? 3 : 0) - lateEntrances.length * 1.5 - fleeting.length - (tooMany ? 2 : 0) - invalid * 0.5);
    var notes = ['شخصيات: ' + chars.length + ' — البطل: «' + protagonist.name + '» أول ظهوره عند ' + protagonist.first + ' ث (' + protagonist.scenes + ' مشهدًا)'];
    if (lateProtagonist) notes.push('🚨 البطل بيظهر بعد 5 ثوانٍ — الهوك بيعدي من غير صاحب القصة، قرّب دخوله لأول 3 ثوانٍ');
    lateEntrances.slice(0, 4).forEach(function (c) { notes.push('⚠️ «' + c.name + '» بيدخل في الربع الأخير (عند ' + c.first + ' ث) — شخصية جديدة متأخرة بتلخبط النهاية'); });
    if (fleeting.length) notes.push('📌 شخصيات بمشهد واحد: ' + fleeting.length + ' — لو مش مؤثرة احذفها أو اديها لحظة تانية');
    if (tooMany) notes.push('⚠️ أكتر من 6 شخصيات في شورت واحد — المشاهد مش هيلحق يحفظهم');
    if (score >= 9) notes.push('✅ دخول الشخصيات مضبوط — البطل حاضر من الهوك والنهاية بلا وجوه جديدة');
    return { ok: true, score: score, characters: chars.length, protagonist: protagonist.name, protagonistFirst: protagonist.first, lateProtagonist: lateProtagonist, lateEntrances: lateEntrances.length, fleeting: fleeting.length, tooMany: tooMany, notes: notes };
  };

  // 443) تباعد الحروف العربية: letter-spacing بيفصل الحروف المتصلة وبيكسر الكلمة
  L.arabicLetterSpacing = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص الحي بيشتغل على عناصر الصفحة مباشرة'] };
    if (!samples.length) return { ok: true, score: 10, elements: 0, flagged: 0, notes: ['ما فيش عناصر نصية مفحوصة', '✅ لا تباعد كاسر'] };
    var flagged = [];
    samples.forEach(function (s) {
      var txt = String((s && s.text) || '');
      var hasArabic = /[؀-ۿ]/.test(txt);
      var ls = (s && typeof s.letterSpacingPx === 'number') ? s.letterSpacingPx : 0;
      if (hasArabic && ls > 0.5) flagged.push({ label: (s && s.label) || 'عنصر', letterSpacingPx: ls });
    });
    var score = clamp10(10 - flagged.length * 2);
    var notes = ['عناصر نصية مفحوصة: ' + samples.length + ' — عربي بتباعد كاسر: ' + flagged.length];
    flagged.slice(0, 6).forEach(function (f) { notes.push('⚠️ «' + f.label + '» تباعده ' + r1(f.letterSpacingPx) + 'px — الحروف العربية بتتفصل عن بعضها والكلمة بتتكسر، شيل letter-spacing من النص العربي'); });
    if (score >= 9) notes.push('✅ الحروف العربية متصلة سليمة — لا تباعد كاسر');
    return { ok: true, score: score, elements: samples.length, flagged: flagged.length, flaggedList: flagged, notes: notes };
  };

  // 444) سلامة Regex: كمّي متداخل واحد بيجمد الصفحة على نص طويل
  L.regexCheck = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل نمط — النمط | الغرض (اختياري): ^[0-9]{11}$ | تحقق'] };
    var patterns = [];
    ls.forEach(function (ln) {
      var idx = ln.lastIndexOf('|');
      var pat = ln, purpose = '';
      if (idx !== -1) {
        var suffix = ln.slice(idx + 1).trim();
        // الغرض نص عادي قصير بلا رموز نمط — غير كده الشرطة جزء من النمط نفسه (بدائل)
        if (suffix && suffix.length <= 24 && !/[()\[\]{}^$*+?\\]/.test(suffix) && (normAr(suffix).indexOf('تحقق') !== -1 || /valid|search/i.test(suffix) || normAr(suffix).indexOf('بحث') !== -1)) {
          pat = ln.slice(0, idx).trim(); purpose = suffix;
        }
      }
      if (pat) patterns.push({ pattern: pat, purpose: purpose });
    });
    if (!patterns.length) return { ok: false, notes: ['ما لقيتش أنماطًا مفهومة'] };
    var invalid = 0, catastrophic = 0, unanchored = 0, multiDotStar = 0, emptyAlt = 0;
    var fixedLines = [];
    patterns.forEach(function (p) {
      var valid = true;
      try { new RegExp(p.pattern); } catch (e) { valid = false; }
      if (!valid) { invalid++; fixedLines.push(p.pattern + '  ⚠️ نمط غير صالح — راجع الأقواس والهروب'); return; }
      var nested = /\((?:[^()\\]|\\.)*[+*](?:[^()\\]|\\.)*\)\s*(?:[+*]|\{\d)/.test(p.pattern);
      if (nested) catastrophic++;
      var dotStars = (p.pattern.match(/\.\*/g) || []).length;
      if (dotStars >= 2) multiDotStar++;
      if (/\|\||\(\||\|\)/.test(p.pattern)) emptyAlt++;
      var isValidation = normAr(p.purpose).indexOf('تحقق') !== -1 || /valid/i.test(p.purpose);
      var anchored = p.pattern.charAt(0) === '^' && /\$$/.test(p.pattern) && !/\\\$$/.test(p.pattern);
      if (isValidation && !anchored) {
        unanchored++;
        fixedLines.push('^(?:' + p.pattern + ')$');
      } else if (nested) {
        fixedLines.push(p.pattern + '  ⚠️ كمّي متداخل — أعد كتابته بفئة حروف محددة بدل التكرار المتداخل');
      } else {
        fixedLines.push(p.pattern);
      }
    });
    var score = clamp10(10 - invalid * 3 - catastrophic * 2.5 - unanchored * 1.5 - multiDotStar - emptyAlt);
    var notes = ['أنماط: ' + patterns.length + ' — غير صالحة: ' + invalid + ' — كمّي متداخل خطير: ' + catastrophic + ' — تحقق بلا مرساة: ' + unanchored];
    if (catastrophic) notes.push('🚨 نمط بكمّي متداخل زي (a+)+ — على نص طويل ممكن يجمد المتصفح ثوانٍ (تراجع كارثي)');
    if (unanchored) notes.push('⚠️ نمط تحقق من غير ^...$ بيقبل نصًا فيه الصح وسط الغلط — النسخة المرساة في المنسوخ');
    if (multiDotStar) notes.push('📌 أنماط فيها .* مرتين أو أكتر — تراجع أبطأ، حدد الحروف بدل النقطة الحرة');
    if (emptyAlt) notes.push('📌 بديل فارغ (|) بيطابق الفراغ — غالبًا غلطة كتابة');
    if (score >= 9) notes.push('✅ الأنماط آمنة — صالحة ومرساة وبلا تراجع كارثي');
    notes.push('🔧 النسخ المصححة اتنسخت');
    return { ok: true, score: score, patterns: patterns.length, invalid: invalid, catastrophic: catastrophic, unanchored: unanchored, multiDotStar: multiDotStar, emptyAlt: emptyAlt, fixedText: fixedLines.join('\n'), notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta88panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 438–444'); h.style.flex = '1';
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

  tool('438) مدقق مصفوفة القرار (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'أول سطر المعايير وبعده الخيارات بدرجاتها:\nمعايير | جودة, سرعة, تكلفة\nمحرك أ | 9, 5, 7\nمحرك ب | 6, 8, 6'; t.style.minHeight = '95px';
    var b = el('button', 'ta22btn primary', 'حسم القرار'); var o = out(s);
    b.onclick = function () { var r = L.decisionMatrix(t.value); scored(o, r); if (r.ok) copy(r.matrixText, 'المصفوفة المرتبة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('439) مخطط تجميع الطلبات الصغيرة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مجموعة — المجموعة | العدد | KB | الانتظار ms:\nصور | 20 | 5 | 100\nبيانات | 1 | 40 | 100'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'ابنِ خطة التجميع'); var o = out(s);
    b.onclick = function () { var r = L.requestBatching(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'خطة التجميع اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('440) مدقق ملف robots.txt (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق محتوى robots.txt:\nUser-agent: *\nDisallow: /admin\nSitemap: https://example.com/sitemap.xml'; t.style.minHeight = '95px';
    var b = el('button', 'ta22btn primary', 'دقق robots.txt'); var o = out(s);
    b.onclick = function () { var r = L.robotsCheck(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'النسخة المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('441) مدقق تغطية زوايا الكاميرا (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الزاوية | العاطفة:\nافتتاحية | واسعة | 4\nالانعكاس | قريبة | 9'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الزوايا'); var o = out(s);
    b.onclick = function () { scored(o, L.cameraAngles(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('442) مدقق توقيت دخول الشخصيات (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'أول سطر المدة وبعده الشخصيات:\nالمدة | 60\nالبطل | 1 | 20\nالصديق | 3 | 8'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الدخول'); var o = out(s);
    b.onclick = function () { scored(o, L.characterEntrances(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('443) فحص تباعد الحروف العربية على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص تباعد الحروف'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('p, span, div, button, a, li, h1, h2, h3, h4, td, label');
      for (var i = 0; i < els.length && samples.length < 60; i++) {
        var e2 = els[i];
        if (wrap.contains(e2)) continue;
        var txt = (e2.textContent || '').trim();
        if (!txt) continue;
        var cs = null;
        try { cs = window.getComputedStyle(e2); } catch (err) {}
        if (!cs) continue;
        samples.push({ label: txt.slice(0, 24), text: txt.slice(0, 80), letterSpacingPx: parseFloat(cs.letterSpacing) || 0 });
      }
      scored(o, L.arabicLetterSpacing(samples));
    };
    s.appendChild(b);
  });

  tool('444) مدقق سلامة التعابير المنتظمة (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل نمط — النمط | الغرض:\n^[0-9]{11}$ | تحقق'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'دقق الأنماط'); var o = out(s);
    b.onclick = function () { var r = L.regexCheck(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'النسخ المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta88drawerSec')) return;
    var sec = el('div'); sec.id = 'ta88drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 438–444');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta88drawerSec')) clearInterval(iv); }, 500);
})();
