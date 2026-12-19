// ta-pro111-v1 — hourly 2026-12-19 03:55 Cairo: items 599-605
// 599 weak verb audit (quality: مدقق قوة الأفعال),
// 600 critical CSS plan (speed: مخطط CSS الحرج),
// 601 JSON-LD audit (browsing: مدقق بيانات JSON-LD),
// 602 camera angle variety (production: مدقق تنوع زوايا الكاميرا),
// 603 title promise audit (production: مدقق وعد العنوان),
// 604 live disabled buttons (interface: فحص الأزرار المعطلة حي),
// 605 ISBN audit (tools: مدقق أرقام ISBN).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro111-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function stripDia(s) { return String(s || '').replace(/[\u064B-\u0652\u0640]/g, ''); }
  function normWord(w) {
    var t = stripDia(String(w || '')).replace(/[.!؟?،,؛:«»"''“”‘’()\[\]{}<>|/\\\-–—…]/g, '').trim();
    t = t.replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
    return t;
  }

  // 599) قوة الأفعال: كان وأخواتها بيوصفوا الحالة بدل ما يحرّكوا الحدث
  L.weakVerbAudit = function (text) {
    var sentences = lines(text);
    if (!sentences.length) return { ok: false, notes: ['سطر لكل جملة — المدقق بيقيس الأفعال الضعيفة ونسبتها وتتابعها'] };
    var WEAK = ['كان', 'كانت', 'أصبح', 'أصبحت', 'صار', 'بات', 'ظل', 'يبدو', 'يعد'].map(normWord);
    var weakCount = 0, weakSentences = 0, flags = [];
    sentences.forEach(function (s) {
      var toks = s.split(/\s+/).map(normWord).filter(Boolean);
      var hits = toks.filter(function (t) { return WEAK.indexOf(t) >= 0; }).length;
      weakCount += hits;
      flags.push(hits > 0);
      if (hits > 0) weakSentences++;
    });
    var weakPct = Math.round(weakSentences / sentences.length * 100);
    var consecutive = 0;
    for (var i = 1; i < flags.length; i++) { if (flags[i] && flags[i - 1]) consecutive++; }
    var score = clamp10(10 - (weakPct > 40 && sentences.length >= 4 ? 3 : weakPct > 25 && sentences.length >= 4 ? 1 : 0) - Math.min(consecutive, 2));
    var notes = ['جمل: ' + sentences.length + ' — أفعال ضعيفة: ' + weakCount + ' — نسبة: ' + weakPct + '% — جمل ضعيفة متتالية: ' + consecutive];
    if (weakPct > 40 && sentences.length >= 4) notes.push('⚠️ أكتر من 40% من الجمل بأفعال ضعيفة — النص بيوصف بدل ما يحرّك، بدّل كان/أصبح بفعل حدث');
    else if (weakPct > 25 && sentences.length >= 4) notes.push('⚠️ الأفعال الضعيفة فوق الربع — خففها في الجمل المعلّمة');
    if (consecutive) notes.push('⚠️ ' + consecutive + ' جملة ضعيفة ورا بعض — فك التتابع بفعل قوي');
    if (score >= 9) notes.push('✅ الأفعال شايلة الحدث — النص بيتحرك مش بيوصف');
    notes.push('🔧 الجمل المعلّمة بـ ✎ اتنسخت — راجعها وبدّل الفعل الضعيف');
    var planText = sentences.map(function (s, idx) { return (flags[idx] ? '✎ ' : '') + s; }).join('\n');
    return { ok: true, score: score, sentences: sentences.length, weakCount: weakCount, weakPct: weakPct, consecutive: consecutive, planText: planText, notes: notes };
  };

  // 600) CSS الحرج: كل KB غير حرج بيأخر أول رسم على شبكة بطيئة
  L.criticalCssPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل ملف — الاسم | الحجم KB | حرج؟: main.css | 45 | أيوه'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var kb = num(p[1]);
      if (kb === null || kb < 0) return;
      var critical = p.length >= 3 ? /أيوه|نعم|yes|true/i.test(p[2]) : false;
      rows.push({ name: p[0], kb: kb, critical: critical });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج ملف مفهوم على الأقل — main.css | 45 | أيوه'] };
    var totalKB = r1(rows.reduce(function (s, r) { return s + r.kb; }, 0));
    var criticalKB = r1(rows.filter(function (r) { return r.critical; }).reduce(function (s, r) { return s + r.kb; }, 0));
    var deferrableKB = r1(totalKB - criticalKB);
    var savingMs = Math.round(deferrableKB * 0.8);
    var heavyCritical = rows.filter(function (r) { return r.critical && r.kb > 50; }).length;
    var score = clamp10(10 - (criticalKB > 100 ? 2 : criticalKB > 60 ? 1 : 0) - Math.min(heavyCritical, 2) - (deferrableKB > 150 ? 1 : 0));
    var notes = ['ملفات: ' + rows.length + ' — حرج: ' + criticalKB + ' KB — قابل للتأجيل: ' + deferrableKB + ' KB — توفير مقدر: ~' + savingMs + 'ms — حرج تقيل فوق 50KB: ' + heavyCritical];
    if (criticalKB > 100) notes.push('🚨 الحرج فوق 100KB — أول رسم هيتأخر، صغّر الحرج للي فوق الطية بس');
    else if (criticalKB > 60) notes.push('⚠️ الحرج فوق 60KB — راجع اللي ممكن يطلع منه');
    if (heavyCritical) notes.push('⚠️ ' + heavyCritical + ' ملف حرج فوق 50KB — قسّمه: الحرج inline والباقي مؤجل');
    if (deferrableKB > 150) notes.push('⚠️ القابل للتأجيل فوق 150KB — تأجيله هيكسب ~' + savingMs + 'ms على 4G بطيئة');
    if (score >= 9) notes.push('✅ الحرج خفيف — أول رسم سريع والتأجيل محسوب');
    notes.push('🔧 خطة التأجيل والتقسيم اتنسخت');
    var planLines = [];
    rows.filter(function (r) { return !r.critical; }).forEach(function (r) {
      planLines.push('أجّل: ' + r.name + ' (' + r.kb + ' KB) — توفير ~' + Math.round(r.kb * 0.8) + 'ms');
    });
    rows.filter(function (r) { return r.critical && r.kb > 50; }).forEach(function (r) {
      planLines.push('قسّم: ' + r.name + ' (' + r.kb + ' KB) — حرج تقيل فوق 50KB');
    });
    var planText = planLines.length ? planLines.join('\n') : 'لا تأجيل ولا تقسيم مطلوب — الحرج خفيف ✓';
    return { ok: true, score: score, totalKB: totalKB, criticalKB: criticalKB, deferrableKB: deferrableKB, savingMs: savingMs, heavyCritical: heavyCritical, planText: planText, notes: notes };
  };

  // 601) JSON-LD: كتلة ناقصة @type أو @context بتضيع من نتائج البحث الغنية
  L.jsonLdAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML فيه JSON-LD أو JSON خام — المدقق بيقيس @type و @context والاسم'] };
    var rawBlocks = [];
    var re = /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    var m;
    while ((m = re.exec(src)) !== null) rawBlocks.push(m[1].trim());
    if (!rawBlocks.length) {
      var trimmed = src.trim();
      if (trimmed.charAt(0) === '{' || trimmed.charAt(0) === '[') rawBlocks.push(trimmed);
      else return { ok: false, notes: ['مفيش JSON-LD في النص — الصق كتلة <script type="application/ld+json"> أو JSON خام'] };
    }
    var objects = [], parseErrors = 0;
    rawBlocks.forEach(function (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) parsed.forEach(function (o) { objects.push(o); });
        else objects.push(parsed);
      } catch (e) { parseErrors++; objects.push(null); }
    });
    var blocks = objects.length;
    var missingType = 0, missingContext = 0, missingName = 0;
    var NEED_NAME = ['Article', 'Product', 'VideoObject'];
    objects.forEach(function (o) {
      if (!o || typeof o !== 'object') return;
      var type = o['@type'];
      if (!type) missingType++;
      if (!o['@context']) missingContext++;
      if (type && NEED_NAME.indexOf(type) >= 0 && !o.name && !o.headline) missingName++;
    });
    var score = clamp10(10 - Math.min(parseErrors * 3, 6) - Math.min(missingType * 2, 4) - Math.min(missingContext, 2) - Math.min(missingName, 2));
    var notes = ['كتل: ' + blocks + ' — أخطاء تحليل: ' + parseErrors + ' — ناقص @type: ' + missingType + ' — ناقص @context: ' + missingContext + ' — ناقص اسم/عنوان: ' + missingName];
    if (parseErrors) notes.push('🚨 ' + parseErrors + ' كتلة JSON مش سليمة — محرك البحث بيتجاهلها كلها');
    if (missingType) notes.push('🚨 كتلة بلا @type — جوجل مش عارف دي إيه');
    if (missingContext) notes.push('⚠️ كتلة بلا @context — ضيف https://schema.org');
    if (missingName) notes.push('⚠️ كتلة Article/Product/VideoObject بلا name أو headline');
    if (score >= 9) notes.push('✅ البيانات المنظمة سليمة — جاهزة للنتائج الغنية');
    notes.push('🔧 هيكل JSON-LD المصحح اتنسخ');
    var planText = objects.map(function (o) {
      var type = (o && o['@type']) || 'Article';
      var name = (o && (o.name || o.headline)) || 'اسم هنا';
      var skel = { '@context': 'https://schema.org', '@type': type, name: name };
      if (type === 'Article') skel.headline = name;
      return JSON.stringify(skel, null, 2);
    }).join('\n\n');
    return { ok: true, score: score, blocks: blocks, parseErrors: parseErrors, missingType: missingType, missingContext: missingContext, missingName: missingName, planText: planText, notes: notes };
  };

  // 602) تنوع الزوايا: نفس الزاوية ورا بعض بتخلي المشهد يبان صورة ثابتة
  L.cameraAngleVariety = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | الزاوية: 1 | واسعة'] };
    function angleOf(raw) {
      var t = normWord(raw);
      if (/قريبه\s*جدا/.test(t)) return 'قريبة جدًا';
      if (/من\s*فوق/.test(t)) return 'من فوق';
      if (/من\s*تحت/.test(t)) return 'من تحت';
      if (/واسعه/.test(t)) return 'واسعة';
      if (/متوسطه/.test(t)) return 'متوسطة';
      if (/قريبه/.test(t)) return 'قريبة';
      return null;
    }
    var shots = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2) return;
      var a = angleOf(p[1]);
      if (!a) return;
      shots.push({ scene: p[0], angle: a });
    });
    if (!shots.length) return { ok: false, notes: ['محتاج مشهد بزاوية مفهومة على الأقل — 1 | واسعة'] };
    var counts = {};
    shots.forEach(function (s) { counts[s.angle] = (counts[s.angle] || 0) + 1; });
    var distinct = Object.keys(counts).length;
    var maxCount = Math.max.apply(null, Object.keys(counts).map(function (k) { return counts[k]; }));
    var dominantPct = Math.round(maxCount / shots.length * 100);
    var maxRun = 1, runStart = 0, curRun = 1, curStart = 0;
    for (var i = 1; i < shots.length; i++) {
      if (shots[i].angle === shots[i - 1].angle) { curRun++; }
      else { curRun = 1; curStart = i; }
      if (curRun > maxRun) { maxRun = curRun; runStart = curStart; }
    }
    var score = clamp10(10 - (maxRun >= 4 ? 3 : maxRun === 3 ? 1 : 0) - (dominantPct > 60 && shots.length >= 5 ? 2 : 0) - (distinct === 1 && shots.length >= 3 ? 2 : 0));
    var notes = ['مشاهد: ' + shots.length + ' — زوايا مميزة: ' + distinct + ' — أطول تتابع: ' + maxRun + ' — الزاوية الغالبة: ' + dominantPct + '%'];
    if (maxRun >= 4) notes.push('⚠️ ' + maxRun + ' مشهد بنفس الزاوية ورا بعض — العين هتمل، بدّل الزاوية في النص');
    else if (maxRun === 3) notes.push('⚠️ 3 مشاهد بنفس الزاوية ورا بعض — كسر التتابع بزاوية مختلفة');
    if (dominantPct > 60 && shots.length >= 5) notes.push('⚠️ زاوية واحدة واخدة أكتر من 60% من المشاهد');
    if (distinct === 1 && shots.length >= 3) notes.push('🚨 كل المشاهد بزاوية واحدة — مفيش تنوع بصري خالص');
    if (score >= 9) notes.push('✅ التنوع مضبوط — كل مشهد له زاويته');
    notes.push('🔧 اقتراح تدوير الزوايا اتنسخ');
    var planText;
    if (maxRun >= 2) {
      var runAngle = shots[runStart].angle;
      var alt = runAngle === 'قريبة' ? ['متوسطة', 'قريبة'] : ['قريبة', 'متوسطة'];
      var planLines = [];
      for (var j = 1; j < maxRun; j++) {
        var sc = shots[runStart + j];
        var label = /مشهد/.test(sc.scene) ? sc.scene : 'مشهد ' + sc.scene;
        planLines.push(label + ': زاوية مقترحة ' + alt[(j - 1) % 2]);
      }
      planText = planLines.join('\n');
    } else {
      planText = 'لا تتابع طويل — التنوع كافي ✓';
    }
    return { ok: true, score: score, shots: shots.length, distinct: distinct, maxRun: maxRun, dominantPct: dominantPct, planText: planText, notes: notes };
  };

  // 603) وعد العنوان: عنوان بيعد بحاجة مش في أول 3 ثوانٍ بيخسر المشاهد فورًا
  L.titlePromiseAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['أول سطر العنوان وبعده وصف أول 3 ثوانٍ — أو: العنوان: ...'] };
    var title = '', scenes = [], titleIdx = -1;
    for (var i = 0; i < ls.length; i++) {
      var mm = ls[i].match(/^العنوان\s*[:|]\s*(.+)$/);
      if (mm) { title = mm[1].trim(); titleIdx = i; break; }
    }
    if (titleIdx >= 0) scenes = ls.filter(function (_, idx) { return idx !== titleIdx; });
    else { title = ls[0]; scenes = ls.slice(1); }
    if (!title || !scenes.length) return { ok: false, notes: ['محتاج عنوان ووصف مشهد واحد على الأقل لأول 3 ثوانٍ'] };
    var STOP = ['في', 'من', 'إلى', 'على', 'عن', 'ما', 'لا', 'هو', 'هي', 'اللي', 'ده', 'دي'].map(normWord);
    function matchKey(w) {
      var t = normWord(w);
      if (t.length > 3 && t.indexOf('ال') === 0) t = t.slice(2);
      return t;
    }
    var titleWords = [], seenW = {};
    title.split(/\s+/).forEach(function (w) {
      var clean = stripDia(w).replace(/[.!؟?،,؛:«»"''“”‘’()\[\]{}<>|/\\\-–—…]/g, '').trim();
      if (clean.length < 3) return;
      if (STOP.indexOf(normWord(clean)) >= 0) return;
      var k = matchKey(clean);
      if (seenW[k]) return;
      seenW[k] = true;
      titleWords.push({ raw: clean, key: k });
    });
    if (!titleWords.length) return { ok: false, notes: ['العنوان بلا كلمات محتوى مفهومة — اكتب عنوانًا بكلمات حقيقية'] };
    var sceneKeys = {};
    scenes.join(' ').split(/\s+/).forEach(function (w) { var k = matchKey(w); if (k) sceneKeys[k] = true; });
    var matchedWords = titleWords.filter(function (tw) { return sceneKeys[tw.key]; });
    var missingWords = titleWords.filter(function (tw) { return !sceneKeys[tw.key]; });
    var matched = matchedWords.length;
    var matchPct = Math.round(matched / titleWords.length * 100);
    var promiseKept = matchPct >= 50;
    var titleNorm = ' ' + title.split(/\s+/).map(normWord).join(' ') + ' ';
    var moralBurn = 0;
    ['العبره', 'الدرس', 'تعلم', 'المغزي'].forEach(function (mw) { if (titleNorm.indexOf(' ' + mw + ' ') >= 0 || titleNorm.indexOf(' ' + mw) >= 0) moralBurn++; });
    if (/النهايه\s+السعيده/.test(titleNorm)) moralBurn++;
    var score = clamp10(10 - (matchPct < 50 ? 3 : matchPct < 75 ? 1 : 0) - Math.min(moralBurn * 2, 4));
    var notes = ['كلمات الوعد: ' + titleWords.length + ' — حاضرة في أول 3 ثوانٍ: ' + matched + ' — تطابق الوعد: ' + matchPct + '% — حرق مغزى: ' + moralBurn];
    if (matchPct < 50) notes.push('🚨 أقل من نص وعد العنوان ظاهر في أول 3 ثوانٍ — المشاهد هيحس إنه اتخدع ويطلع');
    else if (matchPct < 75) notes.push('⚠️ جزء من الوعد غايب من أول 3 ثوانٍ — قرّب الكلمات الغايبة للمشهد الأول');
    if (moralBurn) notes.push('⚠️ العنوان بيحرق المغزى (' + moralBurn + ') — سيب العبرة للنهاية وخلي العنوان سؤال مفتوح');
    if (score >= 9) notes.push('✅ الوعد حاضر من أول ثانية — العنوان والمشهد بيقولوا نفس الحاجة');
    notes.push('🔧 قائمة الكلمات الغايبة اتنسخت');
    var planText = 'كلمات الوعد الغايبة من أول 3 ثوانٍ: ' + (missingWords.length ? missingWords.map(function (tw) { return tw.raw; }).join('، ') : 'لا شيء — الوعد حاضر كامل ✓');
    return { ok: true, score: score, titleWords: titleWords.length, matched: matched, matchPct: matchPct, promiseKept: promiseKept, moralBurn: moralBurn, planText: planText, notes: notes };
  };

  // 604) زر معطل بلا سبب بيبان عطل، مش حالة مقصودة
  L.liveDisabledScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على أزرار الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش أزرار في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var disabled = 0, unexplainedList = [];
    samples.forEach(function (s) {
      if (!s.disabled) return;
      disabled++;
      if (!s.hasReason) unexplainedList.push(s.label || 'زر بلا اسم');
    });
    var unexplained = unexplainedList.length;
    var score = clamp10(10 - Math.min(unexplained * 2, 6));
    var notes = ['أزرار: ' + samples.length + ' — معطلة: ' + disabled + ' — معطلة بلا سبب: ' + unexplained];
    unexplainedList.slice(0, 6).forEach(function (lb) { notes.push('🚨 «' + lb + '»: معطل بلا سبب — المستخدم مش فاهم ليه مش شغال'); });
    if (score >= 9) notes.push('✅ كل زر معطل له سبب واضح — الحالات مقروءة');
    notes.push('🔧 قائمة إصلاح الأزرار اتنسخت');
    var planText = unexplained ? unexplainedList.map(function (lb) { return lb + ': ضيف سبب التعطيل (title أو نص توضيحي)'; }).join('\n') : 'لا أزرار معطلة بلا سبب ✓';
    return { ok: true, score: score, total: samples.length, disabled: disabled, unexplained: unexplained, planText: planText, notes: notes };
  };

  // 605) ISBN: رقم غلط بيضيع الكتاب من الكتالوجات والمتاجر
  L.isbnAudit = function (text) {
    var src = String(text || '').replace(/ISBN/gi, ' ');
    var tokens = src.split(/[\s,،;؛]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['سطر لكل ISBN — مثال: 9780306406157'] };
    function check13(d) {
      var sum = 0;
      for (var i = 0; i < 12; i++) sum += parseInt(d[i], 10) * (i % 2 === 0 ? 1 : 3);
      return (10 - (sum % 10)) % 10 === parseInt(d[12], 10);
    }
    function check10(d) {
      var sum = 0;
      for (var i = 0; i < 10; i++) sum += (d[i] === 'X' ? 10 : parseInt(d[i], 10)) * (10 - i);
      return sum % 11 === 0;
    }
    var valid = 0, invalid = 0, dupes = 0, badChecksum = 0, seen = {}, validList = [], bad = [];
    tokens.forEach(function (tk) {
      var d = digits(tk).replace(/[-\s]/g, '').toUpperCase();
      var isValid = false, checksumBad = false;
      if (/^\d{13}$/.test(d) && (d.indexOf('978') === 0 || d.indexOf('979') === 0)) {
        isValid = check13(d); checksumBad = !isValid;
      } else if (/^\d{9}[\dX]$/.test(d)) {
        isValid = check10(d); checksumBad = !isValid;
      }
      if (seen[d]) { dupes++; bad.push('«' + d + '»: مكرر'); }
      seen[d] = true;
      if (isValid) { valid++; if (validList.indexOf(d) < 0) validList.push(d); }
      else { invalid++; if (checksumBad) { badChecksum++; bad.push('«' + d + '»: رقم التحقق غلط'); } else bad.push('«' + tk + '»: صيغة مش ISBN سليمة'); }
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(dupes, 2));
    var notes = ['أرقام: ' + tokens.length + ' — صالحة: ' + valid + ' — غير صالحة: ' + invalid + ' — مكررة: ' + dupes + ' — رقم تحقق غلط: ' + badChecksum];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ الأرقام سليمة — الكتالوج هيقبلها');
    var planText = validList.join('\n');
    if (planText) notes.push('🔧 الأرقام الصالحة اتنسخت');
    return { ok: true, score: score, total: tokens.length, valid: valid, invalid: invalid, dupes: dupes, badChecksum: badChecksum, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta111panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 599–605'); h.style.flex = '1';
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

  tool('599) مدقق قوة الأفعال (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل جملة:\nالبطل جرى بسرعة.\nكان الجو هادئًا.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق قوة الأفعال'); var o = out(s);
    b.onclick = function () { var r = L.weakVerbAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الجمل المعلّمة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('600) مخطط CSS الحرج (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ملف — الاسم | الحجم KB | حرج؟:\nmain.css | 45 | أيوه'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب CSS الحرج'); var o = out(s);
    b.onclick = function () { var r = L.criticalCssPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التأجيل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('601) مدقق بيانات JSON-LD (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق كتلة JSON-LD أو JSON خام:\n{"@context":"https://schema.org","@type":"Article","headline":"عنوان"}'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق JSON-LD'); var o = out(s);
    b.onclick = function () { var r = L.jsonLdAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'هيكل JSON-LD المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('602) مدقق تنوع زوايا الكاميرا (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الزاوية:\n1 | واسعة\n2 | قريبة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق زوايا الكاميرا'); var o = out(s);
    b.onclick = function () { var r = L.cameraAngleVariety(t.value); scored(o, r); if (r.ok) copy(r.planText, 'اقتراح تدوير الزوايا اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('603) مدقق وعد العنوان (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'أول سطر العنوان وبعده وصف أول 3 ثوانٍ:\nالقط ضاع في السوق\nقط صغير يجري وسط السوق'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق وعد العنوان'); var o = out(s);
    b.onclick = function () { var r = L.titlePromiseAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الكلمات الغايبة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('604) فحص الأزرار المعطلة على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الأزرار المعطلة'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('button, input[type="button"], input[type="submit"]');
      for (var i = 0; i < els.length; i++) {
        var e = els[i];
        if (wrap.contains(e)) continue;
        var label = (e.textContent || '').trim() || e.value || e.getAttribute('aria-label') || e.id || 'زر';
        samples.push({ label: label, disabled: !!e.disabled, hasReason: !!e.title || !!e.getAttribute('aria-describedby') });
      }
      var r = L.liveDisabledScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح الأزرار اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('605) مدقق أرقام ISBN (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ISBN:\n9780306406157\n0306406152'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق ISBN'); var o = out(s);
    b.onclick = function () { var r = L.isbnAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الأرقام الصالحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta111drawerSec')) return;
    var sec = el('div'); sec.id = 'ta111drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 599–605');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta111drawerSec')) clearInterval(iv); }, 500);
})();
