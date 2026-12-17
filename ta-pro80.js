// ta-pro80-v1 — hourly 2026-12-17 08:26 Cairo: items 382-388
// 382 report section coverage (quality: مدقق تغطية أقسام التقرير),
// 383 resource-hint planner (speed: مخطط Preconnect وPreload),
// 384 redirect-chain audit (browsing: مدقق سلسلة التحويلات),
// 385 screen-direction continuity (production: مدقق اتجاه الحركة),
// 386 script visual coverage (production: مولّد قائمة اللقطات البصرية),
// 387 reduced-motion control + live motion audit (interface: تقليل الحركة),
// 388 CSV integrity audit (tools: مدقق سلامة جداول CSV).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro80-v1';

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
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^\u0600-\u06FFa-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function tokens(s) { return normAr(s).split(' ').filter(Boolean); }
  function overlapRatio(a, b) {
    var aa = tokens(a), bb = tokens(b);
    if (!aa.length || !bb.length) return 0;
    var hit = 0;
    aa.forEach(function (w) { if (bb.indexOf(w) !== -1) hit++; });
    return hit / Math.max(aa.length, bb.length);
  }

  // 382) تغطية أقسام التقرير: قسم مطلوب غائب أو بره ترتيبه بيضعف التسليم
  function cleanHeading(s) {
    return String(s || '').replace(/^#+\s*/, '').replace(/^[-*•]\s*/, '')
      .replace(/^\d+\s*[.)\-:]\s*/, '').replace(/[:：]\s*$/, '').trim();
  }
  function extractHeadings(text) {
    var out = [];
    lines(text).forEach(function (ln) {
      var md = /^#{1,6}\s+/.test(ln);
      var colon = /[:：]\s*$/.test(ln) && ln.length <= 80;
      var shortPlain = ln.length <= 55 && !/[.!؟?،,]/.test(ln) && ln.split(/\s+/).length <= 7;
      if (md || colon || shortPlain) {
        var h = cleanHeading(ln);
        if (h) out.push(h);
      }
    });
    return out;
  }
  L.sectionCoverage = function (requiredText, reportText) {
    var required = lines(requiredText).map(cleanHeading).filter(Boolean);
    if (!required.length) return { ok: false, notes: ['اكتب الأقسام المطلوبة — قسم في كل سطر'] };
    if (!String(reportText || '').trim()) return { ok: false, notes: ['الصق التقرير أو عناوين أقسامه عشان التغطية تتقاس'] };
    var headings = extractHeadings(reportText);
    if (!headings.length) return { ok: false, notes: ['ما لقيتش عناوين أقسام واضحة — اكتب كل عنوان في سطر أو بصيغة ## العنوان'] };
    var matched = [], missing = [], positions = [];
    required.forEach(function (req) {
      var best = -1, bestScore = 0;
      headings.forEach(function (h, i) {
        var s = overlapRatio(req, h);
        if (normAr(req) === normAr(h)) s = 1;
        if (s > bestScore) { bestScore = s; best = i; }
      });
      if (best >= 0 && bestScore >= 0.6) { matched.push(req); positions.push(best); }
      else missing.push(req);
    });
    var orderIssues = 0;
    for (var i = 1; i < positions.length; i++) if (positions[i] < positions[i - 1]) orderIssues++;
    var extra = headings.filter(function (h) {
      return !required.some(function (req) { return overlapRatio(req, h) >= 0.6; });
    });
    var coveragePct = r1(matched.length / required.length * 100);
    var score = clamp10(coveragePct / 10 - orderIssues * 1.5);
    var notes = ['أقسام مطلوبة: ' + required.length + ' — موجودة: ' + matched.length + ' — التغطية: ' + coveragePct + '% — عناوين في التقرير: ' + headings.length];
    if (missing.length) notes.push('❌ أقسام ناقصة: ' + missing.join('، '));
    if (orderIssues) notes.push('⚠️ ' + orderIssues + ' قسم بره الترتيب المطلوب — رتّب العناوين قبل التسليم');
    if (extra.length) notes.push('ℹ️ عناوين زيادة عن المطلوب: ' + extra.slice(0, 6).join('، '));
    if (!missing.length && !orderIssues) notes.push('✅ كل الأقسام المطلوبة موجودة وبترتيبها — هيكل التقرير مكتمل');
    return { ok: true, score: score, required: required.length, matched: matched, missing: missing, extra: extra, coveragePct: coveragePct, orderIssues: orderIssues, headings: headings, notes: notes };
  };

  // 383) Preconnect وPreload: الاتصال المبكر لدومين حرج بيختصر زمن أول رسم
  function domainOf(raw) {
    var s = String(raw || '').trim();
    if (!s || /^(محلي|local|same|نفس الدومين)$/i.test(s)) return '';
    try { return new URL(s).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) {}
    var m = s.toLowerCase().match(/([a-z0-9-]+\.)+[a-z]{2,}/);
    return m ? m[0].replace(/^www\./, '') : '';
  }
  function resourceType(name) {
    var n = String(name || '').toLowerCase().split('?')[0];
    if (/\.css$/.test(n)) return 'style';
    if (/\.(woff2?|ttf|otf)$/.test(n)) return 'font';
    if (/\.(png|jpe?g|webp|avif|gif|svg)$/.test(n)) return 'image';
    if (/\.js$/.test(n)) return 'script';
    return 'fetch';
  }
  L.resourceHints = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الموارد — سطر لكل مورد بصيغة: الاسم | الحجم KB | الرابط أو الدومين | حرج/عادي/مؤجل'] };
    var resources = [], criticalKB = 0, totalKB = 0, seen = {}, dupes = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4) return;
      var kb = num(p[1]); if (kb === null || kb < 0) return;
      var priority = /حرج|critical|high/i.test(p[3]) ? 'critical' : /مؤجل|defer|low/i.test(p[3]) ? 'defer' : 'normal';
      var key = p[0].toLowerCase();
      if (seen[key]) dupes++; seen[key] = true;
      var r = { name: p[0], kb: kb, domain: domainOf(p[2]), priority: priority, type: resourceType(p[0]) };
      resources.push(r); totalKB += kb;
      if (priority === 'critical') criticalKB += kb;
    });
    if (!resources.length) return { ok: false, notes: ['ما لقيتش موارد مفهومة — الصيغة: الاسم | KB | الرابط أو الدومين | حرج/عادي/مؤجل'] };
    var critical = resources.filter(function (r) { return r.priority === 'critical'; });
    var domains = [];
    critical.forEach(function (r) { if (r.domain && domains.indexOf(r.domain) === -1) domains.push(r.domain); });
    var preload = critical.filter(function (r) { return r.kb <= 500; }).slice(0, 6);
    var heavyCritical = critical.filter(function (r) { return r.kb > 500; });
    var estSavedMs = domains.length * 90;
    var criticalSecs = r2(criticalKB * 8 / 10000);
    var hints = [];
    domains.slice(0, 4).forEach(function (d) { hints.push('<link rel="preconnect" href="https://' + d + '">'); });
    preload.forEach(function (r) {
      var href = /^https?:\/\//i.test(r.name) ? r.name : '/' + r.name.replace(/^\//, '');
      hints.push('<link rel="preload" href="' + href + '" as="' + r.type + '"' + (r.type === 'font' ? ' crossorigin' : '') + '>');
    });
    var tooMany = hints.length > 8;
    var score = clamp10(10 - dupes - heavyCritical.length - (tooMany ? 2 : 0) - (!critical.length ? 3 : 0));
    var notes = ['موارد: ' + resources.length + ' — حرجة: ' + critical.length + ' (' + Math.round(criticalKB) + ' KB) — الكل: ' + Math.round(totalKB) + ' KB'];
    if (domains.length) notes.push('⚡ Preconnect لـ' + domains.length + ' دومين حرج: تقدير توفير اتصال نحو ' + estSavedMs + 'ms قبل أول طلب (تقدير DNS+TCP+TLS، مش قياس شبكة)');
    if (critical.length) notes.push('زمن نقل الموارد الحرجة وحده نحو ' + criticalSecs + ' ثانية على 10 Mbps — الـPreload يبدأها بدري لكنه ما يصغّرش حجمها');
    if (heavyCritical.length) notes.push('⚠️ ' + heavyCritical.length + ' مورد حرج أكبر من 500 KB — اضغطه أو قسّمه قبل ما تعمله Preload');
    if (tooMany) notes.push('⚠️ التلميحات كتير (' + hints.length + ') — أكتر من 8 بيتنافس على أولوية الشبكة، خلّي الحرج بس');
    if (dupes) notes.push('⚠️ ' + dupes + ' مورد مكرر بالاسم — شيل التكرار قبل التطبيق');
    if (!critical.length) notes.push('ℹ️ مفيش موارد موسومة حرجة — علّم CSS والخط وصورة أول شاشة بس');
    if (score >= 9) notes.push('✅ خطة التلميحات مركزة — طبّقها وقارن زمن أول رسم قبل وبعد');
    return { ok: true, score: score, resources: resources.length, critical: critical.length, criticalKB: Math.round(criticalKB), totalKB: Math.round(totalKB), domains: domains, estSavedMs: estSavedMs, criticalSecs: criticalSecs, heavyCritical: heavyCritical.length, dupes: dupes, hints: hints, copyText: hints.join('\n'), notes: notes };
  };

  // 384) سلسلة التحويلات: كل قفزة زمن ومخاطرة، والنزول لـhttp كسر للتشفير
  function normUrl(u) {
    try {
      var x = new URL(u);
      x.hash = '';
      if (x.pathname.length > 1) x.pathname = x.pathname.replace(/\/$/, '');
      return x.href;
    } catch (e) { return String(u || '').trim(); }
  }
  L.redirectChain = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق سلسلة التحويلات — سطر لكل خطوة بصيغة: الرابط | كود الحالة'] };
    var steps = [];
    ls.forEach(function (ln) {
      var m = ln.match(/https?:\/\/[^\s|]+/i);
      if (!m) return;
      var rest = ln.replace(m[0], '');
      var sm = digits(rest).match(/\b(200|201|204|301|302|303|307|308|400|401|403|404|410|429|500|502|503)\b/);
      var parsed = null;
      try { parsed = new URL(m[0]); } catch (e) { return; }
      steps.push({ url: normUrl(m[0]), host: parsed.hostname.toLowerCase().replace(/^www\./, ''), protocol: parsed.protocol, status: sm ? parseInt(sm[1], 10) : null });
    });
    if (!steps.length) return { ok: false, notes: ['ما لقيتش روابط http/https في السلسلة'] };
    var hops = Math.max(0, steps.length - 1);
    var seen = {}, loops = [];
    steps.forEach(function (s) { if (seen[s.url] && loops.indexOf(s.url) === -1) loops.push(s.url); seen[s.url] = true; });
    var downgrades = 0, crossDomain = 0;
    for (var i = 1; i < steps.length; i++) {
      if (steps[i - 1].protocol === 'https:' && steps[i].protocol === 'http:') downgrades++;
      if (steps[i - 1].host !== steps[i].host) crossDomain++;
    }
    var finalStep = steps[steps.length - 1];
    var finalBad = finalStep.status != null && finalStep.status >= 400;
    var missingStatus = steps.filter(function (s) { return s.status === null; }).length;
    var score = clamp10(10 - Math.max(0, hops - 1) * 1.5 - loops.length * 4 - downgrades * 3 - crossDomain - (finalBad ? 3 : 0) - (missingStatus ? 1 : 0));
    var notes = ['خطوات: ' + steps.length + ' — قفزات: ' + hops + ' — عبور دومينات: ' + crossDomain + ' — نزول من https: ' + downgrades];
    if (loops.length) notes.push('🚨 حلقة تحويل: نفس الرابط بيتكرر — المتصفح هيوقف عند حد التحويلات');
    if (downgrades) notes.push('🚨 نزول من https إلى http في السلسلة — التشفير بيقع في النص، صلّح القفزة دي');
    if (hops > 3) notes.push('⚠️ أكتر من 3 قفزات — اختصر السلسلة لرابط نهائي مباشر، كل قفزة زمن وفرصة فشل');
    if (finalBad) notes.push('❌ الخطوة الأخيرة حالتها ' + finalStep.status + ' — السلسلة بتنتهي بخطأ مش بصفحة');
    if (missingStatus) notes.push('ℹ️ ' + missingStatus + ' خطوة من غير كود حالة — الكود بيفرق بين تحويل دائم ومؤقت');
    if (score >= 9) notes.push('✅ السلسلة قصيرة وآمنة وبتنتهي بصفحة سليمة');
    return { ok: true, score: score, steps: steps.length, hops: hops, loops: loops, downgrades: downgrades, crossDomain: crossDomain, finalStatus: finalStep.status, finalUrl: finalStep.url, missingStatus: missingStatus, notes: notes };
  };

  // 385) اتجاه الحركة: عكس الاتجاه من غير لقطة تأسيس بيكسر محور المشهد
  function directionOf(s) {
    var x = String(s || '');
    if (/يمين|right|→/i.test(x)) return 'right';
    if (/يسار|شمال|left|←/i.test(x)) return 'left';
    if (/للكاميرا|نحو الكاميرا|toward|approach/i.test(x)) return 'toward';
    if (/بعيد|away|يبتعد/i.test(x)) return 'away';
    if (/ثابت|static|still/i.test(x)) return 'static';
    return '';
  }
  L.screenDirection = function (text) {
    var ls = lines(text);
    if (ls.length < 2) return { ok: false, notes: ['الصق المشاهد — سطر لكل مشهد بصيغة: المشهد | يمين/يسار/ثابت | قطع واسع (اختياري)'] };
    var scenes = [];
    ls.forEach(function (ln, i) {
      var dir = directionOf(ln);
      if (!dir) return;
      scenes.push({ n: i + 1, label: ln.split('|')[0].trim() || ('مشهد ' + (i + 1)), dir: dir, reset: /تأسيس|واسع|محور جديد|reset|establishing|wide/i.test(ln) });
    });
    var moving = scenes.filter(function (s) { return s.dir !== 'static'; });
    if (moving.length < 2) return { ok: false, notes: ['محتاج مشهدين حركة على الأقل باتجاه واضح عشان الاستمرارية تتقاس'] };
    var jumps = [], changes = 0, resets = 0, last = null, sameRun = 1, maxSameRun = 1;
    scenes.forEach(function (s) {
      if (s.reset) resets++;
      if (s.dir === 'static') return;
      if (last) {
        var opposite = (last.dir === 'right' && s.dir === 'left') || (last.dir === 'left' && s.dir === 'right') ||
          (last.dir === 'toward' && s.dir === 'away') || (last.dir === 'away' && s.dir === 'toward');
        if (s.dir !== last.dir) changes++;
        if (opposite && !s.reset) jumps.push(s);
        if (s.dir === last.dir) { sameRun++; if (sameRun > maxSameRun) maxSameRun = sameRun; } else sameRun = 1;
      }
      last = s;
    });
    var plan = scenes.map(function (s) {
      var needsReset = jumps.indexOf(s) !== -1;
      return s.label + ' | ' + ({ right: 'يمين', left: 'يسار', toward: 'للكاميرا', away: 'بعيد', static: 'ثابت' })[s.dir] + (needsReset ? ' | أضف قطعًا واسعًا قبلها' : (s.reset ? ' | قطع واسع' : ''));
    }).join('\n');
    var score = clamp10(10 - jumps.length * 3 - (maxSameRun >= 5 ? 1 : 0));
    var notes = ['مشاهد حركة: ' + moving.length + ' — تغييرات اتجاه: ' + changes + ' — لقطات تأسيس: ' + resets + ' — قفزات محور: ' + jumps.length];
    jumps.forEach(function (s) { notes.push('⚠️ «' + s.label + '» عكس اتجاه اللي قبله من غير لقطة تأسيس — المشاهد هيحس إن الشخصية لفت فجأة'); });
    if (maxSameRun >= 5) notes.push('ℹ️ ' + maxSameRun + ' مشاهد ورا بعض في اتجاه واحد — رتابة بصرية، اكسرها بتفصيلة أو زاوية جديدة');
    if (!jumps.length) notes.push('✅ اتجاه الحركة متسق — أي عكس اتجاه متغطي بلقطة تأسيس');
    return { ok: true, score: score, scenes: scenes.length, moving: moving.length, changes: changes, resets: resets, jumps: jumps.length, maxSameRun: maxSameRun, planText: plan, notes: notes };
  };

  // 386) التغطية البصرية: سطر سرد من غير فعل أو شيء يتشاف صعب يتحول للقطة
  var ACTIONS = ['يفتح', 'يمشي', 'يجري', 'ينظر', 'يمسك', 'يدخل', 'يخرج', 'يقع', 'يصرخ', 'يبتسم', 'يبكي', 'يرفع', 'يحط', 'يقف', 'يجلس', 'يركب', 'يسوق', 'يكتب', 'يقرا', 'يشير', 'يخبط', 'يدور', 'يضحك', 'يهرب', 'يخبي', 'يطلع', 'ينزل', 'يقرب', 'يبعد', 'يشرب', 'ياكل', 'يدفع', 'ياخد', 'يرمي', 'يشد', 'يزق'];
  var VISUALS = ['باب', 'بير', 'شارع', 'عربيه', 'كوبايه', 'موبايل', 'شنطه', 'ورقه', 'صوره', 'نور', 'ضلمه', 'مطر', 'سوق', 'بيت', 'اوضه', 'شباك', 'سلم', 'رصيف', 'كرسي', 'مفتاح', 'فلوس', 'ساندوتش', 'حيطه', 'ارض', 'سما', 'قهوه', 'شاي', 'عيش', 'كتاب', 'قلم', 'سرير', 'مطبخ', 'حاره', 'محل', 'قطر', 'اتوبيس', 'ميكروباص', 'شجره', 'كوبري', 'بحر', 'نيل'];
  function hasCue(line, list) {
    var n = normAr(line);
    return list.some(function (w) { return n.indexOf(normAr(w)) !== -1; });
  }
  L.visualCoverage = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق سطور السكريبت — سطر لكل جملة أو كلام'] };
    var covered = 0, uncovered = [], shots = [];
    ls.forEach(function (ln, i) {
      var action = hasCue(ln, ACTIONS), visual = hasCue(ln, VISUALS);
      var dialogue = /[:：«»"]/.test(ln) || /قال|قالت|سأل|رد/.test(ln);
      var ok = action || visual;
      if (ok) covered++; else uncovered.push(i + 1);
      var suggestion;
      if (action && visual) suggestion = 'لقطة فعل واضحة على العنصر البصري في السطر';
      else if (action) suggestion = 'لقطة متوسطة للفعل مع إظهار المكان';
      else if (visual) suggestion = 'لقطة تفصيلية للعنصر البصري ثم رد فعل';
      else if (dialogue) suggestion = 'لقطة رد فعل قريبة على وش المتكلم أو اللي بيسمع';
      else suggestion = 'حوّل السطر لفعل أو شيء يتشاف قبل التوليد';
      shots.push('لقطة ' + (i + 1) + ': ' + suggestion + ' — «' + ln.slice(0, 70) + '»');
    });
    var coveragePct = r1(covered / ls.length * 100);
    var score = clamp10(coveragePct / 10);
    var notes = ['سطور: ' + ls.length + ' — لها أساس بصري: ' + covered + ' — التغطية: ' + coveragePct + '%'];
    if (uncovered.length) notes.push('⚠️ سطور بلا فعل أو عنصر بصري: ' + uncovered.join('، ') + ' — دي اللي بتطلع صور عامة ما تحكيش حاجة');
    if (coveragePct >= 85) notes.push('✅ أغلب السطور قابلة للتصوير مباشرة — قائمة اللقطات جاهزة');
    else notes.push('🔧 زوّد لكل سطر ناقص فعلًا واحدًا أو شيئًا يتشاف، وخلّي الكلام على رد فعل مش على فراغ');
    return { ok: true, score: score, lines: ls.length, covered: covered, uncovered: uncovered, coveragePct: coveragePct, shotList: shots.join('\n'), notes: notes };
  };

  // 387) تقليل الحركة: أنيميشن لا نهائي أو طويل بيشتت وبيتعب ناس كتير
  L.motionAudit = function (samples) {
    if (!Array.isArray(samples) || !samples.length) return { ok: false, notes: ['ما لقيتش عناصر أفحص حركتها في الصفحة'] };
    var animated = 0, infinite = 0, long = 0, transitions = 0;
    samples.forEach(function (s) {
      if (s.animated) animated++;
      if (s.infinite) infinite++;
      if (s.durationMs != null && s.durationMs > 1000) long++;
      if (s.transition) transitions++;
    });
    var score = clamp10(10 - infinite * 2 - long - (animated > 12 ? 2 : 0));
    var notes = ['عناصر اتفحصت: ' + samples.length + ' — متحركة: ' + animated + ' — لا نهائية: ' + infinite + ' — أطول من ثانية: ' + long + ' — انتقالات: ' + transitions];
    if (infinite) notes.push('⚠️ حركة لا نهائية شغالة على طول — وقفها أو هدّيها، دي أكتر حاجة بتتعب العين');
    if (long) notes.push('ℹ️ حركات أطول من ثانية — على الموبايل بتبان بطء، قصّرها أو شيلها');
    if (!animated && !transitions) notes.push('✅ الصفحة هادية — مفيش حركة مزعجة');
    notes.push('🔧 زرار «تقليل الحركة» تحت بيوقف الأنيميشن والانتقالات فورًا وبيتحفظ اختيارك على الجهاز');
    return { ok: true, score: score, total: samples.length, animated: animated, infinite: infinite, long: long, transitions: transitions, notes: notes };
  };

  // 388) سلامة CSV: صف ناقص عمود بيحرّف كل اللي بعده في أي تحليل
  function parseCsvRows(text, delim) {
    var rows = [], row = [], cell = '', quoted = false;
    var s = String(text || '');
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (quoted) {
        if (c === '"') {
          if (s[i + 1] === '"') { cell += '"'; i++; }
          else quoted = false;
        } else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === delim) { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  L.csvAudit = function (text) {
    var rawLines = String(text || '').split(/\r?\n/).filter(function (x) { return x.trim() !== ''; });
    if (rawLines.length < 2) return { ok: false, notes: ['الصق جدول CSV — سطر عناوين وسطر بيانات واحد على الأقل'] };
    var first = rawLines[0];
    var delim = [',', ';', '\t'].sort(function (a, b) { return first.split(b).length - first.split(a).length; })[0];
    var rows = parseCsvRows(text, delim).filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
    if (rows.length < 2) return { ok: false, notes: ['الجدول محتاج سطر عناوين وصف بيانات واحد على الأقل'] };
    var headers = rows[0].map(function (h) { return String(h).trim(); });
    var cols = headers.length;
    var seenH = {}, dupHeaders = [], emptyHeaders = 0;
    headers.forEach(function (h) {
      var k = normAr(h);
      if (!k) emptyHeaders++;
      else if (seenH[k] && dupHeaders.indexOf(h) === -1) dupHeaders.push(h);
      seenH[k] = true;
    });
    var data = rows.slice(1);
    var ragged = [], emptyCells = 0, emptyRows = 0;
    var colStats = headers.map(function () { return { numeric: 0, text: 0, empty: 0 }; });
    data.forEach(function (r, ri) {
      if (r.length !== cols) ragged.push(ri + 2);
      if (r.every(function (c) { return String(c).trim() === ''; })) emptyRows++;
      for (var c = 0; c < cols; c++) {
        var v = String(r[c] == null ? '' : r[c]).trim();
        if (!v) { emptyCells++; colStats[c].empty++; }
        else if (num(v) !== null && /^[\d٠-٩۰-۹.,\-+%٪\s]+$/.test(v)) colStats[c].numeric++;
        else colStats[c].text++;
      }
    });
    var mixed = [];
    colStats.forEach(function (st, c) {
      var filled = st.numeric + st.text;
      if (filled >= 3 && st.numeric / filled >= 0.7 && st.text > 0) mixed.push(headers[c] || ('عمود ' + (c + 1)));
    });
    var score = clamp10(10 - ragged.length * 2 - dupHeaders.length * 2 - emptyHeaders - mixed.length - (emptyCells ? 1 : 0));
    var notes = ['صفوف بيانات: ' + data.length + ' — أعمدة: ' + cols + ' — الفاصل: ' + (delim === '\t' ? 'تاب' : delim) + ' — خلايا فاضية: ' + emptyCells];
    if (ragged.length) notes.push('❌ صفوف عدد أعمدتها مختلف: ' + ragged.slice(0, 8).join('، ') + ' — فاصلة ناقصة أو زيادة بتحرّف الصف كله');
    if (dupHeaders.length) notes.push('⚠️ عناوين أعمدة مكررة: ' + dupHeaders.join('، ') + ' — أي تحليل هيخلط بينهم');
    if (emptyHeaders) notes.push('⚠️ ' + emptyHeaders + ' عمود بلا عنوان — سمّيه قبل ما الجدول يتنقل');
    if (mixed.length) notes.push('⚠️ أعمدة رقمية فيها نصوص شاذة: ' + mixed.join('، ') + ' — غالبًا خطأ إدخال أو وحدة ملزوقة في الرقم');
    if (emptyRows) notes.push('ℹ️ ' + emptyRows + ' صف فاضي بالكامل جوه البيانات');
    if (score >= 9) notes.push('✅ الجدول سليم البنية — جاهز للتحليل أو النقل');
    return { ok: true, score: score, rows: data.length, cols: cols, delimiter: delim, ragged: ragged, dupHeaders: dupHeaders, emptyHeaders: emptyHeaders, emptyCells: emptyCells, mixedColumns: mixed, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  // 387 actual control: one switch quiets animation app-wide and persists.
  var MOTION_KEY = 'ta80_reduce_motion';
  function motionEnabled() {
    try {
      var saved = localStorage.getItem(MOTION_KEY);
      if (saved === '1') return true;
      if (saved === '0') return false;
    } catch (e) {}
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function applyMotion(on) {
    var root = document.documentElement;
    if (on) root.classList.add('ta80-reduce-motion'); else root.classList.remove('ta80-reduce-motion');
    var st = document.getElementById('ta80MotionStyle');
    if (!st) {
      st = document.createElement('style'); st.id = 'ta80MotionStyle';
      st.textContent = 'html.ta80-reduce-motion *,html.ta80-reduce-motion *::before,html.ta80-reduce-motion *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}';
      document.head.appendChild(st);
    }
    try { localStorage.setItem(MOTION_KEY, on ? '1' : '0'); } catch (e) {}
    return on;
  }
  applyMotion(motionEnabled());

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta80panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 382–388'); h.style.flex = '1';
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

  tool('382) مدقق تغطية أقسام التقرير (جودة)', function (s) {
    var req = el('textarea'); req.placeholder = 'الأقسام المطلوبة — قسم في كل سطر:\nالملخص\nالأرقام\nالقرارات'; req.style.minHeight = '60px';
    var rep = el('textarea'); rep.placeholder = 'الصق التقرير أو عناوين أقسامه — عناوين ## أو سطر ينتهي بـ:'; rep.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'دقق التغطية'); var o = out(s);
    b.onclick = function () { var r = L.sectionCoverage(req.value, rep.value); scored(o, r); if (r.ok && r.missing.length) copy(r.missing.join('\n'), 'الأقسام الناقصة اتنسخت ✓'); };
    s.appendChild(req); s.appendChild(rep); s.appendChild(b);
  });

  tool('383) مخطط Preconnect وPreload (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مورد — الاسم | KB | الرابط أو الدومين | حرج/عادي/مؤجل:\napp.css | 80 | محلي | حرج\nhero.webp | 240 | cdn.example.com | حرج'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'ابنِ خطة التلميحات'); var o = out(s);
    b.onclick = function () { var r = L.resourceHints(t.value); scored(o, r); if (r.ok && r.copyText) copy(r.copyText, 'وسوم التلميحات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('384) مدقق سلسلة التحويلات (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل خطوة — الرابط | كود الحالة:\nhttps://example.com/old | 301\nhttps://example.com/new | 200'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'دقق السلسلة'); var o = out(s);
    b.onclick = function () { var r = L.redirectChain(t.value); scored(o, r); if (r.ok) copy(r.finalUrl, 'الرابط النهائي اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('385) مدقق اتجاه الحركة بين المشاهد (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الاتجاه | قطع واسع (اختياري):\nخروج من البيت | يمين\nدخول السوق | يسار'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'دقق الاستمرارية'); var o = out(s);
    b.onclick = function () { var r = L.screenDirection(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الاتجاهات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('386) مولّد قائمة اللقطات البصرية (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق سطور السكريبت — الفحص بيعلّم السطر اللي ما يتصوّرش ويبني قائمة لقطات'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'ابنِ قائمة اللقطات'); var o = out(s);
    b.onclick = function () { var r = L.visualCoverage(t.value); scored(o, r); if (r.ok) copy(r.shotList, 'قائمة اللقطات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('387) تقليل الحركة وفحصها على جهازك (واجهة، حي)', function (s) {
    var toggle = el('button', 'ta22btn primary');
    var audit = el('button', 'ta22btn', 'افحص الحركة دلوقتي');
    var o = out(s);
    function paintToggle() { toggle.textContent = document.documentElement.classList.contains('ta80-reduce-motion') ? 'تقليل الحركة: شغال — دوس للإيقاف' : 'تقليل الحركة: مقفول — دوس للتشغيل'; }
    paintToggle();
    toggle.onclick = function () {
      var on = applyMotion(!document.documentElement.classList.contains('ta80-reduce-motion'));
      paintToggle();
      o.textContent = on ? '✅ تقليل الحركة شغال دلوقتي — الأنيميشن والانتقالات هديت في التطبيق كله واختيارك محفوظ على الجهاز' : 'تقليل الحركة اتقفل — الحركة رجعت لطبيعتها واختيارك محفوظ على الجهاز';
    };
    audit.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('body *');
      for (var i = 0; i < els.length && samples.length < 300; i++) {
        var e2 = els[i];
        if (wrap.contains(e2)) continue;
        var cs = null;
        try { cs = window.getComputedStyle(e2); } catch (err) {}
        if (!cs) continue;
        var animName = cs.animationName && cs.animationName !== 'none';
        var dur = parseFloat(cs.animationDuration) || 0;
        var trans = parseFloat(cs.transitionDuration) || 0;
        samples.push({ kind: e2.tagName.toLowerCase(), animated: !!animName, infinite: animName && /infinite/.test(cs.animationIterationCount || ''), durationMs: animName ? Math.round(dur * 1000) : null, transition: trans > 0 });
      }
      scored(o, L.motionAudit(samples));
    };
    s.appendChild(toggle); s.appendChild(audit);
  });

  tool('388) مدقق سلامة جداول CSV (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق جدول CSV — الفحص بيمسك صفوف ناقصة الأعمدة وعناوين مكررة وأعمدة مخلوطة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الجدول'); var o = out(s);
    b.onclick = function () { scored(o, L.csvAudit(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta80drawerSec')) return;
    var sec = el('div'); sec.id = 'ta80drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 382–388');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta80drawerSec')) clearInterval(iv); }, 500);
})();
