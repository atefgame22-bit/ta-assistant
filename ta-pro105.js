// ta-pro105-v1 — hourly 2026-12-18 15:21 Cairo: items 557-563
// 557 dialogue quote-style audit (quality: مدقق أسلوب تنصيص الحوار),
// 558 page request budget plan (speed: مخطط ميزانية طلبات الصفحة),
// 559 table structure audit (browsing: مدقق بنية الجداول),
// 560 music beat cut audit (production: مدقق قطع الموسيقى على النبضة),
// 561 screen text density audit (production: مدقق كثافة النص على الشاشة),
// 562 live form submit scan (interface: فحص إرسال الفورمات حي),
// 563 locale code audit (tools: مدقق أكواد اللغات والمناطق).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro105-v1';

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

  // 557) تنصيص الحوار: سطر بلا علامات بيتلخبط مع السرد، وخلط «» مع "" مع الشرطة بيبان شغل مرقّع
  L.dialogueQuoteAudit = function (text) {
    var ls = lines(text);
    var rows = [];
    ls.forEach(function (ln) {
      if (/^(المشهد|مشهد)/.test(ln)) { rows.push({ header: true, text: ln }); return; }
      var style;
      if (/^[—–-]/.test(ln)) style = 'dash';
      else if (ln.indexOf('«') >= 0) style = 'guillemet';
      else if (ln.indexOf('"') >= 0) style = 'doubleQuote';
      else style = 'none';
      var dq = (ln.match(/"/g) || []).length;
      var unclosed = (ln.indexOf('«') >= 0 && ln.indexOf('»') < 0) || (dq % 2 === 1);
      rows.push({ header: false, text: ln, style: style, unclosed: unclosed });
    });
    var dlg = rows.filter(function (r) { return !r.header; });
    if (!dlg.length) return { ok: false, notes: ['سطر لكل جملة حوار — المدقق بيقيس أسلوب التنصيص والاقتباسات المفتوحة'] };
    var bare = dlg.filter(function (r) { return r.style === 'none'; }).length;
    var unclosed = dlg.filter(function (r) { return r.unclosed; }).length;
    var stylesUsed = {};
    dlg.forEach(function (r) { if (r.style !== 'none') stylesUsed[r.style] = true; });
    var mixedStyles = Object.keys(stylesUsed).length > 1;
    var score = clamp10(10 - Math.min(bare, 4) - (mixedStyles ? 2 : 0) - Math.min(unclosed, 3));
    var notes = ['سطور حوار: ' + dlg.length + ' — بلا تنصيص: ' + bare + ' — أساليب مخلوطة: ' + (mixedStyles ? 'أيوه' : 'لا') + ' — اقتباس مفتوح بلا قفل: ' + unclosed];
    if (bare) notes.push('🚨 ' + bare + ' سطر حوار بلا أي علامات — القارئ مش عارف ده كلام الشخصية ولا سرد');
    if (mixedStyles) notes.push('⚠️ أكتر من أسلوب تنصيص في نفس النص («» و "" والشرطة) — وحّد على أسلوب واحد');
    if (unclosed) notes.push('🚨 ' + unclosed + ' اقتباس مفتوح بلا قفل (« بلا » أو " فردية) — اقفل كل اقتباس بدأته');
    if (score >= 9) notes.push('✅ التنصيص موحّد ومقفول — الحوار واضح من السرد');
    notes.push('🔧 الحوار الموحّد على «» اتنسخ');
    var planText = rows.map(function (r) {
      if (r.header) return r.text;
      var core = r.text.replace(/^[—–-]\s*/, '').replace(/[«»"]/g, '').trim();
      return '«' + core + '»';
    }).join('\n');
    return { ok: true, score: score, total: dlg.length, bare: bare, mixedStyles: mixedStyles, unclosed: unclosed, planText: planText, notes: notes };
  };

  // 558) ميزانية الطلبات: كل طلب رحلة رايحة جاية على الشبكة، وفوق 50 طلب الصفحة بتتفتح على مراحل
  L.requestBudgetPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل نوع — النوع | العدد | متوسط الحجم KB: صور | 12 | 40'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var count = num(p[1]), avg = num(p[2]);
      if (count === null || avg === null || count < 0 || avg < 0) { invalid++; return; }
      rows.push({ name: p[0], count: count, kb: count * avg });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج نوع مفهوم على الأقل — صور | 12 | 40'] };
    var totalRequests = rows.reduce(function (s, r) { return s + r.count; }, 0);
    var totalKb = r1(rows.reduce(function (s, r) { return s + r.kb; }, 0));
    var overBudget = totalRequests > 50;
    var severe = totalRequests > 100;
    var sorted = rows.slice().sort(function (a, b) { return b.count - a.count; });
    var dominant = totalRequests > 0 && sorted[0].count / totalRequests > 0.4 ? sorted[0] : null;
    var estSeconds4G = r1(Math.ceil(totalRequests / 6) * 0.05 + totalKb * 8 / 10000);
    var score = clamp10(10 - (overBudget ? 2 : 0) - (severe ? 2 : 0) - (dominant ? 1 : 0) - (totalKb > 1500 ? 1 : 0));
    var notes = ['طلبات: ' + totalRequests + ' — الحجم الكلي: ' + totalKb + ' KB — فوق ميزانية 50 طلب: ' + (overBudget ? 'أيوه' : 'لا') + ' — نوع مهيمن: ' + (dominant ? dominant.name : 'مفيش') + ' — الزمن التقديري على 4G: ~' + estSeconds4G + ' ثانية'];
    if (severe) notes.push('🚨 فوق 100 طلب — الصفحة بتتفتح على دفعات والموبايل بيقعد يستنى');
    else if (overBudget) notes.push('⚠️ فوق ميزانية 50 طلب — كل طلب زيادة رحلة شبكة بتأخر أول عرض');
    if (dominant) notes.push('⚠️ «' + dominant.name + '» واخدة ' + Math.round(dominant.count / totalRequests * 100) + '% من الطلبات — هي أول هدف للتجميع');
    if (totalKb > 1500) notes.push('⚠️ الحجم الكلي فوق 1500 KB — حتى لو الطلبات قليلة، التحميل نفسه تقيل');
    if (score >= 9) notes.push('✅ الطلبات في الميزانية — الصفحة بتفتح دفعة واحدة');
    notes.push('🔧 خطة التجميع اتنسخت');
    var planText = sorted.map(function (r) {
      return r.name + ': ' + r.count + ' طلب — ' + r1(r.kb) + ' KB (' + (totalRequests ? Math.round(r.count / totalRequests * 100) : 0) + '%)';
    }).join('\n');
    if (dominant) planText += '\nهدف التجميع: «' + dominant.name + '» من ' + dominant.count + ' لـ ' + Math.ceil(dominant.count / 2) + ' طلب (النص) — اجمع في bundles أو sprites';
    planText += '\nالزمن التقديري على 4G: ~' + estSeconds4G + ' ثانية';
    return { ok: true, score: score, totalRequests: totalRequests, totalKb: totalKb, overBudget: overBudget, severe: severe, dominant: dominant ? dominant.name : '', estSeconds4G: estSeconds4G, planText: planText, notes: notes };
  };

  // 559) بنية الجداول: جدول بلا th وبلا caption بيتحول عند قارئ الشاشة لكومة أرقام بلا معنى
  L.tableStructureAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML فيه <table> — المدقق بيقيس العناوين والـ caption والخلايا الفاضية'] };
    var blocks = src.match(/<table[\s\S]*?<\/table>/gi) || [];
    if (!blocks.length) return { ok: false, notes: ['مفيش <table> في النص — الصق كود الجدول نفسه'] };
    var noTh = 0, missingScope = 0, noCaption = 0, sparse = 0, totalEmpty = 0, perTable = [];
    blocks.forEach(function (blk, i) {
      var thTags = blk.match(/<th\b[^>]*>/gi) || [];
      var thCount = thTags.length;
      var thNoScope = thTags.filter(function (t) { return !/scope\s*=/i.test(t); }).length;
      var hasCaption = /<caption\b/i.test(blk);
      var cellMatches = blk.match(/<t[dh]\b[^>]*>[\s\S]*?<\/t[dh]>/gi) || [];
      var emptyCells = 0;
      cellMatches.forEach(function (c) {
        var inner = c.replace(/^<t[dh]\b[^>]*>/i, '').replace(/<\/t[dh]>$/i, '');
        var txt = inner.replace(/<[^>]*>/g, '').replace(/&nbsp;/gi, ' ').trim();
        if (!txt) emptyCells++;
      });
      var totalCells = cellMatches.length;
      var issues = [];
      if (thCount === 0) { noTh++; issues.push('بلا th — ضيف صف عناوين'); }
      if (thNoScope) { missingScope += thNoScope; issues.push(thNoScope + ' th بلا scope — ضيف scope="col"'); }
      if (!hasCaption) { noCaption++; issues.push('بلا caption — ضيف عنوان للجدول'); }
      var isSparse = totalCells > 0 && emptyCells / totalCells > 0.3;
      if (isSparse) { sparse++; issues.push('خلايا فاضية ' + emptyCells + ' من ' + totalCells + ' — الجدول متناثر'); }
      totalEmpty += emptyCells;
      perTable.push('جدول ' + (i + 1) + ': ' + (issues.length ? issues.join('؛ ') : 'سليم'));
    });
    var score = clamp10(10 - Math.min(noTh * 2, 4) - Math.min(missingScope, 3) - Math.min(noCaption, 2) - Math.min(sparse, 2));
    var notes = ['جداول: ' + blocks.length + ' — بلا عناوين th: ' + noTh + ' — th بلا scope: ' + missingScope + ' — بلا caption: ' + noCaption + ' — جداول متناثرة: ' + sparse + ' — خلايا فاضية إجمالًا: ' + totalEmpty];
    if (noTh) notes.push('🚨 ' + noTh + ' جدول بلا th — قارئ الشاشة بيقرأ الأرقام بلا أعمدة تفسرها');
    if (missingScope) notes.push('⚠️ ' + missingScope + ' th بلا scope — حدد scope="col" عشان كل خلية ترتبط بعنوانها');
    if (noCaption) notes.push('⚠️ ' + noCaption + ' جدول بلا caption — عنوان الجدول أول حاجة بتتقال لضعيف البصر');
    if (sparse) notes.push('⚠️ ' + sparse + ' جدول أكتر من 30% من خلاياه فاضية — املا أو شيل الأعمدة الزيادة');
    if (score >= 9) notes.push('✅ الجداول مهيكلة — عناوين وعناوين أعمدة وخلايا مليانة');
    notes.push('🔧 قائمة إصلاح الجداول اتنسخت');
    var planText = perTable.join('\n') + '\n— نموذج الإصلاح —\n<caption>عنوان الجدول</caption>\n<th scope="col">اسم العمود</th>';
    return { ok: true, score: score, tables: blocks.length, noTh: noTh, missingScope: missingScope, noCaption: noCaption, sparse: sparse, emptyCells: totalEmpty, planText: planText, notes: notes };
  };

  // 560) القطع على النبضة: قطع بره النبضة بأكتر من 0.15 ثانية الودن بتلقطه كنشاز حتى لو العين ما شافتوش
  L.musicBeatCutAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل قطع — القطع عند ث | أقرب نبضة ث: 2.5 | 2.4'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2) { invalid++; return; }
      var cut = num(p[0]), beat = num(p[1]);
      if (cut === null || beat === null) { invalid++; return; }
      rows.push({ cut: cut, beat: beat, offset: r2(Math.abs(cut - beat)) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج قطع مفهوم على الأقل — 2.5 | 2.4'] };
    var offBeat = rows.filter(function (r) { return r.offset > 0.15; }).length;
    var severe = rows.filter(function (r) { return r.offset > 0.3; }).length;
    var onBeatPct = Math.round((rows.length - offBeat) / rows.length * 100);
    var maxOffset = rows.reduce(function (m, r) { return Math.max(m, r.offset); }, 0);
    var score = clamp10(10 - Math.min(offBeat, 4) - Math.min(severe, 3));
    var notes = ['قطعات: ' + rows.length + ' — بره النبضة: ' + offBeat + ' — شديدة: ' + severe + ' — على النبضة: ' + onBeatPct + '% — أكبر انحراف: ' + maxOffset + ' ث'];
    if (severe) notes.push('🚨 ' + severe + ' قطع منحرف أكتر من 0.3 ثانية — الودن بتلقطه كغلطة إيقاع واضحة');
    else if (offBeat) notes.push('⚠️ ' + offBeat + ' قطع بره النبضة بأكتر من 0.15 ثانية — قرّبهم لأقرب نبضة');
    if (score >= 9) notes.push('✅ القطعات على النبضة — الإيقاع ماشي مع الصورة');
    notes.push('🔧 القطعات المضبوطة على النبضة اتنسخت');
    var planText = rows.map(function (r, i) {
      return 'قطع ' + (i + 1) + ': ' + r.cut + ' ث' + (r.offset > 0.15 ? ' ← ' + r.beat + ' ث (اتظبط على النبضة، انحراف ' + r.offset + ')' : ' ✓ على النبضة');
    }).join('\n');
    return { ok: true, score: score, cuts: rows.length, offBeat: offBeat, severe: severe, onBeatPct: onBeatPct, maxOffset: maxOffset, planText: planText, notes: notes };
  };

  // 561) كثافة النص على الشاشة: فوق 4 كلمات في الثانية المشاهد بيقرأ بدل ما يتفرج، وفوق 6 بيستسلم
  L.screenTextDensity = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل بطاقة نص — الثانية | النص الظاهر | مدة العرض ث: 0 | أهلا بيك | 2'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[1]) { invalid++; return; }
      var start = num(p[0]), dur = num(p[2]);
      if (start === null || dur === null || start < 0 || dur <= 0) { invalid++; return; }
      var words = p[1].split(/\s+/).filter(Boolean).length;
      rows.push({ start: start, text: p[1], dur: dur, words: words, wps: r2(words / dur), end: start + dur });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج بطاقة مفهومة على الأقل — 0 | أهلا بيك | 2'] };
    var dense = rows.filter(function (r) { return r.wps > 4; }).length;
    var severe = rows.filter(function (r) { return r.wps > 6; }).length;
    var sumDur = rows.reduce(function (s, r) { return s + r.dur; }, 0);
    var span = rows.reduce(function (m, r) { return Math.max(m, r.end); }, 0);
    var coverage = span > 0 ? sumDur / span : 0;
    var textHeavy = coverage > 0.4;
    var score = clamp10(10 - Math.min(dense, 3) - Math.min(severe, 3) - (textHeavy ? 1 : 0));
    var notes = ['بطاقات نص: ' + rows.length + ' — كثيفة: ' + dense + ' — شديدة الكثافة: ' + severe + ' — تغطية النص: ' + Math.round(coverage * 100) + '% من زمن الفيديو'];
    if (severe) notes.push('🚨 ' + severe + ' بطاقة فوق 6 كلمات/ثانية — المشاهد بيستسلم ويسيب النص');
    else if (dense) notes.push('⚠️ ' + dense + ' بطاقة فوق 4 كلمات/ثانية — قسّمها على بطاقتين أو طوّل مدتها');
    if (textHeavy) notes.push('⚠️ النص مغطي أكتر من 40% من زمن الفيديو — الصورة بقت خلفية لقراءة، خفف البطاقات');
    if (score >= 9) notes.push('✅ النص خفيف وموزع — بيتقرأ من غير ما يسرق المشهد');
    notes.push('🔧 البطاقات المقسومة اتنسخت');
    var planLines = [];
    rows.forEach(function (r) {
      if (r.wps > 4) {
        var ws = r.text.split(/\s+/).filter(Boolean);
        var mid = Math.ceil(ws.length / 2);
        var half = Math.max(1, r1(r.dur / 2));
        planLines.push(r.start + ' ث | ' + ws.slice(0, mid).join(' ') + ' | ' + half + ' ث');
        planLines.push(r1(r.start + half) + ' ث | ' + ws.slice(mid).join(' ') + ' | ' + half + ' ث');
      } else {
        planLines.push(r.start + ' ث | ' + r.text + ' | ' + r.dur + ' ث');
      }
    });
    return { ok: true, score: score, cards: rows.length, dense: dense, severe: severe, textHeavy: textHeavy, coveragePct: Math.round(coverage * 100), planText: planLines.join('\n'), notes: notes };
  };

  // 562) فورم بلا زر إرسال: المستخدم بيملا ويدور على زرار يبعت بيه، ولو مالقاش بيقفل الصفحة
  L.liveFormSubmit = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على فورمات الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش فورمات في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var noSubmit = 0, longForm = 0, emptyForm = 0, bad = [];
    samples.forEach(function (s) {
      var inputs = typeof s.inputs === 'number' ? s.inputs : 0;
      if (!s.hasSubmit) { noSubmit++; bad.push(s.name + ': بلا زر إرسال — المستخدم بيملا ومش بيلاقي يبعت'); }
      if (inputs > 8) { longForm++; bad.push(s.name + ': ' + inputs + ' حقل — فوق 8 حقول الإكمال بيوقع، قسّمها خطوات'); }
      if (inputs === 0) { emptyForm++; bad.push(s.name + ': فورم فاضية بلا حقول — احذفها أو ضيف حقولها'); }
    });
    var score = clamp10(10 - Math.min(noSubmit * 3, 6) - Math.min(longForm, 2) - Math.min(emptyForm, 2));
    var notes = ['فورمات: ' + samples.length + ' — بلا زر إرسال: ' + noSubmit + ' — طويلة فوق 8 حقول: ' + longForm + ' — فاضية: ' + emptyForm];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ الفورمات بتتبعت — كل واحدة ليها زر وحقولها معقولة');
    var planText = samples.map(function (s) {
      var inputs = typeof s.inputs === 'number' ? s.inputs : 0;
      var fixes = [];
      if (!s.hasSubmit) fixes.push('ضيف زر إرسال <button type="submit">ابعت</button>');
      if (inputs > 8) fixes.push('قلّل الحقول أو قسّمها خطوات');
      if (inputs === 0) fixes.push('فورم فاضية — احذفها');
      return s.name + ': ' + (fixes.length ? fixes.join('؛ ') : 'سليمة');
    }).join('\n');
    notes.push('🔧 قائمة إصلاح الفورمات اتنسخت');
    return { ok: true, score: score, total: samples.length, noSubmit: noSubmit, longForm: longForm, emptyForm: emptyForm, planText: planText, notes: notes };
  };

  // 563) أكواد اللغات: كود غلط زي ar_EG أو AR-eg بيخلي المتصفح يتجاهل اللغة ويقع على الافتراضي
  var KNOWN_LANGS = ['ar', 'en', 'fr', 'de', 'es', 'it', 'pt', 'ru', 'zh', 'ja', 'ko', 'tr', 'fa', 'ur', 'hi', 'nl', 'sv', 'pl', 'uk', 'he', 'id', 'ms', 'vi', 'th', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'el', 'cs', 'da', 'fi', 'no', 'hu', 'ro', 'bg', 'hr', 'sk', 'sl', 'sr', 'lt', 'lv', 'et'];
  L.localeCodeAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر أو فاصلة لكل كود لغة — مثال: ar-EG'] };
    var tokens = src.split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج كود لغة واحد على الأقل — ar-EG'] };
    var badLang = 0, unknownLang = 0, badRegion = 0, underscore = 0, wrongCase = 0, dupes = 0, bad = [];
    var seen = {}, normalized = [];
    tokens.forEach(function (tk) {
      var hasUnderscore = tk.indexOf('_') >= 0;
      if (hasUnderscore) underscore++;
      var parts = tk.split(/[-_]/);
      var lang = parts[0] || '';
      var rest = parts.slice(1);
      var script = '', region = '';
      rest.forEach(function (p) {
        if (/^[A-Za-z]{4}$/.test(p) && !script) script = p;
        else if (!region) region = p;
      });
      var langWellformed = /^[A-Za-z]{2,3}$/.test(lang);
      var isBadLang = !langWellformed;
      var isUnknown = langWellformed && KNOWN_LANGS.indexOf(lang.toLowerCase()) < 0;
      var isBadRegion = !!region && !(/^[A-Z]{2}$/.test(region) || /^\d{3}$/.test(region));
      var isWrongCase = (lang && lang !== lang.toLowerCase()) || (/^[A-Za-z]{2}$/.test(region) && region !== region.toUpperCase());
      if (isBadLang) { badLang++; bad.push('«' + tk + '»: جزء اللغة مش 2-3 حروف — الكود مش هيتفهم'); }
      else if (isUnknown) { unknownLang++; bad.push('«' + tk + '»: لغة «' + lang + '» مش في القائمة المعروفة — اتأكد منها'); }
      if (isBadRegion) { badRegion++; bad.push('«' + tk + '»: جزء المنطقة «' + region + '» مش حرفين كبار ولا 3 أرقام'); }
      if (hasUnderscore) bad.push('«' + tk + '»: شرطة سفلية بدل شرطة عادية — BCP47 بيستخدم -');
      if (isWrongCase) { wrongCase++; bad.push('«' + tk + '»: حالة الحروف غلط — اللغة صغيرة والمنطقة كبيرة (ar-EG)'); }
      var norm = lang.toLowerCase() + (script ? '-' + script.charAt(0).toUpperCase() + script.slice(1).toLowerCase() : '') + (region ? '-' + region.toUpperCase() : '');
      if (seen[norm]) { dupes++; bad.push('«' + tk + '»: مكررة بعد التطبيع (' + norm + ')'); }
      seen[norm] = true;
      var regionShapeOk = !region || /^[A-Za-z]{2}$/.test(region) || /^\d{3}$/.test(region);
      if (!isBadLang && !isUnknown && regionShapeOk && normalized.indexOf(norm) < 0) normalized.push(norm);
    });
    var score = clamp10(10 - Math.min(badLang * 2, 4) - Math.min(unknownLang, 2) - Math.min(badRegion, 2) - Math.min(underscore, 2) - Math.min(wrongCase, 2) - Math.min(dupes, 1));
    var notes = ['أكواد: ' + tokens.length + ' — لغة غلط: ' + badLang + ' — لغة غير معروفة: ' + unknownLang + ' — منطقة غلط: ' + badRegion + ' — شرطة سفلية: ' + underscore + ' — حالة حروف غلط: ' + wrongCase + ' — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ الأكواد سليمة — المتصفح هيتعرف على كل لغة');
    var planText = normalized.join('\n');
    if (planText) notes.push('🔧 الأكواد المطبّعة BCP47 اتنسخت');
    return { ok: true, score: score, total: tokens.length, badLang: badLang, unknownLang: unknownLang, badRegion: badRegion, underscore: underscore, wrongCase: wrongCase, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta105panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 557–563'); h.style.flex = '1';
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

  tool('557) مدقق أسلوب تنصيص الحوار (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل جملة حوار:\n«أهلا بيك»\n— إزيك؟'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق تنصيص الحوار'); var o = out(s);
    b.onclick = function () { var r = L.dialogueQuoteAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الحوار الموحّد اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('558) مخطط ميزانية طلبات الصفحة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل نوع — النوع | العدد | متوسط الحجم KB:\nصور | 12 | 40'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب ميزانية الطلبات'); var o = out(s);
    b.onclick = function () { var r = L.requestBudgetPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التجميع اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('559) مدقق بنية الجداول (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق HTML فيه جدول:\n<table><tr><th>الاسم</th></tr></table>'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الجداول'); var o = out(s);
    b.onclick = function () { var r = L.tableStructureAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة إصلاح الجداول اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('560) مدقق قطع الموسيقى على النبضة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل قطع — القطع عند ث | أقرب نبضة ث:\n2.5 | 2.4'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق القطع على النبضة'); var o = out(s);
    b.onclick = function () { var r = L.musicBeatCutAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'القطعات المضبوطة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('561) مدقق كثافة النص على الشاشة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل بطاقة — الثانية | النص الظاهر | مدة العرض ث:\n0 | أهلا بيك | 2'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق كثافة النص'); var o = out(s);
    b.onclick = function () { var r = L.screenTextDensity(t.value); scored(o, r); if (r.ok) copy(r.planText, 'البطاقات المقسومة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('562) فحص إرسال الفورمات على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الفورمات'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var forms = document.querySelectorAll('form');
      for (var i = 0; i < forms.length; i++) {
        var f = forms[i];
        if (wrap.contains(f)) continue;
        var fields = f.querySelectorAll('input, select, textarea');
        var inputs = 0;
        for (var j = 0; j < fields.length; j++) {
          var fld = fields[j];
          if (fld.tagName === 'INPUT' && (fld.type || '').toLowerCase() === 'hidden') continue;
          inputs++;
        }
        var hasSubmit = !!f.querySelector('button[type="submit"], input[type="submit"], button:not([type])');
        var name = f.id ? 'form#' + f.id : (f.getAttribute('name') ? 'form[name="' + f.getAttribute('name') + '"]' : 'form ' + (i + 1));
        samples.push({ name: name, inputs: inputs, hasSubmit: hasSubmit });
      }
      var r = L.liveFormSubmit(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح الفورمات اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('563) مدقق أكواد اللغات والمناطق (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل كود لغة:\nar-EG\nen-US'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق أكواد اللغات'); var o = out(s);
    b.onclick = function () { var r = L.localeCodeAudit(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'الأكواد المطبّعة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta105drawerSec')) return;
    var sec = el('div'); sec.id = 'ta105drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 557–563');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta105drawerSec')) clearInterval(iv); }, 500);
})();
