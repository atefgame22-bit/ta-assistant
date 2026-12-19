// ta-pro113-v1 — hourly 2026-12-19 03:55 Cairo: items 613-619
// 613 sentence length rhythm audit (quality: مدقق إيقاع أطوال الجمل),
// 614 HTML parse time plan (speed: مخطط زمن تحليل HTML),
// 615 external link safety audit (browsing: مدقق روابط خارجية آمنة),
// 616 conflict escalation audit (production: مدقق تصاعد الصراع),
// 617 dialogue vs description balance (production: مدقق توازن الحوار والوصف),
// 618 live select scan (interface: فحص القوائم المنسدلة حي),
// 619 GPS coordinate audit (tools: مدقق إحداثيات GPS).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro113-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function wc(s) { return String(s || '').split(/\s+/).filter(function (w) { return /[0-9A-Za-z\u0600-\u06FF]/.test(w); }).length; }

  // 613) إيقاع أطوال الجمل: جمل بنفس الطول بتنوّم، وثلاث جمل طويلة ورا بعض بتخنق القارئ
  L.sentenceLengthRhythm = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل جملة — المدقق بيقيس تنوع الأطوال والتتابعات الطويلة والقصيرة'] };
    var sentences = [];
    ls.forEach(function (ln) {
      ln.split(/(?<=[.!؟?])\s+/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (s) { sentences.push(s); });
    });
    sentences = sentences.filter(function (s) { return wc(s) > 0; });
    if (sentences.length < 2) return { ok: false, notes: ['محتاج جملتين على الأقل عشان الإيقاع يتقاس'] };
    var counts = sentences.map(wc);
    var n = counts.length;
    var mean = counts.reduce(function (a, b) { return a + b; }, 0) / n;
    var variance = counts.reduce(function (a, c) { return a + (c - mean) * (c - mean); }, 0) / n;
    var std = Math.sqrt(variance);
    var cv = mean > 0 ? Math.round((std / mean) * 100) / 100 : 0;
    var avgWords = r1(mean);
    var monotone = cv < 0.25 && n >= 5;
    function findRuns(pred) {
      var runs = [], start = -1;
      for (var i = 0; i <= counts.length; i++) {
        var hit = i < counts.length && pred(counts[i]);
        if (hit && start < 0) start = i;
        if (!hit && start >= 0) { if (i - start >= 3) runs.push({ from: start + 1, to: i }); start = -1; }
      }
      return runs;
    }
    var longRunList = findRuns(function (c) { return c > 20; });
    var shortRunList = findRuns(function (c) { return c < 4; });
    var longRuns = longRunList.length, shortRuns = shortRunList.length;
    var score = clamp10(10 - (monotone ? 3 : 0) - Math.min(longRuns, 2) - Math.min(shortRuns, 2));
    var notes = ['جمل: ' + n + ' — متوسط الكلمات: ' + avgWords + ' — معامل التنوع: ' + cv + ' — تتابعات طويلة: ' + longRuns + ' — تتابعات قصيرة: ' + shortRuns];
    if (monotone) notes.push('⚠️ الإيقاع ثابت — معامل التنوع تحت 0.25، الجمل بنفس الطول بتنوّم القارئ');
    longRunList.forEach(function (r) { notes.push('🚨 الجمل ' + r.from + '–' + r.to + ' طويلة متصلة فوق 20 كلمة — قسّمها بجمل أقصر'); });
    shortRunList.forEach(function (r) { notes.push('⚠️ الجمل ' + r.from + '–' + r.to + ' قصيرة متصلة تحت 4 كلمات — ادمجها أو نوّع أطوالها'); });
    if (score >= 9) notes.push('✅ الإيقاع متنوع — الجمل بتتنفس');
    notes.push('🔧 خريطة أطوال الجمل اتنسخت');
    var planLines = counts.map(function (c, i) { return 'جملة ' + (i + 1) + ': ' + c + ' كلمة'; });
    longRunList.forEach(function (r) { planLines.push('الجمل ' + r.from + '–' + r.to + ' طويلة متصلة — قسّمها بجمل أقصر أو جملة قصيرة في النص'); });
    shortRunList.forEach(function (r) { planLines.push('الجمل ' + r.from + '–' + r.to + ' قصيرة متصلة — ادمجها أو نوّع أطوالها'); });
    if (monotone) planLines.push('نوّع أطوال الجمل — اكسر الثبات بجملة قصيرة بعد كل جملتين');
    return { ok: true, score: score, sentences: n, avgWords: avgWords, cv: cv, monotone: monotone, longRuns: longRuns, shortRuns: shortRuns, planText: planLines.join('\n'), notes: notes };
  };

  // 614) زمن تحليل HTML: عناصر كتير بعمق كبير بتأخر أول رسم للصفحة
  L.htmlParsePlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل عنصر — العنصر | العدد | العمق: div | 120 | 6'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var count = num(p[1]), depth = num(p[2]);
      if (count === null || depth === null || count <= 0 || depth < 0) return;
      rows.push({ name: p[0], count: count, depth: depth, costMs: r1(count * (0.02 + depth * 0.005)) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج عنصر مفهوم على الأقل — div | 120 | 6'] };
    var totalNodes = rows.reduce(function (s, r) { return s + r.count; }, 0);
    var totalMs = r1(rows.reduce(function (s, r) { return s + r.costMs; }, 0));
    var deepRows = rows.filter(function (r) { return r.depth > 12; }).length;
    var heavyRows = rows.filter(function (r) { return r.costMs > 8; }).length;
    var score = clamp10(10 - (totalMs > 50 ? 3 : totalMs > 25 ? 1 : 0) - Math.min(deepRows, 2) - Math.min(heavyRows, 2));
    var notes = ['عناصر: ' + rows.length + ' — عقد كلية: ' + totalNodes + ' — زمن تحليل تقديري: ' + totalMs + 'ms — صفوف عميقة فوق 12: ' + deepRows + ' — صفوف تقيلة فوق 8ms: ' + heavyRows];
    rows.filter(function (r) { return r.costMs > 8; }).slice(0, 4).forEach(function (r) { notes.push('🚨 «' + r.name + '» ~' + r.costMs + 'ms — قلّل العمق/العدد أو أجّل تحميله'); });
    if (deepRows) notes.push('⚠️ ' + deepRows + ' صف بعمق فوق 12 — العمق بيغلي تكلفة التحليل والرسم');
    if (totalMs > 50) notes.push('🚨 الزمن الكلي فوق 50ms — أول رسم هيتأخر، خفف الشجرة');
    if (score >= 9) notes.push('✅ زمن التحليل ضمن الميزانية — الشجرة خفيفة');
    notes.push('🔧 خطة تخفيف الشجرة اتنسخت');
    var sorted = rows.slice().sort(function (a, b) { return b.costMs - a.costMs; });
    var planLines = sorted.map(function (r) {
      var bad = r.costMs > 8 || r.depth > 12;
      return r.name + ': ~' + r.costMs + 'ms' + (bad ? ' — قلّل العمق/العدد' : ' ✓');
    });
    var planText = (deepRows + heavyRows === 0 ? 'زمن التحليل ضمن الميزانية\n' : '') + planLines.join('\n');
    return { ok: true, score: score, rows: rows.length, totalNodes: totalNodes, totalMs: totalMs, deepRows: deepRows, heavyRows: heavyRows, planText: planText, notes: notes };
  };

  // 615) روابط خارجية آمنة: target=_blank بلا noopener بيخلي الصفحة التانية تتحكم في صفحتك
  L.externalLinkSafety = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML فيه روابط — المدقق بيقيس noopener والـ http والروابط الفاضية'] };
    var tags = src.match(/<a\b[^>]*>/gi) || [];
    if (!tags.length) return { ok: false, notes: ['مفيش وسوم <a> في النص — الصق HTML فيه روابط'] };
    function attr(tag, name) {
      var m = tag.match(new RegExp(name + '\\s*=\\s*["\']([^"\']*)["\']', 'i'));
      if (m) return m[1];
      var m2 = tag.match(new RegExp(name + '\\s*=\\s*([^\\s>]+)', 'i'));
      return m2 ? m2[1] : '';
    }
    var links = tags.length, external = 0, blankNoNoopener = 0, httpLinks = 0, emptyHref = 0, fixed = [];
    tags.forEach(function (tag) {
      var href = attr(tag, 'href').trim();
      var target = attr(tag, 'target').trim();
      var rel = attr(tag, 'rel');
      if (/^https?:\/\//i.test(href)) external++;
      if (/^http:\/\//i.test(href)) httpLinks++;
      if (!href || href === '#' || /^javascript:/i.test(href)) emptyHref++;
      if (/^_blank$/i.test(target) && !/noopener/i.test(rel)) {
        blankNoNoopener++;
        fixed.push('<a href="' + href + '" target="_blank" rel="noopener noreferrer">');
      }
    });
    var score = clamp10(10 - Math.min(blankNoNoopener * 2, 6) - Math.min(httpLinks, 2) - Math.min(emptyHref * 2, 4));
    var notes = ['روابط: ' + links + ' — روابط خارجية: ' + external + ' — _blank بلا noopener: ' + blankNoNoopener + ' — http: ' + httpLinks + ' — فارغة: ' + emptyHref];
    if (blankNoNoopener) notes.push('🚨 ' + blankNoNoopener + ' رابط _blank بلا noopener — الصفحة التانية تقدر تغير صفحتك، ضيف rel="noopener noreferrer"');
    if (httpLinks) notes.push('⚠️ ' + httpLinks + ' رابط http — حوّله https');
    if (emptyHref) notes.push('⚠️ ' + emptyHref + ' رابط فارغ أو # أو javascript: — رابط ميت أو خطر');
    if (score >= 9) notes.push('✅ الروابط آمنة — noopener موجود والروابط حية');
    notes.push('🔧 الوسوم المصححة اتنسخت');
    var planText = fixed.length ? fixed.join('\n') : 'لا روابط _blank بلا noopener — الروابط آمنة من ناحية الفتح ✓';
    return { ok: true, score: score, links: links, external: external, blankNoNoopener: blankNoNoopener, httpLinks: httpLinks, emptyHref: emptyHref, planText: planText, notes: notes };
  };

  // 616) تصاعد الصراع: ذروة بدري بتفرغ باقي الحلقة، وهبوط حاد بيكسر التوتر
  L.conflictEscalation = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | مستوى الصراع 0-10: المشهد الأول | 3'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var level = num(p[1]);
      if (level === null || level < 0 || level > 10) return;
      rows.push({ name: p[0], level: level });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — المشهد الأول | 3'] };
    var levels = rows.map(function (r) { return r.level; });
    var peak = Math.max.apply(null, levels);
    var peakIdx = levels.indexOf(peak);
    var peakAtPct = levels.length === 1 ? 100 : Math.round(peakIdx / (levels.length - 1) * 100);
    var drops = 0;
    for (var i = 1; i < levels.length; i++) { if (levels[i - 1] - levels[i] > 2) drops++; }
    var flatRuns = 0, run = 1;
    for (var j = 1; j <= levels.length; j++) {
      if (j < levels.length && levels[j] === levels[j - 1]) { run++; }
      else { if (run >= 3) flatRuns++; run = 1; }
    }
    var earlyPeak = peakAtPct < 40 && levels.length >= 4;
    var weakPeak = peak < 7;
    var score = clamp10(10 - (earlyPeak ? 2 : 0) - (weakPeak ? 2 : 0) - Math.min(drops, 2) - Math.min(flatRuns, 2));
    var notes = ['مشاهد: ' + levels.length + ' — الذروة: ' + peak + ' — الذروة عند: ' + peakAtPct + '% — هبوطات حادة: ' + drops + ' — ثباتات: ' + flatRuns];
    if (earlyPeak) notes.push('⚠️ الذروة بدري قبل 40% — باقي الحلقة هيبان هبوط، أخّر الذروة للثلث الأخير');
    if (weakPeak) notes.push('⚠️ الذروة تحت 7 — الصراع مش واصل لذروة حقيقية، علّي أعلى مشهد');
    if (drops) notes.push('🚨 ' + drops + ' هبوط حاد فوق نقطتين — التوتر بيقع فجأة، املأ الهبوط بمشهد وسيط');
    if (flatRuns) notes.push('⚠️ ' + flatRuns + ' ثبات 3 مشاهد بنفس المستوى — الصراع واقف، حرّكه');
    if (score >= 9) notes.push('✅ التصاعد سليم — الصراع بيعلا لحد ذروة متأخرة');
    notes.push('🔧 المستويات المعدلة اتنسخت');
    var adjusted = [], prev = null;
    levels.forEach(function (lv) {
      var adj = prev === null ? lv : Math.max(prev, lv);
      adjusted.push(adj); prev = adj;
    });
    var planText = adjusted.map(function (lv, i) { return 'مشهد ' + (i + 1) + ': مستوى ' + lv; }).join('\n');
    return { ok: true, score: score, scenes: levels.length, peak: peak, peakAtPct: peakAtPct, drops: drops, flatRuns: flatRuns, earlyPeak: earlyPeak, weakPeak: weakPeak, planText: planText, notes: notes };
  };

  // 617) توازن الحوار والوصف: وصف متصل طويل بينوّم، وحوار بلا وصف بيخلي المشهد عايم
  L.dialogueDescriptionBalance = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل سطر نص — الحوار بين «» أو بيبدأ بـ -'] };
    var isDialogue = ls.map(function (ln) { return /[«»"]/.test(ln) || /^\s*[-—]/.test(ln); });
    var dialogueLines = isDialogue.filter(Boolean).length;
    var descLines = ls.length - dialogueLines;
    var dWords = 0, descWords = 0;
    ls.forEach(function (ln, i) { if (isDialogue[i]) dWords += wc(ln); else descWords += wc(ln); });
    var totalWords = dWords + descWords;
    var dialogueWordPct = totalWords > 0 ? Math.round(dWords / totalWords * 100) : 0;
    var monologueDesc = 0, cur = 0, longRuns = [], runStart = -1;
    for (var i = 0; i <= ls.length; i++) {
      var isDesc = i < ls.length && !isDialogue[i];
      if (isDesc) { if (runStart < 0) runStart = i; cur++; }
      else {
        if (cur > monologueDesc) monologueDesc = cur;
        if (cur >= 4) longRuns.push({ from: runStart + 1, to: i });
        cur = 0; runStart = -1;
      }
    }
    var allDialogue = descLines === 0 && ls.length >= 4;
    var allDesc = dialogueLines === 0 && ls.length >= 4;
    var score = clamp10(10 - (allDialogue ? 2 : 0) - (allDesc ? 2 : 0) - (monologueDesc >= 5 ? 2 : monologueDesc === 4 ? 1 : 0) - (dialogueWordPct > 85 && ls.length >= 5 ? 1 : 0));
    var notes = ['سطور: ' + ls.length + ' — حوار: ' + dialogueLines + ' — وصف: ' + descLines + ' — نسبة الحوار: ' + dialogueWordPct + '% — أطول وصف متصل: ' + monologueDesc];
    if (allDialogue) notes.push('⚠️ كل السطور حوار — المشهد عايم بلا وصف، ضيف سطور وصف وفعل بين الحوار');
    if (allDesc) notes.push('⚠️ كل السطور وصف — مفيش حوار يحرك المشهد');
    longRuns.forEach(function (r) { notes.push('🚨 سطور ' + r.from + '–' + r.to + ' وصف متصل — اكسرها بسطر حوار أو فعل'); });
    if (dialogueWordPct > 85 && ls.length >= 5) notes.push('⚠️ الحوار واخد فوق 85% من الكلمات — الوصف شبه غايب');
    if (score >= 9) notes.push('✅ التوازن سليم — الحوار والوصف بيشدوا بعض');
    notes.push('🔧 خطة كسر الوصف اتنسخت');
    var planLines = longRuns.map(function (r) { return 'سطور ' + r.from + '–' + r.to + ' وصف متصل — اكسرها بسطر حوار أو فعل'; });
    if (allDialogue) planLines.push('كل السطور حوار — ضيف سطر وصف أو فعل بعد كل سطرين حوار');
    if (!planLines.length) planLines.push('التوازن سليم ✓ — لا وصف متصل طويل');
    return { ok: true, score: score, lines: ls.length, dialogueLines: dialogueLines, descLines: descLines, dialogueWordPct: dialogueWordPct, monologueDesc: monologueDesc, allDialogue: allDialogue, allDesc: allDesc, planText: planLines.join('\n'), notes: notes };
  };

  // 618) قوائم منسدلة بلا تسمية بتضيع قارئ الشاشة، وبخيار واحد مالهاش لازمة
  L.liveSelectScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على قوائم الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش قوائم منسدلة في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var noLabel = 0, tooFew = 0, noPlaceholder = 0, planLines = [];
    samples.forEach(function (s) {
      var problems = [];
      if (!s.hasLabel) { noLabel++; problems.push('بلا تسمية — ضيف label مرتبط أو aria-label'); }
      if (s.options < 2) { tooFew++; problems.push('خيارات أقل من 2 — ضيف خيارات أو حوّلها لحقل نص'); }
      if (!s.firstIsPlaceholder) { noPlaceholder++; problems.push('أول خيار مش توجيهي — ضيف خيار فارغ زي «اختر…»'); }
      if (problems.length) planLines.push(s.id + ': ' + problems.join('؛ '));
    });
    var score = clamp10(10 - Math.min(noLabel * 2, 4) - Math.min(tooFew * 2, 4) - Math.min(noPlaceholder, 2));
    var notes = ['قوائم: ' + samples.length + ' — قوائم بلا تسمية: ' + noLabel + ' — خيارات قليلة: ' + tooFew + ' — بلا خيار توجيهي: ' + noPlaceholder];
    planLines.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ القوائم سليمة — تسمية وخيارات وتوجيه');
    notes.push('🔧 قائمة إصلاح القوائم اتنسخت');
    var planText = planLines.length ? planLines.join('\n') : 'كل القوائم سليمة ✓';
    return { ok: true, score: score, total: samples.length, noLabel: noLabel, tooFew: tooFew, noPlaceholder: noPlaceholder, planText: planText, notes: notes };
  };

  // 619) إحداثيات GPS: خط عرض فوق 90 غالبًا مبدّل مع خط الطول، و0,0 نقطة في المحيط
  L.gpsCoordinateAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل إحداثية — lat, lng: 30.0444, 31.2357'] };
    var total = 0, valid = 0, invalid = 0, swappedSuspect = 0, zeroZero = 0, dupes = 0;
    var seen = {}, planLines = [], bad = [];
    ls.forEach(function (ln) {
      total++;
      var parts = digits(ln).replace(/[,،]/g, ' ').split(/\s+/).filter(Boolean);
      var okShape = parts.length === 2 && /^-?\d+(\.\d+)?$/.test(parts[0]) && /^-?\d+(\.\d+)?$/.test(parts[1]);
      if (!okShape) { invalid++; bad.push('«' + ln + '»: مش إحداثية مفهومة — الشكل lat, lng'); return; }
      var lat = parseFloat(parts[0]), lng = parseFloat(parts[1]);
      var inRange = lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
      if (Math.abs(lat) > 90 && Math.abs(lng) <= 90) {
        swappedSuspect++;
        planLines.push('مصححة: ' + lng + ', ' + lat);
        bad.push('«' + ln + '»: خط العرض فوق 90 — غالبًا مبدّلة مع خط الطول');
      }
      if (!inRange) { invalid++; if (!(Math.abs(lat) > 90 && Math.abs(lng) <= 90)) bad.push('«' + ln + '»: بره النطاق — العرض ±90 والطول ±180'); return; }
      valid++;
      if (lat === 0 && lng === 0) { zeroZero++; bad.push('«' + ln + '»: 0,0 نقطة في المحيط — غالبًا قيمة فارغة'); }
      var key = lat + ',' + lng;
      if (seen[key]) { dupes++; bad.push('«' + ln + '»: مكررة'); }
      else { seen[key] = true; planLines.push(lat + ', ' + lng); }
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(zeroZero, 2) - Math.min(dupes, 1));
    var notes = ['إحداثيات: ' + total + ' — صالحة: ' + valid + ' — غير صالحة: ' + invalid + ' — مشبوهة التبديل: ' + swappedSuspect + ' — صفرية: ' + zeroZero + ' — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ الإحداثيات سليمة — كلها جوه النطاق');
    var planText = planLines.length ? planLines.join('\n') : 'لا إحداثيات صالحة في المدخل';
    if (planLines.length) notes.push('🔧 الإحداثيات السليمة والمصححة اتنسخت');
    return { ok: true, score: score, total: total, valid: valid, invalid: invalid, swappedSuspect: swappedSuspect, zeroZero: zeroZero, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta113panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 613–619'); h.style.flex = '1';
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

  tool('613) مدقق إيقاع أطوال الجمل (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل جملة:\nالبطل دخل البيت.\nشاف نور غريب بيطلع من تحت باب الأوضة.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق إيقاع الجمل'); var o = out(s);
    b.onclick = function () { var r = L.sentenceLengthRhythm(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خريطة أطوال الجمل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('614) مخطط زمن تحليل HTML (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل عنصر — العنصر | العدد | العمق:\ndiv | 120 | 6'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب زمن التحليل'); var o = out(s);
    b.onclick = function () { var r = L.htmlParsePlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة تخفيف الشجرة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('615) مدقق روابط خارجية آمنة (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق HTML فيه روابط:\n<a href="https://example.com" target="_blank">رابط</a>'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الروابط الخارجية'); var o = out(s);
    b.onclick = function () { var r = L.externalLinkSafety(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الوسوم المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('616) مدقق تصاعد الصراع (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | مستوى الصراع 0-10:\nالمشهد الأول | 3'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق تصاعد الصراع'); var o = out(s);
    b.onclick = function () { var r = L.conflictEscalation(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المستويات المعدلة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('617) مدقق توازن الحوار والوصف (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل سطر نص:\nالبيت كان ضلمة.\n«مين هناك؟» قال البطل.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق توازن الحوار'); var o = out(s);
    b.onclick = function () { var r = L.dialogueDescriptionBalance(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة كسر الوصف اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('618) فحص القوائم المنسدلة على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص القوائم المنسدلة'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var selects = document.querySelectorAll('select');
      for (var i = 0; i < selects.length; i++) {
        var sel = selects[i];
        if (wrap.contains(sel)) continue;
        var id = sel.id || ('select-' + (samples.length + 1));
        var hasLabel = !!sel.getAttribute('aria-label');
        if (!hasLabel && sel.id) {
          try { hasLabel = !!document.querySelector('label[for="' + sel.id + '"]'); } catch (e) { hasLabel = false; }
        }
        var firstIsPlaceholder = sel.options.length > 0 && sel.options[0].value === '';
        samples.push({ id: id, options: sel.options.length, hasLabel: hasLabel, firstIsPlaceholder: firstIsPlaceholder });
      }
      var r = L.liveSelectScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح القوائم اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('619) مدقق إحداثيات GPS (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل إحداثية — lat, lng:\n30.0444, 31.2357'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الإحداثيات'); var o = out(s);
    b.onclick = function () { var r = L.gpsCoordinateAudit(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'الإحداثيات السليمة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta113drawerSec')) return;
    var sec = el('div'); sec.id = 'ta113drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 613–619');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta113drawerSec')) clearInterval(iv); }, 500);
})();
