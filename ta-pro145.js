// ta-pro145-v1 — 2026-12-30 Cairo: items 837-843
// 837 restriction word audit (quality: مدقق كلمات الحصر),
// 838 api batch plan (speed: مخطط تجميع طلبات API),
// 839 rating data audit (browsing: مدقق بيانات التقييمات),
// 840 white balance audit (production: مدقق توازن الأبيض),
// 841 iso noise audit (production: مدقق ضوضاء الصورة),
// 842 live input type scan (interface: فحص أنواع حقول الإدخال حي),
// 843 telegram link audit (tools: مدقق روابط تيليجرام).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro145-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 837) كلمات الحصر: فقط وإنما وحصرًا في كل جملة بيخلوا الكلام قاطع ومبالغ فيه
  L.restrictionWordAudit = function (text) {
    var src = String(text || '').replace(/[ً-ٰٟ]/g, '');
    var words = src.match(/[؀-ۿ]+/g) || [];
    if (words.length < 20) return { ok: false, notes: ['الصق نص من 20 كلمة عربية على الأقل — المدقق بيقيس كلمات الحصر زي فقط وإنما وحصرًا'] };
    var markerSet = { 'فقط': 1, 'إنما': 1, 'حصرا': 1, 'وحده': 1, 'وحدها': 1 };
    var softer = { 'فقط': 'غالبًا', 'إنما': 'خصوصًا', 'حصرا': 'أساسًا', 'وحده': 'بمفرده', 'وحدها': 'بمفردها', 'لا...إلا': 'في الغالب' };
    var sentences = src.split(/[.!?؟\n؛;]+/).map(function (x) { return x.trim(); }).filter(function (x) { return (x.match(/[؀-ۿ]+/g) || []).length >= 2; });
    var markers = 0, found = [], flaggedList = [], run = 0, maxRun = 0;
    sentences.forEach(function (sent) {
      var sw = sent.match(/[؀-ۿ]+/g) || [];
      var hit = false;
      sw.forEach(function (w) {
        if (markerSet[w]) { markers++; hit = true; if (found.indexOf(w) < 0) found.push(w); }
      });
      var laIdx = sw.indexOf('لا');
      var illaIdx = Math.max(sw.indexOf('إلا'), sw.indexOf('الا'));
      if (laIdx >= 0 && illaIdx > laIdx) { markers++; hit = true; if (found.indexOf('لا...إلا') < 0) found.push('لا...إلا'); }
      if (hit) { flaggedList.push(sent); run++; if (run > maxRun) maxRun = run; } else run = 0;
    });
    var density = r1(markers / words.length * 100);
    var densityPenalty = density > 6 ? 4 : density > 3 ? 2 : 0;
    var runPenalty = maxRun >= 3 ? 2 : maxRun === 2 ? 1 : 0;
    var score = clamp10(10 - densityPenalty - runPenalty);
    var notes = ['كلمات: ' + words.length + ' — كلمات حصر: ' + markers + ' — الكثافة: ' + density + ' لكل 100 كلمة — جمل معلّمة: ' + flaggedList.length + ' — أطول تتابع: ' + maxRun];
    if (density > 6) notes.push('🚨 كثافة الحصر ' + density + ' لكل 100 كلمة — فوق 6، الكلام قاطع ومبالغ فيه');
    else if (density > 3) notes.push('⚠️ كثافة الحصر ' + density + ' لكل 100 كلمة — فوق 3، خفف فقط وإنما');
    if (maxRun >= 3) notes.push('🚨 ' + maxRun + ' جمل حصر ورا بعض — التتابع بيخنق القارئ');
    else if (maxRun === 2) notes.push('⚠️ جملتين حصر ورا بعض — اكسر التتابع بجملة عادية');
    if (score >= 9) notes.push('✅ الحصر في حدوده — الكلام مش قاطع على الفاضي');
    notes.push('🔧 الجمل المعلّمة والبدائل اتنسخت');
    var planLines = [];
    flaggedList.forEach(function (sent, i) { planLines.push((i + 1) + ') ' + sent); });
    found.forEach(function (w) { planLines.push('«' + (w === 'حصرا' ? 'حصرًا' : w) + '» ← ' + softer[w] + ' (أخف)'); });
    var planText = planLines.length ? planLines.join('\n') : 'الحصر في حدوده — مفيش جمل معلّمة';
    return { ok: true, score: score, words: words.length, markers: markers, density: density, flagged: flaggedList.length, maxRun: maxRun, planText: planText, notes: notes };
  };

  // 838) تجميع طلبات API: طلبات كتير لنفس النقطة ممكن تبقى طلب واحد أسرع
  L.apiBatchPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل نقطة نهاية — نقطة النهاية | عدد الطلبات | زمن الطلب ms: /users | 12 | 80'] };
    var byEndpoint = {}, order = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var count = num(p[1]), ms = num(p[2]);
      if (count === null || ms === null || count < 1 || ms < 0) return;
      count = Math.floor(count);
      if (!byEndpoint[p[0]]) { byEndpoint[p[0]] = { endpoint: p[0], requests: 0, totalMs: 0 }; order.push(p[0]); }
      byEndpoint[p[0]].requests += count;
      byEndpoint[p[0]].totalMs += count * ms;
    });
    if (!order.length) return { ok: false, notes: ['محتاج نقطة نهاية مفهومة على الأقل — /users | 12 | 80'] };
    var requests = 0, totalMs = 0, batchable = 0, severe = 0, moderate = 0, savingMs = 0;
    var planLines = [], severeList = [];
    order.forEach(function (ep) {
      var e = byEndpoint[ep];
      requests += e.requests;
      totalMs += e.totalMs;
      if (e.requests > 10) { severe++; severeList.push(e); }
      else if (e.requests >= 4) moderate++;
      if (e.requests > 1) {
        batchable++;
        var avgMs = e.totalMs / e.requests;
        var saving = Math.min((e.requests - 1) * avgMs, 10000);
        savingMs += saving;
        planLines.push(ep + ': اجمع ' + e.requests + ' طلب في طلب واحد — توفير تقريبي ' + Math.round(saving) + 'ms من ' + Math.round(e.totalMs) + 'ms');
      }
    });
    var score = clamp10(10 - Math.min(severe * 2, 4) - Math.min(moderate, 2));
    var notes = ['نقاط نهاية: ' + order.length + ' — طلبات: ' + requests + ' — قابلة للتجميع: ' + batchable + ' — شديدة (فوق 10): ' + severe + ' — توفير تقريبي: ' + Math.round(savingMs) + 'ms من ' + Math.round(totalMs) + 'ms'];
    severeList.slice(0, 4).forEach(function (e) { notes.push('🚨 «' + e.endpoint + '» عليها ' + e.requests + ' طلب — فوق 10، جمّعها في طلب واحد'); });
    if (moderate) notes.push('⚠️ ' + moderate + ' نقطة عليها 4–10 طلبات — التجميع هيفرق في الزمن');
    if (score >= 9) notes.push('✅ الطلبات مش متكررة على نفس النقطة');
    notes.push('🔧 خطة التجميع اتنسخت');
    var planText = planLines.length ? planLines.join('\n') : 'الطلبات مش متكررة على نفس النقطة — مفيش تجميع مطلوب';
    return { ok: true, score: score, endpoints: order.length, requests: requests, batchable: batchable, severe: severe, savingMs: Math.round(savingMs), totalMs: Math.round(totalMs), planText: planText, notes: notes };
  };

  // 839) بيانات التقييمات: ratingValue بره المدى أو عدد تقييمات صفر بيبوّظ النجوم في البحث
  L.ratingDataAudit = function (text) {
    var src = String(text || '');
    var hasAggregate = /aggregateRating/.test(src);
    var hasReview = /"review"\s*:|@type"\s*:\s*"Review"/.test(src);
    function allNums(field) {
      var re = new RegExp('["\']?' + field + '["\']?\\s*:\\s*["\']?(-?[0-9]+(?:\\.[0-9]+)?)', 'g');
      var out = [], m;
      while ((m = re.exec(src)) !== null) out.push(parseFloat(m[1]));
      return out;
    }
    var ratingValues = allNums('ratingValue');
    if (!hasAggregate && !hasReview && !ratingValues.length) return { ok: false, notes: ['الصق JSON أو JSON-LD فيه aggregateRating أو review — المدقق بيدقق ratingValue وعدد التقييمات'] };
    var bestList = allNums('bestRating');
    var bestRating = bestList.length ? bestList[0] : 5;
    var reviewCounts = allNums('reviewCount');
    var ratingCounts = allNums('ratingCount');
    var counts = reviewCounts.concat(ratingCounts);
    var countVal = counts.length ? Math.max.apply(null, counts) : null;
    var ratingValue = ratingValues.length ? ratingValues[0] : null;
    var outOfRange = ratingValues.filter(function (v) { return v < 0 || v > bestRating; }).length;
    var penalty = 0, issues = 0;
    var detail = [];
    if (ratingValue === null) { penalty += 3; issues++; detail.push('🚨 مفيش ratingValue — التقييم نفسه غايب من البيانات'); }
    else if (outOfRange) { penalty += 4; issues += outOfRange; detail.push('🚨 ratingValue ' + ratingValue + ' بره المدى 0..' + bestRating + ' — محرك البحث هيرفض النجوم'); }
    if (hasAggregate) {
      if (countVal === null) { penalty += 2; issues++; detail.push('⚠️ مفيش reviewCount ولا ratingCount — عدد التقييمات غايب'); }
      else if (countVal <= 0) { penalty += 2; issues++; detail.push('🚨 عدد التقييمات ' + countVal + ' — صفر أو سالب، النجوم مش هتظهر'); }
    } else if (hasReview) {
      detail.push('ℹ️ review واحد من غير aggregateRating — ضيف التجميع عشان النجوم تظهر');
    }
    var score = clamp10(10 - penalty);
    var notes = ['aggregateRating: ' + (hasAggregate ? 'موجود' : 'غايب') + ' — ratingValue: ' + (ratingValue === null ? 'غايب' : ratingValue) + ' — bestRating: ' + bestRating + ' — عدد التقييمات: ' + (countVal === null ? 'غايب' : countVal)];
    detail.forEach(function (d) { notes.push(d); });
    if (score >= 9) notes.push('✅ بيانات التقييمات سليمة — النجوم جاهزة للبحث');
    notes.push('🔧 الهيكل المصحح اتنسخ');
    var fixedValue = ratingValue === null ? '"حط تقييمك الحقيقي"' : Math.max(0, Math.min(bestRating, ratingValue));
    var fixedCount = countVal !== null && countVal > 0 ? countVal : '"حط العدد الحقيقي"';
    var planText = '{\n  "@type": "AggregateRating",\n  "ratingValue": ' + fixedValue + ',\n  "bestRating": ' + bestRating + ',\n  "ratingCount": ' + fixedCount + '\n}';
    return { ok: true, score: score, ratingValue: ratingValue, bestRating: bestRating, count: countVal, issues: issues, penalty: penalty, planText: planText, notes: notes };
  };

  // 840) توازن الأبيض: قفزة حرارة اللون بين مشهدين ورا بعض بتبان على طول
  L.whiteBalanceAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | حرارة اللون K: الافتتاحية | 5600'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var k = num(p[1]);
      if (k === null || k <= 0) return;
      scenes.push({ name: p[0], k: k });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — الافتتاحية | 5600'] };
    var notable = 0, severe = 0, suspicious = 0, maxJump = 0;
    var jumpLines = [], suspiciousList = [];
    scenes.forEach(function (sc) {
      if (sc.k < 2500 || sc.k > 7500) { suspicious++; suspiciousList.push(sc); }
    });
    for (var i = 1; i < scenes.length; i++) {
      var jump = Math.abs(scenes[i].k - scenes[i - 1].k);
      if (jump > maxJump) maxJump = jump;
      if (jump > 1500) { severe++; jumpLines.push('🚨 قفزة شديدة ' + Math.round(jump) + 'K بين «' + scenes[i - 1].name + '» و«' + scenes[i].name + '»'); }
      else if (jump > 800) { notable++; jumpLines.push('⚠️ قفزة ملحوظة ' + Math.round(jump) + 'K بين «' + scenes[i - 1].name + '» و«' + scenes[i].name + '»'); }
    }
    var sorted = scenes.map(function (sc) { return sc.k; }).sort(function (a, b) { return a - b; });
    var mid = Math.floor(sorted.length / 2);
    var median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    var suggestedK = Math.round(median / 100) * 100;
    var score = clamp10(10 - Math.min(severe * 2, 4) - Math.min(notable, 2) - Math.min(suspicious, 3));
    var notes = ['مشاهد: ' + scenes.length + ' — قفزات ملحوظة (فوق 800K): ' + notable + ' — شديدة (فوق 1500K): ' + severe + ' — بره 2500–7500K: ' + suspicious + ' — أكبر قفزة: ' + Math.round(maxJump) + 'K'];
    jumpLines.slice(0, 4).forEach(function (j) { notes.push(j); });
    suspiciousList.slice(0, 3).forEach(function (sc) { notes.push('⚠️ «' + sc.name + '» عند ' + Math.round(sc.k) + 'K — بره المدى الطبيعي 2500–7500K، مشبوهة'); });
    if (score >= 9) notes.push('✅ حرارة اللون ثابتة بين المشاهد');
    notes.push('🔧 الحرارة الموحدة المقترحة اتنسخت');
    var planLines = ['وحّد حرارة اللون على ~' + suggestedK + 'K (وسيط المشاهد)'];
    jumpLines.forEach(function (j) { planLines.push(j.replace(/^🚨 |^⚠️ /, '') + ' — قرّب المشهدين من ' + suggestedK + 'K'); });
    suspiciousList.forEach(function (sc) { planLines.push('«' + sc.name + '» ' + Math.round(sc.k) + 'K — راجعها، بره 2500–7500K'); });
    return { ok: true, score: score, scenes: scenes.length, notable: notable, severe: severe, suspicious: suspicious, maxJump: Math.round(maxJump), suggestedK: suggestedK, planText: planLines.join('\n'), notes: notes };
  };

  // 841) ضوضاء الصورة: ISO عالي في إضاءة ضعيفة بيطلع حبيبات تبوّظ المشهد
  L.isoNoiseAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | ISO | إضاءة lux: الليلية | 6400 | 30'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var iso = num(p[1]);
      if (iso === null || iso <= 0) return;
      var lux = p.length >= 3 ? num(p[2]) : null;
      scenes.push({ name: p[0], iso: iso, lux: lux });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — الليلية | 6400 | 30'] };
    var notable = 0, severe = 0, lowLight = 0, maxIso = 0;
    var detail = [], planLines = [];
    scenes.forEach(function (sc) {
      if (sc.iso > maxIso) maxIso = sc.iso;
      var dark = sc.lux !== null && sc.lux < 50 && sc.iso > 3200;
      if (dark) lowLight++;
      if (sc.iso > 6400) { severe++; detail.push('🚨 «' + sc.name + '» ISO ' + Math.round(sc.iso) + ' — فوق 6400، ضوضاء شديدة'); }
      else if (sc.iso > 3200) { notable++; detail.push('⚠️ «' + sc.name + '» ISO ' + Math.round(sc.iso) + ' — فوق 3200، ضوضاء ملحوظة'); }
      if (dark) detail.push('🚨 «' + sc.name + '» إضاءة ' + Math.round(sc.lux) + ' lux بس مع ISO عالي — الضوضاء أشد');
      if (sc.iso > 3200) {
        var target = sc.lux !== null && sc.lux >= 200 ? 800 : 1600;
        planLines.push('«' + sc.name + '»: ISO ' + Math.round(sc.iso) + ' ← جرّب ' + target + ' مع فتحة أوسع' + (sc.lux !== null && sc.lux < 50 ? ' وإضاءة أقوى (فوق 100 lux)' : ''));
      }
    });
    var score = clamp10(10 - Math.min(severe * 2, 4) - Math.min(notable, 2) - Math.min(lowLight, 2));
    var notes = ['مشاهد: ' + scenes.length + ' — ضوضاء ملحوظة (ISO فوق 3200): ' + notable + ' — شديدة (فوق 6400): ' + severe + ' — إضاءة ضعيفة مع ISO عالي: ' + lowLight + ' — أعلى ISO: ' + Math.round(maxIso)];
    detail.slice(0, 6).forEach(function (d) { notes.push(d); });
    if (score >= 9) notes.push('✅ الـ ISO في حدوده — الصورة نضيفة');
    notes.push('🔧 الإعدادات المقترحة اتنسخت');
    var planText = planLines.length ? planLines.join('\n') : 'الـ ISO في حدوده — الصورة نضيفة';
    return { ok: true, score: score, scenes: scenes.length, notable: notable, severe: severe, lowLight: lowLight, maxIso: Math.round(maxIso), planText: planText, notes: notes };
  };

  // 842) أنواع حقول الإدخال: حقل بريد نوعه text بيضيّع لوحة المفاتيح الصح والتحقق
  L.liveInputTypeScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على حقول الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش حقول إدخال في الصفحة دي'] };
    var problems = [];
    samples.forEach(function (s) {
      var hint = (String((s && s.name) || '') + ' ' + String((s && s.autocomplete) || '')).toLowerCase();
      var type = String((s && s.type) || 'text').toLowerCase() || 'text';
      var expected = null, label = '';
      if (/email|e-mail|بريد/.test(hint)) { expected = 'email'; label = 'بريد'; }
      else if (/tel|phone|mobile|موبايل|هاتف|جوال/.test(hint)) { expected = 'tel'; label = 'موبايل'; }
      else if (/search|بحث/.test(hint)) { expected = 'search'; label = 'بحث'; }
      if (expected && type !== expected) problems.push(s.id + ': حقل ' + label + ' نوعه ' + type + ' — غيّره ' + expected);
    });
    var issues = problems.length;
    var score = clamp10(10 - Math.min(issues * 2, 6));
    var notes = ['حقول: ' + samples.length + ' — أنواع غلط: ' + issues];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ أنواع الحقول صح — كل حقل بلوحته');
    notes.push('🔧 قائمة الإصلاح اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'أنواع الحقول صح — كل حقل بلوحته';
    return { ok: true, score: score, total: samples.length, issues: issues, planText: planText, notes: notes };
  };

  // 843) روابط تيليجرام: اسم مستخدم غلط الصيغة أو joinchat القديم بيكسر الرابط
  L.telegramLinkAudit = function (text) {
    var src = String(text || '');
    var re = /(https?:\/\/)?t\.me\/([^\s"'<>]+)/gi;
    var found = [], m;
    while ((m = re.exec(src)) !== null) {
      var path = m[2].replace(/[.,;:!?)\]]+$/, '');
      found.push({ raw: m[0], scheme: m[1] || '', path: path });
    }
    if (!found.length) return { ok: false, notes: ['الصق روابط تيليجرام — المدقق بيدوّر على t.me/username وروابط الدعوة'] };
    var penalty = 0, issues = 0, invites = 0, oldJoinchat = 0, invalidNames = 0;
    var notesDetail = [], planLines = [];
    var usernameRe = /^[A-Za-z][A-Za-z0-9_]{4,31}$/;
    found.forEach(function (f) {
      var linkPenalty = 0;
      if (/^http:\/\//i.test(f.scheme)) { linkPenalty += 2; issues++; notesDetail.push('🚨 رابط http بدل https: ' + f.raw + ' — حوّله https'); }
      var segments = f.path.split('/').filter(Boolean);
      var first = segments[0] || '';
      if (first.charAt(0) === '+') {
        invites++;
        var hash = first.slice(1);
        if (hash.length < 8) { linkPenalty += 2; issues++; notesDetail.push('🚨 رابط دعوة قصير: ' + f.raw + ' — هاش الدعوة أقل من 8 حروف'); }
        else notesDetail.push('ℹ️ رابط دعوة خاص: ' + f.raw + ' — ده مش اسم مستخدم عام');
        planLines.push('https://t.me/+' + hash);
      } else if (first.toLowerCase() === 'joinchat') {
        oldJoinchat++;
        linkPenalty += 2; issues++;
        var jhash = segments[1] || '';
        notesDetail.push('⚠️ صيغة joinchat قديمة: ' + f.raw + ' — الصيغة الحديثة t.me/+الهاش');
        planLines.push('https://t.me/+' + jhash);
      } else if (first.toLowerCase() === 's' && segments[1] && usernameRe.test(segments[1])) {
        notesDetail.push('ℹ️ رابط معاينة: ' + f.raw + ' — الرابط المباشر من غير /s/');
        planLines.push('https://t.me/' + segments[1]);
      } else if (usernameRe.test(first)) {
        var post = segments[1] && /^[0-9]+$/.test(segments[1]) ? '/' + segments[1] : '';
        planLines.push('https://t.me/' + first + post);
      } else {
        invalidNames++;
        linkPenalty += 3; issues++;
        notesDetail.push('🚨 اسم مستخدم غلط الصيغة: ' + f.raw + ' — الاسم 5–32 حرفًا ويبدأ بحرف وحروف/أرقام/شرطة سفلية بس');
        planLines.push('⚠️ ' + f.raw + ' — صحح اسم المستخدم (5–32 حرفًا يبدأ بحرف)');
      }
      penalty += linkPenalty;
    });
    var score = clamp10(10 - Math.min(penalty, 8));
    var notes = ['روابط تيليجرام: ' + found.length + ' — مشاكل: ' + issues + ' — دعوات خاصة: ' + invites + ' — joinchat قديم: ' + oldJoinchat + ' — أسماء غلط: ' + invalidNames];
    notesDetail.slice(0, 6).forEach(function (n) { notes.push(n); });
    if (score >= 9) notes.push('✅ روابط تيليجرام سليمة');
    notes.push('🔧 الروابط الموحدة اتنسخت');
    return { ok: true, score: score, links: found.length, issues: issues, penalty: penalty, invites: invites, oldJoinchat: oldJoinchat, invalidNames: invalidNames, planText: planLines.join('\n'), notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta145panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 837–843'); h.style.flex = '1';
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

  tool('837) مدقق كلمات الحصر (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nذهب الولد إلى السوق في الصباح واشترى الخبز ثم عاد إلى البيت قبل الظهر.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الحصر'); var o = out(s);
    b.onclick = function () { var r = L.restrictionWordAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الجمل المعلّمة والبدائل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('838) مخطط تجميع طلبات API (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل نقطة نهاية — نقطة النهاية | عدد الطلبات | زمن الطلب ms:\n/users | 12 | 80\n/orders | 3 | 120'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط التجميع'); var o = out(s);
    b.onclick = function () { var r = L.apiBatchPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التجميع اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('839) مدقق بيانات التقييمات (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق JSON-LD:\n{"aggregateRating":{"ratingValue":4.8,"bestRating":5,"ratingCount":132}}'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التقييمات'); var o = out(s);
    b.onclick = function () { var r = L.ratingDataAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الهيكل المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('840) مدقق توازن الأبيض (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | حرارة اللون K:\nالافتتاحية | 5600\nالداخلية | 3200'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الحرارة'); var o = out(s);
    b.onclick = function () { var r = L.whiteBalanceAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الحرارة الموحدة المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('841) مدقق ضوضاء الصورة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | ISO | إضاءة lux:\nالليلية | 6400 | 30\nالنهارية | 100 | 5000'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الضوضاء'); var o = out(s);
    b.onclick = function () { var r = L.isoNoiseAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الإعدادات المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('842) فحص أنواع حقول الإدخال على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الحقول'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta145drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var inputs = document.querySelectorAll('input');
      for (var i = 0; i < inputs.length && samples.length < 60; i++) {
        var inp = inputs[i];
        if (skip(inp)) continue;
        samples.push({ id: inp.id || ('input-' + (i + 1)), name: inp.getAttribute('name') || '', type: inp.getAttribute('type') || 'text', autocomplete: inp.getAttribute('autocomplete') || '' });
      }
      var r = L.liveInputTypeScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة الإصلاح اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('843) مدقق روابط تيليجرام (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق روابط تيليجرام:\nhttps://t.me/batatas_channel'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق تيليجرام'); var o = out(s);
    b.onclick = function () { var r = L.telegramLinkAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الروابط الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta145drawerSec')) return;
    var sec = el('div'); sec.id = 'ta145drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 837–843');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta145drawerSec')) clearInterval(iv); }, 500);
})();
