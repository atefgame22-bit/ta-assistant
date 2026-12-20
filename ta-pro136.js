// ta-pro136-v1 — hourly 2026-12-20 Cairo: items 774-780
// 774 absolute word audit (quality: مدقق الكلمات المطلقة),
// 775 prefetch plan (speed: مخطط التحميل المسبق للصفحات),
// 776 language/direction audit (browsing: مدقق لغة واتجاه الصفحة),
// 777 silent beat audit (production: مدقق إيقاع المشاهد الصامتة),
// 778 shot duration audit (production: مدقق مدد اللقطات),
// 779 live dead link scan (interface: فحص الروابط الميتة حي),
// 780 color code audit (tools: مدقق أكواد الألوان).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro136-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 774) الكلمات المطلقة: «دائمًا» و«مستحيل» بيخلوا النص يبان مبالغ وبيفقد مصداقيته
  L.absoluteWordAudit = function (text) {
    var src = String(text || '').replace(/[ً-ٰٟ]/g, '');
    var words = src.match(/[؀-ۿA-Za-z]+/g) || [];
    if (words.length < 20) return { ok: false, notes: ['الصق نص من 20 كلمة على الأقل — المدقق بيقيس الكلمات المطلقة زي «دائمًا» و«مستحيل»'] };
    var soft = {
      'دائما': 'غالبًا', 'أبدا': 'نادرًا', 'ابدا': 'نادرًا', 'كل': 'معظم', 'جميع': 'أغلب',
      'مستحيل': 'صعب جدًا', 'تماما': 'إلى حد كبير', 'نهائيا': 'في الغالب', 'قطعا': 'على الأرجح',
      'بتاتا': 'تقريبًا', 'إطلاقا': 'تقريبًا', 'اطلاقا': 'تقريبًا'
    };
    var counts = {}, hits = 0;
    words.forEach(function (w) {
      var key = w.replace(/[.,;:!?،؛؟)"'\]]+$/, '');
      if (Object.prototype.hasOwnProperty.call(soft, key)) { hits++; counts[key] = (counts[key] || 0) + 1; }
    });
    var distinctList = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    var score = clamp10(10 - Math.min(hits, 6) - (hits >= 6 ? 2 : 0));
    var notes = ['كلمات: ' + words.length + ' — كلمات مطلقة: ' + hits + ' — أنواع مختلفة: ' + distinctList.length];
    distinctList.slice(0, 4).forEach(function (w) { notes.push('🚨 كلمة مطلقة «' + w + '» اتكررت ' + counts[w] + ' مرة — بتدي انطباع مبالغة، خففها'); });
    if (hits >= 6) notes.push('⚠️ 6 كلمات مطلقة أو أكثر — النص بيصرخ بيقين زيادة، خفف الصياغة');
    if (score >= 9) notes.push('✅ صياغة متوازنة — مفيش مبالغة مطلقة');
    notes.push('🔧 البدائل الأخف اتنسخت');
    var planText = distinctList.length ? distinctList.map(function (w) { return '«' + w + '» ← بديل أخف: ' + soft[w]; }).join('\n') : 'مفيش كلمات مطلقة — الصياغة متوازنة';
    return { ok: true, score: score, hits: hits, words: words.length, distinct: distinctList.length, distinctList: distinctList, planText: planText, notes: notes };
  };

  // 775) التحميل المسبق: صفحة احتمالها ضعيف وحجمها تقيل بتاكل باقة الزائر على الفاضي
  L.prefetchPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل صفحة — الصفحة | احتمال الزيارة % | الحجم KB: /about | 20 | 120'] };
    var pages = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var pct = num(p[1]), size = num(p[2]);
      if (pct === null || size === null || size <= 0) return;
      pct = Math.max(0, Math.min(100, pct));
      pages.push({ name: p[0], pct: pct, size: size, waste: (100 - pct) * size, wasteful: pct < 30 && size >= 50 });
    });
    if (!pages.length) return { ok: false, notes: ['محتاج صفحة مفهومة على الأقل — /about | 20 | 120'] };
    var wasteful = pages.filter(function (pg) { return pg.wasteful; });
    var totalWaste = pages.reduce(function (a, pg) { return a + pg.waste; }, 0);
    var score = clamp10(10 - Math.min(wasteful.length * 2, 6) - (totalWaste > 5000 ? 1 : 0));
    var notes = ['صفحات: ' + pages.length + ' — مهدرة (احتمال تحت 30% وحجم 50 KB فأكثر): ' + wasteful.length + ' — إجمالي الهدر لكل 100 زيارة: ' + r1(totalWaste) + ' KB'];
    wasteful.slice(0, 3).forEach(function (pg) { notes.push('🚨 صفحة «' + pg.name + '» احتمالها ' + r1(pg.pct) + '% وحجمها ' + r1(pg.size) + ' KB — تحميلها مسبقًا بيهدر ' + r1(pg.waste) + ' KB لكل 100 زيارة'); });
    if (totalWaste > 5000) notes.push('⚠️ الهدر فوق 5000 KB لكل 100 زيارة — التحميل المسبق العشوائي بيكلف كتير');
    if (score >= 9) notes.push('✅ خطة التحميل المسبق رشيدة — الصفحات المحملة تستاهل');
    notes.push('🔧 وسوم التحميل المسبق اتنسخت');
    var worthy = pages.filter(function (pg) { return pg.pct >= 50; });
    var planText = worthy.length ? worthy.map(function (pg) { return '<link rel="prefetch" href="' + pg.name + '">'; }).join('\n') : 'مفيش صفحة احتمالها يستاهل تحميل مسبق';
    return { ok: true, score: score, pages: pages.length, wasteful: wasteful.length, totalWaste: r1(totalWaste), planText: planText, notes: notes };
  };

  // 776) لغة واتجاه الصفحة: صفحة عربية من غير lang وrtl بتتلخبط عند المتصفح وقارئ الشاشة
  L.langDirAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق كود HTML — المدقق بيقرأ وسم html ولغة المحتوى واتجاهه'] };
    var tagMatch = src.match(/<html\b[^>]*>/i);
    var tag = tagMatch ? tagMatch[0] : '';
    function attr(name) {
      var m = tag.match(new RegExp('\\b' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')', 'i'));
      if (!m) return null;
      return m[1] != null ? m[1] : m[2];
    }
    var lang = attr('lang'), dirRaw = attr('dir');
    var dir = dirRaw == null ? null : dirRaw.trim().toLowerCase();
    var body = tagMatch ? src.replace(tagMatch[0], ' ') : src;
    var arabic = (body.match(/[؀-ۿ]/g) || []).length;
    var latin = (body.match(/[A-Za-z]/g) || []).length;
    var arabicDominant = arabic > latin && arabic > 0;
    var latinDominant = latin > arabic && latin > 0;
    var langMissing = lang == null;
    var langInvalid = !langMissing && !/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/.test(lang.trim());
    var dirMismatch = arabicDominant && dir !== 'rtl';
    var latinRtl = latinDominant && dir === 'rtl';
    var langMismatch = arabicDominant && !langMissing && !/^ar/i.test(lang.trim());
    var penalty = (langMissing ? 4 : 0) + (langInvalid ? 2 : 0) + (dirMismatch ? 3 : 0) + (latinRtl ? 2 : 0) + (langMismatch ? 2 : 0);
    var score = clamp10(10 - penalty);
    var notes = ['حروف عربية: ' + arabic + ' — حروف لاتينية: ' + latin + ' — lang: ' + (langMissing ? 'مش موجود' : lang) + ' — dir: ' + (dir == null ? 'مش موجود' : dir)];
    if (langMissing) notes.push('🚨 وسم html بلا lang — قارئ الشاشة والمتصفح بيخمنوا اللغة');
    if (langInvalid) notes.push('🚨 قيمة lang «' + lang + '» مش صيغة لغة صالحة');
    if (dirMismatch) notes.push('🚨 المحتوى عربي غالبًا بس الاتجاه مش rtl — التخطيط هيتلخبط');
    if (latinRtl) notes.push('🚨 المحتوى لاتيني غالبًا بس الاتجاه rtl — اقلب الاتجاه ltr');
    if (langMismatch) notes.push('⚠️ المحتوى عربي بس lang مش ar — صحح اللغة');
    if (score >= 9) notes.push('✅ اللغة والاتجاه مضبوطين');
    notes.push('🔧 وسم html المصحح اتنسخ');
    var planText = arabicDominant ? '<html lang="ar" dir="rtl">' : '<html lang="en" dir="ltr">';
    return { ok: true, score: score, langMissing: langMissing, langInvalid: langInvalid, dirMismatch: dirMismatch, arabic: arabic, latin: latin, lang: lang, dir: dir, planText: planText, notes: notes };
  };

  // 777) إيقاع الصمت: 3 مشاهد صامتة ورا بعض بيوقعوا الإيقاع، وكلام متواصل بيخنق المشاهد
  L.silentBeatAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | النوع (صامت/حوار/تعليق): مشهد 1 | صامت'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var type = /صامت/.test(p[1]) ? 'S' : /حوار/.test(p[1]) ? 'D' : /تعليق/.test(p[1]) ? 'V' : null;
      if (!type) return;
      scenes.push({ name: p[0], type: type });
    });
    if (scenes.length < 3) return { ok: false, notes: ['محتاج 3 مشاهد على الأقل عشان يقيس إيقاع الصمت — مشهد 1 | صامت'] };
    var silentCount = scenes.filter(function (s) { return s.type === 'S'; }).length;
    var badRunNames = [];
    var runStart = -1;
    for (var i = 0; i <= scenes.length; i++) {
      var isS = i < scenes.length && scenes[i].type === 'S';
      if (isS && runStart < 0) runStart = i;
      if (!isS && runStart >= 0) {
        if (i - runStart >= 3) badRunNames.push(scenes[runStart + 2].name);
        runStart = -1;
      }
    }
    var badRuns = badRunNames.length;
    var allTalk = silentCount === 0 && scenes.length >= 5;
    var score = clamp10(10 - Math.min(badRuns * 2, 6) - (allTalk ? 2 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — صامتة: ' + silentCount + ' — تتابعات صمت طويلة (3 فأكثر): ' + badRuns];
    badRunNames.slice(0, 4).forEach(function (n) { notes.push('🚨 تتابع صمت طويل عند «' + n + '» — 3 مشاهد صامتة أو أكثر ورا بعض بيوقع الإيقاع'); });
    if (allTalk) notes.push('⚠️ مفيش ولا مشهد صامت في 5 مشاهد أو أكثر — الكلام المتواصل بيخنق المشاهد');
    if (score >= 9) notes.push('✅ إيقاع الصمت متوازن');
    notes.push('🔧 إصلاحات الإيقاع اتنسخت');
    var planText;
    if (badRunNames.length) planText = badRunNames.map(function (n) { return 'اكسر تتابع الصمت عند «' + n + '» بمشهد حوار أو تعليق'; }).join('\n');
    else if (allTalk) planText = 'ضيف لحظة صمت بعد الذروة عشان المشاهد يتنفس';
    else planText = 'إيقاع الصمت متوازن';
    return { ok: true, score: score, scenes: scenes.length, silent: silentCount, silentCount: silentCount, badRuns: badRuns, allTalk: allTalk, planText: planText, notes: notes };
  };

  // 778) مدد اللقطات: لقطة وامضة العين ما تلحقهاش، ولقطة ممتدة بتوقع الإيقاع
  L.shotDurationAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل لقطة — اللقطة | المدة ث: لقطة 1 | 2.5'] };
    var shots = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var d = num(p[1]);
      if (d === null || d <= 0) return;
      shots.push({ name: p[0], d: d, flash: d < 0.8, drag: d > 8 });
    });
    if (!shots.length) return { ok: false, notes: ['محتاج لقطة مفهومة على الأقل — لقطة 1 | 2.5'] };
    var flashes = shots.filter(function (s) { return s.flash; });
    var drags = shots.filter(function (s) { return s.drag; });
    var ds = shots.map(function (s) { return s.d; });
    var ratio = r1(Math.max.apply(null, ds) / Math.min.apply(null, ds));
    var score = clamp10(10 - Math.min(flashes.length * 2, 4) - Math.min(drags.length * 2, 4) - (ratio > 6 ? 2 : 0));
    var notes = ['لقطات: ' + shots.length + ' — وامضة (تحت 0.8 ث): ' + flashes.length + ' — ممتدة (فوق 8 ث): ' + drags.length + ' — نسبة الأطول للأقصر: ' + ratio];
    flashes.slice(0, 3).forEach(function (s) { notes.push('🚨 لقطة «' + s.name + '» مدتها ' + r1(s.d) + ' ث — وامضة، العين ما تلحقش تقراها'); });
    drags.slice(0, 3).forEach(function (s) { notes.push('🚨 لقطة «' + s.name + '» مدتها ' + r1(s.d) + ' ث — ممتدة، الإيقاع بيقع'); });
    if (ratio > 6) notes.push('⚠️ نسبة الأطول للأقصر فوق 6 — التذبذب حاد على المشاهد');
    if (score >= 9) notes.push('✅ مدد اللقطات متوازنة');
    notes.push('🔧 المدد المقترحة اتنسخت');
    var planLines = [];
    shots.forEach(function (s) {
      if (s.flash) planLines.push(s.name + ': 1.2 ث (من ' + r1(s.d) + ')');
      else if (s.drag) planLines.push(s.name + ': 6 ث (من ' + r1(s.d) + ')');
    });
    var planText = planLines.length ? planLines.join('\n') : 'مدد اللقطات متوازنة';
    return { ok: true, score: score, shots: shots.length, flashes: flashes.length, drags: drags.length, ratio: ratio, planText: planText, notes: notes };
  };

  // 779) الروابط الميتة: رابط فاضي أو # بيودي المستخدم لطريق مسدود
  L.liveDeadLinkScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على روابط الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش روابط في الصفحة دي'] };
    var deadList = samples.filter(function (s) {
      var href = s.href == null ? '' : String(s.href);
      return href === '' || href === '#' || /^javascript:/i.test(href || '');
    });
    var score = clamp10(10 - Math.min(deadList.length * 2, 6));
    var notes = ['روابط: ' + samples.length + ' — ميتة: ' + deadList.length];
    deadList.slice(0, 6).forEach(function (s) { notes.push('🚨 رابط ميت: ' + s.id + ' — حط عنوان حقيقي أو شيله'); });
    if (score >= 9) notes.push('✅ كل الروابط حية');
    notes.push('🔧 قائمة الروابط الميتة اتنسخت');
    var planText = deadList.length ? deadList.map(function (s) { return 'رابط ميت: ' + s.id + ' — حط عنوان حقيقي أو شيله'; }).join('\n') : 'كل الروابط حية';
    return { ok: true, score: score, total: samples.length, dead: deadList.length, planText: planText, notes: notes };
  };

  // 780) أكواد الألوان: كود غلط بيترفض بصمت، ونفس اللون بصيغ مختلفة بيبعثر الهوية
  L.colorCodeAudit = function (text) {
    var src = String(text || '');
    var tokens = [];
    var m;
    var hexRe = /#[0-9A-Fa-f]{3,8}\b/g;
    while ((m = hexRe.exec(src)) !== null) tokens.push({ raw: m[0], idx: m.index, kind: 'hex' });
    var rgbRe = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)[^)]*\)/gi;
    while ((m = rgbRe.exec(src)) !== null) tokens.push({ raw: m[0], idx: m.index, kind: 'rgb', parts: [+m[1], +m[2], +m[3]] });
    var hslRe = /hsla?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)%?\s*,\s*(\d+(?:\.\d+)?)%?[^)]*\)/gi;
    while ((m = hslRe.exec(src)) !== null) tokens.push({ raw: m[0], idx: m.index, kind: 'hsl', parts: [+m[1], +m[2], +m[3]] });
    if (!tokens.length) return { ok: false, notes: ['الصق أكواد ألوان — المدقق بيدوّر على #RRGGBB و rgb() و hsl()'] };
    tokens.sort(function (a, b) { return a.idx - b.idx; });
    function toHex(r, g, b) {
      function h(x) { var s = Math.max(0, Math.min(255, Math.round(x))).toString(16).toUpperCase(); return s.length < 2 ? '0' + s : s; }
      return '#' + h(r) + h(g) + h(b);
    }
    function hslToRgb(h, s, l) {
      h = ((h % 360) + 360) % 360; s = s / 100; l = l / 100;
      var c = (1 - Math.abs(2 * l - 1)) * s;
      var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
      var mm = l - c / 2, r = 0, g = 0, b = 0;
      if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
      else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
      else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
      return [Math.round((r + mm) * 255), Math.round((g + mm) * 255), Math.round((b + mm) * 255)];
    }
    var invalid = 0, invalidList = [], canonical = {};
    var uniqueList = [];
    tokens.forEach(function (tk) {
      var rgb = null, canon = null;
      if (tk.kind === 'hex') {
        var digitsHex = tk.raw.slice(1);
        if (digitsHex.length === 3) {
          canon = ('#' + digitsHex.split('').map(function (ch) { return ch + ch; }).join('')).toUpperCase();
          rgb = [parseInt(canon.slice(1, 3), 16), parseInt(canon.slice(3, 5), 16), parseInt(canon.slice(5, 7), 16)];
        } else if (digitsHex.length === 6) {
          canon = tk.raw.toUpperCase();
          rgb = [parseInt(canon.slice(1, 3), 16), parseInt(canon.slice(3, 5), 16), parseInt(canon.slice(5, 7), 16)];
        }
      } else if (tk.kind === 'rgb') {
        if (tk.parts.every(function (v) { return v <= 255; })) { rgb = tk.parts; canon = toHex(rgb[0], rgb[1], rgb[2]); }
      } else if (tk.kind === 'hsl') {
        var h = tk.parts[0], s = tk.parts[1], l = tk.parts[2];
        if (h <= 360 && s <= 100 && l <= 100) { rgb = hslToRgb(h, s, l); canon = toHex(rgb[0], rgb[1], rgb[2]); }
      }
      if (!canon) { invalid++; invalidList.push(tk.raw); return; }
      if (canonical[canon]) canonical[canon].count++;
      else { canonical[canon] = { rgb: rgb, count: 1 }; uniqueList.push(canon); }
    });
    var dupes = Object.keys(canonical).reduce(function (a, k) { return a + (canonical[k].count - 1); }, 0);
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(dupes, 2));
    var notes = ['أكواد ألوان: ' + tokens.length + ' — غير صالحة: ' + invalid + ' — مكررة بعد التوحيد: ' + dupes + ' — فريدة صالحة: ' + uniqueList.length];
    invalidList.slice(0, 4).forEach(function (raw) { notes.push('🚨 كود لون غير صالح «' + raw + '» — راجع الصيغة'); });
    if (dupes) notes.push('⚠️ ألوان مكررة بصيغ مختلفة — وحّدها لكود واحد');
    if (score >= 9) notes.push('✅ أكواد الألوان سليمة وموحدة');
    notes.push('🔧 الألوان الموحدة اتنسخت');
    var planText = uniqueList.length ? uniqueList.map(function (c) {
      var rgb = canonical[c].rgb;
      return c + ' rgb(' + rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ')';
    }).join('\n') : 'مفيش كود لون صالح — كل الأكواد غلط';
    return { ok: true, score: score, total: tokens.length, invalid: invalid, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta136panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 774–780'); h.style.flex = '1';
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

  tool('774) مدقق الكلمات المطلقة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص (20 كلمة على الأقل):\nذهب الولد إلى السوق في الصباح واشترى الخبز والحليب ثم عاد إلى البيت قبل الظهر.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الكلمات المطلقة'); var o = out(s);
    b.onclick = function () { var r = L.absoluteWordAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'البدائل الأخف اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('775) مخطط التحميل المسبق للصفحات (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صفحة — الصفحة | احتمال الزيارة % | الحجم KB:\n/pricing | 70 | 90\n/about | 10 | 200'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط التحميل المسبق'); var o = out(s);
    b.onclick = function () { var r = L.prefetchPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'وسوم التحميل المسبق اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('776) مدقق لغة واتجاه الصفحة (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق كود HTML:\n<html lang="ar" dir="rtl"><body>مرحبًا بالعالم</body></html>'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق اللغة والاتجاه'); var o = out(s);
    b.onclick = function () { var r = L.langDirAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'وسم html المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('777) مدقق إيقاع المشاهد الصامتة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | النوع:\nمشهد 1 | صامت\nمشهد 2 | حوار\nمشهد 3 | تعليق'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق إيقاع الصمت'); var o = out(s);
    b.onclick = function () { var r = L.silentBeatAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'إصلاحات الإيقاع اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('778) مدقق مدد اللقطات (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل لقطة — اللقطة | المدة ث:\nلقطة 1 | 2.5\nلقطة 2 | 4'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق مدد اللقطات'); var o = out(s);
    b.onclick = function () { var r = L.shotDurationAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المدد المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('779) فحص الروابط الميتة على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الروابط'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta136drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var anchors = document.querySelectorAll('a');
      for (var i = 0; i < anchors.length && samples.length < 60; i++) {
        var a = anchors[i];
        if (skip(a)) continue;
        samples.push({ id: a.id || ('a-' + (i + 1)), href: (a.getAttribute && a.getAttribute('href')) || '' });
      }
      var r = L.liveDeadLinkScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة الروابط الميتة اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('780) مدقق أكواد الألوان (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق أكواد الألوان:\n#FF5733\nrgb(51, 102, 153)\nhsl(120, 50%, 50%)'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الألوان'); var o = out(s);
    b.onclick = function () { var r = L.colorCodeAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الألوان الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta136drawerSec')) return;
    var sec = el('div'); sec.id = 'ta136drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 774–780');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta136drawerSec')) clearInterval(iv); }, 500);
})();
