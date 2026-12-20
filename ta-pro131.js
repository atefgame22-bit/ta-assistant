// ta-pro131-v1 — hourly 2026-12-20 Cairo: items 739-745
// 739 proper name consistency audit (quality: مدقق اتساق أسماء الأعلام),
// 740 DOM batch plan (speed: مخطط تجميع عمليات DOM),
// 741 PWA manifest audit (browsing: مدقق وسوم PWA manifest),
// 742 axis 180 audit (production: مدقق قاعدة 180 درجة),
// 743 noise floor audit (production: مدقق ضوضاء الخلفية),
// 744 live icon button scan (interface: فحص أزرار الأيقونات بلا اسم حي),
// 745 Egypt mobile audit (tools: مدقق أرقام الموبايل المصرية).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro131-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 739) اتساق أسماء الأعلام: نفس الاسم بصيغتين بيخلي القارئ يفتكرهم شخصين
  L.properNameConsistencyAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق النص — المدقق بيقيس اتساق صيغ الأسماء'] };
    var words = [];
    src.split(/\s+/).forEach(function (w) {
      var clean = w.replace(/^[.,;:!?؟،؛()«»"'`\[\]{}<>|/\\*…\-–—]+/, '').replace(/[.,;:!?؟،؛()«»"'`\[\]{}<>|/\\*…\-–—]+$/, '');
      if (clean.length < 2) return;
      if (!/[A-Za-z\u0621-\u064A\u066E-\u06D3]/.test(clean)) return;
      words.push(clean);
    });
    if (!words.length) return { ok: false, notes: ['مفيش كلمات مفهومة في النص — الصق نص فيه أسماء'] };
    function norm(w) {
      return w.replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
    }
    var groups = {}, order = [];
    words.forEach(function (w) {
      var k = norm(w);
      if (!groups[k]) { groups[k] = { forms: {}, formOrder: [], total: 0 }; order.push(k); }
      var g = groups[k];
      if (!g.forms[w]) { g.forms[w] = 0; g.formOrder.push(w); }
      g.forms[w]++; g.total++;
    });
    var conflictKeys = order.filter(function (k) { return groups[k].formOrder.length >= 2; });
    var conflicts = conflictKeys.length;
    var variants = conflictKeys.map(function (k) { return groups[k].formOrder.join('/'); });
    var score = clamp10(10 - Math.min(conflicts * 3, 6));
    var notes = ['كلمات: ' + words.length + ' — مجموعات أسماء: ' + order.length + ' — تعارضات صيغ: ' + conflicts];
    conflictKeys.slice(0, 3).forEach(function (k) { notes.push('🚨 تعارض في الاسم: ' + groups[k].formOrder.join('/') + ' — نفس الاسم بصيغ مختلفة'); });
    if (conflicts > 3) notes.push('⚠️ وفيه ' + (conflicts - 3) + ' تعارضات تانية في القائمة المنسوخة');
    if (score >= 9) notes.push('✅ أسماء متسقة — كل اسم بصيغة واحدة');
    notes.push('🔧 قائمة التوحيد اتنسخت');
    var planText = conflictKeys.length ? conflictKeys.map(function (k) {
      var g = groups[k];
      var best = g.formOrder.slice().sort(function (a, b) { return g.forms[b] - g.forms[a]; })[0];
      return 'وحّد على: ' + best + ' (بدل: ' + g.formOrder.filter(function (f) { return f !== best; }).join('، ') + ')';
    }).join('\n') : 'أسماء متسقة — مفيش تعارض صيغ';
    return { ok: true, score: score, conflicts: conflicts, variants: variants, totalNames: order.length, words: words.length, planText: planText, notes: notes };
  };

  // 740) تجميع عمليات DOM: قراءة بعد كتابة بتجبر المتصفح يعيد حساب التخطيط كل مرة
  L.domBatchPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل عملية — العملية | النوع (قراءة/كتابة) | التكلفة ms: قراءة العرض | قراءة | 5'] };
    var ops = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var type = /قراءة|read/i.test(p[1]) ? 'read' : /كتابة|write/i.test(p[1]) ? 'write' : null;
      var cost = num(p[2]);
      if (!type || cost === null || cost < 0) return;
      ops.push({ name: p[0], type: type, cost: cost });
    });
    if (!ops.length) return { ok: false, notes: ['محتاج عملية مفهومة على الأقل — قراءة العرض | قراءة | 5'] };
    var alternations = 0, savingBase = 0;
    for (var i = 1; i < ops.length; i++) {
      if (ops[i].type !== ops[i - 1].type) alternations++;
      if (ops[i].type === 'read' && ops[i - 1].type === 'write') savingBase += ops[i].cost;
    }
    var totalMs = r1(ops.reduce(function (a, o) { return a + o.cost; }, 0));
    var savingMs = r1(savingBase * 0.8);
    var reads = ops.filter(function (o) { return o.type === 'read'; }).length;
    var writes = ops.length - reads;
    var score = clamp10(10 - Math.min(alternations * 2, 6) - (totalMs > 50 ? 2 : 0));
    var notes = ['عمليات DOM: ' + ops.length + ' — قراءات: ' + reads + ' — كتابات: ' + writes + ' — تناوب قراءة/كتابة: ' + alternations + ' — الزمن الكلي: ' + totalMs + ' ms — توفير التجميع: ' + savingMs + ' ms'];
    if (alternations) notes.push('🚨 تناوب قراءة/كتابة بيسبب reflow قسري — جمّع كل القراءات الأول وبعدين الكتابات');
    if (savingMs > 0) notes.push('⚠️ قراءات بعد كتابات مباشرة بتكلف ' + r1(savingBase) + ' ms — التجميع بيوفّر ' + savingMs + ' ms');
    if (totalMs > 50) notes.push('⚠️ الزمن الكلي فوق 50 ms — العمليات تقيلة على إطار واحد');
    if (score >= 9) notes.push('✅ عمليات DOM مجمّعة — مفيش reflow قسري');
    notes.push('🔧 ترتيب التجميع اتنسخ');
    var planText = ops.filter(function (o) { return o.type === 'read'; }).map(function (o) { return 'قراءة: ' + o.name; })
      .concat(ops.filter(function (o) { return o.type === 'write'; }).map(function (o) { return 'كتابة: ' + o.name; })).join('\n');
    return { ok: true, score: score, alternations: alternations, totalMs: totalMs, savingMs: savingMs, ops: ops.length, planText: planText, notes: notes };
  };

  // 741) وسوم PWA: أيقونة ناقصة أو display غلط بيمنع تثبيت التطبيق على الموبايل
  L.pwaManifestAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق نص manifest.json — المدقق بيقيس وسوم التثبيت'] };
    var m;
    try { m = JSON.parse(src); } catch (e) { return { ok: false, notes: ['🚨 JSON غير صالح — خطأ تحليل: ' + e.message] }; }
    if (!m || typeof m !== 'object' || Array.isArray(m)) return { ok: false, notes: ['🚨 manifest لازم يكون كائن JSON — مش مصفوفة ولا قيمة مفردة'] };
    var hasName = !!(m.name || m.short_name);
    var icons = Array.isArray(m.icons) ? m.icons : [];
    var sizesText = icons.map(function (ic) { return String((ic && ic.sizes) || ''); }).join(' ');
    var has192 = /192/.test(sizesText);
    var has512 = /512/.test(sizesText);
    var validDisplays = ['standalone', 'fullscreen', 'minimal-ui'];
    var display = m.display || '';
    var displayOk = validDisplays.indexOf(display) >= 0;
    var hasTheme = !!m.theme_color;
    var hasBg = !!m.background_color;
    var hasStart = !!m.start_url;
    var score = clamp10(10 - (hasName ? 0 : 3) - (has192 ? 0 : 2) - (has512 ? 0 : 2) - (displayOk ? 0 : 2) - (hasTheme ? 0 : 1) - (hasStart ? 0 : 1));
    var notes = ['الاسم: ' + (hasName ? 'موجود' : 'غايب') + ' — أيقونة 192: ' + (has192 ? 'موجودة' : 'غايبة') + ' — أيقونة 512: ' + (has512 ? 'موجودة' : 'غايبة') + ' — display: ' + (display || 'غايب') + ' — theme_color: ' + (hasTheme ? 'موجود' : 'غايب') + ' — start_url: ' + (hasStart ? 'موجود' : 'غايب')];
    if (!hasName) notes.push('🚨 الاسم غايب — name/short_name لازمين عشان التطبيق يتثبت باسم');
    if (!has192) notes.push('🚨 أيقونة 192 غايبة — الموبايل محتاج 192x192 على الأقل');
    if (!has512) notes.push('🚨 أيقونة 512 غايبة — شاشة البداية محتاجة 512x512');
    if (!displayOk) notes.push('⚠️ display غايب أو browser — التطبيق بيفتح في المتصفح مش كتطبيق');
    if (!hasTheme) notes.push('⚠️ theme_color غايب — شريط الحالة بلا لون متناسق');
    if (!hasBg) notes.push('⚠️ background_color غايب — شاشة البداية ممكن تومض أبيض');
    if (!hasStart) notes.push('⚠️ start_url غايب — التطبيق بيفتح على الصفحة الحالية');
    if (score >= 9) notes.push('✅ وسوم PWA كاملة — التطبيق قابل للتثبيت');
    notes.push('🔧 manifest مصحح اتنسخ');
    var fixed = JSON.parse(JSON.stringify(m));
    if (!fixed.name && !fixed.short_name) { fixed.name = 'تطبيقي'; fixed.short_name = 'تطبيقي'; }
    else if (!fixed.short_name && fixed.name) { fixed.short_name = fixed.name; }
    else if (!fixed.name && fixed.short_name) { fixed.name = fixed.short_name; }
    if (!Array.isArray(fixed.icons)) fixed.icons = [];
    if (!has192) fixed.icons.push({ src: 'icon-192.png', sizes: '192x192', type: 'image/png' });
    if (!has512) fixed.icons.push({ src: 'icon-512.png', sizes: '512x512', type: 'image/png' });
    if (!displayOk) fixed.display = 'standalone';
    if (!fixed.theme_color) fixed.theme_color = '#111827';
    if (!fixed.background_color) fixed.background_color = '#ffffff';
    if (!fixed.start_url) fixed.start_url = '/';
    var planText = JSON.stringify(fixed, null, 2);
    return { ok: true, score: score, has192: has192, has512: has512, display: display, planText: planText, notes: notes };
  };

  // 742) قاعدة 180 درجة: كاميرا بتعدي الخط بتقلب يمين المشاهد وشماله في المونتاج
  L.axis180Audit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل لقطة — اللقطة | جهة الكاميرا (يمين/شمال): لقطة 1 | يمين'] };
    var shots = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var side = /يمين|right/i.test(p[1]) ? 'يمين' : /شمال|يسار|left/i.test(p[1]) ? 'شمال' : null;
      if (!side) return;
      shots.push({ name: p[0], side: side });
    });
    if (shots.length < 2) return { ok: false, notes: ['محتاج لقطتين مفهومتين على الأقل — لقطة 1 | يمين'] };
    var flipShots = [];
    for (var i = 1; i < shots.length; i++) { if (shots[i].side !== shots[i - 1].side) flipShots.push(shots[i].name); }
    var flips = flipShots.length;
    var score = clamp10(10 - Math.min(flips * 2, 6) - (flips >= 3 ? 2 : 0));
    var notes = ['لقطات: ' + shots.length + ' — قلبات جهة: ' + flips];
    flipShots.slice(0, 3).forEach(function (n) { notes.push('🚨 قلبة جهة قبل «' + n + '» — المشاهد بيحس الشخصيات اتبدلت أماكنها'); });
    if (flips >= 3) notes.push('🚨 3 قلبات أو أكتر — خط الـ180 مكسور على طول المشهد');
    if (score >= 9) notes.push('✅ خط الـ180 سليم — الجهات ثابتة');
    notes.push('🔧 خطة عبور الخط اتنسخت');
    var planText = flipShots.length ? flipShots.map(function (n) { return 'أضف لقطة واسعة أو حركة كاميرا تعبر الخط قبل «' + n + '»'; }).join('\n') : 'خط الـ180 سليم — مفيش قلبات';
    return { ok: true, score: score, flips: flips, shots: shots.length, planText: planText, notes: notes };
  };

  // 743) ضوضاء الخلفية: فجوة صغيرة بين الصوت والضوضاء بتخلي المشاهد يسمع الوش
  L.noiseFloorAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | مستوى الصوت dB | مستوى الضوضاء dB: مشهد 1 | -12 | -40'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var voice = num(p[1]), noise = num(p[2]);
      if (voice === null || noise === null) return;
      scenes.push({ name: p[0], voice: voice, noise: noise, gap: r1(voice - noise) });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — مشهد 1 | -12 | -40'] };
    var badScenes = scenes.filter(function (s) { return s.gap < 15; });
    var severeScenes = scenes.filter(function (s) { return s.gap < 10; });
    var bad = badScenes.length, severe = severeScenes.length;
    var minGap = r1(Math.min.apply(null, scenes.map(function (s) { return s.gap; })));
    var score = clamp10(10 - Math.min(bad * 2, 6) - Math.min(severe * 2, 4));
    var notes = ['مشاهد: ' + scenes.length + ' — ضوضاء مسموعة (فجوة تحت 15): ' + bad + ' — شديدة (تحت 10): ' + severe + ' — أصغر فجوة: ' + minGap + ' dB'];
    severeScenes.slice(0, 3).forEach(function (s) { notes.push('🚨 ضوضاء شديدة في «' + s.name + '» — الفجوة ' + s.gap + ' dB بس، الوش مسموع بوضوح'); });
    badScenes.filter(function (s) { return s.gap >= 10; }).slice(0, 3).forEach(function (s) { notes.push('⚠️ ضوضاء مسموعة في «' + s.name + '» — الفجوة ' + s.gap + ' dB، تحت 15'); });
    if (score >= 9) notes.push('✅ ضوضاء الخلفية تحت السيطرة — الفجوات واسعة');
    notes.push('🔧 مستويات الضوضاء المستهدفة اتنسخت');
    var planText = badScenes.length ? badScenes.map(function (s) { return 'خفّض ضوضاء «' + s.name + '» إلى ' + r1(s.voice - 20) + ' dB على الأقل (الفجوة الحالية ' + s.gap + ' dB)'; }).join('\n') : 'ضوضاء الخلفية تحت السيطرة — مفيش تخفيض مطلوب';
    return { ok: true, score: score, bad: bad, severe: severe, minGap: minGap, planText: planText, notes: notes };
  };

  // 744) أزرار الأيقونات: زر بلا نص ولا اسم قارئ الشاشة بيوصفه «زر» بس
  L.liveIconButtonScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على أزرار الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش أزرار في الصفحة دي'] };
    function named(s) {
      return !!(s.hasText || (s.ariaLabel && String(s.ariaLabel).trim()) || (s.title && String(s.title).trim()));
    }
    var unnamedList = samples.filter(function (s) { return !named(s); });
    var unnamed = unnamedList.length;
    var score = clamp10(10 - Math.min(unnamed * 2, 6));
    var notes = ['أزرار: ' + samples.length + ' — بلا اسم: ' + unnamed];
    unnamedList.slice(0, 6).forEach(function (s) { notes.push('🚨 ' + s.id + ': زر أيقونة بلا اسم — قارئ الشاشة بيقول «زر» بس'); });
    if (score >= 9) notes.push('✅ كل الأزرار مسماة — قارئ الشاشة بيوصفها صح');
    notes.push('🔧 قائمة أسماء الأزرار اتنسخت');
    var planText = unnamedList.length ? unnamedList.map(function (s) { return 'ضيف aria-label: ' + s.id; }).join('\n') : 'كل الأزرار مسماة — مفيش إصلاح مطلوب';
    return { ok: true, score: score, total: samples.length, unnamed: unnamed, planText: planText, notes: notes };
  };

  // 745) أرقام الموبايل المصرية: بادئة غلط أو رقم مكرر بصيغتين بيضيع التواصل
  L.egyptMobileAudit = function (text) {
    var src = digits(String(text || ''));
    if (!src.trim()) return { ok: false, notes: ['الصق النص أو قائمة الأرقام — المدقق بيقيس صيغ الموبايل المصرية'] };
    var tokens = src.match(/\+?\d[\d\-]*\d|\d/g) || [];
    function targetLen(cand) {
      if (cand.indexOf('0020') === 0) return 14;
      if (cand.charAt(0) === '+' || cand.indexOf('20') === 0) return 12;
      return 11;
    }
    function plausible(cand) {
      var d = cand.replace(/\D/g, '');
      return d.indexOf('0') === 0 || d.indexOf('1') === 0 || d.indexOf('20') === 0 || cand.charAt(0) === '+';
    }
    var merged = [], cur = null;
    tokens.forEach(function (tok) {
      var td = tok.replace(/\D/g, '');
      if (cur !== null) {
        var cd = cur.replace(/\D/g, '');
        var t = targetLen(cur);
        if (plausible(cur) && cd.length < t && cd.length + td.length <= t + 3 && tok.charAt(0) !== '+') { cur += td; return; }
        merged.push(cur); cur = tok;
      } else { cur = tok; }
    });
    if (cur !== null) merged.push(cur);
    function classify(cand) {
      var d = cand.replace(/\D/g, '');
      if (d.length < 9) return null;
      if (cand.charAt(0) === '+' || d.indexOf('0020') === 0 || (d.indexOf('20') === 0 && d.length >= 12)) {
        var rest = d.indexOf('0020') === 0 ? d.slice(4) : d.slice(2);
        if (/^1[0125]\d{8}$/.test(rest)) return { valid: true, norm: '0' + rest, raw: cand };
        return { valid: false, raw: cand };
      }
      if (d.indexOf('01') === 0) {
        if (/^01[0125]\d{8}$/.test(d)) return { valid: true, norm: d, raw: cand };
        return { valid: false, raw: cand };
      }
      if (d.indexOf('1') === 0) return { valid: false, raw: cand };
      return null;
    }
    var results = [];
    merged.forEach(function (cand) { var r = classify(cand); if (r) results.push(r); });
    if (!results.length) return { ok: false, notes: ['مفيش أرقام موبايل في النص — الصق أرقام بصيغة 01xxxxxxxxx'] };
    var validList = results.filter(function (r) { return r.valid; });
    var invalidList = results.filter(function (r) { return !r.valid; });
    var seen = {}, dupes = 0, uniqueValid = [];
    validList.forEach(function (r) { if (seen[r.norm]) { dupes++; } else { seen[r.norm] = true; uniqueValid.push(r.norm); } });
    var score = clamp10(10 - Math.min(invalidList.length * 2, 6) - Math.min(dupes, 2));
    var notes = ['أرقام: ' + results.length + ' — صالحة: ' + validList.length + ' — غير صالحة: ' + invalidList.length + ' — مكررة بعد التطبيع: ' + dupes];
    invalidList.slice(0, 3).forEach(function (r) { notes.push('🚨 رقم غير صالح: ' + r.raw + ' — البادئة لازم 010/011/012/015 والطول 11 رقمًا'); });
    if (dupes) notes.push('⚠️ أرقام مكررة بصيغ مختلفة — وحّدها على صيغة 01');
    if (score >= 9) notes.push('✅ أرقام الموبايل سليمة وموحدة');
    notes.push('🔧 الأرقام الموحدة اتنسخت');
    var planText = uniqueValid.length ? uniqueValid.join('\n') : 'مفيش أرقام صالحة — صحّح البادئة أو الطول الأول';
    return { ok: true, score: score, total: results.length, valid: validList.length, invalid: invalidList.length, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta131panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 739–745'); h.style.flex = '1';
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

  tool('739) مدقق اتساق أسماء الأعلام (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nذهب أحمد إلى السوق. عاد احمد مساءً.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الأسماء'); var o = out(s);
    b.onclick = function () { var r = L.properNameConsistencyAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة التوحيد اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('740) مخطط تجميع عمليات DOM (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل عملية — العملية | النوع | التكلفة ms:\nقراءة العرض | قراءة | 5\nتعديل اللون | كتابة | 3'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط التجميع'); var o = out(s);
    b.onclick = function () { var r = L.domBatchPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'ترتيب التجميع اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('741) مدقق وسوم PWA manifest (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق manifest.json:\n{"name":"تطبيقي","display":"standalone","start_url":"/"}'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق manifest'); var o = out(s);
    b.onclick = function () { var r = L.pwaManifestAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'manifest المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('742) مدقق قاعدة 180 درجة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل لقطة — اللقطة | جهة الكاميرا:\nلقطة 1 | يمين\nلقطة 2 | شمال'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق 180'); var o = out(s);
    b.onclick = function () { var r = L.axis180Audit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة عبور الخط اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('743) مدقق ضوضاء الخلفية (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الصوت dB | الضوضاء dB:\nمشهد 1 | -12 | -40'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الضوضاء'); var o = out(s);
    b.onclick = function () { var r = L.noiseFloorAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المستويات المستهدفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('744) فحص أزرار الأيقونات بلا اسم على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الأزرار'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta131drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var btns = document.querySelectorAll('button, [role="button"]');
      for (var i = 0; i < btns.length && samples.length < 80; i++) {
        var bt = btns[i];
        if (skip(bt)) continue;
        var txt = (bt.textContent || '').trim();
        var ariaLabel = bt.getAttribute ? (bt.getAttribute('aria-label') || '') : '';
        if (!ariaLabel && bt.getAttribute) {
          var lb = bt.getAttribute('aria-labelledby');
          if (lb) {
            var parts = lb.split(/\s+/).map(function (id) { var ref = document.getElementById(id); return ref ? (ref.textContent || '').trim() : ''; }).filter(Boolean);
            ariaLabel = parts.join(' ') || lb;
          }
        }
        samples.push({ id: bt.id || (bt.tagName.toLowerCase() + '-' + (i + 1)), hasText: txt.length > 0, ariaLabel: ariaLabel, title: bt.getAttribute ? (bt.getAttribute('title') || '') : '' });
      }
      var r = L.liveIconButtonScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة أسماء الأزرار اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('745) مدقق أرقام الموبايل المصرية (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق الأرقام:\n01012345678\n+201112345678'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الأرقام'); var o = out(s);
    b.onclick = function () { var r = L.egyptMobileAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الأرقام الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta131drawerSec')) return;
    var sec = el('div'); sec.id = 'ta131drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 739–745');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta131drawerSec')) clearInterval(iv); }, 500);
})();
