// ta-pro122-v1 — hourly 2026-12-19 Cairo: items 676-682
// 676 foreign words audit (quality: مدقق الكلمات الأجنبية في النص العربي),
// 677 unused CSS plan (speed: مخطط حذف CSS غير المستخدم),
// 678 viewport audit (browsing: مدقق وسم العرض للموبايل),
// 679 camera speed audit (production: مدقق سرعة حركة الكاميرا),
// 680 scene color balance audit (production: مدقق توازن ألوان المشاهد),
// 681 live placeholder label scan (interface: فحص تسميات الحقول حي),
// 682 SKU audit (tools: مدقق أكواد المنتجات).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro122-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 676) الكلمات الأجنبية: مصطلح لاتيني بيتكرر بلا تعريب بيقطع قراءة النص العربي
  L.foreignWordsAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق النص العربي — المدقق بيقيس الكلمات اللاتينية والمصطلحات المتكررة'] };
    var words = src.split(/\s+/).map(function (w) { return w.replace(/[.,!?؟،؛:«»"()\[\]{}]/g, ''); }).filter(Boolean);
    if (!words.length) return { ok: false, notes: ['مفيش كلمات مفهومة في النص'] };
    var latinWords = words.filter(function (w) { return /[A-Za-z]/.test(w); });
    var totalWords = words.length;
    var ratio = latinWords.length / totalWords;
    var counts = {};
    latinWords.forEach(function (w) {
      var key = w.replace(/[^A-Za-z]/g, '').toLowerCase();
      if (key) counts[key] = (counts[key] || 0) + 1;
    });
    var repeatedTerms = Object.keys(counts).filter(function (k) { return counts[k] >= 3; })
      .sort(function (a, b) { return counts[b] - counts[a]; })
      .map(function (k) { return { term: k, count: counts[k] }; });
    var repeated = repeatedTerms.length;
    var ratioPenalty = totalWords < 20 ? 0 : (ratio > 0.15 ? 3 : ratio > 0.08 ? 1 : 0);
    var score = clamp10(10 - ratioPenalty - Math.min(repeated, 3));
    var notes = ['كلمات: ' + totalWords + ' — كلمات لاتينية: ' + latinWords.length + ' (' + Math.round(ratio * 100) + '%) — مصطلحات متكررة 3+: ' + repeated];
    if (totalWords >= 20 && ratio > 0.15) notes.push('🚨 النص مخلوط — اللاتيني فوق 15% من الكلمات');
    else if (totalWords >= 20 && ratio > 0.08) notes.push('⚠️ اللاتيني فوق 8% — راجع إن كان لازم');
    repeatedTerms.slice(0, 6).forEach(function (r) { notes.push('⚠️ مصطلح «' + r.term + '» بيتكرر ' + r.count + ' مرات — عرّبه أو اشرحه أول مرة'); });
    if (score >= 9) notes.push('✅ النص عربي متوازن — اللاتيني في حدوده');
    notes.push('🔧 قائمة المصطلحات المتكررة اتنسخت');
    var planText = repeatedTerms.length ? repeatedTerms.map(function (r) { return r.term + ': ' + r.count + ' مرات — عرّبها أو اشرحها'; }).join('\n') : 'مفيش مصطلح لاتيني متكرر 3 مرات أو أكتر';
    return { ok: true, score: score, totalWords: totalWords, latinWords: latinWords.length, ratio: r1(ratio * 100) / 100, repeated: repeated, repeatedTerms: repeatedTerms, planText: planText, notes: notes };
  };

  // 677) CSS غير المستخدم: ملف كبير مستخدم ربعه بيبطّأ كل زيارة على الفاضي
  L.unusedCssPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل ملف CSS — الاسم | الحجم KB | نسبة الاستخدام %: main.css | 120 | 25'] };
    var files = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var size = num(p[1]), usage = num(p[2]);
      if (size === null || usage === null || size < 0 || usage < 0 || usage > 100) return;
      var saving = usage < 50 ? r1(size * (1 - usage / 100)) : 0;
      files.push({ name: p[0], size: size, usage: usage, saving: saving, severe: size > 100 && usage < 30, lowUse: usage < 50 });
    });
    if (!files.length) return { ok: false, notes: ['محتاج ملف CSS مفهوم على الأقل — main.css | 120 | 25'] };
    var severe = files.filter(function (f) { return f.severe; }).length;
    var lowUse = files.filter(function (f) { return f.lowUse; }).length;
    var totalSaving = r1(files.reduce(function (a, f) { return a + f.saving; }, 0));
    var score = clamp10(10 - Math.min(severe * 3, 6) - Math.min(lowUse, 3));
    var notes = ['ملفات CSS: ' + files.length + ' — شديدة الهدر (فوق 100KB واستخدام تحت 30%): ' + severe + ' — استخدام تحت 50%: ' + lowUse + ' — توفير ممكن: ' + totalSaving + ' KB'];
    files.filter(function (f) { return f.severe; }).slice(0, 4).forEach(function (f) { notes.push('🚨 ' + f.name + ': ' + f.size + ' KB مستخدم ' + f.usage + '% بس — توفير ' + f.saving + ' KB'); });
    files.filter(function (f) { return f.lowUse && !f.severe; }).slice(0, 4).forEach(function (f) { notes.push('⚠️ ' + f.name + ': استخدام ' + f.usage + '% — توفير ' + f.saving + ' KB'); });
    if (score >= 9) notes.push('✅ CSS خفيف — الاستخدام عالي والتوفير صغير');
    notes.push('🔧 خطة الحذف اتنسخت');
    var planParts = files.filter(function (f) { return f.lowUse; }).map(function (f) { return f.name + ': احذف غير المستخدم ووفّر ' + f.saving + ' KB (حجم ' + f.size + ' KB، استخدام ' + f.usage + '%)'; });
    if (planParts.length) planParts.push('إجمالي التوفير: ' + totalSaving + ' KB');
    var planText = planParts.length ? planParts.join('\n') : 'مفيش هدر يستاهل الحذف — كل الملفات استخدامها 50% أو أكتر';
    return { ok: true, score: score, files: files.length, severe: severe, lowUse: lowUse, totalSaving: totalSaving, planText: planText, notes: notes };
  };

  // 678) وسم العرض: صفحة بلا viewport بتتصغّر على الموبايل، ومنع التكبير بيقفل الوصول
  L.viewportAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML الصفحة — المدقق بيقيس وسم meta viewport'] };
    var corrected = '<meta name="viewport" content="width=device-width, initial-scale=1">';
    var tag = src.match(/<meta[^>]*name\s*=\s*["']viewport["'][^>]*>/i);
    if (!tag) {
      return { ok: true, score: 5, hasViewport: false, noWidth: true, noZoom: false, noScale: true, planText: corrected, notes: ['viewport: غايب خالص', '🚨 الموبايل هيصغّر الصفحة كلها — النص هيبقى صغير ومحتاج تكبير يدوي', '🔧 الوسم المصحح اتنسخ'] };
    }
    var contentMatch = tag[0].match(/content\s*=\s*["']([^"']*)["']/i);
    var content = contentMatch ? contentMatch[1] : '';
    var noWidth = !/width\s*=\s*device-width/i.test(content);
    var maxScaleMatch = content.match(/maximum-scale\s*=\s*([\d.]+)/i);
    var maxScale = maxScaleMatch ? parseFloat(maxScaleMatch[1]) : null;
    var noZoom = /user-scalable\s*=\s*(no|0)\b/i.test(content) || (maxScale !== null && maxScale < 2);
    var noScale = !/initial-scale/i.test(content);
    var score = clamp10(10 - (noWidth ? 3 : 0) - (noZoom ? 3 : 0) - (noScale ? 1 : 0));
    var notes = ['viewport: موجود — width=device-width: ' + (noWidth ? 'لا' : 'أيوه') + ' — التكبير ممنوع: ' + (noZoom ? 'أيوه' : 'لا') + ' — initial-scale: ' + (noScale ? 'غايب' : 'موجود')];
    if (noWidth) notes.push('🚨 مفيش width=device-width — الموبايل مش هيعرض بعرضه الحقيقي');
    if (noZoom) notes.push('🚨 التكبير ممنوع (user-scalable=no أو maximum-scale تحت 2) — خطأ وصول لضعاف البصر');
    if (noScale) notes.push('⚠️ initial-scale غايب — المتصفح هيخمّن مستوى البداية');
    if (score >= 9) notes.push('✅ viewport سليم — عرض موبايل حقيقي وتكبير مسموح');
    notes.push('🔧 الوسم المصحح اتنسخ');
    return { ok: true, score: score, hasViewport: true, noWidth: noWidth, noZoom: noZoom, noScale: noScale, planText: corrected, notes: notes };
  };

  // 679) سرعة الكاميرا: بان أسرع من 30 درجة في الثانية بيعمل دوخة للمشاهد
  L.cameraSpeedAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل حركة — المشهد | بان/زوم/دولي | المسافة أو الزاوية | المدة ث: 1 | بان | 90 | 2'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) return;
      var type = /بان|pan/i.test(p[1]) ? 'بان' : /زوم|zoom/i.test(p[1]) ? 'زوم' : /دولي|دوللي|dolly/i.test(p[1]) ? 'دولي' : null;
      var value = num(p[2]), duration = num(p[3]);
      if (!type || value === null || duration === null || value <= 0 || duration <= 0) return;
      var limit = type === 'بان' ? 30 : type === 'زوم' ? 0.5 : 2;
      var rate = value / duration;
      var tooFast = rate > limit;
      var fast = !tooFast && rate > limit / 2;
      var needed = Math.ceil((value / limit) * 10) / 10;
      rows.push({ scene: p[0], type: type, value: value, duration: duration, rate: r1(rate * 10) / 10, limit: limit, tooFast: tooFast, fast: fast, needed: needed });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج حركة كاميرا مفهومة على الأقل — 1 | بان | 90 | 2'] };
    var tooFast = rows.filter(function (r) { return r.tooFast; });
    var fast = rows.filter(function (r) { return r.fast; });
    var score = clamp10(10 - Math.min(tooFast.length * 3, 6) - Math.min(fast.length, 3));
    var notes = ['حركات: ' + rows.length + ' — أسرع من الحد الآمن: ' + tooFast.length + ' — سريعة (فوق نص الحد): ' + fast.length];
    tooFast.slice(0, 4).forEach(function (r) { notes.push('🚨 مشهد ' + r.scene + ' (' + r.type + '): المعدل ' + r.rate + ' فوق الحد ' + r.limit + ' — دوخة أو قفزة'); });
    fast.slice(0, 4).forEach(function (r) { notes.push('⚠️ مشهد ' + r.scene + ' (' + r.type + '): سريع عند ' + r.rate + ' — قرّب من الحد ' + r.limit); });
    if (score >= 9) notes.push('✅ سرعات الكاميرا آمنة — الحركة سلسة بلا دوخة');
    notes.push('🔧 المدد المصححة اتنسخت');
    var planParts = tooFast.map(function (r) { return 'مشهد ' + r.scene + ' (' + r.type + '): المدة ' + r.needed + ' ثانية بدل ' + r.duration + ' — للحد الآمن ' + r.limit; });
    fast.forEach(function (r) { planParts.push('مشهد ' + r.scene + ' (' + r.type + '): سريع — فكّر في مدة أطول من ' + r.duration + ' ثانية'); });
    var planText = planParts.length ? planParts.join('\n') : 'السرعات آمنة — مفيش مدد محتاجة تصحيح';
    return { ok: true, score: score, scenes: rows.length, tooFast: tooFast.length, fast: fast.length, planText: planText, notes: notes };
  };

  // 680) توازن الألوان: تتابع طويل بنفس الحرارة بيخلي الفيديو رتيب لونيًا
  L.sceneColorBalanceAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | دافئ/بارد: 1 | دافئ'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var tone = /دافئ|دافء|warm/i.test(p[1]) ? 'دافئ' : /بارد|cold|cool/i.test(p[1]) ? 'بارد' : null;
      if (!tone) return;
      scenes.push({ name: p[0], tone: tone });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — 1 | دافئ'] };
    var warm = scenes.filter(function (s) { return s.tone === 'دافئ'; }).length;
    var cold = scenes.length - warm;
    var singleTone = scenes.length >= 2 && (warm === 0 || cold === 0);
    var dominant = Math.max(warm, cold) / scenes.length;
    var runs = [], runStart = 0;
    for (var i = 1; i <= scenes.length; i++) {
      if (i === scenes.length || scenes[i].tone !== scenes[runStart].tone) {
        runs.push({ tone: scenes[runStart].tone, start: runStart, end: i - 1, length: i - runStart });
        runStart = i;
      }
    }
    var longRuns = runs.filter(function (r) { return r.length >= 4; });
    var longRun = longRuns.length > 0;
    var score = clamp10(10 - (singleTone ? 3 : 0) - (longRun ? 2 : 0) - (dominant > 0.8 && scenes.length >= 5 ? 2 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — دافئ: ' + warm + ' — بارد: ' + cold + ' — هيمنة: ' + Math.round(dominant * 100) + '% — تتابع 4+: ' + (longRun ? 'أيوه' : 'لا') + ' — لون واحد: ' + (singleTone ? 'أيوه' : 'لا')];
    if (singleTone) notes.push('🚨 كل المشاهد لون واحد — رتابة لونية');
    longRuns.forEach(function (r) { notes.push('⚠️ تتابع ' + r.tone + ' طوله ' + r.length + ' من مشهد ' + scenes[r.start].name + ' لمشهد ' + scenes[r.end].name); });
    if (dominant > 0.8 && scenes.length >= 5) notes.push('⚠️ حرارة واحدة مهيمنة فوق 80% — التوازن ضعيف');
    if (score >= 9) notes.push('✅ التوازن اللوني سليم — الحرارة متنوعة بلا تتابعات طويلة');
    notes.push('🔧 خطة كسر التتابعات اتنسخت');
    var planParts = longRuns.map(function (r) {
      var mid = r.start + Math.floor(r.length / 2);
      var other = r.tone === 'دافئ' ? 'بارد' : 'دافئ';
      return 'مشهد ' + scenes[mid].name + ': بدّل حرارته من ' + r.tone + ' إلى ' + other + ' — يكسر تتابع ' + r.length + ' مشاهد';
    });
    if (!planParts.length && singleTone) {
      var midScene = scenes[Math.floor(scenes.length / 2)];
      planParts.push('مشهد ' + midScene.name + ': بدّل حرارته إلى ' + (midScene.tone === 'دافئ' ? 'بارد' : 'دافئ') + ' — يكسر اللون الواحد');
    }
    var planText = planParts.length ? planParts.join('\n') : 'التوازن سليم — مفيش تتابع طويل محتاج كسر';
    return { ok: true, score: score, scenes: scenes.length, warm: warm, cold: cold, singleTone: singleTone, longRun: longRun, dominant: r1(dominant * 100) / 100, planText: planText, notes: notes };
  };

  // 681) تسميات الحقول: placeholder لوحده بيختفي أول ما تكتب، فالحقل بيبقى بلا اسم
  L.livePlaceholderLabelScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على حقول الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش حقول إدخال في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var problems = [], noName = 0, placeholderOnly = 0;
    samples.forEach(function (s) {
      var hasName = !!s.hasLabel || !!s.ariaLabel;
      if (!hasName && s.hasPlaceholder) { placeholderOnly++; problems.push(s.id + ': يعتمد على placeholder بس بلا label — الاسم بيختفي عند الكتابة'); }
      else if (!hasName) { noName++; problems.push(s.id + ': بلا أي تسمية خالص — لا label ولا placeholder ولا aria-label'); }
    });
    var score = clamp10(10 - Math.min(noName * 3, 6) - Math.min(placeholderOnly * 2, 4));
    var notes = ['حقول: ' + samples.length + ' — بلا أي تسمية: ' + noName + ' — placeholder بس: ' + placeholderOnly];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ كل الحقول مسماة — الاسم ثابت حتى بعد الكتابة');
    notes.push('🔧 قائمة إصلاح التسميات اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'كل الحقول لها label أو aria-label — مفيش إصلاح مطلوب';
    return { ok: true, score: score, total: samples.length, noName: noName, placeholderOnly: placeholderOnly, planText: planText, notes: notes };
  };

  // 682) أكواد SKU: مسافة أو رمز غريب بيكسر البحث والمطابقة في المخزون
  L.skuAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل كود SKU — مثال: ABC-1234'] };
    var invalid = 0, dupes = 0, bad = [], seen = {}, unified = [];
    var hasLower = false, hasUpper = false;
    ls.forEach(function (tk) {
      if (/[a-z]/.test(tk)) hasLower = true;
      if (/[A-Z]/.test(tk)) hasUpper = true;
      var valid = /^[A-Za-z0-9-]+$/.test(tk) && tk.length >= 4 && tk.length <= 20;
      if (!valid) { invalid++; bad.push('«' + tk + '»: صيغة غلط — حروف وأرقام وشرطات بس، 4–20 حرفًا'); }
      var key = tk.toUpperCase();
      if (seen[key]) { dupes++; bad.push('«' + tk + '»: مكرر'); }
      seen[key] = true;
      var uni = tk.toUpperCase().replace(/\s+/g, '-').replace(/[^A-Z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
      unified.push(tk + ' → ' + uni);
    });
    var mixedCase = hasLower && hasUpper;
    var validCount = ls.length - invalid;
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(dupes * 2, 4) - (mixedCase ? 1 : 0));
    var notes = ['أكواد: ' + ls.length + ' — صالحة: ' + validCount + ' — غير صالحة: ' + invalid + ' — مكررة: ' + dupes + ' — حروف مخلوطة الحالة: ' + (mixedCase ? 'أيوه' : 'لا')];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (mixedCase) notes.push('⚠️ حروف صغيرة مخلوطة بكبيرة — وحّد الحالة');
    if (score >= 9) notes.push('✅ الأكواد سليمة — صيغة موحدة بلا تكرار');
    notes.push('🔧 النسخ الموحدة اتنسخت');
    var planText = unified.join('\n');
    return { ok: true, score: score, total: ls.length, valid: validCount, invalid: invalid, dupes: dupes, mixedCase: mixedCase, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta122panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 676–682'); h.style.flex = '1';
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

  tool('676) مدقق الكلمات الأجنبية في النص العربي (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص العربي:\nشاهد الفيديو على channel القناة واعمل upload للجديد'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الكلمات الأجنبية'); var o = out(s);
    b.onclick = function () { var r = L.foreignWordsAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة المصطلحات المتكررة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('677) مخطط حذف CSS غير المستخدم (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ملف — الاسم | الحجم KB | الاستخدام %:\nmain.css | 200 | 20'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب هدر CSS'); var o = out(s);
    b.onclick = function () { var r = L.unusedCssPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الحذف اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('678) مدقق وسم العرض للموبايل (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق HTML الصفحة:\n<meta name="viewport" content="width=device-width, initial-scale=1">'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق viewport'); var o = out(s);
    b.onclick = function () { var r = L.viewportAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الوسم المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('679) مدقق سرعة حركة الكاميرا (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل حركة — المشهد | النوع | المسافة أو الزاوية | المدة:\n1 | بان | 90 | 2'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق سرعة الكاميرا'); var o = out(s);
    b.onclick = function () { var r = L.cameraSpeedAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المدد المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('680) مدقق توازن ألوان المشاهد (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | دافئ/بارد:\n1 | دافئ\n2 | بارد'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق توازن الألوان'); var o = out(s);
    b.onclick = function () { var r = L.sceneColorBalanceAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة كسر التتابعات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('681) فحص تسميات الحقول على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص التسميات'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta122drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var labels = document.querySelectorAll('label');
      var fields = document.querySelectorAll('input, textarea, select');
      for (var i = 0; i < fields.length && samples.length < 60; i++) {
        var f = fields[i];
        if (skip(f)) continue;
        var type = (f.getAttribute('type') || '').toLowerCase();
        if (type === 'hidden' || type === 'submit' || type === 'button' || type === 'reset' || type === 'image') continue;
        var hasLabel = false;
        if (f.id) { for (var j = 0; j < labels.length; j++) { if (labels[j].htmlFor === f.id) { hasLabel = true; break; } } }
        if (!hasLabel && f.closest && f.closest('label')) hasLabel = true;
        var ariaLabel = f.getAttribute('aria-label') || f.getAttribute('aria-labelledby') || '';
        samples.push({ id: f.id || f.getAttribute('name') || ('field-' + (i + 1)), hasLabel: hasLabel, hasPlaceholder: !!f.getAttribute('placeholder'), ariaLabel: ariaLabel });
      }
      var r = L.livePlaceholderLabelScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح التسميات اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('682) مدقق أكواد المنتجات SKU (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل كود SKU:\nABC-1234\nDEF-5678'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق أكواد SKU'); var o = out(s);
    b.onclick = function () { var r = L.skuAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'النسخ الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta122drawerSec')) return;
    var sec = el('div'); sec.id = 'ta122drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 676–682');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta122drawerSec')) clearInterval(iv); }, 500);
})();
