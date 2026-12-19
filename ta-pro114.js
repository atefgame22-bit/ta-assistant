// ta-pro114-v1 — hourly 2026-12-19 03:55 Cairo: items 620-626
// 620 filler words audit (quality: مدقق الكلمات المحشوة),
// 621 request waterfall plan (speed: مخطط شلال الطلبات),
// 622 heading structure audit (browsing: مدقق بنية العناوين),
// 623 location variety audit (production: مدقق تنوع أماكن المشاهد),
// 624 penultimate line hook audit (production: مدقق قوة السطر قبل الأخير),
// 625 live SVG title scan (interface: فحص عناوين SVG حي),
// 626 IBAN audit (tools: مدقق أكواد IBAN).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro114-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  function cleanToken(tk) { return String(tk || '').replace(/^[.,!?؟!،؛:;"'«»()\[\]{}…\-–—]+/, '').replace(/[.,!?؟!،؛:;"'«»()\[\]{}…\-–—]+$/, ''); }

  // 620) الكلمات المحشوة: «يعني» و«بصراحة» بياكلوا وقت المشاهد من غير ما يضيفوا معنى
  var FILLERS = ['يعني', 'كده', 'كدة', 'أصلاً', 'اصلا', 'بصراحة', 'طبعًا', 'طبعا', 'جدًا', 'جدا', 'أوي', 'اوي', 'خالص', 'فعلاً', 'فعلا', 'تقريبًا', 'تقريبا', 'عمومًا', 'عموما', 'بجد', 'حرفيًا', 'حرفيا'];
  L.fillerWordsAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق النص — المدقق بيعد الكلمات المحشوة لكل 100 كلمة'] };
    var words = 0, fillerCount = 0, counts = {}, cleanedLines = [];
    ls.forEach(function (ln) {
      var kept = [];
      ln.split(/\s+/).filter(Boolean).forEach(function (tk) {
        words++;
        var c = cleanToken(tk);
        if (FILLERS.indexOf(c) >= 0) { fillerCount++; counts[c] = (counts[c] || 0) + 1; }
        else kept.push(tk);
      });
      cleanedLines.push(kept.join(' ').replace(/\s+/g, ' ').trim());
    });
    if (!words) return { ok: false, notes: ['محتاج كلمة واحدة على الأقل'] };
    var fillerPer100 = Math.round(fillerCount / words * 100);
    var topFiller = '', topFillerCount = 0;
    Object.keys(counts).forEach(function (k) { if (counts[k] > topFillerCount) { topFiller = k; topFillerCount = counts[k]; } });
    var sentencesWithFiller = 0;
    String(text || '').split(/[.!؟?\n]+/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (s) {
      var has = s.split(/\s+/).some(function (tk) { return FILLERS.indexOf(cleanToken(tk)) >= 0; });
      if (has) sentencesWithFiller++;
    });
    var score = clamp10(10 - (fillerPer100 > 8 ? 3 : fillerPer100 > 4 ? 1 : 0) - (topFillerCount >= 4 ? 1 : 0));
    var notes = ['كلمات: ' + words + ' — كلمات محشوة: ' + fillerCount + ' — لكل 100 كلمة: ' + fillerPer100 + ' — أكتر كلمة محشوة: ' + (topFiller ? '«' + topFiller + '» (' + topFillerCount + ')' : 'لا يوجد') + ' — جمل فيها حشو: ' + sentencesWithFiller];
    if (fillerPer100 > 8) notes.push('🚨 الحشو فوق 8 لكل 100 كلمة — النص بيتمط من غير معنى');
    else if (fillerPer100 > 4) notes.push('⚠️ الحشو فوق 4 لكل 100 كلمة — شيل الزيادة وخلّي الجمل مباشرة');
    if (topFillerCount >= 4) notes.push('⚠️ «' + topFiller + '» اتكررت ' + topFillerCount + ' مرات — بقت لازمة مسموعة');
    if (score >= 9) notes.push('✅ النص نضيف — الحشو في حدوده الطبيعية');
    var planText = cleanedLines.filter(Boolean).join('\n');
    if (planText) notes.push('🔧 النص من غير الحشو اتنسخ');
    return { ok: true, score: score, words: words, fillerCount: fillerCount, fillerPer100: fillerPer100, topFiller: topFiller, topFillerCount: topFillerCount, sentencesWithFiller: sentencesWithFiller, planText: planText, notes: notes };
  };

  // 621) شلال الطلبات: طلب بيستنى نهاية اللي قبله وهو مش محتاجه = وقت ضايع على الفاضي
  L.requestWaterfallPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل طلب — الطلب | البدء ms | المدة ms: الصورة | 0 | 120'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var start = num(p[1]), dur = num(p[2]);
      if (start === null || dur === null || start < 0 || dur < 0) return;
      rows.push({ name: p[0], start: start, dur: dur, end: start + dur });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج طلب مفهوم على الأقل — الصورة | 0 | 120'] };
    var totalMs = Math.max.apply(null, rows.map(function (r) { return r.end; }));
    var minStart = Math.min.apply(null, rows.map(function (r) { return r.start; }));
    var parallelPairs = [];
    rows.forEach(function (r) {
      var blocker = null;
      rows.forEach(function (o) { if (o !== r && Math.abs(r.start - o.end) <= 1 && !blocker) blocker = o; });
      if (blocker) parallelPairs.push({ req: r, blocker: blocker });
    });
    var parallelizable = parallelPairs.length;
    var sorted = rows.slice().sort(function (a, b) { return a.start - b.start; });
    var merged = [], gaps = [];
    sorted.forEach(function (r) {
      if (!merged.length || r.start > merged[merged.length - 1].end) merged.push({ start: r.start, end: r.end });
      else if (r.end > merged[merged.length - 1].end) merged[merged.length - 1].end = r.end;
    });
    for (var i = 1; i < merged.length; i++) {
      var g = merged[i].start - merged[i - 1].end;
      if (g > 0) gaps.push({ from: merged[i - 1].end, to: merged[i].start, ms: g });
    }
    var gapMs = gaps.reduce(function (s, x) { return s + x.ms; }, 0);
    var gapCount = gaps.length;
    var score = clamp10(10 - (parallelizable >= 3 ? 2 : parallelizable >= 1 ? 1 : 0) - (gapMs > 200 ? 2 : gapMs > 50 ? 1 : 0));
    var notes = ['طلبات: ' + rows.length + ' — زمن كلي: ' + totalMs + 'ms — قابلة للتوازي: ' + parallelizable + ' — فجوات خاملة: ' + gapMs + 'ms (' + gapCount + ' فجوة)'];
    if (parallelizable >= 3) notes.push('🚨 ' + parallelizable + ' طلبات واقفة في طابور — لو مستقلة، شغّلها بالتوازي ووفّر الوقت');
    else if (parallelizable) notes.push('⚠️ ' + parallelizable + ' طلب بيبدأ مع نهاية غيره بالظبط — اتأكد إنه محتاج النتيجة فعلاً');
    if (gapMs > 200) notes.push('🚨 فجوات خاملة ' + gapMs + 'ms — الشبكة واقفة والصفحة مستنية');
    else if (gapMs > 50) notes.push('⚠️ فجوات خاملة ' + gapMs + 'ms — فيه وقت ضايع بين الطلبات');
    if (score >= 9) notes.push('✅ الشلال مضغوط — مفيش انتظار على الفاضي');
    notes.push('🔧 خطة التوازي اتنسخت');
    var planLines = parallelPairs.map(function (pp) { return 'ابدأ ' + pp.req.name + ' مع بداية ' + pp.blocker.name + ' (بدل ما يستنى نهايته عند ' + pp.blocker.end + 'ms)'; });
    gaps.forEach(function (g) { planLines.push('فجوة خاملة ' + g.ms + 'ms من ' + g.from + ' إلى ' + g.to + ' — ابدأ طلب بدري يملاها'); });
    if (!planLines.length) planLines.push('الشلال متوازي أصلاً ✓ — الزمن الكلي ' + totalMs + 'ms من ' + minStart + 'ms');
    var planText = planLines.join('\n');
    return { ok: true, score: score, requests: rows.length, totalMs: totalMs, parallelizable: parallelizable, gapMs: gapMs, gapCount: gapCount, planText: planText, notes: notes };
  };

  // 622) بنية العناوين: قفزة من h2 لـ h4 بتكسر خريطة الصفحة لقارئات الشاشة ومحركات البحث
  L.headingStructureAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML فيه عناوين h1-h6 — المدقق بيقيس القفزات والفراغات'] };
    var headings = [];
    var re = /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, m;
    while ((m = re.exec(src)) !== null) {
      var txt = m[2].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
      headings.push({ level: parseInt(m[1], 10), text: txt });
    }
    if (!headings.length) return { ok: false, notes: ['مفيش عناوين h1-h6 في النص — الصق جزء فيه عناوين'] };
    var h1Count = headings.filter(function (h) { return h.level === 1; }).length;
    var skips = 0;
    for (var i = 1; i < headings.length; i++) { if (headings[i].level - headings[i - 1].level > 1) skips++; }
    var emptyHeadings = headings.filter(function (h) { return !h.text; }).length;
    var firstNotH1 = headings[0].level !== 1;
    var score = clamp10(10 - (h1Count !== 1 ? 2 : 0) - Math.min(skips * 2, 4) - Math.min(emptyHeadings * 2, 4) - (firstNotH1 ? 1 : 0));
    var notes = ['عناوين: ' + headings.length + ' — h1: ' + h1Count + ' — قفزات مستوى: ' + skips + ' — عناوين فاضية: ' + emptyHeadings];
    if (h1Count !== 1) notes.push('🚨 عدد h1 = ' + h1Count + ' — الصفحة محتاجة h1 واحد بس للعنوان الرئيسي');
    if (skips) notes.push('🚨 ' + skips + ' قفزة مستوى (زي h2 بعدها h4) — المستويات لازم تمشي بالترتيب');
    if (emptyHeadings) notes.push('🚨 ' + emptyHeadings + ' عنوان فاضي — قارئ الشاشة بيقف عنده من غير فايدة');
    if (firstNotH1) notes.push('⚠️ أول عنوان مش h1 — ابدأ بالعنوان الرئيسي');
    if (score >= 9) notes.push('✅ بنية العناوين سليمة — خريطة الصفحة واضحة');
    notes.push('🔧 المخطط المصحح اتنسخ');
    var prev = 0;
    var planText = headings.map(function (h, idx) {
      var lv = idx === 0 ? 1 : Math.min(h.level, prev + 1);
      prev = lv;
      return 'H' + lv + ': ' + (h.text || '(بدون نص)');
    }).join('\n');
    return { ok: true, score: score, headings: headings.length, h1Count: h1Count, skips: skips, emptyHeadings: emptyHeadings, firstNotH1: firstNotH1, planText: planText, notes: notes };
  };

  // 623) تنوع الأماكن: خمس مشاهد في نفس الأوضة بيخلوا الفيديو يبان مصوّر في مكان واحد
  L.locationVarietyAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | المكان: مشهد 1 | أوضة النوم'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0] || !p[1]) return;
      scenes.push({ scene: p[0], place: p[1] });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — مشهد 1 | أوضة النوم'] };
    var counts = {};
    scenes.forEach(function (s) { counts[s.place] = (counts[s.place] || 0) + 1; });
    var distinct = Object.keys(counts).length;
    var dominantCount = Math.max.apply(null, Object.keys(counts).map(function (k) { return counts[k]; }));
    var dominantPct = Math.round(dominantCount / scenes.length * 100);
    var maxRun = 1, runStart = 0, suggestions = [];
    for (var i = 1; i <= scenes.length; i++) {
      if (i === scenes.length || scenes[i].place !== scenes[runStart].place) {
        var runLen = i - runStart;
        if (runLen > maxRun) maxRun = runLen;
        if (runLen >= 3) {
          for (var j = runStart + 2; j < i; j++) suggestions.push('مشهد ' + scenes[j].scene + ': انقل لزاوية/مكان فرعي مختلف (تتابع «' + scenes[j].place + '»)');
        }
        runStart = i;
      }
    }
    var singleLocation = distinct === 1 && scenes.length >= 4;
    var score = clamp10(10 - (singleLocation ? 3 : 0) - (maxRun >= 4 ? 2 : maxRun === 3 ? 1 : 0) - (dominantPct > 70 && scenes.length >= 5 ? 1 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — أماكن مميزة: ' + distinct + ' — المكان الغالب: ' + dominantPct + '% — أطول تتابع: ' + maxRun];
    if (singleLocation) notes.push('🚨 كل المشاهد في مكان واحد — الفيديو هيبان متصوّر في أوضة واحدة');
    if (maxRun >= 4) notes.push('🚨 ' + maxRun + ' مشاهد ورا بعض في نفس المكان — المشاهد هيفقد الإحساس بالحركة');
    else if (maxRun === 3) notes.push('⚠️ 3 مشاهد ورا بعض في نفس المكان — كسّر التتابع بزاوية أو مكان فرعي');
    if (dominantPct > 70 && scenes.length >= 5) notes.push('⚠️ مكان واحد واخد ' + dominantPct + '% من المشاهد — وزّع الأحداث');
    if (score >= 9) notes.push('✅ الأماكن متنوعة — الإيقاع البصري حي');
    notes.push('🔧 اقتراحات التنويع اتنسخت');
    var planText = suggestions.length ? suggestions.join('\n') : Object.keys(counts).map(function (k) { return k + ': ' + counts[k] + ' مشهد'; }).join('\n');
    return { ok: true, score: score, scenes: scenes.length, distinct: distinct, dominantPct: dominantPct, maxRun: maxRun, singleLocation: singleLocation, planText: planText, notes: notes };
  };

  // 624) السطر قبل الأخير: هو اللي بيشد المشاهد للسؤال الأخير، لو ضعيف النهاية بتقع
  var TENSION = ['فجأة', 'لكن', 'إلا', 'لازم', 'دلوقتي', 'خطر', 'سر', 'مين', 'ليه', 'إزاي', 'ازاي'];
  L.penultimateLineAudit = function (text) {
    var ls = lines(text);
    if (ls.length < 2) return { ok: false, notes: ['محتاج سطرين على الأقل — المدقق بيقيس السطر قبل الأخير والأخير'] };
    var penult = ls[ls.length - 2], last = ls[ls.length - 1];
    var penultTokens = penult.split(/\s+/).filter(Boolean);
    var penultWords = penultTokens.length;
    var penultTension = 0;
    penultTokens.forEach(function (tk) { if (TENSION.indexOf(cleanToken(tk)) >= 0) penultTension++; });
    var joined = penultTokens.map(cleanToken).join(' ');
    penultTension += (joined.split('قبل ما').length - 1);
    var lastHasQuestion = last.indexOf('؟') >= 0 || last.indexOf('?') >= 0;
    var lastHasLoop = ['نفس', 'من الأول', 'تاني', 'يرجع'].some(function (w) { return last.indexOf(w) >= 0; });
    var penultTooLong = penultWords > 20;
    var penultTooShort = penultWords < 3;
    var score = clamp10(10 - (penultTension === 0 ? 2 : 0) - (penultTooLong ? 1 : 0) - (penultTooShort ? 1 : 0) - (!lastHasQuestion && !lastHasLoop ? 2 : 0));
    var notes = ['سطور: ' + ls.length + ' — كلمات السطر قبل الأخير: ' + penultWords + ' — كلمات توتر: ' + penultTension + ' — الأخير سؤال: ' + (lastHasQuestion ? 'أيوه' : 'لا') + ' — الأخير لوب: ' + (lastHasLoop ? 'أيوه' : 'لا')];
    if (penultTension === 0) notes.push('🚨 السطر قبل الأخير من غير توتر — المشاهد مش هيستنى النهاية');
    if (penultTooLong) notes.push('⚠️ السطر قبل الأخير فوق 20 كلمة — اختصره، التوتر بيضيع في الطول');
    if (penultTooShort) notes.push('⚠️ السطر قبل الأخير قصير أوي (أقل من 3 كلمات) — مفيش مساحة لبناء التوتر');
    if (!lastHasQuestion && !lastHasLoop) notes.push('🚨 السطر الأخير لا سؤال ولا لوب — النهاية مقفولة ومفيش سبب للتعليق أو الإعادة');
    if (score >= 9) notes.push('✅ السطر قبل الأخير شادد والأخير فاتح سؤال أو لوب');
    notes.push('🔧 السطر المقترح اتنسخ');
    var planLines = ['سطر قبل أخير مقترح: ' + penult + ' — لكن [أضف توتر]'];
    if (!lastHasQuestion) planLines.push('سطر أخير مقترح: ' + last + '؟');
    else planLines.push('السطر الأخير كويس: ' + last);
    var planText = planLines.join('\n');
    return { ok: true, score: score, lines: ls.length, penultWords: penultWords, penultTension: penultTension, lastHasQuestion: lastHasQuestion, lastHasLoop: lastHasLoop, penultTooLong: penultTooLong, penultTooShort: penultTooShort, planText: planText, notes: notes };
  };

  // 625) عناوين SVG: أيقونة بلا title أو aria-label صامتة تماماً لقارئ الشاشة
  L.liveSvgScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على عناصر SVG الحية في الصفحة'] };
    if (!samples.length) return { ok: false, notes: ['مفيش SVG في الصفحة'] };
    var bad = samples.filter(function (s) { return !s.decorative && !s.hasTitle && !s.hasAria; });
    var unnamed = bad.length;
    var score = clamp10(10 - Math.min(unnamed * 2, 6));
    var notes = ['SVG: ' + samples.length + ' — بلا اسم: ' + unnamed];
    bad.slice(0, 6).forEach(function (s) { notes.push('🚨 ' + s.id + ': بلا title ولا aria-label — قارئ الشاشة مش شايفه'); });
    if (score >= 9) notes.push('✅ كل SVG المعلوماتي مسمى — الزخرفي معفي بـ aria-hidden');
    notes.push('🔧 قائمة إصلاح SVG اتنسخت');
    var planText = bad.length ? bad.map(function (s) { return s.id + ': ضيف <title> داخل الـ SVG أو aria-label'; }).join('\n') : 'كل الـ SVG مسماة ✓';
    return { ok: true, score: score, total: samples.length, unnamed: unnamed, planText: planText, notes: notes };
  };

  // 626) أكواد IBAN: رقم واحد غلط بيخلي التحويل يرتد، والبصمة mod-97 بتكشف الغلط قبل الإرسال
  function ibanMod97Ok(s) {
    var rearranged = s.slice(4) + s.slice(0, 4), rem = 0;
    for (var i = 0; i < rearranged.length; i++) {
      var ch = rearranged.charAt(i);
      if (ch >= '0' && ch <= '9') rem = (rem * 10 + (ch.charCodeAt(0) - 48)) % 97;
      else rem = (rem * 100 + (ch.charCodeAt(0) - 55)) % 97;
    }
    return rem === 1;
  }
  L.ibanAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل IBAN — مثال: GB29NWBK60161331926819'] };
    var tokens = src.split(/[\n,;،]+/).map(function (x) { return x.replace(/\s+/g, '').toUpperCase(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج IBAN واحد على الأقل — GB29NWBK60161331926819'] };
    var valid = 0, badChecksum = 0, dupes = 0, seen = {}, validList = [], bad = [];
    tokens.forEach(function (tk) {
      if (seen[tk]) { dupes++; bad.push('«' + tk + '»: مكرر'); }
      seen[tk] = true;
      var shapeOk = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(tk) && tk.length >= 15 && tk.length <= 34;
      if (!shapeOk) { bad.push('«' + tk + '»: صيغة غلط — كود دولة + رقمان + 11-30 حرف/رقم'); return; }
      if (!ibanMod97Ok(tk)) { badChecksum++; bad.push('«' + tk + '»: بصمة mod-97 غلط — فيه رقم أو حرف متبدل'); return; }
      valid++;
      if (validList.indexOf(tk) < 0) validList.push(tk);
    });
    var invalid = tokens.length - valid;
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(dupes, 2));
    var notes = ['أكواد: ' + tokens.length + ' — صالحة: ' + valid + ' — غير صالحة: ' + invalid + ' — بصمة غلط: ' + badChecksum + ' — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ الأكواد سليمة — البصمة عدّت والتحويل مش هيرتد بسبب الصيغة');
    var planText = validList.map(function (tk) { return tk.replace(/(.{4})/g, '$1 ').trim(); }).join('\n');
    if (planText) notes.push('🔧 الأكواد الصالحة بمجموعات أربعة اتنسخت');
    return { ok: true, score: score, total: tokens.length, valid: valid, invalid: invalid, badChecksum: badChecksum, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta114panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 620–626'); h.style.flex = '1';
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

  tool('620) مدقق الكلمات المحشوة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nيعني البطل دخل البيت بصراحة وشاف النور'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الكلمات المحشوة'); var o = out(s);
    b.onclick = function () { var r = L.fillerWordsAudit(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'النص من غير الحشو اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('621) مخطط شلال الطلبات (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل طلب — الطلب | البدء ms | المدة ms:\nالصورة | 0 | 120\nالخط | 120 | 80'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب شلال الطلبات'); var o = out(s);
    b.onclick = function () { var r = L.requestWaterfallPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التوازي اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('622) مدقق بنية العناوين (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق HTML فيه عناوين:\n<h1>العنوان</h1><h3>قسم</h3>'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق بنية العناوين'); var o = out(s);
    b.onclick = function () { var r = L.headingStructureAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المخطط المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('623) مدقق تنوع أماكن المشاهد (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | المكان:\nمشهد 1 | أوضة النوم\nمشهد 2 | الشارع'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق تنوع الأماكن'); var o = out(s);
    b.onclick = function () { var r = L.locationVarietyAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'اقتراحات التنويع اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('624) مدقق قوة السطر قبل الأخير (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل سطر سكربت:\nالبطل دخل البيت\nفجأة سمع صوت ورا الباب\nمين اللي ورا الباب؟'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق السطر قبل الأخير'); var o = out(s);
    b.onclick = function () { var r = L.penultimateLineAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'السطر المقترح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('625) فحص عناوين SVG على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص عناوين SVG'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var svgs = document.querySelectorAll('svg');
      for (var i = 0; i < svgs.length; i++) {
        var e = svgs[i];
        if (wrap.contains(e)) continue;
        samples.push({
          id: e.id || ('svg-' + (i + 1)),
          hasTitle: !!e.querySelector('title'),
          hasAria: !!e.getAttribute('aria-label') || !!e.getAttribute('aria-labelledby'),
          decorative: e.getAttribute('aria-hidden') === 'true'
        });
      }
      var r = L.liveSvgScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح SVG اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('626) مدقق أكواد IBAN (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل IBAN:\nGB29NWBK60161331926819'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق IBAN'); var o = out(s);
    b.onclick = function () { var r = L.ibanAudit(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'الأكواد الصالحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta114drawerSec')) return;
    var sec = el('div'); sec.id = 'ta114drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 620–626');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta114drawerSec')) clearInterval(iv); }, 500);
})();
