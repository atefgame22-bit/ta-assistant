// ta-pro118-v1 — hourly 2026-12-19 Cairo: items 648-654
// 648 text ending audit (quality: مدقق خاتمة النص),
// 649 long task split plan (speed: مخطط تقسيم المهام الطويلة),
// 650 pagination link audit (browsing: مدقق روابط ترقيم الصفحات),
// 651 background variety audit (production: مدقق تنوع خلفيات المشاهد),
// 652 focal element audit (production: مدقق حضور العنصر المحوري),
// 653 live lazy image scan (interface: فحص الصور الكسولة تحت الطية حي),
// 654 username audit (tools: مدقق أسماء المستخدمين).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro118-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function words(s) { return String(s || '').split(/\s+/).map(function (w) { return w.replace(/[.,!?؟،؛:«»"()]/g, ''); }).filter(Boolean); }

  // 648) خاتمة النص: نهاية على كلمة ربط أو بلا خلاصة بتسيب القارئ معلّق
  var END_CONNECTORS = ['لكن', 'و', 'ثم', 'لأن', 'إذن', 'أو', 'بل', 'حتى', 'ف'];
  var CONCLUSION_MARKERS = ['خلاصة', 'الخلاصة', 'النتيجة', 'في النهاية', 'إذن', 'جرّب', 'جرب', 'ابدأ', '؟', 'اشترك', 'تابعنا', 'أخيرًا', 'أخيرا'];
  L.textEndingAudit = function (text) {
    var ls = lines(text);
    if (ls.length < 2) return { ok: false, notes: ['الصق نص من سطرين على الأقل — المدقق بيقيس الخاتمة مقابل الافتتاحية'] };
    var first = ls[0], last = ls[ls.length - 1];
    var lastWords = words(last);
    var lastWord = lastWords.length ? lastWords[lastWords.length - 1] : '';
    var connectorEnding = END_CONNECTORS.indexOf(lastWord) >= 0;
    var tail = ls.slice(-2).join(' ');
    var hasConclusion = CONCLUSION_MARKERS.some(function (m) { return tail.indexOf(m) >= 0; });
    var firstWords = words(first).filter(function (w) { return w.length > 2; });
    var lastSet = words(last).filter(function (w) { return w.length > 2; });
    var shared = firstWords.filter(function (w) { return lastSet.indexOf(w) >= 0; }).length;
    var overlap = firstWords.length && lastSet.length ? shared / Math.min(firstWords.length, lastSet.length) : 0;
    var repeatsOpening = overlap >= 0.6;
    var abruptShort = lastWords.length < 3;
    var score = clamp10(10 - (connectorEnding ? 3 : 0) - (hasConclusion ? 0 : 2) - (repeatsOpening ? 2 : 0) - (abruptShort ? 2 : 0));
    var notes = ['أسطر: ' + ls.length + ' — نهاية على كلمة ربط: ' + (connectorEnding ? 'أيوه' : 'لا') + ' — خلاصة أو دعوة: ' + (hasConclusion ? 'أيوه' : 'لا') + ' — تكرار الافتتاحية: ' + (repeatsOpening ? 'أيوه' : 'لا') + ' — نهاية مفاجئة قصيرة: ' + (abruptShort ? 'أيوه' : 'لا')];
    if (connectorEnding) notes.push('🚨 النص بينتهي على «' + lastWord + '» — الجملة معلّقة في الهوا');
    if (!hasConclusion) notes.push('⚠️ الخاتمة بلا خلاصة ولا سؤال ولا دعوة — القارئ بيخرج بلا حاجة');
    if (repeatsOpening) notes.push('⚠️ الخاتمة بتكرر الافتتاحية حرفيًا — لخّص بدل ما تعيد');
    if (abruptShort) notes.push('⚠️ آخر سطر أقل من 3 كلمات — نهاية مفاجئة بلا تمهيد');
    if (score >= 9) notes.push('✅ الخاتمة سليمة — خلاصة واضحة ونهاية مقفولة');
    notes.push('🔧 إصلاحات الخاتمة اتنسخت');
    var fixes = [];
    if (connectorEnding) fixes.push('أكمل الجملة المعلّقة بعد «' + lastWord + '» أو احذفها');
    if (!hasConclusion) fixes.push('ضيف خلاصة أو سؤالًا أو دعوة في آخر سطرين');
    if (repeatsOpening) fixes.push('استبدل تكرار الافتتاحية بتلخيص جديد');
    if (abruptShort) fixes.push('وسّع آخر سطر لخاتمة كاملة');
    var planText = fixes.length ? fixes.join('\n') : 'الخاتمة سليمة — مقفولة بخلاصة واضحة';
    return { ok: true, score: score, connectorEnding: connectorEnding, hasConclusion: hasConclusion, repeatsOpening: repeatsOpening, abruptShort: abruptShort, planText: planText, notes: notes };
  };

  // 649) المهام الطويلة: مهمة فوق 50ms بتجمّد الشاشة — تتقسم شرائح مع تسليم للمتصفح
  L.longTaskSplitPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مهمة — المهمة | زمنها ms: رسم القائمة | 120'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var ms = num(p[1]);
      if (ms === null || ms < 0) return;
      rows.push({ name: p[0], ms: ms, slices: Math.ceil(ms / 16) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مهمة مفهومة على الأقل — رسم القائمة | 120'] };
    var longTasks = rows.filter(function (r) { return r.ms > 50; });
    var worst = rows.slice().sort(function (a, b) { return b.ms - a.ms; })[0];
    var score = clamp10(10 - Math.min(longTasks.length * 2, 6) - (worst.ms > 200 ? 2 : worst.ms > 100 ? 1 : 0));
    var notes = ['مهام: ' + rows.length + ' — طويلة فوق 50ms: ' + longTasks.length + ' — أطول مهمة: ' + worst.ms + 'ms («' + worst.name + '»)'];
    longTasks.slice(0, 4).forEach(function (r) { notes.push('🚨 «' + r.name + '» ' + r.ms + 'ms بتجمّد الشاشة — قسّمها على ' + r.slices + ' شرائح'); });
    if (score >= 9) notes.push('✅ كل المهام تحت 50ms — الشاشة بتتنفس');
    notes.push('🔧 خطة تقسيم المهام اتنسخت');
    var planText = longTasks.length ? longTasks.map(function (r) { return r.name + ': قسّمها على ' + r.slices + ' شرائح ≤16ms مع تسليم للمتصفح بين كل شريحة'; }).join('\n') : 'كل المهام قصيرة — مفيش تقسيم مطلوب';
    return { ok: true, score: score, tasks: rows.length, longTasks: longTasks.length, worstMs: worst.ms, planText: planText, notes: notes };
  };

  // 650) ترقيم الصفحات: next وprev مكسورين أو حلقيين بيضيّعوا الزاحف والزائر
  L.paginationLinkAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق وسوم ترقيم الصفحات — <link rel="next" href="/list?page=2">'] };
    var tags = src.match(/<link\b[^>]*>/gi) || [];
    function attr(t, name) { var m = t.match(new RegExp(name + '\\s*=\\s*["\']([^"\']*)["\']', 'i')); return m ? m[1] : null; }
    var next = null, prev = null;
    tags.forEach(function (t) {
      var rel = (attr(t, 'rel') || '').toLowerCase();
      if (rel === 'next') next = attr(t, 'href');
      if (rel === 'prev') prev = attr(t, 'href');
    });
    if (next === null && prev === null) return { ok: false, notes: ['مفيش وسوم rel="next/prev" في النص — الصق رأس الصفحة'] };
    function broken(h) { return h === null || h === '' || h === '#'; }
    function pageOf(h) { var m = String(h || '').match(/[?&]page=(\d+)/i); return m ? parseInt(m[1], 10) : null; }
    var brokenCount = (next !== null && broken(next) ? 1 : 0) + (prev !== null && broken(prev) ? 1 : 0);
    var loop = next !== null && prev !== null && !broken(next) && next === prev;
    var np = pageOf(next), pp = pageOf(prev);
    var orderErr = np !== null && pp !== null && np <= pp;
    var score = clamp10(10 - Math.min(brokenCount * 3, 6) - (loop ? 3 : 0) - (orderErr ? 2 : 0));
    var notes = ['next: ' + (next === null ? 'غايب' : next) + ' — prev: ' + (prev === null ? 'غايب' : prev) + ' — روابط مكسورة: ' + brokenCount + ' — حلقة: ' + (loop ? 'أيوه' : 'لا') + ' — ترتيب غلط: ' + (orderErr ? 'أيوه' : 'لا')];
    if (brokenCount) notes.push('🚨 رابط ترقيم مكسور — الزاحف بيقف هنا');
    if (loop) notes.push('🚨 next وprev بيشاوروا لنفس الصفحة — حلقة ما بتخلصش');
    if (orderErr) notes.push('⚠️ رقم صفحة next مش بعد prev — الترتيب ملخبط');
    if (score >= 9) notes.push('✅ الترقيم سليم — next بعد prev بلا حلقات');
    notes.push('🔧 وسوم الترقيم المصححة اتنسخت');
    var fixed = [];
    if (next !== null) fixed.push('<link rel="next" href="' + (broken(next) ? '/list?page=2' : next) + '">');
    if (prev !== null) fixed.push('<link rel="prev" href="' + (broken(prev) ? '/list?page=1' : prev) + '">');
    var planText = fixed.join('\n');
    return { ok: true, score: score, broken: brokenCount, loop: loop, orderErr: orderErr, planText: planText, notes: notes };
  };

  // 651) خلفيات المشاهد: نفس الخلفية طول الشورت بتخلي المشاهد يزهق
  L.backgroundVarietyAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | الخلفية: 1 | سوق'] };
    var bgs = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[1]) return;
      bgs.push(p.slice(1).join(' '));
    });
    if (!bgs.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — 1 | سوق'] };
    var counts = {};
    bgs.forEach(function (b) { counts[b] = (counts[b] || 0) + 1; });
    var unique = Object.keys(counts).length;
    var maxCount = Math.max.apply(null, Object.keys(counts).map(function (k) { return counts[k]; }));
    var dominant = bgs.length >= 4 && maxCount / bgs.length > 0.7;
    var runs = 0, runLen = 1;
    for (var i = 1; i <= bgs.length; i++) {
      if (i < bgs.length && bgs[i] === bgs[i - 1]) runLen++;
      else { if (runLen >= 3) runs++; runLen = 1; }
    }
    var single = unique === 1 && bgs.length >= 3;
    var score = clamp10(10 - (single ? 3 : 0) - Math.min(runs * 2, 4) - (dominant ? 2 : 0));
    var notes = ['مشاهد: ' + bgs.length + ' — خلفيات مختلفة: ' + unique + ' — تتابعات 3+: ' + runs + ' — خلفية مهيمنة فوق 70%: ' + (dominant ? 'أيوه' : 'لا')];
    if (single) notes.push('🚨 خلفية واحدة طول الشورت — المشاهد بيحس إنه في مكان واحد جامد');
    if (runs) notes.push('⚠️ ' + runs + ' تتابع من 3 مشاهد فأكثر بنفس الخلفية — بدّل أو حرّك الكاميرا');
    if (dominant && !single) notes.push('⚠️ خلفية واحدة مهيمنة فوق 70% — وزّع المشاهد');
    if (score >= 9) notes.push('✅ الخلفيات متنوعة — إحساس حركة ومكان متجدد');
    notes.push('🔧 خطة تنويع الخلفيات اتنسخت');
    var planParts = [];
    if (single) planParts.push('كل المشاهد بخلفية واحدة — بدّل خلفية مشهدين على الأقل');
    if (runs) planParts.push('اكسر تتابعات الخلفية الواحدة بمشهد بخلفية مختلفة');
    if (dominant && !single) planParts.push('قلّل الخلفية المهيمنة تحت 70% من المشاهد');
    var planText = planParts.length ? planParts.join('\n') : 'الخلفيات متنوعة — مفيش تتابعات مملة';
    return { ok: true, score: score, scenes: bgs.length, unique: unique, runs: runs, dominant: dominant, planText: planText, notes: notes };
  };

  // 652) العنصر المحوري: عنصر بيظهر في الافتتاح ويغيب عن الذروة بيضيّع خيط القصة
  L.focalElementAudit = function (text) {
    var ls = lines(text);
    if (ls.length < 2) return { ok: false, notes: ['أول سطر: العنصر | اسمه — وبعده سطر لكل مشهد: المشهد | فيه العنصر؟ | ذروة؟: 1 | أيوه | لا'] };
    var head = ls[0].split('|').map(function (x) { return x.trim(); });
    if (head[0].indexOf('العنصر') < 0 || !head[1]) return { ok: false, notes: ['أول سطر لازم يسمّي العنصر المحوري — العنصر | الرسالة'] };
    var element = head[1];
    var scenes = [];
    ls.slice(1).forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2) return;
      var present = /أيوه|ايوه|نعم|yes/i.test(p[1]);
      var climax = p.length >= 3 && /ذروة|أيوه|ايوه|نعم|yes/i.test(p[2]);
      scenes.push({ present: present, climax: climax });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد واحد على الأقل بعد سطر العنصر — 1 | أيوه | لا'] };
    var appearances = scenes.filter(function (s) { return s.present; }).length;
    var opening = scenes[0].present;
    var climaxPresent = scenes.some(function (s) { return s.climax && s.present; });
    var score = clamp10(10 - (opening ? 0 : 3) - (climaxPresent ? 0 : 3) - (appearances <= 1 ? 2 : 0));
    var notes = ['العنصر المحوري: «' + element + '» — مشاهد: ' + scenes.length + ' — ظهور: ' + appearances + ' — في الافتتاح: ' + (opening ? 'أيوه' : 'لا') + ' — في الذروة: ' + (climaxPresent ? 'أيوه' : 'لا')];
    if (!opening) notes.push('🚨 العنصر غايب عن الافتتاح — المشاهد ما يعرفش إنه مهم');
    if (!climaxPresent) notes.push('🚨 العنصر غايب عن الذروة — خيط القصة بيضيع في أهم لحظة');
    if (appearances <= 1) notes.push('⚠️ العنصر بيظهر مرة واحدة بس — مش محوري كده');
    if (score >= 9) notes.push('✅ العنصر حاضر — من الافتتاح للذروة خيطه واضح');
    notes.push('🔧 خطة حضور العنصر اتنسخت');
    var planParts = [];
    if (!opening) planParts.push('اظهر «' + element + '» في المشهد الافتتاحي');
    if (!climaxPresent) planParts.push('ارجع بـ«' + element + '» في مشهد الذروة');
    if (appearances <= 1) planParts.push('كرر ظهور «' + element + '» مرتين على الأقل');
    var planText = planParts.length ? planParts.join('\n') : 'حضور العنصر سليم — افتتاح وذروة وتكرار';
    return { ok: true, score: score, element: element, scenes: scenes.length, appearances: appearances, opening: opening, climaxPresent: climaxPresent, planText: planText, notes: notes };
  };

  // 653) الصور الكسولة: صورة تحت الطية بتتحمل فورًا بتضيع وقت الفتح، وصورة البطل lazy بتأخر الظهور
  L.liveLazyImageScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على صور الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش صور في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var badBelow = 0, badAbove = 0, problems = [];
    samples.forEach(function (s) {
      var loading = String(s.loading || '').toLowerCase();
      if (s.belowFold && loading !== 'lazy') { badBelow++; problems.push(s.id + ': صورة تحت الطية بلا lazy — بتتحمل على الفاضي'); }
      if (!s.belowFold && loading === 'lazy') { badAbove++; problems.push(s.id + ': صورة فوق الطية بـ lazy — هتتأخر وهي أهم صورة'); }
    });
    var score = clamp10(10 - Math.min(badBelow * 2, 4) - Math.min(badAbove * 3, 6));
    var notes = ['صور مفحوصة: ' + samples.length + ' — تحت الطية بلا lazy: ' + badBelow + ' — فوق الطية بـ lazy: ' + badAbove];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ تحميل الصور سليم — البطل فوري والبعيد كسول');
    notes.push('🔧 قائمة إصلاح التحميل اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'كل الصور بتحميل صحيح';
    return { ok: true, score: score, total: samples.length, badBelow: badBelow, badAbove: badAbove, planText: planText, notes: notes };
  };

  // 654) أسماء المستخدمين: اسم بيبدأ برقم أو فيه رموز غريبة بيوقع التسجيل
  L.usernameAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل اسم مستخدم — مثال: ahmed_99'] };
    var tokens = src.split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج اسم مستخدم واحد على الأقل — ahmed_99'] };
    var valid = 0, invalid = 0, uppercase = 0, dupes = 0, bad = [], seen = {}, normalized = [];
    tokens.forEach(function (tk) {
      var problems = [];
      if (tk.length < 3 || tk.length > 20) problems.push('الطول لازم 3–20 حرفًا');
      if (!/^[a-zA-Z]/.test(tk)) problems.push('لازم يبدأ بحرف');
      if (!/^[a-zA-Z0-9._]+$/.test(tk)) problems.push('رموز مسموحة: حروف وأرقام ونقطة وشرطة سفلية بس');
      if (/\.\./.test(tk) || /\.$/.test(tk)) problems.push('نقطة مزدوجة أو أخيرة مش مسموحة');
      if (/[A-Z]/.test(tk)) uppercase++;
      if (problems.length) { invalid++; bad.push('«' + tk + '»: ' + problems[0]); }
      else {
        valid++;
        var lower = tk.toLowerCase();
        if (normalized.indexOf(lower) < 0) normalized.push(lower);
      }
      var key = tk.toLowerCase();
      if (seen[key]) { dupes++; bad.push('«' + tk + '»: مكرر'); }
      seen[key] = true;
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(uppercase, 2) - Math.min(dupes, 2));
    var notes = ['أسماء: ' + tokens.length + ' — صالحة: ' + valid + ' — غير صالحة: ' + invalid + ' — حروف كبيرة: ' + uppercase + ' — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (uppercase) notes.push('⚠️ حروف كبيرة في الأسماء — وحّد على الصغيرة عشان ما يحصلش لبس');
    if (score >= 9) notes.push('✅ الأسماء سليمة — صيغة نظيفة بلا تكرار');
    var planText = normalized.join('\n');
    if (planText) notes.push('🔧 الأسماء الموحدة اتنسخت');
    return { ok: true, score: score, total: tokens.length, valid: valid, invalid: invalid, uppercase: uppercase, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta118panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 648–654'); h.style.flex = '1';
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

  tool('648) مدقق خاتمة النص (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص كاملًا بأسطره:\nبدأت القصة قوية\nالنتيجة واضحة لكن'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الخاتمة'); var o = out(s);
    b.onclick = function () { var r = L.textEndingAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'إصلاحات الخاتمة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('649) مخطط تقسيم المهام الطويلة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مهمة — المهمة | ms:\nرسم القائمة | 120'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب تقسيم المهام'); var o = out(s);
    b.onclick = function () { var r = L.longTaskSplitPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة تقسيم المهام اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('650) مدقق روابط ترقيم الصفحات (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق وسوم الترقيم:\n<link rel="next" href="/list?page=2">'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الترقيم'); var o = out(s);
    b.onclick = function () { var r = L.paginationLinkAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'وسوم الترقيم المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('651) مدقق تنوع خلفيات المشاهد (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الخلفية:\n1 | سوق\n2 | بيت'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الخلفيات'); var o = out(s);
    b.onclick = function () { var r = L.backgroundVarietyAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة تنويع الخلفيات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('652) مدقق حضور العنصر المحوري (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'العنصر | الرسالة\n1 | أيوه | لا\n3 | أيوه | ذروة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق العنصر المحوري'); var o = out(s);
    b.onclick = function () { var r = L.focalElementAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة حضور العنصر اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('653) فحص الصور الكسولة تحت الطية على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص تحميل الصور'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta118drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var imgs = document.querySelectorAll('img');
      for (var i = 0; i < imgs.length && samples.length < 60; i++) {
        var e = imgs[i];
        if (skip(e)) continue;
        var rect = e.getBoundingClientRect();
        samples.push({ id: e.id || ('img-' + (i + 1)), belowFold: rect.top > window.innerHeight, loading: e.getAttribute('loading') || '' });
      }
      var r = L.liveLazyImageScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح التحميل اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('654) مدقق أسماء المستخدمين (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل اسم مستخدم:\nahmed_99'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الأسماء'); var o = out(s);
    b.onclick = function () { var r = L.usernameAudit(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'الأسماء الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta118drawerSec')) return;
    var sec = el('div'); sec.id = 'ta118drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 648–654');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta118drawerSec')) clearInterval(iv); }, 500);
})();
