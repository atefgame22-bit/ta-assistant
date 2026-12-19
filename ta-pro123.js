// ta-pro123-v1 — hourly 2026-12-19 Cairo: items 683-689
// 683 duplicate sentence audit (quality: مدقق الجمل المكررة),
// 684 modern image plan (speed: مخطط تحويل الصور لصيغ حديثة),
// 685 preconnect audit (browsing: مدقق اتصالات preconnect),
// 686 transition audit (production: مدقق مدد الانتقالات),
// 687 voice music gap audit (production: مدقق فجوة الصوت والموسيقى),
// 688 live table header scan (interface: فحص ترويسات الجداول حي),
// 689 BIC audit (tools: مدقق أكواد SWIFT/BIC).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro123-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 683) الجمل المكررة: نفس الجملة مرتين في نص واحد بتخلي القارئ يحس إنه بيقرأ نسخ ولصق
  L.duplicateSentenceAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق النص — المدقق بيقيس الجمل المكررة حرفيًا'] };
    var sentences = src.split(/[.!؟?\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (sentences.length < 4) return { ok: false, notes: ['محتاج 4 جمل على الأقل عشان التكرار يبان — النص ده ' + sentences.length + ' جملة بس'] };
    function norm(s) {
      return s.toLowerCase().replace(/[.,!?؟،؛:«»"()\[\]{}…\-–—]/g, '').replace(/\s+/g, ' ').trim();
    }
    var groups = {};
    sentences.forEach(function (s, i) {
      var k = norm(s);
      if (!k) return;
      if (!groups[k]) groups[k] = { text: s, positions: [] };
      groups[k].positions.push(i + 1);
    });
    var dups = Object.keys(groups).filter(function (k) { return groups[k].positions.length >= 2; }).map(function (k) { return groups[k]; });
    var maxRepeat = dups.reduce(function (a, g) { return Math.max(a, g.positions.length); }, 0);
    var score = clamp10(10 - Math.min(dups.length * 2, 6) - (maxRepeat >= 3 ? 2 : 0));
    var notes = ['جمل: ' + sentences.length + ' — جمل مكررة: ' + dups.length + ' — أعلى تكرار: ' + maxRepeat];
    dups.slice(0, 5).forEach(function (g) {
      notes.push((g.positions.length >= 3 ? '🚨' : '⚠️') + ' «' + g.text + '» اتكررت ' + g.positions.length + ' مرات في الجمل ' + g.positions.join('، '));
    });
    if (maxRepeat >= 3) notes.push('🚨 جملة بتتكرر 3 مرات أو أكتر — ده نسخ ولصق واضح، اكتبها مرة واحدة بصياغات مختلفة');
    if (score >= 9) notes.push('✅ مفيش تكرار — كل جملة واقفة لوحدها');
    notes.push('🔧 قائمة الجمل المكررة اتنسخت');
    var planText = dups.length ? dups.map(function (g) { return '«' + g.text + '»: اتكررت ' + g.positions.length + ' مرة في الجمل ' + g.positions.join('، ') + ' — سيب مرة واحدة وغيّر الباقي'; }).join('\n') : 'مفيش جمل مكررة — النص متنوع';
    return { ok: true, score: score, sentences: sentences.length, dupSentences: dups.length, maxRepeat: maxRepeat, planText: planText, notes: notes };
  };

  // 684) صيغ الصور الحديثة: PNG تقيلة وصيغ قديمة بتزود وزن الصفحة على الفاضي
  L.modernImagePlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل صورة — الاسم | الصيغة | الحجم KB: hero | png | 800'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0] || !p[1]) return;
      var size = num(p[2]);
      if (size === null || size < 0) return;
      var fmt = p[1].toLowerCase().replace(/^\./, '');
      rows.push({ name: p[0], fmt: fmt, size: size });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج صورة مفهومة على الأقل — hero | png | 800'] };
    var heavyPng = rows.filter(function (r) { return r.fmt === 'png' && r.size > 500; });
    var oldFormatRows = rows.filter(function (r) { return r.fmt === 'bmp' || r.fmt === 'gif'; });
    var convertible = rows.filter(function (r) { return r.fmt === 'jpg' || r.fmt === 'jpeg' || r.fmt === 'png'; });
    var totalSaving = r1(convertible.reduce(function (a, r) { return a + r.size * 0.3; }, 0));
    var avifSaving = r1(convertible.reduce(function (a, r) { return a + r.size * 0.5; }, 0));
    var totalSize = r1(rows.reduce(function (a, r) { return a + r.size; }, 0));
    var score = clamp10(10 - Math.min(oldFormatRows.length, 3) - Math.min(heavyPng.length * 2, 4));
    var notes = ['صور: ' + rows.length + ' — الحجم الكلي: ' + totalSize + 'KB — PNG ثقيلة فوق 500KB: ' + heavyPng.length + ' — صيغ قديمة: ' + oldFormatRows.length + ' — توفير WebP: ' + totalSaving + 'KB (AVIF: ' + avifSaving + 'KB)'];
    heavyPng.slice(0, 3).forEach(function (r) { notes.push('🚨 «' + r.name + '» PNG بـ ' + r.size + 'KB — تقيلة جدًا، حوّلها WebP أو AVIF'); });
    oldFormatRows.slice(0, 3).forEach(function (r) { notes.push('⚠️ «' + r.name + '» بصيغة قديمة ' + r.fmt.toUpperCase() + ' — حوّلها لصيغة حديثة'); });
    if (score >= 9) notes.push('✅ الصيغ حديثة والأحجام خفيفة — الصفحة سريعة');
    notes.push('🔧 خطة التحويل اتنسخت');
    var planText = rows.map(function (r) {
      if (r.fmt === 'jpg' || r.fmt === 'jpeg' || r.fmt === 'png') {
        return r.name + ': ' + r.fmt.toUpperCase() + ' ' + r.size + 'KB → WebP ~' + r1(r.size * 0.7) + 'KB (توفير ' + r1(r.size * 0.3) + 'KB)' + (r.fmt === 'png' && r.size > 500 ? ' — PNG ثقيلة، أولوية' : '');
      }
      if (r.fmt === 'bmp' || r.fmt === 'gif') return r.name + ': ' + r.fmt.toUpperCase() + ' ' + r.size + 'KB → WebP (صيغة قديمة لصورة ثابتة)';
      return r.name + ': ' + r.fmt.toUpperCase() + ' ' + r.size + 'KB — صيغة حديثة، سيبها';
    }).join('\n') + '\nالتوفير الكلي بـ WebP: ' + totalSaving + 'KB';
    return { ok: true, score: score, images: rows.length, totalSize: totalSize, heavyPng: heavyPng.length, oldFormat: oldFormatRows.length, totalSaving: totalSaving, avifSaving: avifSaving, planText: planText, notes: notes };
  };

  // 685) اتصالات preconnect: أصل خارجي بلا اتصال مسبق بيضيع وقت في أول طلب، وpreconnect زيادة بيهدر اتصالات
  L.preconnectAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML الصفحة — المدقق بيقيس أصول الطرف الثالث ووسوم preconnect'] };
    function originOf(url) { var m = String(url || '').match(/^(https?:\/\/[^\/\s"']+)/i); return m ? m[1].toLowerCase() : null; }
    var covered = {}, preconnectCount = 0, fontNoCross = false;
    var linkTags = src.match(/<link[^>]*>/gi) || [];
    linkTags.forEach(function (tag) {
      var relM = tag.match(/rel\s*=\s*["']([^"']+)["']/i);
      var hrefM = tag.match(/href\s*=\s*["']([^"']+)["']/i);
      if (!relM || !hrefM) return;
      var rel = relM[1].toLowerCase();
      var origin = originOf(hrefM[1]);
      if (rel.indexOf('preconnect') >= 0) {
        preconnectCount++;
        if (origin) covered[origin] = true;
        if (/fonts\.gstatic\.com/i.test(hrefM[1]) && !/crossorigin/i.test(tag)) fontNoCross = true;
      } else if (rel.indexOf('dns-prefetch') >= 0) {
        if (origin) covered[origin] = true;
      }
    });
    var cleaned = src.replace(/<link[^>]*>/gi, function (tag) {
      return /rel\s*=\s*["'][^"']*(preconnect|dns-prefetch)/i.test(tag) ? '' : tag;
    });
    var used = {};
    var re = /(?:src|href)\s*=\s*["'](https?:\/\/[^"']+)["']/gi, m;
    while ((m = re.exec(cleaned)) !== null) {
      var o = originOf(m[1]);
      if (o) used[o] = true;
    }
    var usedOrigins = Object.keys(used);
    var missingOrigins = usedOrigins.filter(function (o) { return !covered[o]; });
    var tooMany = preconnectCount > 4;
    var score = clamp10(10 - Math.min(missingOrigins.length * 2, 6) - (tooMany ? 2 : 0) - (fontNoCross ? 1 : 0));
    var notes = ['أصول طرف ثالث: ' + usedOrigins.length + ' — بلا preconnect: ' + missingOrigins.length + ' — وسوم preconnect: ' + preconnectCount];
    missingOrigins.slice(0, 5).forEach(function (o) { notes.push('🚨 ' + o + ' مستخدم بلا preconnect — أول طلب ليه هيتأخر'); });
    if (tooMany) notes.push('⚠️ preconnect فوق 4 (' + preconnectCount + ') — اتصالات مسبقة زيادة بتتهدر، سيب الأهم بس');
    if (fontNoCross) notes.push('⚠️ preconnect لخطوط Google بلا crossorigin — المتصفح هيفتح اتصال تاني للخطوط');
    if (score >= 9) notes.push('✅ الاتصالات المسبقة سليمة — كل أصل خارجي متغطي');
    notes.push('🔧 وسوم preconnect الجاهزة اتنسخت');
    var planParts = missingOrigins.map(function (o) { return '<link rel="preconnect" href="' + o + '"' + (o.indexOf('fonts.gstatic.com') >= 0 ? ' crossorigin' : '') + '>'; });
    if (fontNoCross) planParts.push('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>');
    if (tooMany) planParts.push('قلّل وسوم preconnect لـ 4 أو أقل — سيب النطاقات الأهم بس');
    var planText = planParts.length ? planParts.join('\n') : 'الـ preconnect سليم — مفيش وسوم ناقصة';
    return { ok: true, score: score, origins: usedOrigins.length, missing: missingOrigins.length, preconnects: preconnectCount, tooMany: tooMany, fontNoCross: fontNoCross, planText: planText, notes: notes };
  };

  // 686) مدد الانتقالات: ذوبان طويل أو انتقال أطول من ربع المشهد بياكل إيقاع الفيديو
  L.transitionAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل انتقال — بين مشهدين | نوع الانتقال | مدة الانتقال ث | مدة المشهد الأقصر ث: 1-2 | ذوبان | 0.5 | 4'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) return;
      var t = p[1].toLowerCase();
      var type = /ذوبان|dissolve/.test(t) ? 'dissolve' : /مسح|wipe/.test(t) ? 'wipe' : /قطع|cut/.test(t) ? 'cut' : null;
      var dur = num(p[2]), shortest = num(p[3]);
      if (!type || dur === null || shortest === null || shortest <= 0) return;
      rows.push({ label: p[0], type: type, typeAr: p[1], dur: dur, shortest: shortest });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج انتقال مفهوم على الأقل — 1-2 | ذوبان | 0.5 | 4'] };
    var longDissolve = rows.filter(function (r) { return r.type === 'dissolve' && r.dur > 1.5; });
    var eatsScene = rows.filter(function (r) { return r.dur > r.shortest / 4; });
    var allDissolve = rows.length >= 4 && rows.every(function (r) { return r.type === 'dissolve'; });
    var score = clamp10(10 - Math.min(longDissolve.length * 2, 4) - Math.min(eatsScene.length * 3, 6) - (allDissolve ? 2 : 0));
    var notes = ['انتقالات: ' + rows.length + ' — ذوبان طويل فوق 1.5ث: ' + longDissolve.length + ' — انتقال ياكل المشهد: ' + eatsScene.length + ' — كلها ذوبان: ' + (allDissolve ? 'أيوه' : 'لا')];
    longDissolve.slice(0, 3).forEach(function (r) { notes.push('⚠️ انتقال «' + r.label + '» ذوبان ' + r.dur + 'ث — بيبطئ الإيقاع، قصّره لـ 0.8ث أو أقل'); });
    eatsScene.slice(0, 3).forEach(function (r) { notes.push('🚨 انتقال «' + r.label + '» مدته ' + r.dur + 'ث أطول من ربع المشهد الأقصر (' + r.shortest + 'ث) — بياكل المشهد'); });
    if (allDissolve) notes.push('⚠️ كل الانتقالات ذوبان بلا قطع — رتابة، اكسرها بقطعات حادة');
    if (score >= 9) notes.push('✅ الانتقالات سليمة — مدد قصيرة وإيقاع صاحي');
    notes.push('🔧 المدد المصححة اتنسخت');
    var planText = rows.map(function (r) {
      var cap = r1(r.shortest / 4);
      var corrected = r.type === 'dissolve' ? Math.min(0.8, cap) : Math.min(r.dur, cap);
      return r.label + ': ' + r.typeAr + ' ' + corrected + 'ث (كانت ' + r.dur + 'ث)';
    }).join('\n');
    return { ok: true, score: score, transitions: rows.length, longDissolve: longDissolve.length, eatsScene: eatsScene.length, allDissolve: allDissolve, planText: planText, notes: notes };
  };

  // 687) فجوة الصوت والموسيقى: موسيقى قريبة من مستوى الكلام بتغطي عليه وبتتعب ودن المشاهد
  L.voiceMusicGapAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مقطع — المقطع | مستوى الصوت dB | مستوى الموسيقى dB: مقدمة | -12 | -20'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var voice = num(p[1]), music = num(p[2]);
      if (voice === null || music === null) return;
      rows.push({ label: p[0], voice: voice, music: music, gap: r1(voice - music) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مقطع مفهوم على الأقل — مقدمة | -12 | -20'] };
    var masked = rows.filter(function (r) { return r.gap < 3; });
    var tight = rows.filter(function (r) { return r.gap >= 3 && r.gap < 6; });
    var musicAbove = rows.some(function (r) { return r.music > r.voice; });
    var score = clamp10(10 - Math.min(masked.length * 3, 6) - Math.min(tight.length, 3) - (musicAbove ? 2 : 0));
    var notes = ['مقاطع: ' + rows.length + ' — موسيقى بتغطي الكلام: ' + masked.length + ' — فجوة ضيقة: ' + tight.length + ' — موسيقى أعلى من الصوت: ' + (musicAbove ? 'أيوه' : 'لا')];
    masked.slice(0, 3).forEach(function (r) { notes.push('🚨 مقطع «' + r.label + '» الفجوة ' + r.gap + 'dB بس — الموسيقى بتغطي الكلام'); });
    tight.slice(0, 3).forEach(function (r) { notes.push('⚠️ مقطع «' + r.label + '» الفجوة ' + r.gap + 'dB — ضيقة، الكلام هيتعب في السماع'); });
    if (musicAbove) notes.push('🚨 في مقطع الموسيقى أعلى من الصوت نفسه — خطأ فادح في المكس');
    if (score >= 9) notes.push('✅ الفجوات سليمة — الكلام واضح فوق الموسيقى');
    notes.push('🔧 مستويات الموسيقى المصححة اتنسخت');
    var fixRows = rows.filter(function (r) { return r.gap < 6; });
    var planText = fixRows.length ? fixRows.map(function (r) { return r.label + ': الموسيقى من ' + r.music + ' إلى ' + r1(r.voice - 8) + ' dB (الصوت −8)'; }).join('\n') : 'الفجوات سليمة — الموسيقى تحت الكلام بـ 6dB أو أكتر';
    return { ok: true, score: score, segments: rows.length, masked: masked.length, tight: tight.length, musicAbove: musicAbove, planText: planText, notes: notes };
  };

  // 688) ترويسات الجداول: جدول بيانات بلا th بيضيّع مستخدم قارئ الشاشة، وth بلا scope بيلخبط العلاقات
  L.liveTableHeaderScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على جداول الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش جداول في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var noHeaderTables = samples.filter(function (s) { return (s.headerCells || 0) === 0 && (s.rows || 0) > 1; });
    var unscoped = samples.reduce(function (a, s) { return a + Math.max(0, (s.headerCells || 0) - (s.scopedHeaders || 0)); }, 0);
    var problems = [];
    noHeaderTables.forEach(function (s) { problems.push(s.id + ': جدول بلا خلايا ترويسة th — ضيف صف ترويسة بـ scope'); });
    samples.forEach(function (s) {
      var u = Math.max(0, (s.headerCells || 0) - (s.scopedHeaders || 0));
      if (u > 0) problems.push(s.id + ': ' + u + ' خلية th بلا scope — حدّد scope="col" أو scope="row"');
    });
    var score = clamp10(10 - Math.min(noHeaderTables.length * 3, 6) - Math.min(unscoped, 3));
    var notes = ['جداول: ' + samples.length + ' — بلا ترويسة th: ' + noHeaderTables.length + ' — خلايا th بلا scope: ' + unscoped];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ الجداول سليمة — كل جدول بترويسة معلّمة بـ scope');
    notes.push('🔧 قائمة إصلاح الجداول اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'الجداول سليمة — الترويسات موجودة ومعلّمة';
    return { ok: true, score: score, total: samples.length, noHeader: noHeaderTables.length, unscoped: unscoped, planText: planText, notes: notes };
  };

  // 689) أكواد BIC: كود بنكي بصيغة غلط بيوقف التحويل الدولي قبل ما يبدأ
  L.bicAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل كود SWIFT/BIC — مثال: DEUTDEFF'] };
    var tokens = src.split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج كود BIC واحد على الأقل — DEUTDEFF'] };
    var valid = 0, invalid = 0, dupes = 0, lowercase = false, bad = [], seen = {}, validCodes = [];
    tokens.forEach(function (tk) {
      if (/[a-z]/.test(tk)) lowercase = true;
      var up = tk.toUpperCase().replace(/\s+/g, '');
      var reason = null;
      if (up.length !== 8 && up.length !== 11) reason = 'الطول ' + up.length + ' — BIC لازم 8 أو 11 حرفًا';
      else if (!/^[A-Z]{4}$/.test(up.slice(0, 4))) reason = 'جزء البنك لازم 4 حروف بلا أرقام';
      else if (!/^[A-Z]{2}$/.test(up.slice(4, 6))) reason = 'جزء الدولة لازم حرفين';
      else if (!/^[A-Z0-9]{2}$/.test(up.slice(6, 8))) reason = 'جزء الموقع لازم حرفين أو رقمين';
      else if (up.length === 11 && !/^[A-Z0-9]{3}$/.test(up.slice(8))) reason = 'جزء الفرع لازم 3 حروف أو أرقام';
      if (reason) { invalid++; bad.push('«' + tk + '»: ' + reason); return; }
      valid++;
      if (seen[up]) { dupes++; bad.push('«' + tk + '»: مكرر'); } else { validCodes.push(up); }
      seen[up] = true;
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(dupes * 2, 4) - (lowercase ? 1 : 0));
    var notes = ['أكواد: ' + tokens.length + ' — صالحة: ' + valid + ' — غير صالحة: ' + invalid + ' — مكررة: ' + dupes + ' — حروف صغيرة: ' + (lowercase ? 'أيوه' : 'لا')];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (lowercase) notes.push('⚠️ في أكواد بحروف صغيرة — وحّدها كبيرة زي النسخ اللي اتنسخت');
    if (score >= 9) notes.push('✅ الأكواد سليمة — بنية BIC مظبوطة وموحدة');
    notes.push('🔧 النسخ الموحدة اتنسخت');
    var planParts = validCodes.slice();
    bad.forEach(function (b) { planParts.push(b + ' — صلّحه: 4 بنك + 2 دولة + 2 موقع + 3 فرع اختياري'); });
    var planText = planParts.length ? planParts.join('\n') : 'مفيش أكواد صالحة — راجع الصيغة';
    return { ok: true, score: score, total: tokens.length, valid: valid, invalid: invalid, dupes: dupes, lowercase: lowercase, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta123panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 683–689'); h.style.flex = '1';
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

  tool('683) مدقق الجمل المكررة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nذهب الولد إلى السوق. اشترى الخبز. ذهب الولد إلى السوق. رجع البيت.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الجمل المكررة'); var o = out(s);
    b.onclick = function () { var r = L.duplicateSentenceAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة الجمل المكررة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('684) مخطط تحويل الصور لصيغ حديثة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صورة — الاسم | الصيغة | الحجم KB:\nhero | png | 800\nlogo | webp | 40'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب خطة الصور'); var o = out(s);
    b.onclick = function () { var r = L.modernImagePlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التحويل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('685) مدقق اتصالات preconnect (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق HTML الصفحة:\n<img src="https://cdn.example.com/a.jpg">'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق preconnect'); var o = out(s);
    b.onclick = function () { var r = L.preconnectAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'وسوم preconnect الجاهزة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('686) مدقق مدد الانتقالات (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل انتقال — بين مشهدين | النوع | المدة ث | المشهد الأقصر ث:\n1-2 | ذوبان | 2 | 10'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الانتقالات'); var o = out(s);
    b.onclick = function () { var r = L.transitionAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المدد المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('687) مدقق فجوة الصوت والموسيقى (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مقطع — المقطع | الصوت dB | الموسيقى dB:\nمقدمة | -12 | -13'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق فجوة الصوت'); var o = out(s);
    b.onclick = function () { var r = L.voiceMusicGapAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'مستويات الموسيقى المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('688) فحص ترويسات الجداول على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الجداول'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta123drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var tables = document.querySelectorAll('table');
      for (var i = 0; i < tables.length && samples.length < 40; i++) {
        var tb = tables[i];
        if (skip(tb)) continue;
        samples.push({
          id: tb.id || ('table-' + (i + 1)),
          rows: tb.querySelectorAll('tr').length,
          headerCells: tb.querySelectorAll('th').length,
          scopedHeaders: tb.querySelectorAll('th[scope]').length
        });
      }
      var r = L.liveTableHeaderScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح الجداول اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('689) مدقق أكواد SWIFT/BIC (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل كود BIC:\nDEUTDEFF\nDEUTDEFF500'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق أكواد BIC'); var o = out(s);
    b.onclick = function () { var r = L.bicAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'النسخ الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta123drawerSec')) return;
    var sec = el('div'); sec.id = 'ta123drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 683–689');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta123drawerSec')) clearInterval(iv); }, 500);
})();
