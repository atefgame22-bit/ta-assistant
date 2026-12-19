// ta-pro112-v1 — hourly 2026-12-19 03:55 Cairo: items 606-612
// 606 transition cohesion audit (quality: مدقق تماسك الانتقالات),
// 607 on-demand loading plan (speed: مخطط التحميل عند الطلب),
// 608 meta description audit (browsing: مدقق وصف meta),
// 609 hero presence audit (production: مدقق حضور البطل),
// 610 scene goal clarity audit (production: مدقق وضوح هدف المشهد),
// 611 live video poster scan (interface: فحص بوسترات الفيديو حي),
// 612 EAN barcode audit (tools: مدقق أكواد EAN).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro112-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 606) تماسك الانتقالات: جمل ورا بعض بلا رابط بتخلي النص يبان مقطع، والقارئ بيضيع الخيط
  var CONNECTORS = ['في نفس الوقت', 'من ناحية', 'مع ذلك', 'أخيرًا', 'أخيرا', 'وبعدين', 'بعدها', 'قبلها', 'فجأة', 'لذلك', 'لكن', 'رغم', 'لأن', 'عشان', 'ثم'];
  L.transitionCohesion = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل جملة — المدقق بيقيس الروابط وأطول فجوة بلا انتقال'] };
    var sentences = [];
    ls.forEach(function (ln) {
      ln.split(/(?<=[.!؟?])\s+/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (s) { sentences.push(s); });
    });
    if (!sentences.length) return { ok: false, notes: ['محتاج جملة واحدة على الأقل'] };
    function hasConnector(s) { return CONNECTORS.some(function (c) { return s.indexOf(c) >= 0; }); }
    var flags = sentences.map(hasConnector);
    var withConnector = flags.filter(Boolean).length;
    var connectorPct = Math.round(withConnector / sentences.length * 100);
    var gaps = 0, run = 0, gapStarts = {};
    sentences.forEach(function (s, i) {
      if (!flags[i]) { run++; if (run > gaps) gaps = run; } else run = 0;
    });
    run = 0;
    sentences.forEach(function (s, i) {
      if (!flags[i]) { run++; if (run === 3 && i - 2 > 0) gapStarts[i - 2] = true; } else run = 0;
    });
    var abruptStarts = sentences.filter(function (s) { return /^و\S/.test(s); }).length;
    var score = clamp10(10 - (gaps >= 4 ? 2 : gaps === 3 ? 1 : 0) - (connectorPct < 20 && sentences.length >= 5 ? 2 : 0) - (abruptStarts >= 3 ? 1 : 0));
    var notes = ['جمل: ' + sentences.length + ' — جمل برابط: ' + withConnector + ' (' + connectorPct + '%) — أطول فجوة: ' + gaps + ' — بدايات مفاجئة بـ«و»: ' + abruptStarts];
    if (gaps >= 4) notes.push('🚨 فجوة ' + gaps + ' جملة بلا رابط — القارئ بيحس إن النص اتقطع، ضيف انتقال في أول الفجوة');
    else if (gaps === 3) notes.push('⚠️ 3 جمل ورا بعض بلا رابط — انتقال واحد بيشد الخيط');
    if (connectorPct < 20 && sentences.length >= 5) notes.push('⚠️ الروابط أقل من 20% من الجمل — النص بيبان ملاحظات متفرقة مش حكاية واحدة');
    if (abruptStarts >= 3) notes.push('⚠️ بدايات بـ«و» لاصقة متكررة — نوّع بدايات الجمل عشان الإيقاع ما يبقاش رتيب');
    if (score >= 9) notes.push('✅ الانتقالات متماسكة — الخيط ماشي من جملة لجملة');
    notes.push('🔧 النص مع علامات الانتقال اتنسخ');
    var planText = sentences.map(function (s, i) { return gapStarts[i] ? '↳ ضيف انتقال: ' + s : s; }).join('\n');
    return { ok: true, score: score, sentences: sentences.length, withConnector: withConnector, connectorPct: connectorPct, gaps: gaps, abruptStarts: abruptStarts, planText: planText, notes: notes };
  };

  // 607) التحميل عند الطلب: وحدة تقيلة محدش بيفتحها بتتقل أول تحميل على الفاضي
  L.onDemandLoadPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل وحدة — الاسم | الحجم KB | فتحات لكل جلسة: إعدادات | 120 | 0.1'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var size = num(p[1]), opens = num(p[2]);
      if (size === null || opens === null || size < 0 || opens < 0) return;
      rows.push({ name: p[0], size: size, opens: opens });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج وحدة مفهومة على الأقل — إعدادات | 120 | 0.1'] };
    var candidates = rows.filter(function (r) { return r.opens < 0.3 && r.size >= 15; });
    var savingKB = r1(candidates.reduce(function (s, r) { return s + r.size; }, 0));
    var savingMs = candidates.reduce(function (s, r) { return s + Math.round(r.size * 0.8); }, 0);
    var heavyFrequent = rows.filter(function (r) { return r.size >= 100 && r.opens >= 1; });
    var score = clamp10(10 - (savingKB > 200 ? 2 : savingKB > 80 ? 1 : 0) - Math.min(heavyFrequent.length, 2));
    var notes = ['وحدات: ' + rows.length + ' — مرشحة للتحميل عند الطلب: ' + candidates.length + ' — توفير: ' + savingKB + ' KB (~' + savingMs + 'ms) — تقيلة ومتكررة: ' + heavyFrequent.length];
    if (savingKB > 200) notes.push('🚨 أكتر من 200 KB بتتحمل على الفاضي — التحميل عند الطلب هيفرق بجد في أول فتح');
    else if (savingKB > 80) notes.push('⚠️ ' + savingKB + ' KB ممكن تتأجل لوقت الحاجة — مكسب سريع في أول تحميل');
    heavyFrequent.slice(0, 4).forEach(function (r) { notes.push('⚠️ «' + r.name + '» ' + r.size + ' KB وبتتفتح كل جلسة — دي ما تتأجلش، دي تتقسم من جوه'); });
    if (score >= 9) notes.push('✅ التحميل مضبوط — التقيل بيتحمل لما يتلزم بس');
    notes.push('🔧 خطة التحميل عند الطلب اتنسخت');
    var planLines = candidates.slice().sort(function (a, b) { return b.size - a.size; }).map(function (r) {
      return 'حمّل عند الطلب: ' + r.name + ' (' + r.size + ' KB) — توفير ~' + Math.round(r.size * 0.8) + 'ms';
    }).concat(heavyFrequent.map(function (r) { return 'قسّم داخليًا: ' + r.name + ' (' + r.size + ' KB)'; }));
    var planText = planLines.length ? planLines.join('\n') : 'مفيش وحدات محتاجة تحميل عند الطلب أو تقسيم ✓';
    return { ok: true, score: score, modules: rows.length, candidates: candidates.length, savingKB: savingKB, savingMs: savingMs, heavyFrequent: heavyFrequent.length, planText: planText, notes: notes };
  };

  // 608) وصف meta: الوصف القصير أو المكرر بيضيع فرصة الظهور في نتائج البحث
  L.metaDescriptionAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML فيه meta description أو سطور «الصفحة | الوصف»'] };
    var pages = [];
    if (src.indexOf('<meta') >= 0) {
      var tags = (src.match(/<meta\b[^>]*>/gi) || []).filter(function (t) { return /name\s*=\s*["']description["']/i.test(t); });
      tags.forEach(function (t, i) {
        var m = t.match(/content\s*=\s*["']([^"']*)["']/i);
        pages.push({ name: 'صفحة ' + (i + 1), desc: m ? m[1].trim() : '' });
      });
      if (!pages.length) return { ok: false, notes: ['مفيش وصف meta في النص — الصق وسم <meta name="description"> أو سطور «الصفحة | الوصف»'] };
    } else {
      lines(src).forEach(function (ln) {
        var p = ln.split('|').map(function (x) { return x.trim(); });
        pages.push({ name: p[0] || 'صفحة', desc: p.length > 1 ? p.slice(1).join('|').trim() : '' });
      });
      if (!pages.length) return { ok: false, notes: ['محتاج صفحة واحدة على الأقل — الرئيسية | وصف الصفحة'] };
    }
    var missing = pages.filter(function (p) { return !p.desc; }).length;
    var tooShort = pages.filter(function (p) { return p.desc && p.desc.length < 70; }).length;
    var tooLong = pages.filter(function (p) { return p.desc.length > 160; }).length;
    var seen = {}, dupes = 0;
    pages.forEach(function (p) { if (p.desc) { if (seen[p.desc]) dupes++; seen[p.desc] = true; } });
    var score = clamp10(10 - Math.min(missing * 2, 4) - Math.min(tooShort, 2) - Math.min(tooLong, 2) - Math.min(dupes * 2, 4));
    var notes = ['أوصاف: ' + pages.length + ' — ناقصة: ' + missing + ' — قصيرة: ' + tooShort + ' — طويلة: ' + tooLong + ' — مكررة: ' + dupes];
    if (missing) notes.push('🚨 ' + missing + ' صفحة بلا وصف — جوجل هيخترع وصف من عنده، غالبًا مش اللي انت عايزه');
    if (tooShort) notes.push('⚠️ ' + tooShort + ' وصف تحت 70 حرف — قصير على إنه يقنع حد يدوس');
    if (tooLong) notes.push('⚠️ ' + tooLong + ' وصف فوق 160 حرف — هيتقطع في نتائج البحث');
    if (dupes) notes.push('🚨 أوصاف مكررة بين صفحات — كل صفحة محتاجة وصفها الخاص');
    if (score >= 9) notes.push('✅ الأوصاف سليمة — طول وتنوع مضبوطين');
    notes.push('🔧 الأوصاف المصححة اتنسخت');
    function fix(desc) {
      if (!desc) return 'اكتب وصفًا من 70–160 حرفًا يلخص الصفحة';
      if (desc.length > 160) {
        var cut = desc.slice(0, 155), sp = cut.lastIndexOf(' ');
        if (sp > 100) cut = cut.slice(0, sp);
        return cut + '…';
      }
      if (desc.length < 70) return desc + ' — اكتشف التفاصيل الكاملة هنا';
      return desc;
    }
    var planText = pages.map(function (p) { return p.name + ': ' + fix(p.desc); }).join('\n');
    return { ok: true, score: score, pages: pages.length, missing: missing, tooShort: tooShort, tooLong: tooLong, dupes: dupes, planText: planText, notes: notes };
  };

  // 609) حضور البطل: بطل بيختفي مشاهد ورا بعض بيخلي الجمهور ينسى هو بيتبع مين
  L.heroPresenceAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | الشخصيات: 1 | أحمد، سارة — وسطر اختياري «البطل: أحمد»'] };
    var hero = null, scenes = [];
    ls.forEach(function (ln) {
      var hm = ln.match(/^البطل\s*:\s*(.+)$/);
      if (hm) { hero = hm[1].trim(); return; }
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2) return;
      var chars = p.slice(1).join('|').split(/[,،]/).map(function (x) { return x.trim(); }).filter(Boolean);
      scenes.push({ name: p[0] || ('مشهد ' + (scenes.length + 1)), chars: chars });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — 1 | أحمد، سارة'] };
    if (!hero) {
      var counts = {}, order = [];
      scenes.forEach(function (sc) {
        sc.chars.forEach(function (c) { if (!(c in counts)) { counts[c] = 0; order.push(c); } counts[c]++; });
      });
      order.forEach(function (c) { if (!hero || counts[c] > counts[hero]) hero = c; });
    }
    if (!hero) return { ok: false, notes: ['المشاهد بلا شخصيات — اكتب أسماء الحاضرين في كل مشهد'] };
    var heroScenes = 0, longestAbsence = 0, run = 0, runs = [], runStart = -1;
    scenes.forEach(function (sc, i) {
      if (sc.chars.indexOf(hero) >= 0) {
        heroScenes++;
        if (run > 0) runs.push({ start: runStart, end: i - 1 });
        run = 0; runStart = -1;
      } else {
        if (run === 0) runStart = i;
        run++;
        if (run > longestAbsence) longestAbsence = run;
      }
    });
    if (run > 0) runs.push({ start: runStart, end: scenes.length - 1 });
    var heroPct = Math.round(heroScenes / scenes.length * 100);
    var heroAbsentOpening = scenes[0].chars.indexOf(hero) < 0;
    var score = clamp10(10 - (longestAbsence >= 3 ? 3 : longestAbsence === 2 ? 1 : 0) - (heroAbsentOpening ? 2 : 0) - (heroPct < 40 && scenes.length >= 5 ? 1 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — البطل: ' + hero + ' — حضور البطل: ' + heroPct + '% (' + heroScenes + '/' + scenes.length + ') — أطول غياب: ' + longestAbsence + ' مشهد'];
    if (heroAbsentOpening) notes.push('🚨 البطل غايب عن المشهد الأول — الجمهور لازم يقابل بطله بدري');
    if (longestAbsence >= 3) notes.push('🚨 البطل بيختفي ' + longestAbsence + ' مشاهد ورا بعض — الخيط بيبرد');
    else if (longestAbsence === 2) notes.push('⚠️ غياب مشهدين ورا بعض — لقطة رد فعل صغيرة بتربطه');
    if (heroPct < 40 && scenes.length >= 5) notes.push('⚠️ حضور البطل تحت 40% — القصة بتبان بتاعة حد تاني');
    if (score >= 9) notes.push('✅ البطل حاضر طول الوقت — الجمهور ماشي وراه');
    notes.push('🔧 قائمة سد فجوات الغياب اتنسخت');
    var planText = runs.length ? runs.map(function (r) {
      return (r.start === r.end ? 'مشهد ' + (r.start + 1) : 'مشاهد ' + (r.start + 1) + '–' + (r.end + 1)) + ': البطل غايب — ضيف لقطة رد فعل أو ذكر';
    }).join('\n') : 'البطل حاضر في كل المشاهد ✓';
    return { ok: true, score: score, scenes: scenes.length, hero: hero, heroScenes: heroScenes, heroPct: heroPct, longestAbsence: longestAbsence, heroAbsentOpening: heroAbsentOpening, planText: planText, notes: notes };
  };

  // 610) هدف المشهد: مشهد بلا هدف واضح بيبقى حشو، والجمهور بيحس بيه فورًا
  var VAGUE_RE = /(^|\s)(حاجات|حاجة|كلام|يتصرف|يشوف|يتكلم|يمشي)(\s|$|[.،!؟?])/;
  L.sceneGoalClarity = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | الهدف: 1 | يريد أحمد إقناع أبوه بالسفر قبل الليل'] };
    var scenes = ls.map(function (ln, i) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      return { name: p[0] || String(i + 1), goal: p.length > 1 ? p.slice(1).join('|').trim() : '' };
    });
    var missing = 0, vague = 0, problems = [];
    scenes.forEach(function (sc) {
      if (!sc.goal) { missing++; problems.push(sc); return; }
      var words = sc.goal.split(/\s+/).filter(Boolean).length;
      if (VAGUE_RE.test(sc.goal) || words < 3) { vague++; problems.push(sc); }
    });
    var clearPct = Math.round((scenes.length - missing - vague) / scenes.length * 100);
    var score = clamp10(10 - Math.min(missing * 2, 6) - Math.min(vague, 3));
    var notes = ['مشاهد: ' + scenes.length + ' — أهداف ناقصة: ' + missing + ' — أهداف غامضة: ' + vague + ' — أهداف واضحة: ' + clearPct + '%'];
    if (missing) notes.push('🚨 ' + missing + ' مشهد بلا هدف — ده حشو، يا ياخد هدف يا يتشال');
    if (vague) notes.push('⚠️ ' + vague + ' هدف غامض — «يمشي» و«يتكلم» مش أهداف، الهدف فعل وشيء وموعد');
    if (score >= 9) notes.push('✅ كل مشهد له هدف واضح — مفيش حشو');
    notes.push('🔧 صياغات الأهداف المقترحة اتنسخت');
    var planText = problems.length ? problems.map(function (sc) {
      return 'مشهد ' + sc.name + ': اكتب الهدف بصيغة «يريد [فعل] [شيء] قبل [موعد/عقبة]»';
    }).join('\n') : 'كل أهداف المشاهد واضحة ✓';
    return { ok: true, score: score, scenes: scenes.length, missing: missing, vague: vague, clearPct: clearPct, planText: planText, notes: notes };
  };

  // 611) بوستر الفيديو: فيديو بلا بوستر بيظهر مربع فاضي أو أول إطار أسود
  L.liveVideoPosterScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على فيديوهات الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش فيديوهات في الصفحة'] };
    var noPoster = 0, heavyPreload = 0, bad = [];
    samples.forEach(function (s) {
      if (!s.hasPoster) {
        noPoster++;
        bad.push(s.id + ': بلا بوستر — أول إطار هيبان فاضي');
        if (s.preload === 'auto') heavyPreload++;
      }
    });
    var score = clamp10(10 - Math.min(noPoster * 2, 6) - Math.min(heavyPreload, 2));
    var notes = ['فيديوهات: ' + samples.length + ' — بلا بوستر: ' + noPoster + ' — تحميل تقيل (auto بلا بوستر): ' + heavyPreload];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (heavyPreload) notes.push('⚠️ ' + heavyPreload + ' فيديو بيتحمل كله (preload=auto) وهو بلا بوستر — بيانات على الفاضي');
    if (score >= 9) notes.push('✅ كل فيديو له بوستر — مفيش مربعات فاضية');
    notes.push('🔧 قائمة إصلاح البوسترات اتنسخت');
    var planText = samples.map(function (s) {
      return s.hasPoster ? s.id + ': بوستر موجود ✓' : s.id + ': ضيف poster وpreload="metadata"';
    }).join('\n');
    return { ok: true, score: score, total: samples.length, noPoster: noPoster, heavyPreload: heavyPreload, planText: planText, notes: notes };
  };

  // 612) أكواد EAN: رقم تحقق غلط بيخلي الباركود يترفض عند الكاشير
  function eanValid(code) {
    var d = code.split('').map(function (c) { return c.charCodeAt(0) - 48; });
    var sum = 0, i;
    if (code.length === 13) {
      for (i = 0; i < 12; i++) sum += d[i] * (i % 2 === 0 ? 1 : 3);
    } else {
      var w = [3, 1, 3, 1, 3, 1, 3];
      for (i = 0; i < 7; i++) sum += d[i] * w[i];
    }
    return (10 - (sum % 10)) % 10 === d[d.length - 1];
  }
  L.eanBarcodeAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل كود EAN-13 أو EAN-8 — مثال: 4006381333931'] };
    var tokens = src.split(/[\n,،;]+/).map(function (x) { return digits(x).replace(/[\s-]/g, ''); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج كود EAN واحد على الأقل — 4006381333931'] };
    var valid = 0, badLength = 0, badChecksum = 0, dupes = 0, seen = {}, good = [], bad = [];
    tokens.forEach(function (tk) {
      if (seen[tk]) dupes++;
      seen[tk] = true;
      if (!/^\d+$/.test(tk) || (tk.length !== 13 && tk.length !== 8)) {
        badLength++; bad.push('«' + tk + '»: طول غلط — EAN يا 13 يا 8 أرقام'); return;
      }
      if (!eanValid(tk)) { badChecksum++; bad.push('«' + tk + '»: مجموع تحقق غلط — رقم من الأرقام متبدل'); return; }
      valid++;
      if (good.indexOf(tk) < 0) good.push(tk);
    });
    var invalid = badLength + badChecksum;
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(dupes, 2));
    var notes = ['أكواد: ' + tokens.length + ' — صالحة: ' + valid + ' — غير صالحة: ' + invalid + ' (طول غلط: ' + badLength + ' — مجموع تحقق غلط: ' + badChecksum + ') — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (dupes) notes.push('⚠️ أكواد مكررة — نفس المنتج متسجل مرتين');
    if (score >= 9) notes.push('✅ الأكواد سليمة — هتعدي عند الكاشير');
    var planText = good.join('\n');
    if (planText) notes.push('🔧 الأكواد الصالحة اتنسخت');
    return { ok: true, score: score, total: tokens.length, valid: valid, invalid: invalid, badLength: badLength, badChecksum: badChecksum, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta112panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 606–612'); h.style.flex = '1';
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

  tool('606) مدقق تماسك الانتقالات (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل جملة:\nدخل البطل البيت.\nلكن النور كان مطفيًا.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الانتقالات'); var o = out(s);
    b.onclick = function () { var r = L.transitionCohesion(t.value); scored(o, r); if (r.ok) copy(r.planText, 'النص مع علامات الانتقال اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('607) مخطط التحميل عند الطلب (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل وحدة — الاسم | الحجم KB | فتحات لكل جلسة:\nإعدادات | 120 | 0.1'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب التحميل عند الطلب'); var o = out(s);
    b.onclick = function () { var r = L.onDemandLoadPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التحميل عند الطلب اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('608) مدقق وصف meta (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صفحة — الصفحة | الوصف، أو الصق HTML:\nالرئيسية | وصف الصفحة الكامل'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق وصف meta'); var o = out(s);
    b.onclick = function () { var r = L.metaDescriptionAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الأوصاف المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('609) مدقق حضور البطل (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الشخصيات:\n1 | أحمد، سارة\n2 | أحمد'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق حضور البطل'); var o = out(s);
    b.onclick = function () { var r = L.heroPresenceAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة سد فجوات الغياب اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('610) مدقق وضوح هدف المشهد (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الهدف:\n1 | يريد أحمد إقناع أبوه بالسفر قبل الليل'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق أهداف المشاهد'); var o = out(s);
    b.onclick = function () { var r = L.sceneGoalClarity(t.value); scored(o, r); if (r.ok) copy(r.planText, 'صياغات الأهداف المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('611) فحص بوسترات الفيديو على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص بوسترات الفيديو'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var vids = document.querySelectorAll('video');
      for (var i = 0; i < vids.length; i++) {
        var v = vids[i];
        if (wrap.contains(v)) continue;
        samples.push({ id: v.id || ('video-' + (samples.length + 1)), hasPoster: !!v.getAttribute('poster'), preload: v.getAttribute('preload') || '' });
      }
      var r = L.liveVideoPosterScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح البوسترات اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('612) مدقق أكواد EAN (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل كود EAN:\n4006381333931\n96385074'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق EAN'); var o = out(s);
    b.onclick = function () { var r = L.eanBarcodeAudit(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'الأكواد الصالحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta112drawerSec')) return;
    var sec = el('div'); sec.id = 'ta112drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 606–612');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta112drawerSec')) clearInterval(iv); }, 500);
})();
