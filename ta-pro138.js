// ta-pro138-v1 — hourly 2026-12-20 Cairo: items 788-794
// 788 parenthetical audit (quality: مدقق الجمل الاعتراضية),
// 789 font format plan (speed: مخطط صيغ الخطوط),
// 790 broken internal link audit (browsing: مدقق الروابط الداخلية المكسورة),
// 791 gold title timing audit (production: مدقق توقيت العنوان الذهبي),
// 792 final word audit (production: مدقق وضوح الكلمة الأخيرة),
// 793 live list semantics scan (interface: فحص بنية القوائم حي),
// 794 unix timestamp audit (tools: مدقق الطوابع الزمنية).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro138-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 788) الجمل الاعتراضية: قوس طويل أو متداخل بيقطع حبل القراءة
  L.parentheticalAudit = function (text) {
    var src = String(text || '');
    var words = src.match(/[؀-ۿA-Za-z]+/g) || [];
    if (words.length < 20) return { ok: false, notes: ['الصق نص من 20 كلمة على الأقل — المدقق بيقيس الجمل الاعتراضية بين الأقواس'] };
    var depth = 0, nested = 0, start = -1, spansList = [];
    for (var i = 0; i < src.length; i++) {
      var ch = src[i];
      if (ch === '(') {
        if (depth === 0) start = i;
        else nested++;
        depth++;
      } else if (ch === ')') {
        if (depth === 0) continue;
        depth--;
        if (depth === 0 && start >= 0) {
          var inner = src.slice(start + 1, i).trim();
          var wc = (inner.match(/[؀-ۿA-Za-z]+/g) || []).length;
          spansList.push({ text: inner, words: wc });
          start = -1;
        }
      }
    }
    var unclosed = depth > 0;
    var spans = spansList.length;
    var longList = spansList.filter(function (s) { return s.words > 12; });
    var longOnes = longList.length;
    var density = spans / words.length * 100;
    var score = clamp10(10 - Math.min(longOnes * 2, 4) - (nested > 0 ? 3 : 0) - (density > 3 ? 2 : 0) - (unclosed ? 3 : 0));
    var notes = ['كلمات: ' + words.length + ' — اعتراضية: ' + spans + ' — طويلة (فوق 12 كلمة): ' + longOnes + ' — متداخلة: ' + nested + ' — الكثافة: ' + r1(density) + ' لكل 100 كلمة'];
    longList.slice(0, 3).forEach(function (s) { notes.push('🚨 اعتراضية طويلة (' + s.words + ' كلمة): «' + s.text.slice(0, 60) + '» — القارئ بينسى الجملة الأصلية'); });
    if (nested > 0) notes.push('🚨 تداخل: اعتراضية جوه اعتراضية — القارئ بيضيع بين الأقواس');
    if (density > 3) notes.push('⚠️ الاعتراضيات أكتر من 3 لكل 100 كلمة — النص متقطع، قلّل الأقواس');
    if (unclosed) notes.push('🚨 قوس مفتوح من غير إغلاق — النص ناقص قوس');
    if (score >= 9) notes.push('✅ الاعتراضيات خفيفة — الأقواس مش معطّلة القراءة');
    notes.push('🔧 إصلاحات الاعتراضيات اتنسخت');
    var planLines = [];
    longList.forEach(function (s) { planLines.push('اعتراضية طويلة (' + s.words + ' كلمة): «' + s.text + '» — اختصرها أو طلعها جملة مستقلة'); });
    if (nested > 0) planLines.push('شيل التداخل: اعتراضية جوه اعتراضية');
    if (unclosed) planLines.push('اقفل القوس المفتوح');
    var planText = planLines.length ? planLines.join('\n') : 'الاعتراضيات خفيفة';
    return { ok: true, score: score, words: words.length, spans: spans, longOnes: longOnes, nested: nested, unclosed: unclosed, planText: planText, notes: notes };
  };

  // 789) صيغ الخطوط: خط ttf أو eot بيحمّل أضعاف وزن woff2 على الفاضي
  L.fontFormatPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل خط — الخط | الصيغة | الحجم KB: Cairo | ttf | 200'] };
    var fonts = [], unknown = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var fmt = p[1].toLowerCase().replace(/^\./, '').trim();
      var size = num(p[2]);
      if (!fmt || size === null || size < 0) return;
      var dead = fmt === 'eot';
      var saving;
      if (fmt === 'woff2') saving = 0;
      else if (dead) saving = size;
      else if (fmt === 'ttf' || fmt === 'otf') saving = size * 0.55;
      else if (fmt === 'woff') saving = size * 0.30;
      else { saving = size * 0.30; unknown++; }
      fonts.push({ name: p[0], fmt: fmt, size: size, dead: dead, legacy: fmt !== 'woff2', saving: saving });
    });
    if (!fonts.length) return { ok: false, notes: ['محتاج خط مفهوم على الأقل — Cairo | ttf | 200'] };
    var legacyList = fonts.filter(function (f) { return f.legacy; });
    var legacy = legacyList.length;
    var dead = fonts.filter(function (f) { return f.dead; }).length;
    var totalSaving = r1(fonts.reduce(function (a, f) { return a + f.saving; }, 0));
    var score = clamp10(10 - Math.min(dead * 3 + (legacy - dead) * 2, 6) - (totalSaving > 100 ? 1 : 0));
    var notes = ['خطوط: ' + fonts.length + ' — قديمة (غير woff2): ' + legacy + ' — ميتة eot: ' + dead + ' — التوفير المتوقع: ' + totalSaving + ' KB'];
    legacyList.slice(0, 4).forEach(function (f) { notes.push('🚨 خط «' + f.name + '» بصيغة ' + f.fmt + ' (' + r1(f.size) + ' KB) — التحويل لـ woff2 بيوفّر ' + r1(f.saving) + ' KB'); });
    if (unknown) notes.push('⚠️ صيغ غير معروفة: ' + unknown + ' — اتحسبت قديمة بتوفير 30%، راجع أسماء الصيغ');
    if (totalSaving > 100) notes.push('⚠️ التوفير فوق 100 KB — التحويل لـ woff2 بيفرق في سرعة التحميل');
    if (score >= 9) notes.push('✅ كل الخطوط woff2 — أخف صيغة متاحة');
    notes.push('🔧 قواعد font-face المقترحة اتنسخت');
    var planText = legacyList.length ? legacyList.map(function (f) {
      var base = f.name.replace(/\.[^.]+$/, '');
      return '@font-face{font-family:"' + base + '";src:url("' + base + '.woff2") format("woff2");font-display:swap}';
    }).join('\n') : 'كل الخطوط woff2 — مفيش تحويل مطلوب';
    return { ok: true, score: score, fonts: fonts.length, legacy: legacy, dead: dead, totalSaving: totalSaving, planText: planText, notes: notes };
  };

  // 790) الروابط الداخلية المكسورة: رابط ميت بيضيّع الزائر ومحرك البحث
  L.brokenInternalLinkAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل رابط — الرابط | الحالة: /old-page | مكسور'] };
    var total = 0, brokenList = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var st = digits(p[1]);
      if (/مفقود|مكسور|404/.test(st)) { total++; brokenList.push(p[0]); }
      else if (/موجود|سليم|200/.test(st)) total++;
    });
    if (!total) return { ok: false, notes: ['محتاج رابط بحالة مفهومة على الأقل — /old-page | مكسور أو /about | موجود'] };
    var broken = brokenList.length;
    var brokenRatio = r1(broken / total * 100);
    var score = clamp10(10 - Math.min(broken * 2, 6) - (brokenRatio > 30 ? 2 : 0));
    var notes = ['روابط مفحوصة: ' + total + ' — روابط مكسورة: ' + broken + ' (' + brokenRatio + '%)'];
    brokenList.slice(0, 4).forEach(function (u) { notes.push('🚨 رابط مكسور: ' + u + ' — الزائر بيصطدم بصفحة ميتة'); });
    if (brokenRatio > 30) notes.push('⚠️ أكتر من 30% من الروابط مكسورة — الموقع محتاج مراجعة روابط شاملة');
    if (score >= 9) notes.push('✅ كل الروابط الداخلية سليمة');
    notes.push('🔧 قائمة إصلاح الروابط اتنسخت');
    var planText = brokenList.length ? brokenList.map(function (u) { return 'رابط مكسور: ' + u + ' — اعمل تحويل 301 لصفحة قريبة أو صلح الرابط'; }).join('\n') : 'كل الروابط الداخلية سليمة';
    return { ok: true, score: score, total: total, broken: broken, brokenRatio: brokenRatio, planText: planText, notes: notes };
  };

  // 791) توقيت العنوان الذهبي: عنوان بيظهر متأخر أو بيختفي بسرعة بيضيع من المشاهد
  L.goldTitleTimingAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر التوقيت — العنوان | الظهور ث | الاختفاء ث | مدة الشورت ث: بطاطس | 0.3 | 3.3 | 60'] };
    var rec = null;
    for (var i = 0; i < ls.length && !rec; i++) {
      var p = ls[i].split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) continue;
      var appear = num(p[1]), disappear = num(p[2]), total = num(p[3]);
      if (appear === null || disappear === null || total === null) continue;
      if (appear < 0 || disappear <= appear || total <= 0) continue;
      rec = { name: p[0], appear: appear, disappear: disappear, total: total };
    }
    if (!rec) return { ok: false, notes: ['محتاج سطر توقيت مفهوم — بطاطس | 0.3 | 3.3 | 60 (الاختفاء بعد الظهور ومدة الشورت أكبر من صفر)'] };
    var duration = r1(rec.disappear - rec.appear);
    var late = rec.appear > 1;
    var shortDur = duration < 2.5;
    var longDur = duration > 10;
    var overflow = rec.disappear > rec.total;
    var penalty = (late ? 2 : 0) + (shortDur ? 2 : 0) + (longDur ? 2 : 0) + (overflow ? 3 : 0);
    var score = clamp10(10 - penalty);
    var notes = ['العنوان «' + rec.name + '»: يظهر عند ' + r1(rec.appear) + ' ث ويختفي عند ' + r1(rec.disappear) + ' ث — المدة: ' + duration + ' ث — مدة الشورت: ' + r1(rec.total) + ' ث'];
    if (late) notes.push('🚨 العنوان بيظهر متأخر عند ' + r1(rec.appear) + ' ث — لازم يظهر في أول ثانية عشان يشد المشاهد');
    if (shortDur) notes.push('🚨 العنوان بيختفي بسرعة (المدة ' + duration + ' ث) — المشاهد ما بيلحقش يقراه');
    if (longDur) notes.push('🚨 العنوان قاعد طويل (المدة ' + duration + ' ث) — بيغطي المشهد وبيزحم الشاشة');
    if (overflow) notes.push('🚨 العنوان بيختفي عند ' + r1(rec.disappear) + ' ث بعد نهاية الشورت (' + r1(rec.total) + ' ث) — التوقيت بره الفيديو');
    if (score >= 9) notes.push('✅ توقيت العنوان الذهبي سليم');
    notes.push('🔧 التوقيت المصحح اتنسخ');
    var planText = penalty ? rec.name + ': يظهر عند 0.3 ث ويختفي عند 3.3 ث' : 'توقيت العنوان الذهبي سليم';
    return { ok: true, score: score, appear: rec.appear, disappear: rec.disappear, duration: duration, late: late, short: shortDur, long: longDur, overflow: overflow, planText: planText, notes: notes };
  };

  // 792) وضوح الكلمة الأخيرة: نهاية الجملة لو مبلوعة أو صارخة بتكسر المعنى
  L.finalWordAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل سطر صوتي — السطر | مستوى آخر كلمة dB | مستوى السطر dB: سطر 1 | -18 | -16'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var finalDb = num(p[1]), lineDb = num(p[2]);
      if (finalDb === null || lineDb === null) return;
      rows.push({ name: p[0], finalDb: finalDb, lineDb: lineDb, swallowed: (lineDb - finalDb) > 6, shoutEnd: (finalDb - lineDb) > 3 });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج سطر صوتي مفهوم على الأقل — سطر 1 | -18 | -16'] };
    var swallowedList = rows.filter(function (r) { return r.swallowed; });
    var shoutList = rows.filter(function (r) { return r.shoutEnd; });
    var score = clamp10(10 - Math.min(swallowedList.length * 2, 6) - Math.min(shoutList.length * 1, 3));
    var notes = ['سطور صوتية: ' + rows.length + ' — كلمات أخيرة مبلوعة: ' + swallowedList.length + ' — نهايات صارخة: ' + shoutList.length];
    swallowedList.slice(0, 3).forEach(function (r) { notes.push('🚨 آخر كلمة في «' + r.name + '» مبلوعة (' + r1(r.finalDb) + ' مقابل ' + r1(r.lineDb) + ' dB) — نهاية الجملة بتضيع'); });
    shoutList.slice(0, 3).forEach(function (r) { notes.push('🚨 آخر كلمة في «' + r.name + '» صارخة (' + r1(r.finalDb) + ' مقابل ' + r1(r.lineDb) + ' dB) — النهاية بتنط في ودن المشاهد'); });
    if (score >= 9) notes.push('✅ نهايات الجمل واضحة — آخر كلمة في مستوى سطرها');
    notes.push('🔧 المستويات المقترحة اتنسخت');
    var planLines = [];
    swallowedList.forEach(function (r) { planLines.push(r.name + ': ارفع الكلمة الأخيرة لـ ' + r1(r.lineDb - 2) + ' dB'); });
    shoutList.forEach(function (r) { planLines.push(r.name + ': اخفض الكلمة الأخيرة لـ ' + r1(r.lineDb - 2) + ' dB'); });
    var planText = planLines.length ? planLines.join('\n') : 'نهايات الجمل واضحة';
    return { ok: true, score: score, lines: rows.length, swallowed: swallowedList.length, shoutEnd: shoutList.length, planText: planText, notes: notes };
  };

  // 793) بنية القوائم: قائمة شكلية بـ div بتضيع على قارئ الشاشة
  L.liveListSemanticsScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على قوائم الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش قوائم في الصفحة دي'] };
    var bad = samples.filter(function (s) { return s.looksLikeList && s.tag !== 'UL' && s.tag !== 'OL' && s.role !== 'list'; });
    var score = clamp10(10 - Math.min(bad.length * 2, 6));
    var problems = bad.map(function (s) { return s.id + ': قائمة شكلية — حوّلها ul/li أو ضيف role="list"'; });
    var notes = ['عناصر قائمة: ' + samples.length + ' — قوائم شكلية: ' + bad.length];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ القوائم دلالية سليمة — قارئ الشاشة بيفهمها قوائم');
    notes.push('🔧 قائمة إصلاح القوائم اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'القوائم دلالية سليمة';
    return { ok: true, score: score, total: samples.length, issues: bad.length, planText: planText, notes: notes };
  };

  // 794) الطوابع الزمنية: رقم يونيكس غلط بيبوّظ أي حساب وقت
  L.unixTimestampAudit = function (text) {
    var src = digits(String(text || ''));
    var tokens = src.split(/[\s,;]+/).map(function (x) { return x.replace(/^["'<(\[\{«]+/, '').replace(/["'>)\]\}».,:!?]+$/, ''); }).filter(Boolean);
    var candidates = tokens.filter(function (tk) { return /^-?\d+(\.\d+)?$/.test(tk); });
    if (!candidates.length) return { ok: false, notes: ['الصق الطوابع الزمنية — المدقق بيدوّر على أرقام يونيكس بالثواني أو المللي ثانية'] };
    var MIN = 978307200, MAX = 4102444800;
    var invalid = 0, millis = 0, dupes = 0, seen = {}, validList = [];
    candidates.forEach(function (tk) {
      var v = parseFloat(tk), sec = null;
      if (v >= MIN && v <= MAX) sec = Math.floor(v);
      else if (v / 1000 >= MIN && v / 1000 <= MAX) { sec = Math.floor(v / 1000); millis++; }
      else { invalid++; return; }
      if (seen[sec]) dupes++;
      else { seen[sec] = true; validList.push(sec); }
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(dupes, 2));
    var notes = ['طوابع: ' + candidates.length + ' — بالمللي ثانية: ' + millis + ' — طوابع غير صالحة: ' + invalid + ' — مكررة: ' + dupes + ' — صالحة فريدة: ' + validList.length];
    if (invalid) notes.push('🚨 طوابع غير صالحة بره نطاق 2001–2100 — راجع الوحدة (ثواني ولا مللي ثانية)');
    if (dupes) notes.push('⚠️ طوابع مكررة — نفس اللحظة اتسجلت أكتر من مرة');
    if (millis) notes.push('⚠️ طوابع بالمللي ثانية اتحوّلت لثواني في النتائج');
    if (score >= 9) notes.push('✅ الطوابع الزمنية صالحة');
    notes.push('🔧 الطوابع المحوّلة اتنسخت');
    var planText = validList.length ? validList.map(function (sec) { return sec + ' = ' + new Date(sec * 1000).toISOString(); }).join('\n') : 'مفيش طابع صالح — كل الأرقام بره نطاق 2001–2100';
    return { ok: true, score: score, total: candidates.length, invalid: invalid, dupes: dupes, millis: millis, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta138panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 788–794'); h.style.flex = '1';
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

  tool('788) مدقق الجمل الاعتراضية (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nذهب الولد (في الصباح) إلى السوق واشترى الخبز ثم عاد إلى البيت قبل الظهر وتناول الفطور مع أسرته بهدوء تام.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الاعتراضيات'); var o = out(s);
    b.onclick = function () { var r = L.parentheticalAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'إصلاحات الاعتراضيات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('789) مخطط صيغ الخطوط (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل خط — الخط | الصيغة | الحجم KB:\nCairo | ttf | 200\nOld | eot | 100'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط الخطوط'); var o = out(s);
    b.onclick = function () { var r = L.fontFormatPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قواعد font-face اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('790) مدقق الروابط الداخلية المكسورة (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رابط — الرابط | الحالة:\n/old-page | مكسور\n/about | موجود'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الروابط'); var o = out(s);
    b.onclick = function () { var r = L.brokenInternalLinkAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة إصلاح الروابط اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('791) مدقق توقيت العنوان الذهبي (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر التوقيت — العنوان | الظهور ث | الاختفاء ث | مدة الشورت ث:\nبطاطس | 0.3 | 3.3 | 60'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التوقيت'); var o = out(s);
    b.onclick = function () { var r = L.goldTitleTimingAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'التوقيت المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('792) مدقق وضوح الكلمة الأخيرة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل سطر صوتي — السطر | آخر كلمة dB | السطر dB:\nسطر 1 | -18 | -16\nسطر 2 | -23 | -16'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق النهايات'); var o = out(s);
    b.onclick = function () { var r = L.finalWordAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المستويات المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('793) فحص بنية القوائم على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص القوائم'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta138drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var els = document.querySelectorAll('div,section,ul,ol');
      for (var i = 0; i < els.length && samples.length < 60; i++) {
        var e = els[i];
        if (skip(e)) continue;
        var tag = e.tagName || '';
        var looks = false;
        if (tag === 'UL' || tag === 'OL') looks = true;
        else {
          var counts = {}, kids = e.children || [];
          for (var j = 0; j < kids.length; j++) counts[kids[j].tagName] = (counts[kids[j].tagName] || 0) + 1;
          for (var k in counts) if (counts[k] >= 3) looks = true;
          if (!looks) continue;
        }
        samples.push({ id: e.id || (tag + '-' + (i + 1)), tag: tag, role: (e.getAttribute && e.getAttribute('role')) || '', looksLikeList: looks });
      }
      var r = L.liveListSemanticsScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح القوائم اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('794) مدقق الطوابع الزمنية (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق الطوابع الزمنية:\n1700000000\n1700000000000'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الطوابع'); var o = out(s);
    b.onclick = function () { var r = L.unixTimestampAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الطوابع المحوّلة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta138drawerSec')) return;
    var sec = el('div'); sec.id = 'ta138drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 788–794');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta138drawerSec')) clearInterval(iv); }, 500);
})();
