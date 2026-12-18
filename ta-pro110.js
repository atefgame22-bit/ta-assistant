// ta-pro110-v1 — hourly 2026-12-18 19:55 Cairo: items 592-598
// 592 exclamation question rhythm audit (quality: مدقق إيقاع التعجب والاستفهام),
// 593 frame budget plan (speed: مخطط ميزانية زمن الإطارات),
// 594 canonical link audit (browsing: مدقق روابط canonical),
// 595 character arc audit (production: مدقق اكتمال قوس الشخصية),
// 596 gold title legibility audit (production: مدقق وضوح العنوان الذهبي),
// 597 live font scan (interface: فحص خطوط الصفحة حي),
// 598 timezone code audit (tools: مدقق أكواد المناطق الزمنية).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro110-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 592) إيقاع التعجب والاستفهام: تعجب في كل سطر بيقتل التعجب، وأسئلة بلا إجابة بتخلي النص معلق
  L.exclamationQuestionRhythm = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل جملة — المدقق بيقيس نسبة التعجب والأسئلة المعلقة والعلامات المزدوجة'] };
    var sentences = [];
    ls.forEach(function (ln) {
      ln.split(/(?<=[.!؟?])\s+/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (s) { sentences.push(s); });
    });
    if (!sentences.length) return { ok: false, notes: ['محتاج جملة واحدة على الأقل'] };
    var excl = sentences.filter(function (s) { return /!$/.test(s) || s.indexOf('!') >= 0; }).length;
    var questions = sentences.filter(function (s) { return /[؟?]\s*$/.test(s) || s.indexOf('؟') >= 0 || s.indexOf('?') >= 0; }).length;
    var exclPct = Math.round(excl / sentences.length * 100);
    var doubled = sentences.filter(function (s) { return /!!|\?\?|؟؟|!\?|\?!/.test(s); }).length;
    var consecutiveExcl = 0;
    for (var i = 1; i < sentences.length; i++) {
      if (sentences[i].indexOf('!') >= 0 && sentences[i - 1].indexOf('!') >= 0) consecutiveExcl++;
    }
    var unanswered = 0;
    sentences.forEach(function (s, i) {
      if ((s.indexOf('؟') >= 0 || s.indexOf('?') >= 0) && i === sentences.length - 1) unanswered++;
    });
    var overExcl = exclPct > 20 && sentences.length >= 5;
    var score = clamp10(10 - (overExcl ? 2 : 0) - Math.min(doubled, 3) - Math.min(consecutiveExcl, 2) - (unanswered && questions > 1 ? 1 : 0));
    var notes = ['جمل: ' + sentences.length + ' — تعجب: ' + excl + ' (' + exclPct + '%) — أسئلة: ' + questions + ' — علامات مزدوجة: ' + doubled + ' — تعجب متتالي: ' + consecutiveExcl];
    if (overExcl) notes.push('⚠️ التعجب واخد أكتر من 20% من الجمل — لما كل حاجة صدمة، مفيش حاجة صدمة');
    if (doubled) notes.push('🚨 ' + doubled + ' جملة بعلامات مزدوجة (!! أو ؟؟) — علامة واحدة بتكفي');
    if (consecutiveExcl) notes.push('⚠️ ' + consecutiveExcl + ' تعجب ورا بعض — فك التتابع بجملة خبرية');
    if (score >= 9) notes.push('✅ الإيقاع مضبوط — التعجب في مكانه والأسئلة بتتشد');
    notes.push('🔧 النص المنظف من المزدوج اتنسخ');
    var planText = sentences.map(function (s) { return s.replace(/!+/g, '!').replace(/\?+/g, '?').replace(/؟+/g, '؟'); }).join('\n');
    return { ok: true, score: score, sentences: sentences.length, excl: excl, exclPct: exclPct, questions: questions, doubled: doubled, consecutiveExcl: consecutiveExcl, overExcl: overExcl, planText: planText, notes: notes };
  };

  // 593) ميزانية الإطار: المتصفح عنده 16ms لكل إطار، مهمة أطول من كده بتجمد الحركة
  L.frameBudgetPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مهمة — الاسم | الزمن ms: رسم القائمة | 22'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var ms = num(p[1]);
      if (ms === null || ms < 0) return;
      rows.push({ name: p[0], ms: ms });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مهمة مفهومة على الأقل — رسم القائمة | 22'] };
    var overFrame = rows.filter(function (r) { return r.ms > 16; }).length;
    var severe = rows.filter(function (r) { return r.ms > 50; }).length;
    var totalMs = r1(rows.reduce(function (s, r) { return s + r.ms; }, 0));
    var worst = rows.slice().sort(function (a, b) { return b.ms - a.ms; })[0];
    var jankFrames = Math.round(totalMs / 16);
    var score = clamp10(10 - Math.min(overFrame, 4) - Math.min(severe * 2, 4));
    var notes = ['مهام: ' + rows.length + ' — فوق ميزانية 16ms: ' + overFrame + ' — شديدة فوق 50ms: ' + severe + ' — الزمن الكلي: ' + totalMs + 'ms (~' + jankFrames + ' إطار) — الأتقل: «' + worst.name + '» ' + worst.ms + 'ms'];
    rows.filter(function (r) { return r.ms > 50; }).slice(0, 4).forEach(function (r) { notes.push('🚨 «' + r.name + '» ' + r.ms + 'ms — بتجمد الشاشة 3 إطارات، قسّمها أو انقلها لعامل'); });
    if (overFrame && !severe) notes.push('⚠️ ' + overFrame + ' مهمة فوق 16ms — هتعمل تقطيع بسيط في الحركة');
    if (score >= 9) notes.push('✅ كل مهمة جوه الإطار — الحركة ناعمة 60fps');
    notes.push('🔧 خطة تقسيم المهام اتنسخت');
    var planText = rows.slice().sort(function (a, b) { return b.ms - a.ms; }).map(function (r) {
      var chunks = Math.ceil(r.ms / 16);
      return r.name + ': ' + r.ms + 'ms — ' + (r.ms > 16 ? 'قسّمها على ' + chunks + ' دفعات بـ requestAnimationFrame أو setTimeout' : 'جوه الميزانية ✓');
    }).join('\n');
    return { ok: true, score: score, tasks: rows.length, overFrame: overFrame, severe: severe, totalMs: totalMs, worstName: worst.name, worstMs: worst.ms, planText: planText, notes: notes };
  };

  // 594) canonical: رابط canonical غلط بيخلي جوجل يفهرس صفحة تانية مكان صفحتك
  L.canonicalLinkAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML فيه canonical — المدقق بيقيس التكرار والنسبية والـ http'] };
    var tags = src.match(/<link\b[^>]*>/gi) || [];
    var canons = tags.filter(function (t) { return /rel\s*=\s*["']canonical["']/i.test(t); });
    if (!canons.length) return { ok: false, notes: ['مفيش canonical في النص — الصق وسم <link rel="canonical"> أو رأس الصفحة'] };
    var hrefs = canons.map(function (t) {
      var m = t.match(/href\s*=\s*["']([^"']*)["']/i);
      return m ? m[1] : '';
    });
    var dupes = canons.length > 1 ? canons.length - 1 : 0;
    var relative = hrefs.filter(function (h) { return h && !/^https?:\/\//i.test(h); }).length;
    var httpOnly = hrefs.filter(function (h) { return /^http:\/\//i.test(h); }).length;
    var empty = hrefs.filter(function (h) { return !h; }).length;
    var withParams = hrefs.filter(function (h) { return h.indexOf('?') >= 0; }).length;
    var score = clamp10(10 - Math.min(dupes * 3, 6) - Math.min(relative * 2, 4) - Math.min(httpOnly, 2) - Math.min(empty * 2, 4) - Math.min(withParams, 1));
    var notes = ['وسوم canonical: ' + canons.length + ' — مكررة: ' + dupes + ' — نسبية: ' + relative + ' — http: ' + httpOnly + ' — فارغة: ' + empty + ' — بمعلمات: ' + withParams];
    if (dupes) notes.push('🚨 أكتر من canonical واحد — جوجل بيتجاهلهم كلهم، خلي واحد بس');
    if (relative) notes.push('🚨 canonical نسبي — لازم رابط مطلق كامل');
    if (httpOnly) notes.push('⚠️ canonical بـ http — حوّله https عشان ما يقسمش الفهرسة');
    if (withParams) notes.push('⚠️ canonical فيه معلمات — شيل معلمات التتبع من النسخة الأساسية');
    if (score >= 9) notes.push('✅ canonical سليم — جوجل عارف النسخة الأساسية');
    notes.push('🔧 الوسم المقترح اتنسخ');
    var first = hrefs.filter(Boolean)[0] || 'https://example.com/page';
    var fixed = first.replace(/^http:\/\//i, 'https://').split('?')[0];
    if (!/^https?:\/\//i.test(fixed)) fixed = 'https://example.com' + (fixed.charAt(0) === '/' ? fixed : '/' + fixed);
    var planText = '<link rel="canonical" href="' + fixed + '">';
    return { ok: true, score: score, total: canons.length, dupes: dupes, relative: relative, httpOnly: httpOnly, empty: empty, withParams: withParams, planText: planText, notes: notes };
  };

  // 595) قوس الشخصية: بطل بلا هدف أو حل بلا إعداد بيخلي النهاية تبان جاية من الهوا
  L.characterArcAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل عنصر قوس — العنصر | موجود؟: الهدف | أيوه'] };
    var ELEMENTS = [
      { key: 'goal', label: 'هدف البطل', match: /هدف/ },
      { key: 'obstacle', label: 'العقبة', match: /عقبة|مانع|صعوبة/ },
      { key: 'choice', label: 'اختيار صعب', match: /اختيار|قرار/ },
      { key: 'cost', label: 'ثمن الاختيار', match: /ثمن|تضحية|خسارة/ },
      { key: 'change', label: 'تغير البطل', match: /تغير|اتغير|تحول/ },
      { key: 'setup', label: 'إعداد الحل', match: /إعداد|تمهيد|بذرة/ }
    ];
    var present = {};
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2) return;
      var yes = /أيوه|نعم|yes|موجود/i.test(p[1]);
      ELEMENTS.forEach(function (e) { if (e.match.test(p[0])) present[e.key] = yes; });
    });
    var known = ELEMENTS.filter(function (e) { return e.key in present; });
    if (!known.length) return { ok: false, notes: ['محتاج عنصر قوس مفهوم على الأقل — الهدف | أيوه'] };
    var missing = ELEMENTS.filter(function (e) { return !present[e.key]; });
    var criticalMissing = missing.filter(function (e) { return e.key === 'goal' || e.key === 'obstacle' || e.key === 'change'; }).length;
    var score = clamp10(10 - Math.min(criticalMissing * 2, 6) - Math.min(missing.length - criticalMissing, 3));
    var notes = ['عناصر القوس: ' + ELEMENTS.length + ' — ناقصة: ' + missing.length + ' — ناقصة حرجة (هدف/عقبة/تغير): ' + criticalMissing];
    missing.forEach(function (e) { notes.push('🚨 ناقص: ' + e.label + ' — ' + (e.key === 'goal' ? 'بطل بلا هدف مفيش قصة' : e.key === 'obstacle' ? 'هدف بلا عقبة بيتحقق بلا دراما' : e.key === 'change' ? 'بطل ما اتغيرش — القوس مفتوح' : 'ضيفه قبل الذروة')); });
    if (score >= 9) notes.push('✅ القوس مكتمل — هدف وعقبة واختيار وتغير');
    notes.push('🔧 قائمة إكمال القوس اتنسخت');
    var planText = ELEMENTS.map(function (e) { return e.label + ': ' + (present[e.key] ? 'موجود ✓' : 'ناقص — ضيفه'); }).join('\n');
    return { ok: true, score: score, missing: missing.length, criticalMissing: criticalMissing, presentCount: ELEMENTS.length - missing.length, planText: planText, notes: notes };
  };

  // 596) العنوان الذهبي: دهبي على خلفية فاتحة بيختفي، وحجمه الصغير بيضيع على الموبايل
  L.goldTitleLegibility = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر للمواصفة — لون الخلفية hex | حجم العنوان % من العرض | الموضع % من فوق: #202020 | 8 | 8'] };
    var p = ls[0].split('|').map(function (x) { return x.trim(); });
    if (p.length < 3) return { ok: false, notes: ['محتاج المواصفة كاملة — #202020 | 8 | 8'] };
    var bg = (p[0].match(/#[0-9a-fA-F]{6}/) || [])[0];
    var sizePct = num(p[1]), posPct = num(p[2]);
    if (!bg || sizePct === null || posPct === null) return { ok: false, notes: ['مواصفة مش مفهومة — لون hex وحجم وموضع أرقام'] };
    function lum(hex) {
      var r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
      function f(c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    }
    var goldLum = lum('#ffc83c'), bgLum = lum(bg);
    var ratio = r1((Math.max(goldLum, bgLum) + 0.05) / (Math.min(goldLum, bgLum) + 0.05) * 10) / 10;
    var lowContrast = ratio < 3;
    var weakContrast = ratio >= 3 && ratio < 4.5;
    var tooSmall = sizePct < 5;
    var tooBig = sizePct > 12;
    var badPos = posPct > 20;
    var score = clamp10(10 - (lowContrast ? 4 : 0) - (weakContrast ? 2 : 0) - (tooSmall ? 2 : 0) - (tooBig ? 1 : 0) - (badPos ? 2 : 0));
    var notes = ['تباين الذهبي على الخلفية: ' + ratio + ':1 — حجم العنوان: ' + sizePct + '% من العرض — الموضع: ' + posPct + '% من فوق'];
    if (lowContrast) notes.push('🚨 التباين تحت 3:1 — الذهبي بيختفي على الخلفية دي، ضيف شريط غامق ورا العنوان');
    else if (weakContrast) notes.push('⚠️ التباين ضعيف (تحت 4.5:1) — ظل غامق أو شريط شفاف بيحله');
    if (tooSmall) notes.push('⚠️ العنوان تحت 5% من العرض — على الموبايل مش هيتقرأ، كبّره لـ 6-10%');
    if (tooBig) notes.push('⚠️ العنوان فوق 12% — بياكل المشهد، صغّره شوية');
    if (badPos) notes.push('⚠️ الموضع تحت 20% من فوق — العنوان الثابت مكانه فوق، تحت بيزحم الترجمة');
    if (score >= 9) notes.push('✅ العنوان الذهبي واضح — تباين وحجم وموضع مضبوطين');
    notes.push('🔧 مواصفة العنوان المصححة اتنسخت');
    var planText = 'العنوان الذهبي #FFC83C — حجم ' + (tooSmall ? 7 : tooBig ? 10 : sizePct) + '% من العرض — موضع ' + (badPos ? 8 : posPct) + '% من فوق' + (ratio < 4.5 ? ' — مع شريط غامق شفاف وراه' : '');
    return { ok: true, score: score, ratio: ratio, sizePct: sizePct, posPct: posPct, lowContrast: lowContrast, weakContrast: weakContrast, tooSmall: tooSmall, tooBig: tooBig, badPos: badPos, planText: planText, notes: notes };
  };

  // 597) خطوط كتير بلا بديل بتخلي النص يقفز لما الخط يتأخر
  L.liveFontScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على خطوط الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش خطوط مخصصة في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var notLoaded = 0, manyFamilies = samples.length > 3, bad = [];
    samples.forEach(function (s) {
      if (!s.loaded) { notLoaded++; bad.push(s.family + ': مش محمل — النص بيظهر بخط بديل ويقفز لما يوصل'); }
    });
    var score = clamp10(10 - Math.min(notLoaded * 2, 6) - (manyFamilies ? 2 : 0));
    var notes = ['عائلات خط: ' + samples.length + ' — مش محملة: ' + notLoaded + ' — عائلات كتير فوق 3: ' + (manyFamilies ? 'أيوه' : 'لا')];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (manyFamilies) notes.push('⚠️ أكتر من 3 عائلات خط — كل عائلة تحميل زيادة، وحّد على عائلتين');
    if (score >= 9) notes.push('✅ الخطوط محملة ومحدودة — مفيش قفزات نص');
    notes.push('🔧 قائمة إصلاح الخطوط اتنسخت');
    var planText = samples.map(function (s) {
      return s.family + ': ' + (s.loaded ? 'محمل ✓' : 'راجع التحميل — preload + font-display: swap');
    }).join('\n');
    return { ok: true, score: score, total: samples.length, notLoaded: notLoaded, manyFamilies: manyFamilies, planText: planText, notes: notes };
  };

  // 598) أكواد المناطق الزمنية: كود غلط بيوقع حسابات المواعيد بصمت
  var KNOWN_TZ = ['Africa/Cairo', 'Africa/Algiers', 'Africa/Tunis', 'Africa/Casablanca', 'Africa/Tripoli', 'Africa/Khartoum', 'Africa/Lagos', 'Africa/Nairobi', 'Africa/Johannesburg', 'Asia/Riyadh', 'Asia/Dubai', 'Asia/Qatar', 'Asia/Kuwait', 'Asia/Baghdad', 'Asia/Beirut', 'Asia/Damascus', 'Asia/Jerusalem', 'Asia/Amman', 'Asia/Muscat', 'Asia/Bahrain', 'Asia/Aden', 'Asia/Tokyo', 'Asia/Shanghai', 'Asia/Kolkata', 'Asia/Dhaka', 'Asia/Karachi', 'Asia/Jakarta', 'Asia/Singapore', 'Asia/Seoul', 'Asia/Bangkok', 'Asia/Tehran', 'Asia/Istanbul', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Europe/Madrid', 'Europe/Rome', 'Europe/Moscow', 'Europe/Amsterdam', 'Europe/Stockholm', 'Europe/Warsaw', 'Europe/Athens', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Toronto', 'America/Mexico_City', 'America/Sao_Paulo', 'America/Argentina/Buenos_Aires', 'Australia/Sydney', 'Australia/Melbourne', 'Pacific/Auckland', 'UTC'];
  L.timezoneCodeAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل منطقة زمنية — مثال: Africa/Cairo'] };
    var tokens = src.split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج منطقة زمنية واحدة على الأقل — Africa/Cairo'] };
    var badShape = 0, unknown = 0, dupes = 0, bad = [], seen = {}, normalized = [];
    tokens.forEach(function (tk) {
      var shapeOk = tk === 'UTC' || /^[A-Za-z_]+\/[A-Za-z_]+(\/[A-Za-z_]+)?$/.test(tk);
      if (!shapeOk) { badShape++; bad.push('«' + tk + '»: صيغة غلط — IANA شكلها قارة/مدينة (Africa/Cairo)'); return; }
      var known = KNOWN_TZ.indexOf(tk) >= 0;
      if (!known) { unknown++; bad.push('«' + tk + '»: مش في القائمة المعروفة — اتأكد من الإملاء'); }
      if (seen[tk]) { dupes++; bad.push('«' + tk + '»: مكررة'); }
      seen[tk] = true;
      if (known && normalized.indexOf(tk) < 0) normalized.push(tk);
    });
    var score = clamp10(10 - Math.min(badShape * 2, 6) - Math.min(unknown, 3) - Math.min(dupes, 1));
    var notes = ['مناطق: ' + tokens.length + ' — صيغة غلط: ' + badShape + ' — غير معروفة: ' + unknown + ' — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ المناطق سليمة — المواعيد هتتحسب صح');
    var planText = normalized.join('\n');
    if (planText) notes.push('🔧 المناطق السليمة اتنسخت');
    return { ok: true, score: score, total: tokens.length, badShape: badShape, unknown: unknown, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta110panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 592–598'); h.style.flex = '1';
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

  tool('592) مدقق إيقاع التعجب والاستفهام (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل جملة:\nالبطل دخل البيت!\nهو شاف النور؟'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق إيقاع العلامات'); var o = out(s);
    b.onclick = function () { var r = L.exclamationQuestionRhythm(t.value); scored(o, r); if (r.ok) copy(r.planText, 'النص المنظف اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('593) مخطط ميزانية زمن الإطارات (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مهمة — الاسم | الزمن ms:\nرسم القائمة | 22'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب ميزانية الإطارات'); var o = out(s);
    b.onclick = function () { var r = L.frameBudgetPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة تقسيم المهام اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('594) مدقق روابط canonical (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق وسم canonical:\n<link rel="canonical" href="https://example.com/page">'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق canonical'); var o = out(s);
    b.onclick = function () { var r = L.canonicalLinkAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الوسم المقترح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('595) مدقق اكتمال قوس الشخصية (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل عنصر — العنصر | موجود؟:\nالهدف | أيوه\nالعقبة | لا'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق قوس الشخصية'); var o = out(s);
    b.onclick = function () { var r = L.characterArcAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة إكمال القوس اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('596) مدقق وضوح العنوان الذهبي (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'المواصفة — لون الخلفية | حجم العنوان % | الموضع %:\n#202020 | 8 | 8'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق العنوان الذهبي'); var o = out(s);
    b.onclick = function () { var r = L.goldTitleLegibility(t.value); scored(o, r); if (r.ok) copy(r.planText, 'مواصفة العنوان المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('597) فحص خطوط الصفحة على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الخطوط'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var families = {};
      var els = document.querySelectorAll('body *');
      for (var i = 0; i < els.length && Object.keys(families).length < 12; i++) {
        var e = els[i];
        if (wrap.contains(e)) continue;
        var ff = (window.getComputedStyle(e).fontFamily || '').split(',')[0].replace(/["']/g, '').trim();
        if (ff && !families[ff]) families[ff] = true;
      }
      Object.keys(families).forEach(function (fam) {
        var loaded = true;
        try { loaded = document.fonts ? document.fonts.check('16px "' + fam + '"') : true; } catch (err) { loaded = true; }
        samples.push({ family: fam, loaded: loaded });
      });
      var r = L.liveFontScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح الخطوط اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('598) مدقق أكواد المناطق الزمنية (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل منطقة زمنية:\nAfrica/Cairo\nAsia/Riyadh'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق المناطق الزمنية'); var o = out(s);
    b.onclick = function () { var r = L.timezoneCodeAudit(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'المناطق السليمة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta110drawerSec')) return;
    var sec = el('div'); sec.id = 'ta110drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 592–598');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta110drawerSec')) clearInterval(iv); }, 500);
})();
