// ta-pro115-v1 — hourly 2026-12-19 Cairo: items 627-633
// 627 numbers-in-text audit (quality: مدقق أرقام النص),
// 628 INP fix plan (speed: مخطط إصلاح INP),
// 629 RSS feed link audit (browsing: مدقق روابط الخلاصات RSS),
// 630 character visual descriptor audit (production: مدقق وصف الشخصيات البصري),
// 631 new-info density audit (production: مدقق كثافة المعلومات الجديدة),
// 632 live cursor scan (interface: فحص مؤشر العناصر التفاعلية حي),
// 633 MIME type audit (tools: مدقق أنواع MIME).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro115-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 627) أرقام النص: رقم بلا وحدة ملوش معنى، وخلط الأرقام العربية والغربية بيلخبط القارئ
  var UNITS = ['ثانية', 'ثواني', 'دقيقة', 'دقائق', 'ساعة', 'ساعات', 'متر', 'سم', 'كيلو', 'جنيه', 'دولار', '%', '٪', 'مشهد', 'مشاهد', 'كلمة', 'كلمات', 'يوم', 'أيام', 'شهر', 'سنة', 'مرة', 'مرات', 'درجة', 'نقطة'];
  L.numbersTextAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق نص فيه أرقام — المدقق بيقيس الأرقام بلا وحدة وخلط أنظمة الأرقام'] };
    var numbers = 0, withoutUnit = 0, bigNumbers = 0, missing = [];
    ls.forEach(function (ln, li) {
      var re = /[0-9٠-٩۰-۹][0-9٠-٩۰-۹.,]*/g, m;
      while ((m = re.exec(ln)) !== null) {
        var raw = m[0].replace(/[.,]+$/, '');
        if (!raw) continue;
        numbers++;
        var conv = digits(raw);
        var value = parseFloat(conv.replace(/,/g, ''));
        var rest = ln.slice(m.index + m[0].length);
        var hasUnit = UNITS.some(function (u) { return rest.indexOf(u) >= 0; });
        if (!hasUnit) { withoutUnit++; missing.push({ n: conv, line: li + 1 }); }
        var digitCount = conv.replace(/[^0-9]/g, '').length;
        if (!isNaN(value) && value >= 1000 && digitCount >= 4 && raw.indexOf(',') < 0) bigNumbers++;
      }
    });
    if (!numbers) return { ok: false, notes: ['مفيش أرقام في النص'] };
    var src = String(text || '');
    var mixedDigits = /[٠-٩۰-۹]/.test(src) && /[0-9]/.test(src);
    var score = clamp10(10 - Math.min(withoutUnit, 3) - (mixedDigits ? 1 : 0) - Math.min(bigNumbers, 2));
    var notes = ['أرقام: ' + numbers + ' — بلا وحدة: ' + withoutUnit + ' — أرقام كبيرة بلا فاصل آلاف: ' + bigNumbers + ' — خلط أنظمة أرقام: ' + (mixedDigits ? 'أيوه' : 'لا')];
    if (withoutUnit) notes.push('⚠️ ' + withoutUnit + ' رقم بلا وحدة — القارئ مش هيعرف ده ثواني ولا جنيه ولا مشاهد');
    if (mixedDigits) notes.push('⚠️ النص بيخلط أرقام عربية وغربية — وحّد على نظام واحد');
    if (bigNumbers) notes.push('⚠️ ' + bigNumbers + ' رقم كبير بلا فاصل آلاف — اكتبه 1,500 بدل 1500 عشان يتقرأ بسرعة');
    if (score >= 9) notes.push('✅ الأرقام بوحداتها — كل رقم له معنى واضح');
    notes.push('🔧 قائمة الأرقام الناقصة اتنسخت');
    var planText = missing.length ? missing.map(function (x) { return 'رقم ' + x.n + ' (سطر ' + x.line + '): ضيف وحدة أو سياق'; }).join('\n') : 'كل الأرقام بوحداتها';
    return { ok: true, score: score, numbers: numbers, withoutUnit: withoutUnit, mixedDigits: mixedDigits, bigNumbers: bigNumbers, planText: planText, notes: notes };
  };

  // 628) INP: التفاعل البطيء بيخلي المستخدم يحس إن الزر ميت، والعلاج حسب مين الأتقل: المعالج ولا الرسم
  L.inpFixPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل تفاعل — التفاعل | زمن المعالج ms | زمن الرسم ms: زر الحفظ | 250 | 50'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var handler = num(p[1]), render = num(p[2]);
      if (handler === null || render === null || handler < 0 || render < 0) return;
      rows.push({ name: p[0], handler: handler, render: render, inp: handler + render });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج تفاعل مفهوم على الأقل — زر الحفظ | 250 | 50'] };
    var over200 = rows.filter(function (r) { return r.inp > 200; }).length;
    var over500 = rows.filter(function (r) { return r.inp > 500; }).length;
    var handlerDominant = rows.filter(function (r) { return r.handler > r.render * 2 && r.inp > 200; }).length;
    var worst = rows.slice().sort(function (a, b) { return b.inp - a.inp; })[0];
    var score = clamp10(10 - Math.min(over500 * 3 + (over200 - over500) * 1, 8) - (handlerDominant > 0 ? 1 : 0));
    var notes = ['تفاعلات: ' + rows.length + ' — أسوأ INP: ' + worst.inp + 'ms («' + worst.name + '») — فوق 200ms: ' + over200 + ' — فوق 500ms: ' + over500 + ' — المعالج هو الأتقل: ' + handlerDominant];
    rows.filter(function (r) { return r.inp > 500; }).slice(0, 4).forEach(function (r) { notes.push('🚨 «' + r.name + '» INP ' + r.inp + 'ms — المستخدم بيحس إن الضغطة ما وصلتش'); });
    if (over200 && !over500) notes.push('⚠️ ' + over200 + ' تفاعل فوق 200ms — الهدف INP تحت 200ms');
    if (handlerDominant) notes.push('⚠️ المعالج هو الأتقل في ' + handlerDominant + ' تفاعل — قسّم الشغل وادّي المتصفح فرصة يرسم');
    if (score >= 9) notes.push('✅ كل التفاعلات تحت 200ms — الاستجابة فورية');
    notes.push('🔧 خطة إصلاح INP اتنسخت');
    var planText = rows.slice().sort(function (a, b) { return b.inp - a.inp; }).map(function (r) {
      if (r.inp <= 200) return r.name + ': INP ' + r.inp + 'ms ✓';
      var dom = r.handler > r.render * 2;
      return r.name + ': INP ' + r.inp + 'ms — ' + (dom ? 'قسّم المعالج أو أجّل الشغل التقيل بعد الرسم' : 'قلّل إعادة الرسم');
    }).join('\n');
    return { ok: true, score: score, interactions: rows.length, worstInp: worst.inp, over200: over200, over500: over500, handlerDominant: handlerDominant, planText: planText, notes: notes };
  };

  // 629) روابط الخلاصات: خلاصة بلا type أو برابط نسبي بتضيع من قارئات RSS
  L.feedLinkAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML فيه روابط خلاصات — المدقق بيقيس النوع والرابط والعنوان'] };
    var tags = src.match(/<link\b[^>]*>/gi) || [];
    var feeds = tags.filter(function (t) {
      var m = t.match(/rel\s*=\s*["']([^"']*)["']/i);
      return m && /alternate/i.test(m[1]);
    });
    if (!feeds.length) return { ok: false, notes: ['مفيش روابط خلاصات (rel="alternate") في النص — الصق رأس الصفحة'] };
    function attr(t, name) { var m = t.match(new RegExp(name + '\\s*=\\s*["\']([^"\']*)["\']', 'i')); return m ? m[1] : null; }
    var missingType = 0, wrongType = 0, relativeHref = 0, missingTitle = 0, fixed = [];
    feeds.forEach(function (t) {
      var type = attr(t, 'type'), href = attr(t, 'href') || '', title = attr(t, 'title');
      var typeOk = type && /^(application\/rss\+xml|application\/atom\+xml)$/i.test(type.trim());
      if (!type) missingType++; else if (!typeOk) wrongType++;
      var rel = !/^https?:\/\//i.test(href);
      if (rel) relativeHref++;
      if (!title) missingTitle++;
      var fixedHref = rel ? 'https://example.com' + (href.charAt(0) === '/' ? href : '/' + href) : href;
      fixed.push('<link rel="alternate" type="' + (typeOk ? type.trim().toLowerCase() : 'application/rss+xml') + '" title="' + (title || 'خلاصة الموقع') + '" href="' + fixedHref + '">');
    });
    var score = clamp10(10 - Math.min(missingType * 2, 4) - Math.min(wrongType * 2, 4) - Math.min(relativeHref, 2) - Math.min(missingTitle, 2));
    var notes = ['خلاصات: ' + feeds.length + ' — بلا type: ' + missingType + ' — نوع غلط: ' + wrongType + ' — رابط نسبي: ' + relativeHref + ' — بلا عنوان: ' + missingTitle];
    if (missingType) notes.push('🚨 خلاصة بلا type — قارئات RSS ممكن تتجاهلها');
    if (wrongType) notes.push('🚨 نوع مش rss/atom — النوع لازم application/rss+xml أو application/atom+xml');
    if (relativeHref) notes.push('⚠️ رابط نسبي — الخلاصة لازم رابط مطلق عشان تشتغل بره الموقع');
    if (missingTitle) notes.push('⚠️ خلاصة بلا عنوان — العنوان بيظهر في قارئ RSS');
    if (score >= 9) notes.push('✅ روابط الخلاصات سليمة — القارئات هتلقطها');
    notes.push('🔧 الوسوم المصححة اتنسخت');
    var planText = fixed.join('\n');
    return { ok: true, score: score, feeds: feeds.length, missingType: missingType, wrongType: wrongType, relativeHref: relativeHref, missingTitle: missingTitle, planText: planText, notes: notes };
  };

  // 630) وصف الشخصيات: شعر أسود في مشهد وأشقر في التاني بيكسر ثبات الشخصية
  var VIS_GROUPS = [
    { label: 'لون الشعر', tokens: ['أسود', 'بني', 'أشقر', 'أبيض', 'أحمر'] },
    { label: 'العمر', tokens: ['طفل', 'شاب', 'رجل كبير', 'عجوز', 'مراهق'] },
    { label: 'العيون', tokens: ['عيون سوداء', 'عيون بنية', 'عيون خضراء', 'عيون زرقاء'] }
  ];
  L.characterVisualAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل وصف — الشخصية | الوصف: سارة | شعر أسود عيون سوداء شابة'] };
    var chars = {}, order = [], validLines = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      validLines++;
      var name = p[0], desc = p.slice(1).join(' ');
      if (!chars[name]) { chars[name] = { groups: VIS_GROUPS.map(function () { return []; }), tokens: 0 }; order.push(name); }
      var c = chars[name];
      VIS_GROUPS.forEach(function (g, gi) {
        var found = g.tokens.filter(function (tk) { return desc.indexOf(tk) >= 0; })
          .sort(function (a, b) { return desc.indexOf(a) - desc.indexOf(b); });
        found.forEach(function (tk) { if (c.groups[gi].indexOf(tk) < 0) c.groups[gi].push(tk); c.tokens++; });
      });
    });
    if (!validLines) return { ok: false, notes: ['محتاج سطر وصف مفهوم على الأقل — سارة | شعر أسود'] };
    var conflicts = 0, undescribed = 0, conflictLines = [], undescribedLines = [];
    order.forEach(function (name) {
      var c = chars[name];
      c.groups.forEach(function (vals, gi) {
        if (vals.length >= 2) { conflicts++; conflictLines.push('الشخصية ' + name + ': تعارض في ' + VIS_GROUPS[gi].label + ' (' + vals.join(' / ') + ') — وحّد على ' + vals[0]); }
      });
      if (!c.tokens) { undescribed++; undescribedLines.push('الشخصية ' + name + ': بلا وصف بصري — ضيف لون شعر وعمر وعيون'); }
    });
    var score = clamp10(10 - Math.min(conflicts * 3, 6) - Math.min(undescribed, 3));
    var notes = ['شخصيات: ' + order.length + ' — أسطر وصف: ' + validLines + ' — تعارضات: ' + conflicts + ' — بلا وصف بصري: ' + undescribed];
    conflictLines.slice(0, 5).forEach(function (x) { notes.push('🚨 ' + x); });
    if (undescribed) notes.push('⚠️ ' + undescribed + ' شخصية بلا أي وصف بصري — مولّد الصور هيخترع شكلها كل مرة');
    if (score >= 9) notes.push('✅ الأوصاف موحدة — الشخصيات ثابتة الشكل');
    notes.push('🔧 قائمة توحيد الأوصاف اتنسخت');
    var planParts = conflictLines.concat(undescribedLines);
    var planText = planParts.length ? planParts.join('\n') : 'مفيش تعارضات — الأوصاف موحدة';
    return { ok: true, score: score, characters: order.length, lines: validLines, conflicts: conflicts, undescribed: undescribed, planText: planText, notes: notes };
  };

  // 631) كثافة المعلومات: مشاهد ورا بعض بلا معلومة جديدة بتزهق، ومشهد مزدحم بيخنق المعلومة
  L.newInfoDensity = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | معلومة جديدة (أو لا): 1 | البطل اكتشف الرسالة'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var info = p.slice(1).join(' ').trim();
      var none = !info || /^(لا|-|—|–|مفيش|none)$/i.test(info);
      var overloaded = false;
      if (!none) {
        var clauses = info.split(/[،,]/).length;
        var words = info.split(/\s+/).filter(Boolean).length;
        overloaded = clauses >= 3 || words > 25;
      }
      scenes.push({ name: p[0], info: info, none: none, overloaded: overloaded });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — 1 | البطل اكتشف الرسالة'] };
    var withInfo = scenes.filter(function (s) { return !s.none; }).length;
    var infoPct = Math.round(withInfo / scenes.length * 100);
    var overloadedCount = scenes.filter(function (s) { return s.overloaded; }).length;
    var dryRuns = 0, dryRanges = [], runStart = -1;
    for (var i = 0; i <= scenes.length; i++) {
      var dry = i < scenes.length && scenes[i].none;
      if (dry && runStart < 0) runStart = i;
      if (!dry && runStart >= 0) {
        if (i - runStart >= 2) { dryRuns++; dryRanges.push([runStart + 1, i]); }
        runStart = -1;
      }
    }
    var score = clamp10(10 - Math.min(dryRuns * 2, 4) - Math.min(overloadedCount, 2) - (infoPct < 40 && scenes.length >= 5 ? 2 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — مشاهد بمعلومة: ' + infoPct + '% (' + withInfo + '/' + scenes.length + ') — فترات جافة: ' + dryRuns + ' — مشاهد مزدحمة: ' + overloadedCount];
    dryRanges.forEach(function (r) { notes.push('🚨 مشاهد ' + r[0] + '–' + r[1] + ' ورا بعض بلا معلومة جديدة — الإيقاع بيقع هنا'); });
    if (overloadedCount) notes.push('⚠️ ' + overloadedCount + ' مشهد مزدحم بمعلومات كتير — وزّعها على المشاهد الجافة');
    if (infoPct < 40 && scenes.length >= 5) notes.push('⚠️ أقل من 40% من المشاهد فيها معلومة جديدة — القصة واقفة');
    if (score >= 9) notes.push('✅ التوزيع متوازن — معلومة جديدة بوتيرة ثابتة');
    notes.push('🔧 خطة إعادة التوزيع اتنسخت');
    var planParts = dryRanges.map(function (r) { return 'مشاهد ' + r[0] + '–' + r[1] + ' بلا معلومة جديدة — انقل معلومة من مشهد مزدحم'; });
    scenes.forEach(function (s, i) { if (s.overloaded) planParts.push('المشهد ' + (i + 1) + ' مزدحم — وزّع معلوماته على المشاهد اللي حواليه'); });
    var planText = planParts.length ? planParts.join('\n') : 'التوزيع متوازن — معلومة جديدة في كل مشهد';
    return { ok: true, score: score, scenes: scenes.length, withInfo: withInfo, infoPct: infoPct, dryRuns: dryRuns, overloaded: overloadedCount, planText: planText, notes: notes };
  };

  // 632) مؤشر العناصر: زر بمؤشر عادي بيبان مش قابل للضغط، وpointer على div بيخدع المستخدم
  L.liveCursorScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على عناصر الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش عناصر تفاعلية في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var clickable = 0, badCursor = 0, fakePointer = 0, problems = [];
    samples.forEach(function (s) {
      var cursor = String(s.cursor || '');
      if (s.clickable) {
        clickable++;
        if (cursor !== 'pointer') { badCursor++; problems.push(s.id + ': عنصر قابل للضغط بمؤشر «' + (cursor || 'افتراضي') + '» — لازم cursor: pointer'); }
      } else if (cursor === 'pointer') {
        fakePointer++;
        problems.push(s.id + ': مؤشر pointer على عنصر مش قابل للضغط — شيل المؤشر أو خلّيه زر حقيقي');
      }
    });
    var score = clamp10(10 - Math.min(badCursor, 4) - Math.min(fakePointer * 2, 4));
    var notes = ['عناصر مفحوصة: ' + samples.length + ' — قابلة للضغط: ' + clickable + ' — مؤشر غلط: ' + badCursor + ' — pointer وهمي: ' + fakePointer];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ المؤشرات سليمة — القابل للضغط باين والوهمي مش موجود');
    notes.push('🔧 قائمة إصلاح المؤشرات اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'كل المؤشرات سليمة';
    return { ok: true, score: score, total: samples.length, clickable: clickable, badCursor: badCursor, fakePointer: fakePointer, planText: planText, notes: notes };
  };

  // 633) أنواع MIME: نوع مكتوب غلط بيخلي المتصفح يرفض الملف أو يتعامل معاه غلط
  var MIME_TYPES = ['text', 'image', 'audio', 'video', 'application', 'font', 'model', 'multipart', 'message'];
  L.mimeTypeAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل نوع MIME — مثال: text/html'] };
    var tokens = src.split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج نوع MIME واحد على الأقل — text/html'] };
    var valid = 0, invalid = 0, uppercase = 0, unknownType = 0, dupes = 0, withParams = 0, bad = [], seen = {}, normalized = [];
    tokens.forEach(function (tk) {
      var main = tk.split(';')[0].trim();
      if (tk.indexOf(';') >= 0) withParams++;
      var hasUpper = /[A-Z]/.test(main);
      if (hasUpper) { uppercase++; bad.push('«' + tk + '»: حروف كبيرة — MIME بتتكتب صغيرة'); }
      var lower = main.toLowerCase();
      var parts = lower.split('/');
      var shapeOk = parts.length === 2 && /^[a-z0-9!#$&^_.+-]+$/.test(parts[1] || '');
      var typeOk = shapeOk && MIME_TYPES.indexOf(parts[0]) >= 0;
      if (shapeOk && !typeOk) { unknownType++; bad.push('«' + tk + '»: نوع «' + parts[0] + '» مش معروف — الأنواع: ' + MIME_TYPES.join('، ')); }
      if (!typeOk) {
        invalid++;
        if (!shapeOk) bad.push('«' + tk + '»: صيغة غلط — الشكل نوع/نوع-فرعي (text/html)');
      } else {
        valid++;
        if (normalized.indexOf(lower) < 0) normalized.push(lower);
      }
      if (seen[lower]) { dupes++; bad.push('«' + tk + '»: مكرر'); }
      seen[lower] = true;
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(uppercase, 2) - Math.min(dupes, 1));
    var notes = ['أنواع: ' + tokens.length + ' — صالحة: ' + valid + ' — غير صالحة: ' + invalid + ' — حروف كبيرة: ' + uppercase + ' — نوع غير معروف: ' + unknownType + ' — مكررة: ' + dupes + ' — بمعلمات: ' + withParams];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ الأنواع سليمة — المتصفح هيتعامل مع الملفات صح');
    var planText = normalized.join('\n');
    if (planText) notes.push('🔧 الأنواع السليمة المنظفة اتنسخت');
    return { ok: true, score: score, total: tokens.length, valid: valid, invalid: invalid, uppercase: uppercase, unknownType: unknownType, dupes: dupes, withParams: withParams, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta115panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 627–633'); h.style.flex = '1';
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

  tool('627) مدقق أرقام النص (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nالمشهد طوله 8 ثواني\nالمشاهدات 1500 مرة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق أرقام النص'); var o = out(s);
    b.onclick = function () { var r = L.numbersTextAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة الأرقام الناقصة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('628) مخطط إصلاح INP (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل تفاعل — التفاعل | المعالج ms | الرسم ms:\nزر الحفظ | 250 | 50'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب إصلاح INP'); var o = out(s);
    b.onclick = function () { var r = L.inpFixPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة إصلاح INP اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('629) مدقق روابط الخلاصات RSS (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق وسم الخلاصة:\n<link rel="alternate" type="application/rss+xml" href="https://example.com/feed">'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق روابط الخلاصات'); var o = out(s);
    b.onclick = function () { var r = L.feedLinkAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الوسوم المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('630) مدقق وصف الشخصيات البصري (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل وصف — الشخصية | الوصف:\nسارة | شعر أسود عيون سوداء شابة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق وصف الشخصيات'); var o = out(s);
    b.onclick = function () { var r = L.characterVisualAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة توحيد الأوصاف اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('631) مدقق كثافة المعلومات الجديدة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | معلومة جديدة:\n1 | البطل اكتشف الرسالة\n2 | لا'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق كثافة المعلومات'); var o = out(s);
    b.onclick = function () { var r = L.newInfoDensity(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة إعادة التوزيع اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('632) فحص مؤشر العناصر التفاعلية على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص مؤشر العناصر'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta115drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var clickables = document.querySelectorAll('button, a[href], [onclick], [role="button"]');
      for (var i = 0; i < clickables.length && samples.length < 60; i++) {
        var e = clickables[i];
        if (skip(e)) continue;
        samples.push({ id: e.id || (e.tagName.toLowerCase() + '-' + (i + 1)), tag: e.tagName.toLowerCase(), cursor: window.getComputedStyle(e).cursor || '', clickable: true });
      }
      var fakes = document.querySelectorAll('div, span');
      var fakeCount = 0;
      for (var j = 0; j < fakes.length && fakeCount < 20; j++) {
        var f = fakes[j];
        if (skip(f)) continue;
        if (f.closest && f.closest('button, a[href], [onclick], [role="button"]')) continue;
        if ((window.getComputedStyle(f).cursor || '') === 'pointer') {
          samples.push({ id: f.id || (f.tagName.toLowerCase() + '-f' + (j + 1)), tag: f.tagName.toLowerCase(), cursor: 'pointer', clickable: false });
          fakeCount++;
        }
      }
      var r = L.liveCursorScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح المؤشرات اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('633) مدقق أنواع MIME (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل نوع MIME:\ntext/html\nimage/png'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق MIME'); var o = out(s);
    b.onclick = function () { var r = L.mimeTypeAudit(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'الأنواع السليمة المنظفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta115drawerSec')) return;
    var sec = el('div'); sec.id = 'ta115drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 627–633');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta115drawerSec')) clearInterval(iv); }, 500);
})();
