// ta-pro83-v1 — hourly 2026-12-17 13:26 Cairo: items 403-409
// 403 argument order audit (quality: مدقق ترتيب الحجة),
// 404 resource priority planner (speed: مخطط أولويات الموارد),
// 405 OpenGraph share-tags audit (browsing: مدقق وسوم المشاركة),
// 406 lighting continuity audit (production: مدقق استمرارية الإضاءة),
// 407 head/tail silence trim planner (production: مخطط قص صمت البداية والنهاية),
// 408 nested scroll-trap scan (interface: فحص التمرير المتداخل),
// 409 CSS rule audit (tools: مدقق قواعد CSS).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro83-v1';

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
  function hasAny(norm, words) {
    var toks = norm.split(' ');
    for (var i = 0; i < words.length; i++) {
      if (words[i].indexOf(' ') !== -1) { if (norm.indexOf(words[i]) !== -1) return true; }
      else if (toks.indexOf(words[i]) !== -1) return true;
    }
    return false;
  }

  // 403) ترتيب الحجة: نتيجة قبل دليلها قفزة بتضعف أي رد مهما صحّت
  var EV_WORDS = ['لان', 'بسبب', 'مثال', 'دليل', 'دراسه', 'حسب', 'قياس', 'بيانات', 'تجربه', 'because', 'example', 'data', 'study', 'measured'];
  var CONC_WORDS = ['لذلك', 'اذن', 'بالتالي', 'النتيجه', 'الخلاصه', 'نستنتج', 'therefore', 'thus', 'conclusion'];
  L.argumentOrder = function (text) {
    var ls = lines(text);
    if (ls.length < 3) return { ok: false, notes: ['الصق الحجة — جملة في كل سطر، 3 جمل على الأقل: ادعاء ثم دليل ثم نتيجة'] };
    var kinds = ls.map(function (ln) {
      var n = normAr(ln);
      if (hasAny(n, CONC_WORDS)) return 'conclusion';
      if (/\d/.test(digits(ln)) || ln.indexOf('%') !== -1 || hasAny(n, EV_WORDS)) return 'evidence';
      return 'claim';
    });
    var evidence = kinds.filter(function (k) { return k === 'evidence'; }).length;
    var conclusions = kinds.filter(function (k) { return k === 'conclusion'; }).length;
    var claims = kinds.length - evidence - conclusions;
    var firstEv = kinds.indexOf('evidence'); firstEv = firstEv === -1 ? null : firstEv + 1;
    var firstConc = kinds.indexOf('conclusion'); firstConc = firstConc === -1 ? null : firstConc + 1;
    var jump = firstEv !== null && firstConc !== null && firstConc < firstEv;
    var noEvidence = evidence === 0;
    var noConclusion = conclusions === 0;
    var evRatio = r1(evidence / kinds.length * 100);
    var weakEvidence = !noEvidence && evRatio < 30;
    var openEnd = kinds[kinds.length - 1] !== 'conclusion';
    var score = clamp10(10 - (jump ? 3 : 0) - (noEvidence ? 3 : 0) - (noConclusion ? 2 : 0) - (weakEvidence ? 1.5 : 0) - (openEnd ? 1 : 0));
    var notes = ['جمل: ' + kinds.length + ' — ادعاءات: ' + claims + ' — أدلة: ' + evidence + ' (' + evRatio + '%) — نتائج: ' + conclusions];
    if (jump) notes.push('🚨 قفزة للنتيجة: النتيجة في الجملة ' + firstConc + ' قبل أول دليل في الجملة ' + firstEv + ' — قدّم الدليل أو أخّر النتيجة');
    if (noEvidence) notes.push('❌ بلا أدلة: مفيش رقم ولا مثال ولا مصدر يسند الادعاءات');
    if (noConclusion) notes.push('⚠️ بلا خلاصة: الحجة بتخلص من غير نتيجة معلنة — القارئ هيستنتج بنفسه');
    if (weakEvidence) notes.push('⚠️ الأدلة أقل من 30% من الجمل — ادعاءات كتير على سند قليل');
    if (openEnd && !noConclusion) notes.push('ℹ️ آخر جملة مش النتيجة — اقفل الحجة بنتيجتها عشان تفضل في دماغ القارئ');
    if (score >= 9) notes.push('✅ الحجة مرتبة: ادعاء ثم دليل ثم نتيجة مقفولة');
    return { ok: true, score: score, statements: kinds.length, evidence: evidence, conclusions: conclusions, claims: claims, firstEvidence: firstEv, firstConclusion: firstConc, jump: jump, evRatio: evRatio, notes: notes };
  };

  // 404) أولويات الموارد: ملف حاجب للرسم بيوقف الصفحة كلها وراه
  L.resourcePriority = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الموارد — سطر لكل مورد بصيغة: الاسم | النوع (css/js/صورة/خط) | KB | حاجب للرسم؟ (نعم/لا) | استخدام أول شاشة %'] };
    var res = [], totalKB = 0, blockingKB = 0, blockingJs = [], bigBlockingCss = [], inlineCandidates = [], heavyHero = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 5) return;
      var kb = num(p[2]), use = num(p[4]);
      if (kb === null || kb < 0 || use === null || use < 0 || use > 100) return;
      var typeN = normAr(p[1]);
      var type = typeN.indexOf('css') !== -1 ? 'css' : (typeN.indexOf('js') !== -1 || typeN.indexOf('javascript') !== -1) ? 'js' : (typeN.indexOf('صوره') !== -1 || typeN.indexOf('img') !== -1 || typeN.indexOf('image') !== -1) ? 'img' : (typeN.indexOf('خط') !== -1 || typeN.indexOf('font') !== -1) ? 'font' : 'other';
      var blockN = normAr(p[3]);
      var blocking = blockN === 'نعم' || blockN === 'yes' || blockN === 'true' || blockN === '1' || blockN.indexOf('حاجب') !== -1;
      res.push({ name: p[0], type: type, kb: kb, blocking: blocking, use: use });
      totalKB += kb;
      if (blocking) blockingKB += kb;
      if (type === 'js' && blocking) blockingJs.push(p[0]);
      if (type === 'css' && blocking && kb > 50) bigBlockingCss.push(p[0]);
      if (type === 'css' && blocking && kb <= 14) inlineCandidates.push(p[0]);
      if (type === 'img' && use >= 80 && kb > 300) heavyHero.push(p[0]);
    });
    if (!res.length) return { ok: false, notes: ['ما لقيتش موارد مفهومة — الصيغة: الاسم | النوع | KB | نعم/لا | %'] };
    var deferSavedKB = res.filter(function (r) { return r.type === 'js' && r.blocking; }).reduce(function (a, r) { return a + r.kb; }, 0);
    var deferSavedSecs = r2(deferSavedKB * 8 / 10000);
    var snippet = [];
    blockingJs.forEach(function (n) { snippet.push('<script defer src="/' + n.replace(/\s+/g, '-').toLowerCase().replace(/\.js$/, '') + '.js"></script>'); });
    inlineCandidates.forEach(function (n) { snippet.push('<!-- ' + n + ': صغير وحاجب — ادمجه inline في <style> بدل طلب شبكة -->'); });
    bigBlockingCss.forEach(function (n) { snippet.push('<!-- ' + n + ': اقسمه CSS حرج لأول شاشة (inline) والباقي يتحمل بعد الرسم -->'); });
    var score = clamp10(10 - blockingJs.length * 2 - bigBlockingCss.length * 2 - heavyHero.length * 1.5 - (blockingKB > 200 ? 2 : blockingKB > 100 ? 1 : 0));
    var notes = ['موارد: ' + res.length + ' — الوزن الكلي: ' + Math.round(totalKB) + ' KB — حاجب للرسم: ' + Math.round(blockingKB) + ' KB'];
    if (blockingJs.length) notes.push('⚡ تأجيل (defer) سكريبتات حاجبة (' + blockingJs.join('، ') + ') يحرر نحو ' + deferSavedSecs + ' ثانية من طريق أول رسم على 10 Mbps (تقدير)');
    if (bigBlockingCss.length) notes.push('⚠️ CSS حاجب فوق 50 KB: ' + bigBlockingCss.join('، ') + ' — اقسم الحرج منه لأول شاشة');
    if (inlineCandidates.length) notes.push('ℹ️ CSS حاجب صغير (≤14 KB) يندمج inline أرخص من طلب شبكة: ' + inlineCandidates.join('، '));
    if (heavyHero.length) notes.push('⚠️ صور أول شاشة فوق 300 KB: ' + heavyHero.join('، ') + ' — هي أول ما يترسم، صغّرها أولًا');
    if (blockingKB > 200) notes.push('🚨 الحاجب للرسم فوق 200 KB — الصفحة واقفة ورا ملفاتها');
    if (score >= 9) notes.push('✅ أولويات الموارد سليمة — الحاجب قليل والحرج في مكانه');
    notes.push('🔧 مقتطف التأجيل والدمج اتنسخ');
    return { ok: true, score: score, resources: res.length, totalKB: Math.round(totalKB), blockingKB: Math.round(blockingKB), blockingJs: blockingJs.length, bigBlockingCss: bigBlockingCss.length, inlineCandidates: inlineCandidates.length, heavyHero: heavyHero.length, deferSavedSecs: deferSavedSecs, snippetText: snippet.join('\n'), notes: notes };
  };

  // 405) وسوم المشاركة: بطاقة الرابط اللي بتظهر لما حد يشارك صفحتك
  L.ogAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق وسوم المشاركة — سطر لكل وسم بصيغة: og:title = العنوان'] };
    var tags = {};
    ls.forEach(function (ln) {
      var m = ln.match(/^([a-zA-Z:]+)\s*[=:]\s*(.+)$/);
      if (!m) return;
      tags[m[1].toLowerCase()] = m[2].trim();
    });
    if (!Object.keys(tags).length) return { ok: false, notes: ['ما لقيتش وسوم مفهومة — الصيغة: og:title = العنوان (سطر لكل وسم)'] };
    var required = ['og:title', 'og:description', 'og:image', 'og:url'];
    var missing = required.filter(function (k) { return !tags[k]; });
    var img = tags['og:image'] || '';
    var imageAbs = /^https:\/\//i.test(img);
    var w = num(tags['og:image:width']), h = num(tags['og:image:height']);
    var dimsMissing = !!img && (w === null || h === null);
    var dimsOk = w === 1200 && h === 630;
    var card = (tags['twitter:card'] || '').toLowerCase();
    var cardOk = card === 'summary_large_image';
    var longTitle = (tags['og:title'] || '').length > 95;
    var longDesc = (tags['og:description'] || '').length > 200;
    var score = clamp10(10 - missing.length * 2 - (img && !imageAbs ? 2 : 0) - (dimsMissing ? 1 : 0) - (img && !dimsMissing && !dimsOk ? 1 : 0) - (!card ? 1 : !cardOk ? 1 : 0) - (longTitle ? 1 : 0) - (longDesc ? 1 : 0));
    var esc = function (s) { return String(s).replace(/"/g, '&quot;'); };
    var snippet = required.map(function (k) { return '<meta property="' + k + '" content="' + esc(tags[k] || 'TODO') + '">'; })
      .concat(['<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', '<meta name="twitter:card" content="summary_large_image">']).join('\n');
    var notes = ['وسوم مقروءة: ' + Object.keys(tags).length + ' — ناقصة من الأساسية: ' + missing.length + (missing.length ? ' (' + missing.join('، ') + ')' : '')];
    if (missing.indexOf('og:image') !== -1) notes.push('❌ بلا og:image — الرابط هيتشارك بلا صورة، وأغلب الناس ما بتدوسش على رابط أعمى');
    if (img && !imageAbs) notes.push('🚨 og:image مش رابط https مطلق — منصات المشاركة بتتجاهل الروابط النسبية');
    if (dimsMissing) notes.push('ℹ️ أبعاد الصورة مش معلنة — أعلن 1200×630 عشان البطاقة ما تتشوهش');
    if (img && !dimsMissing && !dimsOk) notes.push('⚠️ أبعاد الصورة ' + w + '×' + h + ' — المقاس القياسي لبطاقات المشاركة 1200×630');
    if (!card) notes.push('ℹ️ twitter:card ناقصة — أعلن summary_large_image لبطاقة كبيرة');
    else if (!cardOk) notes.push('ℹ️ twitter:card = ' + card + ' — البطاقة الصغيرة بتضيّع مساحة الصورة');
    if (longTitle) notes.push('⚠️ og:title فوق 95 حرف — هيتقطع في البطاقة');
    if (longDesc) notes.push('⚠️ og:description فوق 200 حرف — هيتقطع في البطاقة');
    if (score >= 9) notes.push('✅ بطاقة المشاركة كاملة — الرابط هيظهر بصورة وعنوان ووصف');
    notes.push('🔧 وسوم مصححة اتنسخت (TODO مكان الناقص)');
    return { ok: true, score: score, tags: Object.keys(tags).length, missing: missing, imageAbs: imageAbs, dimsOk: dimsOk, dimsMissing: dimsMissing, cardOk: cardOk, snippetText: snippet, notes: notes };
  };

  // 406) استمرارية الإضاءة: قفزة نهار لليل بلا مرور وقت بتكسر عالم القصة
  function lightFamily(norm) {
    if (hasAny(norm, ['فلاش', 'هاتف', 'موبايل', 'كشاف'])) return 'phone';
    if (hasAny(norm, ['غروب', 'فجر', 'مغرب'])) return 'dusk';
    if (hasAny(norm, ['مصباح', 'شمعه', 'لمبه', 'دافي', 'نار'])) return 'warm';
    if (hasAny(norm, ['ليل', 'ظلام'])) return 'night';
    if (hasAny(norm, ['نهار', 'شمس', 'صباح', 'ظهر'])) return 'day';
    return null;
  }
  function lightCompatible(a, b) {
    if (a === b) return true;
    if (a === 'dusk' || b === 'dusk') return true;
    var pair = [a, b].sort().join('-');
    return pair === 'night-phone' || pair === 'night-warm';
  }
  var FAMILY_AR = { day: 'نهار', dusk: 'غروب/فجر', night: 'ليل', phone: 'فلاش هاتف', warm: 'إضاءة دافئة' };
  L.lightingContinuity = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق المشاهد — سطر لكل مشهد بصيغة: المشهد | الإضاءة | الانتقال (مرور وقت/تلاشي/قطع)'] };
    var scenes = [], unknown = 0, contradictions = [];
    ls.forEach(function (ln, i) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2) return;
      var norm = normAr(p[1]);
      var fam = lightFamily(norm);
      if (!fam) unknown++;
      if (hasAny(norm, ['ليل', 'ظلام']) && (norm.indexOf('شمس') !== -1 || hasAny(norm, ['نهار']))) contradictions.push(i + 1);
      var trans = normAr(p[2] || '');
      var timePass = hasAny(trans, ['وقت', 'تلاشي', 'ساعات', 'صباح اليوم', 'قطع واسع']);
      scenes.push({ n: i + 1, label: p[0], family: fam, timePass: timePass });
    });
    if (scenes.length < 2) return { ok: false, notes: ['محتاج مشهدين على الأقل بصيغة: المشهد | الإضاءة | الانتقال'] };
    var jumps = [];
    for (var i = 1; i < scenes.length; i++) {
      var prev = scenes[i - 1], cur = scenes[i];
      if (!prev.family || !cur.family) continue;
      if (!lightCompatible(prev.family, cur.family) && !cur.timePass) jumps.push(cur.n);
    }
    var score = clamp10(10 - jumps.length * 2 - unknown - contradictions.length * 2);
    var notes = ['مشاهد: ' + scenes.length + ' — قفزات إضاءة بلا مرور وقت: ' + jumps.length + ' — إضاءة مش مصنفة: ' + unknown];
    jumps.forEach(function (n) {
      var cur = scenes[n - 1], prev = scenes[n - 2];
      notes.push('🚨 المشهد ' + n + ' «' + cur.label + '»: إضاءة ' + FAMILY_AR[cur.family] + ' بعد ' + FAMILY_AR[prev.family] + ' من غير مرور وقت معلّم — المشاهد هيسأل الوقت راح فين');
    });
    contradictions.forEach(function (n) { notes.push('❌ المشهد ' + n + ' إضاءته متناقضة (ليل وشمس في وصف واحد) — حدد مصدر ضوء واحد'); });
    if (unknown) notes.push('ℹ️ ' + unknown + ' مشهد إضاءته مش مصنفة (نهار/ليل/غروب/مصباح/فلاش هاتف) — سمِّ مصدر الضوء صراحة');
    if (score >= 9) notes.push('✅ الإضاءة مستمرة — كل تغيّر له مرور وقت أو جسر غروب');
    return { ok: true, score: score, scenes: scenes.length, jumps: jumps, unknown: unknown, contradictions: contradictions.length, notes: notes };
  };

  // 407) قص صمت البداية والنهاية: صمت زائد في أول كل مقطع بيتراكم ثوانٍ ميتة
  L.silenceTrim = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق المقاطع — سطر لكل مقطع بصيغة: الاسم | صمت البداية ث | صمت النهاية ث | الكلام ث'] };
    var segs = [], saved = 0, orig = 0, pureSilence = 0, longHead = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4) return;
      var head = num(p[1]), tail = num(p[2]), speech = num(p[3]);
      if (head === null || tail === null || speech === null || head < 0 || tail < 0 || speech < 0) return;
      var pure = speech <= 0;
      var trimHead = pure ? head : Math.max(0, r2(head - 0.2));
      var trimTail = pure ? tail : Math.max(0, r2(tail - 0.4));
      segs.push({ name: p[0], head: head, tail: tail, speech: speech, pure: pure, trimHead: trimHead, trimTail: trimTail });
      saved += trimHead + trimTail;
      orig += head + tail + speech;
      if (pure) pureSilence++;
      else if (head > 1) longHead++;
    });
    if (!segs.length) return { ok: false, notes: ['ما لقيتش مقاطع مفهومة — الصيغة: الاسم | صمت البداية | صمت النهاية | الكلام (بالثواني)'] };
    var savedPct = orig > 0 ? r1(saved / orig * 100) : 0;
    var plan = segs.map(function (s) {
      if (s.pure) return 'احذف «' + s.name + '» كليًا (صمت خالص ' + r2(s.head + s.tail) + ' ث)';
      if (s.trimHead > 0 || s.trimTail > 0) return '«' + s.name + '»: قص أول ' + s.trimHead + ' ث وآخر ' + s.trimTail + ' ث';
      return '«' + s.name + '»: بلا قص';
    }).join('\n');
    var score = clamp10(10 - pureSilence * 2 - longHead - (savedPct > 15 ? 2 : savedPct > 8 ? 1 : 0));
    var notes = ['مقاطع: ' + segs.length + ' — مدة أصلية: ' + r2(orig) + ' ثانية — قص مقترح: ' + r2(saved) + ' ثانية (' + savedPct + '%) — المدة بعد القص: ' + r2(orig - saved) + ' ثانية'];
    if (pureSilence) notes.push('🚨 ' + pureSilence + ' مقطع صمت خالص بلا كلام — بيتحذف كليًا');
    if (longHead) notes.push('⚠️ ' + longHead + ' مقطع صمت بدايته فوق ثانية — المشاهد بيحس إن الفيديو واقف');
    if (savedPct > 15) notes.push('⚠️ أكتر من 15% من المدة صمت زائد — راجع تسجيلاتك أو عتبة كشف الصمت');
    if (score >= 9) notes.push('✅ الصمت في حدوده الطبيعية — أنفاس بس، مش فراغ');
    notes.push('🔧 خطة القص اتنسخت (اترك 0.2 ث قبل الكلام و0.4 ث بعده عشان الأنفاس ما تتقطعش)');
    return { ok: true, score: score, segments: segs.length, totalSaved: r2(saved), savedPct: savedPct, newDuration: r2(orig - saved), pureSilence: pureSilence, longHead: longHead, planText: plan, notes: notes };
  };

  // 408) تمرير متداخل: منطقة تمرير جوه منطقة تمرير بتخطف إصبع المشاهد
  L.nestedScroll = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['ما لقيتش مناطق تمرير أفحصها في الصفحة'] };
    var els = samples.filter(function (s) { return s && s.scrollable; });
    if (!els.length) return { ok: true, score: 10, elements: 0, traps: [], trapCount: 0, tiny: 0, notes: ['ما فيش مناطق تمرير داخلية ظاهرة — التمرير كله للصفحة', '✅ لا فخاخ تمرير متداخل'] };
    var traps = els.filter(function (s) { return s.parentScrollable; });
    var tiny = els.filter(function (s) { return s.h > 0 && s.h < 120 && s.scrollH > s.h * 2; });
    var score = clamp10(10 - traps.length * 2 - tiny.length * 1.5);
    var notes = ['مناطق تمرير داخلية: ' + els.length + ' — متداخلة جوه تمرير تاني: ' + traps.length + ' — ضيقة الارتفاع: ' + tiny.length];
    traps.slice(0, 6).forEach(function (s) { notes.push('🚨 «' + (s.label || 'منطقة تمرير') + '» بتتمرر جوه منطقة بتتمرر — الإصبع بيتحبس فيها، خلّي التمرير لجهة واحدة'); });
    tiny.slice(0, 6).forEach(function (s) { notes.push('⚠️ «' + (s.label || 'منطقة تمرير') + '» ارتفاعها ' + Math.round(s.h) + 'px وجواها ' + Math.round(s.scrollH) + 'px محتوى — نافذة ضيقة على محتوى طويل'); });
    if (score >= 9) notes.push('✅ التمرير نظيف — مفيش مناطق بتخطف الإصبع');
    return { ok: true, score: score, elements: els.length, traps: traps.map(function (s) { return s.label || 'منطقة تمرير'; }), trapCount: traps.length, tiny: tiny.length, notes: notes };
  };

  // 409) قواعد CSS: خاصية مكررة في نفس القاعدة معناها الأولى ميتة
  L.cssAudit = function (text) {
    var raw = String(text || '');
    if (!raw.trim()) return { ok: false, notes: ['الصق CSS عشان قواعده تتفحص'] };
    var blocks = [], m, re = /([^{}]+)\{([^{}]*)\}/g;
    while ((m = re.exec(raw)) !== null) blocks.push({ selector: m[1].trim(), body: m[2] });
    if (!blocks.length) return { ok: false, notes: ['ما لقيتش قواعد CSS مفهومة — الصيغة: selector { خاصية: قيمة; }'] };
    var duplicates = 0, dupList = [], important = 0, empty = 0, highSpec = [];
    var cleaned = blocks.map(function (b) {
      var decls = b.body.split(';').map(function (x) { return x.trim(); }).filter(Boolean);
      if (!decls.length) { empty++; return b.selector + ' { }'; }
      var lastIdx = {}, order = [];
      decls.forEach(function (d, i) {
        var ci = d.indexOf(':');
        if (ci === -1) return;
        var prop = d.slice(0, ci).trim().toLowerCase();
        if (/!important/i.test(d)) important++;
        if (lastIdx[prop] !== undefined) { duplicates++; dupList.push(b.selector + ' ← ' + prop); }
        lastIdx[prop] = i;
      });
      decls.forEach(function (d, i) {
        var ci = d.indexOf(':');
        if (ci === -1) return;
        var prop = d.slice(0, ci).trim().toLowerCase();
        if (lastIdx[prop] === i) order.push(d);
      });
      var sel = b.selector;
      var ids = (sel.match(/#/g) || []).length;
      var classes = (sel.match(/\./g) || []).length + (sel.match(/:[a-z-]+/gi) || []).length;
      var elems = (sel.match(/(^|[\s>+~])([a-z][a-z0-9]*)/gi) || []).length;
      var spec = ids * 100 + classes * 10 + elems;
      if (spec > 200) highSpec.push(sel + ' (' + spec + ')');
      return sel + ' { ' + order.join('; ') + '; }';
    }).join('\n');
    var score = clamp10(10 - duplicates * 1.5 - important - highSpec.length * 1.5 - empty);
    var notes = ['قواعد: ' + blocks.length + ' — خصائص مكررة ميتة: ' + duplicates + ' — !important: ' + important + ' — محددات تقيلة (>200): ' + highSpec.length + ' — قواعد فاضية: ' + empty];
    dupList.slice(0, 6).forEach(function (d) { notes.push('⚠️ خاصية مكررة في ' + d + ' — الأولى ميتة والأخيرة هي الشغالة'); });
    if (important) notes.push('ℹ️ ' + important + ' استخدام !important — كل واحدة دين على اللي هيعدّل بعدك');
    highSpec.slice(0, 4).forEach(function (s) { notes.push('⚠️ محدد تقيل: ' + s + ' — تجاوزه بعدين هيحتاج !important أو محدد أتقل'); });
    if (empty) notes.push('ℹ️ ' + empty + ' قاعدة فاضية — احذفها أو املاها');
    if (score >= 9) notes.push('✅ CSS نظيف — لا خصائص ميتة ولا محددات تقيلة');
    notes.push('🔧 نسخة منظفة (المكرر اتشال والأخير فضل) اتنسخت');
    return { ok: true, score: score, rules: blocks.length, duplicates: duplicates, important: important, highSpec: highSpec.length, empty: empty, cleanedText: cleaned, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta83panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 403–409'); h.style.flex = '1';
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

  tool('403) مدقق ترتيب الحجة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'جملة في كل سطر — ادعاء ثم دليل (رقم/مثال) ثم نتيجة (لذلك/الخلاصة)'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'دقق الترتيب'); var o = out(s);
    b.onclick = function () { scored(o, L.argumentOrder(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('404) مخطط أولويات الموارد (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مورد — الاسم | النوع | KB | حاجب؟ | أول شاشة %:\napp.js | js | 120 | نعم | 100\nmain.css | css | 80 | نعم | 100'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'ابنِ أولويات الموارد'); var o = out(s);
    b.onclick = function () { var r = L.resourcePriority(t.value); scored(o, r); if (r.ok && r.snippetText) copy(r.snippetText, 'مقتطف الأولويات اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('405) مدقق وسوم مشاركة OpenGraph (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل وسم:\nog:title = عنوان الصفحة\nog:image = https://example.com/share.jpg\nog:image:width = 1200'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق وسوم المشاركة'); var o = out(s);
    b.onclick = function () { var r = L.ogAudit(t.value); scored(o, r); if (r.ok) copy(r.snippetText, 'وسوم المشاركة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('406) مدقق استمرارية الإضاءة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الإضاءة | الانتقال:\nالشارع | نهار | قطع\nالبير | ليل فلاش هاتف | مرور وقت'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الإضاءة'); var o = out(s);
    b.onclick = function () { scored(o, L.lightingContinuity(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('407) مخطط قص صمت البداية والنهاية (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مقطع — الاسم | صمت البداية ث | صمت النهاية ث | الكلام ث:\nمقطع 1 | 1.5 | 1.0 | 5'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'ابنِ خطة القص'); var o = out(s);
    b.onclick = function () { var r = L.silenceTrim(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة القص اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('408) فحص التمرير المتداخل على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص التمرير المتداخل'); var o = out(s);
    b.onclick = function () {
      function isScrollable(e2) {
        var oy = '', ox = '';
        try { var cs = window.getComputedStyle(e2); oy = cs.overflowY || ''; ox = cs.overflowX || ''; } catch (err) {}
        if (!oy && e2.style) oy = e2.style.overflowY || e2.style.overflow || '';
        if (!ox && e2.style) ox = e2.style.overflowX || e2.style.overflow || '';
        var canY = (oy === 'auto' || oy === 'scroll') && e2.scrollHeight > e2.clientHeight + 4 && e2.clientHeight > 0;
        var canX = (ox === 'auto' || ox === 'scroll') && e2.scrollWidth > e2.clientWidth + 4 && e2.clientWidth > 0;
        return canY || canX;
      }
      var samples = [];
      var els = document.querySelectorAll('body *');
      for (var i = 0; i < els.length && samples.length < 40; i++) {
        var e2 = els[i];
        if (wrap.contains(e2)) continue;
        if (!isScrollable(e2)) continue;
        var parentScrollable = false;
        var anc = e2.parentElement;
        while (anc && anc !== document.body) {
          if (isScrollable(anc)) { parentScrollable = true; break; }
          anc = anc.parentElement;
        }
        var label = (e2.getAttribute('aria-label') || e2.id || e2.textContent || e2.tagName).trim().slice(0, 24) || e2.tagName;
        samples.push({ label: label, scrollable: true, parentScrollable: parentScrollable, h: Math.round(e2.clientHeight || 0), scrollH: Math.round(e2.scrollHeight || 0) });
      }
      scored(o, L.nestedScroll(samples));
    };
    s.appendChild(b);
  });

  tool('409) مدقق قواعد CSS (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق CSS — الفحص بيمسك الخصائص المكررة و!important والمحددات التقيلة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق CSS'); var o = out(s);
    b.onclick = function () { var r = L.cssAudit(t.value); scored(o, r); if (r.ok) copy(r.cleanedText, 'CSS المنظف اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta83drawerSec')) return;
    var sec = el('div'); sec.id = 'ta83drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 403–409');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta83drawerSec')) clearInterval(iv); }, 500);
})();
