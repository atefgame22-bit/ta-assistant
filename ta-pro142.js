// ta-pro142-v1 — 2026-12-30 Cairo: items 816-822
// 816 kashida audit (quality: مدقق الكشيدة والتطويل),
// 817 decoded image plan (speed: مخطط ذاكرة الصور المفكوكة),
// 818 product data audit (browsing: مدقق بيانات المنتج),
// 819 fade in audit (production: مدقق خبو بداية الصوت),
// 820 lip sync audit (production: مدقق تزامن الشفاه),
// 821 live overflow scan (interface: فحص التجاوز الأفقي حي),
// 822 hashtag audit (tools: مدقق الهاشتاجات).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro142-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 816) الكشيدة والتطويل: حروف ممدودة ومكررة بتشوّه النص وبتكسر البحث والنسخ
  L.kashidaAudit = function (text) {
    var src = String(text || '');
    var words = src.match(/[؁-يٰ-ۿ]+/g) || [];
    if (!words.length) return { ok: false, notes: ['الصق نص عربي — المدقق بيدوّر على علامة التطويل ـ والحروف المكررة زي «حلووو»'] };
    var kashida = (src.match(/ـ/g) || []).length;
    var letters = (src.replace(/ـ/g, '').match(/[؁-يٰ-ۿ]/g) || []).length;
    var elongated = 0, elongatedList = [];
    words.forEach(function (w) {
      var bare = w.replace(/ـ/g, '');
      if (/(.)\1\1/.test(bare)) { elongated++; if (elongatedList.indexOf(bare) < 0) elongatedList.push(bare); }
    });
    var rawDensity = letters ? kashida / letters * 100 : 0;
    var density = r1(rawDensity);
    var kashidaPenalty = rawDensity > 5 ? 4 : rawDensity > 1 ? 2 : kashida > 0 ? 1 : 0;
    var score = clamp10(10 - kashidaPenalty - Math.min(elongated * 2, 4));
    var notes = ['كلمات: ' + words.length + ' — علامات تطويل ـ: ' + kashida + ' — كثافة الكشيدة: ' + density + '% — كلمات بحرف مكرر 3+: ' + elongated];
    if (density > 5) notes.push('🚨 كثافة الكشيدة فوق 5% — النص ممدود زيادة عن اللزوم');
    else if (density > 1) notes.push('⚠️ كثافة الكشيدة فوق 1% — التطويل ملحوظ، شيله');
    else if (kashida > 0) notes.push('⚠️ فيه علامات تطويل ـ — شيلها عشان النص يبقى نظيف للبحث والنسخ');
    elongatedList.slice(0, 4).forEach(function (w) { notes.push('🚨 كلمة «' + w + '» فيها حرف مكرر 3 مرات أو أكتر — اختصرها لحرف واحد'); });
    if (score >= 9) notes.push('✅ النص نظيف — مفيش كشيدة ولا حروف مكررة');
    notes.push('🔧 النص المنظف اتنسخ');
    var planText = src.replace(/ـ/g, '').replace(/([؁-يٰ-ۿ])\1\1+/g, '$1');
    return { ok: true, score: score, words: words.length, kashida: kashida, elongated: elongated, density: density, planText: planText, notes: notes };
  };

  // 817) ذاكرة الصور المفكوكة: الصورة بعد فكها في الذاكرة أتقل بكتير من حجم ملفها
  L.decodedImagePlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل صورة — الصورة | العرض | الارتفاع: البوستر | 1920 | 1080'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var w = num(p[1]), h = num(p[2]);
      if (w === null || h === null || w <= 0 || h <= 0) return;
      w = Math.floor(w); h = Math.floor(h);
      if (w < 1 || h < 1) return;
      rows.push({ name: p[0], w: w, h: h, mb: w * h * 4 / 1048576 });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج صورة مفهومة على الأقل — البوستر | 1920 | 1080'] };
    var total = 0, largest = 0;
    rows.forEach(function (r) { total += r.mb; if (r.mb > largest) largest = r.mb; });
    var largeList = rows.filter(function (r) { return r.mb > 20; });
    var totalOver = total > 80;
    var score = clamp10(10 - Math.min(largeList.length * 2, 4) - (totalOver ? 3 : 0));
    var notes = ['صور: ' + rows.length + ' — ذاكرة مفكوكة إجمالية: ' + r1(total) + ' MB — أكبر صورة: ' + r1(largest) + ' MB — صور فوق 20 MB: ' + largeList.length];
    largeList.slice(0, 4).forEach(function (r) { notes.push('🚨 صورة «' + r.name + '» واخدة ' + r1(r.mb) + ' MB مفكوكة — فوق 20 MB، صغّر أبعادها للنص'); });
    if (totalOver) notes.push('⚠️ الإجمالي ' + r1(total) + ' MB — فوق 80 MB، الذاكرة هتتخنق على الموبايل');
    if (score >= 9) notes.push('✅ ذاكرة الصور المفكوكة في الحدود');
    notes.push('🔧 الأبعاد المقترحة اتنسخت');
    var suggest = largeList.length ? largeList : (totalOver ? rows : []);
    var planText = suggest.length ? suggest.map(function (r) {
      return r.name + ': ' + Math.ceil(r.w / 2) + '×' + Math.ceil(r.h / 2) + ' بدل ' + r.w + '×' + r.h + ' (' + r1(r.mb) + ' ← ' + r1(r.mb / 4) + ' MB)';
    }).join('\n') : 'ذاكرة الصور المفكوكة في الحدود';
    return { ok: true, score: score, images: rows.length, totalMB: r1(total), largestMB: r1(largest), large: largeList.length, planText: planText, notes: notes };
  };

  // 818) بيانات المنتج: Product ناقص سعر أو صورة بيخسر ظهوره في نتائج البحث الغنية
  L.productDataAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق JSON أو JSON-LD لمنتج — المدقق بيدقق name وimage وoffers'] };
    var start = src.indexOf('{'), end = src.lastIndexOf('}');
    var aStart = src.indexOf('['), aEnd = src.lastIndexOf(']');
    var jsonText = (aStart >= 0 && (start < 0 || aStart < start) && aEnd > aStart) ? src.slice(aStart, aEnd + 1) : (start >= 0 && end > start ? src.slice(start, end + 1) : '');
    if (!jsonText) return { ok: false, notes: ['مش لاقي JSON مفهوم — الصق كائن Product كامل بين { }'] };
    var parsed;
    try { parsed = JSON.parse(jsonText); } catch (e) { return { ok: false, notes: ['الـ JSON مش سليم — راجع الأقواس والفواصل والصقه تاني'] }; }
    function isProduct(o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
      var t = o['@type'];
      return t === 'Product' || (Array.isArray(t) && t.indexOf('Product') >= 0);
    }
    var node = null;
    if (Array.isArray(parsed)) {
      parsed.forEach(function (o) { if (!node && isProduct(o)) node = o; });
      if (!node) return { ok: false, notes: ['المصفوفة مفيهاش كائن @type Product — الصق بيانات المنتج نفسه'] };
    } else if (parsed && Array.isArray(parsed['@graph'])) {
      parsed['@graph'].forEach(function (o) { if (!node && isProduct(o)) node = o; });
      if (!node) return { ok: false, notes: ['الـ @graph مفيهوش كائن @type Product — الصق بيانات المنتج نفسه'] };
    } else if (parsed && typeof parsed === 'object') {
      node = parsed;
    } else {
      return { ok: false, notes: ['مش لاقي كائن Product مفهوم — الصق JSON المنتج كامل'] };
    }
    var name = typeof node.name === 'string' ? node.name.trim() : '';
    var image = '';
    if (typeof node.image === 'string') image = node.image.trim();
    else if (Array.isArray(node.image)) {
      node.image.forEach(function (im) {
        if (image) return;
        if (typeof im === 'string' && im.trim()) image = im.trim();
        else if (im && typeof im === 'object' && typeof (im.url || im.contentUrl) === 'string') image = (im.url || im.contentUrl).trim();
      });
    } else if (node.image && typeof node.image === 'object' && typeof (node.image.url || node.image.contentUrl) === 'string') {
      image = (node.image.url || node.image.contentUrl).trim();
    }
    var offers = Array.isArray(node.offers) ? (node.offers[0] || {}) : (node.offers && typeof node.offers === 'object' ? node.offers : {});
    var priceRaw = offers.price;
    var price = (typeof priceRaw === 'number' || typeof priceRaw === 'string') ? num(priceRaw) : null;
    var priceOk = price !== null && price > 0;
    var currency = typeof offers.priceCurrency === 'string' ? offers.priceCurrency.trim() : '';
    var currencyOk = /^[A-Za-z]{3}$/.test(currency);
    var availability = typeof offers.availability === 'string' ? offers.availability.trim() : '';
    var missing = [];
    if (!name) missing.push('name');
    if (!image) missing.push('image');
    if (!priceOk) missing.push('offers.price');
    if (!currencyOk) missing.push('offers.priceCurrency');
    if (!availability) missing.push('offers.availability');
    var labels = { 'name': 'اسم المنتج name', 'image': 'صورة المنتج image', 'offers.price': 'السعر offers.price', 'offers.priceCurrency': 'عملة السعر offers.priceCurrency (3 حروف زي EGP)', 'offers.availability': 'حالة التوفر offers.availability' };
    var score = clamp10(10 - Math.min(missing.length * 2, 8));
    var notes = ['حقول سليمة: ' + (5 - missing.length) + '/5 — ناقص أو غير سليم: ' + missing.length + (missing.length ? ' (' + missing.join('، ') + ')' : '')];
    missing.forEach(function (f) { notes.push('🚨 ناقص ' + labels[f] + ' — من غيره المنتج بيخسر ظهوره الغني في البحث'); });
    if (score >= 9) notes.push('✅ بيانات المنتج كاملة');
    notes.push('🔧 الهيكل المصحح اتنسخ');
    var availabilityFixed = availability ? (/^https?:\/\//i.test(availability) ? availability : 'https://schema.org/' + availability.replace(/^.*\//, '')) : 'https://schema.org/InStock';
    var fixed = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      'name': name || 'اسم المنتج',
      'image': image || 'رابط صورة المنتج',
      'offers': {
        '@type': 'Offer',
        'price': priceOk ? String(price) : '0.00',
        'priceCurrency': currencyOk ? currency.toUpperCase() : 'EGP',
        'availability': availabilityFixed
      }
    };
    return { ok: true, score: score, present: 5 - missing.length, missing: missing.length, missingFields: missing, planText: JSON.stringify(fixed, null, 2), notes: notes };
  };

  // 819) خبو بداية الصوت: بداية عالية فجأة بتخض المشاهد، وآخر سطر هو البداية الفعلية
  L.fadeInAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مقطع — المقطع | أول مستوى dB | مدة الخبو ث: الافتتاحية | -24 | 1.2'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var level = num(p[1].replace(/−/g, '-')), fade = num(p[2].replace(/−/g, '-'));
      if (level === null || fade === null || fade < 0) return;
      rows.push({ name: p[0], level: level, fade: fade });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مقطع مفهوم على الأقل — الافتتاحية | -24 | 1.2'] };
    var startRow = rows[rows.length - 1];
    var abrupt = startRow.level > -12;
    var shortFade = startRow.fade < 0.3;
    var longFade = startRow.fade > 3;
    var tooQuiet = startRow.level < -40;
    var penalty = (abrupt ? 3 : 0) + (shortFade ? 2 : 0) + (longFade ? 1 : 0) + (tooQuiet ? 2 : 0);
    var score = clamp10(10 - penalty);
    var notes = ['مقاطع: ' + rows.length + ' — البداية «' + startRow.name + '»: ' + r1(startRow.level) + ' dB وخبو ' + r1(startRow.fade) + ' ث'];
    if (abrupt) notes.push('🚨 البداية عند ' + r1(startRow.level) + ' dB — قطع مفاجئ فوق -12، الصوت بيبدأ عالي فجأة');
    if (shortFade) notes.push('⚠️ الخبو ' + r1(startRow.fade) + ' ث بس — أقل من 0.3 ث، البداية حادة');
    if (longFade) notes.push('⚠️ الخبو ' + r1(startRow.fade) + ' ث — فوق 3 ث، البداية بتتسحب على الفاضي');
    if (tooQuiet) notes.push('🚨 البداية عند ' + r1(startRow.level) + ' dB — تحت -40، أول الصوت هامس وبيضيع');
    if (score >= 9) notes.push('✅ بداية الصوت ناعمة');
    notes.push('🔧 إصلاح البداية اتنسخ');
    var planText = penalty ? startRow.name + ': ابدأ عند -24 dB بخبو 1.2 ث (من ' + r1(startRow.level) + ' dB وخبو ' + r1(startRow.fade) + ' ث)' : 'بداية الصوت ناعمة';
    return { ok: true, score: score, level: r1(startRow.level), fade: r1(startRow.fade), abrupt: abrupt, shortFade: shortFade, longFade: longFade, tooQuiet: tooQuiet, planText: planText, notes: notes };
  };

  // 820) تزامن الشفاه: انحراف الصوت عن حركة الشفاه فوق 80ms بيبان للعين
  L.lipSyncAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | انحراف ms (موجب = الصوت متأخر): مشهد السوق | 120'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var offset = num(p[1].replace(/−/g, '-'));
      if (offset === null) return;
      rows.push({ scene: p[0], offset: offset });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — مشهد السوق | 120'] };
    var noticeable = rows.filter(function (r) { var a = Math.abs(r.offset); return a > 80 && a <= 160; });
    var severe = rows.filter(function (r) { return Math.abs(r.offset) > 160; });
    var maxAbs = 0;
    rows.forEach(function (r) { if (Math.abs(r.offset) > maxAbs) maxAbs = Math.abs(r.offset); });
    var score = clamp10(10 - Math.min(severe.length * 3, 6) - Math.min(noticeable.length * 2, 4));
    function dir(r) { return r.offset > 0 ? 'الصوت متأخر' : 'الصوت متقدم على الصورة'; }
    var notes = ['مشاهد: ' + rows.length + ' — انحراف ملحوظ (فوق 80ms): ' + noticeable.length + ' — شديد (فوق 160ms): ' + severe.length + ' — أكبر انحراف: ' + r1(maxAbs) + 'ms'];
    severe.slice(0, 4).forEach(function (r) { notes.push('🚨 «' + r.scene + '» انحرافه ' + r1(r.offset) + 'ms — ' + dir(r) + ' بشدة، الشفاه مش ماشية مع الصوت'); });
    noticeable.slice(0, 4).forEach(function (r) { notes.push('⚠️ «' + r.scene + '» انحرافه ' + r1(r.offset) + 'ms — ' + dir(r) + ' بشكل ملحوظ'); });
    if (score >= 9) notes.push('✅ تزامن الشفاه سليم');
    notes.push('🔧 الإزاحات المصححة اتنسخت');
    var flagged = rows.filter(function (r) { return Math.abs(r.offset) > 80; });
    var planText = flagged.length ? flagged.map(function (r) {
      var shift = -r.offset;
      return r.scene + ': إزاحة الصوت ' + (shift > 0 ? '+' : '') + r1(shift) + 'ms (' + (shift < 0 ? 'قدّم الصوت' : 'أخّر الصوت') + ')';
    }).join('\n') : 'تزامن الشفاه سليم';
    return { ok: true, score: score, scenes: rows.length, noticeable: noticeable.length, severe: severe.length, maxAbs: r1(maxAbs), planText: planText, notes: notes };
  };

  // 821) التجاوز الأفقي: عنصر طالع بره عرض الشاشة بيبوّظ تجربة الموبايل
  L.liveOverflowScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على عناصر الصفحة الحية'] };
    var valid = samples.filter(function (s) {
      return s && isFinite(s.right) && isFinite(s.viewportWidth) && s.viewportWidth > 0;
    });
    if (!valid.length) return { ok: false, notes: ['مفيش عناصر قابلة للقياس في الصفحة دي'] };
    var bad = valid.filter(function (s) { return s.right > s.viewportWidth + 1; });
    var issues = bad.length;
    var maxOverflow = 0;
    bad.forEach(function (s) { var o = s.right - s.viewportWidth; if (o > maxOverflow) maxOverflow = o; });
    var score = clamp10(10 - Math.min(issues * 2, 6));
    var problems = bad.map(function (s) { return s.id + ': تجاوز أفقي ' + r1(s.right - s.viewportWidth) + 'px بره الشاشة — راجع عرضه أو الـ margin'; });
    var notes = ['عناصر: ' + valid.length + ' — عناصر متجاوزة أفقيًا: ' + issues + ' — أكبر تجاوز: ' + r1(maxOverflow) + 'px'];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ مفيش تجاوز أفقي — الصفحة على قد الشاشة');
    notes.push('🔧 قائمة الإصلاح اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'مفيش تجاوز أفقي — الصفحة على قد الشاشة';
    return { ok: true, score: score, total: valid.length, issues: issues, maxOverflow: r1(maxOverflow), planText: planText, notes: notes };
  };

  // 822) الهاشتاجات: كترتها وتكرارها بيبان سبام وبيضعف الوصول
  L.hashtagAudit = function (text) {
    var src = String(text || '');
    var tags = [];
    var re = /#([\p{L}\p{M}\p{N}_]+)/gu, m;
    while ((m = re.exec(src)) !== null) tags.push(m[1]);
    if (!tags.length) return { ok: false, notes: ['الصق نص فيه هاشتاجات — المدقق بيدوّر على #هاشتاج'] };
    var seen = {}, uniqueList = [], duplicateTags = 0;
    tags.forEach(function (tg) {
      var key = tg.toLowerCase();
      if (seen[key]) { if (seen[key] === 1) duplicateTags++; seen[key]++; }
      else { seen[key] = 1; uniqueList.push(tg); }
    });
    var longList = tags.filter(function (tg) { return Array.from(tg).length > 30; });
    var numericList = tags.filter(function (tg) { return /^\d+$/.test(digits(tg)); });
    var hasArabic = tags.some(function (tg) { return /[؀-ۿ]/.test(tg); });
    var hasLatin = tags.some(function (tg) { return /[A-Za-z]/.test(tg); });
    var mixed = hasArabic && hasLatin;
    var excess = tags.length > 15;
    var penalty = (excess ? (tags.length > 30 ? 5 : 3) : 0)
      + Math.min(duplicateTags * 2, 4)
      + Math.min(longList.length, 2)
      + Math.min(numericList.length * 2, 4)
      + (mixed ? 1 : 0);
    var score = clamp10(10 - penalty);
    var notes = ['هاشتاجات: ' + tags.length + ' — فريدة: ' + uniqueList.length + ' — مكررة: ' + duplicateTags + ' — طويلة فوق 30 حرفًا: ' + longList.length + ' — برقم فقط: ' + numericList.length];
    if (excess) notes.push('🚨 ' + tags.length + ' هاشتاج — فوق 15 مفرط وبيبان سبام، خليك في 15 بالكتير');
    if (duplicateTags) notes.push('⚠️ هاشتاجات مكررة (' + duplicateTags + ') — التكرار مش بيضيف وصول');
    longList.slice(0, 3).forEach(function (tg) { notes.push('⚠️ هاشتاج «#' + tg + '» فوق 30 حرفًا — قصّره'); });
    numericList.slice(0, 3).forEach(function (tg) { notes.push('🚨 هاشتاج «#' + tg + '» برقم فقط — ملوش معنى للبحث'); });
    if (mixed) notes.push('⚠️ خلط هاشتاجات عربي وإنجليزي — ملحوظ، وحّد اللغة على قد ما تقدر');
    if (score >= 9) notes.push('✅ الهاشتاجات نظيفة');
    notes.push('🔧 القائمة المنظفة اتنسخت');
    var cleaned = uniqueList.filter(function (tg) { return !/^\d+$/.test(digits(tg)); }).slice(0, 15);
    var planText = cleaned.length ? cleaned.map(function (tg) { return '#' + tg; }).join(' ') : 'مفيش هاشتاجات صالحة — اكتب هاشتاجات بكلمات حقيقية';
    return { ok: true, score: score, total: tags.length, unique: uniqueList.length, duplicates: duplicateTags, long: longList.length, numeric: numericList.length, mixed: mixed, excess: excess, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta142panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 816–822'); h.style.flex = '1';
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

  tool('816) مدقق الكشيدة والتطويل (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nالقصة حلووو أوي والبطل راح السوق'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الكشيدة'); var o = out(s);
    b.onclick = function () { var r = L.kashidaAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'النص المنظف اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('817) مخطط ذاكرة الصور المفكوكة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صورة — الصورة | العرض | الارتفاع:\nالبوستر | 1920 | 1080\nالخلفية | 4000 | 3000'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب الذاكرة'); var o = out(s);
    b.onclick = function () { var r = L.decodedImagePlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الأبعاد المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('818) مدقق بيانات المنتج Product (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق JSON-LD المنتج:\n{"@type":"Product","name":"سماعات","image":"https://example.com/a.jpg","offers":{"price":"750","priceCurrency":"EGP","availability":"https://schema.org/InStock"}}'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق بيانات المنتج'); var o = out(s);
    b.onclick = function () { var r = L.productDataAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الهيكل المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('819) مدقق خبو بداية الصوت (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مقطع — المقطع | أول مستوى dB | مدة الخبو ث (آخر سطر هو البداية الفعلية):\nالافتتاحية | -24 | 1.2'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق خبو البداية'); var o = out(s);
    b.onclick = function () { var r = L.fadeInAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'إصلاح البداية اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('820) مدقق تزامن الشفاه (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | انحراف ms (موجب = الصوت متأخر):\nمشهد السوق | 120\nمشهد البيت | -40'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التزامن'); var o = out(s);
    b.onclick = function () { var r = L.lipSyncAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الإزاحات المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('821) فحص التجاوز الأفقي على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص التجاوز'); var o = out(s);
    b.onclick = function () {
      var drawerSec = document.getElementById('ta142drawerSec');
      var drawer = document.getElementById('taDrawer');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)) || (drawer && drawer.contains(e)); }
      var vw = window.innerWidth || (document.documentElement && document.documentElement.clientWidth) || 0;
      var samples = [], measured = 0, zeroLayout = 0, idx = 0;
      function measure(e) {
        if (!e || skip(e) || samples.length >= 80) return;
        var r = e.getBoundingClientRect ? e.getBoundingClientRect() : { left: 0, right: 0, width: 0, height: 0 };
        measured++;
        if (!r.width && !r.height && !r.left && !r.right) zeroLayout++;
        idx++;
        samples.push({ id: e.id || ((e.tagName || 'el').toLowerCase() + '-' + idx), left: r.left, right: r.right, viewportWidth: vw });
      }
      var top = document.body ? document.body.children : [];
      for (var i = 0; i < top.length; i++) {
        measure(top[i]);
        var kids = top[i].children || [];
        for (var j = 0; j < kids.length; j++) measure(kids[j]);
      }
      if (!measured) { o.textContent = '• مفيش عناصر قابلة للقياس في الصفحة دي'; return; }
      if (zeroLayout === measured) {
        o.textContent = '• البيئة دي بلا تخطيط (layout) — كل الأبعاد صفر، فمش قادر أقيس التجاوز الأفقي هنا بصدق. جرّب الفحص على جهاز حقيقي بمتصفح بيرسم الصفحة.';
        return;
      }
      var r2 = L.liveOverflowScan(samples);
      scored(o, r2);
      if (r2.ok) copy(r2.planText, 'قائمة الإصلاح اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('822) مدقق الهاشتاجات (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص بالهاشتاجات:\nقصة جديدة #بطاطس #قصص_مصرية #حكايات'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الهاشتاجات'); var o = out(s);
    b.onclick = function () { var r = L.hashtagAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'القائمة المنظفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta142drawerSec')) return;
    var sec = el('div'); sec.id = 'ta142drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 816–822');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta142drawerSec')) clearInterval(iv); }, 500);
})();
