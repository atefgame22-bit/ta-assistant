// ta-pro134-v1 — hourly 2026-12-20 Cairo: items 760-766
// 760 unsourced claim audit (quality: مدقق الادعاءات بلا مصدر),
// 761 variable font plan (speed: مخطط الخطوط المتغيرة),
// 762 dns-prefetch audit (browsing: مدقق dns-prefetch وpreconnect),
// 763 prop size continuity audit (production: مدقق استمرارية حجم العناصر),
// 764 pre-climax silence audit (production: مدقق صمت ما قبل الذروة),
// 765 live touch target scan (interface: فحص أحجام أهداف اللمس حي),
// 766 wifi QR audit (tools: مدقق أكواد QR للواي فاي).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro134-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 760) ادعاءات بلا مصدر: رقم أو حسم بلا توثيق بيضعف ثقة القارئ في النص كله
  L.unsourcedClaimAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق النص — المدقق بيقيس الادعاءات الرقمية والحاسمة بلا مصدر'] };
    var sentences = src.split(/[.!؟?؟\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (sentences.length < 2) return { ok: false, notes: ['محتاج جملتين على الأقل عشان يقيس الادعاءات بلا مصدر'] };
    var decisive = /(^|[\s،؛:()«»"'])(دائمًا|دائما|أبدًا|ابدا|الأفضل|الافضل|الأول|الاول|كل|جميع)(?=$|[\s،؛:.!؟?()«»"'])/;
    var sourceRe = /(وفق|حسب|دراسة|إحصاء|احصاء|مصدر|تقرير|بحث|بيانات|أظهرت|اظهرت)/;
    var claimList = [];
    sentences.forEach(function (s) {
      var hasNum = /\d/.test(digits(s)) || /[%٪]/.test(s);
      var hasDecisive = decisive.test(s);
      var hasSource = sourceRe.test(s);
      if ((hasNum || hasDecisive) && !hasSource) claimList.push(s);
    });
    var claims = claimList.length;
    var allClaims = claims > 0 && claims === sentences.length;
    var score = clamp10(10 - Math.min(claims * 2, 6) - (allClaims ? 2 : 0));
    var notes = ['جمل: ' + sentences.length + ' — ادعاءات بلا مصدر: ' + claims];
    claimList.slice(0, 3).forEach(function (s) { notes.push('🚨 ادعاء بلا مصدر: «' + s + '» — ضيف مصدرًا أو خفف الصياغة'); });
    if (allClaims) notes.push('🚨 كل الجمل ادعاءات بلا مصدر — النص كله محتاج توثيق أو تخفيف');
    if (score >= 9) notes.push('✅ الادعاءات موثقة — مفيش أرقام أو حسم بلا مصدر');
    notes.push('🔧 الجمل المعلّمة اتنسخت');
    var planText = claims ? claimList.map(function (s) { return '⚠️ بلا مصدر: ' + s + ' — ضيف مصدرًا أو خفف الصياغة'; }).join('\n') : 'مفيش ادعاءات بلا مصدر — الأرقام والحسم موثقة أو غايبة';
    return { ok: true, score: score, sentences: sentences.length, claims: claims, planText: planText, notes: notes };
  };

  // 761) خطوط متغيرة: ملف متغير واحد أخف من أوزان كتير، بس لو أثقل من مجموعها بيخسر
  L.variableFontPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل عائلة — العائلة | عدد الأوزان | حجم الوزن KB | حجم المتغير KB: Cairo | 4 | 40 | 90'] };
    var fams = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) return;
      var weights = num(p[1]), wsize = num(p[2]), vsize = num(p[3]);
      if (weights === null || wsize === null || vsize === null || weights < 1 || wsize <= 0 || vsize <= 0) return;
      weights = Math.round(weights);
      var sum = weights * wsize;
      fams.push({ name: p[0], weights: weights, wsize: wsize, vsize: vsize, sum: sum, saving: sum - vsize });
    });
    if (!fams.length) return { ok: false, notes: ['محتاج عائلة مفهومة على الأقل — Cairo | 4 | 40 | 90'] };
    var losersList = fams.filter(function (f) { return f.weights >= 3 && f.saving < 0; });
    var totalSaving = fams.reduce(function (a, f) { return a + Math.max(f.saving, 0); }, 0);
    var manyWeights = fams.filter(function (f) { return f.weights >= 3; }).length;
    var score = clamp10(10 - Math.min(losersList.length * 2, 4) - (totalSaving <= 0 ? 2 : 0) - (manyWeights > 0 && totalSaving > 100 ? 0 : 0));
    var notes = ['عائلات: ' + fams.length + ' — متغير خاسر: ' + losersList.length + ' — توفير المتغير: ' + r1(totalSaving) + ' KB'];
    losersList.slice(0, 3).forEach(function (f) { notes.push('🚨 عائلة «' + f.name + '» متغير خاسر: المتغير ' + r1(f.vsize) + ' KB أثقل من مجموع ' + f.weights + ' أوزان (' + r1(f.sum) + ' KB)'); });
    if (totalSaving <= 0) notes.push('⚠️ مفيش توفير من الخط المتغير — الأوزان المنفصلة أخف هنا');
    if (score >= 9) notes.push('✅ الخط المتغير بيوفّر — القرار في صالح المتغير');
    notes.push('🔧 قرار كل عائلة اتنسخ');
    var planText = fams.map(function (f) { return f.saving > 0 ? f.name + ': متغير: وفّر ' + r1(f.saving) + ' KB' : f.name + ': ابقَ على الأوزان'; }).join('\n');
    return { ok: true, score: score, families: fams.length, losers: losersList.length, totalSaving: r1(totalSaving), planText: planText, notes: notes };
  };

  // 762) تلميحات الاتصال: نطاق في dns-prefetch وpreconnect معًا تكرار، وخطوط Google محتاجة crossorigin
  L.dnsPrefetchAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق وسوم link — dns-prefetch وpreconnect وcanonical'] };
    var tags = src.match(/<link\b[^>]*>/gi) || [];
    if (!tags.length) return { ok: false, notes: ['محتاج وسوم link على الأقل — <link rel="preconnect" href="https://example.com">'] };
    function attr(tag, name) {
      var m = tag.match(new RegExp(name + '\\s*=\\s*["\']([^"\']*)["\']', 'i'));
      if (m) return m[1];
      var m2 = tag.match(new RegExp(name + '\\s*=\\s*([^\\s>]+)', 'i'));
      return m2 ? m2[1] : '';
    }
    function hasAttr(tag, name) { return new RegExp('\\b' + name + '\\b', 'i').test(tag); }
    function domainOf(href) {
      var h = String(href || '').trim().toLowerCase();
      h = h.replace(/^https?:\/\//, '').replace(/^\/\//, '');
      h = h.split(/[\/?#]/)[0];
      h = h.split(':')[0];
      return h;
    }
    function isGoogleFonts(d) { return d === 'fonts.googleapis.com' || d === 'fonts.gstatic.com'; }
    var prefetchCount = 0, preconnectCount = 0, noCross = 0, canonicalDomain = '';
    var prefetchDomains = [], preconnectDomains = [];
    tags.forEach(function (tag) {
      var rel = attr(tag, 'rel').toLowerCase();
      var href = attr(tag, 'href');
      var d = domainOf(href);
      if (rel.indexOf('canonical') >= 0 && d) canonicalDomain = d;
      if (rel.indexOf('dns-prefetch') >= 0) { prefetchCount++; if (d) prefetchDomains.push(d); }
      if (rel.indexOf('preconnect') >= 0) {
        preconnectCount++;
        if (d) preconnectDomains.push(d);
        if (isGoogleFonts(d) && !hasAttr(tag, 'crossorigin')) noCross++;
      }
    });
    if (prefetchCount === 0 && preconnectCount === 0) return { ok: false, notes: ['مفيش وسوم dns-prefetch أو preconnect في المدخل'] };
    var preSet = {}, connSet = {};
    prefetchDomains.forEach(function (d) { preSet[d] = true; });
    preconnectDomains.forEach(function (d) { connSet[d] = true; });
    var inter = Object.keys(preSet).filter(function (d) { return connSet[d]; });
    var sameDomain = canonicalDomain && preSet[canonicalDomain] ? 1 : 0;
    var dupes = inter.length + (sameDomain && inter.indexOf(canonicalDomain) < 0 ? 1 : 0);
    var score = clamp10(10 - Math.min(dupes * 2, 4) - (preconnectCount > 4 ? 2 : 0) - Math.min(noCross * 2, 4));
    var notes = ['dns-prefetch: ' + prefetchCount + ' — preconnect: ' + preconnectCount + ' — تكرار: ' + dupes + ' — خطوط Google بلا crossorigin: ' + noCross];
    inter.slice(0, 3).forEach(function (d) { notes.push('🚨 نطاق «' + d + '» في dns-prefetch وpreconnect معًا — preconnect بيغني عن dns-prefetch'); });
    if (sameDomain) notes.push('⚠️ dns-prefetch لنفس نطاق الصفحة «' + canonicalDomain + '» — النطاق الحالي مش محتاج تلميح');
    if (preconnectCount > 4) notes.push('⚠️ preconnect فوق 4 (' + preconnectCount + ') — اتصالات مبكرة كتير بتهدر الموارد');
    if (noCross) notes.push('🚨 preconnect لخطوط Google بلا crossorigin — الاتصال بيضيع والخط بيتحمل من الأول');
    if (score >= 9) notes.push('✅ تلميحات الاتصال مضبوطة — preconnect للمهم وcrossorigin للخطوط');
    notes.push('🔧 الوسوم المصححة اتنسخت');
    var seenConn = {}, uniqueConn = [];
    preconnectDomains.forEach(function (d) { if (!seenConn[d]) { seenConn[d] = true; uniqueConn.push(d); } });
    var keepConn = uniqueConn.slice(0, 4), extraConn = uniqueConn.slice(4);
    var preOnly = [];
    Object.keys(preSet).forEach(function (d) { if (!connSet[d] && d !== canonicalDomain) preOnly.push(d); });
    extraConn.forEach(function (d) { if (preOnly.indexOf(d) < 0 && d !== canonicalDomain) preOnly.push(d); });
    var fixed = keepConn.map(function (d) { return '<link rel="preconnect" href="https://' + d + '"' + (isGoogleFonts(d) ? ' crossorigin' : '') + '>'; })
      .concat(preOnly.map(function (d) { return '<link rel="dns-prefetch" href="https://' + d + '">'; }));
    var planText = fixed.length ? fixed.join('\n') : 'مفيش وسوم مصححة — شيل التلميحات المكررة';
    return { ok: true, score: score, prefetch: prefetchCount, preconnects: preconnectCount, dupes: dupes, noCrossorigin: noCross, planText: planText, notes: notes };
  };

  // 763) استمرارية الحجم: عنصر بيكبر ويصغر فجأة بين المشاهد بيكسر إحساس المشاهد بالمكان
  L.propSizeContinuityAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل ظهور — العنصر | المشهد | الحجم النسبي %: كوب | مشهد 1 | 20'] };
    var appearances = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var size = num(p[2]);
      if (size === null || size < 0) return;
      appearances.push({ prop: p[0], scene: p[1], size: size });
    });
    if (!appearances.length) return { ok: false, notes: ['محتاج ظهور مفهوم على الأقل — كوب | مشهد 1 | 20'] };
    var groups = {}, order = [];
    appearances.forEach(function (a) {
      if (!groups[a.prop]) { groups[a.prop] = []; order.push(a.prop); }
      groups[a.prop].push(a);
    });
    var hasRepeat = order.some(function (k) { return groups[k].length >= 2; });
    if (!hasRepeat) return { ok: false, notes: ['محتاج عنصر بيظهر مرتين على الأقل عشان يقيس الاستمرارية'] };
    var breaks = 0, severe = 0, breakNotes = [];
    order.forEach(function (k) {
      var arr = groups[k];
      for (var i = 1; i < arr.length; i++) {
        var diff = Math.abs(arr[i].size - arr[i - 1].size);
        if (diff > 20) {
          breaks++;
          if (diff > 35) severe++;
          breakNotes.push('«' + k + '» من ' + r1(arr[i - 1].size) + '% في ' + arr[i - 1].scene + ' إلى ' + r1(arr[i].size) + '% في ' + arr[i].scene + ' (قفزة ' + r1(diff) + ' نقطة)');
        }
      }
    });
    var score = clamp10(10 - Math.min(breaks * 2, 6) - Math.min(severe * 2, 4));
    var notes = ['عناصر: ' + order.length + ' — ظهور: ' + appearances.length + ' — كسور فوق 20: ' + breaks + ' — شديدة فوق 35: ' + severe];
    breakNotes.slice(0, 3).forEach(function (b) { notes.push('🚨 كسر استمرارية: ' + b); });
    if (score >= 9) notes.push('✅ أحجام العناصر مستمرة — مفيش قفزات مفاجئة');
    notes.push('🔧 الأحجام المنعّمة اتنسخت');
    var smoothedLines = [];
    order.forEach(function (k) {
      var arr = groups[k];
      var prev = arr[0].size;
      smoothedLines.push(k + ' | ' + arr[0].scene + ' | ' + r1(prev) + '%');
      for (var i = 1; i < arr.length; i++) {
        var delta = arr[i].size - prev;
        var clamped = Math.max(-10, Math.min(10, delta));
        prev = Math.max(0, prev + clamped);
        smoothedLines.push(k + ' | ' + arr[i].scene + ' | ' + r1(prev) + '%');
      }
    });
    var planText = smoothedLines.join('\n');
    return { ok: true, score: score, props: order.length, breaks: breaks, severe: severe, planText: planText, notes: notes };
  };

  // 764) صمت ما قبل الذروة: نَفَس قصير قبل الذروة بيشد المشاهد، وغيابه بيخلي الذروة تعدي باردة
  L.preClimaxSilenceAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | المدة ث | ذروة؟ | صمت قبلها ث: الذروة | 5 | أيوه | 0.8'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var d = num(p[1]);
      if (d === null || d < 0) return;
      var silence = p.length >= 4 ? num(p[3]) : 0;
      if (silence === null || silence < 0) silence = 0;
      scenes.push({ name: p[0], dur: d, climax: /أيوه|ايوه|نعم|yes|true|ذروة/i.test(p[2]), silence: silence });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — مشهد 1 | 10 | لا'] };
    var climaxIdx = -1;
    scenes.forEach(function (s, i) { if (climaxIdx < 0 && s.climax) climaxIdx = i; });
    var hasClimax = climaxIdx >= 0;
    var silenceBefore = hasClimax ? r1(scenes[climaxIdx].silence) : -1;
    var breathless = hasClimax && scenes[climaxIdx].silence < 0.3;
    var deadSilence = hasClimax && scenes[climaxIdx].silence > 2.5;
    var ideal = hasClimax && scenes[climaxIdx].silence >= 0.5 && scenes[climaxIdx].silence <= 1.5;
    var score = clamp10(10 - (hasClimax ? 0 : 4) - (breathless ? 3 : 0) - (deadSilence ? 2 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — ذروة: ' + (hasClimax ? '«' + scenes[climaxIdx].name + '» — صمت قبلها: ' + silenceBefore + ' ث' : 'غايبة')];
    if (!hasClimax) notes.push('🚨 مفيش مشهد ذروة أصلًا — الحكاية بلا لحظة شد');
    if (breathless) notes.push('🚨 ذروة بلا نَفَس: الصمت قبل «' + scenes[climaxIdx].name + '» تحت 0.3 ث — الذروة بتيجي فجأة وبتعدي باردة');
    if (deadSilence) notes.push('⚠️ صمت قاتل قبل «' + scenes[climaxIdx].name + '» فوق 2.5 ث — المشاهد بيفتكر الفيديو وقف');
    if (hasClimax && !breathless && !deadSilence && !ideal) notes.push('⚠️ الصمت قبل الذروة خارج المثالي 0.5–1.5 ث — قرّبه من 0.8 ث');
    if (ideal) notes.push('✅ صمت ما قبل الذروة مضبوط — نَفَس بيشد قبل اللحظة');
    notes.push('🔧 خطة الصمت اتنسخت');
    var planText = !hasClimax ? 'مفيش مشهد ذروة — حدّد مشهد الذروة وحط قبله 0.8 ث صمت' : ideal ? 'الصمت قبل «' + scenes[climaxIdx].name + '» مضبوط (' + silenceBefore + ' ث) — سيبه زي ما هو' : 'ضع 0.8 ث صمت قبل ' + scenes[climaxIdx].name;
    return { ok: true, score: score, scenes: scenes.length, hasClimax: hasClimax, silenceBefore: silenceBefore, planText: planText, notes: notes };
  };

  // 765) أهداف اللمس: زر أصغر من 44 بيصعّب اللمس، وتحت 32 بيبقى خطأ لمس متكرر
  L.liveTouchTargetScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على أهداف لمس الصفحة الحية'] };
    var valid = samples.filter(function (s) { return s && typeof s.width === 'number' && typeof s.height === 'number' && !isNaN(s.width) && !isNaN(s.height); });
    if (!valid.length) return { ok: false, notes: ['مفيش أهداف لمس قابلة للقياس في الصفحة دي'] };
    var smallList = valid.filter(function (s) { return Math.min(s.width, s.height) < 44; });
    var severeList = valid.filter(function (s) { return Math.min(s.width, s.height) < 32; });
    var score = clamp10(10 - Math.min(smallList.length * 2, 6) - Math.min(severeList.length * 2, 4));
    var notes = ['أهداف لمس: ' + valid.length + ' — صغيرة تحت 44: ' + smallList.length + ' — شديدة تحت 32: ' + severeList.length];
    smallList.slice(0, 6).forEach(function (s) { notes.push('🚨 هدف لمس صغير «' + s.id + '» (' + s.width + '×' + s.height + ') — أصغر بُعد تحت 44'); });
    if (score >= 9) notes.push('✅ أهداف اللمس مريحة — كلها 44×44 أو أكبر');
    notes.push('🔧 قائمة تكبير الأهداف اتنسخت');
    var planText = smallList.length ? smallList.map(function (s) { return 'كبّر هدف اللمس إلى 44×44 على الأقل: ' + s.id; }).join('\n') : 'أهداف اللمس كلها 44×44 أو أكبر — مفيش تكبير مطلوب';
    return { ok: true, score: score, total: valid.length, small: smallList.length, severe: severeList.length, planText: planText, notes: notes };
  };

  // 766) أكواد واي فاي: حرف خاص بلا هروب أو إنهاء ناقص بيخلي الكود ما يتصلش
  L.wifiQrAudit = function (text) {
    var src = String(text || '');
    if (!/WIFI:/i.test(src)) return { ok: false, notes: ['الصق صيغ WIFI:...;; — المدقق بيقيس أكواد الواي فاي'] };
    function unescapeVal(raw) {
      var out = '';
      for (var i = 0; i < raw.length; i++) {
        if (raw[i] === '\\' && i + 1 < raw.length) { out += raw[i + 1]; i++; } else out += raw[i];
      }
      return out;
    }
    function escapeVal(v) {
      return v.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/:/g, '\\:').replace(/,/g, '\\,').replace(/"/g, '\\"');
    }
    function escapeError(raw) {
      for (var i = 0; i < raw.length; i++) {
        var ch = raw[i];
        if (ch === '\\') {
          if (i + 1 >= raw.length) return true;
          if (';:,\\"'.indexOf(raw[i + 1]) < 0) return true;
          i++;
        } else if (ch === ':' || ch === ',' || ch === '"' || ch === ';') return true;
      }
      return false;
    }
    function parseOne(formula) {
      var reasons = [];
      var endsOk = /;;\s*$/.test(formula.trim());
      if (!endsOk) reasons.push('لا تنتهي بـ;;');
      var body = formula.replace(/^WIFI:/i, '');
      var core = body.replace(/;;\s*$/, '').replace(/;\s*$/, '');
      var parts = [], cur = '';
      for (var i = 0; i < core.length; i++) {
        var ch = core[i];
        if (ch === '\\' && i + 1 < core.length) { cur += ch + core[i + 1]; i++; }
        else if (ch === ';') { parts.push(cur); cur = ''; }
        else cur += ch;
      }
      parts.push(cur);
      var fields = {};
      parts.forEach(function (part) {
        if (!part) return;
        var colon = part.indexOf(':');
        if (colon < 0) { reasons.push('جزء بلا مفتاح «' + part + '» — غالبًا حرف ; بلا هروب'); return; }
        var key = part.slice(0, colon).trim().toUpperCase();
        if (!/^[A-Z]$/.test(key)) { reasons.push('مفتاح غير مفهوم «' + key + '»'); return; }
        fields[key] = part.slice(colon + 1);
      });
      var hasT = fields.T !== undefined;
      var tNorm = 'nopass';
      if (hasT) {
        var tVal = unescapeVal(fields.T).trim();
        if (/^wpa$/i.test(tVal)) tNorm = 'WPA';
        else if (/^wep$/i.test(tVal)) tNorm = 'WEP';
        else if (/^nopass$/i.test(tVal)) tNorm = 'nopass';
        else reasons.push('T غير صالح «' + tVal + '» — الصالح WPA أو WEP أو nopass');
      }
      if (fields.S === undefined || unescapeVal(fields.S).trim() === '') reasons.push('S غايب أو فارغ — اسم الشبكة مطلوب');
      else if (escapeError(fields.S)) reasons.push('حرف خاص في S بلا هروب — اهرب ; و: و, و\\ و" بـ\\');
      if (tNorm !== 'nopass') {
        if (fields.P === undefined || unescapeVal(fields.P).length === 0) reasons.push('P مطلوب لأن T مش nopass');
        else if (escapeError(fields.P)) reasons.push('حرف خاص في P بلا هروب — اهرب ; و: و, و\\ و" بـ\\');
      } else if (fields.P !== undefined && escapeError(fields.P)) {
        reasons.push('حرف خاص في P بلا هروب — اهرب ; و: و, و\\ و" بـ\\');
      }
      var valid = reasons.length === 0;
      var rebuilt = '';
      if (valid) {
        rebuilt = 'WIFI:T:' + tNorm + ';S:' + escapeVal(unescapeVal(fields.S)) + (tNorm !== 'nopass' ? ';P:' + escapeVal(unescapeVal(fields.P)) : '') + ';;';
      }
      return { valid: valid, warning: valid && !hasT, reasons: reasons, rebuilt: rebuilt };
    }
    var starts = [], m, re = /WIFI:/gi;
    while ((m = re.exec(src)) !== null) starts.push(m.index);
    var formulas = [];
    starts.forEach(function (st, i) {
      var en = i + 1 < starts.length ? starts[i + 1] : src.length;
      var chunk = src.slice(st, en);
      var endIdx = chunk.indexOf(';;');
      var formula;
      if (endIdx >= 0) formula = chunk.slice(0, endIdx + 2);
      else formula = chunk.split(/\r?\n/)[0].trim();
      formulas.push(formula.trim());
    });
    var results = formulas.map(parseOne);
    var invalidList = results.filter(function (r) { return !r.valid; });
    var validList = results.filter(function (r) { return r.valid; });
    var warnings = results.filter(function (r) { return r.warning; }).length;
    var score = clamp10(10 - Math.min(invalidList.length * 3, 6) - Math.min(warnings, 2));
    var notes = ['صيغ WIFI: ' + results.length + ' — صالحة: ' + validList.length + ' — غير صالحة: ' + invalidList.length + ' — تحذيرات: ' + warnings];
    results.forEach(function (r, i) {
      if (!r.valid) notes.push('🚨 صيغة ' + (i + 1) + ' غير صالحة: ' + r.reasons.join('؛ '));
      else if (r.warning) notes.push('⚠️ صيغة ' + (i + 1) + ' صالحة لكن T غايب — اتفترض nopass، الأوضح كتابته');
    });
    if (score >= 9) notes.push('✅ صيغ الواي فاي سليمة — هروب وإنهاء مضبوطين');
    notes.push('🔧 الصيغ الصالحة المعاد بناؤها اتنسخت');
    var planText = validList.length ? validList.map(function (r) { return r.rebuilt; }).join('\n') : 'مفيش صيغ صالحة — الصيغة السليمة: WIFI:T:WPA;S:اسم الشبكة;P:كلمة السر;;';
    return { ok: true, score: score, total: results.length, valid: validList.length, invalid: invalidList.length, warnings: warnings, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta134panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 760–766'); h.style.flex = '1';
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

  tool('760) مدقق الادعاءات بلا مصدر (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nالنمو 40٪ هذا العام. وفق تقرير رسمي زادت المشاهدات.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الادعاءات'); var o = out(s);
    b.onclick = function () { var r = L.unsourcedClaimAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الجمل المعلّمة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('761) مخطط الخطوط المتغيرة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل عائلة — العائلة | الأوزان | حجم الوزن | حجم المتغير KB:\nCairo | 4 | 40 | 90'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط الخطوط'); var o = out(s);
    b.onclick = function () { var r = L.variableFontPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قرار الخطوط اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('762) مدقق dns-prefetch وpreconnect (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق وسوم link:\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="dns-prefetch" href="https://cdn.example.com">'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التلميحات'); var o = out(s);
    b.onclick = function () { var r = L.dnsPrefetchAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الوسوم المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('763) مدقق استمرارية حجم العناصر (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ظهور — العنصر | المشهد | الحجم %:\nكوب | مشهد 1 | 20\nكوب | مشهد 2 | 25'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الاستمرارية'); var o = out(s);
    b.onclick = function () { var r = L.propSizeContinuityAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الأحجام المنعّمة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('764) مدقق صمت ما قبل الذروة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | المدة | ذروة؟ | صمت قبلها:\nمشهد 1 | 10 | لا\nالذروة | 5 | أيوه | 0.8'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الصمت'); var o = out(s);
    b.onclick = function () { var r = L.preClimaxSilenceAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الصمت اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('765) فحص أحجام أهداف اللمس على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص اللمس'); var o = out(s);
    b.onclick = function () {
      var samples = [], seenZero = 0, totalEls = 0;
      var drawerSec = document.getElementById('ta134drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var els = document.querySelectorAll('button, a, input, [role="button"]');
      for (var i = 0; i < els.length && samples.length < 60; i++) {
        var e2 = els[i];
        if (skip(e2)) continue;
        totalEls++;
        var rect = e2.getBoundingClientRect ? e2.getBoundingClientRect() : { width: 0, height: 0 };
        var w = Math.round(rect.width || 0), hh = Math.round(rect.height || 0);
        if (w === 0 && hh === 0) { seenZero++; continue; }
        var label = e2.id || ((e2.textContent || '').trim().slice(0, 20) || (e2.tagName.toLowerCase() + '-' + (i + 1)));
        samples.push({ id: label, width: w, height: hh });
      }
      if (!samples.length) {
        scored(o, { ok: false, notes: ['الأبعاد غير متاحة في هذه البيئة — المتصفح لم يحسب أحجام العناصر بعد، جرّب على جهاز حقيقي', 'عناصر لمس وُجدت: ' + totalEls + ' — صفرية الأبعاد (غير مرئية أو بلا تخطيط): ' + seenZero] });
        return;
      }
      var r = L.liveTouchTargetScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة تكبير الأهداف اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('766) مدقق أكواد QR للواي فاي (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق صيغ الواي فاي:\nWIFI:T:WPA;S:MyNet;P:secret;;'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الواي فاي'); var o = out(s);
    b.onclick = function () { var r = L.wifiQrAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الصيغ المعاد بناؤها اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta134drawerSec')) return;
    var sec = el('div'); sec.id = 'ta134drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 760–766');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta134drawerSec')) clearInterval(iv); }, 500);
})();
