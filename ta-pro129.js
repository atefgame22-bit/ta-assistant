// ta-pro129-v1 — hourly 2026-12-20 Cairo: items 725-731
// 725 marketing claims audit (quality: مدقق الادعاءات التسويقية),
// 726 video preload plan (speed: مخطط تحميل الفيديو التدريجي),
// 727 url depth audit (browsing: مدقق عمق روابط الفئات),
// 728 facial expression audit (production: مدقق تنوع تعبيرات الوجه),
// 729 line end cut audit (production: مدقق نهاية السطر مع القطع),
// 730 live iframe title scan (interface: فحص عناوين الإطارات حي),
// 731 time format audit (tools: مدقق صيغ الوقت).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro129-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 725) الادعاءات التسويقية: «الأفضل» و«رقم 1» بلا دليل بيوقعوا الإعلان في مشكلة
  L.marketingClaimsAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق النص التسويقي — المدقق بيمسك المبالغات بلا دليل'] };
    var claims = ['الأفضل', 'الأسرع', 'الأقوى', 'الأرخص', 'رقم 1', 'رقم واحد', 'الأول', 'الوحيد', 'مضمون 100', 'نتيجة مضمونة', 'الأكثر مبيعًا', 'الأكثر مبيعا', 'بدون منافس', 'الأعلى جودة'];
    var found = [];
    claims.forEach(function (c) {
      var idx = src.indexOf(c);
      if (idx >= 0) found.push(c);
    });
    var hasEvidence = /(دراسة|استطلاع|%|٪|مقارنة|اختبار|شهادة|تقييم|نجوم)/.test(src);
    var superlatives = (src.match(/الأ(فضل|سرع|قوى|رخص|على|حسن|جود|هم)/g) || []).length;
    var score = clamp10(10 - Math.min(found.length * 2, 6) - (found.length && !hasEvidence ? 2 : 0));
    var notes = ['ادعاءات مبالغ فيها: ' + found.length + (found.length ? ' (' + found.join('، ') + ')' : '') + ' — صيغ تفضيل: ' + superlatives + ' — دليل مذكور: ' + (hasEvidence ? 'أيوه' : 'لا')];
    found.slice(0, 4).forEach(function (c) { notes.push('🚨 ادعاء «' + c + '» بلا دليل واضح — المنصات بترفض الإعلانات دي'); });
    if (found.length && !hasEvidence) notes.push('⚠️ مفيش أي رقم أو دراسة أو مقارنة تدعم الادعاءات');
    if (score >= 9) notes.push('✅ النص بلا مبالغات — ادعاءات مدعومة أو غايبة');
    notes.push('🔧 صياغات بديلة آمنة اتنسخت');
    var safe = { 'الأفضل': 'من الخيارات القوية', 'الأسرع': 'سريع', 'الأقوى': 'قوي', 'الأرخص': 'سعره مناسب', 'رقم 1': 'اختيار شائع', 'رقم واحد': 'اختيار شائع', 'الأول': 'من الأوائل', 'الوحيد': 'مميز', 'مضمون 100': 'مع ضمان استرجاع', 'نتيجة مضمونة': 'نتيجة متوقعة', 'الأكثر مبيعًا': 'الأكثر طلبًا عندنا', 'الأكثر مبيعا': 'الأكثر طلبًا عندنا', 'بدون منافس': 'منافس بقوة', 'الأعلى جودة': 'جودة عالية' };
    var planText = found.length ? found.map(function (c) { return '«' + c + '» ← «' + (safe[c] || 'صياغة أخف') + '»'; }).join('\n') : 'النص بلا مبالغات — مفيش إعادة صياغة مطلوبة';
    return { ok: true, score: score, claims: found.length, evidence: hasEvidence, planText: planText, notes: notes };
  };

  // 726) تحميل الفيديو: فيديو بيتحمل كامل قبل ما حد يدوس تشغيل هدر بايتات
  L.videoPreloadPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل فيديو — الفيديو | الحجم MB | preload | نسبة المشاهدة %: hero.mp4 | 20 | auto | 30'] };
    var vids = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) return;
      var mb = num(p[1]), watch = num(p[3]);
      if (mb === null || watch === null || mb <= 0) return;
      var preload = p[2].toLowerCase();
      var waste = preload === 'auto' ? mb * (1 - Math.min(watch, 100) / 100) : 0;
      vids.push({ name: p[0], mb: mb, preload: preload, watch: watch, waste: waste });
    });
    if (!vids.length) return { ok: false, notes: ['محتاج فيديو مفهوم على الأقل — hero.mp4 | 20 | auto | 30'] };
    var autoLow = vids.filter(function (v) { return v.preload === 'auto' && v.watch < 50; });
    var noneHigh = vids.filter(function (v) { return v.preload === 'none' && v.watch >= 80; });
    var totalWaste = vids.reduce(function (a, v) { return a + v.waste; }, 0);
    var score = clamp10(10 - Math.min(autoLow.length * 2, 6) - Math.min(noneHigh.length, 2));
    var notes = ['فيديوهات: ' + vids.length + ' — auto ومشاهدة تحت 50%: ' + autoLow.length + ' — none ومشاهدة 80%+: ' + noneHigh.length + ' — هدر التحميل المسبق: ' + r1(totalWaste) + ' MB'];
    autoLow.slice(0, 3).forEach(function (v) { notes.push('🚨 فيديو «' + v.name + '» بيتحمل كامل وبيتشاف ' + v.watch + '% بس — هدر ' + r1(v.waste) + ' MB، حوّله metadata'); });
    noneHigh.slice(0, 3).forEach(function (v) { notes.push('⚠️ فيديو «' + v.name + '» بيتشاف ' + v.watch + '% وpreload=none — التشغيل بيبدأ بطيء، metadata أنسب'); });
    if (score >= 9) notes.push('✅ تحميل الفيديو مضبوط على نسبة المشاهدة');
    notes.push('🔧 خطة preload اتنسخت');
    var planText = vids.map(function (v) {
      var rec = v.watch < 50 ? 'metadata' : v.watch >= 80 ? 'auto' : 'metadata';
      return v.name + ': preload="' + rec + '" (من ' + v.preload + ')';
    }).join('\n');
    return { ok: true, score: score, videos: vids.length, autoLow: autoLow.length, noneHigh: noneHigh.length, totalWaste: r1(totalWaste), planText: planText, notes: notes };
  };

  // 727) عمق الروابط: صفحة على عمق 5 مستويات محدش بيوصلها لا زائر ولا محرك بحث
  L.urlDepthAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل رابط — مثال: https://example.com/shop/phones/android/x'] };
    var urls = ls.map(function (l) { return l.split('|')[0].trim(); }).filter(Boolean);
    if (!urls.length) return { ok: false, notes: ['محتاج رابط واحد على الأقل'] };
    function depth(u) {
      var path = u.replace(/^https?:\/\/[^/]+/i, '').replace(/[?#].*$/, '');
      return path.split('/').filter(Boolean).length;
    }
    var deep = urls.filter(function (u) { return depth(u) > 3; });
    var veryDeep = urls.filter(function (u) { return depth(u) > 4; });
    var score = clamp10(10 - Math.min(veryDeep.length * 2, 6) - Math.min(deep.length - veryDeep.length, 2));
    var notes = ['روابط: ' + urls.length + ' — عمق فوق 3: ' + deep.length + ' — عمق فوق 4: ' + veryDeep.length];
    veryDeep.slice(0, 4).forEach(function (u) { notes.push('🚨 رابط عميق (' + depth(u) + ' مستويات): ' + u + ' — الزحف والزائر بيضيعوا فيه'); });
    deep.filter(function (u) { return depth(u) === 4; }).slice(0, 3).forEach(function (u) { notes.push('⚠️ رابط على عمق 4: ' + u); });
    if (score >= 9) notes.push('✅ الروابط قريبة — كلها على عمق 3 أو أقل');
    notes.push('🔧 روابط مختصرة مقترحة اتنسخت');
    function shorten(u) {
      var m = u.match(/^(https?:\/\/[^/]+)(\/.*)?$/i);
      if (!m) return u;
      var segs = (m[2] || '').replace(/[?#].*$/, '').split('/').filter(Boolean);
      if (segs.length <= 3) return u;
      return m[1] + '/' + segs[0] + '/' + segs[segs.length - 1];
    }
    var planText = deep.length ? deep.map(function (u) { return u + ' ← ' + shorten(u); }).join('\n') : 'الروابط قريبة — مفيش اختصار مطلوب';
    return { ok: true, score: score, total: urls.length, deep: deep.length, veryDeep: veryDeep.length, planText: planText, notes: notes };
  };

  // 728) تعبيرات الوجه: نفس التعبير في كل المشاهد بيخلي الشخصية دمية
  L.facialExpressionAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | تعبير الوجه: مشهد 1 | خوف'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0] || !p[1]) return;
      scenes.push({ name: p[0], expr: p[1] });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — مشهد 1 | خوف'] };
    var counts = {};
    scenes.forEach(function (s) { counts[s.expr] = (counts[s.expr] || 0) + 1; });
    var uniq = Object.keys(counts).length;
    var dom = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
    var domRatio = counts[dom] / scenes.length;
    var run = 0, maxRun = 0, prev = null;
    scenes.forEach(function (s) { if (s.expr === prev) { run++; } else { run = 1; prev = s.expr; } maxRun = Math.max(maxRun, run); });
    var score = clamp10(10 - (scenes.length >= 4 && domRatio > 0.7 ? 4 : scenes.length >= 4 && domRatio > 0.5 ? 2 : 0) - (maxRun >= 4 ? 2 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — تعبيرات مختلفة: ' + uniq + ' — الغالب «' + dom + '» بنسبة ' + Math.round(domRatio * 100) + '% — أطول تتابع: ' + maxRun];
    if (scenes.length >= 4 && domRatio > 0.7) notes.push('🚨 تعبير «' + dom + '» في أكتر من 70% من المشاهد — الشخصية بقت دمية');
    if (maxRun >= 4) notes.push('⚠️ ' + maxRun + ' مشاهد ورا بعض بنفس التعبير — نوّع في النص');
    if (score >= 9) notes.push('✅ التعبيرات متنوعة — الشخصية عايشة');
    notes.push('🔧 خطة تنويع التعبيرات اتنسخت');
    var pool = ['دهشة', 'حزن', 'غضب', 'فرح', 'خوف', 'تركيز', 'ابتسامة'];
    var alt = pool.filter(function (e) { return e !== dom; })[0] || 'دهشة';
    var planText = scenes.map(function (s, i) { return s.name + ': ' + (s.expr === dom && i % 2 === 1 ? alt + ' (بدل ' + s.expr + ')' : s.expr); }).join('\n');
    return { ok: true, score: score, scenes: scenes.length, unique: uniq, dominant: dom, maxRun: maxRun, planText: planText, notes: notes };
  };

  // 729) نهاية السطر مع القطع: قطع قبل ما السطر يخلص بياكل آخر كلمة
  L.lineEndCutAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل سطر صوتي — السطر | نهاية النطق ث | القطع ث: السطر الأول | 4.5 | 4.2'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var end = num(p[1]), cut = num(p[2]);
      if (end === null || cut === null) return;
      rows.push({ name: p[0], end: end, cut: cut, gap: cut - end });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج سطر مفهوم على الأقل — السطر الأول | 4.5 | 4.2'] };
    var eaten = rows.filter(function (r) { return r.gap < 0; });
    var tight = rows.filter(function (r) { return r.gap >= 0 && r.gap < 0.15; });
    var dead = rows.filter(function (r) { return r.gap > 1; });
    var score = clamp10(10 - Math.min(eaten.length * 3, 6) - Math.min(tight.length, 2) - Math.min(dead.length, 2));
    var notes = ['سطور: ' + rows.length + ' — قطع بياكل آخر كلمة: ' + eaten.length + ' — قطع لازق تحت 0.15 ث: ' + tight.length + ' — هواء ميت فوق ثانية: ' + dead.length];
    eaten.slice(0, 4).forEach(function (r) { notes.push('🚨 سطر «' + r.name + '» القطع قبل نهاية النطق بـ' + r1(-r.gap) + ' ث — آخر كلمة بتتاكل'); });
    tight.slice(0, 3).forEach(function (r) { notes.push('⚠️ سطر «' + r.name + '» القطع لازق في آخر كلمة — ادّي نَفَس 0.2 ث'); });
    dead.slice(0, 3).forEach(function (r) { notes.push('⚠️ سطر «' + r.name + '» هواء ميت ' + r1(r.gap) + ' ث بعد الكلمة'); });
    if (score >= 9) notes.push('✅ القطع مضبوط — نَفَس بعد كل سطر');
    notes.push('🔧 نقاط القطع المصححة اتنسخت');
    var planText = rows.map(function (r) { return r.name + ': قطع عند ' + r1(r.end + 0.25) + ' ث (من ' + r1(r.cut) + ')'; }).join('\n');
    return { ok: true, score: score, rows: rows.length, eaten: eaten.length, tight: tight.length, dead: dead.length, planText: planText, notes: notes };
  };

  // 730) عناوين الإطارات: iframe بلا title قارئ الشاشة بينطقه «إطار» وخلاص
  L.liveIframeTitleScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على إطارات الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش إطارات iframe في الصفحة دي'] };
    var noTitle = samples.filter(function (s) { return !s.hasTitle; });
    var noLazy = samples.filter(function (s) { return !s.lazy; });
    var score = clamp10(10 - Math.min(noTitle.length * 3, 6) - Math.min(noLazy.length, 2));
    var problems = [];
    noTitle.forEach(function (s) { problems.push(s.id + ': iframe بلا title — قارئ الشاشة ما يعرفش ده إيه'); });
    noLazy.forEach(function (s) { problems.push(s.id + ': iframe بلا loading=lazy — بيتحمل فورًا وبيتقّل الصفحة'); });
    var notes = ['إطارات: ' + samples.length + ' — بلا title: ' + noTitle.length + ' — بلا lazy: ' + noLazy.length];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ الإطارات سليمة — معنونة وكسولة التحميل');
    notes.push('🔧 قائمة إصلاح الإطارات اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'الإطارات سليمة — كلها بـ title وlazy';
    return { ok: true, score: score, total: samples.length, noTitle: noTitle.length, noLazy: noLazy.length, planText: planText, notes: notes };
  };

  // 731) صيغ الوقت: خلط 24 ساعة و«ص/م» بيخلي الموعد يتلخبط
  L.timeFormatAudit = function (text) {
    var src = digits(String(text || ''));
    if (!src.trim()) return { ok: false, notes: ['سطر لكل وقت — مثال: 14:30 أو 2:30 م'] };
    var tokens = src.split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج وقت واحد على الأقل — 14:30'] };
    var h24 = 0, h12 = 0, invalid = 0, dupes = 0, bad = [], seen = {}, canonicals = [];
    tokens.forEach(function (tk) {
      var m12 = tk.match(/^(\d{1,2}):(\d{2})\s*(ص|م|AM|PM|am|pm|صباحًا|مساءً|صباحا|مساءا)$/);
      var m24 = tk.match(/^(\d{1,2}):(\d{2})$/);
      if (m12) {
        var h = parseInt(m12[1], 10), mi = parseInt(m12[2], 10);
        if (h < 1 || h > 12 || mi > 59) { invalid++; bad.push('«' + tk + '»: وقت 12 ساعة غلط'); return; }
        h12++;
        var pm = /^(م|PM|pm|مساء)/.test(m12[3]);
        var h24v = pm ? (h === 12 ? 12 : h + 12) : (h === 12 ? 0 : h);
        var canon = String(h24v).padStart(2, '0') + ':' + m12[2];
        if (seen[canon]) { dupes++; bad.push('«' + tk + '»: مكرر (' + canon + ')'); }
        else canonicals.push(canon);
        seen[canon] = true;
      } else if (m24) {
        var hh = parseInt(m24[1], 10), mm = parseInt(m24[2], 10);
        if (hh > 23 || mm > 59) { invalid++; bad.push('«' + tk + '»: وقت 24 ساعة غلط'); return; }
        h24++;
        var canon2 = String(hh).padStart(2, '0') + ':' + m24[2];
        if (seen[canon2]) { dupes++; bad.push('«' + tk + '»: مكرر (' + canon2 + ')'); }
        else canonicals.push(canon2);
        seen[canon2] = true;
      } else {
        invalid++; bad.push('«' + tk + '»: صيغة وقت غلط — 14:30 أو 2:30 م');
      }
    });
    var mixed = h24 > 0 && h12 > 0;
    var score = clamp10(10 - Math.min(invalid * 2, 6) - (mixed ? 2 : 0) - Math.min(dupes * 2, 4));
    var notes = ['أوقات: ' + tokens.length + ' — 24 ساعة: ' + h24 + ' — 12 ساعة: ' + h12 + ' — غير صالحة: ' + invalid + ' — مكررة: ' + dupes];
    if (mixed) notes.push('⚠️ خلط 24 و12 ساعة — وحّد على 24 ساعة');
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ صيغ الوقت موحدة وسليمة');
    notes.push('🔧 الأوقات الموحدة 24 ساعة اتنسخت');
    var planText = canonicals.length ? canonicals.join('\n') : 'مفيش أوقات صالحة — راجع الصيغة 14:30';
    return { ok: true, score: score, total: tokens.length, h24: h24, h12: h12, invalid: invalid, dupes: dupes, mixed: mixed, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta129panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 725–731'); h.style.flex = '1';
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

  tool('725) مدقق الادعاءات التسويقية (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص التسويقي:\nالمنتج الأفضل في السوق!'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الادعاءات'); var o = out(s);
    b.onclick = function () { var r = L.marketingClaimsAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الصياغات البديلة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('726) مخطط تحميل الفيديو التدريجي (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل فيديو — الفيديو | MB | preload | مشاهدة %:\nhero.mp4 | 20 | auto | 30'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط التحميل'); var o = out(s);
    b.onclick = function () { var r = L.videoPreloadPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة preload اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('727) مدقق عمق روابط الفئات (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رابط:\nhttps://example.com/shop/phones/android/x'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق العمق'); var o = out(s);
    b.onclick = function () { var r = L.urlDepthAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الروابط المختصرة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('728) مدقق تنوع تعبيرات الوجه (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | التعبير:\nمشهد 1 | خوف\nمشهد 2 | دهشة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التعبيرات'); var o = out(s);
    b.onclick = function () { var r = L.facialExpressionAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التنويع اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('729) مدقق نهاية السطر مع القطع (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل سطر — الاسم | نهاية النطق | القطع:\nالسطر الأول | 4.5 | 4.2'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق القطع'); var o = out(s);
    b.onclick = function () { var r = L.lineEndCutAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'نقاط القطع اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('730) فحص عناوين الإطارات على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الإطارات'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta129drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var frames = document.querySelectorAll('iframe');
      for (var i = 0; i < frames.length && samples.length < 40; i++) {
        var f = frames[i];
        if (skip(f)) continue;
        var title = f.getAttribute('title');
        samples.push({ id: f.id || ('iframe-' + (i + 1)), hasTitle: !!(title && title.trim()), lazy: (f.getAttribute('loading') || '').toLowerCase() === 'lazy' });
      }
      var r = L.liveIframeTitleScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح الإطارات اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('731) مدقق صيغ الوقت (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل وقت:\n14:30\n2:30 م'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الوقت'); var o = out(s);
    b.onclick = function () { var r = L.timeFormatAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الأوقات الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta129drawerSec')) return;
    var sec = el('div'); sec.id = 'ta129drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 725–731');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta129drawerSec')) clearInterval(iv); }, 500);
})();
