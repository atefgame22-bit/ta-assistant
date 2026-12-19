// ta-pro119-v1 — hourly 2026-12-19 Cairo: items 655-661
// 655 unanswered question audit (quality: مدقق الأسئلة بلا إجابة),
// 656 heavy library swap plan (speed: مخطط استبدال المكتبات الثقيلة),
// 657 iframe embed audit (browsing: مدقق تضمينات iframe),
// 658 scene crowding audit (production: مدقق ازدحام الشخصيات في المشهد),
// 659 motion/still balance audit (production: مدقق توازن الحركة والسكون),
// 660 live form submit scan (interface: فحص أزرار إرسال النماذج حي),
// 661 coupon code audit (tools: مدقق أكواد الكوبونات).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro119-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 655) أسئلة بلا إجابة: سؤال في آخر النص بلا رد بيخلي القارئ معلّق، وأسئلة متتالية بتتحول لاستجواب
  L.unansweredQuestionAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق النص — المدقق بيقيس الأسئلة اللي بلا إجابة بعدها'] };
    var sentences = (src.match(/[^.!؟\n]+[.!؟]?/g) || []).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!sentences.length) return { ok: false, notes: ['مفيش جمل مفهومة في النص'] };
    var isQ = sentences.map(function (s) { return /[؟?]\s*$/.test(s); });
    var questions = isQ.filter(Boolean).length;
    var runs = 0, runLen = 0;
    isQ.forEach(function (q) { if (q) { runLen++; if (runLen === 3) runs++; } else runLen = 0; });
    var lastQ = isQ[isQ.length - 1] === true;
    var ratio = questions / sentences.length;
    var ratioHigh = ratio > 0.4 && sentences.length >= 5;
    var score = clamp10(10 - Math.min(runs * 2, 4) - (lastQ ? 3 : 0) - (ratioHigh ? 2 : 0));
    var notes = ['جمل: ' + sentences.length + ' — أسئلة: ' + questions + ' (' + Math.round(ratio * 100) + '%) — تتابعات أسئلة 3+: ' + runs + ' — بينتهي بسؤال: ' + (lastQ ? 'أيوه' : 'لا')];
    if (lastQ) notes.push('🚨 النص بينتهي بسؤال بلا إجابة — القارئ بيخرج معلّق');
    if (runs) notes.push('⚠️ ' + runs + ' تتابع من 3 أسئلة فأكثر — بيبان استجواب مش حكاية');
    if (ratioHigh) notes.push('⚠️ الأسئلة فوق 40% من الجمل — جاوب على بعضها');
    if (score >= 9) notes.push('✅ الأسئلة متوازنة — كل سؤال له رد أو غرض');
    notes.push('🔧 إصلاحات الأسئلة اتنسخت');
    var fixes = [];
    if (lastQ) fixes.push('ضيف إجابة أو خاتمة بعد السؤال الأخير');
    if (runs) fixes.push('اكسر تتابعات الأسئلة بجملة إجابة بينها');
    if (ratioHigh) fixes.push('قلّل الأسئلة تحت 40% من الجمل');
    var planText = fixes.length ? fixes.join('\n') : 'الأسئلة متوازنة — مفيش سؤال معلّق';
    return { ok: true, score: score, sentences: sentences.length, questions: questions, runs: runs, lastQ: lastQ, ratioHigh: ratioHigh, planText: planText, notes: notes };
  };

  // 656) المكتبات الثقيلة: مكتبة 300 KB لتنسيق تاريخ واحد هدر — البديل الخفيف بيكفي
  L.heavyLibSwapPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مكتبة — المكتبة | الحجم KB | الاستخدام (بسيط/متوسط/تقيل) | حجم البديل KB: moment | 300 | بسيط | 5'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var size = num(p[1]);
      if (size === null || size < 0) return;
      var usage = /بسيط/.test(p[2]) ? 'بسيط' : /متوسط/.test(p[2]) ? 'متوسط' : /تقيل|ثقيل/.test(p[2]) ? 'تقيل' : null;
      if (!usage) return;
      var alt = p.length >= 4 ? num(p[3]) : null;
      rows.push({ name: p[0], size: size, usage: usage, alt: alt });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مكتبة مفهومة على الأقل — moment | 300 | بسيط | 5'] };
    var swaps = rows.filter(function (r) { return r.size >= 100 && r.usage === 'بسيط'; });
    var heavyNoAlt = rows.filter(function (r) { return r.size >= 200 && r.usage === 'متوسط' && r.alt === null; });
    var savingKb = swaps.reduce(function (a, r) { return a + (r.size - (r.alt !== null ? r.alt : Math.round(r.size * 0.15))); }, 0);
    var score = clamp10(10 - Math.min(swaps.length * 2, 6) - Math.min(heavyNoAlt.length, 2));
    var notes = ['مكتبات: ' + rows.length + ' — ثقيلة لاستخدام بسيط: ' + swaps.length + ' (توفير الاستبدال ' + savingKb + ' KB) — ثقيلة بلا بديل مدروس: ' + heavyNoAlt.length];
    swaps.slice(0, 4).forEach(function (r) { notes.push('🚨 «' + r.name + '» ' + r.size + ' KB لاستخدام بسيط — بديل خفيف يكفي'); });
    if (heavyNoAlt.length) notes.push('⚠️ مكتبات ثقيلة متوسطة الاستخدام بلا بديل مدروس — ابحث عن بديل أصغر');
    if (score >= 9) notes.push('✅ المكتبات على قد استخدامها — مفيش هدر');
    notes.push('🔧 خطة الاستبدال اتنسخت');
    var planParts = swaps.map(function (r) { var altSize = r.alt !== null ? r.alt : Math.round(r.size * 0.15); return r.name + ': استبدلها ببديل ~' + altSize + ' KB — توفير ' + (r.size - altSize) + ' KB'; });
    heavyNoAlt.forEach(function (r) { planParts.push(r.name + ': ' + r.size + ' KB — ادرس بديلًا أخف أو قسّمها'); });
    var planText = planParts.length ? planParts.join('\n') : 'المكتبات متوازنة — مفيش استبدال مطلوب';
    return { ok: true, score: score, libs: rows.length, swaps: swaps.length, heavyNoAlt: heavyNoAlt.length, savingKb: savingKb, planText: planText, notes: notes };
  };

  // 657) تضمينات iframe: بلا title بتضيع على قارئ الشاشة، وبلا lazy بتأخر الفتح
  L.iframeAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML فيه تضمينات iframe — المدقق بيقيس العنوان والكسل والعزل'] };
    var frames = src.match(/<iframe\b[^>]*>/gi) || [];
    if (!frames.length) return { ok: false, notes: ['مفيش تضمينات iframe في النص — الصق كود التضمين'] };
    function attr(t, name) { var m = t.match(new RegExp(name + '\\s*=\\s*["\']([^"\']*)["\']', 'i')); return m ? m[1] : null; }
    var missingTitle = 0, missingLazy = 0, autoplay = 0, noSandbox = 0, fixed = [];
    frames.forEach(function (t) {
      var title = attr(t, 'title');
      var loading = (attr(t, 'loading') || '').toLowerCase();
      var allow = attr(t, 'allow') || '';
      var frameSrc = attr(t, 'src') || '';
      var hasSandbox = /\bsandbox\b/i.test(t);
      if (!title) missingTitle++;
      if (loading !== 'lazy') missingLazy++;
      if (/autoplay/i.test(allow)) autoplay++;
      if (/^https?:\/\//i.test(frameSrc) && !hasSandbox) noSandbox++;
      fixed.push('<iframe src="' + frameSrc + '" title="' + (title || 'محتوى مضمّن') + '" loading="lazy" sandbox="allow-scripts allow-same-origin"></iframe>');
    });
    var score = clamp10(10 - Math.min(missingTitle * 2, 4) - Math.min(missingLazy, 2) - Math.min(autoplay * 2, 4) - Math.min(noSandbox, 2));
    var notes = ['تضمينات: ' + frames.length + ' — بلا عنوان: ' + missingTitle + ' — بلا lazy: ' + missingLazy + ' — تشغيل تلقائي مسموح: ' + autoplay + ' — خارجية بلا sandbox: ' + noSandbox];
    if (missingTitle) notes.push('🚨 iframe بلا title — قارئ الشاشة بينطقه «إطار» وخلاص');
    if (autoplay) notes.push('🚨 تشغيل تلقائي مسموح في التضمين — صوت مفاجئ بيطفّش الزائر');
    if (missingLazy) notes.push('⚠️ تضمين بلا loading="lazy" — بيأخر فتح الصفحة');
    if (noSandbox) notes.push('⚠️ تضمين خارجي بلا sandbox — اعزله عن صفحتك');
    if (score >= 9) notes.push('✅ التضمينات سليمة — معنونة وكسولة ومعزولة');
    notes.push('🔧 التضمينات المصححة اتنسخت');
    var planText = fixed.join('\n');
    return { ok: true, score: score, frames: frames.length, missingTitle: missingTitle, missingLazy: missingLazy, autoplay: autoplay, noSandbox: noSandbox, planText: planText, notes: notes };
  };

  // 658) ازدحام المشهد: خمس شخصيات في مشهد شورت بيضيّعوا التركيز، والبطل الغايب عن الذروة بيكسر القصة
  L.sceneCrowdingAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | الشخصيات بفواصل | ذروة؟: 1 | أحمد، سارة | لا'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2) return;
      var chars = p[1].split(/[،,]/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (!chars.length) return;
      var climax = p.length >= 3 && /ذروة|أيوه|ايوه|نعم|yes/i.test(p[2]);
      scenes.push({ chars: chars, climax: climax });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — 1 | أحمد، سارة | لا'] };
    var crowded = scenes.filter(function (s) { return s.chars.length > 4; }).length;
    var freq = {};
    scenes.forEach(function (s) { s.chars.forEach(function (c) { freq[c] = (freq[c] || 0) + 1; }); });
    var hero = null, heroCount = 0;
    Object.keys(freq).forEach(function (c) { if (freq[c] > heroCount) { heroCount = freq[c]; hero = c; } });
    var singletons = scenes.length >= 3 ? Object.keys(freq).filter(function (c) { return freq[c] === 1; }).length : 0;
    var climaxScenes = scenes.filter(function (s) { return s.climax; });
    var heroAbsentClimax = climaxScenes.length > 0 && !climaxScenes.some(function (s) { return s.chars.indexOf(hero) >= 0; });
    var score = clamp10(10 - Math.min(crowded * 2, 4) - Math.min(singletons, 3) - (heroAbsentClimax ? 3 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — مزدحمة فوق 4 شخصيات: ' + crowded + ' — شخصيات بظهور وحيد: ' + singletons + ' — البطل «' + hero + '» غايب عن الذروة: ' + (heroAbsentClimax ? 'أيوه' : 'لا')];
    if (crowded) notes.push('🚨 ' + crowded + ' مشهد فيه أكتر من 4 شخصيات — التركيز بيضيع في الزحمة');
    if (heroAbsentClimax) notes.push('🚨 البطل غايب عن مشهد الذروة — الذروة بلا صاحبها');
    if (singletons) notes.push('⚠️ ' + singletons + ' شخصية بتظهر مرة واحدة — ادّيها دور أو احذفها');
    if (score >= 9) notes.push('✅ المشاهد متوازنة — تركيز واضح وبطل حاضر في الذروة');
    notes.push('🔧 خطة تخفيف الازدحام اتنسخت');
    var planParts = [];
    if (crowded) planParts.push('قلّل شخصيات المشاهد المزدحمة لأربعة على الأكثر');
    if (heroAbsentClimax) planParts.push('احضر «' + hero + '» في مشهد الذروة');
    if (singletons) planParts.push('الشخصيات وحيدة الظهور: ادّيها دورًا أو احذفها');
    var planText = planParts.length ? planParts.join('\n') : 'المشاهد متوازنة — مفيش ازدحام';
    return { ok: true, score: score, scenes: scenes.length, crowded: crowded, singletons: singletons, hero: hero, heroAbsentClimax: heroAbsentClimax, planText: planText, notes: notes };
  };

  // 659) الحركة والسكون: حركة متواصلة بتجهد العين، وسكون طويل بيملل
  L.motionStillBalance = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | متحرك أو ساكن: 1 | متحرك'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2) return;
      var v = p.slice(1).join(' ');
      if (/متحرك|حركة/.test(v)) scenes.push('متحرك'); else if (/ساكن|ثابت/.test(v)) scenes.push('ساكن');
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — 1 | متحرك'] };
    var motion = scenes.filter(function (s) { return s === 'متحرك'; }).length;
    var motionPct = Math.round(motion / scenes.length * 100);
    var motionRuns = 0, stillRuns = 0, runLen = 1;
    for (var i = 1; i <= scenes.length; i++) {
      if (i < scenes.length && scenes[i] === scenes[i - 1]) runLen++;
      else {
        if (scenes[i - 1] === 'متحرك' && runLen >= 4) motionRuns++;
        if (scenes[i - 1] === 'ساكن' && runLen >= 3) stillRuns++;
        runLen = 1;
      }
    }
    var extreme = scenes.length >= 5 && (motionPct >= 90 || motionPct <= 10);
    var score = clamp10(10 - Math.min(motionRuns * 2, 4) - Math.min(stillRuns * 2, 4) - (extreme ? 2 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — متحركة: ' + motion + ' (' + motionPct + '%) — تتابعات حركة 4+: ' + motionRuns + ' — تتابعات سكون 3+: ' + stillRuns];
    if (motionRuns) notes.push('⚠️ تتابع حركة طويل — العين بتتعب، اكسره بلحظة سكون');
    if (stillRuns) notes.push('⚠️ تتابع سكون طويل — الإيقاع بينام، حرّك مشهدًا');
    if (extreme) notes.push('🚨 الشورت كله ' + (motionPct >= 90 ? 'حركة' : 'سكون') + ' تقريبًا — التوازن ضايع');
    if (score >= 9) notes.push('✅ التوازن سليم — حركة وسكون بيتنفسوا مع بعض');
    notes.push('🔧 خطة التوازن اتنسخت');
    var planParts = [];
    if (motionRuns) planParts.push('اكسر تتابعات الحركة الطويلة بلقطة ساكنة');
    if (stillRuns) planParts.push('حرّك مشهدًا في تتابعات السكون الطويلة');
    if (extreme) planParts.push('وازن نسبة الحركة والسكون بعيدًا عن الطرفين');
    var planText = planParts.length ? planParts.join('\n') : 'التوازن سليم — حركة وسكون متناوبين';
    return { ok: true, score: score, scenes: scenes.length, motion: motion, motionPct: motionPct, motionRuns: motionRuns, stillRuns: stillRuns, extreme: extreme, planText: planText, notes: notes };
  };

  // 660) أزرار الإرسال: نموذج بزرّي إرسال بيلخبط، وبلا زر إرسال ما بيتبعتش
  L.liveFormSubmitScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على نماذج الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش نماذج في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var noSubmit = 0, dupSubmit = 0, disabled = 0, problems = [];
    samples.forEach(function (s) {
      if (s.submitCount === 0) { noSubmit++; problems.push(s.id + ': نموذج بلا زر إرسال — ما بيتبعتش'); }
      if (s.submitCount > 1) { dupSubmit++; problems.push(s.id + ': ' + s.submitCount + ' أزرار إرسال — زر واحد واضح يكفي'); }
      if (s.hasDisabledSubmit) { disabled++; problems.push(s.id + ': زر الإرسال معطّل — اتأكد إن فيه سبب باين للمستخدم'); }
    });
    var score = clamp10(10 - Math.min(noSubmit * 3, 6) - Math.min(dupSubmit * 2, 4) - Math.min(disabled, 2));
    var notes = ['نماذج مفحوصة: ' + samples.length + ' — بلا إرسال: ' + noSubmit + ' — إرسال مكرر: ' + dupSubmit + ' — إرسال معطّل: ' + disabled];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ النماذج سليمة — كل نموذج بزر إرسال واحد شغال');
    notes.push('🔧 قائمة إصلاح النماذج اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'كل النماذج سليمة';
    return { ok: true, score: score, total: samples.length, noSubmit: noSubmit, dupSubmit: dupSubmit, disabled: disabled, planText: planText, notes: notes };
  };

  // 661) أكواد الكوبونات: كود منتهي أو خصم فوق 90% بيوقع ثقة العميل أو بيخسرك
  L.couponAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل كوبون — الكود | نسبة الخصم % | تاريخ الانتهاء: SAVE20 | 20 | 2026-12-31 (وسطر اختياري: اليوم | 2026-12-19)'] };
    var today = null;
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p[0] === 'اليوم' && p[1]) { today = digits(p[1]); return; }
      if (p.length < 3 || !p[0]) return;
      rows.push({ code: p[0], discount: num(p[1]), expiry: digits(p[2]) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج كوبون مفهوم على الأقل — SAVE20 | 20 | 2026-12-31'] };
    if (!today) { var d = new Date(); today = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    var valid = 0, invalid = 0, expired = 0, suspicious = 0, dupes = 0, bad = [], seen = {}, cleaned = [];
    rows.forEach(function (r) {
      var codeOk = /^[A-Za-z0-9-]{4,20}$/.test(r.code);
      var discOk = r.discount !== null && r.discount > 0 && r.discount <= 100;
      var dateOk = /^\d{4}-\d{2}-\d{2}$/.test(r.expiry);
      if (!codeOk || !discOk || !dateOk) {
        invalid++;
        bad.push('«' + r.code + '»: ' + (!codeOk ? 'صيغة كود غلط (4–20 حرفًا/رقمًا)' : !discOk ? 'نسبة خصم مستحيلة' : 'تاريخ انتهاء مش مفهوم'));
        return;
      }
      valid++;
      if (r.discount > 90) { suspicious++; bad.push('«' + r.code + '»: خصم ' + r.discount + '% — فوق 90% مشبوه، اتأكد إنه مقصود'); }
      if (r.expiry < today) { expired++; bad.push('«' + r.code + '»: منتهي من ' + r.expiry); }
      var key = r.code.toUpperCase();
      if (seen[key]) { dupes++; bad.push('«' + r.code + '»: مكرر'); }
      seen[key] = true;
      cleaned.push(key + ' | ' + r.discount + '% | حتى ' + r.expiry);
    });
    var score = clamp10(10 - Math.min(expired * 2, 4) - Math.min(suspicious * 2, 4) - Math.min(invalid * 2, 4) - Math.min(dupes, 2));
    var notes = ['كوبونات: ' + rows.length + ' — صالحة: ' + valid + ' — منتهية: ' + expired + ' — خصم مشبوه فوق 90%: ' + suspicious + ' — غير صالحة: ' + invalid + ' — مكررة: ' + dupes + ' (اليوم: ' + today + ')'];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ الكوبونات سليمة — صالحة وخصوماتها معقولة');
    var planText = cleaned.join('\n');
    if (planText) notes.push('🔧 الكوبونات المنظفة اتنسخت');
    return { ok: true, score: score, total: rows.length, valid: valid, invalid: invalid, expired: expired, suspicious: suspicious, dupes: dupes, today: today, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta119panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 655–661'); h.style.flex = '1';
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

  tool('655) مدقق الأسئلة بلا إجابة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nذهب الولد إلى السوق. هل اشترى الخبز؟ نعم اشتراه.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الأسئلة'); var o = out(s);
    b.onclick = function () { var r = L.unansweredQuestionAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'إصلاحات الأسئلة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('656) مخطط استبدال المكتبات الثقيلة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مكتبة — المكتبة | KB | الاستخدام | البديل KB:\nmoment | 300 | بسيط | 5'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب الاستبدال'); var o = out(s);
    b.onclick = function () { var r = L.heavyLibSwapPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الاستبدال اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('657) مدقق تضمينات iframe (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق كود التضمين:\n<iframe src="https://example.com/map"></iframe>'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التضمينات'); var o = out(s);
    b.onclick = function () { var r = L.iframeAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'التضمينات المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('658) مدقق ازدحام الشخصيات في المشهد (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الشخصيات | ذروة؟:\n1 | أحمد، سارة | لا'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الازدحام'); var o = out(s);
    b.onclick = function () { var r = L.sceneCrowdingAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة تخفيف الازدحام اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('659) مدقق توازن الحركة والسكون (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | متحرك/ساكن:\n1 | متحرك\n2 | ساكن'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الحركة والسكون'); var o = out(s);
    b.onclick = function () { var r = L.motionStillBalance(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التوازن اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('660) فحص أزرار إرسال النماذج على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص النماذج'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta119drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var forms = document.querySelectorAll('form');
      for (var i = 0; i < forms.length && samples.length < 40; i++) {
        var f = forms[i];
        if (skip(f)) continue;
        var submits = f.querySelectorAll('button[type="submit"], input[type="submit"], button:not([type])');
        var hasDisabled = false;
        for (var j = 0; j < submits.length; j++) { if (submits[j].disabled) hasDisabled = true; }
        samples.push({ id: f.id || ('form-' + (i + 1)), submitCount: submits.length, hasDisabledSubmit: hasDisabled });
      }
      var r = L.liveFormSubmitScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح النماذج اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('661) مدقق أكواد الكوبونات (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل كوبون — الكود | الخصم % | الانتهاء:\nSAVE20 | 20 | 2026-12-31'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الكوبونات'); var o = out(s);
    b.onclick = function () { var r = L.couponAudit(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'الكوبونات المنظفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta119drawerSec')) return;
    var sec = el('div'); sec.id = 'ta119drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 655–661');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta119drawerSec')) clearInterval(iv); }, 500);
})();
