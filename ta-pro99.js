// ta-pro99-v1 — hourly 2026-12-18 05:26 Cairo: items 515-521
// 515 sentence length balance (quality: مدقق أطوال الجمل),
// 516 lazy-load planner (speed: مخطط التحميل الكسول للصور),
// 517 anchor link audit (browsing: مدقق روابط الأقسام الداخلية),
// 518 speech density audit (production: مدقق كثافة الكلام),
// 519 keyword echo audit (production: مدقق صدى الكلمات),
// 520 live image alt scan (interface: فحص الصور حي),
// 521 media filename audit (tools: مدقق أسماء ملفات الوسائط).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro99-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function normWord(w) {
    return String(w || '').replace(/[^\u0600-\u06FFa-zA-Z]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
  }

  // 515) أطوال الجمل: جملة فوق 25 كلمة بتتعب الأذن، وشظايا تحت 3 كلمات ورا بعض بتقطع النفس
  L.sentenceLengths = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق النص — المدقق بيقيس طول كل جملة بالكلمات'] };
    var parts = src.split(/[.!؟?؛;\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!parts.length) return { ok: false, notes: ['محتاج جملة مفهومة على الأقل'] };
    var lens = parts.map(function (p) { return p.split(/\s+/).filter(Boolean).length; });
    var heavy = 0, frags = 0, total = 0, bad = [];
    lens.forEach(function (n, i) {
      total += n;
      if (n > 25) { heavy++; bad.push('جملة ' + (i + 1) + ': ' + n + ' كلمة — اقسمها عند أقرب «و» أو فاصلة'); }
      if (n < 3) frags++;
    });
    var maxFragRun = 1, run = 1;
    for (var i = 1; i < lens.length; i++) { run = (lens[i] < 3 && lens[i - 1] < 3) ? run + 1 : 1; if (run > maxFragRun) maxFragRun = run; }
    var avg = total / lens.length;
    var score = clamp10(10 - heavy * 2 - (maxFragRun >= 3 ? 2 : 0) - (avg > 20 ? 1 : 0));
    var notes = ['جمل: ' + lens.length + ' — متوسط الطول: ' + r1(avg) + ' كلمة — ثقيلة فوق 25: ' + heavy + ' — شظايا تحت 3 كلمات: ' + frags + ' (أطول تتابع: ' + maxFragRun + ')'];
    bad.slice(0, 4).forEach(function (b) { notes.push('🚨 ' + b); });
    if (maxFragRun >= 3) notes.push('⚠️ ' + maxFragRun + ' شظايا ورا بعض — الإيقاع بيبقى متقطع، ادمج اتنين في جملة واحدة');
    if (avg > 20) notes.push('⚠️ المتوسط ' + r1(avg) + ' كلمة — النص تقيل على الأذن عمومًا، قصّر الجمل الطويلة');
    if (score >= 9) notes.push('✅ الأطوال متوازنة — جمل بتتقال في نَفَس واحد');
    notes.push('🔧 أطوال الجمل اتنسخت');
    var planText = lens.map(function (n, i) { return 'جملة ' + (i + 1) + ': ' + n + ' كلمة' + (n > 25 ? ' ⚠️ اقسمها' : n < 3 ? ' (شظية)' : ''); }).join('\n');
    return { ok: true, score: score, sentences: lens.length, heavy: heavy, frags: frags, maxFragRun: maxFragRun, avg: r1(avg), planText: planText, notes: notes };
  };

  // 516) التحميل الكسول: صورة تحت الطية بلا lazy بتحمّل على الفاضي، وصورة البطل بـ lazy بتتأخر
  L.lazyPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل صورة — الاسم | KB | الموضع (فوق/تحت) | lazy؟ (أيوه/لا): hero.jpg | 180 | فوق | لا'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var kb = num(p[1]);
      if (kb === null || kb < 0) { invalid++; return; }
      var above = /فوق|above|hero/i.test(p[2] || '');
      var lazy = /ايوه|أيوه|yes|lazy|نعم/i.test(p[3] || '');
      rows.push({ name: p[0], kb: kb, above: above, lazy: lazy });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج صورة مفهومة على الأقل — hero.jpg | 180 | فوق | لا'] };
    var eagerBelow = rows.filter(function (r) { return !r.above && !r.lazy; });
    var lazyHero = rows.filter(function (r) { return r.above && r.lazy; });
    var savedKb = eagerBelow.reduce(function (s, r) { return s + r.kb; }, 0);
    var heavyBelow = eagerBelow.filter(function (r) { return r.kb > 200; });
    var score = clamp10(10 - eagerBelow.length - lazyHero.length * 2 - heavyBelow.length);
    var notes = ['صور: ' + rows.length + ' — تحت الطية بلا lazy: ' + eagerBelow.length + ' — بطل بـ lazy بالغلط: ' + lazyHero.length + ' — توفير التحميل الكسول: ' + Math.round(savedKb) + ' KB'];
    lazyHero.forEach(function (r) { notes.push('🚨 «' + r.name + '» صورة بطل فوق الطية بـ lazy — هتتأخر وهي أول حاجة العين بتشوفها، شيل lazy وحط fetchpriority="high"'); });
    eagerBelow.slice(0, 4).forEach(function (r) { notes.push('⚠️ «' + r.name + '» ' + r.kb + ' KB تحت الطية وبتتحمل فورًا — loading="lazy" بيوفّرها من أول تحميل'); });
    if (score >= 9) notes.push('✅ خطة كسولة صح — البطل فوري والباقي على مهله');
    notes.push('🔧 وسوم الصور المصححة اتنسخت');
    var planText = rows.map(function (r) {
      return r.above
        ? '<img src="' + r.name + '" fetchpriority="high" alt="">'
        : '<img src="' + r.name + '" loading="lazy" decoding="async" alt="">';
    }).join('\n');
    return { ok: true, score: score, images: rows.length, eagerBelow: eagerBelow.length, lazyHero: lazyHero.length, savedKb: Math.round(savedKb), planText: planText, notes: notes };
  };

  // 517) روابط الأقسام: رابط #قسم بلا id مقابل بيودّي لفراغ، وقسم بلا رابط واصل ما حدش بيوصله
  L.anchorAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML أو قائمة — روابط href="#..." ومعرّفات id="..."'] };
    var hrefs = [], ids = [], m;
    var hRe = /href\s*=\s*["']#([^"']+)["']/gi;
    while ((m = hRe.exec(src)) !== null) hrefs.push(m[1]);
    var iRe = /id\s*=\s*["']([^"']+)["']/gi;
    while ((m = iRe.exec(src)) !== null) ids.push(m[1]);
    if (!hrefs.length && !ids.length) return { ok: false, notes: ['محتاج روابط # أو معرّفات id على الأقل — href="#scenes" و id="scenes"'] };
    var idSet = {}, idCount = {};
    ids.forEach(function (id) { idSet[id] = true; idCount[id] = (idCount[id] || 0) + 1; });
    var hrefSet = {};
    hrefs.forEach(function (h) { hrefSet[h] = true; });
    var broken = Object.keys(hrefSet).filter(function (h) { return !idSet[h]; });
    var orphans = Object.keys(idSet).filter(function (id) { return !hrefSet[id]; });
    var dupIds = Object.keys(idCount).filter(function (id) { return idCount[id] > 1; });
    var score = clamp10(10 - broken.length * 2 - dupIds.length - (orphans.length > 3 ? 1 : 0));
    var notes = ['روابط أقسام: ' + hrefs.length + ' — معرّفات: ' + ids.length + ' — مكسورة بلا هدف: ' + broken.length + ' — أقسام بلا رابط واصل: ' + orphans.length + ' — معرّفات مكررة: ' + dupIds.length];
    broken.slice(0, 5).forEach(function (h) { notes.push('🚨 href="#' + h + '" ما ليهوش id="' + h + '" — الضغطة بتودّي لفراغ'); });
    dupIds.slice(0, 3).forEach(function (id) { notes.push('⚠️ id="' + id + '" مكرر ' + idCount[id] + ' مرات — الرابط بيروح للأول بس'); });
    if (orphans.length) notes.push('⚠️ أقسام مش مربوطة: ' + orphans.slice(0, 4).join('، ') + ' — ضيف روابطها في القائمة أو احذفها');
    if (score >= 9) notes.push('✅ كل رابط قسم ليه هدف — التنقل الداخلي سليم');
    notes.push('🔧 قائمة الروابط والأهداف اتنسخت');
    var planText = Object.keys(hrefSet).map(function (h) { return '#' + h + (idSet[h] ? ' ✓' : ' 🚨 بلا هدف — ضيف id="' + h + '"'); }).join('\n');
    return { ok: true, score: score, hrefs: hrefs.length, ids: ids.length, broken: broken.length, orphans: orphans.length, dupIds: dupIds.length, planText: planText, notes: notes };
  };

  // 518) كثافة الكلام: كلمات المشاهد ÷ 2.2 كلمة/ث مقابل 60 ثانية — زحمة بتخنق وفراغ بيطفّش
  L.speechDensity = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | عدد الكلمات | مدة المشهد بالثواني: F1 | 18 | 8'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var words = num(p[1]), dur = num(p[2]);
      if (words === null || dur === null || words < 0 || dur <= 0) { invalid++; return; }
      rows.push({ name: p[0], words: words, dur: dur, need: words / 2.2 });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — F1 | 18 | 8'] };
    var crowded = rows.filter(function (r) { return r.need > r.dur; });
    var silent = rows.filter(function (r) { return r.words === 0 && r.dur > 3; });
    var sparse = rows.filter(function (r) { return r.words > 0 && r.need / r.dur < 0.4; });
    var totalWords = rows.reduce(function (s, r) { return s + r.words; }, 0);
    var totalDur = rows.reduce(function (s, r) { return s + r.dur; }, 0);
    var speechTime = totalWords / 2.2;
    var fill = totalDur > 0 ? speechTime / totalDur : 0;
    var score = clamp10(10 - crowded.length * 2 - silent.length - sparse.length - (fill > 0.95 ? 1 : 0));
    var notes = ['مشاهد: ' + rows.length + ' — كلمات كلية: ' + totalWords + ' — زمن الكلام: ' + r1(speechTime) + ' ث من ' + r1(totalDur) + ' ث (' + Math.round(fill * 100) + '%) — مزحومة: ' + crowded.length + ' — صامتة فوق 3 ث: ' + silent.length];
    crowded.slice(0, 4).forEach(function (r) { notes.push('🚨 ' + r.name + ': ' + r.words + ' كلمة محتاجة ' + r1(r.need) + ' ث والمشهد ' + r.dur + ' ث — الكلام هيتقال مستعجل، قصّر أو مدّ المشهد'); });
    silent.slice(0, 3).forEach(function (r) { notes.push('⚠️ ' + r.name + ': ' + r.dur + ' ثوانٍ صمت كامل — إلا لو صمت ذروة مقصود، الصمت الطويل بيطفّش'); });
    if (fill > 0.95) notes.push('⚠️ الكلام مالئ ' + Math.round(fill * 100) + '% من الزمن — مفيش مكان لأنفاس ولا موسيقى، خفف 10%');
    if (score >= 9) notes.push('✅ الكثافة متوازنة — كلام بيتنفس وصمت في محله');
    notes.push('🔧 خطة الكثافة اتنسخت');
    var planText = rows.map(function (r) {
      var fix = r.need > r.dur ? ' ← مدّ لـ ' + r1(r.need + 0.5) + ' ث أو قصّر الكلام' : '';
      return r.name + ' | ' + r.words + ' كلمة | ' + r.dur + ' ث (كلام ' + r1(r.need) + ' ث)' + fix;
    }).join('\n');
    return { ok: true, score: score, scenes: rows.length, crowded: crowded.length, silent: silent.length, sparse: sparse.length, fill: r2(fill), totalWords: totalWords, planText: planText, notes: notes };
  };

  // 519) صدى الكلمات: كلمة واحدة بتتكرر في أغلب السطور بتتحول لطنين الأذن بتلقطه
  var STOP = ['في', 'من', 'على', 'الى', 'إلى', 'ما', 'لا', 'هو', 'هي', 'ان', 'أن', 'كان', 'مع', 'بعد', 'قبل', 'عند', 'ده', 'دي', 'انا', 'أنا', 'انت', 'إنت', 'the', 'a', 'of', 'to', 'and'];
  L.keywordEcho = function (text) {
    var ls = lines(text);
    if (ls.length < 3) return { ok: false, notes: ['الصق 3 سطور حوار على الأقل — سطر لكل سطر منطوق'] };
    var lineHas = {}, totalCount = {};
    ls.forEach(function (ln) {
      var seen = {};
      ln.split(/\s+/).map(normWord).filter(Boolean).forEach(function (w) {
        totalCount[w] = (totalCount[w] || 0) + 1;
        if (!seen[w]) { lineHas[w] = (lineHas[w] || 0) + 1; seen[w] = true; }
      });
    });
    var words = Object.keys(lineHas).filter(function (w) { return STOP.indexOf(w) < 0 && w.length >= 3; });
    var echoes = words.filter(function (w) { return lineHas[w] / ls.length > 0.4 && ls.length >= 5; });
    var top = words.slice().sort(function (a, b) { return lineHas[b] - lineHas[a]; }).slice(0, 5);
    var score = clamp10(10 - echoes.length * 2);
    var notes = ['سطور: ' + ls.length + ' — كلمات لها صدى (في أكتر من 40% من السطور): ' + echoes.length];
    echoes.slice(0, 4).forEach(function (w) { notes.push('🚨 «' + w + '» في ' + lineHas[w] + ' من ' + ls.length + ' سطور (' + Math.round(lineHas[w] / ls.length * 100) + '%) — نوّعها بمرادفات أو احذف التكرار'); });
    if (top.length) notes.push('أكتر كلمات حضورًا: ' + top.map(function (w) { return w + ' ×' + lineHas[w]; }).join('، '));
    if (score >= 9) notes.push('✅ مفيش صدى — كل كلمة في مكانها');
    notes.push('🔧 قائمة الكلمات المتكررة اتنسخت');
    var planText = top.map(function (w) { return w + ' — في ' + lineHas[w] + ' سطور (' + Math.round(lineHas[w] / ls.length * 100) + '%)' + (echoes.indexOf(w) >= 0 ? ' ⚠️ نوّعها' : ''); }).join('\n');
    return { ok: true, score: score, total: ls.length, echoes: echoes.length, topWord: top.length ? top[0] : '', planText: planText, notes: notes };
  };

  // 520) الصور الحية: صورة بلا alt قارئ الشاشة بيعديها، وصورة مكسورة naturalWidth صفر
  L.liveImages = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على صور الصفحة الحية'] };
    var noAlt = 0, broken = 0, bad = [];
    samples.forEach(function (s) {
      var flags = [];
      if (s.alt === null || s.alt === undefined) { noAlt++; flags.push('بلا alt خالص'); }
      if (s.broken) { broken++; flags.push('مكسورة (ما اتحملتش)'); }
      if (flags.length) bad.push(s.name + ': ' + flags.join('، '));
    });
    var score = clamp10(10 - noAlt - broken * 2);
    var notes = ['صور مفحوصة: ' + samples.length + ' — بلا alt: ' + noAlt + ' — مكسورة: ' + broken];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (broken) notes.push('⚠️ الصورة المكسورة بتسيب فراغ وعلامة خطأ — الزائر بيحس الصفحة مهملة');
    if (noAlt) notes.push('⚠️ alt="" الفارغ مقبول للزخرفية بس، لكن غياب alt خالص بيخلي قارئ الشاشة ينطق اسم الملف');
    if (score >= 9) notes.push('✅ الصور سليمة — كلها محمّلة وموصوفة');
    return { ok: true, score: score, total: samples.length, noAlt: noAlt, broken: broken, notes: notes };
  };

  // 521) أسماء ملفات الوسائط: مسافات وعربي في اسم الملف بيكسروا الروابط والترتيب
  L.mediaNames = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل اسم ملف — مثال: horror-f2-motion-v3.mp4'] };
    var bad = [], fixed = [], seen = {}, dupes = 0;
    ls.forEach(function (name) {
      var flags = [];
      if (/\s/.test(name)) flags.push('مسافات');
      if (/[\u0600-\u06FF]/.test(name)) flags.push('حروف عربية');
      if (/[A-Z]/.test(name)) flags.push('حروف كبيرة');
      if (/\.[a-z0-9]+\.[a-z0-9]+$/i.test(name)) flags.push('امتداد مزدوج');
      if (name.length > 60) flags.push('طويل فوق 60 حرف');
      if (!/-v\d+/i.test(name) && !/\d{4}/.test(name)) flags.push('بلا رقم إصدار أو تاريخ');
      var key = name.toLowerCase();
      if (seen[key]) { dupes++; flags.push('مكرر'); }
      seen[key] = true;
      if (flags.length) bad.push(name + ': ' + flags.join('، '));
      var fx = name.replace(/[\u0600-\u06FF]+/g, 'media').toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9.\-]/g, '-').replace(/-+/g, '-');
      fixed.push(fx);
    });
    var score = clamp10(10 - bad.length - dupes);
    var notes = ['ملفات: ' + ls.length + ' — بأسماء محتاجة تنظيف: ' + bad.length + ' — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (bad.length) notes.push('⚠️ الاسم النضيف: حروف صغيرة وشرطات ورقم إصدار — بيترتب صح وروابطه ما بتتكسرش');
    if (score >= 9) notes.push('✅ الأسماء نضيفة — ترتيب وروابط بأمان');
    notes.push('🔧 الأسماء المنظفة اتنسخت');
    return { ok: true, score: score, total: ls.length, badNames: bad.length, dupes: dupes, fixedText: fixed.join('\n'), notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta99panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 515–521'); h.style.flex = '1';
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

  tool('515) مدقق أطوال الجمل (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nالبطل دخل البير بهدوء. الصوت جاي من تحت الأرض.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق أطوال الجمل'); var o = out(s);
    b.onclick = function () { var r = L.sentenceLengths(t.value); scored(o, r); if (r.ok) copy(r.planText, 'أطوال الجمل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('516) مخطط التحميل الكسول للصور (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صورة — الاسم | KB | فوق/تحت | lazy؟:\nhero.jpg | 180 | فوق | لا'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب خطة التحميل الكسول'); var o = out(s);
    b.onclick = function () { var r = L.lazyPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'وسوم الصور اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('517) مدقق روابط الأقسام الداخلية (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق HTML:\n<a href="#scenes">المشاهد</a> <section id="scenes">'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق روابط الأقسام'); var o = out(s);
    b.onclick = function () { var r = L.anchorAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة الروابط اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('518) مدقق كثافة الكلام (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | كلمات | ثواني:\nF1 | 18 | 8'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق كثافة الكلام'); var o = out(s);
    b.onclick = function () { var r = L.speechDensity(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الكثافة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('519) مدقق صدى الكلمات (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل سطر منطوق:\nالباب اتفتح لوحده\nالباب بيزيق في الضلمة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق صدى الكلمات'); var o = out(s);
    b.onclick = function () { var r = L.keywordEcho(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة الكلمات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('520) فحص الصور على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الصور'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var imgs = document.querySelectorAll('img');
      for (var i = 0; i < imgs.length && samples.length < 200; i++) {
        var im = imgs[i];
        if (wrap.contains(im)) continue;
        samples.push({
          name: 'img' + (im.id ? '#' + im.id : '') + (im.getAttribute('src') ? ' «' + im.getAttribute('src').slice(-25) + '»' : ''),
          alt: im.getAttribute('alt'),
          broken: im.complete && im.naturalWidth === 0 && !!im.getAttribute('src')
        });
      }
      scored(o, L.liveImages(samples));
    };
    s.appendChild(b);
  });

  tool('521) مدقق أسماء ملفات الوسائط (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل اسم ملف:\nhorror-f2-motion-v3.mp4'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق أسماء الملفات'); var o = out(s);
    b.onclick = function () { var r = L.mediaNames(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'الأسماء المنظفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta99drawerSec')) return;
    var sec = el('div'); sec.id = 'ta99drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 515–521');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta99drawerSec')) clearInterval(iv); }, 500);
})();
