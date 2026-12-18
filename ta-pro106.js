// ta-pro106-v1 — hourly 2026-12-18 19:55 Cairo: items 564-570
// 564 pronoun reference audit (quality: مدقق وضوح مرجع الضمائر),
// 565 critical path plan (speed: مخطط المسار الحرج للتحميل),
// 566 URL shape audit (browsing: مدقق شكل روابط الصفحات),
// 567 tension curve audit (production: مدقق منحنى تصاعد التوتر),
// 568 scene description match audit (production: مدقق تطابق وصف المشهد والصورة),
// 569 live keyboard access scan (interface: فحص الوصول بلوحة المفاتيح حي),
// 570 UUID audit (tools: مدقق معرفات UUID).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro106-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }

  // 564) مرجع الضمير: ضمير في أول جملة بلا اسم قريب قبله بيخلي القارئ يدور مين المقصود
  var PRONOUNS = ['هو', 'هي', 'هم', 'هن', 'ده', 'دي', 'دول', 'هذا', 'هذه', 'ذلك', 'تلك', 'إياه', 'إياها'];
  L.pronounReferenceAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل جملة — المدقق بيقيس الضمائر اللي مرجعها بعيد أو متنافس'] };
    var sentences = [];
    ls.forEach(function (ln) {
      ln.split(/[.!؟?؛\n]+/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (s) { sentences.push(s); });
    });
    if (!sentences.length) return { ok: false, notes: ['محتاج جملة واحدة على الأقل'] };
    var orphan = 0, competing = 0, farRef = 0, flagged = [];
    sentences.forEach(function (s, i) {
      var words = s.split(/\s+/).filter(Boolean);
      var first = (words[0] || '').replace(/[^\u0600-\u06FF]/g, '');
      var startsPronoun = PRONOUNS.indexOf(first) >= 0;
      var pronCount = words.filter(function (w) { return PRONOUNS.indexOf(w.replace(/[^\u0600-\u06FF]/g, '')) >= 0; }).length;
      if (startsPronoun && i === 0) { orphan++; flagged.push('جملة ' + (i + 1) + ': بتبدأ بضمير «' + first + '» بلا أي اسم قبلها'); }
      else if (startsPronoun) {
        var prev = sentences[i - 1] || '';
        var prevWords = prev.split(/\s+/).filter(Boolean);
        var prevPron = prevWords.filter(function (w) { return PRONOUNS.indexOf(w.replace(/[^\u0600-\u06FF]/g, '')) >= 0; }).length;
        if (prevPron >= 2) { competing++; flagged.push('جملة ' + (i + 1) + ': ضمير بعد جملة فيها ' + prevPron + ' ضمائر — المرجع متنافس'); }
        else if (i >= 3) {
          var window3 = sentences.slice(Math.max(0, i - 3), i).join(' ');
          var windowPron = window3.split(/\s+/).filter(function (w) { return PRONOUNS.indexOf(w.replace(/[^\u0600-\u06FF]/g, '')) >= 0; }).length;
          if (windowPron >= 3) { farRef++; flagged.push('جملة ' + (i + 1) + ': ضمير وآخر 3 جمل مليانة ضمائر — المرجع بعيد'); }
        }
      }
      if (pronCount >= 3) { competing++; flagged.push('جملة ' + (i + 1) + ': ' + pronCount + ' ضمائر في جملة واحدة — بدّل واحد بالاسم'); }
    });
    var score = clamp10(10 - Math.min(orphan * 2, 4) - Math.min(competing, 3) - Math.min(farRef, 2));
    var notes = ['جمل: ' + sentences.length + ' — ضمير يتيم في الأول: ' + orphan + ' — مرجع متنافس: ' + competing + ' — مرجع بعيد: ' + farRef];
    flagged.slice(0, 6).forEach(function (f) { notes.push('🚨 ' + f); });
    if (score >= 9) notes.push('✅ الضمائر واضحة المرجع — القارئ عارف مين المقصود كل مرة');
    notes.push('🔧 قائمة الجمل المعلّمة اتنسخت');
    var planText = flagged.length ? flagged.join('\n') : 'كل الضمائر مراجعها قريبة وواضحة';
    return { ok: true, score: score, sentences: sentences.length, orphan: orphan, competing: competing, farRef: farRef, planText: planText, notes: notes };
  };

  // 565) المسار الحرج: موارد بتعتمد على بعضها بالتسلسل بتجمع زمنها، وأطول سلسلة هي زمن الفتح الحقيقي
  L.criticalPathPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مورد — الاسم | الزمن ms | بيعتمد على: HTML | 100 | -'] };
    var rows = [], byName = {};
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var ms = num(p[1]);
      if (ms === null || ms < 0) return;
      var dep = (p[2] && p[2] !== '-') ? p[2] : '';
      var row = { name: p[0], ms: ms, dep: dep };
      rows.push(row); byName[p[0]] = row;
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مورد مفهوم على الأقل — HTML | 100 | -'] };
    var unknownDep = 0;
    rows.forEach(function (r) { if (r.dep && !byName[r.dep]) unknownDep++; });
    function chainTime(r, seen) {
      seen = seen || {};
      if (seen[r.name]) return r.ms;
      seen[r.name] = true;
      if (r.dep && byName[r.dep]) return r.ms + chainTime(byName[r.dep], seen);
      return r.ms;
    }
    var chains = rows.map(function (r) { return { name: r.name, total: chainTime(r) }; }).sort(function (a, b) { return b.total - a.total; });
    var criticalMs = chains[0].total;
    var totalMs = rows.reduce(function (s, r) { return s + r.ms; }, 0);
    var depth = 0;
    function depthOf(r, seen) {
      seen = seen || {};
      if (seen[r.name]) return 0;
      seen[r.name] = true;
      return 1 + ((r.dep && byName[r.dep]) ? depthOf(byName[r.dep], seen) : 0);
    }
    rows.forEach(function (r) { depth = Math.max(depth, depthOf(r)); });
    var slowCritical = criticalMs > 1000;
    var deepChain = depth > 3;
    var score = clamp10(10 - (slowCritical ? 2 : 0) - (criticalMs > 2000 ? 2 : 0) - (deepChain ? 1 : 0) - Math.min(unknownDep, 2));
    var notes = ['موارد: ' + rows.length + ' — أطول سلسلة (المسار الحرج): ' + criticalMs + 'ms عند «' + chains[0].name + '» — عمق الاعتماد: ' + depth + ' — اعتماد مجهول: ' + unknownDep + ' — الزمن الكلي لو تسلسل كامل: ' + totalMs + 'ms'];
    if (criticalMs > 2000) notes.push('🚨 المسار الحرج فوق ثانيتين — الصفحة مش هتظهر قبل ما السلسلة دي تخلص');
    else if (slowCritical) notes.push('⚠️ المسار الحرج فوق ثانية — قصّر السلسلة أو حمّل بالتوازي');
    if (deepChain) notes.push('⚠️ عمق اعتماد ' + depth + ' — كل مستوى رحلة شبكة زيادة، اجمع أو حمّل مسبقًا');
    if (unknownDep) notes.push('⚠️ ' + unknownDep + ' اعتماد على مورد مش في القائمة — راجع الأسماء');
    if (score >= 9) notes.push('✅ المسار الحرج قصير — الصفحة بتظهر بسرعة');
    notes.push('🔧 ترتيب السلاسل اتنسخ');
    var planText = chains.map(function (c, i) { return (i + 1) + '. «' + c.name + '» — سلسلته ' + c.total + 'ms'; }).join('\n') +
      '\nهدف: قصّر سلسلة «' + chains[0].name + '» — حمّل بالتوازي أو اجمع في ملف واحد';
    return { ok: true, score: score, resources: rows.length, criticalMs: criticalMs, criticalName: chains[0].name, depth: depth, unknownDep: unknownDep, totalMs: totalMs, planText: planText, notes: notes };
  };

  // 566) شكل الروابط: رابط طويل بمعلمات كتير ومسافات بيبان مرقّع وبيتكسر في المشاركة
  L.urlShapeAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل رابط — المدقق بيقيس الطول والمعلمات والمسافات والشرطة الأخيرة'] };
    var tooLong = 0, manyParams = 0, hasSpace = 0, noHttps = 0, mixedSlash = 0, bad = [];
    var slashStyles = {};
    ls.forEach(function (u) {
      var issues = [];
      if (u.length > 100) { tooLong++; issues.push('طوله ' + u.length + ' حرف — فوق 100 بيتكسر في المشاركة'); }
      var q = u.split('?')[1] || '';
      var params = q ? q.split('#')[0].split('&').filter(Boolean).length : 0;
      if (params > 3) { manyParams++; issues.push(params + ' معلمات — فوق 3 شيل اللي مش لازم'); }
      if (/\s/.test(u)) { hasSpace++; issues.push('فيه مسافة — هتتكسر، رمّزها %20'); }
      if (/^http:\/\//i.test(u)) { noHttps++; issues.push('http غير مشفر — حوّله https'); }
      var path = u.replace(/^https?:\/\/[^/]+/i, '').split('?')[0].split('#')[0];
      var style = path.endsWith('/') ? 'slash' : 'noSlash';
      if (path.length > 1) slashStyles[style] = true;
      if (issues.length) bad.push(u + ': ' + issues.join('؛ '));
    });
    mixedSlash = Object.keys(slashStyles).length > 1 ? 1 : 0;
    var score = clamp10(10 - Math.min(tooLong, 3) - Math.min(manyParams, 2) - Math.min(hasSpace * 2, 4) - Math.min(noHttps, 2) - (mixedSlash ? 1 : 0));
    var notes = ['روابط: ' + ls.length + ' — طويلة فوق 100: ' + tooLong + ' — معلمات كتير: ' + manyParams + ' — مسافات: ' + hasSpace + ' — http: ' + noHttps + ' — شرطة أخيرة مختلطة: ' + (mixedSlash ? 'أيوه' : 'لا')];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (mixedSlash) notes.push('⚠️ روابط بشرطة أخيرة وروابط من غيرها — وحّد الشكل عشان ما يتكررش المحتوى');
    if (score >= 9) notes.push('✅ الروابط نظيفة — قصيرة ومشفرة وموحدة الشكل');
    notes.push('🔧 قائمة إصلاح الروابط اتنسخت');
    var planText = ls.map(function (u) {
      var fixed = u.replace(/\s+/g, '%20').replace(/^http:\/\//i, 'https://');
      return fixed === u ? u + ' ✓' : u + ' ← ' + fixed;
    }).join('\n');
    return { ok: true, score: score, total: ls.length, tooLong: tooLong, manyParams: manyParams, hasSpace: hasSpace, noHttps: noHttps, mixedSlash: mixedSlash, planText: planText, notes: notes };
  };

  // 567) منحنى التوتر: توتر بينزل قبل الذروة بيطفّي المشاهد، وذروة بدري بتخلي الباقي هابط
  L.tensionCurveAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | التوتر 0-10: الافتتاحية | 7'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var t = num(p[1]);
      if (t === null || t < 0 || t > 10) return;
      rows.push({ name: p[0], tension: t });
    });
    if (rows.length < 2) return { ok: false, notes: ['محتاج مشهدين على الأقل عشان المنحنى يبان — الافتتاحية | 7'] };
    var peakIdx = 0;
    rows.forEach(function (r, i) { if (r.tension > rows[peakIdx].tension) peakIdx = i; });
    var peakAt = rows.length > 1 ? peakIdx / (rows.length - 1) : 0;
    var earlyPeak = peakAt < 0.4;
    var dropsBeforePeak = 0;
    for (var i = 1; i <= peakIdx; i++) { if (rows[i].tension < rows[i - 1].tension - 1) dropsBeforePeak++; }
    var lastQuarter = rows.slice(Math.floor(rows.length * 0.75));
    var flatEnding = lastQuarter.length > 0 && Math.max.apply(null, lastQuarter.map(function (r) { return r.tension; })) < 4 && peakIdx < rows.length - 1;
    var noPeak = rows[peakIdx].tension < 7;
    var score = clamp10(10 - (earlyPeak ? 2 : 0) - Math.min(dropsBeforePeak, 3) - (flatEnding ? 1 : 0) - (noPeak ? 2 : 0));
    var notes = ['مشاهد: ' + rows.length + ' — الذروة عند «' + rows[peakIdx].name + '» (توتر ' + rows[peakIdx].tension + '، موضع ' + Math.round(peakAt * 100) + '%) — هبوطات قبل الذروة: ' + dropsBeforePeak + ' — ذروة بدري: ' + (earlyPeak ? 'أيوه' : 'لا') + ' — نهاية هابطة: ' + (flatEnding ? 'أيوه' : 'لا')];
    if (noPeak) notes.push('🚨 أعلى توتر ' + rows[peakIdx].tension + ' بس — مفيش ذروة حقيقية تشد المشاهد');
    if (earlyPeak) notes.push('⚠️ الذروة قبل 40% من الشورت — اللي بعدها هيبان هابط مهما كان حلو');
    if (dropsBeforePeak) notes.push('⚠️ ' + dropsBeforePeak + ' هبوط توتر قبل الذروة — التوتر بيتصاعد، ما بينزلش في النص');
    if (flatEnding) notes.push('⚠️ الربع الأخير توتره تحت 4 بعد الذروة — اقفل بحاجة تشد أو قصّر الذيل');
    if (score >= 9) notes.push('✅ المنحنى بيتصاعد لذروة متأخرة — المشاهد مشدود لآخر ثانية');
    notes.push('🔧 منحنى التوتر اتنسخ');
    var planText = rows.map(function (r, i) { return (i + 1) + '. ' + r.name + ' — توتر ' + r.tension + (i === peakIdx ? ' ★ الذروة' : ''); }).join('\n');
    return { ok: true, score: score, scenes: rows.length, peakName: rows[peakIdx].name, peakTension: rows[peakIdx].tension, peakAtPct: Math.round(peakAt * 100), earlyPeak: earlyPeak, dropsBeforePeak: dropsBeforePeak, flatEnding: flatEnding, noPeak: noPeak, planText: planText, notes: notes };
  };

  // 568) تطابق الوصف والصورة: وصف بيذكر عنصر مش في الصورة أو عنصر في الصورة بلا ذكر بيبان توليد مرقّع
  L.sceneDescriptionMatch = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — الوصف | عناصر الصورة مفصولة بفاصلة: بطل عند البير | بطل، بير'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var elements = p[1].split(/[،,]+/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (!elements.length) return;
      var desc = p[0];
      var missing = elements.filter(function (e) { return desc.indexOf(e) < 0; });
      rows.push({ desc: desc, elements: elements, missing: missing });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — بطل عند البير | بطل، بير'] };
    var totalElements = rows.reduce(function (s, r) { return s + r.elements.length; }, 0);
    var totalMissing = rows.reduce(function (s, r) { return s + r.missing.length; }, 0);
    var matchPct = totalElements ? Math.round((totalElements - totalMissing) / totalElements * 100) : 100;
    var badScenes = rows.filter(function (r) { return r.missing.length > 0; }).length;
    var score = clamp10(10 - Math.min(totalMissing, 4) - Math.min(badScenes, 3));
    var notes = ['مشاهد: ' + rows.length + ' — عناصر صورة: ' + totalElements + ' — عناصر بلا ذكر في الوصف: ' + totalMissing + ' — نسبة التطابق: ' + matchPct + '%'];
    rows.forEach(function (r, i) { if (r.missing.length) notes.push('🚨 مشهد ' + (i + 1) + ': عناصر مش مذكورة في الوصف — ' + r.missing.join('، ')); });
    if (score >= 9) notes.push('✅ الوصف بيغطي عناصر الصورة — البرومبت والصورة ماشيين مع بعض');
    notes.push('🔧 قائمة العناصر الناقصة اتنسخت');
    var planText = rows.map(function (r, i) {
      return 'مشهد ' + (i + 1) + ': ' + (r.missing.length ? 'ضيف للوصف: ' + r.missing.join('، ') : 'متطابق ✓');
    }).join('\n');
    return { ok: true, score: score, scenes: rows.length, totalElements: totalElements, totalMissing: totalMissing, matchPct: matchPct, badScenes: badScenes, planText: planText, notes: notes };
  };

  // 569) عنصر بيتنقر بالماوس بس ومش بيوصله التاب بيقفل الباب على مستخدم الكيبورد
  L.liveKeyboardAccess = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على عناصر الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش عناصر تفاعلية في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var unreachable = 0, noRole = 0, negTab = 0, bad = [];
    samples.forEach(function (s) {
      if (!s.focusable) { unreachable++; bad.push(s.name + ': مش بيوصل بالتاب — ضيف tabindex="0"'); }
      else if (!s.hasRole && s.needsRole) { noRole++; bad.push(s.name + ': بيوصل بالتاب بس بلا role — قارئ الشاشة مش عارف ده إيه'); }
      if (s.tabIndex != null && s.tabIndex < 0 && s.interactive) { negTab++; bad.push(s.name + ': tabindex سالب على عنصر تفاعلي — بره ترتيب التاب'); }
    });
    var score = clamp10(10 - Math.min(unreachable * 2, 6) - Math.min(noRole, 2) - Math.min(negTab, 2));
    var notes = ['عناصر تفاعلية: ' + samples.length + ' — مش بتوصل بالكيبورد: ' + unreachable + ' — بلا role: ' + noRole + ' — tabindex سالب: ' + negTab];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ كل العناصر بتوصل بالكيبورد — التنقل بالتاب شغال');
    notes.push('🔧 قائمة إصلاح الوصول اتنسخت');
    var planText = samples.map(function (s) {
      var fixes = [];
      if (!s.focusable) fixes.push('tabindex="0"');
      if (s.needsRole && !s.hasRole) fixes.push('role مناسب (button مثلًا)');
      if (s.tabIndex != null && s.tabIndex < 0 && s.interactive) fixes.push('شيل tabindex السالب');
      return s.name + ': ' + (fixes.length ? 'ضيف ' + fixes.join(' + ') : 'سليم');
    }).join('\n');
    return { ok: true, score: score, total: samples.length, unreachable: unreachable, noRole: noRole, negTab: negTab, planText: planText, notes: notes };
  };

  // 570) UUID: معرف مكسور الصيغة بيوقع الربط بين الأنظمة وبيبان متأخر
  L.uuidAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل UUID — مثال: 550e8400-e29b-41d4-a716-446655440000'] };
    var tokens = src.split(/[\n,،\s]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج UUID واحد على الأقل'] };
    var badFormat = 0, badVersion = 0, badVariant = 0, dupes = 0, bad = [], seen = {}, normalized = [];
    tokens.forEach(function (tk) {
      var clean = tk.replace(/[{}]/g, '');
      var m = clean.match(/^([0-9a-fA-F]{8})-([0-9a-fA-F]{4})-([0-9a-fA-F]{4})-([0-9a-fA-F]{4})-([0-9a-fA-F]{12})$/);
      if (!m) { badFormat++; bad.push('«' + tk + '»: صيغة مكسورة — لازم 8-4-4-4-12 خانات hex'); return; }
      var version = m[3].charAt(0);
      if ('12345'.indexOf(version) < 0) { badVersion++; bad.push('«' + tk + '»: رقم إصدار «' + version + '» مش 1-5'); }
      var variant = m[4].charAt(0).toLowerCase();
      if ('89ab'.indexOf(variant) < 0) { badVariant++; bad.push('«' + tk + '»: خانة variant «' + variant + '» مش 8/9/a/b'); }
      var norm = clean.toLowerCase();
      if (seen[norm]) { dupes++; bad.push('«' + tk + '»: مكرر — معرفين زي بعض بيكسروا التفرد'); }
      seen[norm] = true;
      if (normalized.indexOf(norm) < 0) normalized.push(norm);
    });
    var score = clamp10(10 - Math.min(badFormat * 2, 6) - Math.min(badVersion, 2) - Math.min(badVariant, 2) - Math.min(dupes, 2));
    var notes = ['معرفات: ' + tokens.length + ' — صيغة مكسورة: ' + badFormat + ' — إصدار غلط: ' + badVersion + ' — variant غلط: ' + badVariant + ' — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ المعرفات سليمة — الصيغة والإصدار والتفرد تمام');
    var planText = normalized.join('\n');
    if (planText) notes.push('🔧 المعرفات المطبّعة اتنسخت');
    return { ok: true, score: score, total: tokens.length, badFormat: badFormat, badVersion: badVersion, badVariant: badVariant, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta106panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 564–570'); h.style.flex = '1';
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

  tool('564) مدقق وضوح مرجع الضمائر (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل جملة:\nهو دخل البيت\nالبطل شاف النور'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق مرجع الضمائر'); var o = out(s);
    b.onclick = function () { var r = L.pronounReferenceAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة الجمل المعلّمة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('565) مخطط المسار الحرج للتحميل (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مورد — الاسم | الزمن ms | بيعتمد على:\nHTML | 100 | -\nCSS | 80 | HTML'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب المسار الحرج'); var o = out(s);
    b.onclick = function () { var r = L.criticalPathPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'ترتيب السلاسل اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('566) مدقق شكل روابط الصفحات (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رابط:\nhttps://example.com/page'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق شكل الروابط'); var o = out(s);
    b.onclick = function () { var r = L.urlShapeAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة إصلاح الروابط اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('567) مدقق منحنى تصاعد التوتر (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | التوتر 0-10:\nالافتتاحية | 7\nالذروة | 10'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق منحنى التوتر'); var o = out(s);
    b.onclick = function () { var r = L.tensionCurveAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'منحنى التوتر اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('568) مدقق تطابق وصف المشهد والصورة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — الوصف | عناصر الصورة:\nبطل عند البير | بطل، بير، فانوس'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق تطابق الوصف'); var o = out(s);
    b.onclick = function () { var r = L.sceneDescriptionMatch(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة العناصر الناقصة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('569) فحص الوصول بلوحة المفاتيح على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الوصول بالكيبورد'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('button, a, input, select, textarea, [onclick], [tabindex]');
      for (var i = 0; i < els.length; i++) {
        var e = els[i];
        if (wrap.contains(e)) continue;
        var tag = e.tagName.toLowerCase();
        var native = (tag === 'button' || tag === 'input' || tag === 'select' || tag === 'textarea' || (tag === 'a' && e.hasAttribute('href')));
        var ti = e.hasAttribute('tabindex') ? parseInt(e.getAttribute('tabindex'), 10) : null;
        var focusable = native ? (ti === null || ti >= 0) : (ti !== null && ti >= 0);
        var name = e.id ? tag + '#' + e.id : (tag + ' ' + (i + 1));
        samples.push({ name: name, focusable: focusable, hasRole: e.hasAttribute('role') || native, needsRole: !native, tabIndex: ti, interactive: true });
      }
      var r = L.liveKeyboardAccess(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح الوصول اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('570) مدقق معرفات UUID (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل UUID:\n550e8400-e29b-41d4-a716-446655440000'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق المعرفات'); var o = out(s);
    b.onclick = function () { var r = L.uuidAudit(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'المعرفات المطبّعة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta106drawerSec')) return;
    var sec = el('div'); sec.id = 'ta106drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 564–570');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta106drawerSec')) clearInterval(iv); }, 500);
})();
