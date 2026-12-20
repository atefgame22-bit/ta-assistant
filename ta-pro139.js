// ta-pro139-v1 — hourly 2026-12-20 Cairo: items 795-801
// 795 glossary audit (quality: مدقق اتساق المصطلحات),
// 796 embed facade plan (speed: مخطط واجهات التضمين الخفيفة),
// 797 breadcrumb schema audit (browsing: مدقق بيانات مسار التنقل),
// 798 prop count audit (production: مدقق استمرارية عدد العناصر),
// 799 sfx sync audit (production: مدقق تزامن المؤثرات الصوتية),
// 800 live autocomplete scan (interface: فحص الإكمال التلقائي حي),
// 801 filename audit (tools: مدقق أسماء الملفات).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro139-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 795) اتساق المصطلحات: نفس المصطلح بترجمتين بيشتت القارئ وبيكسر الثقة
  L.glossaryAudit = function (text) {
    var ls = lines(text);
    var order = [], byTerm = {};
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      var term = (p[0] || '').toLowerCase().trim();
      if (!term) return;
      var tr = (p[1] || '').trim();
      if (!byTerm[term]) { byTerm[term] = { term: term, translations: [], seen: {}, hasEmpty: false, first: '' }; order.push(term); }
      var rec = byTerm[term];
      if (!tr) { rec.hasEmpty = true; return; }
      var key = tr.toLowerCase();
      if (!rec.seen[key]) { rec.seen[key] = true; rec.translations.push(tr); }
      if (!rec.first) rec.first = tr;
    });
    if (!order.length) return { ok: false, notes: ['سطر لكل مصطلح — المصطلح | الترجمة: subtitle | ترجمة مرئية'] };
    var inconsistentList = order.filter(function (t) { return byTerm[t].translations.length >= 2; });
    var missingList = order.filter(function (t) { return byTerm[t].hasEmpty; });
    var trTerms = {};
    order.forEach(function (t) {
      byTerm[t].translations.forEach(function (tr) {
        var key = tr.toLowerCase();
        (trTerms[key] = trTerms[key] || {})[t] = true;
      });
    });
    var collisionList = Object.keys(trTerms).filter(function (k) { return Object.keys(trTerms[k]).length >= 2; });
    var inconsistent = inconsistentList.length, missing = missingList.length, collisions = collisionList.length;
    var score = clamp10(10 - Math.min(inconsistent * 2, 6) - Math.min(missing * 2, 4) - Math.min(collisions * 1, 2));
    var notes = ['مصطلحات: ' + order.length + ' — غير متسقة (ترجمتين أو أكثر): ' + inconsistent + ' — ناقصة الترجمة: ' + missing + ' — ترجمات مشتركة بين مصطلحين: ' + collisions];
    inconsistentList.slice(0, 4).forEach(function (t) { notes.push('🚨 مصطلح «' + t + '» له ' + byTerm[t].translations.length + ' ترجمات مختلفة — وحّدها على ترجمة واحدة'); });
    missingList.slice(0, 4).forEach(function (t) { notes.push('⚠️ مصطلح «' + t + '» بلا ترجمة في سطر من السطور — أكمل ترجمته'); });
    collisionList.slice(0, 3).forEach(function (k) { notes.push('⚠️ الترجمة «' + k + '» مستخدمة لأكثر من مصطلح — راجع إن كانت فعلًا نفس المعنى'); });
    if (score >= 9) notes.push('✅ المصطلحات متسقة — كل مصطلح بترجمة واحدة واضحة');
    notes.push('🔧 المسرد الموحد اتنسخ');
    var planText = order.map(function (t) { return t + ' = ' + (byTerm[t].first || '<ترجمة ناقصة>'); }).join('\n');
    return { ok: true, score: score, terms: order.length, inconsistent: inconsistent, missing: missing, collisions: collisions, planText: planText, notes: notes };
  };

  // 796) واجهات التضمين: فيديو تقيل بيتحمّل على كل زيارة حتى لو محدش ضغط تشغيل
  L.embedFacadePlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل تضمين — التضمين | الحجم KB | نسبة النقر %: فيديو يوتيوب | 500 | 10'] };
    var embeds = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var size = num(p[1]), pct = num(p[2]);
      if (size === null || pct === null || size <= 0) return;
      pct = Math.max(0, Math.min(100, pct));
      var saving = (100 - pct) * size;
      embeds.push({ name: p[0], size: size, pct: pct, saving: saving, wasteful: size >= 100 && pct < 20 });
    });
    if (!embeds.length) return { ok: false, notes: ['محتاج تضمين مفهوم على الأقل — فيديو يوتيوب | 500 | 10'] };
    var wasteful = embeds.filter(function (e) { return e.wasteful; });
    var totalSaving = r1(embeds.reduce(function (a, e) { return a + e.saving; }, 0));
    var score = clamp10(10 - Math.min(wasteful.length * 2, 6) - (totalSaving > 5000 ? 1 : 0));
    var notes = ['تضمينات: ' + embeds.length + ' — مهدرة (100 KB أو أكثر ونقر تحت 20%): ' + wasteful.length + ' — التوفير المتوقع لكل 100 زيارة: ' + totalSaving + ' KB'];
    wasteful.slice(0, 4).forEach(function (e) { notes.push('🚨 تضمين «' + e.name + '» حجمه ' + r1(e.size) + ' KB ونقره ' + r1(e.pct) + '% بس — بيتحمّل على الفاضي لأغلب الزوار'); });
    if (totalSaving > 5000) notes.push('⚠️ التوفير فوق 5000 KB لكل 100 زيارة — الواجهة الخفيفة بتفرق كتير في السرعة');
    if (score >= 9) notes.push('✅ التضمينات خفيفة أو نقرها عالي — مفيش هدر يستاهل واجهة');
    notes.push('🔧 خطة الواجهات اتنسخت');
    var planList = embeds.filter(function (e) { return e.saving >= 1000; });
    var planText = planList.length ? planList.map(function (e) { return e.name + ': زرار واجهة خفيف يحمّل التضمين عند النقر (يوفر ' + r1(e.saving) + ' KB لكل 100 زيارة)'; }).join('\n') : 'التضمينات خفيفة — مفيش واجهة مطلوبة';
    return { ok: true, score: score, embeds: embeds.length, wasteful: wasteful.length, totalSaving: totalSaving, planText: planText, notes: notes };
  };

  // 797) بيانات مسار التنقل: ترتيب غلط أو روابط نسبية بيخلي جوجل يتجاهل المسار
  L.breadcrumbSchemaAudit = function (text) {
    var src = String(text || '');
    if (src.indexOf('{') < 0) return { ok: false, notes: ['الصق كود JSON-LD بتاع مسار التنقل (BreadcrumbList) عشان المدقق يفحصه'] };
    function skeleton() {
      return JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        'itemListElement': [
          { '@type': 'ListItem', 'position': 1, 'name': 'الرئيسية', 'item': 'https://example.com/' },
          { '@type': 'ListItem', 'position': 2, 'name': 'الصفحة', 'item': 'https://example.com/page' }
        ]
      }, null, 2);
    }
    var cleaned = src.replace(/```[a-zA-Z]*/g, '').trim();
    var obj = null, parsed = false;
    try { obj = JSON.parse(cleaned); parsed = true; } catch (e) { parsed = false; }
    if (!parsed) {
      var i1 = cleaned.search(/[\{\[]/);
      var i2 = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'));
      if (i1 >= 0 && i2 > i1) { try { obj = JSON.parse(cleaned.slice(i1, i2 + 1)); parsed = true; } catch (e2) { parsed = false; } }
    }
    if (!parsed) {
      return { ok: true, score: 2, items: 0, issues: 0, planText: skeleton(), notes: ['الكود مش JSON صالح — محرك البحث هيتجاهله كله', '🔧 هيكل BreadcrumbList جاهز اتنسخ — املأ الأسماء والروابط'] };
    }
    function isCrumb(o) { return o && typeof o === 'object' && o['@type'] === 'BreadcrumbList'; }
    var crumb = null;
    if (isCrumb(obj)) crumb = obj;
    else if (Array.isArray(obj)) { for (var i = 0; i < obj.length; i++) { if (isCrumb(obj[i])) { crumb = obj[i]; break; } } }
    else if (obj && Array.isArray(obj['@graph'])) { for (var j = 0; j < obj['@graph'].length; j++) { if (isCrumb(obj['@graph'][j])) { crumb = obj['@graph'][j]; break; } } }
    if (!crumb) {
      return { ok: true, score: 4, items: 0, issues: 0, planText: skeleton(), notes: ['مفيش BreadcrumbList في الكود — مسار التنقل مش معرّف لمحركات البحث', '🔧 هيكل BreadcrumbList جاهز اتنسخ — املأ الأسماء والروابط'] };
    }
    var rawItems = Array.isArray(crumb.itemListElement) ? crumb.itemListElement : [];
    function itemUrl(it) {
      if (!it || typeof it !== 'object') return '';
      if (typeof it.item === 'string') return it.item;
      if (it.item && typeof it.item === 'object') return it.item['@id'] || it.item.url || '';
      return it['@id'] || it.url || '';
    }
    function itemName(it) {
      if (!it || typeof it !== 'object') return '';
      if (typeof it.name === 'string' && it.name.trim()) return it.name.trim();
      if (it.item && typeof it.item === 'object' && typeof it.item.name === 'string') return it.item.name.trim();
      return '';
    }
    var posIssues = 0, nameIssues = 0, urlIssues = 0;
    rawItems.forEach(function (it, idx) {
      var pos = it && typeof it === 'object' ? num(it.position) : null;
      if (pos !== idx + 1) posIssues++;
      if (!itemName(it)) nameIssues++;
      var u = itemUrl(it);
      if (!/^https?:\/\//i.test(u || '')) urlIssues++;
    });
    var issueCount = posIssues + nameIssues + urlIssues + (rawItems.length ? 0 : 1);
    var score = clamp10(10 - Math.min(issueCount * 2, 8));
    var notes = ['عناصر المسار: ' + rawItems.length + ' — ترتيب مكسور: ' + posIssues + ' — بلا اسم: ' + nameIssues + ' — روابط ناقصة أو نسبية: ' + urlIssues];
    if (!rawItems.length) notes.push('🚨 BreadcrumbList بلا عناصر — مسار فاضي ملوش قيمة');
    if (posIssues) notes.push('🚨 الـ position مش متسلسل 1..' + rawItems.length + ' — جوجل بيرتب المسار بالـ position مش بترتيب الكود');
    if (nameIssues) notes.push('🚨 عناصر بلا name — المسار هيظهر ناقص في نتائج البحث');
    if (urlIssues) notes.push('🚨 روابط نسبية أو ناقصة — روابط المسار لازم تكون مطلقة تبدأ بـ https://');
    if (score >= 9) notes.push('✅ بيانات المسار سليمة — ترتيب متسلسل وأسماء وروابط مطلقة');
    notes.push('🔧 الكود المصحح اتنسخ');
    var fixed = rawItems.length ? rawItems.map(function (it, idx) {
      var u = itemUrl(it);
      if (!/^https?:\/\//i.test(u || '')) u = 'https://example.com' + (u ? (u.charAt(0) === '/' ? u : '/' + u) : '/');
      return { '@type': 'ListItem', 'position': idx + 1, 'name': itemName(it) || '<اسم الصفحة>', 'item': u };
    }) : null;
    var planText = fixed ? JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': fixed }, null, 2) : skeleton();
    return { ok: true, score: score, items: rawItems.length, issues: issueCount, planText: planText, notes: notes };
  };

  // 798) عدد العناصر: الكراسي 3 في مشهد و5 في اللي بعده بتكسر الاستمرارية
  L.propCountAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل ظهور — المشهد | العنصر | العدد | المكان: مشهد 1 | كراسي | 3 | القهوة'] };
    var entries = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0] || !p[1] || !p[3]) return;
      var count = num(p[2]);
      if (count === null || count < 0 || Math.floor(count) !== count) return;
      entries.push({ scene: p[0], prop: p[1], count: count, place: p[3] });
    });
    if (!entries.length) return { ok: false, notes: ['محتاج سطر مفهوم على الأقل — مشهد 1 | كراسي | 3 | القهوة'] };
    var last = {}, breaks = [];
    entries.forEach(function (e) {
      var key = e.prop + '' + e.place;
      if (last[key] && last[key].count !== e.count) breaks.push({ prop: e.prop, place: e.place, from: last[key].count, to: e.count, scene: e.scene });
      last[key] = e;
    });
    var score = clamp10(10 - Math.min(breaks.length * 2, 6));
    var notes = ['ظهورات: ' + entries.length + ' — كسور استمرارية: ' + breaks.length];
    breaks.slice(0, 4).forEach(function (b) { notes.push('🚨 «' + b.prop + '» في «' + b.place + '» العدد اتغير من ' + b.from + ' لـ ' + b.to + ' عند «' + b.scene + '» — المشاهد بيلاحظ'); });
    if (score >= 9) notes.push('✅ أعداد العناصر ثابتة — الاستمرارية سليمة');
    notes.push('🔧 قائمة توحيد الأعداد اتنسخت');
    var planText = breaks.length ? breaks.map(function (b) { return '«' + b.prop + '» في «' + b.place + '»: العدد اتغير من ' + b.from + ' لـ ' + b.to + ' عند «' + b.scene + '» — وحّده على ' + b.from; }).join('\n') : 'أعداد العناصر ثابتة';
    return { ok: true, score: score, entries: entries.length, breaks: breaks.length, planText: planText, notes: notes };
  };

  // 799) تزامن المؤثرات: ذروة الصوت قبل الحدث بتحرق المفاجأة وبعدها بتفقد وقعها
  L.sfxSyncAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مؤثر — المؤثر | وقت الحدث ث | وقت الذروة ث: صفعة | 2.0 | 2.1'] };
    var effects = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var ev = num(p[1]), peak = num(p[2]);
      if (ev === null || peak === null || ev < 0 || peak < 0) return;
      var offset = Math.round((peak - ev) * 100) / 100;
      effects.push({ name: p[0], event: ev, peak: peak, offset: offset, off: Math.abs(offset) > 0.3, early: offset < -0.3 });
    });
    if (!effects.length) return { ok: false, notes: ['محتاج مؤثر مفهوم على الأقل — صفعة | 2.0 | 2.1'] };
    var offList = effects.filter(function (e) { return e.off; });
    var earlyList = effects.filter(function (e) { return e.early; });
    var score = clamp10(10 - Math.min(offList.length * 2, 6));
    var notes = ['مؤثرات: ' + effects.length + ' — خارج التزامن (فوق 0.3 ث): ' + offList.length + ' — ذروتها بدري بتحرق الحدث: ' + earlyList.length];
    offList.slice(0, 4).forEach(function (e) {
      notes.push(e.early
        ? '🚨 «' + e.name + '» ذروته بدري ' + r1(Math.abs(e.offset)) + ' ث قبل الحدث — الصوت بيحرق المفاجأة قبل ما تحصل'
        : '🚨 «' + e.name + '» ذروته متأخرة ' + r1(e.offset) + ' ث بعد الحدث — الوقع بيضيع');
    });
    if (score >= 9) notes.push('✅ المؤثرات متزامنة — كل ذروة واصلة مع حدثها');
    notes.push('🔧 أوقات الذروة المصححة اتنسخت');
    var planText = offList.length ? offList.map(function (e) { return e.name + ': الذروة عند ' + r1(e.event) + ' ث (من ' + r1(e.peak) + ')'; }).join('\n') : 'المؤثرات متزامنة مع الأحداث';
    return { ok: true, score: score, effects: effects.length, off: offList.length, early: earlyList.length, planText: planText, notes: notes };
  };

  // 800) الإكمال التلقائي: حقل بريد بلا autocomplete بيجبر المستخدم يكتب كل مرة من الصفر
  L.liveAutocompleteScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على حقول الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش حقول إدخال في الصفحة دي'] };
    var bad = samples.filter(function (s) { return s && s.kind !== 'other' && !s.autocomplete; });
    var score = clamp10(10 - Math.min(bad.length * 2, 6));
    var problems = bad.map(function (s) { return s.id + ': حقل ' + s.kind + ' بلا autocomplete — المستخدم بيكتبه من الصفر كل مرة'; });
    var notes = ['حقول: ' + samples.length + ' — بلا إكمال تلقائي: ' + bad.length];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ الإكمال التلقائي مضبوط — الحقول المهمة بتتملى بسرعة');
    notes.push('🔧 قائمة إصلاح الإكمال اتنسخت');
    var planText = bad.length ? bad.map(function (s) { return s.id + ': ضيف autocomplete="' + s.kind + '"'; }).join('\n') : 'الإكمال التلقائي مضبوط';
    return { ok: true, score: score, total: samples.length, issues: bad.length, planText: planText, notes: notes };
  };

  // 801) أسماء الملفات: مسافات وعربي وامتداد كبير بيكسروا الروابط والرفع على السيرفرات
  L.filenameAudit = function (text) {
    var files = lines(text);
    if (!files.length) return { ok: false, notes: ['سطر لكل اسم ملف: scene-01-final.mp4'] };
    function extOf(name) {
      var i = name.lastIndexOf('.');
      if (i < 0 || i === name.length - 1) return '';
      return name.slice(i + 1);
    }
    var badList = [], issueTotal = 0;
    files.forEach(function (name) {
      var ext = extOf(name);
      var issues = 0;
      if (/\s/.test(name)) issues++;
      if (/[؀-ۿ]/.test(name)) issues++;
      if (ext && ext !== ext.toLowerCase()) issues++;
      if (name.length > 40) issues++;
      if (/\.\./.test(name)) issues++;
      if (name.indexOf('.') < 0 || name.charAt(name.length - 1) === '.') issues++;
      issueTotal += issues;
      if (issues) badList.push(name);
    });
    var badFiles = badList.length;
    var score = clamp10(10 - Math.min(issueTotal * 1, 6) - (badFiles >= 3 ? 2 : 0));
    var notes = ['ملفات: ' + files.length + ' — بأسماء محتاجة تنظيف: ' + badFiles + ' — مجموع المشاكل: ' + issueTotal];
    badList.slice(0, 4).forEach(function (n) { notes.push('🚨 اسم «' + n + '» فيه مشاكل — مسافات أو عربي أو امتداد كبير بيكسروا الروابط والرفع'); });
    if (badFiles >= 3) notes.push('⚠️ 3 ملفات أو أكثر بأسماء متعبة — نظّف التسمية من المصدر');
    if (score >= 9) notes.push('✅ أسماء الملفات نظيفة — صغيرة وبلا مسافات');
    notes.push('🔧 الأسماء المنظفة اتنسخت');
    function cleanName(name, n) {
      var c = name.toLowerCase().replace(/\s/g, '-').replace(/[^a-z0-9._-]/g, '');
      while (c.indexOf('..') >= 0) c = c.replace(/\.\./g, '.');
      var i = c.lastIndexOf('.');
      var base = i >= 0 ? c.slice(0, i) : c;
      var ext = i >= 0 ? c.slice(i + 1) : '';
      if (!base) base = 'file-' + n;
      return ext ? base + '.' + ext : base;
    }
    var planText = badList.length ? badList.map(function (n, idx) { return n + ' ← ' + cleanName(n, idx + 1); }).join('\n') : 'أسماء الملفات نظيفة';
    return { ok: true, score: score, files: files.length, badFiles: badFiles, issues: issueTotal, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta139panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 795–801'); h.style.flex = '1';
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

  tool('795) مدقق اتساق المصطلحات (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مصطلح — المصطلح | الترجمة:\nsubtitle | ترجمة مرئية\ndubbing | دبلجة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق المصطلحات'); var o = out(s);
    b.onclick = function () { var r = L.glossaryAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المسرد الموحد اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('796) مخطط واجهات التضمين الخفيفة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل تضمين — التضمين | الحجم KB | نسبة النقر %:\nفيديو يوتيوب | 500 | 10'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط الواجهات'); var o = out(s);
    b.onclick = function () { var r = L.embedFacadePlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الواجهات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('797) مدقق بيانات مسار التنقل (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق كود JSON-LD بتاع BreadcrumbList'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق المسار'); var o = out(s);
    b.onclick = function () { var r = L.breadcrumbSchemaAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الكود المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('798) مدقق استمرارية عدد العناصر (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ظهور — المشهد | العنصر | العدد | المكان:\nمشهد 1 | كراسي | 3 | القهوة\nمشهد 2 | كراسي | 3 | القهوة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الأعداد'); var o = out(s);
    b.onclick = function () { var r = L.propCountAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة توحيد الأعداد اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('799) مدقق تزامن المؤثرات الصوتية (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مؤثر — المؤثر | وقت الحدث ث | وقت الذروة ث:\nصفعة | 2.0 | 2.1'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التزامن'); var o = out(s);
    b.onclick = function () { var r = L.sfxSyncAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'أوقات الذروة المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('800) فحص الإكمال التلقائي على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الإكمال'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta139drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var inputs = document.querySelectorAll('input');
      for (var i = 0; i < inputs.length && samples.length < 60; i++) {
        var inp = inputs[i];
        if (skip(inp)) continue;
        var type = (inp.getAttribute && inp.getAttribute('type')) || inp.type || '';
        var nameId = (inp.name || '') + ' ' + (inp.id || '');
        var kind = 'other';
        if (type === 'email' || /mail/i.test(nameId)) kind = 'email';
        else if (type === 'tel' || /tel|phone|mobile/i.test(nameId)) kind = 'tel';
        else if (/name/i.test(nameId)) kind = 'name';
        samples.push({ id: inp.id || inp.name || ('input-' + (i + 1)), kind: kind, autocomplete: (inp.getAttribute && inp.getAttribute('autocomplete')) || '' });
      }
      var r = L.liveAutocompleteScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح الإكمال اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('801) مدقق أسماء الملفات (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل اسم ملف:\nscene-01-final.mp4'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الأسماء'); var o = out(s);
    b.onclick = function () { var r = L.filenameAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الأسماء المنظفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta139drawerSec')) return;
    var sec = el('div'); sec.id = 'ta139drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 795–801');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta139drawerSec')) clearInterval(iv); }, 500);
})();
