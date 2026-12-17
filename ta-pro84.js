// ta-pro84-v1 — hourly 2026-12-17 14:26 Cairo: items 410-416
// 410 claim-scope audit (quality: مدقق حدود الادعاء),
// 411 request-waterfall planner (speed: مخطط سلاسل الطلبات),
// 412 canonical URL audit (browsing: مدقق الرابط الأساسي),
// 413 transition-variety audit (production: مدقق تنوع الانتقالات),
// 414 WebVTT audit (production: مدقق ترجمة WebVTT),
// 415 clipped-text scan (interface: فحص النصوص المقصوصة),
// 416 Markdown-link audit (tools: مدقق روابط Markdown).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro84-v1';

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

  // 410) حدود الادعاء: «دائمًا/كل/مضمون» بلا رقم أو مصدر وعد أكبر من الدليل
  var ABS_WORDS = ['دايما', 'ابدا', 'كل', 'جميع', 'مضمون', 'مستحيل', 'نهاييا', 'قطعا', 'always', 'never', 'all', 'guaranteed', 'impossible'];
  var HEDGE_WORDS = ['غالبا', 'ربما', 'قد', 'ممكن', 'احيانا', 'عاده', 'maybe', 'often', 'sometimes', 'usually'];
  var SUPPORT_WORDS = ['مثال', 'قياس', 'دراسه', 'حسب', 'مصدر', 'بيانات', 'تجربه', 'example', 'measured', 'study', 'data'];
  L.claimScope = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الادعاءات — ادعاء في كل سطر عشان حدود كل ادعاء تتقاس على دليله'] };
    var absoluteClaims = 0, unsupportedAbsolutes = 0, hedgedClaims = 0, contradictions = 0, unsupportedLines = [];
    ls.forEach(function (ln, i) {
      var n = normAr(ln);
      var absolute = hasAny(n, ABS_WORDS);
      var hedged = hasAny(n, HEDGE_WORDS);
      var supported = /\d/.test(digits(ln)) || ln.indexOf('%') !== -1 || hasAny(n, SUPPORT_WORDS);
      if (absolute) absoluteClaims++;
      if (hedged) hedgedClaims++;
      if (absolute && hedged) contradictions++;
      if (absolute && !supported) { unsupportedAbsolutes++; unsupportedLines.push(i + 1); }
    });
    var score = clamp10(10 - unsupportedAbsolutes * 2 - contradictions * 1.5 - (absoluteClaims > 0 && hedgedClaims === 0 && unsupportedAbsolutes > 0 ? 1 : 0));
    var notes = ['ادعاءات: ' + ls.length + ' — مطلقة: ' + absoluteClaims + ' — مطلقة بلا سند رقمي/مصدري: ' + unsupportedAbsolutes + ' — محددة باحتمال: ' + hedgedClaims];
    unsupportedLines.slice(0, 6).forEach(function (n) { notes.push('🚨 السطر ' + n + ' ادعاء مطلق بلا رقم ولا مثال ولا مصدر — ضيّق حدوده («غالبًا/في العينة دي») أو هات سنده'); });
    if (contradictions) notes.push('⚠️ ' + contradictions + ' سطر بيجمع إطلاقًا وترددًا في نفس الجملة — اختار موقفًا واحدًا واضحًا');
    if (absoluteClaims && !unsupportedAbsolutes) notes.push('ℹ️ الادعاءات المطلقة مسنودة بأرقام أو مصادر في نفس سطورها');
    if (score >= 9) notes.push('✅ حدود الادعاءات متناسبة مع أدلتها — لا وعود أكبر من سندها');
    return { ok: true, score: score, claims: ls.length, absoluteClaims: absoluteClaims, unsupportedAbsolutes: unsupportedAbsolutes, hedgedClaims: hedgedClaims, contradictions: contradictions, unsupportedLines: unsupportedLines, notes: notes };
  };

  // 411) سلاسل الطلبات: زمن الصفحة بيتحكم فيه أطول سلسلة اعتماد، مش مجموع الكل
  L.waterfall = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الطلبات — سطر لكل طلب بصيغة: الاسم | البداية ms | المدة ms | يعتمد على (اسم أو -)'] };
    var tasks = {}, order = [], unknownDeps = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4) { invalid++; return; }
      var start = num(p[1]), dur = num(p[2]);
      if (!p[0] || start === null || dur === null || start < 0 || dur < 0) { invalid++; return; }
      var dep = p[3] === '-' || p[3] === '—' || normAr(p[3]) === 'لا' ? null : p[3];
      tasks[p[0]] = { name: p[0], start: start, dur: dur, dep: dep };
      order.push(p[0]);
    });
    if (!order.length) return { ok: false, notes: ['ما لقيتش طلبات مفهومة — الصيغة: الاسم | البداية ms | المدة ms | يعتمد على'] };
    order.forEach(function (name) {
      var dep = tasks[name].dep;
      if (dep && !tasks[dep]) unknownDeps.push(name + ' ← ' + dep);
    });
    var memo = {}, visiting = {}, cycles = 0;
    function finish(name) {
      if (memo[name]) return memo[name];
      if (visiting[name]) { cycles++; return { finish: tasks[name].start + tasks[name].dur, path: [name], critical: tasks[name].dur }; }
      visiting[name] = true;
      var t = tasks[name];
      var base = t.start, path = [name], critical = t.dur;
      if (t.dep && tasks[t.dep]) {
        var prev = finish(t.dep);
        base = Math.max(base, prev.finish);
        path = prev.path.concat([name]);
        critical = prev.critical + t.dur;
      }
      visiting[name] = false;
      memo[name] = { finish: base + t.dur, path: path, critical: critical };
      return memo[name];
    }
    var minStart = Math.min.apply(null, order.map(function (n) { return tasks[n].start; }));
    var best = null;
    order.forEach(function (name) {
      var f = finish(name);
      if (!best || f.finish > best.finish || (f.finish === best.finish && f.critical > best.critical)) best = f;
    });
    var currentSpan = Math.round(best.finish - minStart);
    var criticalMs = Math.round(best.critical);
    var savingsMs = Math.max(0, currentSpan - criticalMs);
    var bottleneck = null, bottleneckPct = 0;
    best.path.forEach(function (name) {
      var pct = criticalMs > 0 ? tasks[name].dur / criticalMs * 100 : 0;
      if (pct > bottleneckPct) { bottleneckPct = pct; bottleneck = name; }
    });
    var deepChain = best.path.length >= 4;
    var heavyBottleneck = best.path.length > 1 && bottleneckPct >= 40;
    var score = clamp10(10 - (deepChain ? 1.5 : 0) - (heavyBottleneck ? 2 : 0) - unknownDeps.length * 2 - cycles * 3 - (savingsMs > 300 ? 2 : savingsMs > 100 ? 1 : 0));
    var notes = ['طلبات: ' + order.length + ' — مدى التحميل الحالي: ' + currentSpan + 'ms — السلسلة الحرجة: ' + criticalMs + 'ms عبر ' + best.path.length + ' طلب — فجوات قابلة للضغط: ' + savingsMs + 'ms'];
    notes.push('⛓️ السلسلة الحرجة: ' + best.path.join(' ← '));
    if (savingsMs > 100) notes.push('⚡ فيه ' + savingsMs + 'ms فجوات انتظار داخل السلسلة — قدّم بدايات الطلبات التابعة لنهاية اعتمادها فورًا');
    if (heavyBottleneck) notes.push('🚨 «' + bottleneck + '» وحده ' + r1(bottleneckPct) + '% من السلسلة الحرجة — صغّره أو قسّمه قبل أي تحسين تاني');
    if (deepChain) notes.push('⚠️ عمق الاعتماد ' + best.path.length + ' طلبات — كل طلب بيستنى اللي قبله، فكّ الاعتماد أو ادمج الخطوات');
    unknownDeps.slice(0, 5).forEach(function (u) { notes.push('❌ اعتماد على طلب مش موجود: ' + u); });
    if (cycles) notes.push('🚨 فيه اعتماد دائري — طلب بيستنى نفسه عبر السلسلة، التحميل هيقف');
    if (score >= 9) notes.push('✅ السلسلة مضغوطة — مفيش فجوات انتظار ولا عنق زجاجة غالب');
    return { ok: true, score: score, tasks: order.length, currentSpan: currentSpan, criticalMs: criticalMs, savingsMs: savingsMs, criticalPath: best.path, depth: best.path.length, bottleneck: bottleneck, bottleneckPct: r1(bottleneckPct), unknownDeps: unknownDeps.length, cycles: cycles, notes: notes };
  };

  // 412) الرابط الأساسي: canonical غلط بيقول لمحرك البحث إن صفحتك نسخة من غيرها
  function parseUrl(u) { try { return new URL(String(u || '')); } catch (e) { return null; } }
  function cleanCanonical(u) {
    var x = parseUrl(u);
    if (!x) return '';
    x.protocol = 'https:';
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid'].forEach(function (k) { x.searchParams.delete(k); });
    if (x.pathname.length > 1) x.pathname = x.pathname.replace(/\/+$/, '');
    x.hash = '';
    return x.toString();
  }
  function sameUrl(a, b) { return cleanCanonical(a) === cleanCanonical(b); }
  L.canonicalAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الصفحات — سطر لكل صفحة بصيغة: رابط الصفحة | رابط canonical (أو - لو ناقص)'] };
    var pages = [], missing = 0, nonSelf = [], insecure = 0, tracking = 0, invalid = 0, byCanonical = {};
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2) return;
      var page = parseUrl(p[0]);
      if (!page) { invalid++; return; }
      var rawCanon = p[1];
      var hasCanon = rawCanon && rawCanon !== '-' && rawCanon !== '—';
      var canon = hasCanon ? parseUrl(rawCanon) : null;
      pages.push({ page: p[0], canon: rawCanon });
      if (!hasCanon || !canon) { missing++; return; }
      if (canon.protocol !== 'https:') insecure++;
      if (/[?&](utm_|fbclid|gclid)/i.test(rawCanon)) tracking++;
      if (!sameUrl(p[0], rawCanon)) nonSelf.push(p[0]);
      var key = cleanCanonical(rawCanon);
      byCanonical[key] = (byCanonical[key] || 0) + 1;
    });
    if (!pages.length) return { ok: false, notes: ['ما لقيتش صفحات مفهومة — الصيغة: رابط الصفحة | رابط canonical'] };
    var duplicates = Object.keys(byCanonical).filter(function (k) { return byCanonical[k] > 1; });
    var snippet = pages.map(function (p) { return '<link rel="canonical" href="' + cleanCanonical(p.page) + '">'; }).join('\n');
    var score = clamp10(10 - missing * 2 - nonSelf.length * 1.5 - insecure * 2 - tracking - duplicates.length * 2 - invalid);
    var notes = ['صفحات: ' + pages.length + ' — canonical ناقص/غير صالح: ' + missing + ' — غير ذاتي: ' + nonSelf.length + ' — http: ' + insecure + ' — بباراميترات تتبع: ' + tracking + ' — مكرر بين صفحات: ' + duplicates.length];
    if (missing) notes.push('❌ ' + missing + ' صفحة بلا canonical صالح — محرك البحث هيختار النسخة بنفسه');
    nonSelf.slice(0, 5).forEach(function (u) { notes.push('⚠️ canonical غير ذاتي في ' + u + ' — الصفحة بتعلن نفسها نسخة من رابط تاني، اتأكد إنه مقصود'); });
    if (insecure) notes.push('🚨 ' + insecure + ' canonical بـhttp — الأساسي لازم يكون النسخة الآمنة https');
    if (tracking) notes.push('⚠️ ' + tracking + ' canonical فيه باراميترات تتبع — الأساسي بيتكتب نضيف من غير utm');
    duplicates.slice(0, 4).forEach(function (u) { notes.push('🚨 أكتر من صفحة بتعلن نفس الأساسي: ' + u + ' — واحدة بس هتتفهرس'); });
    if (score >= 9) notes.push('✅ الروابط الأساسية ذاتية ونضيفة وآمنة');
    notes.push('🔧 وسوم canonical ذاتية مصححة اتنسخت');
    return { ok: true, score: score, pages: pages.length, missing: missing, nonSelf: nonSelf.length, insecure: insecure, tracking: tracking, duplicates: duplicates.length, snippetText: snippet, notes: notes };
  };

  // 413) تنوع الانتقالات: نفس الانتقال ورا بعض بيحوّل الإيقاع لعادة مملة
  function transitionKind(norm) {
    if (hasAny(norm, ['قطع', 'cut', 'hard'])) return 'cut';
    if (hasAny(norm, ['تلاشي', 'fade', 'dissolve', 'ذوبان'])) return 'fade';
    if (hasAny(norm, ['سريع', 'whip', 'مسح', 'pan'])) return 'whip';
    if (hasAny(norm, ['زوم', 'zoom', 'تقريب'])) return 'zoom';
    if (hasAny(norm, ['مطابقه', 'match', 'شكل'])) return 'match';
    if (hasAny(norm, ['اسود', 'black', 'سواد'])) return 'black';
    return null;
  }
  var TRANS_AR = { cut: 'قطع', fade: 'تلاشي', whip: 'مسح سريع', zoom: 'زوم', match: 'مطابقة شكل', black: 'سواد' };
  L.transitionVariety = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق المشاهد — سطر لكل مشهد بصيغة: المشهد | الانتقال للدخول | مدة المشهد ث'] };
    var scenes = [], counts = {}, unknown = 0, slowInFast = [];
    ls.forEach(function (ln, i) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3) return;
      var dur = num(p[2]);
      if (dur === null || dur < 0) return;
      var kind = transitionKind(normAr(p[1]));
      if (!kind) unknown++;
      else counts[kind] = (counts[kind] || 0) + 1;
      if (kind === 'fade' && dur < 3) slowInFast.push(i + 1);
      scenes.push({ n: i + 1, label: p[0], kind: kind, dur: dur });
    });
    if (scenes.length < 3) return { ok: false, notes: ['محتاج 3 مشاهد على الأقل بصيغة: المشهد | الانتقال | المدة'] };
    var longestRun = 1, run = 1, dominant = null, dominantCount = 0;
    for (var i = 1; i < scenes.length; i++) {
      if (scenes[i].kind && scenes[i].kind === scenes[i - 1].kind) { run++; longestRun = Math.max(longestRun, run); }
      else run = 1;
    }
    Object.keys(counts).forEach(function (k) { if (counts[k] > dominantCount) { dominantCount = counts[k]; dominant = k; } });
    var known = scenes.length - unknown;
    var dominantPct = known > 0 ? r1(dominantCount / known * 100) : 0;
    var score = clamp10(10 - Math.max(0, longestRun - 2) * 1.5 - slowInFast.length * 1.5 - unknown - (dominantPct > 70 ? 1.5 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — أنواع انتقال معروفة: ' + Object.keys(counts).length + ' — أطول تكرار متتالٍ: ' + longestRun + ' — الغالب: ' + (dominant ? TRANS_AR[dominant] + ' (' + dominantPct + '%)' : 'لا يوجد')];
    if (longestRun >= 3) notes.push('⚠️ نفس الانتقال ' + longestRun + ' مرات ورا بعض — الإيقاع بيبقى متوقع، اكسره بانتقال مختلف عند نقطة تحول');
    slowInFast.forEach(function (n) { notes.push('🚨 المشهد ' + n + ' تلاشي بطيء على مشهد أقصر من 3 ثوانٍ — الانتقال بياكل المشهد نفسه'); });
    if (dominantPct > 70) notes.push('ℹ️ انتقال واحد غالب فوق 70% — التنوع البصري شبه غايب');
    if (unknown) notes.push('ℹ️ ' + unknown + ' انتقال مش مصنف (قطع/تلاشي/مسح سريع/زوم/مطابقة/سواد) — سمِّه صراحة قبل التوليد');
    if (score >= 9) notes.push('✅ الانتقالات متنوعة ومتناسبة مع سرعة المشاهد');
    return { ok: true, score: score, scenes: scenes.length, kinds: Object.keys(counts).length, longestRun: longestRun, dominant: dominant, dominantPct: dominantPct, slowInFast: slowInFast.length, unknown: unknown, notes: notes };
  };

  // 414) ترجمة WebVTT: ترويسة وتوقيتات صارمة، غلطة واحدة بتوقع الملف كله
  function vttTime(s) {
    var m = String(s || '').trim().match(/^(?:(\d{1,2}):)?(\d{2}):(\d{2})\.(\d{3})$/);
    if (!m) return null;
    var h = m[1] ? parseInt(m[1], 10) : 0;
    var min = parseInt(m[2], 10), sec = parseInt(m[3], 10), ms = parseInt(m[4], 10);
    if (min > 59 || sec > 59) return null;
    return h * 3600 + min * 60 + sec + ms / 1000;
  }
  L.webvttAudit = function (text) {
    var raw = String(text || '');
    if (!raw.trim()) return { ok: false, notes: ['الصق ملف WebVTT كاملًا عشان ترويسته وتوقيتاته تتفحص'] };
    var hasHeader = /^\uFEFF?WEBVTT\b/.test(raw.trim());
    var blocks = raw.split(/\r?\n\s*\r?\n/).map(function (b) { return b.trim(); }).filter(Boolean);
    var cues = [], invalidTimestamps = 0, overlaps = 0, gaps = 0, fastCues = 0, longLines = 0, emptyCues = 0;
    blocks.forEach(function (block) {
      var bl = block.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
      var ti = -1;
      for (var i = 0; i < bl.length; i++) if (bl[i].indexOf('-->') !== -1) { ti = i; break; }
      if (ti === -1) return;
      var parts = bl[ti].split('-->').map(function (x) { return x.trim().split(/\s+/)[0]; });
      var start = vttTime(parts[0]), end = vttTime(parts[1]);
      if (start === null || end === null || end <= start) { invalidTimestamps++; return; }
      var cueText = bl.slice(ti + 1).join(' ');
      if (!cueText) emptyCues++;
      var dur = end - start;
      var chars = cueText.replace(/<[^>]+>/g, '').length;
      if (dur < 0.8 || (dur > 0 && chars / dur > 21)) fastCues++;
      bl.slice(ti + 1).forEach(function (ln) { if (ln.replace(/<[^>]+>/g, '').length > 42) longLines++; });
      cues.push({ start: start, end: end, text: cueText });
    });
    if (!cues.length && !invalidTimestamps) return { ok: false, notes: ['ما لقيتش مقاطع توقيت مفهومة — الصيغة: 00:00.000 --> 00:02.000 ثم نص الترجمة'] };
    cues.sort(function (a, b) { return a.start - b.start; });
    for (var i = 1; i < cues.length; i++) {
      if (cues[i].start < cues[i - 1].end) overlaps++;
      else if (cues[i].start - cues[i - 1].end > 3) gaps++;
    }
    var score = clamp10(10 - (!hasHeader ? 3 : 0) - invalidTimestamps * 2 - overlaps * 2 - fastCues - gaps - longLines - emptyCues * 2);
    var notes = ['مقاطع صالحة: ' + cues.length + ' — ترويسة WEBVTT: ' + (hasHeader ? 'موجودة' : 'ناقصة') + ' — توقيتات غير صالحة: ' + invalidTimestamps + ' — تداخلات: ' + overlaps + ' — فجوات فوق 3 ثوانٍ: ' + gaps + ' — سريعة القراءة: ' + fastCues];
    if (!hasHeader) notes.push('🚨 الملف بلا ترويسة WEBVTT في أوله — أغلب المشغلات هترفضه كليًا');
    if (invalidTimestamps) notes.push('❌ ' + invalidTimestamps + ' توقيت بصيغة غلط أو نهاية قبل بداية — الصيغة الصارمة mm:ss.mmm');
    if (overlaps) notes.push('🚨 ' + overlaps + ' مقطع بيبدأ قبل ما اللي قبله يخلص — ترجمتين على الشاشة في وقت واحد');
    if (fastCues) notes.push('⚠️ ' + fastCues + ' مقطع أسرع من القراءة (أقصر من 0.8 ثانية أو فوق 21 حرف/ثانية)');
    if (gaps) notes.push('ℹ️ ' + gaps + ' فجوة فوق 3 ثوانٍ بلا ترجمة — اتأكد إنها صمت مقصود');
    if (longLines) notes.push('⚠️ ' + longLines + ' سطر فوق 42 حرف — هيتكسر على شاشة الموبايل');
    if (score >= 9) notes.push('✅ WebVTT سليم — ترويسة وتوقيتات وقراءة مريحة');
    return { ok: true, score: score, cues: cues.length, hasHeader: hasHeader, invalidTimestamps: invalidTimestamps, overlaps: overlaps, gaps: gaps, fastCues: fastCues, longLines: longLines, emptyCues: emptyCues, notes: notes };
  };

  // 415) نص مقصوص: عنصر بيخفي كلامه بدل ما يلفه أو يتمدد له
  L.clippedText = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['ما لقيتش عناصر نصية أفحصها في الصفحة'] };
    var els = samples.filter(function (s) { return s && (s.clientW > 0 || s.clientH > 0); });
    if (!els.length) return { ok: true, score: 10, elements: 0, clipped: [], clippedCount: 0, severe: 0, notes: ['ما فيش عناصر نصية ظاهرة للفحص', '✅ لا نصوص مقصوصة'] };
    function hides(s, axis) {
      var ov = axis === 'x' ? (s.overflowX || '') : (s.overflowY || '');
      return ov === 'hidden' || ov === 'clip' || (axis === 'x' && s.textOverflow === 'ellipsis');
    }
    var clipped = [], severe = 0;
    els.forEach(function (s) {
      var cx = s.scrollW > s.clientW + 2 && hides(s, 'x');
      var cy = s.scrollH > s.clientH + 2 && hides(s, 'y');
      if (!cx && !cy) return;
      var hiddenPx = Math.max(cx ? s.scrollW - s.clientW : 0, cy ? s.scrollH - s.clientH : 0);
      var ratio = Math.max(cx && s.clientW ? s.scrollW / s.clientW : 1, cy && s.clientH ? s.scrollH / s.clientH : 1);
      var sev = hiddenPx > 80 || ratio > 1.5;
      if (sev) severe++;
      clipped.push({ label: s.label || 'عنصر نصي', hiddenPx: Math.round(hiddenPx), ratio: r2(ratio), severe: sev });
    });
    var score = clamp10(10 - clipped.length * 1.5 - severe);
    var notes = ['عناصر نصية مفحوصة: ' + els.length + ' — مقصوصة: ' + clipped.length + ' — قص شديد: ' + severe];
    clipped.slice(0, 6).forEach(function (c) { notes.push((c.severe ? '🚨' : '⚠️') + ' «' + c.label + '» مخفي منه ' + c.hiddenPx + 'px من النص (المحتوى ' + c.ratio + '× المساحة) — وسّعه أو اسمح باللف'); });
    if (score >= 9) notes.push('✅ النصوص ظاهرة كاملة — مفيش كلام مخفي ورا قص');
    return { ok: true, score: score, elements: els.length, clipped: clipped, clippedCount: clipped.length, severe: severe, notes: notes };
  };

  // 416) روابط Markdown: رابط فاضي أو نص مكرر لوجهتين بيضلل القارئ والمحرر
  L.markdownLinks = function (text) {
    var raw = String(text || '');
    if (!raw.trim()) return { ok: false, notes: ['الصق نص Markdown عشان روابطه وصوره تتفحص'] };
    var links = [], images = [], emptyUrls = 0, emptyText = 0, missingAlt = 0, malformed = 0;
    var re = /(!?)\[([^\]]*)\]\(([^)]*)\)/g, m;
    while ((m = re.exec(raw)) !== null) {
      var isImg = m[1] === '!', label = m[2].trim(), url = m[3].trim().split(/\s+/)[0] || '';
      if (isImg) { images.push({ alt: label, url: url }); if (!label) missingAlt++; }
      else { links.push({ text: label, url: url }); if (!label) emptyText++; }
      if (!url) emptyUrls++;
    }
    var withoutLinks = raw.replace(/(!?)\[([^\]]*)\]\(([^)]*)\)/g, ' ');
    var bareUrls = (withoutLinks.match(/https?:\/\/[^\s)]+/g) || []).length;
    var openBrackets = raw.split(/\r?\n/).filter(function (ln) { return /\[[^\]]*\]\([^)]*$/.test(ln.trim()); }).length;
    malformed = openBrackets;
    var byText = {};
    links.forEach(function (l) {
      var key = normAr(l.text);
      if (!key || !l.url) return;
      byText[key] = byText[key] || {};
      byText[key][l.url] = true;
    });
    var duplicateText = Object.keys(byText).filter(function (k) { return Object.keys(byText[k]).length > 1; });
    if (!links.length && !images.length && !bareUrls && !malformed) return { ok: false, notes: ['ما لقيتش روابط Markdown — الصيغة: [النص](الرابط) أو صورة ![وصف](رابط الصورة)'] };
    var inventory = links.map(function (l) { return '- [' + (l.text || 'بلا نص') + '](' + (l.url || 'رابط ناقص') + ')'; })
      .concat(images.map(function (im) { return '- صورة: ' + (im.alt || 'بلا وصف') + ' ← ' + (im.url || 'رابط ناقص'); })).join('\n');
    var score = clamp10(10 - emptyUrls * 2 - emptyText * 2 - missingAlt * 1.5 - duplicateText.length * 2 - malformed * 2 - (bareUrls > 2 ? 1 : 0));
    var notes = ['روابط: ' + links.length + ' — صور: ' + images.length + ' — روابط فاضية: ' + emptyUrls + ' — نص رابط فاضي: ' + emptyText + ' — صور بلا وصف: ' + missingAlt + ' — نص مكرر لوجهات مختلفة: ' + duplicateText.length + ' — روابط عارية: ' + bareUrls];
    if (emptyUrls) notes.push('🚨 ' + emptyUrls + ' رابط بلا وجهة — القارئ هيدوس على لا شيء');
    if (emptyText) notes.push('❌ ' + emptyText + ' رابط بلا نص مقروء — قارئ الشاشة مش هيلاقي اسمًا له');
    if (missingAlt) notes.push('⚠️ ' + missingAlt + ' صورة بلا نص بديل — وصفها جزء من المحتوى مش زينة');
    duplicateText.slice(0, 4).forEach(function (k) { notes.push('🚨 نص الرابط «' + k + '» بيودي لأكتر من وجهة — سمِّ كل وجهة باسمها'); });
    if (malformed) notes.push('❌ ' + malformed + ' رابط ناقص قوس الإغلاق — هيظهر كنص خام');
    if (bareUrls > 2) notes.push('ℹ️ ' + bareUrls + ' رابط عارٍ بره صيغة Markdown — حوّلهم لروابط مسماة عشان النص يفضل مقروء');
    if (score >= 9) notes.push('✅ روابط Markdown سليمة — كل رابط له نص ووجهة واحدة واضحة');
    notes.push('🔧 جرد الروابط والصور اتنسخ');
    return { ok: true, score: score, links: links.length, images: images.length, emptyUrls: emptyUrls, emptyText: emptyText, missingAlt: missingAlt, duplicateText: duplicateText.length, bareUrls: bareUrls, malformed: malformed, inventoryText: inventory, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta84panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 410–416'); h.style.flex = '1';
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

  tool('410) مدقق حدود الادعاء (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'ادعاء في كل سطر — الفحص بيمسك «دائمًا/كل/مضمون» بلا رقم أو مصدر'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق حدود الادعاء'); var o = out(s);
    b.onclick = function () { scored(o, L.claimScope(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('411) مخطط سلاسل الطلبات (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل طلب — الاسم | البداية ms | المدة ms | يعتمد على:\nhtml | 0 | 120 | -\napp.js | 300 | 200 | html'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'ابنِ سلسلة الطلبات'); var o = out(s);
    b.onclick = function () { scored(o, L.waterfall(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('412) مدقق الرابط الأساسي Canonical (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صفحة — رابط الصفحة | رابط canonical:\nhttps://example.com/post | https://example.com/post'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'دقق Canonical'); var o = out(s);
    b.onclick = function () { var r = L.canonicalAudit(t.value); scored(o, r); if (r.ok) copy(r.snippetText, 'وسوم Canonical اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('413) مدقق تنوع الانتقالات (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الانتقال | المدة ث:\nالشارع | قطع | 4\nالبير | تلاشي | 5'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الانتقالات'); var o = out(s);
    b.onclick = function () { scored(o, L.transitionVariety(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('414) مدقق ترجمة WebVTT (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'WEBVTT\n\n00:00.000 --> 00:02.000\nأول سطر ترجمة'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'دقق WebVTT'); var o = out(s);
    b.onclick = function () { scored(o, L.webvttAudit(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('415) فحص النصوص المقصوصة على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص النصوص المقصوصة'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('body *');
      for (var i = 0; i < els.length && samples.length < 60; i++) {
        var e2 = els[i];
        if (wrap.contains(e2)) continue;
        var txt = (e2.textContent || '').trim();
        if (!txt || !e2.clientWidth || !e2.clientHeight) continue;
        var cs = null;
        try { cs = window.getComputedStyle(e2); } catch (err) {}
        var ox = cs ? (cs.overflowX || '') : (e2.style ? (e2.style.overflowX || e2.style.overflow || '') : '');
        var oy = cs ? (cs.overflowY || '') : (e2.style ? (e2.style.overflowY || e2.style.overflow || '') : '');
        var to = cs ? (cs.textOverflow || '') : (e2.style ? (e2.style.textOverflow || '') : '');
        var clipX = e2.scrollWidth > e2.clientWidth + 2 && (ox === 'hidden' || ox === 'clip' || to === 'ellipsis');
        var clipY = e2.scrollHeight > e2.clientHeight + 2 && (oy === 'hidden' || oy === 'clip');
        if (!clipX && !clipY) continue;
        var label = (e2.getAttribute('aria-label') || txt || e2.id).trim().slice(0, 24) || e2.tagName;
        samples.push({ label: label, clientW: Math.round(e2.clientWidth), scrollW: Math.round(e2.scrollWidth), clientH: Math.round(e2.clientHeight), scrollH: Math.round(e2.scrollHeight), overflowX: ox, overflowY: oy, textOverflow: to });
      }
      scored(o, L.clippedText(samples));
    };
    s.appendChild(b);
  });

  tool('416) مدقق روابط Markdown (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق Markdown — الفحص بيمسك الروابط الفاضية والصور بلا وصف والنص المكرر لوجهتين'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق روابط Markdown'); var o = out(s);
    b.onclick = function () { var r = L.markdownLinks(t.value); scored(o, r); if (r.ok) copy(r.inventoryText, 'جرد الروابط اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta84drawerSec')) return;
    var sec = el('div'); sec.id = 'ta84drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 410–416');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta84drawerSec')) clearInterval(iv); }, 500);
})();
