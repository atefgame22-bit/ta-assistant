// ta-pro82-v1 — hourly 2026-12-17 10:26 Cairo: items 396-402
// 396 question coverage audit (quality: مدقق تغطية أسئلة السؤال),
// 397 web-font loading planner (speed: مخطط تحميل خطوط الويب),
// 398 title/meta audit (browsing: مدقق عناوين ووصف الصفحات),
// 399 story arc order audit (production: مدقق قوس ترتيب المشاهد),
// 400 SRT subtitle timing audit (production: مدقق تزامن ترجمة SRT),
// 401 fixed-element coverage scan (interface: فحص حجب العناصر الثابتة),
// 402 hex contrast pairs (tools: مدقق تباين أزواج الألوان).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro82-v1';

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

  // 396) تغطية الأسئلة: سؤال فرعي ما اتجاوبش بيبان كإجابة ناقصة مهما طالت
  var QSTOP = ['ما', 'ماذا', 'كيف', 'لماذا', 'متى', 'اين', 'هل', 'من', 'في', 'على', 'الى', 'عن', 'ان', 'أن', 'هو', 'هي', 'و', 'او', 'ثم', 'مع', 'بعد', 'قبل', 'عند', 'لدى', 'بين', 'غير', 'كل', 'اي', 'أي', 'هذا', 'هذه', 'ذلك', 'تلك', 'يكون', 'تكون', 'كان', 'كانت', 'the', 'a', 'an', 'is', 'are', 'what', 'how', 'why', 'when', 'where', 'which', 'and', 'or', 'of', 'to', 'in', 'on', 'for'];
  function canon(w) { return w.length > 4 && w.indexOf('ال') === 0 ? w.slice(2) : w; }
  function keyTokens(s) {
    var seen = {}, out = [];
    tokens(s).forEach(function (w) {
      var c = canon(w);
      if (c.length < 3 || QSTOP.indexOf(w) !== -1 || QSTOP.indexOf(c) !== -1 || seen[c]) return;
      seen[c] = true; out.push(c);
    });
    return out;
  }
  L.questionCoverage = function (text) {
    var raw = String(text || '');
    var parts = raw.split(/\r?\n\s*-{3,}\s*\r?\n/);
    if (parts.length < 2) return { ok: false, notes: ['افصل بين الأسئلة والإجابة بسطر فيه --- لوحده: الأسئلة فوق (سؤال في كل سطر) والإجابة تحت'] };
    var qs = lines(parts[0]).map(function (q) { return q.replace(/^\d+\s*[.)\-:]\s*/, ''); });
    var answer = parts.slice(1).join('\n');
    if (!qs.length) return { ok: false, notes: ['ما لقيتش أسئلة فوق الفاصل — سؤال في كل سطر'] };
    if (!answer.trim()) return { ok: false, notes: ['الإجابة تحت الفاصل فاضية'] };
    var aToks = {};
    tokens(answer).forEach(function (w) { aToks[canon(w)] = true; });
    var uncovered = [], weak = [], coveredCount = 0;
    qs.forEach(function (q, i) {
      var keys = keyTokens(q);
      if (!keys.length) { coveredCount++; return; }
      var hit = keys.filter(function (w) { return aToks[w]; }).length;
      var ratio = hit / keys.length;
      if (ratio >= 0.5) coveredCount++;
      else if (ratio > 0) weak.push({ n: i + 1, ratio: r2(ratio), missing: keys.filter(function (w) { return !aToks[w]; }) });
      else uncovered.push(i + 1);
    });
    var coveragePct = r1(coveredCount / qs.length * 100);
    var score = clamp10(10 - uncovered.length * 3 - weak.length * 1.5);
    var notes = ['أسئلة: ' + qs.length + ' — اتغطت: ' + coveredCount + ' (' + coveragePct + '%) — ضعيفة التغطية: ' + weak.length + ' — بلا تغطية: ' + uncovered.length];
    uncovered.forEach(function (n) { notes.push('❌ السؤال ' + n + ' مالوش أي أثر في الإجابة — جاوبه صراحة أو امسحه من السؤال'); });
    weak.forEach(function (w) { notes.push('⚠️ السؤال ' + w.n + ' متغطي جزئيًا (' + Math.round(w.ratio * 100) + '%) — كلماته الغايبة: ' + w.missing.slice(0, 6).join('، ')); });
    if (!uncovered.length && !weak.length) notes.push('✅ كل سؤال فرعي له إجابة ظاهرة في النص');
    return { ok: true, score: score, questions: qs.length, covered: coveredCount, coveragePct: coveragePct, uncovered: uncovered, weak: weak.length, notes: notes };
  };

  // 397) خطوط الويب: وزن كل خط بيتحمل قبل أول حرف يترسم
  L.fontPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الخطوط — سطر لكل خط بصيغة: الاسم | KB | عدد الأوزان | النطاق (عربي/لاتيني/الكل) | استخدام أول شاشة %'] };
    var fonts = [], totalKB = 0, preloadKB = 0, subsetSavedKB = 0, manyWeights = [], heavyFonts = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 5) return;
      var kb = num(p[1]), weights = num(p[2]), use = num(p[4]);
      if (kb === null || kb < 0 || weights === null || weights < 1 || use === null || use < 0 || use > 100) return;
      var scope = normAr(p[3]);
      var preload = use >= 50;
      var subsetRatio = scope.indexOf('الكل') !== -1 || scope.indexOf('all') !== -1 ? 0.45 : 0.25;
      var saved = Math.round(kb * subsetRatio);
      fonts.push({ name: p[0], kb: kb, weights: weights, scope: p[3], use: use, preload: preload, savedKB: saved });
      totalKB += kb;
      if (preload) preloadKB += kb;
      subsetSavedKB += saved;
      if (weights > 4) manyWeights.push(p[0]);
      if (kb > 300) heavyFonts.push(p[0]);
    });
    if (!fonts.length) return { ok: false, notes: ['ما لقيتش خطوط مفهومة — الصيغة: الاسم | KB | أوزان | نطاق | %'] };
    var afterKB = totalKB - subsetSavedKB;
    var savedSecs = r2(subsetSavedKB * 8 / 10000);
    var css = fonts.map(function (f) {
      var lines2 = ['/* ' + f.name + ' — ' + Math.round(f.kb) + ' KB، ' + Math.round(f.weights) + ' أوزان، نطاق: ' + f.scope + ' */',
        '@font-face { font-family: "' + f.name + '"; font-display: swap; }'];
      if (f.preload) lines2.push('<link rel="preload" href="/fonts/' + f.name.replace(/\s+/g, '-').toLowerCase() + '.woff2" as="font" type="font/woff2" crossorigin>');
      return lines2.join('\n');
    }).join('\n');
    var score = clamp10(10 - manyWeights.length * 2 - heavyFonts.length * 2 - (preloadKB > 400 ? 2 : 0) - (fonts.length > 3 ? 1 : 0));
    var notes = ['خطوط: ' + fonts.length + ' — الوزن الكلي: ' + Math.round(totalKB) + ' KB — Preload لأول شاشة: ' + Math.round(preloadKB) + ' KB'];
    if (subsetSavedKB) notes.push('⚡ تقطيع النطاق (subset) يوفّر نحو ' + subsetSavedKB + ' KB (' + savedSecs + ' ثانية على 10 Mbps) — الوزن بعد التقطيع نحو ' + Math.round(afterKB) + ' KB (تقدير، مش قياس شبكة)');
    if (manyWeights.length) notes.push('⚠️ خطوط بأكتر من 4 أوزان: ' + manyWeights.join('، ') + ' — كل وزن ملف لوحده، خلّي المستخدم فعليًا بس');
    if (heavyFonts.length) notes.push('⚠️ خطوط فوق 300 KB: ' + heavyFonts.join('، ') + ' — حوّلها woff2 وقطّعها قبل أي حاجة');
    if (preloadKB > 400) notes.push('ℹ️ Preload فوق 400 KB بيتنافس مع محتوى أول شاشة — قلّله للخط الأساسي بس');
    if (fonts.length > 3) notes.push('ℹ️ أكتر من 3 عائلات خطوط — الهوية بتتشتت والوزن بيزيد');
    notes.push('🔧 مقتطف CSS ووسوم Preload اتنسخ — font-display: swap بيمنع النص المخفي أثناء التحميل');
    if (score >= 9) notes.push('✅ خطة الخطوط خفيفة — طبّقها وقارن زمن أول رسم نص قبل وبعد');
    return { ok: true, score: score, fonts: fonts.length, totalKB: Math.round(totalKB), preloadKB: Math.round(preloadKB), subsetSavedKB: subsetSavedKB, savedSecs: savedSecs, manyWeights: manyWeights.length, heavyFonts: heavyFonts.length, cssText: css, notes: notes };
  };

  // 398) عنوان ووصف الصفحة: اللي بيظهر في نتيجة البحث قبل ما حد يدوس
  L.metaAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الصفحات — سطر لكل صفحة بصيغة: العنوان | الوصف'] };
    var pages = [], dupTitles = 0, seen = {}, badTitle = [], badDesc = [], stuffed = [], missingDesc = [];
    ls.forEach(function (ln, i) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      var title = p[0] || '', desc = p[1] || '';
      var key = normAr(title);
      if (key && seen[key]) dupTitles++; if (key) seen[key] = true;
      if (title.length < 30 || title.length > 60) badTitle.push(i + 1);
      if (!desc) missingDesc.push(i + 1);
      else if (desc.length < 120 || desc.length > 160) badDesc.push(i + 1);
      var counts = {};
      tokens(title + ' ' + desc).forEach(function (w) { if (w.length >= 3 && QSTOP.indexOf(w) === -1) counts[w] = (counts[w] || 0) + 1; });
      var maxRep = 0;
      Object.keys(counts).forEach(function (w) { if (counts[w] > maxRep) maxRep = counts[w]; });
      if (maxRep >= 4) stuffed.push(i + 1);
      pages.push({ n: i + 1, title: title, titleLen: title.length, descLen: desc.length });
    });
    var score = clamp10(10 - badTitle.length * 1.5 - badDesc.length - missingDesc.length * 2 - dupTitles * 2 - stuffed.length * 2);
    var notes = ['صفحات: ' + pages.length + ' — عناوين بره 30–60 حرف: ' + badTitle.length + ' — أوصاف بره 120–160: ' + badDesc.length + ' — بلا وصف: ' + missingDesc.length + ' — عناوين مكررة: ' + dupTitles];
    badTitle.forEach(function (n) { var pg = pages[n - 1]; notes.push('⚠️ صفحة ' + n + ': عنوان ' + pg.titleLen + ' حرف (' + (pg.titleLen < 30 ? 'قصير، ضيّع فرصة كلمات مفتاحية' : 'طويل، هيتقطع في نتائج البحث') + ')'); });
    missingDesc.forEach(function (n) { notes.push('❌ صفحة ' + n + ' بلا وصف — محرك البحث هيخترع وصفًا من الصفحة بنفسه'); });
    badDesc.forEach(function (n) { var pg = pages[n - 1]; notes.push('ℹ️ صفحة ' + n + ': وصف ' + pg.descLen + ' حرف (' + (pg.descLen < 120 ? 'قصير' : 'طويل وهيتقطع') + ')'); });
    stuffed.forEach(function (n) { notes.push('⚠️ صفحة ' + n + ': كلمة مفتاحية مكررة 4 مرات أو أكتر في العنوان والوصف — ده حشو بيضعف الثقة'); });
    if (dupTitles) notes.push('⚠️ ' + dupTitles + ' عنوان مكرر — كل صفحة تستحق عنوانًا يميّزها');
    if (score >= 9) notes.push('✅ العناوين والأوصاف في النطاق المثالي للعرض في البحث');
    return { ok: true, score: score, pages: pages.length, badTitle: badTitle, badDesc: badDesc, missingDesc: missingDesc, dupTitles: dupTitles, stuffed: stuffed, notes: notes };
  };

  // 399) قوس القصة: ذروة بدري أوي أو متأخرة أوي بتقتل الاحتفاظ
  var ARC_TYPES = { 'هوك': 'hook', 'افتتاح': 'hook', 'hook': 'hook', 'بناء': 'build', 'تصعيد': 'build', 'build': 'build', 'ذروه': 'peak', 'ذروة': 'peak', 'peak': 'peak', 'نهايه': 'end', 'نهاية': 'end', 'حل': 'end', 'end': 'end', 'خاتمه': 'end' };
  L.arcAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق المشاهد — سطر لكل مشهد بصيغة: المشهد | النوع (هوك/بناء/ذروة/نهاية) | الثواني'] };
    var scenes = [], total = 0;
    ls.forEach(function (ln, i) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3) return;
      var secs = num(p[2]);
      if (secs === null || secs <= 0) return;
      var type = ARC_TYPES[normAr(p[1])] || ARC_TYPES[p[1].toLowerCase()] || 'build';
      scenes.push({ n: i + 1, label: p[0], type: type, secs: secs, start: total });
      total += secs;
    });
    if (scenes.length < 3) return { ok: false, notes: ['محتاج 3 مشاهد على الأقل بصيغة: المشهد | النوع | الثواني'] };
    var issues = [];
    var first = scenes[0];
    if (first.type !== 'hook') issues.push({ kind: 'nohook', msg: 'أول مشهد مش هوك — أول 3 ثواني لازم تكون الحادثة نفسها' });
    if (first.secs > 5) issues.push({ kind: 'longhook', msg: 'الهوك ' + r1(first.secs) + ' ثوانٍ — الوعد لازم يوصل في 3 ثواني، قصّره' });
    var peaks = scenes.filter(function (s) { return s.type === 'peak'; });
    var peakPos = null;
    if (!peaks.length) issues.push({ kind: 'nopeak', msg: 'مفيش مشهد ذروة معلّم — القصة بلا لحظة انقلاب' });
    else {
      peakPos = r1((peaks[0].start + peaks[0].secs / 2) / total * 100);
      if (peakPos < 50) issues.push({ kind: 'earlypeak', msg: 'الذروة عند ' + peakPos + '% من الزمن — بدري أوي، بعدها الاحتفاظ بينهار' });
      else if (peakPos > 92) issues.push({ kind: 'latepeak', msg: 'الذروة عند ' + peakPos + '% — متأخرة أوي، المشاهد هيخرج قبلها' });
    }
    var last = scenes[scenes.length - 1];
    if (last.type !== 'end') issues.push({ kind: 'noend', msg: 'آخر مشهد مش نهاية/حل — القصة بتتقطع من غير قفلة أو سؤال حلقة' });
    var longScenes = scenes.filter(function (s) { return s.secs > 15; });
    longScenes.forEach(function (s) { issues.push({ kind: 'longscene', msg: '«' + s.label + '» ' + r1(s.secs) + ' ثانية — مقطع فوق 15 ثانية من غير قص داخلي معلّم بيوقع الإيقاع، قسّمه لمقاطع أقصر' }); });
    var inTarget = total >= 40 && total <= 62;
    if (!inTarget) issues.push({ kind: 'duration', msg: 'المدة الكلية ' + r1(total) + ' ثانية — بره نطاق الشورت المستهدف 40–62' });
    var score = clamp10(10 - issues.length * 2);
    var notes = ['مشاهد: ' + scenes.length + ' — مدة كلية: ' + r1(total) + ' ثانية' + (peakPos != null ? ' — الذروة عند ' + peakPos + '%' : '') + ' — مشاكل: ' + issues.length];
    issues.forEach(function (it) { notes.push('⚠️ ' + it.msg); });
    if (!issues.length) notes.push('✅ القوس سليم: هوك سريع، ذروة في مكانها، ونهاية مقفولة في مدة الشورت');
    return { ok: true, score: score, scenes: scenes.length, total: r1(total), peakPos: peakPos, issues: issues.length, longScenes: longScenes.length, notes: notes };
  };

  // 400) ترجمة SRT: تداخل أو فجوة أو سطر سريع بيبوظ قراءة المشاهد
  function srtTime(s) {
    var m = digits(s).match(/(\d+):(\d{2}):(\d{2})[,.](\d{3})/);
    if (!m) return null;
    return (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4]) / 1000;
  }
  L.srtAudit = function (text) {
    var raw = String(text || '').trim();
    if (!raw) return { ok: false, notes: ['الصق نص SRT كامل عشان تزامنه يتفحص'] };
    var blocks = raw.split(/\r?\n\s*\r?\n/);
    var cues = [], malformed = 0;
    blocks.forEach(function (b) {
      var bl = b.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (!bl.length) return;
      var ti = -1;
      for (var i = 0; i < bl.length; i++) { if (bl[i].indexOf('-->') !== -1) { ti = i; break; } }
      if (ti === -1) { malformed++; return; }
      var seg = bl[ti].split('-->');
      var start = srtTime(seg[0]), end = srtTime(seg[1] || '');
      if (start === null || end === null) { malformed++; return; }
      var txt = bl.slice(ti + 1).join(' ');
      cues.push({ n: cues.length + 1, start: start, end: end, dur: end - start, text: txt, lines: bl.slice(ti + 1) });
    });
    if (!cues.length) return { ok: false, notes: ['ما لقيتش مقاطع SRT مفهومة — الصيغة: رقم، سطر توقيت فيه -->، ثم النص'] };
    var overlaps = [], gaps = [], tooShort = [], tooLong = [], fastCps = [], longLines = [], emptyCues = [];
    cues.forEach(function (c, i) {
      if (c.dur <= 0) tooShort.push(c.n);
      else if (c.dur < 0.8) tooShort.push(c.n);
      if (c.dur > 7) tooLong.push(c.n);
      if (!c.text.trim()) emptyCues.push(c.n);
      else if (c.dur > 0 && c.text.length / c.dur > 21) fastCps.push(c.n);
      if (c.lines.some(function (l) { return l.length > 42; })) longLines.push(c.n);
      if (i > 0) {
        var prev = cues[i - 1];
        if (c.start < prev.end) overlaps.push(c.n);
        else if (c.start - prev.end > 2) gaps.push({ n: c.n, gap: r1(c.start - prev.end) });
      }
    });
    var totalDur = r1(cues[cues.length - 1].end - cues[0].start);
    var score = clamp10(10 - overlaps.length * 3 - tooShort.length * 2 - fastCps.length - longLines.length - tooLong.length - malformed * 2 - emptyCues.length * 2 - gaps.length * 0.5);
    var notes = ['مقاطع: ' + cues.length + ' — مدى زمني: ' + totalDur + ' ثانية — تداخلات: ' + overlaps.length + ' — فجوات فوق ثانيتين: ' + gaps.length];
    if (malformed) notes.push('❌ ' + malformed + ' كتلة مش مفهومة الصيغة — راجع أرقام المقاطع وأسطر التوقيت');
    overlaps.slice(0, 6).forEach(function (n) { notes.push('🚨 المقطع ' + n + ' بيبدأ قبل ما اللي قبله يخلص — الترجمتين هيتخانقوا على الشاشة'); });
    tooShort.slice(0, 6).forEach(function (n) { notes.push('⚠️ المقطع ' + n + ' أقصر من 0.8 ثانية — العين ما تلحقش تقراه'); });
    fastCps.slice(0, 6).forEach(function (n) { notes.push('⚠️ المقطع ' + n + ' أسرع من 21 حرف/ثانية — قسّمه أو طوّل زمنه'); });
    longLines.slice(0, 6).forEach(function (n) { notes.push('ℹ️ المقطع ' + n + ' فيه سطر أطول من 42 حرف — هيتكسر على الموبايل'); });
    tooLong.slice(0, 4).forEach(function (n) { notes.push('ℹ️ المقطع ' + n + ' أطول من 7 ثواني على الشاشة — غالبًا سطرين اتلزقوا'); });
    gaps.slice(0, 4).forEach(function (g) { notes.push('ℹ️ فجوة ' + g.gap + ' ثانية قبل المقطع ' + g.n + ' — تأكد إنها صمت مقصود مش ترجمة ناقصة'); });
    if (emptyCues.length) notes.push('⚠️ مقاطع فاضية النص: ' + emptyCues.join('، '));
    if (score >= 9) notes.push('✅ الترجمة متزامنة ومقروءة على إيقاع الموبايل');
    return { ok: true, score: score, cues: cues.length, totalDur: totalDur, overlaps: overlaps, gaps: gaps.length, tooShort: tooShort, tooLong: tooLong, fastCps: fastCps, longLines: longLines, malformed: malformed, notes: notes };
  };

  // 401) عناصر ثابتة: هيدر وفوتر ثابتين بياكلوا مساحة المحتوى على الموبايل
  L.fixedCover = function (samples, viewportH) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['ما لقيتش عناصر ثابتة أفحصها في الصفحة'] };
    var vh = num(viewportH);
    if (vh === null || vh <= 0) vh = 800;
    var els = samples.filter(function (s) { return s && s.h > 0; });
    if (!els.length) return { ok: true, score: 10, elements: 0, coverPct: 0, notes: ['ما فيش عناصر ثابتة (fixed/sticky) ظاهرة — المحتوى واخد الشاشة كلها', '✅ لا حجب من عناصر ثابتة'] };
    var topCover = 0, bottomCover = 0, tall = [];
    els.forEach(function (s) {
      var edge = s.edge === 'bottom' ? 'bottom' : s.edge === 'top' ? 'top' : (s.y + s.h >= vh - 4 ? 'bottom' : 'top');
      if (edge === 'bottom') bottomCover += s.h; else topCover += s.h;
      if (s.h > 120) tall.push(s.label || 'عنصر ثابت');
    });
    var coverPct = r1((topCover + bottomCover) / vh * 100);
    var score = clamp10(10 - (coverPct > 25 ? 4 : coverPct > 15 ? 2 : 0) - tall.length * 2 - (els.length > 4 ? 1 : 0));
    var notes = ['عناصر ثابتة ظاهرة: ' + els.length + ' — بتحجب من الشاشة: ' + coverPct + '% (فوق ' + Math.round(topCover) + 'px + تحت ' + Math.round(bottomCover) + 'px من ' + Math.round(vh) + 'px)'];
    if (coverPct > 25) notes.push('🚨 أكتر من ربع الشاشة محجوب بعناصر ثابتة — المحتوى بيتنفس بصعوبة، صغّر الهيدر أو اخفيه مع التمرير');
    else if (coverPct > 15) notes.push('⚠️ الحجب فوق 15% — راجع إن كل عنصر ثابت يستاهل مكانه');
    tall.forEach(function (t) { notes.push('⚠️ «' + t + '» أطول من 120px وهو ثابت — ده شريط بياكل المحتوى طول الوقت'); });
    if (els.length > 4) notes.push('ℹ️ أكتر من 4 عناصر ثابتة — الشاشة بقت إطار حوالين المحتوى');
    if (score >= 9) notes.push('✅ العناصر الثابتة خفيفة ومش حاجبة المحتوى');
    return { ok: true, score: score, elements: els.length, coverPct: coverPct, topCover: Math.round(topCover), bottomCover: Math.round(bottomCover), tall: tall, notes: notes };
  };

  // 402) تباين أزواج الألوان: نص على خلفية لازم يعدي WCAG قبل ما يتنشر
  function hexRgb(hex) {
    var m = String(hex || '').trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(m)) m = m.split('').map(function (c) { return c + c; }).join('');
    if (!/^[0-9a-f]{6}$/i.test(m)) return null;
    return [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)];
  }
  function luminance(rgb) {
    var f = rgb.map(function (v) { var s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
    return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
  }
  L.contrastPairs = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الأزواج — سطر لكل زوج بصيغة: الاسم | لون النص #RRGGBB | لون الخلفية #RRGGBB'] };
    var pairs = [], invalid = 0, failAA = [], failLarge = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3) { invalid++; return; }
      var fg = hexRgb(p[1]), bg = hexRgb(p[2]);
      if (!fg || !bg) { invalid++; return; }
      var l1 = luminance(fg), l2 = luminance(bg);
      var ratio = r2((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05));
      var rec = { name: p[0], fg: p[1], bg: p[2], ratio: ratio, aa: ratio >= 4.5, aaLarge: ratio >= 3, aaa: ratio >= 7 };
      pairs.push(rec);
      if (!rec.aaLarge) failLarge.push(rec);
      else if (!rec.aa) failAA.push(rec);
    });
    if (!pairs.length) return { ok: false, notes: ['ما لقيتش أزواج ألوان مفهومة — الصيغة: الاسم | #RRGGBB | #RRGGBB'] };
    var score = clamp10(10 - failLarge.length * 3 - failAA.length * 1.5 - invalid);
    var notes = ['أزواج: ' + pairs.length + ' — بتعدي AA للنص العادي (4.5:1): ' + pairs.filter(function (x) { return x.aa; }).length + ' — AAA (7:1): ' + pairs.filter(function (x) { return x.aaa; }).length];
    pairs.forEach(function (x) {
      if (x.aaa) notes.push('✅ «' + x.name + '» ' + x.ratio + ':1 — ممتاز حتى للنص الصغير');
      else if (x.aa) notes.push('✅ «' + x.name + '» ' + x.ratio + ':1 — بيعدي AA للنص العادي');
      else if (x.aaLarge) notes.push('⚠️ «' + x.name + '» ' + x.ratio + ':1 — للعناوين الكبيرة بس، النص الصغير هيتعب العين');
      else notes.push('❌ «' + x.name + '» ' + x.ratio + ':1 — تحت الحد الأدنى، غمّق النص أو فتّح الخلفية');
    });
    if (invalid) notes.push('ℹ️ ' + invalid + ' سطر بصيغة مش مفهومة اتجاهل');
    return { ok: true, score: score, pairs: pairs.length, ratios: pairs.map(function (x) { return x.ratio; }), failAA: failAA.length, failLarge: failLarge.length, invalid: invalid, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta82panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 396–402'); h.style.flex = '1';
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

  tool('396) مدقق تغطية الأسئلة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الأسئلة فوق (سؤال في كل سطر) ثم سطر --- ثم الإجابة تحت'; t.style.minHeight = '95px';
    var b = el('button', 'ta22btn primary', 'دقق التغطية'); var o = out(s);
    b.onclick = function () { scored(o, L.questionCoverage(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('397) مخطط تحميل خطوط الويب (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل خط — الاسم | KB | أوزان | نطاق | استخدام أول شاشة %:\nCairo | 180 | 3 | عربي | 90\nInter | 120 | 2 | لاتيني | 40'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'ابنِ خطة الخطوط'); var o = out(s);
    b.onclick = function () { var r = L.fontPlan(t.value); scored(o, r); if (r.ok) copy(r.cssText, 'مقتطف الخطوط اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('398) مدقق عناوين ووصف الصفحات (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صفحة — العنوان | الوصف (العنوان 30–60 حرف والوصف 120–160)'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'دقق العناوين'); var o = out(s);
    b.onclick = function () { scored(o, L.metaAudit(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('399) مدقق قوس ترتيب المشاهد (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | النوع (هوك/بناء/ذروة/نهاية) | الثواني:\nالحادثة | هوك | 3\nالتصعيد | بناء | 20\nالانقلاب | ذروة | 10\nالقفلة | نهاية | 8'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق القوس'); var o = out(s);
    b.onclick = function () { scored(o, L.arcAudit(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('400) مدقق تزامن ترجمة SRT (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص SRT كامل — الفحص بيمسك التداخل والفجوات والسرعة الزايدة'; t.style.minHeight = '95px';
    var b = el('button', 'ta22btn primary', 'دقق الترجمة'); var o = out(s);
    b.onclick = function () { scored(o, L.srtAudit(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('401) فحص حجب العناصر الثابتة على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الحجب دلوقتي'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('body *');
      for (var i = 0; i < els.length && samples.length < 40; i++) {
        var e2 = els[i];
        if (wrap.contains(e2)) continue;
        var pos = '';
        try { pos = window.getComputedStyle(e2).position; } catch (err) {}
        if (pos !== 'fixed' && pos !== 'sticky') continue;
        var rect = null;
        try { rect = e2.getBoundingClientRect(); } catch (err2) {}
        if (!rect || rect.height < 8 || rect.width < 40) continue;
        var label = (e2.getAttribute('aria-label') || e2.textContent || e2.tagName).trim().slice(0, 24) || e2.tagName;
        samples.push({ label: label, y: Math.round(rect.top), h: Math.round(rect.height) });
      }
      scored(o, L.fixedCover(samples, window.innerHeight || 800));
    };
    s.appendChild(b);
  });

  tool('402) مدقق تباين أزواج الألوان (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل زوج — الاسم | لون النص | لون الخلفية:\nعنوان ذهبي | #FFC83C | #0A0A14\nنص أساسي | #EEEEEE | #10101F'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'دقق التباين'); var o = out(s);
    b.onclick = function () { scored(o, L.contrastPairs(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta82drawerSec')) return;
    var sec = el('div'); sec.id = 'ta82drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 396–402');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta82drawerSec')) clearInterval(iv); }, 500);
})();
