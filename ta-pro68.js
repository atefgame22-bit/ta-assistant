// ta-pro68-v1 — hourly 2026-12-16 23:26 Cairo: items 319-325
// 319 confidence calibration (quality: معايرة ثقة الرد),
// 320 repeat-query cache saver (speed: توفير تكرار الاستعلام),
// 321 source freshness checker (browsing: حداثة المصدر),
// 322 caption CPS checker (production: سرعة قراءة الترجمة CPS),
// 323 touch-target audit (interface: أهداف اللمس على الجهاز),
// 324 first-3-seconds density (production: كثافة أول ٣ ثوانٍ),
// 325 mobile answer-length fit (quality/interface: طول الرد على الموبايل).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro68-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function normAr(s) {
    return digits(String(s || '')).trim().replace(/\s+/g, ' ')
      .replace(/[ً-ٰٟ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[.,،!?؟:؛"«»()\-–—\[\]]/g, '').toLowerCase();
  }
  function words(s) { return normAr(s).split(' ').filter(Boolean); }
  function lines(s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 319) معايرة الثقة: رد واثق زيادة عن دليله ولا متردد على الفاضي؟
  // يقارن عبارات اليقين بعبارات التردد وعدد المصادر/الأرقام المؤكدة.
  var CERTAIN = ['اكيد', 'بالتأكيد', 'مؤكد', 'قطعا', 'حتما', '100%', 'مضمون', 'نهائي', 'لا شك', 'certainly', 'definitely', 'guaranteed'];
  var HEDGE = ['تقريبا', 'حوالي', 'ربما', 'يمكن', 'غالبا', 'مش متأكد', 'غير مؤكد', 'تقديري', 'approximately', 'maybe', 'probably', 'roughly'];
  L.confidenceCalib = function (text) {
    var t = normAr(text);
    if (t.length < 20) return { ok: false, notes: ['الصق نص الرد الأول (٢٠ حرف على الأقل)'] };
    var cert = CERTAIN.filter(function (w) { return t.indexOf(normAr(w)) >= 0; }).length;
    var hedge = HEDGE.filter(function (w) { return t.indexOf(normAr(w)) >= 0; }).length;
    var nums = (digits(String(text)).match(/\d[\d,.]*%?/g) || []).length;
    var srcs = (String(text).match(/https?:\/\/|\[\d+\]|حسب|وفقا|المصدر/g) || []).length;
    var notes = ['يقين: ' + cert + ' — تردد/تقريب: ' + hedge + ' — أرقام: ' + nums + ' — مصادر: ' + srcs];
    var score = 10;
    if (cert >= 2 && srcs === 0) { score -= 4; notes.push('⚠️ يقين عالي من غير مصدر — خفف الصياغة أو زوّد دليل'); }
    if (nums >= 3 && hedge === 0 && srcs === 0) { score -= 3; notes.push('⚠️ أرقام كتير من غير «تقريبًا» ولا مصدر — خطر دقة زايفة'); }
    if (hedge >= 4 && cert === 0) { score -= 2; notes.push('الرد متردد زيادة — لو الدليل قوي، صيّغ بحسم'); }
    if (srcs > 0 && cert >= 1) notes.push('اليقين مدعوم بمصدر ✓');
    if (score === 10) notes.push('الثقة معايرة: الصياغة على قد الدليل ✓');
    return { ok: true, score: clamp10(score), cert: cert, hedge: hedge, nums: nums, srcs: srcs, notes: notes };
  };

  // 320) موفّر تكرار الاستعلام: سؤال شبه سؤال سابق؟ الكاش يوفر توكنز وزمن.
  // تشابه Jaccard على كلمات السؤال مقابل قائمة أسئلة سابقة.
  function jaccard(a, b) {
    var sa = {}, sb = {};
    a.forEach(function (w) { sa[w] = 1; }); b.forEach(function (w) { sb[w] = 1; });
    var inter = 0, union = {};
    Object.keys(sa).forEach(function (w) { union[w] = 1; if (sb[w]) inter++; });
    Object.keys(sb).forEach(function (w) { union[w] = 1; });
    var u = Object.keys(union).length;
    return u ? inter / u : 0;
  }
  L.cacheSaver = function (query, pastText) {
    var q = words(query);
    if (q.length < 2) return { ok: false, notes: ['اكتب الاستعلام الجديد الأول'] };
    var past = lines(pastText);
    if (!past.length) return { ok: false, notes: ['الصق الاستعلامات السابقة (سطر لكل استعلام)'] };
    var best = 0, bestLine = '';
    past.forEach(function (p) { var s = jaccard(q, words(p)); if (s > best) { best = s; bestLine = p; } });
    var pct = Math.round(best * 100);
    var tok = Math.round(String(query).length / 3.2) + 190; // prompt + typical reply
    var notes = ['أقرب استعلام سابق: «' + bestLine.slice(0, 60) + '» — تشابه ' + pct + '%'];
    var score;
    if (best >= 0.7) { score = 10; notes.push('✅ استخدم الرد المحفوظ — توفير ≈' + tok + ' توكن و≈٥ ثوانٍ'); }
    else if (best >= 0.45) { score = 6; notes.push('تشابه جزئي — ابدأ من الرد السابق وعدّل الفرق بس (توفير ≈' + Math.round(tok * 0.5) + ' توكن)'); }
    else { score = 3; notes.push('استعلام جديد فعليًا — الكاش مش هيفيد، ابعته عادي'); }
    return { ok: true, score: score, sim: pct, savedTok: best >= 0.7 ? tok : best >= 0.45 ? Math.round(tok * 0.5) : 0, notes: notes };
  };

  // 321) حداثة المصدر: تاريخ النشر قديم على نوع المعلومة ولا لسه صالح؟
  // يقبل ISO أو d/m/Y أو أسماء شهور عربية/إنجليزية. todayISO للاختبار.
  var MONTHS = { 'يناير': 1, 'فبراير': 2, 'مارس': 3, 'أبريل': 4, 'ابريل': 4, 'مايو': 5, 'يونيو': 6, 'يوليو': 7, 'أغسطس': 8, 'اغسطس': 8, 'سبتمبر': 9, 'أكتوبر': 10, 'اكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12, 'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4, 'may': 5, 'jun': 6, 'jul': 7, 'aug': 8, 'sep': 9, 'oct': 10, 'nov': 11, 'dec': 12 };
  L.parseDate = function (s) {
    var t = digits(String(s || ''));
    var m = t.match(/(20\d\d)[-\/](\d{1,2})[-\/](\d{1,2})/);
    if (m) return { y: +m[1], mo: +m[2], d: +m[3] };
    m = t.match(/(\d{1,2})[-\/](\d{1,2})[-\/](20\d\d)/);
    if (m) return { y: +m[3], mo: +m[2], d: +m[1] };
    m = t.match(/(\d{1,2})\s+([^\s\d]+)\s+(20\d\d)/);
    if (m) { var mo = MONTHS[m[2].toLowerCase()] || MONTHS[m[2]]; if (mo) return { y: +m[3], mo: mo, d: +m[1] }; }
    return null;
  };
  var FRESH_LIMITS = { news: 7, price: 30, policy: 180, stable: 1825 };
  L.freshness = function (dateText, kind, todayISO) {
    var p = L.parseDate(dateText);
    if (!p) return { ok: false, notes: ['ما عرفتش أقرأ التاريخ — اكتبه بصيغة 2026-12-01 أو 1 ديسمبر 2026'] };
    var today = L.parseDate(todayISO) || (function () { var n = new Date(); return { y: n.getFullYear(), mo: n.getMonth() + 1, d: n.getDate() }; })();
    var age = Math.round((Date.UTC(today.y, today.mo - 1, today.d) - Date.UTC(p.y, p.mo - 1, p.d)) / 86400000);
    var limit = FRESH_LIMITS[kind] || FRESH_LIMITS.price;
    var kindName = { news: 'خبر', price: 'سعر/سوق', policy: 'سياسة/قواعد', stable: 'معلومة ثابتة' }[kind] || 'سعر/سوق';
    var notes = ['تاريخ المصدر: ' + p.y + '-' + p.mo + '-' + p.d + ' — العمر: ' + age + ' يوم (حد «' + kindName + '»: ' + limit + ' يوم)'];
    var score;
    if (age < 0) { score = 2; notes.push('⚠️ التاريخ في المستقبل — غالبًا غلطة قراءة، راجع المصدر'); }
    else if (age <= limit) { score = 10; notes.push('المصدر لسه صالح لنوع المعلومة ✓'); }
    else if (age <= limit * 3) { score = 5; notes.push('⚠️ المصدر عدى الحد — دور على تحديث أحدث قبل الاعتماد'); }
    else { score = 2; notes.push('❌ المصدر قديم على المعلومة دي — ما تعتمدش عليه لوحده'); }
    return { ok: true, score: score, ageDays: age, notes: notes };
  };

  // 322) سرعة قراءة الترجمة CPS: حروف/ثانية لكل سطر محروق. الحد المريح
  // ≤21 CPS (Netflix Arabic ~21). سطر بصيغة «النص | الثواني» أو تقدير 2.4 ك/ث.
  L.captionCps = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق سطور الترجمة (سطر لكل كابشن، واختياري | الثواني)'] };
    var rows = [], bad = 0, worst = 0;
    ls.forEach(function (ln, i) {
      var parts = ln.split('|');
      var cap = parts[0].trim();
      var secs = num(parts[1]);
      if (secs == null || secs <= 0) secs = Math.max(1.2, words(cap).length / 2.4);
      var chars = cap.replace(/\s/g, '').length;
      var cps = r1(chars / secs);
      if (cps > worst) worst = cps;
      var flag = cps > 21 ? '❌ سريع' : cps > 17 ? '⚠️ حدود' : '✅';
      if (cps > 21) bad++;
      rows.push('سطر ' + (i + 1) + ': ' + cps + ' CPS (' + chars + ' حرف / ' + r1(secs) + 'ث) ' + flag);
    });
    var notes = rows.slice(0, 12);
    if (bad) notes.push('⚠️ ' + bad + ' سطر فوق 21 CPS — قسّمها أو زوّد زمن عرضها قبل الحرق');
    else notes.push('كل السطور في حد القراءة المريح ✓');
    return { ok: true, score: clamp10(10 - bad * 3 - (worst > 17 && !bad ? 1 : 0)), worst: worst, bad: bad, notes: notes };
  };

  // 323) أهداف اللمس: أي زرار أصغر من 44×44 صعب يتداس على الموبايل.
  // المنطق النقي يقيم قائمة مقاسات؛ الزر الحي يمسح أزرار الصفحة فعلًا.
  L.touchVerdict = function (sizes) {
    var arr = (sizes || []).filter(function (s) { return s && s.w > 0 && s.h > 0; });
    if (!arr.length) return { ok: false, notes: ['مفيش أزرار مرئية للقياس'] };
    var small = arr.filter(function (s) { return s.w < 44 || s.h < 44; });
    var pct = Math.round((arr.length - small.length) / arr.length * 100);
    var notes = ['أزرار مقاسة: ' + arr.length + ' — سليمة (≥44px): ' + (arr.length - small.length) + ' (' + pct + '%)'];
    small.slice(0, 6).forEach(function (s) { notes.push('⚠️ «' + String(s.label || 'زرار').slice(0, 24) + '» مقاسه ' + Math.round(s.w) + '×' + Math.round(s.h) + ' — كبّره لهدف لمس مريح'); });
    if (!small.length) notes.push('كل الأهداف في حد اللمس المريح ✓');
    return { ok: true, score: clamp10(pct / 10), small: small.length, total: arr.length, notes: notes };
  };

  // 324) كثافة أول ٣ ثوانٍ: المشاهد يفهم مين/فين/إيه حصل قبل ما يقلب؟
  var INCIDENT = ['سرق', 'خطف', 'هرب', 'وقع', 'مات', 'اتخانق', 'ضرب', 'كسر', 'حرق', 'غرق', 'اختفى', 'اختفي', 'باع', 'اشترى', 'اشتري', 'دفع', 'رفض', 'طرد', 'صرخ', 'عيط', 'وقع', 'انفجر', 'اتقبض', 'هربت', 'سرقت', 'خدت', 'اخد', 'أخد', 'لقى', 'لقي', 'ضاع', 'رجع', 'فتح', 'قفل', 'شاف', 'سمع'];
  var PLACES = ['شارع', 'قهوه', 'قهوة', 'بيت', 'مدرسه', 'مدرسة', 'سوق', 'محطه', 'محطة', 'ميكروباص', 'شغل', 'مكتب', 'مستشفى', 'مستشفي', 'عماره', 'عمارة', 'شقه', 'شقة', 'كشك', 'محل', 'عربيه', 'عربية', 'قطار', 'مترو', 'مطار', 'قريه', 'قرية', 'حاره', 'حارة', 'ميدان', 'كوبري'];
  L.first3Density = function (firstLine) {
    var ws = words(firstLine);
    if (ws.length < 3) return { ok: false, notes: ['اكتب أول سطر في القصة (السطر اللي بيظهر في أول ٣ ثوانٍ)'] };
    var t = normAr(firstLine);
    var hasIncident = INCIDENT.some(function (v) { return t.indexOf(normAr(v)) >= 0; });
    var hasPlace = PLACES.some(function (v) { return t.indexOf(normAr(v)) >= 0; });
    var hasNumber = /\d/.test(digits(String(firstLine)));
    var hasQuestion = /؟|\?/.test(String(firstLine)) || /ليه|ازاي|إزاي|مين|فين|امتى|إمتى/.test(t);
    var units = (hasIncident ? 1 : 0) + (hasPlace ? 1 : 0) + (hasNumber ? 1 : 0) + (hasQuestion ? 1 : 0);
    var notes = ['كلمات أول سطر: ' + ws.length + (ws.length <= 9 ? ' (في حد الهوك ✓)' : ' ⚠️ طويل على ٣ ثوانٍ — قصّه لـ٩ كلمات أو أقل')];
    notes.push((hasIncident ? '✅' : '❌') + ' حادثة/فعل واضح — ' + (hasPlace ? '✅' : '❌') + ' مكان — ' + (hasNumber ? '✅' : '○') + ' رقم/تفصيلة — ' + (hasQuestion ? '✅' : '○') + ' سؤال مفتوح');
    var score = clamp10(units * 2 + (ws.length <= 9 ? 2 : 0));
    if (!hasIncident) notes.push('⚠️ مفيش حادثة في أول سطر — ابدأ بالواقعة نفسها مش بالتمهيد');
    if (score >= 8) notes.push('أول ٣ ثوانٍ شايلة القصة ✓');
    return { ok: true, score: score, units: units, notes: notes };
  };

  // 325) ملاءمة طول الرد للموبايل: كام شاشة تمرير؟ وزمن قراءة؟ والهدف الأقصر.
  L.mobileLength = function (text) {
    var ws = words(text);
    if (ws.length < 10) return { ok: false, notes: ['الصق نص الرد الأول'] };
    var readMin = r1(ws.length / 180); // Arabic reading ~180 wpm
    var screens = r1(ws.length / 95); // ~95 words per phone screen at 15.5px
    var notes = ['كلمات: ' + ws.length + ' — زمن قراءة ≈' + readMin + ' دقيقة — شاشات موبايل ≈' + screens];
    var score;
    if (screens <= 2) { score = 10; notes.push('طول مريح على الموبايل ✓'); }
    else if (screens <= 4) { score = 7; notes.push('طويل شوية — عناوين فرعية أو نقاط هتخليه أخف'); }
    else if (screens <= 7) { score = 5; notes.push('⚠️ ' + screens + ' شاشات تمرير — اختصر لهدف ≈' + Math.round(ws.length * 0.55) + ' كلمة أو قسّم الرد'); }
    else { score = 3; notes.push('❌ رد موسوعي على شاشة موبايل — لخّص الأول وبعدين التفاصيل عند الطلب'); }
    var paras = lines(text).length;
    if (screens > 3 && paras < 3) notes.push('⚠️ فقرة واحدة طويلة — فواصل كل ٣–٤ سطور بتفرق في القراءة');
    return { ok: true, score: score, words: ws.length, screens: screens, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  // ---- UI ----
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta68panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 319–325'); h.style.flex = '1';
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

  tool('319) معايرة ثقة الرد (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص الرد — هقارن يقينه بدليله'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'عاير الثقة'); var o = out(s);
    b.onclick = function () { scored(o, L.confidenceCalib(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('320) موفّر تكرار الاستعلام (سرعة)', function (s) {
    var q = el('input'); q.placeholder = 'الاستعلام الجديد';
    var p = el('textarea'); p.placeholder = 'الاستعلامات السابقة — سطر لكل استعلام'; p.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'قيس التشابه'); var o = out(s);
    b.onclick = function () { scored(o, L.cacheSaver(q.value, p.value)); };
    s.appendChild(q); s.appendChild(p); s.appendChild(b);
  });

  tool('321) حداثة المصدر (تصفح)', function (s) {
    var d = el('input'); d.placeholder = 'تاريخ النشر — مثال: 2026-12-01 أو 1 ديسمبر 2026';
    var sel = el('select');
    [['news', 'خبر (حد ٧ أيام)'], ['price', 'سعر/سوق (٣٠ يوم)'], ['policy', 'سياسة/قواعد (١٨٠ يوم)'], ['stable', 'معلومة ثابتة (٥ سنين)']].forEach(function (kv) { var o = el('option', null, kv[1]); o.value = kv[0]; sel.appendChild(o); });
    sel.value = 'price';
    var b = el('button', 'ta22btn primary', 'قيس الحداثة'); var o = out(s);
    b.onclick = function () { scored(o, L.freshness(d.value, sel.value)); };
    s.appendChild(d); s.appendChild(sel); s.appendChild(b);
  });

  tool('322) سرعة قراءة الترجمة CPS (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل كابشن — واختياري: النص | الثواني'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'قيس CPS'); var o = out(s);
    b.onclick = function () { scored(o, L.captionCps(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('323) أهداف اللمس على جهازك (حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'امسح أزرار الصفحة دلوقتي'); var o = out(s);
    b.onclick = function () {
      var sizes = [];
      document.querySelectorAll('button, .chip, .cbtn, .iconbtn').forEach(function (n) {
        var r = n.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && n.offsetParent !== null) sizes.push({ w: r.width, h: r.height, label: (n.textContent || n.id || 'زرار').trim() });
      });
      var r2 = L.touchVerdict(sizes);
      scored(o, r2);
      if (r2.ok) copy('أهداف لمس زيكو: ' + r2.small + ' صغير من ' + r2.total + ' (' + r2.score + '/10)', 'النتيجة اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('324) كثافة أول ٣ ثوانٍ (إنتاج)', function (s) {
    var t = el('input'); t.placeholder = 'أول سطر في القصة — مثال: سامي سرق المحفظة في الميكروباص';
    var b = el('button', 'ta22btn primary', 'قيس الكثافة'); var o = out(s);
    b.onclick = function () { scored(o, L.first3Density(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('325) طول الرد على الموبايل (واجهة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص الرد — هحسب شاشات التمرير وزمن القراءة'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'قيس الطول'); var o = out(s);
    b.onclick = function () { scored(o, L.mobileLength(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta68drawerSec')) return;
    var sec = el('div'); sec.id = 'ta68drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 319–325');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta68drawerSec')) clearInterval(iv); }, 500);
})();
