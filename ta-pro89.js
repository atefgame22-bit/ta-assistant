// ta-pro89-v1 — hourly 2026-12-17 19:26 Cairo: items 445-451
// 445 sample-margin audit (quality: مدقق حجم العينة وهامش الخطأ),
// 446 first-byte planner (speed: مخطط تقليل زمن أول بايت),
// 447 sitemap audit (browsing: مدقق خريطة الموقع sitemap.xml),
// 448 reveal pacing (production: مدقق إيقاع كشف المعلومات),
// 449 dialogue-scene fit (production: مدقق ملاءمة الحوار لزمن المشهد),
// 450 heading-order scan (interface: فحص تسلسل العناوين),
// 451 URL-encoding audit (tools: مدقق ترميز الروابط).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro89-v1';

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

  // 445) حجم العينة: نسبة من 12 شخصًا بتتقال كأنها حقيقة بلد كاملة
  L.sampleMargin = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل نتيجة — النتيجة | حجم العينة | النسبة %: رضا الجمهور | 400 | 62'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var n = num(p[1]), pct = num(p[2]);
      if (n === null || pct === null || n < 1 || pct < 0 || pct > 100) { invalid++; return; }
      n = Math.round(n);
      var pr = pct / 100;
      var margin = 1.96 * Math.sqrt(pr * (1 - pr) / n) * 100;
      rows.push({ name: p[0], n: n, pct: pct, margin: r1(margin), small: n < 30, wide: margin > 10 });
    });
    if (!rows.length) return { ok: false, notes: ['ما لقيتش نتائج مفهومة — الصيغة: رضا | 400 | 62 (نسبة بره 0–100 أو عينة صفر بتترفض)'] };
    var small = rows.filter(function (r) { return r.small; });
    var wide = rows.filter(function (r) { return r.wide; });
    var worst = rows.slice().sort(function (a, b) { return b.margin - a.margin; })[0];
    var score = clamp10(10 - small.length * 2 - wide.length * 1.5 - invalid * 0.5);
    var notes = ['نتائج: ' + rows.length + ' — أوسع هامش: «' + worst.name + '» ±' + worst.margin + ' نقطة (عينة ' + worst.n + ')'];
    small.slice(0, 4).forEach(function (r) { notes.push('⚠️ «' + r.name + '» عينتها ' + r.n + ' بس — أقل من 30، النسبة دي مؤشر ضعيف مش حقيقة'); });
    wide.slice(0, 4).forEach(function (r) { notes.push('⚠️ «' + r.name + '» هامشها ±' + r.margin + ' نقطة — أي مقارنة أصغر من الهامش ده ضوضاء مش فرق'); });
    if (score >= 9) notes.push('✅ العينات كافية والهوامش ضيقة — النسب تتصدق بحدودها المكتوبة');
    notes.push('🔧 النسب بهوامشها اتنسخت — انشرها كده دايمًا');
    return { ok: true, score: score, results: rows.length, small: small.length, wide: wide.length, worstMargin: worst.margin, summaryText: rows.map(function (r) { return r.name + ': ' + r.pct + '% ±' + r.margin + ' (عينة ' + r.n + ')'; }).join('\n'), notes: notes };
  };

  // 446) زمن أول بايت: الصفحة بتبدأ متأخرة قبل ما أي ملف يتحمل
  L.firstByte = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مرحلة — المرحلة | الزمن ms: DNS | 40'] };
    var stages = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var ms = num(p[1]);
      if (ms === null || ms < 0) { invalid++; return; }
      stages.push({ name: p[0], ms: ms, key: normAr(p[0]) });
    });
    if (stages.length < 2) return { ok: false, notes: ['محتاج مرحلتين على الأقل — المراحل: DNS/TCP/TLS/TTFB/HTML'] };
    var total = 0;
    stages.forEach(function (s) { total += s.ms; });
    function find(keys) { for (var i = 0; i < stages.length; i++) { for (var j = 0; j < keys.length; j++) { if (stages[i].key.indexOf(keys[j]) !== -1) return stages[i]; } } return null; }
    var tls = find(['tls', 'ssl']);
    var ttfb = find(['ttfb', 'اول بايت', 'استجابه']);
    var dns = find(['dns']);
    var slowTls = !!(tls && tls.ms > 300);
    var slowTtfb = !!(ttfb && ttfb.ms > 800);
    var slowDns = !!(dns && dns.ms > 150);
    var overBudget = total > 1000;
    var savings = 0;
    if (tls) savings += Math.round(tls.ms * 0.4);
    if (dns) savings += Math.round(dns.ms * 0.5);
    var score = clamp10(10 - (slowTls ? 2 : 0) - (slowTtfb ? 3 : 0) - (slowDns ? 1 : 0) - (overBudget ? 2 : 0) - invalid * 0.5);
    var notes = ['مراحل: ' + stages.length + ' — مجموع قبل أول بايت: ' + Math.round(total) + 'ms (ميزانية مريحة: 1000ms)'];
    if (slowTtfb) notes.push('🚨 TTFB فوق 800ms (' + Math.round(ttfb.ms) + ') — الخادم بيرد متأخرًا، ده أكبر خصم: كاش أو خادم أقرب أو استعلام أخف');
    if (slowTls) notes.push('⚠️ TLS فوق 300ms (' + Math.round(tls.ms) + ') — جلسات TLS 1.3 واستئناف الجلسة بيقللوها');
    if (slowDns) notes.push('📌 DNS فوق 150ms (' + Math.round(dns.ms) + ') — مزود DNS أسرع أو preconnect للدومين');
    if (overBudget) notes.push('⚠️ المجموع عدى ثانية قبل ما الصفحة تبدأ — كل ملف بعد كده بيبدأ من ورا');
    if (savings > 0) notes.push('🔧 خطة التقليل اتنسخت — توفير اتصال تقديري ~' + savings + 'ms');
    if (score >= 9) notes.push('✅ أول بايت سريع — البداية مش عنق الزجاجة');
    var plan = stages.map(function (s) {
      if (s === tls && slowTls) return 'TLS: فعّل TLS 1.3 واستئناف الجلسة — توفير تقديري ~' + Math.round(s.ms * 0.4) + 'ms';
      if (s === dns && slowDns) return 'DNS: مزود أسرع + preconnect — توفير تقديري ~' + Math.round(s.ms * 0.5) + 'ms';
      if (s === ttfb && slowTtfb) return 'TTFB: كاش للصفحة أو خادم أقرب — الهدف تحت 800ms';
      return s.name + ': ' + Math.round(s.ms) + 'ms — سليم';
    }).join('\n');
    return { ok: true, score: score, totalMs: Math.round(total), slowTls: slowTls, slowTtfb: slowTtfb, slowDns: slowDns, overBudget: overBudget, savingsMs: savings, planText: plan, notes: notes };
  };

  // 447) خريطة الموقع: رابط مكرر أو تاريخ غلط بيضيع زحف محرك البحث
  L.sitemapCheck = function (text) {
    var raw = String(text || '');
    if (!raw.trim()) return { ok: false, notes: ['الصق محتوى sitemap.xml كاملًا'] };
    var urlBlocks = raw.match(/<url>[\s\S]*?<\/url>/gi) || [];
    if (!urlBlocks.length) return { ok: false, notes: ['ما لقيتش أي <url> — ده مش sitemap.xml مفهوم (خرائط الفهرس sitemapindex ليها فحص تاني)'] };
    var locs = [], missingLoc = 0, insecure = 0, badDate = 0, badPriority = 0, missingLastmod = 0;
    var seen = {}, dup = 0;
    urlBlocks.forEach(function (b) {
      var lm = b.match(/<loc>\s*([^<]+?)\s*<\/loc>/i);
      if (!lm) { missingLoc++; return; }
      var loc = lm[1].trim();
      locs.push(loc);
      if (!/^https:\/\//i.test(loc)) insecure++;
      if (seen[loc]) dup++; else seen[loc] = true;
      var dm = b.match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/i);
      if (!dm) missingLastmod++;
      else {
        var dv = dm[1].trim();
        var okDate = /^\d{4}-\d{2}-\d{2}/.test(dv) && !isNaN(Date.parse(dv));
        if (!okDate) badDate++;
      }
      var pm = b.match(/<priority>\s*([^<]+?)\s*<\/priority>/i);
      if (pm) { var pv = num(pm[1]); if (pv === null || pv < 0 || pv > 1) badPriority++; }
    });
    var overLimit = locs.length > 50000;
    var score = clamp10(10 - missingLoc * 2 - insecure * 1.5 - dup - badDate - badPriority - (overLimit ? 3 : 0) - (missingLastmod > locs.length / 2 ? 1 : 0));
    var notes = ['روابط: ' + locs.length + ' — مكررة: ' + dup + ' — بلا https: ' + insecure + ' — تواريخ غلط: ' + badDate];
    if (missingLoc) notes.push('⚠️ عناصر <url> بلا <loc>: ' + missingLoc + ' — محرك البحث بيتجاهلها');
    if (insecure) notes.push('⚠️ روابط مش https: ' + insecure + ' — الخريطة لازم تعلن النسخة الآمنة بس');
    if (dup) notes.push('⚠️ روابط مكررة: ' + dup + ' — تكرار بيضيع ميزانية الزحف');
    if (badDate) notes.push('📌 تواريخ lastmod بصيغة غلط: ' + badDate + ' — الصيغة الصح 2026-12-17');
    if (badPriority) notes.push('📌 أولويات بره 0–1: ' + badPriority);
    if (overLimit) notes.push('🚨 أكتر من 50,000 رابط في ملف واحد — قسّمها بملف فهرس sitemapindex');
    if (missingLastmod > locs.length / 2) notes.push('📌 أغلب الروابط بلا lastmod — محرك البحث مش هيعرف إيه اتجدد');
    if (score >= 9) notes.push('✅ الخريطة نظيفة — كل رابط معلن مرة واحدة بتاريخه');
    var cleanLocs = locs.filter(function (l, i) { return locs.indexOf(l) === i; });
    notes.push('🔧 قائمة الروابط النظيفة اتنسخت');
    return { ok: true, score: score, urls: locs.length, duplicates: dup, insecure: insecure, badDates: badDate, badPriorities: badPriority, missingLoc: missingLoc, missingLastmod: missingLastmod, overLimit: overLimit, cleanText: cleanLocs.join('\n'), notes: notes };
  };

  // 448) إيقاع الكشف: كشف كامل بدري بيقتل بقية القصة
  L.revealPacing = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['أول سطر المدة وبعده سطر لكل مشهد — المدة | 60 ثم: المشهد | توقيته ث | قوة الكشف 0-10 | جزئي/كامل'] };
    var duration = null, scenes = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var head = normAr(p[0]);
      if (head === 'المده' || head === 'duration') { duration = num(p[1]); return; }
      if (p.length < 4) { invalid++; return; }
      var at = num(p[1]), strength = num(p[2]);
      if (at === null || strength === null || at < 0 || strength < 0 || strength > 10) { invalid++; return; }
      var kind = normAr(p[3]);
      var full = kind.indexOf('كامل') !== -1 || /full/.test(kind);
      var partial = kind.indexOf('جز') !== -1 || /part/.test(kind);
      if (!full && !partial && strength > 0) { invalid++; return; }
      scenes.push({ name: p[0], at: at, strength: strength, full: full });
    });
    if (duration === null || duration <= 0) return { ok: false, notes: ['ما لقيتش سطر مدة صالح — الصيغة: المدة | 60'] };
    if (scenes.length < 3) return { ok: false, notes: ['محتاج 3 مشاهد مفهومة على الأقل — الصيغة: الانعكاس | 20 | 5 | جزئي'] };
    scenes.sort(function (a, b) { return a.at - b.at; });
    var reveals = scenes.filter(function (s) { return s.strength > 0; });
    var fullReveals = scenes.filter(function (s) { return s.full && s.strength >= 7; });
    var earlyFull = fullReveals.filter(function (s) { return s.at < duration * 0.4; });
    var noHookReveal = !reveals.some(function (s) { return s.at <= 10; });
    var noFinalReveal = !reveals.some(function (s) { return s.at >= duration * 0.75; });
    var adjacentFull = 0;
    for (var i = 1; i < scenes.length; i++) {
      if (scenes[i].full && scenes[i].strength >= 7 && scenes[i - 1].full && scenes[i - 1].strength >= 7) adjacentFull++;
    }
    var score = clamp10(10 - earlyFull.length * 2.5 - (noHookReveal ? 2 : 0) - (noFinalReveal ? 2 : 0) - adjacentFull * 1.5 - invalid * 0.5);
    var notes = ['مشاهد: ' + scenes.length + ' — كشوفات: ' + reveals.length + ' — كاملة قوية: ' + fullReveals.length + ' — أول كشف عند ' + (reveals.length ? reveals[0].at : '—') + ' ث'];
    earlyFull.slice(0, 3).forEach(function (s) { notes.push('🚨 «' + s.name + '» كشف كامل عند ' + s.at + ' ث — قبل 40% من القصة، اللي فاضل بعدها بلا مفاجأة'); });
    if (noHookReveal) notes.push('⚠️ ما فيش أي كشف في أول 10 ثوانٍ — الهوك بلا وعد، ادي المشاهد معلومة صغيرة تشده');
    if (noFinalReveal) notes.push('⚠️ الربع الأخير بلا كشف — النهاية لازم تقفل بسؤال القصة مش تمشي بهدوء');
    if (adjacentFull) notes.push('📌 كشفان كاملان ورا بعض — وزّعهم: جزئي يبني وكامل يقفل');
    if (score >= 9) notes.push('✅ إيقاع الكشف مضبوط — وعد بدري وكشف كامل في وقته');
    return { ok: true, score: score, scenes: scenes.length, reveals: reveals.length, earlyFull: earlyFull.length, noHookReveal: noHookReveal, noFinalReveal: noFinalReveal, adjacentFull: adjacentFull, notes: notes };
  };

  // 449) ملاءمة الحوار للمشهد: 40 كلمة في مشهد 5 ثوانٍ مستحيلة
  L.dialogueFit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | مدته ث | كلمات الحوار: البير | 6 | 12'] };
    var scenes = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var dur = num(p[1]), words = num(p[2]);
      if (dur === null || words === null || dur <= 0 || words < 0) { invalid++; return; }
      var need = words / 2.2;
      scenes.push({ name: p[0], dur: dur, words: Math.round(words), need: r1(need), overflow: need > dur, slack: words > 0 && need < dur * 0.6 });
    });
    if (scenes.length < 2) return { ok: false, notes: ['محتاج مشهدين مفهومين على الأقل — المعدل محسوب 2.2 كلمة/ث (بين عائشة 2.5 ونورة 2.0)'] };
    var overflow = scenes.filter(function (s) { return s.overflow; });
    var slack = scenes.filter(function (s) { return s.slack; });
    var tiny = scenes.filter(function (s) { return s.dur < 1 && s.words > 0; });
    var totalDur = 0, totalNeed = 0;
    scenes.forEach(function (s) { totalDur += s.dur; totalNeed += s.need; });
    var score = clamp10(10 - overflow.length * 2 - slack.length - tiny.length * 1.5 - invalid * 0.5);
    var notes = ['مشاهد: ' + scenes.length + ' — زمن مشاهد كلي: ' + r1(totalDur) + ' ث — حوار محتاج: ' + r1(totalNeed) + ' ث'];
    overflow.slice(0, 4).forEach(function (s) { notes.push('🚨 «' + s.name + '» حواره ' + s.words + ' كلمة محتاج ' + s.need + ' ث ومشاهده ' + s.dur + ' ث — قصّر السطر أو مدّ المشهد'); });
    slack.slice(0, 4).forEach(function (s) { notes.push('⚠️ «' + s.name + '» الحوار بيخلص بدري (' + s.need + ' من ' + s.dur + ' ث) — هواء ميت، قصّر المشهد أو ضيف رد فعل'); });
    if (tiny.length) notes.push('📌 مشاهد أقل من ثانية فيها حوار — الكلمة مش هتتلحق');
    if (score >= 9) notes.push('✅ الحوار لابس زمن المشاهد — لا مستحيل ولا هواء ميت');
    notes.push('🔧 مدد المشاهد المصححة اتنسخت');
    return { ok: true, score: score, scenes: scenes.length, overflow: overflow.length, slack: slack.length, tiny: tiny.length, fixedText: scenes.map(function (s) { return s.name + ' | ' + (s.overflow ? Math.ceil(s.need * 2) / 2 : s.dur) + ' | ' + s.words; }).join('\n'), notes: notes };
  };

  // 450) تسلسل العناوين: قفزة من h2 إلى h4 بتكسر خريطة الصفحة لقارئ الشاشة
  L.headingOrder = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص الحي بيشتغل على عناوين الصفحة مباشرة'] };
    if (!samples.length) return { ok: true, score: 10, headings: 0, skips: 0, notes: ['ما فيش عناوين مفحوصة', '✅ لا قفزات'] };
    var h1s = 0, skips = [], empty = 0;
    var prev = null;
    samples.forEach(function (s, i) {
      var lvl = (s && typeof s.level === 'number') ? s.level : 0;
      var txt = String((s && s.text) || '').trim();
      if (lvl === 1) h1s++;
      if (!txt) empty++;
      if (prev !== null && lvl > prev + 1) skips.push({ at: i, from: prev, to: lvl, label: txt.slice(0, 24) || 'عنوان' });
      if (lvl >= 1 && lvl <= 6) prev = lvl;
    });
    var firstNotH1 = samples[0].level !== 1;
    var multiH1 = h1s > 1;
    var noH1 = h1s === 0;
    var score = clamp10(10 - skips.length * 2 - (multiH1 ? 2 : 0) - (noH1 ? 2 : 0) - empty - (firstNotH1 && !noH1 ? 1 : 0));
    var notes = ['عناوين مفحوصة: ' + samples.length + ' — H1: ' + h1s + ' — قفزات مستوى: ' + skips.length + ' — فارغة: ' + empty];
    skips.slice(0, 5).forEach(function (k) { notes.push('⚠️ قفزة H' + k.from + ' ← H' + k.to + ' عند «' + k.label + '» — مستوى ناقص في النص، قارئ الشاشة بيضيع التسلسل'); });
    if (multiH1) notes.push('⚠️ أكتر من H1 واحد — الصفحة ليها عنوان رئيسي واحد');
    if (noH1) notes.push('⚠️ ما فيش H1 — الصفحة بلا عنوان رئيسي');
    if (firstNotH1 && !noH1) notes.push('📌 أول عنوان مش H1 — ابدأ بالرئيسي');
    if (empty) notes.push('📌 عناوين فارغة: ' + empty + ' — عنوان بلا نص ضوضاء');
    if (score >= 9) notes.push('✅ تسلسل العناوين سليم — خريطة الصفحة واضحة');
    return { ok: true, score: score, headings: samples.length, h1s: h1s, skips: skips.length, empty: empty, multiH1: multiH1, noH1: noH1, notes: notes };
  };

  // 451) ترميز الروابط: مسافة أو حرف عربي خام في الرابط بيكسره عند المشاركة
  L.urlEncoding = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الروابط — سطر لكل رابط'] };
    var urls = [], invalid = 0;
    ls.forEach(function (ln) {
      var u = ln.split('|')[0].trim();
      if (!u) { invalid++; return; }
      urls.push(u);
    });
    if (!urls.length) return { ok: false, notes: ['ما لقيتش روابط مفهومة'] };
    var spaces = 0, rawNonAscii = 0, doubleEncoded = 0, badPercent = 0, noScheme = 0;
    var fixed = urls.map(function (u) {
      var hasSpace = /\s/.test(u);
      var hasRaw = /[^\x00-\x7F]/.test(u);
      var dbl = /%25[0-9A-Fa-f]{2}/.test(u);
      var bad = /%(?![0-9A-Fa-f]{2})/.test(u);
      var scheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(u);
      if (hasSpace) spaces++;
      if (hasRaw) rawNonAscii++;
      if (dbl) doubleEncoded++;
      if (bad) badPercent++;
      if (!scheme) noScheme++;
      var f = u;
      if (dbl) f = f.replace(/%25([0-9A-Fa-f]{2})/g, '%$1');
      if (bad) f = f.replace(/%(?![0-9A-Fa-f]{2})/g, '%25');
      // encodeURI بيعيد ترميز % الصالحة نفسها — نحمي التسلسلات الصحيحة قبل الترميز
      var keep = [];
      f = f.replace(/%[0-9A-Fa-f]{2}/g, function (m) { keep.push(m); return 'taK3ep' + (keep.length - 1) + 'p3eK'; });
      try { f = encodeURI(f); } catch (e) { f = f.replace(/\s/g, '%20'); }
      f = f.replace(/taK3ep(\d+)p3eK/g, function (m, i) { return keep[+i]; });
      if (!scheme) f = 'https://' + f;
      return f;
    });
    var score = clamp10(10 - spaces * 1.5 - rawNonAscii - doubleEncoded * 1.5 - badPercent * 2 - noScheme - invalid * 0.5);
    var notes = ['روابط: ' + urls.length + ' — بمسافات: ' + spaces + ' — بحروف خام: ' + rawNonAscii + ' — ترميز مزدوج: ' + doubleEncoded + ' — % غلط: ' + badPercent];
    if (spaces) notes.push('⚠️ مسافات خام في الرابط بتنكسر عند النسخ والمشاركة — الصح %20');
    if (rawNonAscii) notes.push('⚠️ حروف عربية خام في الرابط — بعض الأنظمة بترفضها، الترميز الصح في المنسوخ');
    if (doubleEncoded) notes.push('⚠️ ترميز مزدوج (%2520) — اترمّز مرتين، الخادم هيدور على اسم غلط');
    if (badPercent) notes.push('🚨 علامة % مش وراها رقمين ست عشري — الرابط ده مكسور أصلًا');
    if (noScheme) notes.push('📌 روابط بلا https:// — اتضافت في النسخة المصححة');
    if (score >= 9 && !spaces && !rawNonAscii && !doubleEncoded && !badPercent && !noScheme) notes.push('✅ الروابط مرمزة صح — تنسخ وتشارك بأمان');
    notes.push('🔧 الروابط المصححة اتنسخت');
    return { ok: true, score: score, urls: urls.length, spaces: spaces, rawNonAscii: rawNonAscii, doubleEncoded: doubleEncoded, badPercent: badPercent, noScheme: noScheme, fixedText: fixed.join('\n'), notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta89panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 445–451'); h.style.flex = '1';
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

  tool('445) مدقق حجم العينة وهامش الخطأ (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل نتيجة — النتيجة | العينة | النسبة:\nرضا الجمهور | 400 | 62\nإعجاب الحلقة | 12 | 75'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب الهوامش'); var o = out(s);
    b.onclick = function () { var r = L.sampleMargin(t.value); scored(o, r); if (r.ok) copy(r.summaryText, 'النسب بهوامشها اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('446) مخطط تقليل زمن أول بايت (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مرحلة — المرحلة | ms:\nDNS | 40\nTCP | 60\nTLS | 180\nTTFB | 450'; t.style.minHeight = '95px';
    var b = el('button', 'ta22btn primary', 'ابنِ خطة التقليل'); var o = out(s);
    b.onclick = function () { var r = L.firstByte(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التقليل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('447) مدقق خريطة الموقع sitemap.xml (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق محتوى sitemap.xml:\n<url><loc>https://example.com/a</loc><lastmod>2026-12-17</lastmod></url>'; t.style.minHeight = '95px';
    var b = el('button', 'ta22btn primary', 'دقق الخريطة'); var o = out(s);
    b.onclick = function () { var r = L.sitemapCheck(t.value); scored(o, r); if (r.ok) copy(r.cleanText, 'قائمة الروابط النظيفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('448) مدقق إيقاع كشف المعلومات (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'أول سطر المدة وبعده المشاهد:\nالمدة | 60\nالانعكاس | 5 | 3 | جزئي\nالاعتراف | 48 | 9 | كامل'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الإيقاع'); var o = out(s);
    b.onclick = function () { scored(o, L.revealPacing(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('449) مدقق ملاءمة الحوار لزمن المشهد (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | ثوانيه | كلمات حواره:\nالبير | 6 | 12\nالبيت | 8 | 10'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الملاءمة'); var o = out(s);
    b.onclick = function () { var r = L.dialogueFit(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'المدد المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('450) فحص تسلسل العناوين على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص تسلسل العناوين'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
      for (var i = 0; i < els.length && samples.length < 80; i++) {
        if (wrap.contains(els[i])) continue;
        samples.push({ level: parseInt(els[i].tagName.slice(1), 10), text: (els[i].textContent || '').trim().slice(0, 60) });
      }
      scored(o, L.headingOrder(samples));
    };
    s.appendChild(b);
  });

  tool('451) مدقق ترميز الروابط (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رابط:\nhttps://example.com/قصة جديدة'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'دقق الترميز'); var o = out(s);
    b.onclick = function () { var r = L.urlEncoding(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'الروابط المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta89drawerSec')) return;
    var sec = el('div'); sec.id = 'ta89drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 445–451');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta89drawerSec')) clearInterval(iv); }, 500);
})();
