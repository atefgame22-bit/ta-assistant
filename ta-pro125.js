// ta-pro125-v1 — hourly 2026-12-19 Cairo: items 697-703
// 697 hard words audit (quality: مدقق الكلمات الطويلة),
// 698 route CSS plan (speed: مخطط تقسيم CSS حسب الصفحة),
// 699 sitemap audit (browsing: مدقق خريطة الموقع),
// 700 scene subtitle contrast audit (production: مدقق تباين الترجمة على المشهد),
// 701 scene duration balance audit (production: مدقق توازن مدد المشاهد),
// 702 live field name scan (interface: فحص أسماء الحقول حي),
// 703 ISSN audit (tools: مدقق أرقام ISSN).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro125-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 697) الكلمات الطويلة: نص مليان كلمات فوق 10 حروف بيبقى تقيل على القارئ
  L.hardWordsAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق النص — المدقق بيقيس نسبة الكلمات الطويلة فوق 10 حروف'] };
    var words = src.split(/\s+/).map(function (w) { return w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''); }).filter(Boolean);
    if (!words.length) return { ok: false, notes: ['مفيش كلمات مفهومة في النص'] };
    var longWords = words.filter(function (w) { return w.length > 10; });
    var veryLongWords = words.filter(function (w) { return w.length > 16; });
    var ratio = longWords.length / words.length;
    var ratioPenalty = words.length < 30 ? 0 : ratio > 0.18 ? 4 : ratio > 0.10 ? 2 : 0;
    var score = clamp10(10 - ratioPenalty - Math.min(veryLongWords.length, 3));
    var seen = {}, uniqLong = [];
    longWords.slice().sort(function (a, b) { return b.length - a.length; }).forEach(function (w) { if (!seen[w]) { seen[w] = true; uniqLong.push(w); } });
    var notes = ['كلمات: ' + words.length + ' — طويلة فوق 10 حروف: ' + longWords.length + ' (' + Math.round(ratio * 100) + '%) — فوق 16 حرفًا: ' + veryLongWords.length];
    if (words.length >= 30 && ratio > 0.18) notes.push('🚨 أكتر من 18% من الكلمات طويلة — النص تقيل جدًا على القارئ، بسّط أو قسّم الكلمات');
    else if (words.length >= 30 && ratio > 0.10) notes.push('⚠️ أكتر من 10% من الكلمات طويلة — النص تقيل على القارئ');
    veryLongWords.slice(0, 3).forEach(function (w) { notes.push('🚨 كلمة «' + w + '» ' + w.length + ' حرفًا — قسّمها أو بدّلها بأقصر'); });
    if (score >= 9) notes.push('✅ الكلمات خفيفة — النص سهل على القارئ');
    notes.push('🔧 قائمة أطول الكلمات اتنسخت');
    var planText = uniqLong.length ? uniqLong.slice(0, 10).map(function (w) { return w + ' (' + w.length + ' حرفًا)'; }).join('\n') : 'مفيش كلمات فوق 10 حروف — النص خفيف';
    return { ok: true, score: score, totalWords: words.length, longWords: longWords.length, veryLong: veryLongWords.length, ratio: r1(ratio * 100), planText: planText, notes: notes };
  };

  // 698) تقسيم CSS: كل صفحة بتحمّل CSS الموقع كله وبتستخدم جزء صغير منه
  L.routeCssPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل صفحة — الصفحة | CSS الكلي KB | CSS المستخدم KB: الرئيسية | 200 | 40'] };
    var pages = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var total = num(p[1]), used = num(p[2]);
      if (total === null || used === null || total <= 0) return;
      var saving = Math.max(total - used, 0);
      pages.push({ name: p[0], total: total, used: used, saving: saving, usePct: used / total });
    });
    if (!pages.length) return { ok: false, notes: ['محتاج صفحة مفهومة على الأقل — الرئيسية | 200 | 40'] };
    var wasteful = pages.filter(function (p) { return p.usePct < 0.30; });
    var lowUse = pages.filter(function (p) { return p.usePct >= 0.30 && p.usePct <= 0.50; });
    var totalSaving = pages.reduce(function (a, p) { return a + p.saving; }, 0);
    var score = clamp10(10 - Math.min(wasteful.length * 2, 6) - Math.min(lowUse.length, 2));
    var notes = ['صفحات: ' + pages.length + ' — هدر شديد تحت 30%: ' + wasteful.length + ' — استخدام منخفض 30–50%: ' + lowUse.length + ' — توفير كلي بالتقسيم: ' + r1(totalSaving) + ' KB'];
    wasteful.slice(0, 3).forEach(function (p) { notes.push('🚨 صفحة «' + p.name + '» بتستخدم ' + Math.round(p.usePct * 100) + '% بس من CSS الكلي — هدر شديد، وفّر ' + r1(p.saving) + ' KB بتقسيمها'); });
    if (lowUse.length) notes.push('⚠️ صفحات استخدامها 30–50% — تقسيمها بيوفّر ' + r1(lowUse.reduce(function (a, p) { return a + p.saving; }, 0)) + ' KB');
    if (score >= 9) notes.push('✅ CSS متقسم كويس — كل صفحة بتحمّل اللي بتستخدمه تقريبًا');
    notes.push('🔧 خطة تقسيم CSS اتنسخت');
    var planText = pages.slice().sort(function (a, b) { return b.saving - a.saving; }).map(function (p) { return p.name + ': من ' + r1(p.total) + ' إلى ' + r1(p.used) + ' KB — توفير ' + r1(p.saving) + ' KB'; }).join('\n');
    return { ok: true, score: score, pages: pages.length, wasteful: wasteful.length, lowUse: lowUse.length, totalSaving: r1(totalSaving), planText: planText, notes: notes };
  };

  // 699) خريطة الموقع: روابط مكررة أو نسبية أو priority غلط بتضيّع فهرسة محرك البحث
  L.sitemapAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق sitemap.xml أو سطور روابط — رابط | lastmod | priority'] };
    var entries = [];
    if (/<loc>/i.test(src)) {
      var blocks = src.match(/<url>[\s\S]*?<\/url>/gi);
      if (blocks && blocks.length) {
        blocks.forEach(function (b) {
          var loc = (b.match(/<loc>([\s\S]*?)<\/loc>/i) || [])[1];
          if (!loc) return;
          var lm = (b.match(/<lastmod>([\s\S]*?)<\/lastmod>/i) || [])[1];
          var pr = (b.match(/<priority>([\s\S]*?)<\/priority>/i) || [])[1];
          entries.push({ url: loc.trim(), lastmod: lm ? lm.trim() : '', priority: pr != null ? pr.trim() : null });
        });
      } else {
        var locs = src.match(/<loc>([\s\S]*?)<\/loc>/gi) || [];
        locs.forEach(function (l) { entries.push({ url: l.replace(/<\/?loc>/gi, '').trim(), lastmod: '', priority: null }); });
      }
    } else {
      lines(src).forEach(function (ln) {
        var p = ln.split('|').map(function (x) { return x.trim(); });
        if (!p[0]) return;
        entries.push({ url: p[0], lastmod: p[1] || '', priority: p.length >= 3 ? p[2] : null });
      });
    }
    if (!entries.length) return { ok: false, notes: ['محتاج رابط واحد على الأقل — https://example.com/a | 2026-12-01 | 0.8'] };
    var seen = {}, dupes = 0, dupeUrls = [], noLastmod = [], badPriority = [], relative = [];
    entries.forEach(function (e) {
      if (seen[e.url]) { dupes++; if (dupeUrls.indexOf(e.url) < 0) dupeUrls.push(e.url); }
      seen[e.url] = true;
      if (!e.lastmod) noLastmod.push(e.url);
      if (e.priority != null && e.priority !== '') {
        var pr = num(e.priority);
        if (pr === null || pr < 0 || pr > 1) badPriority.push(e.url);
      }
      if (!/^https:\/\//i.test(e.url)) relative.push(e.url);
    });
    var score = clamp10(10 - Math.min(dupes * 2, 4) - Math.min(noLastmod.length, 3) - Math.min(badPriority.length * 2, 4) - Math.min(relative.length * 2, 4));
    var notes = ['روابط: ' + entries.length + ' — مكررة: ' + dupes + ' — بلا lastmod: ' + noLastmod.length + ' — priority خارج 0–1: ' + badPriority.length + ' — نسبية بلا https: ' + relative.length];
    dupeUrls.slice(0, 3).forEach(function (u) { notes.push('🚨 رابط مكرر: ' + u); });
    if (noLastmod.length) notes.push('⚠️ روابط بلا lastmod — محرك البحث مش هيعرف اتحدّثت إمتى');
    badPriority.slice(0, 3).forEach(function (u) { notes.push('🚨 priority خارج 0–1 عند: ' + u); });
    relative.slice(0, 3).forEach(function (u) { notes.push('🚨 رابط نسبي بلا https://: ' + u + ' — خريطة الموقع لازم روابط مطلقة'); });
    if (score >= 9) notes.push('✅ خريطة الموقع سليمة — روابط مطلقة بتواريخ وأولويات صح');
    notes.push('🔧 قائمة إصلاح خريطة الموقع اتنسخت');
    var fixes = [];
    dupeUrls.forEach(function (u) { fixes.push('احذف التكرار: ' + u); });
    noLastmod.forEach(function (u) { fixes.push('ضيف lastmod لـ: ' + u); });
    badPriority.forEach(function (u) { fixes.push('صلّح priority (بين 0 و1) عند: ' + u); });
    relative.forEach(function (u) { fixes.push('حوّل الرابط لمطلق https://: ' + u); });
    var planText = fixes.length ? fixes.join('\n') : 'خريطة الموقع سليمة — مفيش إصلاح مطلوب';
    return { ok: true, score: score, total: entries.length, dupes: dupes, noLastmod: noLastmod.length, badPriority: badPriority.length, relative: relative.length, planText: planText, notes: notes };
  };

  // 700) تباين الترجمة: ترجمة لونها قريب من خلفية المشهد بتضيع على المشاهد
  function parseHex(s) {
    var m = String(s || '').match(/#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/);
    if (!m) return null;
    var h = m[1];
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
  }
  function luminance(c) {
    function f(v) { var x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }
  function contrast(a, b) {
    var la = luminance(a), lb = luminance(b);
    var hi = Math.max(la, lb), lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  }
  L.sceneSubtitleContrastAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | لون الترجمة hex | لون خلفية المشهد hex: مشهد 1 | #FFFFFF | #000000'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var sub = parseHex(p[1]), bg = parseHex(p[2]);
      if (!sub || !bg) return;
      scenes.push({ name: p[0], sub: sub, bg: bg, ratio: contrast(sub, bg) });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — مشهد 1 | #FFFFFF | #000000'] };
    var fails = scenes.filter(function (s) { return s.ratio < 4.5; });
    var weaks = scenes.filter(function (s) { return s.ratio >= 4.5 && s.ratio < 7; });
    var score = clamp10(10 - Math.min(fails.length * 3, 6) - Math.min(weaks.length, 3));
    var white = parseHex('#FFFFFF'), dark = parseHex('#111111');
    function bestAlt(bg) { return contrast(white, bg) >= contrast(dark, bg) ? '#FFFFFF' : '#111111'; }
    var notes = ['مشاهد: ' + scenes.length + ' — فاشلة تحت 4.5: ' + fails.length + ' — ضعيفة 4.5–7: ' + weaks.length];
    fails.slice(0, 4).forEach(function (s) { notes.push('🚨 «' + s.name + '» تباين ' + r1(s.ratio) + ':1 — الترجمة بتضيع في المشهد ده'); });
    weaks.slice(0, 3).forEach(function (s) { notes.push('⚠️ «' + s.name + '» تباين ' + r1(s.ratio) + ':1 — ضعيف، بيعدّي بس بصعوبة'); });
    if (score >= 9) notes.push('✅ التباين سليم — الترجمة مقروءة في كل المشاهد');
    notes.push('🔧 إصلاحات تباين الترجمة اتنسخت');
    var fixLines = fails.map(function (s) { return s.name + ': حط شريطًا غامقًا خلف الترجمة أو غيّر لونها إلى ' + bestAlt(s.bg); });
    weaks.forEach(function (s) { fixLines.push(s.name + ': قوّي التباين بشريط خلف الترجمة أو لون ' + bestAlt(s.bg)); });
    var planText = fixLines.length ? fixLines.join('\n') : 'التباين سليم — الترجمة مقروءة في كل المشاهد';
    return { ok: true, score: score, scenes: scenes.length, fail: fails.length, weak: weaks.length, planText: planText, notes: notes };
  };

  // 701) توازن مدد المشاهد: مشهد مهيمن على الفيديو كله أو ومضات سريعة بتكسّر الإيقاع
  L.sceneDurationBalanceAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | المدة ث: مشهد 1 | 10'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var d = num(p[1]);
      if (d === null || d < 0) return;
      scenes.push({ name: p[0], dur: d });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — مشهد 1 | 10'] };
    var total = scenes.reduce(function (a, s) { return a + s.dur; }, 0);
    if (total <= 0) return { ok: false, notes: ['المدد كلها صفر — المدقق محتاج مدد حقيقية'] };
    var avg = total / scenes.length;
    var dom = scenes.reduce(function (a, s) { return s.dur > a.dur ? s : a; }, scenes[0]);
    var dominant = dom.dur / total > 0.40;
    var longRun = false, run = 0;
    scenes.forEach(function (s) { if (s.dur > 2 * avg) { run++; if (run >= 3) longRun = true; } else run = 0; });
    var flashes = scenes.filter(function (s) { return s.dur < 2; });
    var score = clamp10(10 - (dominant ? 3 : 0) - (longRun ? 2 : 0) - Math.min(flashes.length, 2));
    var notes = ['مشاهد: ' + scenes.length + ' — المدة الكلية: ' + r1(total) + ' ث — مهيمن فوق 40%: ' + (dominant ? 'أيوه' : 'لا') + ' — تتابع طويل 3+: ' + (longRun ? 'أيوه' : 'لا') + ' — ومضات تحت ثانيتين: ' + flashes.length];
    if (dominant) notes.push('🚨 مشهد «' + dom.name + '» واخد ' + Math.round(dom.dur / total * 100) + '% من المدة الكلية — بيهيمن على الفيديو');
    if (longRun) notes.push('⚠️ 3 مشاهد ورا بعض فوق ضعف المتوسط — الإيقاع بيبطّأ في النص');
    flashes.slice(0, 3).forEach(function (s) { notes.push('⚠️ مشهد «' + s.name + '» ومضة ' + r1(s.dur) + ' ث — ما بيتلحقش يتشاف'); });
    if (score >= 9) notes.push('✅ المدد متوازنة — الإيقاع ماشي بلا هيمنة ولا ومضات');
    notes.push('🔧 المدد المقترحة اتنسخت');
    var planText;
    if (dominant && scenes.length > 1) {
      var target = total * 0.30;
      var excess = dom.dur - target;
      var othersTotal = total - dom.dur;
      planText = scenes.map(function (s) {
        if (s === dom) return s.name + ': ' + r1(target) + ' ث (من ' + r1(s.dur) + ')';
        var add = othersTotal > 0 ? excess * (s.dur / othersTotal) : excess / (scenes.length - 1);
        return s.name + ': ' + r1(s.dur + add) + ' ث (من ' + r1(s.dur) + ')';
      }).join('\n');
    } else if (dominant) {
      planText = dom.name + ': قسّمه لمشهدين أو تلاتة — مشهد واحد واخد الفيديو كله';
    } else {
      var fixes = [];
      flashes.forEach(function (s) { fixes.push(s.name + ': مدّه لثانيتين على الأقل عشان يتلحق يتشاف'); });
      if (longRun) fixes.push('اكسر تتابع المشاهد الطويلة بمشهد قصير أو قلّص واحد منها');
      planText = fixes.length ? fixes.join('\n') : 'المدد متوازنة — مفيش تعديل مطلوب';
    }
    return { ok: true, score: score, scenes: scenes.length, total: r1(total), average: r1(avg), dominant: dominant, longRun: longRun, flashes: flashes.length, dominantScene: dom.name, planText: planText, notes: notes };
  };

  // 702) أسماء الحقول: حقل داخل form بلا name قيمته مش بتتبعت أصلًا
  L.liveFieldNameScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على حقول الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش حقول في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    function exempt(s) { var t = String(s.type || '').toLowerCase(); return t === 'submit' || t === 'button'; }
    var formNoName = samples.filter(function (s) { return s.inForm && !s.hasName && !exempt(s); });
    var outsideNoName = samples.filter(function (s) { return !s.inForm && !s.hasName && !exempt(s); });
    var score = clamp10(10 - Math.min(formNoName.length * 3, 6) - Math.min(outsideNoName.length, 2));
    var problems = [];
    formNoName.forEach(function (s) { problems.push(s.id + ': حقل داخل form بلا name — قيمته مش هتتبعت'); });
    outsideNoName.forEach(function (s) { problems.push(s.id + ': حقل خارج form بلا name — تنبيه خفيف لو هيتبعت بعدين'); });
    var notes = ['حقول: ' + samples.length + ' — داخل form بلا name: ' + formNoName.length + ' — خارج form بلا name: ' + outsideNoName.length];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ أسماء الحقول سليمة — كل قيمة هتوصل');
    notes.push('🔧 قائمة إصلاح أسماء الحقول اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'أسماء الحقول سليمة — كل حقل له name';
    return { ok: true, score: score, total: samples.length, formNoName: formNoName.length, outsideNoName: outsideNoName.length, planText: planText, notes: notes };
  };

  // 703) أرقام ISSN: رقم تحقق غلط بيوقع تسجيل المجلة كلها
  function issnCheckChar(seven) {
    var sum = 0;
    for (var i = 0; i < 7; i++) sum += parseInt(seven[i], 10) * (8 - i);
    var c = (11 - (sum % 11)) % 11;
    return c === 10 ? 'X' : String(c);
  }
  L.issnAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل رقم ISSN — مثال: 2049-3630'] };
    var tokens = src.split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج رقم ISSN واحد على الأقل — 2049-3630'] };
    var valid = 0, invalid = 0, dupes = 0, bad = [], seen = {}, canonicals = [];
    tokens.forEach(function (tk) {
      var t = digits(tk).replace(/\s+/g, '').toUpperCase();
      var okFmt = /^\d{4}-\d{3}[\dX]$/.test(t) || /^\d{7}[\dX]$/.test(t);
      if (!okFmt) { invalid++; bad.push('«' + tk + '»: صيغة غلط — 8 خانات وشرطة اختيارية بعد 4 (2049-3630)'); return; }
      var flat = t.replace('-', '');
      var expected = issnCheckChar(flat.slice(0, 7));
      if (flat[7] !== expected) { invalid++; bad.push('«' + tk + '»: رقم التحقق غلط — الصح ' + flat.slice(0, 4) + '-' + flat.slice(4, 7) + expected); return; }
      valid++;
      var canon = flat.slice(0, 4) + '-' + flat.slice(4);
      if (seen[canon]) { dupes++; bad.push('«' + tk + '»: مكرر (' + canon + ')'); }
      else canonicals.push(canon);
      seen[canon] = true;
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(dupes * 2, 4));
    var notes = ['أرقام ISSN: ' + tokens.length + ' — صالحة: ' + valid + ' — غير صالحة: ' + invalid + ' — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ أرقام ISSN سليمة — صيغة وتحقق صح');
    notes.push('🔧 النسخ الموحدة اتنسخت');
    var planParts = canonicals.slice();
    bad.forEach(function (b) { var m = b.match(/الصح (\d{4}-\d{3}[\dX])/); if (m) planParts.push('صحّح رقم التحقق إلى: ' + m[1]); });
    var planText = planParts.length ? planParts.join('\n') : 'مفيش أرقام صالحة — راجع الصيغة ورقم التحقق';
    return { ok: true, score: score, total: tokens.length, valid: valid, invalid: invalid, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta125panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 697–703'); h.style.flex = '1';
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

  tool('697) مدقق الكلمات الطويلة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nذهب الولد إلى السوق واشترى الخبز.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الكلمات'); var o = out(s);
    b.onclick = function () { var r = L.hardWordsAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة أطول الكلمات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('698) مخطط تقسيم CSS حسب الصفحة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صفحة — الصفحة | CSS الكلي | المستخدم KB:\nالرئيسية | 200 | 40'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط تقسيم CSS'); var o = out(s);
    b.onclick = function () { var r = L.routeCssPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة تقسيم CSS اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('699) مدقق خريطة الموقع Sitemap (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق sitemap.xml أو سطور روابط:\nhttps://example.com/a | 2026-12-01 | 0.8'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق خريطة الموقع'); var o = out(s);
    b.onclick = function () { var r = L.sitemapAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة إصلاح خريطة الموقع اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('700) مدقق تباين الترجمة على المشهد (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | لون الترجمة | لون الخلفية:\nمشهد 1 | #FFFFFF | #000000'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التباين'); var o = out(s);
    b.onclick = function () { var r = L.sceneSubtitleContrastAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'إصلاحات تباين الترجمة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('701) مدقق توازن مدد المشاهد (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | المدة ث:\nمشهد 1 | 10\nمشهد 2 | 10'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق مدد المشاهد'); var o = out(s);
    b.onclick = function () { var r = L.sceneDurationBalanceAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المدد المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('702) فحص أسماء الحقول على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص أسماء الحقول'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta125drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var fields = document.querySelectorAll('input, select, textarea');
      for (var i = 0; i < fields.length && samples.length < 60; i++) {
        var f = fields[i];
        if (skip(f)) continue;
        var tag = f.tagName.toLowerCase();
        var type = tag === 'input' ? (f.type || 'text') : tag;
        var inForm = f.form ? true : (f.closest ? !!f.closest('form') : false);
        samples.push({ id: f.id || (tag + '-' + (i + 1)), type: type, hasName: !!(f.name && String(f.name).trim()), inForm: inForm });
      }
      var r = L.liveFieldNameScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح أسماء الحقول اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('703) مدقق أرقام ISSN (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رقم ISSN:\n2049-3630'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق ISSN'); var o = out(s);
    b.onclick = function () { var r = L.issnAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'النسخ الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta125drawerSec')) return;
    var sec = el('div'); sec.id = 'ta125drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 697–703');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta125drawerSec')) clearInterval(iv); }, 500);
})();
