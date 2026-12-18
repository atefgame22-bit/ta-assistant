// ta-pro108-v1 — hourly 2026-12-18 19:55 Cairo: items 578-584
// 578 paragraph opening audit (quality: مدقق بدايات الفقرات),
// 579 LCP image priority plan (speed: مخطط أولوية صورة البطل),
// 580 hreflang audit (browsing: مدقق روابط hreflang),
// 581 motion direction continuity audit (production: مدقق استمرارية اتجاه الحركة),
// 582 sound source variety audit (production: مدقق تنوع مصادر الصوت),
// 583 live touch spacing scan (interface: فحص تباعد أهداف اللمس حي),
// 584 currency code audit (tools: مدقق أكواد العملات).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro108-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 578) بدايات الفقرات: بداية مكررة أو بضمير أو بأداة ربط ضعيفة بتخلي النص يبان مولّد ومرقّع
  var WEAK_OPENERS = ['و', 'لكن', 'ثم', 'كما', 'أيضا', 'أيضًا', 'بالإضافة', 'علاوة'];
  var PRON_OPENERS = ['هو', 'هي', 'هم', 'ده', 'دي', 'هذا', 'هذه'];
  L.paragraphOpeningAudit = function (text) {
    var paras = String(text || '').split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (paras.length < 2) {
      var ls = lines(text);
      if (ls.length >= 2) paras = ls;
    }
    if (paras.length < 2) return { ok: false, notes: ['فقرتين على الأقل مفصولتين بسطر فاضي — المدقق بيقيس تكرار البدايات والبدايات الضعيفة'] };
    var openings = paras.map(function (p) {
      var words = p.split(/\s+/).filter(Boolean);
      return { first: (words[0] || '').replace(/[^\u0600-\u06FF]/g, ''), firstTwo: words.slice(0, 2).join(' ') };
    });
    var counts = {};
    openings.forEach(function (o) { counts[o.first] = (counts[o.first] || 0) + 1; });
    var repeated = Object.keys(counts).filter(function (k) { return counts[k] >= 3; });
    var weak = openings.filter(function (o) { return WEAK_OPENERS.indexOf(o.first) >= 0; }).length;
    var pronStart = openings.filter(function (o) { return PRON_OPENERS.indexOf(o.first) >= 0; }).length;
    var consecutiveSame = 0;
    for (var i = 1; i < openings.length; i++) { if (openings[i].firstTwo === openings[i - 1].firstTwo && openings[i].firstTwo) consecutiveSame++; }
    var score = clamp10(10 - Math.min(repeated.length * 2, 4) - Math.min(weak, 2) - Math.min(pronStart, 2) - Math.min(consecutiveSame, 3));
    var notes = ['فقرات: ' + paras.length + ' — بدايات مكررة 3+: ' + repeated.length + ' — بدايات ضعيفة: ' + weak + ' — بدايات بضمير: ' + pronStart + ' — بدايتان متتاليتان زي بعض: ' + consecutiveSame];
    repeated.forEach(function (k) { notes.push('🚨 «' + k + '» بتبدأ ' + counts[k] + ' فقرات — نوّع البدايات'); });
    if (consecutiveSame) notes.push('⚠️ ' + consecutiveSame + ' فقرة بتبدأ زي اللي قبلها بالظبط — غيّر واحدة');
    if (weak) notes.push('⚠️ ' + weak + ' فقرة بتبدأ بأداة ربط ضعيفة — ابدأ بالفاعل أو الحدث');
    if (pronStart) notes.push('⚠️ ' + pronStart + ' فقرة بتبدأ بضمير — ابدأ بالاسم عشان المرجع يبقى واضح');
    if (score >= 9) notes.push('✅ بدايات متنوعة — كل فقرة بتفتح باب جديد');
    notes.push('🔧 قائمة البدايات اتنسخت');
    var planText = openings.map(function (o, i) { return 'فقرة ' + (i + 1) + ': بتبدأ بـ «' + o.firstTwo + '»'; }).join('\n');
    return { ok: true, score: score, paragraphs: paras.length, repeated: repeated.length, weak: weak, pronStart: pronStart, consecutiveSame: consecutiveSame, planText: planText, notes: notes };
  };

  // 579) صورة البطل LCP: أكبر عنصر في أول شاشة، لو اتأخرت الصفحة بتبان فاضية
  L.lcpImagePlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل صورة فوق الطية — الاسم | الحجم KB | fetchpriority؟ | lazy؟: بطل | 240 | لا | أيوه'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var kb = num(p[1]);
      if (kb === null || kb < 0) return;
      var prio = /أيوه|نعم|yes|high/i.test(p[2] || '');
      var lazy = /أيوه|نعم|yes|lazy/i.test(p[3] || '');
      rows.push({ name: p[0], kb: kb, prio: prio, lazy: lazy });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج صورة مفهومة على الأقل — بطل | 240 | لا | أيوه'] };
    var hero = rows.slice().sort(function (a, b) { return b.kb - a.kb; })[0];
    var heroLazy = hero.lazy;
    var heroNoPrio = !hero.prio;
    var heavy = rows.filter(function (r) { return r.kb > 200; }).length;
    var totalKb = r1(rows.reduce(function (s, r) { return s + r.kb; }, 0));
    var savingsKb = r1(rows.reduce(function (s, r) { return s + Math.max(0, r.kb - 120); }, 0));
    var score = clamp10(10 - (heroLazy ? 3 : 0) - (heroNoPrio ? 1 : 0) - Math.min(heavy, 3) - (totalKb > 600 ? 1 : 0));
    var notes = ['صور فوق الطية: ' + rows.length + ' — البطل «' + hero.name + '» ' + hero.kb + ' KB — البطل lazy: ' + (heroLazy ? 'أيوه' : 'لا') + ' — البطل بلا أولوية: ' + (heroNoPrio ? 'أيوه' : 'لا') + ' — تقيلة فوق 200 KB: ' + heavy + ' — توفير بضغط لهدف 120 KB: ' + savingsKb + ' KB'];
    if (heroLazy) notes.push('🚨 صورة البطل بـ lazy — أهم صورة بتتأخر، شيل lazy وحط fetchpriority="high"');
    else if (heroNoPrio) notes.push('⚠️ صورة البطل بلا fetchpriority — ضيفها عشان تتحمل قبل الباقي');
    if (heavy) notes.push('⚠️ ' + heavy + ' صورة فوق 200 KB فوق الطية — اضغطها أو صغّر أبعادها');
    if (score >= 9) notes.push('✅ البطل بيتحمل أول حاجة — الصفحة بتبان بسرعة');
    notes.push('🔧 وسوم الصور المصححة اتنسخت');
    var planText = rows.map(function (r) {
      var isHero = r.name === hero.name;
      return r.name + ': ' + (isHero ? '<img fetchpriority="high" loading="eager">' : '<img loading="lazy">') + (r.kb > 200 ? ' + اضغط لـ ~120 KB' : '');
    }).join('\n');
    return { ok: true, score: score, images: rows.length, heroName: hero.name, heroKb: hero.kb, heroLazy: heroLazy, heroNoPrio: heroNoPrio, heavy: heavy, savingsKb: savingsKb, planText: planText, notes: notes };
  };

  // 580) hreflang: روابط لغات ناقصة أو غير متبادلة بتخلي جوجل يتجاهلها كلها
  L.hreflangAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق وسوم link hreflang — المدقق بيقيس x-default والتكرار والروابط النسبية'] };
    var tags = src.match(/<link\b[^>]*>/gi) || [];
    var hl = tags.filter(function (t) { return /rel\s*=\s*["']alternate["']/i.test(t) && /hreflang\s*=/i.test(t); });
    if (!hl.length) return { ok: false, notes: ['مفيش وسوم hreflang في النص — الصق وسوم <link rel="alternate" hreflang="...">'] };
    var langs = [], hrefs = [];
    hl.forEach(function (t) {
      var lm = t.match(/hreflang\s*=\s*["']([^"']+)["']/i);
      var hm = t.match(/href\s*=\s*["']([^"']+)["']/i);
      langs.push(lm ? lm[1] : '');
      hrefs.push(hm ? hm[1] : '');
    });
    var hasXDefault = langs.indexOf('x-default') >= 0;
    var seen = {}, dupes = 0;
    langs.forEach(function (l) { var k = l.toLowerCase(); if (seen[k]) dupes++; seen[k] = true; });
    var relative = hrefs.filter(function (h) { return h && !/^https?:\/\//i.test(h); }).length;
    var badCode = langs.filter(function (l) { return l && l !== 'x-default' && !/^[a-z]{2}(-[A-Z]{2})?$/.test(l); }).length;
    var missingHref = hrefs.filter(function (h) { return !h; }).length;
    var score = clamp10(10 - (hasXDefault ? 0 : 2) - Math.min(dupes, 3) - Math.min(relative * 2, 4) - Math.min(badCode, 2) - Math.min(missingHref, 2));
    var notes = ['وسوم hreflang: ' + hl.length + ' — x-default موجود: ' + (hasXDefault ? 'أيوه' : 'لا') + ' — لغات مكررة: ' + dupes + ' — روابط نسبية: ' + relative + ' — أكواد غلط: ' + badCode + ' — بلا href: ' + missingHref];
    if (!hasXDefault) notes.push('⚠️ مفيش x-default — زوار اللغات غير المدعومة بيقعوا على نسخة عشوائية');
    if (relative) notes.push('🚨 ' + relative + ' رابط نسبي — hreflang لازم روابط مطلقة كاملة بـ https');
    if (dupes) notes.push('⚠️ ' + dupes + ' لغة مكررة — كل لغة مرة واحدة بس');
    if (badCode) notes.push('⚠️ ' + badCode + ' كود لغة بصيغة غلط — الشكل الصح ar-EG');
    if (score >= 9) notes.push('✅ روابط اللغات سليمة — جوجل هيوجه كل زائر لنسخته');
    notes.push('🔧 قائمة إصلاح hreflang اتنسخت');
    var planText = hl.map(function (t, i) {
      var fixes = [];
      if (hrefs[i] && !/^https?:\/\//i.test(hrefs[i])) fixes.push('حوّل href لرابط مطلق');
      if (langs[i] && langs[i] !== 'x-default' && !/^[a-z]{2}(-[A-Z]{2})?$/.test(langs[i])) fixes.push('صحح كود اللغة');
      return (langs[i] || '?') + ': ' + (fixes.length ? fixes.join('؛ ') : 'سليم');
    }).join('\n') + (hasXDefault ? '' : '\nضيف: <link rel="alternate" hreflang="x-default" href="https://example.com/">');
    return { ok: true, score: score, total: hl.length, hasXDefault: hasXDefault, dupes: dupes, relative: relative, badCode: badCode, missingHref: missingHref, planText: planText, notes: notes };
  };

  // 581) اتجاه الحركة: بطل بيخرج يمين ويدخل من الشمال في المشهد اللي بعده بيبان ماشي بالعكس
  L.motionDirectionAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد حركة — المشهد | اتجاه الحركة (يمين/شمال/ثابت): المشي | يمين'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var dir = /يمين/.test(p[1]) ? 'right' : (/شمال|يسار/.test(p[1]) ? 'left' : (/ثابت|واقف/.test(p[1]) ? 'still' : null));
      if (!dir) return;
      rows.push({ name: p[0], dir: dir });
    });
    if (rows.length < 2) return { ok: false, notes: ['محتاج مشهدين حركة على الأقل — المشي | يمين'] };
    var reversals = 0, flips = [];
    for (var i = 1; i < rows.length; i++) {
      if (rows[i].dir !== 'still' && rows[i - 1].dir !== 'still' && rows[i].dir !== rows[i - 1].dir) {
        reversals++;
        flips.push('مشهد ' + (i + 1) + ' «' + rows[i].name + '»: الاتجاه قلب من غير مشهد واسع يبرر القلبة');
      }
    }
    var zigzag = 0;
    for (var j = 2; j < rows.length; j++) {
      if (rows[j].dir !== 'still' && rows[j - 1].dir !== 'still' && rows[j - 2].dir !== 'still' && rows[j].dir === rows[j - 2].dir && rows[j].dir !== rows[j - 1].dir) zigzag++;
    }
    var dominant = rows.filter(function (r) { return r.dir === 'right'; }).length >= rows.filter(function (r) { return r.dir === 'left'; }).length ? 'right' : 'left';
    var score = clamp10(10 - Math.min(reversals, 4) - Math.min(zigzag, 3));
    var notes = ['مشاهد حركة: ' + rows.length + ' — قلبات اتجاه: ' + reversals + ' — زجزاج: ' + zigzag + ' — الاتجاه الغالب: ' + (dominant === 'right' ? 'يمين' : 'شمال')];
    flips.slice(0, 5).forEach(function (f) { notes.push('🚨 ' + f); });
    if (zigzag) notes.push('⚠️ ' + zigzag + ' زجزاج اتجاه — الحركة رايحة جاية وبتدوخ المشاهد');
    if (score >= 9) notes.push('✅ اتجاه الحركة ثابت — المشاهد حاسس بالتقدم');
    notes.push('🔧 خطة توحيد الاتجاه اتنسخت');
    var planText = rows.map(function (r, i) {
      return (i + 1) + '. ' + r.name + ' — ' + (r.dir === 'still' ? 'ثابت' : r.dir === dominant ? 'مع الاتجاه الغالب ✓' : 'اعكس اللقطة أفقيًا أو ضيف واسعة قبلها');
    }).join('\n');
    return { ok: true, score: score, scenes: rows.length, reversals: reversals, zigzag: zigzag, dominant: dominant, planText: planText, notes: notes };
  };

  // 582) تنوع مصادر الصوت: تعليق بس من أول الشورت لآخره بيخلي الصوت رتيب، ومؤثر بلا مصدر بصري بيبان غريب
  L.soundSourceVariety = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل عنصر صوتي — الثانية | المصدر (تعليق/موسيقى/مؤثر/صمت): 0 | تعليق'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2) return;
      var at = num(p[0]);
      if (at === null || at < 0) return;
      var srcKind = /تعليق|حوار|صوت/.test(p[1]) ? 'voice' : (/موسيق/.test(p[1]) ? 'music' : (/مؤثر/.test(p[1]) ? 'sfx' : (/صمت/.test(p[1]) ? 'silence' : null)));
      if (!srcKind) return;
      rows.push({ at: at, kind: srcKind, label: p[1] });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج عنصر صوتي مفهوم على الأقل — 0 | تعليق'] };
    rows.sort(function (a, b) { return a.at - b.at; });
    var kinds = {};
    rows.forEach(function (r) { kinds[r.kind] = (kinds[r.kind] || 0) + 1; });
    var distinct = Object.keys(kinds).length;
    var voiceOnly = distinct === 1 && kinds.voice;
    var noSilence = !kinds.silence && rows.length >= 4;
    var dominantKind = Object.keys(kinds).sort(function (a, b) { return kinds[b] - kinds[a]; })[0];
    var dominantPct = Math.round(kinds[dominantKind] / rows.length * 100);
    var voiceDominant = dominantKind === 'voice' && dominantPct > 80 && rows.length >= 4;
    var score = clamp10(10 - (voiceOnly ? 3 : 0) - (voiceDominant ? 1 : 0) - (noSilence ? 1 : 0) - (distinct < 2 ? 1 : 0));
    var notes = ['عناصر صوتية: ' + rows.length + ' — مصادر مختلفة: ' + distinct + ' — المصدر الغالب: ' + dominantKind + ' (' + dominantPct + '%) — صمت موجود: ' + (kinds.silence ? 'أيوه' : 'لا')];
    if (voiceOnly) notes.push('🚨 الصوت كله تعليق بس — ضيف موسيقى خفيفة ومؤثرات ولحظات صمت');
    else if (voiceDominant) notes.push('⚠️ التعليق واخد أكتر من 80% — نوّع بموسيقى ومؤثرات');
    if (noSilence) notes.push('⚠️ مفيش لحظة صمت واحدة — الصمت قبل الذروة بيشد أكتر من أي مؤثر');
    if (score >= 9) notes.push('✅ الصوت متنوع — تعليق وموسيقى ومؤثرات وصمت بيتناوبوا');
    notes.push('🔧 خريطة مصادر الصوت اتنسخت');
    var planText = rows.map(function (r) { return r.at + ' ث | ' + r.label; }).join('\n') + (noSilence ? '\n+ ضيف صمت 0.7 ثانية قبل الذروة' : '');
    return { ok: true, score: score, total: rows.length, distinct: distinct, voiceOnly: !!voiceOnly, voiceDominant: !!voiceDominant, noSilence: !!noSilence, dominantPct: dominantPct, planText: planText, notes: notes };
  };

  // 583) أهداف لمس لازقة في بعضها بتخلي الصباع يضغط الغلط
  L.liveTouchSpacing = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على أهداف اللمس الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش أهداف لمس في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var tooClose = 0, overlapping = 0, bad = [];
    samples.forEach(function (s) {
      if (s.overlaps) { overlapping++; bad.push(s.name + ': بيتداخل مع هدف تاني — الضغطة بتروح للي فوق'); }
      else if (typeof s.gapPx === 'number' && s.gapPx < 8) { tooClose++; bad.push(s.name + ': المسافة لأقرب هدف ' + s.gapPx + 'px — تحت 8px الصباع بيغلط'); }
    });
    var score = clamp10(10 - Math.min(overlapping * 3, 6) - Math.min(tooClose, 3));
    var notes = ['أهداف لمس: ' + samples.length + ' — متداخلة: ' + overlapping + ' — قريبة تحت 8px: ' + tooClose];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ الأهداف متباعدة — كل ضغطة بتروح لمكانها');
    notes.push('🔧 قائمة إصلاح التباعد اتنسخت');
    var planText = samples.map(function (s) {
      if (s.overlaps) return s.name + ': شيل التداخل — زحزح أو صغّر';
      if (typeof s.gapPx === 'number' && s.gapPx < 8) return s.name + ': كبّر المسافة لـ 8px على الأقل (margin)';
      return s.name + ': سليم';
    }).join('\n');
    return { ok: true, score: score, total: samples.length, overlapping: overlapping, tooClose: tooClose, planText: planText, notes: notes };
  };

  // 584) أكواد العملات: كود غلط بيخلي بوابة الدفع ترفض العملية في آخر لحظة
  var KNOWN_CURRENCIES = ['EGP', 'USD', 'EUR', 'GBP', 'SAR', 'AED', 'KWD', 'QAR', 'JOD', 'MAD', 'TND', 'DZD', 'LYD', 'SDG', 'IQD', 'LBP', 'SYP', 'YER', 'OMR', 'BHD', 'CHF', 'JPY', 'CNY', 'INR', 'TRY', 'RUB', 'CAD', 'AUD', 'SEK', 'NOK', 'DKK', 'PLN', 'KRW', 'BRL', 'MXN', 'ZAR', 'NGN', 'KES', 'GHS', 'PKR', 'BDT', 'THB', 'MYR', 'IDR', 'PHP', 'VND', 'SGD', 'HKD', 'NZD'];
  L.currencyCodeAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل كود عملة — مثال: EGP'] };
    var tokens = src.split(/[\n,،\s]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج كود عملة واحد على الأقل — EGP'] };
    var badShape = 0, unknown = 0, wrongCase = 0, dupes = 0, bad = [], seen = {}, normalized = [];
    tokens.forEach(function (tk) {
      var shapeOk = /^[A-Za-z]{3}$/.test(tk);
      if (!shapeOk) { badShape++; bad.push('«' + tk + '»: مش 3 حروف — ISO 4217 تلات حروف بس'); return; }
      var upper = tk.toUpperCase();
      if (tk !== upper) { wrongCase++; bad.push('«' + tk + '»: حروف صغيرة — الكود بيبقى كبير (' + upper + ')'); }
      if (KNOWN_CURRENCIES.indexOf(upper) < 0) { unknown++; bad.push('«' + tk + '»: مش في قائمة العملات المعروفة — اتأكد منه'); }
      if (seen[upper]) { dupes++; bad.push('«' + tk + '»: مكرر'); }
      seen[upper] = true;
      if (KNOWN_CURRENCIES.indexOf(upper) >= 0 && normalized.indexOf(upper) < 0) normalized.push(upper);
    });
    var score = clamp10(10 - Math.min(badShape * 2, 6) - Math.min(unknown, 3) - Math.min(wrongCase, 2) - Math.min(dupes, 1));
    var notes = ['أكواد: ' + tokens.length + ' — شكل غلط: ' + badShape + ' — غير معروفة: ' + unknown + ' — حالة حروف غلط: ' + wrongCase + ' — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ الأكواد سليمة — بوابات الدفع هتفهمها كلها');
    var planText = normalized.join('\n');
    if (planText) notes.push('🔧 الأكواد المطبّعة اتنسخت');
    return { ok: true, score: score, total: tokens.length, badShape: badShape, unknown: unknown, wrongCase: wrongCase, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta108panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 578–584'); h.style.flex = '1';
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

  tool('578) مدقق بدايات الفقرات (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'فقرات مفصولة بسطر فاضي:\nالبطل دخل البيت.\n\nهو شاف النور.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق بدايات الفقرات'); var o = out(s);
    b.onclick = function () { var r = L.paragraphOpeningAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة البدايات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('579) مخطط أولوية صورة البطل (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صورة — الاسم | KB | أولوية؟ | lazy؟:\nبطل | 240 | لا | أيوه'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب أولوية البطل'); var o = out(s);
    b.onclick = function () { var r = L.lcpImagePlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'وسوم الصور المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('580) مدقق روابط hreflang (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق وسوم hreflang:\n<link rel="alternate" hreflang="ar-EG" href="https://example.com/">'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق hreflang'); var o = out(s);
    b.onclick = function () { var r = L.hreflangAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة إصلاح hreflang اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('581) مدقق استمرارية اتجاه الحركة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الاتجاه:\nالمشي | يمين\nالجري | شمال'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق اتجاه الحركة'); var o = out(s);
    b.onclick = function () { var r = L.motionDirectionAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة توحيد الاتجاه اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('582) مدقق تنوع مصادر الصوت (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل عنصر — الثانية | المصدر:\n0 | تعليق\n5 | موسيقى'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق تنوع الصوت'); var o = out(s);
    b.onclick = function () { var r = L.soundSourceVariety(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خريطة مصادر الصوت اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('583) فحص تباعد أهداف اللمس على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص تباعد اللمس'); var o = out(s);
    b.onclick = function () {
      var els = [];
      var all = document.querySelectorAll('button, a, input, select, textarea, [role="button"]');
      for (var i = 0; i < all.length; i++) {
        var e = all[i];
        if (wrap.contains(e)) continue;
        var r = e.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        els.push({ el: e, rect: r, name: e.id ? (e.tagName.toLowerCase() + '#' + e.id) : (e.tagName.toLowerCase() + ' ' + (els.length + 1)) });
      }
      var samples = els.map(function (item, idx) {
        var minGap = Infinity, overlaps = false;
        els.forEach(function (other, j) {
          if (j === idx) return;
          var a = item.rect, b2 = other.rect;
          var overlapX = Math.max(0, Math.min(a.right, b2.right) - Math.max(a.left, b2.left));
          var overlapY = Math.max(0, Math.min(a.bottom, b2.bottom) - Math.max(a.top, b2.top));
          if (overlapX > 0 && overlapY > 0) { overlaps = true; return; }
          var dx = Math.max(0, Math.max(a.left - b2.right, b2.left - a.right));
          var dy = Math.max(0, Math.max(a.top - b2.bottom, b2.top - a.bottom));
          var gap = Math.sqrt(dx * dx + dy * dy);
          if (gap < minGap) minGap = gap;
        });
        return { name: item.name, gapPx: minGap === Infinity ? 99 : Math.round(minGap), overlaps: overlaps };
      });
      var r = L.liveTouchSpacing(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح التباعد اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('584) مدقق أكواد العملات (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل كود عملة:\nEGP\nUSD'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق أكواد العملات'); var o = out(s);
    b.onclick = function () { var r = L.currencyCodeAudit(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'الأكواد المطبّعة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta108drawerSec')) return;
    var sec = el('div'); sec.id = 'ta108drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 578–584');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta108drawerSec')) clearInterval(iv); }, 500);
})();
