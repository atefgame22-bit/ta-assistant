// ta-pro101-v1 — hourly 2026-12-18 14:26 Cairo: items 529-535
// 529 instruction clarity audit (quality: مدقق وضوح التعليمات),
// 530 image quality planner (speed: مخطط جودة الصور),
// 531 Open Graph tag audit (browsing: مدقق وسوم Open Graph),
// 532 on-screen text timing audit (production: مدقق توقيت النصوص على الشاشة),
// 533 audio transition audit (production: مدقق انتقالات الصوت),
// 534 live font size scan (interface: فحص أحجام الخطوط حي),
// 535 email list audit (tools: مدقق البريد الإلكتروني).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro101-v1';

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
    return String(w || '').replace(/[^\u0600-\u06FFa-zA-Z0-9]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
  }
  function hasArabic(s) { return /[\u0600-\u06FF]/.test(String(s || '')); }

  // 529) وضوح التعليمات: خطوة بلا فعل أمر في أولها بتتقرأ خبر مش أمر، و3 أفعال في خطوة واحدة بتلخبط التنفيذ
  var VERBS = ['افتح', 'اضغط', 'اكتب', 'اختر', 'انتظر', 'انسخ', 'الصق', 'شغّل', 'أوقف', 'حمّل', 'ارفع', 'انشر', 'راجع', 'قارن', 'احذف', 'أضف', 'حدّد', 'تأكد', 'ادخل', 'سجّل', 'ابدأ', 'أنهِ',
    'open', 'click', 'write', 'choose', 'wait', 'copy', 'paste', 'run', 'stop', 'upload', 'publish', 'check', 'delete', 'add', 'select', 'enter', 'start'];
  function verbKey(w) { return normWord(w).replace(/[\u064B-\u0652]/g, ''); }
  var VERBSET = {};
  VERBS.forEach(function (v) { VERBSET[verbKey(v)] = true; });
  function isVerb(w) {
    var k = verbKey(w);
    if (VERBSET[k]) return true;
    if (k.length > 2 && (k.charAt(0) === 'و' || k.charAt(0) === 'ف') && VERBSET[k.slice(1)]) return true;
    return false;
  }
  L.instructionAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل خطوة — ابدأ كل خطوة بفعل أمر: افتح صفحة الإعدادات'] };
    var steps = ls.map(function (ln) { return ln.replace(/^[-•*]\s*/, '').replace(/^\d+\s*[.)\-:]\s*/, '').trim(); }).filter(Boolean);
    if (!steps.length) return { ok: false, notes: ['محتاج خطوة واحدة على الأقل — افتح صفحة الإعدادات'] };
    var vagueSteps = 0, multiAction = 0, longSteps = 0, vagueWords = 0, vagueIdx = {};
    steps.forEach(function (st, i) {
      var words = st.split(/\s+/).filter(Boolean);
      var keys = words.map(verbKey);
      if (!words.length || !isVerb(words[0])) { vagueSteps++; vagueIdx[i] = true; }
      var verbCount = words.filter(isVerb).length;
      if (verbCount >= 3) multiAction++;
      if (words.length > 20) longSteps++;
      for (var j = 0; j < keys.length; j++) {
        var k = keys[j];
        if (k === 'كده' || k === 'بسرعه' || k === 'الخ' || k === 'etc') vagueWords++;
        else if (k === 'اي' && keys[j + 1] === 'حاجه') { vagueWords++; j++; }
      }
    });
    var score = clamp10(10 - Math.min(vagueSteps, 3) - Math.min(multiAction, 2) - Math.min(longSteps, 2) - Math.min(vagueWords, 2));
    var notes = ['خطوات: ' + steps.length + ' — خطوات غامضة البداية: ' + vagueSteps + ' — خطوات متعددة الأفعال: ' + multiAction + ' — خطوات طويلة: ' + longSteps + ' — كلمات غامضة: ' + vagueWords];
    if (vagueSteps) notes.push('🚨 خطوة بلا فعل أمر في أولها بتتقرأ وصف مش تعليمة — ابدأ بـ افتح/اضغط/اكتب');
    if (multiAction) notes.push('⚠️ خطوة فيها 3 أفعال أو أكتر — قسّمها، كل خطوة فعل واحد عشان التنفيذ ما يتلخبطش');
    if (longSteps) notes.push('⚠️ خطوة فوق 20 كلمة — الطول بيخبي الفعل الأساسي، اختصر أو قسّم');
    if (vagueWords) notes.push('⚠️ كلمات غامضة زي «كده» و«بسرعة» و«أي حاجة» — حدّد المقصود برقم أو اسم واضح');
    if (score >= 9) notes.push('✅ التعليمات واضحة — كل خطوة فعل أمر واحد محدد');
    notes.push('🔧 الخطوات المرقمة اتنسخت');
    var planText = steps.map(function (st, i) { return (i + 1) + '. ' + st + (vagueIdx[i] ? ' (حدّد فعل أمر واضح)' : ''); }).join('\n');
    return { ok: true, score: score, steps: steps.length, vagueSteps: vagueSteps, multiAction: multiAction, longSteps: longSteps, vagueWords: vagueWords, planText: planText, notes: notes };
  };

  // 530) جودة الصور: جودة فوق 85 بتزوّد الحجم بلا فرق يتشاف، وتحت 60 التشويه بيبان على وشوش الناس
  L.imageQualityPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل صورة — الاسم | العرض px | الجودة % | الحجم KB: hero | 1200 | 80 | 200'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) { invalid++; return; }
      var width = num(p[1]), quality = num(p[2]), size = num(p[3]);
      if (width === null || quality === null || size === null || width <= 0 || quality <= 0 || quality > 100 || size < 0) { invalid++; return; }
      rows.push({ name: p[0], width: width, quality: quality, size: size });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج صورة مفهومة على الأقل — hero | 1200 | 80 | 200'] };
    var waste = 0, distortion = 0, oversized = 0, heavy = 0, totalSaving = 0, bad = [];
    rows.forEach(function (r) {
      r.saving = 0;
      if (r.quality > 85) { waste++; r.saving = Math.round(r.size * (1 - 80 / r.quality)); totalSaving += r.saving; bad.push('«' + r.name + '» جودة ' + r.quality + '% — فوق 85 الحجم بيزيد بلا فرق يتشاف، النزول لـ 80 بيوفّر ~' + r.saving + ' KB'); }
      if (r.quality < 60) { distortion++; bad.push('«' + r.name + '» جودة ' + r.quality + '% — تحت 60 التشويه بيبان، ارفعها لـ 80'); }
      if (r.width > 1920) { oversized++; bad.push('«' + r.name + '» عرض ' + r.width + 'px — أكبر من أي شاشة عرض، صغّرها لـ 1920 أو أقل'); }
      if (r.size > 500) { heavy++; bad.push('«' + r.name + '» حجمها ' + r.size + ' KB — فوق 500 بتتقل الصفحة، اضغط أو حوّل WebP'); }
    });
    var score = clamp10(10 - Math.min(waste, 3) - Math.min(distortion, 2) - Math.min(oversized, 2) - Math.min(heavy, 2));
    var notes = ['صور: ' + rows.length + ' — هدر جودة فوق 85: ' + waste + ' — تشويه تحت 60: ' + distortion + ' — عرض زايد: ' + oversized + ' — حجم تقيل: ' + heavy + ' — توفير متوقع: ' + totalSaving + ' KB'];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (waste) notes.push('⚠️ الجودة 80 هي نقطة التوازن — العين ما بتفرّقش فوقها والحجم بيفرق كتير');
    if (score >= 9) notes.push('✅ الصور متوازنة — جودة 80 وحجم خفيف بلا تشويه');
    notes.push('🔧 خطة الجودة اتنسخت');
    var planText = rows.map(function (r) {
      return r.name + ' | ' + r.width + 'px | جودة ' + r.quality + '% ← 80%' + (r.saving ? ' (توفير ~' + r.saving + ' KB)' : '') + ' | ' + r.size + ' KB';
    }).join('\n') + '\nإجمالي التوفير المتوقع: ' + totalSaving + ' KB';
    return { ok: true, score: score, images: rows.length, waste: waste, distortion: distortion, oversized: oversized, heavy: heavy, totalSaving: totalSaving, planText: planText, notes: notes };
  };

  // 531) وسوم Open Graph: رابط بلا og:image بيتنشر عاري في فيسبوك وواتساب، والوصف بره 50–200 بيتقص أو بيتهمل
  L.ogAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML الصفحة أو جزء الـ <head> — المدقق بيقيس وسوم og وtwitter'] };
    var found = {}, m;
    var metaRe = /<meta\b[^>]*>/gi;
    while ((m = metaRe.exec(src)) !== null) {
      var tag = m[0];
      var km = tag.match(/\b(?:property|name)\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      var cm = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      if (!km || !cm) continue;
      var key = String(km[1] != null ? km[1] : km[2] || '').toLowerCase().trim();
      var val = String(cm[1] != null ? cm[1] : cm[2] || '').trim();
      if (key && !(key in found)) found[key] = val;
    }
    var title = found['og:title'] || '', desc = found['og:description'] || '', image = found['og:image'] || '';
    var url = found['og:url'] || '', type = found['og:type'] || '', twitter = found['twitter:card'] || '';
    var missingTitle = !title, missingDescription = !desc, missingImage = !image, missingTwitter = !twitter;
    var imageNotHttps = !!image && !/^https:\/\//i.test(image);
    var descBadLength = !!desc && (desc.length > 200 || desc.length < 50);
    var titleTooLong = !!title && title.length > 60;
    var score = clamp10(10 - (missingTitle ? 2 : 0) - (missingDescription ? 2 : 0) - (missingImage ? 2 : 0) - (imageNotHttps ? 1 : 0) - (descBadLength ? 1 : 0) - (titleTooLong ? 1 : 0) - (missingTwitter ? 1 : 0));
    var notes = ['og:title: ' + (missingTitle ? 'غايب' : 'موجود (' + title.length + ' حرف)') + ' — og:description: ' + (missingDescription ? 'غايب' : 'موجود (' + desc.length + ' حرف)') + ' — og:image: ' + (missingImage ? 'غايب' : 'موجود') + ' — twitter:card: ' + (missingTwitter ? 'غايب' : 'موجود')];
    if (missingTitle) notes.push('🚨 og:title غايب — المنصات هتخترع عنوان من الصفحة وغالبًا هيطلع غلط');
    if (missingDescription) notes.push('🚨 og:description غايب — الرابط بيتنشر بلا سطر يشد القارئ');
    if (missingImage) notes.push('🚨 og:image غايب — الرابط بيظهر عاري بلا صورة في فيسبوك وواتساب');
    if (imageNotHttps) notes.push('⚠️ og:image مش https — منصات كتير بترفض الصورة غير الآمنة');
    if (descBadLength) notes.push('⚠️ طول الوصف ' + desc.length + ' حرف — المظبوط بين 50 و200، بره كده بيتقص أو بيتهمل');
    if (titleTooLong) notes.push('⚠️ العنوان ' + title.length + ' حرف — فوق 60 بيتقص في بطاقة المشاركة');
    if (missingTwitter) notes.push('⚠️ twitter:card غايب — الرابط على X بيظهر صغير بدل بطاقة كبيرة');
    if (score >= 9) notes.push('✅ وسوم المشاركة كاملة — الرابط بيتنشر بصورة وعنوان ووصف مظبوطين');
    notes.push('🔧 بلوك الوسوم المصحح اتنسخ');
    function esc(v) { return String(v).replace(/"/g, '&quot;'); }
    var planText = [
      '<meta property="og:title" content="' + esc(title || 'عنوان الصفحة') + '">',
      '<meta property="og:description" content="' + esc(desc || 'وصف الصفحة في سطرين يشد القارئ ويشرح المحتوى') + '">',
      '<meta property="og:image" content="' + esc(image || 'https://example.com/og-image.jpg') + '">',
      '<meta property="og:url" content="' + esc(url || 'https://example.com/') + '">',
      '<meta property="og:type" content="' + esc(type || 'website') + '">',
      '<meta name="twitter:card" content="' + esc(twitter || 'summary_large_image') + '">'
    ].join('\n');
    return { ok: true, score: score, missingTitle: missingTitle, missingDescription: missingDescription, missingImage: missingImage, imageNotHttps: imageNotHttps, descBadLength: descBadLength, titleTooLong: titleTooLong, missingTwitter: missingTwitter, titleLen: title.length, descLen: desc.length, planText: planText, notes: notes };
  };

  // 532) توقيت النصوص على الشاشة: نص بيظهر بعد نطق الكلمة بيضيّع لحظته، وأقصر من زمن قراءته بيعدي قبل ما يتقرأ
  L.screenTextTiming = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل نص — النص | بداية الظهور ث | مدة العرض ث | بداية نطق الكلمة ث: اشترك في القناة | 1 | 1.5 | 1'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) { invalid++; return; }
      var start = num(p[1]), duration = num(p[2]), speech = num(p[3]);
      if (start === null || duration === null || speech === null || start < 0 || duration <= 0 || speech < 0) { invalid++; return; }
      var words = p[0].split(/\s+/).filter(Boolean).length;
      rows.push({ text: p[0], words: words, start: start, duration: duration, speech: speech });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج نص مفهوم على الأقل — اشترك في القناة | 1 | 1.5 | 1'] };
    var late = 0, tooShort = 0, lingering = 0, bad = [];
    rows.forEach(function (r, i) {
      var need = r.words / 3.5;
      if (r.start > r.speech + 0.3 + 1e-9) { late++; bad.push('نص ' + (i + 1) + ' «' + r.text + '» بيظهر عند ' + r.start + ' ث والنطق بدأ ' + r.speech + ' ث — متأخر ' + r1(r.start - r.speech) + ' ث عن كلمته'); }
      if (r.duration + 1e-9 < need) { tooShort++; bad.push('نص ' + (i + 1) + ' «' + r.text + '» معروض ' + r.duration + ' ث و' + r.words + ' كلمات محتاجة ' + r1(need) + ' ث قراءة — بيعدي قبل ما يتقرأ'); }
      if (r.duration > 6) { lingering++; bad.push('نص ' + (i + 1) + ' «' + r.text + '» قاعد ' + r.duration + ' ث — فوق 6 بيتحول لزحمة على الشاشة'); }
    });
    var score = clamp10(10 - Math.min(late, 3) - Math.min(tooShort, 3) - Math.min(lingering, 2));
    var notes = ['نصوص: ' + rows.length + ' — متأخرة عن النطق: ' + late + ' — قصيرة على القراءة: ' + tooShort + ' — ممتدة فوق 6 ثوانٍ: ' + lingering];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (late) notes.push('⚠️ النص لازم يظهر مع نطق كلمته أو قبلها بلمحة — التأخير بيكسر الربط بين العين والودن');
    if (tooShort) notes.push('⚠️ سرعة القراءة المريحة ~3.5 كلمة/ثانية — ادي كل نص زمن كلماته على الأقل');
    if (score >= 9) notes.push('✅ التوقيت مظبوط — كل نص بيظهر مع كلمته وبيقعد زمن قراءته');
    notes.push('🔧 التوقيتات المصححة اتنسخت');
    var planText = rows.map(function (r) {
      return r.text + ' | ' + r.speech + ' | ' + Math.max(1.2, r1(r.words / 3.5)) + ' | ' + r.speech;
    }).join('\n');
    return { ok: true, score: score, cues: rows.length, late: late, tooShort: tooShort, lingering: lingering, planText: planText, notes: notes };
  };

  // 533) انتقالات الصوت: قفزة فوق 6dB بقطع حاد بتخض الودن، والصمت الطويل في النص بيبان عطل مش وقفة
  L.audioTransitionAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | مستوى الصوت dB | الانتقال (قطع/تلاشي/صمت) | مدة الانتقال ث: مشهد 1 | -16 | تلاشي | 0.3'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var level = num(p[1]);
      if (level === null) { invalid++; return; }
      var tr = p[2] || '';
      var kind = /صمت|silence/i.test(tr) ? 'silence' : /تلاشي|fade/i.test(tr) ? 'fade' : /قطع|cut/i.test(tr) ? 'cut' : 'other';
      var dur = p.length >= 4 ? num(p[3]) : 0;
      rows.push({ scene: p[0], level: level, kind: kind, dur: dur === null ? 0 : dur });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — مشهد 1 | -16 | تلاشي | 0.3'] };
    var hardJump = 0, severeJump = 0, longSilence = 0, maxJump = 0, bad = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (r.kind === 'silence' && r.dur > 1.2 && i < rows.length - 1) {
        longSilence++;
        bad.push('«' + r.scene + '» صمت ' + r.dur + ' ث في نص الفيديو — فوق 1.2 بيبان عطل مش وقفة مقصودة');
      }
      if (i === 0) continue;
      var jump = Math.abs(r.level - rows[i - 1].level);
      if (jump > maxJump) maxJump = jump;
      if (r.kind === 'cut' && jump > 6) {
        hardJump++;
        bad.push('من «' + rows[i - 1].scene + '» لـ «' + r.scene + '» قفزة ' + r1(jump) + 'dB بقطع حاد — الودن بتتخض');
        if (jump > 10) severeJump++;
      }
    }
    var score = clamp10(10 - Math.min(hardJump, 3) - Math.min(severeJump, 2) - Math.min(longSilence, 2));
    var notes = ['مشاهد: ' + rows.length + ' — قفزات حادة مع قطع: ' + hardJump + ' — قفزات شديدة: ' + severeJump + ' — صمت طويل: ' + longSilence + ' — أكبر قفزة: ' + r1(maxJump) + ' dB'];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (hardJump) notes.push('⚠️ أي قفزة فوق 6dB محتاجة تلاشي 0.3 ث على الأقل وتدرج مستوى 3dB بالكتير كل مشهد');
    if (severeJump) notes.push('🚨 قفزة فوق 10dB بقطع — دي خضة صوتية، المشاهد بيوطي أو بيمشي');
    if (score >= 9) notes.push('✅ الانتقالات ناعمة — المستويات متدرجة بلا خضات');
    notes.push('🔧 المستويات الممهدة اتنسخت');
    var smoothed = [];
    rows.forEach(function (r, i) {
      if (i === 0) { smoothed.push(r.level); return; }
      var diff = r.level - smoothed[i - 1];
      smoothed.push(smoothed[i - 1] + Math.max(-3, Math.min(3, diff)));
    });
    var planText = rows.map(function (r, i) {
      return r.scene + ' | ' + r1(smoothed[i]) + ' dB | ' + (i === 0 ? 'بداية | 0' : 'تلاشي | 0.3');
    }).join('\n');
    return { ok: true, score: score, scenes: rows.length, hardJump: hardJump, severeJump: severeJump, longSilence: longSilence, maxJump: r1(maxJump), planText: planText, notes: notes };
  };

  // 534) أحجام الخطوط حي: خط تحت 12px بيتصغر لدرجة التعب على موبايل، وتحت 10 بيبقى ديكور مش نص
  L.liveFontSize = function (samples) {
    if (!Array.isArray(samples) || !samples.length) return { ok: false, notes: ['الفحص بيشتغل على نصوص الصفحة الحية'] };
    var fails = 0, severe = 0, smallest = null, bad = [];
    samples.forEach(function (s) {
      var size = typeof s.sizePx === 'number' ? s.sizePx : parseFloat(s.sizePx);
      if (isNaN(size)) return;
      if (smallest === null || size < smallest) smallest = size;
      if (size < 12) {
        fails++;
        var sev = size < 10;
        if (sev) severe++;
        bad.push(s.name + ': خط ' + r1(size) + 'px' + (sev ? ' — تحت 10 بيبقى ديكور مش نص' : ' — تحت 12 بيتعب العين على موبايل'));
      }
    });
    var score = clamp10(10 - Math.min(fails, 4) - Math.min(severe, 3));
    var notes = ['نصوص مفحوصة: ' + samples.length + ' — تحت 12px: ' + fails + ' — شديدة تحت 10px: ' + severe + (smallest !== null ? ' — أصغر خط: ' + r1(smallest) + 'px' : '')];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (fails) notes.push('⚠️ الحل: كبّر النصوص الصغيرة لـ 12px على الأقل، والنص الأساسي 14–16px');
    if (score >= 9) notes.push('✅ الأحجام مريحة — كل نص بيقرأ بلا زوم');
    notes.push('🔧 قائمة التكبير اتنسخت');
    var planText = fails ? bad.map(function (b) { return b + ' ← كبّره لـ 12px+'; }).join('\n') : 'كل النصوص 12px فأكبر — لا تكبير مطلوب';
    return { ok: true, score: score, total: samples.length, fails: fails, severe: severe, smallest: smallest === null ? null : r1(smallest), planText: planText, notes: notes };
  };

  // 535) البريد الإلكتروني: عنوان غلط واحد في قائمة إرسال بيبوّظ سمعة النطاق، والمكرر بيبعت لنفس الشخص مرتين
  var ROLE = { info: 1, admin: 1, support: 1, sales: 1, contact: 1 };
  function emailValid(e) {
    if (/\s/.test(e)) return false;
    if (!/^[\x00-\x7F]+$/.test(e)) return false;
    var parts = e.split('@');
    if (parts.length !== 2) return false;
    var local = parts[0], domain = parts[1];
    if (!local || !domain) return false;
    if (local.charAt(0) === '.' || local.charAt(local.length - 1) === '.' || local.indexOf('..') >= 0) return false;
    var labels = domain.split('.');
    if (labels.length < 2) return false;
    for (var i = 0; i < labels.length; i++) { if (!/^[a-zA-Z0-9-]+$/.test(labels[i])) return false; }
    if (!/^[a-zA-Z]{2,}$/.test(labels[labels.length - 1])) return false;
    return true;
  }
  L.emailAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر أو فاصلة لكل إيميل — مثال: name@example.com'] };
    var tokens = src.split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج إيميل واحد على الأقل — name@example.com'] };
    var invalid = 0, dupes = 0, role = 0, seen = {}, clean = [], bad = [];
    tokens.forEach(function (tk) {
      if (!emailValid(tk)) { invalid++; bad.push('«' + tk + '» مش عنوان صالح — راجع @ والنقط والنطاق'); return; }
      var low = tk.toLowerCase();
      if (seen[low]) { dupes++; bad.push('«' + tk + '» مكرر — الإرسال هيوصل لنفس الشخص مرتين'); return; }
      seen[low] = true;
      clean.push(low);
      if (ROLE[low.split('@')[0]]) { role++; bad.push('«' + low + '» عنوان دور عام — غالبًا بيروح لصندوق مشترك مش شخص'); }
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(dupes, 2) - Math.min(role, 1));
    var notes = ['إيميلات: ' + tokens.length + ' — صالحة فريدة: ' + clean.length + ' — غير صالحة: ' + invalid + ' — مكررة: ' + dupes + ' — عناوين أدوار: ' + role];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (invalid) notes.push('⚠️ العناوين غير الصالحة بتزوّد الارتداد وبتضر سمعة نطاق الإرسال — احذفها قبل أي حملة');
    if (role) notes.push('⚠️ عناوين الأدوار (info/admin/support) ردّها بطيء غالبًا — دوّر على عنوان شخصي لو متاح');
    if (score >= 9) notes.push('✅ القائمة نضيفة — كل عنوان صالح وفريد');
    notes.push('🔧 القائمة المنظفة اتنسخت');
    return { ok: true, score: score, total: tokens.length, valid: clean.length, invalid: invalid, dupes: dupes, role: role, planText: clean.join('\n'), notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta101panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 529–535'); h.style.flex = '1';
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

  tool('529) مدقق وضوح التعليمات (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل خطوة:\nافتح صفحة الإعدادات\nاضغط زر الحفظ'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التعليمات'); var o = out(s);
    b.onclick = function () { var r = L.instructionAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الخطوات المرقمة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('530) مخطط جودة الصور (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صورة — الاسم | العرض px | الجودة % | الحجم KB:\nhero | 1200 | 80 | 200'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط جودة الصور'); var o = out(s);
    b.onclick = function () { var r = L.imageQualityPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الجودة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('531) مدقق وسوم Open Graph (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق HTML أو جزء الـ head:\n<meta property="og:title" content="بطاطس">'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق وسوم OG'); var o = out(s);
    b.onclick = function () { var r = L.ogAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'بلوك الوسوم اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('532) مدقق توقيت النصوص على الشاشة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل نص — النص | بداية الظهور ث | مدة العرض ث | بداية نطق الكلمة ث:\nاشترك في القناة | 1 | 1.5 | 1'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق توقيت النصوص'); var o = out(s);
    b.onclick = function () { var r = L.screenTextTiming(t.value); scored(o, r); if (r.ok) copy(r.planText, 'التوقيتات المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('533) مدقق انتقالات الصوت (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | مستوى الصوت dB | الانتقال | مدة الانتقال ث:\nمشهد 1 | -16 | تلاشي | 0.3'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق انتقالات الصوت'); var o = out(s);
    b.onclick = function () { var r = L.audioTransitionAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المستويات الممهدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('534) فحص أحجام الخطوط على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص أحجام الخطوط'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('p, h1, h2, h3, h4, span, a, button, li, div');
      for (var i = 0; i < els.length && samples.length < 200; i++) {
        var e = els[i];
        if (wrap.contains(e)) continue;
        var direct = '';
        for (var j = 0; j < e.childNodes.length; j++) { if (e.childNodes[j].nodeType === 3) direct += e.childNodes[j].textContent; }
        if (!direct.trim()) continue;
        var cs = getComputedStyle(e);
        samples.push({
          name: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + ' «' + direct.trim().slice(0, 20) + '»',
          sizePx: parseFloat(cs.fontSize) || 16
        });
      }
      var r = L.liveFontSize(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة التكبير اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('535) مدقق البريد الإلكتروني (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر أو فاصلة لكل إيميل:\nname@example.com'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الإيميلات'); var o = out(s);
    b.onclick = function () { var r = L.emailAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'القائمة المنظفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta101drawerSec')) return;
    var sec = el('div'); sec.id = 'ta101drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 529–535');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta101drawerSec')) clearInterval(iv); }, 500);
})();
