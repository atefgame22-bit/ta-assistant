// ta-pro81-v1 — hourly 2026-12-17 09:26 Cairo: items 389-395
// 389 instruction clarity audit (quality: مدقق وضوح التعليمات),
// 390 bundle split planner (speed: مخطط تقسيم الحزم),
// 391 URL slug audit (browsing: مدقق روابط SEO),
// 392 scene color continuity (production: مدقق تناسق ألوان المشاهد),
// 393 weekly publish matrix (production: مولّد جدول النشر الأسبوعي),
// 394 adjacent touch-target spacing (interface: فحص مسافات أهداف اللمس),
// 395 JSON integrity audit (tools: مدقق سلامة JSON).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro81-v1';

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
  function tokens(s) { return normAr(s).split(' ').filter(Boolean); }

  // 389) وضوح التعليمات: خطوة بلا فعل أمر أو بشرط غامض بتتنفذ غلط
  var IMPERATIVES = ['افتح', 'اضغط', 'اختر', 'اكتب', 'احفظ', 'انسخ', 'الصق', 'امسح', 'شغل', 'اوقف', 'ارفع', 'نزل', 'ابعث', 'راجع', 'تاكد', 'حدد', 'غير', 'ضف', 'اضف', 'احذف', 'انتظر', 'دوس', 'روح', 'هات', 'خد', 'حط', 'شيل', 'اقفل', 'فعل', 'عطل', 'سجل', 'جرب', 'صور', 'عدل', 'انشر', 'اجمع', 'قارن', 'احسب', 'رتب', 'سمي', 'حدد'];
  var VAGUE = ['قريبا', 'لاحقا', 'بعدين', 'كده', 'حاجه', 'اي حاجه', 'الخ', 'الى اخره', 'بسرعه', 'عادي', 'مناسب', 'كويس', 'تمام كده', 'زي ما تحب', 'حسب الظروف'];
  L.instructionClarity = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق التعليمات — خطوة في كل سطر'] };
    var numbered = 0, imperative = 0, conditional = 0, vagueHits = [], longSteps = [], noVerb = [];
    ls.forEach(function (ln, i) {
      var plain = ln.replace(/^[-*•]\s*/, '');
      if (/^\d+\s*[.)\-:]/.test(digits(plain))) numbered++;
      var body = plain.replace(/^\d+\s*[.)\-:]\s*/, '');
      var toks = tokens(body);
      var hasVerb = toks.some(function (w) { return IMPERATIVES.indexOf(w) !== -1; });
      if (hasVerb) imperative++; else noVerb.push(i + 1);
      var nCond = normAr(ln);
      if (toks.indexOf('اذا') !== -1 || toks.indexOf('لو') !== -1 || toks.indexOf('عند') !== -1 || nCond.indexOf('بعد ما') !== -1 || nCond.indexOf('قبل ما') !== -1 || nCond.indexOf('في حاله') !== -1 || /\b(if|when|after|before)\b/i.test(ln)) conditional++;
      var n = normAr(ln);
      VAGUE.forEach(function (v) { if (n.indexOf(normAr(v)) !== -1 && vagueHits.indexOf(i + 1) === -1) vagueHits.push(i + 1); });
      if (toks.length > 25) longSteps.push(i + 1);
    });
    var total = ls.length;
    var impPct = r1(imperative / total * 100);
    var score = clamp10(10 - (total - imperative) * 1.5 - vagueHits.length * 2 - longSteps.length - (numbered < total ? 1 : 0));
    var notes = ['خطوات: ' + total + ' — مرقمة: ' + numbered + ' — بفعل أمر واضح: ' + imperative + ' (' + impPct + '%) — بشرط صريح: ' + conditional];
    if (noVerb.length) notes.push('⚠️ خطوات بلا فعل أمر واضح: ' + noVerb.join('، ') + ' — ابدأ كل خطوة بفعل واحد صريح');
    if (vagueHits.length) notes.push('❌ كلمات غامضة في خطوات: ' + vagueHits.join('، ') + ' — «بعدين» و«حاجة كده» ما بتتنفذش، حدد قيمة أو وقت');
    if (longSteps.length) notes.push('ℹ️ خطوات أطول من 25 كلمة: ' + longSteps.join('، ') + ' — قسّمها لخطوتين');
    if (numbered < total) notes.push('ℹ️ مش كل الخطوات مرقمة — الترقيم بيخلي الرجوع لخطوة بعينها سهل');
    if (score >= 9) notes.push('✅ التعليمات واضحة وقابلة للتنفيذ خطوة خطوة');
    return { ok: true, score: score, steps: total, numbered: numbered, imperative: imperative, conditional: conditional, vagueSteps: vagueHits, longSteps: longSteps, noVerb: noVerb, notes: notes };
  };

  // 390) تقسيم الحزم: كود ما بيستخدمش في أول شاشة ما ينزّلش مع أول شاشة
  L.bundleSplit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الحزم — سطر لكل حزمة بصيغة: الاسم | الحجم KB | نسبة الاستخدام في أول شاشة %'] };
    var bundles = [], totalKB = 0, initialKB = 0, deferredKB = 0, dupes = 0, seen = {};
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3) return;
      var kb = num(p[1]), use = num(p[2]);
      if (kb === null || kb < 0 || use === null || use < 0 || use > 100) return;
      var key = p[0].toLowerCase();
      if (seen[key]) dupes++; seen[key] = true;
      var defer = use < 20 && kb > 100;
      var split = !defer && use < 50 && kb > 300;
      bundles.push({ name: p[0], kb: kb, use: use, action: defer ? 'defer' : split ? 'split' : 'keep' });
      totalKB += kb;
      if (defer) deferredKB += kb; else initialKB += kb;
    });
    if (!bundles.length) return { ok: false, notes: ['ما لقيتش حزم مفهومة — الصيغة: الاسم | KB | %'] };
    var savedSecs = r2(deferredKB * 8 / 10000);
    var initialSecs = r2(initialKB * 8 / 10000);
    var heavyInitial = bundles.filter(function (b) { return b.action === 'keep' && b.kb > 500; });
    var plan = bundles.map(function (b) {
      var tag = b.action === 'defer' ? 'أجّل تحميلها لوقت الحاجة' : b.action === 'split' ? 'قسّمها: الجزء المستخدم أولًا والباقي عند الحاجة' : 'خلّيها في التحميل الأول';
      return b.name + ' | ' + Math.round(b.kb) + ' KB | استخدام ' + Math.round(b.use) + '% | ' + tag;
    }).join('\n');
    var score = clamp10(10 - heavyInitial.length * 2 - dupes - (initialKB > 800 ? 2 : 0) - (initialKB > 1500 ? 2 : 0));
    var notes = ['حزم: ' + bundles.length + ' — الكل: ' + Math.round(totalKB) + ' KB — تحميل أول بعد الخطة: ' + Math.round(initialKB) + ' KB (' + initialSecs + ' ثانية على 10 Mbps)'];
    if (deferredKB) notes.push('⚡ تأجيل ' + Math.round(deferredKB) + ' KB يوفّر نحو ' + savedSecs + ' ثانية من أول تحميل (تقدير نقل، مش قياس شبكة)');
    if (heavyInitial.length) notes.push('⚠️ حزم تقيلة لازم تفضل في الأول: ' + heavyInitial.map(function (b) { return b.name; }).join('، ') + ' — اضغطها أو راجع استخدامها الحقيقي');
    if (dupes) notes.push('⚠️ ' + dupes + ' حزمة مكررة بالاسم — شيل التكرار قبل التنفيذ');
    if (initialKB > 800) notes.push('ℹ️ التحميل الأول فوق 800 KB — على موبايل وشبكة ضعيفة هيبان بطء، راجع أكبر حزمة');
    if (score >= 9) notes.push('✅ خطة التقسيم خفيفة — طبّقها وقارن زمن أول رسم قبل وبعد');
    return { ok: true, score: score, bundles: bundles.length, totalKB: Math.round(totalKB), initialKB: Math.round(initialKB), deferredKB: Math.round(deferredKB), savedSecs: savedSecs, initialSecs: initialSecs, heavyInitial: heavyInitial.length, dupes: dupes, planText: plan, notes: notes };
  };

  // 391) رابط SEO: slug طويل أو بشرطات سفلية أو عربي خام بيضعف المشاركة والبحث
  var STOPWORDS = ['the', 'a', 'an', 'of', 'to', 'in', 'on', 'for', 'and', 'or', 'is', 'at', 'by', 'with'];
  function slugIssues(slug) {
    var issues = [];
    if (!slug) { issues.push('فاضي'); return issues; }
    if (slug.length > 60) issues.push('طويل');
    if (/_/.test(slug)) issues.push('شرطات سفلية');
    if (/[A-Z]/.test(slug)) issues.push('حروف كبيرة');
    if (/[؀-ۿ]/.test(slug)) issues.push('عربي خام');
    if (/--/.test(slug)) issues.push('شرطات مزدوجة');
    if (/^\d+$/.test(slug)) issues.push('أرقام بس');
    if (/\.(html?|php|aspx)$/i.test(slug)) issues.push('امتداد ملف');
    if (/[.,;!?'"]$/.test(slug)) issues.push('ترقيم في الآخر');
    var words = slug.toLowerCase().split(/[-_]/).filter(Boolean);
    if (words.some(function (w) { return STOPWORDS.indexOf(w) !== -1; })) issues.push('كلمات حشو');
    if (words.length > 10) issues.push('كلمات كتير');
    return issues;
  }
  function cleanSlug(slug) {
    var s = String(slug || '').replace(/\.(html?|php|aspx)$/i, '').toLowerCase()
      .replace(/_/g, '-').replace(/[.,;!?'"]+$/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
    var words = s.split('-').filter(function (w) { return w && STOPWORDS.indexOf(w) === -1; });
    s = words.join('-');
    if (s.length > 60) s = s.slice(0, 60).replace(/-[^-]*$/, '');
    return s;
  }
  L.slugAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الروابط — رابط في كل سطر'] };
    var results = [], bad = 0, totalIssues = 0;
    ls.forEach(function (ln) {
      var slug = '';
      try { var u = new URL(ln); slug = u.pathname.split('/').filter(Boolean).pop() || ''; } catch (e) { slug = ln.replace(/^https?:\/\/[^/]+/i, '').split('/').filter(Boolean).pop() || ln; }
      var issues = slugIssues(slug);
      if (issues.length) bad++;
      totalIssues += issues.length;
      results.push({ slug: slug, issues: issues, clean: cleanSlug(slug) });
    });
    var score = clamp10(10 - totalIssues * 1.2);
    var notes = ['روابط: ' + results.length + ' — فيها مشاكل: ' + bad + ' — مجموع الملاحظات: ' + totalIssues];
    results.forEach(function (r) { if (r.issues.length) notes.push('⚠️ «' + r.slug.slice(0, 50) + '»: ' + r.issues.join('، ') + (r.clean ? ' ← المقترح: ' + r.clean : '')); });
    if (!bad) notes.push('✅ كل الروابط قصيرة ونظيفة وقابلة للمشاركة');
    else notes.push('🔧 المقترحات النظيفة اتنسخت — بدّل الرابط مرة واحدة واعمل تحويل 301 من القديم');
    return { ok: true, score: score, urls: results.length, bad: bad, totalIssues: totalIssues, results: results, copyText: results.map(function (r) { return r.clean || r.slug; }).join('\n'), notes: notes };
  };

  // 392) تناسق الألوان: قفزة لونية فجأة بين مشهدين بتكسر عالم القصة
  var COLOR_ALIASES = { 'احمر': 'red', 'red': 'red', 'ازرق': 'blue', 'blue': 'blue', 'اخضر': 'green', 'green': 'green', 'اصفر': 'yellow', 'yellow': 'yellow', 'دهبي': 'gold', 'ذهبي': 'gold', 'gold': 'gold', 'ابيض': 'white', 'white': 'white', 'اسود': 'black', 'black': 'black', 'رمادي': 'gray', 'gray': 'gray', 'grey': 'gray', 'بني': 'brown', 'brown': 'brown', 'برتقالي': 'orange', 'orange': 'orange', 'بنفسجي': 'purple', 'purple': 'purple', 'وردي': 'pink', 'pink': 'pink', 'بيج': 'beige', 'beige': 'beige', 'فضي': 'silver', 'silver': 'silver', 'فيروزي': 'teal', 'teal': 'teal' };
  function colorsOf(s) {
    var out = [];
    tokens(s).forEach(function (w) { var c = COLOR_ALIASES[w]; if (c && out.indexOf(c) === -1) out.push(c); });
    return out;
  }
  L.colorContinuity = function (text) {
    var ls = lines(text);
    if (ls.length < 2) return { ok: false, notes: ['الصق المشاهد — سطر لكل مشهد بصيغة: المشهد | الألوان (اكتب انتقال لو القفزة مقصودة)'] };
    var scenes = [];
    ls.forEach(function (ln, i) {
      var cols = colorsOf(ln);
      if (!cols.length) return;
      scenes.push({ n: i + 1, label: ln.split('|')[0].trim() || ('مشهد ' + (i + 1)), colors: cols, transition: /انتقال|ليل|نهار|حلم|فلاش|transition|night|day|dream/i.test(ln) });
    });
    if (scenes.length < 2) return { ok: false, notes: ['محتاج مشهدين بألوان واضحة على الأقل عشان التناسق يتقاس'] };
    var counts = {};
    scenes.forEach(function (s) { s.colors.forEach(function (c) { counts[c] = (counts[c] || 0) + 1; }); });
    var palette = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    var dominant = palette.filter(function (c) { return counts[c] >= Math.ceil(scenes.length / 2); });
    var jumps = [], sims = [];
    for (var i = 1; i < scenes.length; i++) {
      var a = scenes[i - 1].colors, b = scenes[i].colors;
      var inter = a.filter(function (c) { return b.indexOf(c) !== -1; }).length;
      var union = a.length + b.length - inter;
      var sim = union ? inter / union : 1;
      sims.push(r2(sim));
      if (sim < 0.2 && !scenes[i].transition) jumps.push(scenes[i]);
    }
    var avgSim = r2(sims.reduce(function (x, y) { return x + y; }, 0) / sims.length);
    var score = clamp10(10 - jumps.length * 3 - (palette.length > 6 ? 1 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — ألوان مستخدمة: ' + palette.length + ' — الغالبة: ' + (dominant.join('، ') || 'مفيش لون غالب') + ' — متوسط التشابه بين المتجاورة: ' + avgSim];
    jumps.forEach(function (s) { notes.push('⚠️ «' + s.label + '» قفزة لونية من اللي قبله من غير انتقال معلّم — زوّد لونًا مشتركًا أو علّمه انتقالًا مقصودًا'); });
    if (palette.length > 6) notes.push('ℹ️ أكتر من 6 ألوان في القصة — الهوية البصرية بتتشتت، ثبّت 3 ألوان أساسية');
    if (!jumps.length) notes.push('✅ الألوان ماشية بسلاسة من مشهد لمشهد');
    return { ok: true, score: score, scenes: scenes.length, palette: palette, dominant: dominant, jumps: jumps.length, avgSim: avgSim, notes: notes };
  };

  // 393) جدول النشر الأسبوعي: يوم فاضي أو يوم مزدحم بيكسر إيقاع القناة
  var DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  var DAY_ALIASES = { 'السبت': 0, 'saturday': 0, 'sat': 0, 'الاحد': 1, 'الأحد': 1, 'sunday': 1, 'sun': 1, 'الاثنين': 2, 'monday': 2, 'mon': 2, 'الثلاثاء': 3, 'tuesday': 3, 'tue': 3, 'الاربعاء': 4, 'الأربعاء': 4, 'wednesday': 4, 'wed': 4, 'الخميس': 5, 'thursday': 5, 'thu': 5, 'الجمعه': 6, 'الجمعة': 6, 'friday': 6, 'fri': 6 };
  L.weeklyMatrix = function (text, targetPerDay) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق خطة النشر — سطر لكل نشر بصيغة: اليوم | المنصة | العدد'] };
    var target = num(targetPerDay);
    if (target === null || target < 1) target = 3;
    var grid = DAYS.map(function () { return { total: 0, platforms: {} }; });
    var platforms = {}, parsed = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2) return;
      var di = DAY_ALIASES[normAr(p[0])];
      if (di == null) di = DAY_ALIASES[p[0].toLowerCase()];
      if (di == null) return;
      var count = p.length >= 3 ? num(p[2]) : 1;
      if (count === null || count < 1) count = 1;
      grid[di].total += count;
      grid[di].platforms[p[1]] = (grid[di].platforms[p[1]] || 0) + count;
      platforms[p[1]] = true;
      parsed++;
    });
    if (!parsed) return { ok: false, notes: ['ما لقيتش أيام مفهومة — الصيغة: اليوم | المنصة | العدد (اليوم بالعربي أو الإنجليزي)'] };
    var total = grid.reduce(function (a, g) { return a + g.total; }, 0);
    var weekTarget = target * 7;
    var emptyDays = [], crowdedDays = [], belowTarget = [];
    grid.forEach(function (g, i) {
      if (!g.total) emptyDays.push(DAYS[i]);
      else if (g.total > target + 2) crowdedDays.push(DAYS[i]);
      else if (g.total < target) belowTarget.push(DAYS[i]);
    });
    var calendar = DAYS.map(function (d, i) {
      var parts = Object.keys(grid[i].platforms).map(function (pl) { return pl + ' ×' + grid[i].platforms[pl]; });
      return d + ': ' + (parts.length ? parts.join('، ') : '— فاضي') + ' (المجموع ' + grid[i].total + '/' + target + ')';
    }).join('\n');
    var score = clamp10(10 - emptyDays.length * 2 - crowdedDays.length - belowTarget.length - (total < weekTarget ? 1 : 0));
    var notes = ['نشرات الأسبوع: ' + total + ' من مستهدف ' + weekTarget + ' (' + target + ' يوميًا) — منصات: ' + Object.keys(platforms).length];
    if (emptyDays.length) notes.push('❌ أيام فاضية: ' + emptyDays.join('، ') + ' — الفراغ بيقطع زخم التوزيع');
    if (crowdedDays.length) notes.push('⚠️ أيام مزدحمة فوق المستهدف بأكتر من 2: ' + crowdedDays.join('، ') + ' — وزّع الفائض على الأيام الناقصة');
    if (belowTarget.length) notes.push('ℹ️ أيام تحت المستهدف: ' + belowTarget.join('، '));
    if (!emptyDays.length && !crowdedDays.length && total >= weekTarget) notes.push('✅ الأسبوع متوازن — كل يوم واصل للمستهدف من غير ازدحام');
    return { ok: true, score: score, total: total, weekTarget: weekTarget, emptyDays: emptyDays, crowdedDays: crowdedDays, belowTarget: belowTarget, calendarText: calendar, notes: notes };
  };

  // 394) مسافات اللمس: زرين لازقين في بعض بيتلخبطوا تحت الصباع
  L.touchSpacing = function (samples) {
    if (!Array.isArray(samples) || !samples.length) return { ok: false, notes: ['ما لقيتش أهداف لمس أفحص مسافاتها في الصفحة'] };
    var targets = samples.filter(function (s) { return s && s.w > 0 && s.h > 0; });
    if (targets.length < 2) return { ok: false, notes: ['محتاج هدفين لمس على الأقل عشان المسافة بينهم تتقاس'] };
    var closePairs = [], overlaps = [];
    for (var i = 0; i < targets.length; i++) {
      for (var j = i + 1; j < targets.length; j++) {
        var a = targets[i], b = targets[j];
        var overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        var overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (overlapX > 0 && overlapY > 0) { overlaps.push([a.label || ('هدف ' + (i + 1)), b.label || ('هدف ' + (j + 1))]); continue; }
        var gapX = overlapX > 0 ? 0 : Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
        var gapY = overlapY > 0 ? 0 : Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
        var adjacent = (overlapX > 0 && gapY < 8) || (overlapY > 0 && gapX < 8);
        if (adjacent) closePairs.push({ a: a.label || ('هدف ' + (i + 1)), b: b.label || ('هدف ' + (j + 1)), gap: Math.round(overlapX > 0 ? gapY : gapX) });
      }
    }
    var score = clamp10(10 - closePairs.length * 2 - overlaps.length * 3);
    var notes = ['أهداف لمس اتفحصت: ' + targets.length + ' — أزواج أقرب من 8px: ' + closePairs.length + ' — متداخلة: ' + overlaps.length];
    closePairs.slice(0, 6).forEach(function (p) { notes.push('⚠️ «' + p.a + '» و«' + p.b + '» بينهم ' + p.gap + 'px بس — الصباع هيغلط بينهم، وسّع الفجوة لـ8px على الأقل'); });
    overlaps.slice(0, 4).forEach(function (p) { notes.push('🚨 «' + p[0] + '» و«' + p[1] + '» متداخلين فوق بعض — واحد فيهم بيخطف لمسات التاني'); });
    if (!closePairs.length && !overlaps.length) notes.push('✅ كل أهداف اللمس متباعدة بمسافة آمنة');
    return { ok: true, score: score, targets: targets.length, closePairs: closePairs, overlaps: overlaps, notes: notes };
  };

  // 395) سلامة JSON: مفتاح مكرر بيعدي بصمت وآخر قيمة بتكسب
  function scanDupKeys(text) {
    var dupes = [];
    var stack = [{}];
    var i = 0, s = String(text || '');
    while (i < s.length) {
      var c = s[i];
      if (c === '{') { stack.push({}); i++; }
      else if (c === '}') { stack.pop(); if (!stack.length) stack = [{}]; i++; }
      else if (c === '"') {
        var j = i + 1, key = '';
        while (j < s.length && s[j] !== '"') { if (s[j] === '\\') { key += s[j + 1] || ''; j += 2; } else { key += s[j]; j++; } }
        var k = j + 1;
        while (k < s.length && /\s/.test(s[k])) k++;
        if (s[k] === ':') {
          var top = stack[stack.length - 1];
          if (top[key] && dupes.indexOf(key) === -1) dupes.push(key);
          top[key] = true;
        }
        i = j + 1;
      } else i++;
    }
    return dupes;
  }
  function jsonStats(value, depth, st) {
    st.nodes++;
    if (depth > st.maxDepth) st.maxDepth = depth;
    if (Array.isArray(value)) {
      if (value.length > st.maxArray) st.maxArray = value.length;
      if (!value.length) st.emptyArrays++;
      value.forEach(function (v) { jsonStats(v, depth + 1, st); });
    } else if (value && typeof value === 'object') {
      var keys = Object.keys(value);
      if (!keys.length) st.emptyObjects++;
      keys.forEach(function (k) { jsonStats(value[k], depth + 1, st); });
    } else if (value === null) st.nulls++;
  }
  L.jsonAudit = function (text) {
    var raw = String(text || '').trim();
    if (!raw) return { ok: false, notes: ['الصق نص JSON عشان سلامته تتفحص'] };
    var parsed;
    try { parsed = JSON.parse(raw); } catch (e) { return { ok: false, notes: ['❌ JSON مش صالح: ' + String(e && e.message || e).slice(0, 120)] }; }
    var dupes = scanDupKeys(raw);
    var st = { nodes: 0, maxDepth: 0, maxArray: 0, emptyArrays: 0, emptyObjects: 0, nulls: 0 };
    jsonStats(parsed, 0, st);
    var nullPct = st.nodes ? r1(st.nulls / st.nodes * 100) : 0;
    var score = clamp10(10 - dupes.length * 3 - (st.maxDepth > 8 ? 2 : 0) - (st.maxArray > 100 ? 1 : 0) - (nullPct > 30 ? 1 : 0));
    var notes = ['عقد: ' + st.nodes + ' — أقصى عمق: ' + st.maxDepth + ' — أكبر مصفوفة: ' + st.maxArray + ' — قيم null: ' + st.nulls + ' (' + nullPct + '%)'];
    if (dupes.length) notes.push('🚨 مفاتيح مكررة في نفس الكائن: ' + dupes.join('، ') + ' — التحليل بيحتفظ بآخر قيمة بس والباقي بيضيع بصمت');
    if (st.maxDepth > 8) notes.push('⚠️ عمق أكتر من 8 مستويات — الوصول لأي قيمة بيبقى هش، فكّر في تسطيح البنية');
    if (st.maxArray > 100) notes.push('ℹ️ مصفوفة أكبر من 100 عنصر — فكّر في تقسيمها أو ترقيم صفحاتها');
    if (st.emptyObjects || st.emptyArrays) notes.push('ℹ️ كائنات فاضية: ' + st.emptyObjects + ' — مصفوفات فاضية: ' + st.emptyArrays);
    if (score >= 9) notes.push('✅ JSON سليم ومتوازن البنية');
    return { ok: true, score: score, nodes: st.nodes, maxDepth: st.maxDepth, maxArray: st.maxArray, dupKeys: dupes, nulls: st.nulls, nullPct: nullPct, emptyObjects: st.emptyObjects, emptyArrays: st.emptyArrays, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta81panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 389–395'); h.style.flex = '1';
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

  tool('389) مدقق وضوح التعليمات (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق التعليمات — خطوة في كل سطر، والفحص بيعلّم الغامض واللي بلا فعل أمر'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'دقق الوضوح'); var o = out(s);
    b.onclick = function () { scored(o, L.instructionClarity(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('390) مخطط تقسيم الحزم (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل حزمة — الاسم | KB | نسبة الاستخدام في أول شاشة %:\ncore.js | 300 | 90\ncharts.js | 450 | 5'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'ابنِ خطة التقسيم'); var o = out(s);
    b.onclick = function () { var r = L.bundleSplit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التقسيم اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('391) مدقق روابط SEO (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق الروابط — رابط في كل سطر، والفحص بيقترح نسخة نظيفة قصيرة'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'دقق الروابط'); var o = out(s);
    b.onclick = function () { var r = L.slugAudit(t.value); scored(o, r); if (r.ok) copy(r.copyText, 'الروابط النظيفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('392) مدقق تناسق ألوان المشاهد (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الألوان:\nافتتاح البيت | دهبي، بني\nالسوق | دهبي، أحمر'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'دقق التناسق'); var o = out(s);
    b.onclick = function () { scored(o, L.colorContinuity(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('393) مولّد جدول النشر الأسبوعي (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل نشر — اليوم | المنصة | العدد:\nالسبت | يوتيوب | 3\nالأحد | فيسبوك | 3'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'ابنِ جدول الأسبوع'); var o = out(s);
    b.onclick = function () { var r = L.weeklyMatrix(t.value, 3); scored(o, r); if (r.ok) copy(r.calendarText, 'جدول الأسبوع اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('394) فحص مسافات أهداف اللمس على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص المسافات دلوقتي'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('button, a[href], input, select, [role="button"]');
      for (var i = 0; i < els.length && samples.length < 120; i++) {
        var e2 = els[i];
        if (wrap.contains(e2)) continue;
        var rect = null;
        try { rect = e2.getBoundingClientRect(); } catch (err) {}
        if (!rect || rect.width < 8 || rect.height < 8) continue;
        var label = (e2.getAttribute('aria-label') || e2.textContent || e2.tagName).trim().slice(0, 24) || e2.tagName;
        samples.push({ label: label, x: Math.round(rect.left), y: Math.round(rect.top), w: Math.round(rect.width), h: Math.round(rect.height) });
      }
      scored(o, L.touchSpacing(samples));
    };
    s.appendChild(b);
  });

  tool('395) مدقق سلامة JSON (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص JSON — الفحص بيمسك المفاتيح المكررة والعمق الزائد'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق JSON'); var o = out(s);
    b.onclick = function () { scored(o, L.jsonAudit(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta81drawerSec')) return;
    var sec = el('div'); sec.id = 'ta81drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 389–395');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta81drawerSec')) clearInterval(iv); }, 500);
})();
