// ta-pro55-v1 — hourly 2026-12-16: items 284-290
// 284 evidence-strength grader (browsing/quality: official/study/news vs opinion),
// 285 visual-variety checker (production: settings/actions monotony in a script),
// 286 multi-part question coverage (quality: every part of the question answered),
// 287 data/battery saver estimator (mobile speed: session MB + live connection read),
// 288 title front-load checker (production: first 3 words must carry the hook),
// 289 difficulty-adjusted reading planner (browsing: wpm by text difficulty),
// 290 9:16 overlay safe-zone planner (production/mobile: text clear of platform UI).
(function () {
  'use strict';
  var L = {};

  function normAr(s) {
    return String(s || '').trim().replace(/\s+/g, ' ')
      .replace(/[ً-ٰٟ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[.,،!?؟:؛"«»()\-–—\[\]]/g, '').toLowerCase();
  }
  function words(s) { return normAr(s).split(' ').filter(Boolean); }
  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) {
    return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function sentences(s) {
    return String(s || '').split(/[.!؟?\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function hasAny(normText, markers) {
    return markers.some(function (m) { return normText.indexOf(m) !== -1; });
  }

  // 284) Not every «source» is equal: an official statement and a study
  // carry a claim; «أنا شايف» and a friend's anecdote do not. Grade the
  // strongest evidence actually present in the text.
  var EV_OFFICIAL = ['بيان رسمي', 'وزاره', 'موقع رسمي', 'اعلنت', 'اعلن رسميا', '.gov', 'جهه رسميه', 'المتحدث الرسمي'];
  var EV_STUDY = ['دراسه', 'بحث', 'عينه', 'احصاء', 'جامعه', 'مجله علميه', 'استطلاع', 'بيانات رسميه', 'حسب بيانات'];
  var EV_NEWS = ['وكاله', 'صحيفه', 'جريده', 'نقلت', 'افادت', 'قالت', 'ذكرت'];
  var EV_OPINION = ['اعتقد', 'رايي', 'شايف ان', 'غالبا', 'يمكن يكون', 'اظن', 'في رايي', 'حاسس ان'];
  var EV_ANECDOTE = ['اعرف واحد', 'حصل معايا', 'واحد صاحبي', 'قريبتي', 'جاري قال', 'سمعت ان'];
  L.evidenceGrader = function (text) {
    var t = digits(String(text || ''));
    if (t.trim().length < 30) return { ok: false, notes: ['الصق النص أو الادعاء (30 حرف+) — هدرّج قوة دليله'] };
    var n = normAr(t);
    var official = hasAny(n, EV_OFFICIAL);
    var study = hasAny(n, EV_STUDY);
    var news = hasAny(n, EV_NEWS);
    var opinion = hasAny(n, EV_OPINION);
    var anecdote = hasAny(n, EV_ANECDOTE);
    var hasNumber = /\d/.test(t);
    var hasUrl = /https?:\/\//.test(t);
    var score, level, notes = [];
    if (official && (study || hasNumber)) { score = 10; level = 'دليل قوي — مصدر رسمي + بيانات/أرقام'; }
    else if (official) { score = 9; level = 'دليل قوي — مصدر رسمي'; }
    else if (study && hasNumber) { score = 8; level = 'دليل جيد — دراسة/بيانات بأرقام'; }
    else if (study) { score = 7; level = 'دليل متوسط — دراسة مذكورة من غير أرقام ظاهرة'; }
    else if (news) { score = 6; level = 'نقل صحفي — مقبول كبداية، محتاج المصدر الأصلي'; }
    else if (opinion && anecdote) { score = 3; level = '⚠️ رأي + حكاية شخصية — ده مش دليل'; }
    else if (opinion) { score = 4; level = '⚠️ رأي صريح — يتصدّق كرأي مش كحقيقة'; }
    else if (anecdote) { score = 3; level = '⚠️ حكاية واحدة — ما تتعممش على الكل'; }
    else if (hasNumber) { score = 4; level = '⚠️ أرقام من غير مصدر مذكور — الرقم لوحده مش دليل'; }
    else { score = 5; level = 'ادعاء من غير دليل ظاهر — محتاج مصدر قبل ما يتبنى عليه'; }
    notes.push(level);
    if (hasUrl) { score = Math.min(10, score + 1); notes.push('في رابط مصدر مرفق (+1) — افتحه وتأكد إنه بيقول نفس الكلام'); }
    if (hasNumber && !official && !study && !news) notes.push('الأرقام هنا محتاجة: مين قاسها؟ إمتى؟ على كام حالة؟');
    if (score <= 4) notes.push('قبل ما تنقل الادعاء: دوّر على بيان رسمي أو دراسة، أو اكتبه بصيغة «يُقال»');
    if (score >= 8) notes.push('يصلح يتبني عليه ✓ — مع ذكر المصدر والتاريخ في الرد');
    return { ok: true, score: score, level: level, official: official, study: study, news: news, opinion: opinion, anecdote: anecdote, hasNumber: hasNumber, hasUrl: hasUrl, notes: notes };
  };

  // 285) A Short filmed (or generated) in one place with one action
  // reads monotonous even with a good story. Count distinct settings
  // and actions, and flag repeated visual openings.
  var SETTINGS = ['بيت', 'شقه', 'شارع', 'سوق', 'مدرسه', 'مستشفي', 'مكتب', 'محطه', 'قهوه', 'كافيه', 'بحر', 'قريه', 'مدينه', 'مطبخ', 'اوضه', 'غرفه', 'سطح', 'حاره', 'محل', 'مطعم', 'جامعه', 'شغل', 'عربيه', 'ميكروباص', 'قطار', 'مطار', 'حديقه', 'مسجد', 'كنيسه', 'مصنع', 'ورشة', 'ورشه', 'مكتبه', 'صيدليه', 'بنك', 'مدرسة'];
  var ACTIONS = ['مشي', 'جري', 'ركب', 'نزل', 'فتح', 'قفل', 'كتب', 'قرا', 'اكل', 'شرب', 'نام', 'صحي', 'اتكلم', 'سكت', 'ضحك', 'عيط', 'ضرب', 'هرب', 'رجع', 'سافر', 'اشتغل', 'طبخ', 'لبس', 'دخل', 'خرج', 'وقف', 'قعد', 'مسك', 'رمي', 'شال', 'حط', 'دور', 'لقي', 'خبا', 'ظهر', 'اختفي'];
  L.visualVariety = function (script) {
    var ls = lines(script);
    var w = words(script);
    if (w.length < 40) return { ok: false, notes: ['الصق السكريبت (40 كلمة+) — هقيس تنوع الأماكن والحركات بصريًا'] };
    var n = ' ' + w.join(' ') + ' ';
    var foundSettings = SETTINGS.filter(function (s) { return n.indexOf(' ' + s + ' ') !== -1 || n.indexOf('ال' + s + ' ') !== -1; });
    var foundActions = ACTIONS.filter(function (a) { return n.indexOf(' ' + a + ' ') !== -1 || n.indexOf(' ' + a) !== -1; });
    var openings = {};
    ls.forEach(function (ln) {
      var key = words(ln).slice(0, 3).join(' ');
      if (key) openings[key] = (openings[key] || 0) + 1;
    });
    var repeatedOpenings = Object.keys(openings).filter(function (k) { return openings[k] >= 3; });
    var score = 5;
    if (foundSettings.length >= 4) score += 3; else if (foundSettings.length >= 2) score += 2; else if (foundSettings.length === 1) score += 0; else score -= 1;
    if (foundActions.length >= 8) score += 2; else if (foundActions.length >= 5) score += 1; else if (foundActions.length <= 2) score -= 2;
    if (repeatedOpenings.length) score -= Math.min(3, repeatedOpenings.length);
    score = Math.max(1, Math.min(10, score));
    var notes = [
      'أماكن مميزة: ' + foundSettings.length + (foundSettings.length ? ' (' + foundSettings.slice(0, 6).join('، ') + ')' : ''),
      'حركات/أفعال بصرية: ' + foundActions.length + (foundActions.length ? ' (' + foundActions.slice(0, 8).join('، ') + ')' : '')
    ];
    if (foundSettings.length <= 1) notes.push('⚠️ مكان واحد طول القصة — المشاهد هيحس بالملل البصري، انقل مشهد لمكان تاني');
    if (foundActions.length <= 2) notes.push('⚠️ الحركة قليلة — القصة بتتقال أكتر ما بتتشاف، زوّد أفعال بصرية');
    if (repeatedOpenings.length) notes.push('⚠️ بدايات سطور مكررة 3+ مرات: ' + repeatedOpenings.slice(0, 3).join(' / ') + ' — نوّع بداية كل مشهد');
    if (score >= 8) notes.push('تنوع بصري سليم ✓');
    return { ok: true, score: score, settings: foundSettings, actions: foundActions, repeatedOpenings: repeatedOpenings, notes: notes };
  };

  // 286) Multi-part questions («إيه؟ وإمتى؟ وبكام؟») fail when the
  // answer handles one part and silently drops the rest. Split the
  // question into parts and trace each part's keywords in the answer.
  L.multiPartCoverage = function (question, answer) {
    var q = String(question || '').trim(), a = String(answer || '').trim();
    if (q.length < 10 || a.length < 20) return { ok: false, notes: ['الصق السؤال كامل وبعده الرد — هتتبع كل جزء من السؤال في الرد'] };
    var rawParts = q.split(/[؟?\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    var parts = [];
    rawParts.forEach(function (p) {
      var sub = p.split(/\s+(?:و|ثم)\s+(?=(?:إيه|ايه|إمتى|امتى|فين|ليه|إزاي|ازاي|كام|مين|هل|ما|ماذا|متى|أين|لماذا|كيف|كم|من)\b)/);
      sub.forEach(function (s) { if (words(s).length >= 2) parts.push(s.trim()); });
    });
    if (!parts.length) parts = [q];
    var aNorm = ' ' + normAr(a) + ' ';
    var results = parts.map(function (p) {
      var kw = words(p).filter(function (w) { return w.length >= 3 && ['ايه', 'امتى', 'فين', 'ليه', 'ازاي', 'كام', 'مين', 'هل', 'ماذا', 'متى', 'اين', 'لماذا', 'كيف', 'كم', 'من'].indexOf(w) === -1; });
      var hit = kw.filter(function (w) { return aNorm.indexOf(w) !== -1; });
      var covered = kw.length ? (hit.length / kw.length) >= 0.4 : true;
      return { part: p, keywords: kw, hit: hit.length, covered: covered };
    });
    var coveredCount = results.filter(function (r) { return r.covered; }).length;
    var pct = Math.round((coveredCount / results.length) * 100);
    var score = results.length === 1 ? (results[0].covered ? 9 : 4) : Math.max(1, Math.round(pct / 10));
    var notes = ['السؤال فيه ' + results.length + ' جزء — اتغطى ' + coveredCount + ' (' + pct + '%)'];
    results.forEach(function (r, i) {
      notes.push((r.covered ? '✓' : '⚠️ ناقص') + ' جزء ' + (i + 1) + ': «' + r.part.slice(0, 70) + '»');
    });
    if (coveredCount < results.length) notes.push('الرد ناقص — ارجع للأجزاء اللي عليها ⚠️ ورد عليها صراحة قبل ما تبعت');
    else notes.push('كل أجزاء السؤال متغطية ✓');
    return { ok: true, score: score, parts: results, coveredPct: pct, notes: notes };
  };

  // 287) On mobile data, images and video eat the bundle quietly.
  // Estimate a session's MB from counts and price the savings.
  L.dataSaver = function (counts) {
    var c = counts || {};
    function num(v) { var x = parseFloat(digits(String(v == null ? '' : v))); return isFinite(x) && x >= 0 ? x : 0; }
    var msgs = num(c.messages), imgs = num(c.images), voiceMin = num(c.voiceMinutes), videoMin = num(c.videoMinutes), searches = num(c.searches);
    var totalInputs = msgs + imgs + voiceMin + videoMin + searches;
    if (!totalInputs) return { ok: false, notes: ['اكتب أعداد الجلسة: رسائل، صور، دقائق صوت، دقائق فيديو، عمليات بحث'] };
    var mbText = msgs * 0.004, mbImg = imgs * 0.8, mbVoice = voiceMin * 0.5, mbVideo = videoMin * 8, mbSearch = searches * 0.15;
    var total = mbText + mbImg + mbVoice + mbVideo + mbSearch;
    var saver = msgs * 0.004 + imgs * 0.25 + voiceMin * 0.3 + videoMin * 3 + searches * 0.15;
    var savedPct = total > 0 ? Math.round(((total - saver) / total) * 100) : 0;
    var biggest = [['الفيديو', mbVideo], ['الصور', mbImg], ['الصوت', mbVoice], ['البحث', mbSearch], ['النص', mbText]].sort(function (x, y) { return y[1] - x[1]; })[0];
    var score = total <= 20 ? 10 : total <= 60 ? 8 : total <= 150 ? 6 : total <= 300 ? 4 : 2;
    var notes = [
      'استهلاك الجلسة التقديري: ' + (Math.round(total * 10) / 10) + 'MB — أكبر بند: ' + biggest[0] + ' (' + (Math.round(biggest[1] * 10) / 10) + 'MB)',
      'نص ' + (Math.round(mbText * 100) / 100) + 'MB + صور ' + (Math.round(mbImg * 10) / 10) + ' + صوت ' + (Math.round(mbVoice * 10) / 10) + ' + فيديو ' + (Math.round(mbVideo * 10) / 10) + ' + بحث ' + (Math.round(mbSearch * 10) / 10) + 'MB',
      'مع وضع التوفير (صور مضغوطة + فيديو 360p + صوت أخف): ' + (Math.round(saver * 10) / 10) + 'MB — توفير ' + savedPct + '%'
    ];
    if (total > 150) notes.push('⚠️ الجلسة تقيلة على باقة الموبايل — الفيديو والصور أول ما يتخفف');
    else if (total <= 60) notes.push('استهلاك خفيف ✓ — النص والبحث شبه مجانيين، الخطر دايمًا في الوسائط');
    return { ok: true, score: score, totalMB: Math.round(total * 10) / 10, saverMB: Math.round(saver * 10) / 10, savedPct: savedPct, biggest: biggest[0], notes: notes };
  };

  // 288) Feeds truncate and eyes skim: the first 3 words of a title
  // decide the click. Grade whether the hook is front-loaded.
  var HOOK_WORDS = ['فجاه', 'سر', 'صدمه', 'مفاجاه', 'غلطه', 'ممنوع', 'خطر', 'مستحيل', 'حقيقه', 'كشف', 'اختفي', 'مات', 'هرب', 'سرق', 'كذب', 'خان', 'وقع', 'انكسر', 'ضاع', 'رجع', 'اول', 'اخر', 'اغرب', 'اخطر', 'اقوي'];
  var WEAK_OPENERS = ['في هذا الفيديو', 'قصه عن', 'حكايه عن', 'سوف', 'سنتكلم', 'نتكلم عن', 'موضوع', 'فيديو جديد', 'شاهد'];
  L.titleFrontLoad = function (title) {
    var t = String(title || '').trim();
    if (t.length < 8) return { ok: false, notes: ['الصق العنوان (8 حروف+) — هفحص أول 3 كلمات منه'] };
    var w = words(t);
    var first3 = w.slice(0, 3).join(' ');
    var n = normAr(t);
    var weak = WEAK_OPENERS.some(function (o) { return n.indexOf(o) === 0; });
    var hasNumber3 = /\d/.test(digits(w.slice(0, 3).join(' ')));
    var hasQuestion3 = /[؟?]/.test(t.split(/\s+/).slice(0, 4).join(' ')) || hasAny(' ' + first3 + ' ', [' ليه ', ' ازاي ', ' مين ', ' ايه ', ' هل ']);
    var hook3 = HOOK_WORDS.some(function (h) { return (' ' + first3 + ' ').indexOf(' ' + h + ' ') !== -1 || first3.indexOf(h) !== -1; });
    var hookAny = HOOK_WORDS.some(function (h) { return n.indexOf(h) !== -1; });
    var score = 5, notes = ['أول 3 كلمات: «' + w.slice(0, 3).join(' ') + '»'];
    if (weak) { score -= 3; notes.push('⚠️ بداية ضعيفة («في هذا الفيديو»/«قصة عن») — دي بتتاكل في أول سطر من الفييد'); }
    if (hasNumber3) { score += 2; notes.push('رقم في أول 3 كلمات ✓ — الأرقام بتشد العين قبل القراءة'); }
    if (hasQuestion3) { score += 2; notes.push('سؤال بدري ✓ — الفضول بيفتح من أول كلمات'); }
    if (hook3) { score += 2; notes.push('كلمة خطّاف في المقدمة ✓ (حادث/سر/صدمة...)'); }
    else if (hookAny) { score += 0; notes.push('الخطّاف موجود بس متأخر — قدّمه لأول 3 كلمات، الفييد بيقطع العنوان بدري'); }
    else notes.push('⚠️ مفيش كلمة خطّاف واضحة — العنوان بيوصف مش بيشد');
    if (w.length > 12) { score -= 1; notes.push('العنوان طويل (' + w.length + ' كلمة) — آخره مش هيتشاف أصلًا'); }
    score = Math.max(1, Math.min(10, score));
    if (score >= 8) notes.push('مقدمة العنوان شغالة ✓');
    return { ok: true, score: score, first3: first3, weak: weak, hasNumber3: hasNumber3, hasQuestion3: hasQuestion3, hook3: hook3, notes: notes };
  };

  // 289) «Reading time» at a flat 180wpm lies on dense text. Adjust
  // speed by sentence length and long-word share, then plan the read.
  L.difficultyReading = function (text) {
    var t = String(text || '');
    var w = words(t);
    if (w.length < 50) return { ok: false, notes: ['الصق نص 50 كلمة+ — هحسب زمن قراءته حسب صعوبته الحقيقية'] };
    var ss = sentences(t);
    var avgSent = ss.length ? w.length / ss.length : w.length;
    var longWords = w.filter(function (x) { return x.length >= 8; }).length;
    var longPct = Math.round((longWords / w.length) * 100);
    var band, wpm;
    if (avgSent <= 14 && longPct <= 12) { band = 'سهل'; wpm = 220; }
    else if (avgSent <= 22 && longPct <= 22) { band = 'متوسط'; wpm = 180; }
    else { band = 'صعب/كثيف'; wpm = 140; }
    var deepMin = Math.round((w.length / wpm) * 10) / 10;
    var skimMin = Math.max(0.5, Math.round(deepMin * 0.35 * 10) / 10);
    var paras = t.split(/\n\s*\n/).filter(function (p) { return p.trim().length > 20; }).length || 1;
    var chunkMin = Math.round((deepMin / paras) * 10) / 10;
    var score = band === 'سهل' ? 9 : band === 'متوسط' ? 7 : 5;
    var notes = [
      'الصعوبة: ' + band + ' — متوسط الجملة ' + Math.round(avgSent) + ' كلمة، كلمات طويلة ' + longPct + '%',
      'قراءة عميقة: ~' + deepMin + ' دقيقة بسرعة ' + wpm + ' كلمة/دقيقة (' + w.length + ' كلمة)',
      'تصفح سريع (عناوين + أول جملة من كل فقرة): ~' + skimMin + ' دقيقة',
      'خطة تقسيم: ' + paras + ' فقرة × ~' + chunkMin + ' دقيقة — اقرأ فقرة واكتب سطر تلخيص قبل اللي بعدها'
    ];
    if (band === 'صعب/كثيف') notes.push('نص كثيف — ما تقراهوش مرة واحدة، قسّمه على جلستين');
    return { ok: true, score: score, band: band, wpm: wpm, words: w.length, deepMinutes: deepMin, skimMinutes: skimMin, paragraphs: paras, notes: notes };
  };

  // 290) Text burned over a 9:16 video must dodge platform UI: the
  // bottom caption band and the side action rail. Plan lines, font
  // size and a safe placement before rendering.
  L.overlaySafeZone = function (text, platform) {
    var t = String(text || '').trim();
    if (t.length < 3) return { ok: false, notes: ['اكتب نص التغطية (العنوان المحروق على الفيديو) — هحسب مكانه الآمن في 9:16'] };
    var pf = /tiktok|تيك/i.test(String(platform || '')) ? 'TikTok' : /facebook|فيس/i.test(String(platform || '')) ? 'Facebook' : 'YouTube Shorts';
    var railPx = pf === 'TikTok' ? 200 : 170; // side action rail width on a 1080 canvas
    var bottomPct = pf === 'TikTok' ? 28 : 24; // caption/description band
    var usableW = 1080 - railPx - 60;
    var ws = t.split(/\s+/).filter(Boolean);
    var perLine = 16;
    var ls = [], cur = '';
    ws.forEach(function (w) {
      if (!cur) { cur = w; return; }
      if ((cur + ' ' + w).length <= perLine) cur += ' ' + w;
      else { ls.push(cur); cur = w; }
    });
    if (cur) ls.push(cur);
    var longest = ls.reduce(function (a, l) { return Math.max(a, l.length); }, 0);
    var fontPx = Math.max(28, Math.min(76, Math.floor(usableW / Math.max(1, longest * 0.52))));
    var lineH = Math.round(fontPx * 1.35);
    var blockH = lineH * ls.length;
    var topStart = Math.round(1920 * 0.16);
    var topEnd = topStart + blockH;
    var safeBottomY = Math.round(1920 * (1 - bottomPct / 100));
    var fits = topEnd < safeBottomY;
    var score = 10;
    if (ls.length > 3) score -= 3;
    if (fontPx < 40) score -= 2;
    if (!fits) score -= 3;
    score = Math.max(1, Math.min(10, score));
    var notes = [
      pf + ': العرض الآمن ' + usableW + 'px (بعد شريط الأزرار الجانبي ' + railPx + 'px) — أسفل ' + bottomPct + '% محجوز للوصف',
      'النص هيتوزع ' + ls.length + ' سطر × خط ~' + fontPx + 'px — كتلة ارتفاعها ' + blockH + 'px',
      'الموضع الآمن: ابدأ من y=' + topStart + 'px (16% من الأعلى) واخلص قبل y=' + safeBottomY + 'px'
    ];
    if (ls.length > 3) notes.push('⚠️ أكتر من 3 سطور على الشاشة — اختصر النص، التغطية بتتقرأ في ثانية');
    if (fontPx < 40) notes.push('⚠️ الخط هيبقى صغير على الموبايل — قصّر أطول سطر بدل ما تصغّر الخط');
    if (!fits) notes.push('⚠️ الكتلة هتنزل على منطقة الوصف — ارفعها أو اختصر سطر');
    if (score >= 9) notes.push('موضع آمن ✓ — النص بعيد عن الأزرار والوصف');
    return { ok: true, score: score, platform: pf, lines: ls, fontPx: fontPx, blockH: blockH, topStart: topStart, safeBottomY: safeBottomY, fits: fits, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta55panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 284–290'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { closePanel(); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) closePanel(); });
  document.body.appendChild(wrap);

  var openerEl = null;
  function openPanel() {
    openerEl = document.activeElement || null;
    wrap.classList.add('open');
    var first = wrap.querySelector('textarea, input, button');
    if (first) setTimeout(function () { try { first.focus(); } catch (e) {} }, 60);
  }
  function closePanel() {
    wrap.classList.remove('open');
    if (openerEl && document.contains(openerEl)) { try { openerEl.focus(); } catch (e) {} }
    openerEl = null;
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !wrap.classList.contains('open')) return;
    var openPanels = document.querySelectorAll('.ta22panel.open');
    if (openPanels.length && openPanels[openPanels.length - 1] !== wrap) return;
    closePanel();
  });

  function tool(title, build) {
    var s = el('div'); s.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:12px 0';
    s.appendChild(el('h4', null, title)); build(s); body.appendChild(s); return s;
  }
  function out(s) { var o = el('div'); o.style.cssText = 'font-size:13px;line-height:1.7;white-space:pre-wrap;margin-top:6px'; s.appendChild(o); return o; }
  function notesText(r) { return r.notes.map(function (n) { return '• ' + n; }).join('\n'); }
  function scored(o, r) { o.textContent = r.ok && typeof r.score === 'number' ? ('[' + r.score + '/10]\n' + notesText(r)) : notesText(r); }

  tool('284) قوة دليل الادعاء', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق الادعاء أو الخبر — هدرّج دليله (رسمي/دراسة/صحافة/رأي/حكاية)'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'درّج الدليل'); var o = out(s);
    b.onclick = function () { scored(o, L.evidenceGrader(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('285) تنوع بصري في السكريبت', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق السكريبت — هعدّ الأماكن والحركات وأكشف الرتابة البصرية'; t.style.minHeight = '100px';
    var b = el('button', 'ta22btn primary', 'افحص التنوع'); var o = out(s);
    b.onclick = function () { scored(o, L.visualVariety(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('286) تغطية أجزاء السؤال', function (s) {
    var q = el('textarea'); q.placeholder = 'السؤال كامل — مثال: إيه السعر؟ وإمتى التوصيل؟ وبكام الشحن؟'; q.style.minHeight = '60px';
    var a = el('textarea'); a.placeholder = 'الرد اللي هتبعته — هتتبع كل جزء من السؤال فيه'; a.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'تتبع الأجزاء'); var o = out(s);
    b.onclick = function () { scored(o, L.multiPartCoverage(q.value, a.value)); };
    s.appendChild(q); s.appendChild(a); s.appendChild(b);
  });

  tool('287) مقدّر استهلاك البيانات + قراءة حية للاتصال', function (s) {
    var f = el('input'); f.placeholder = 'رسائل، صور، دقائق صوت، دقائق فيديو، بحث — مثال: 40, 6, 3, 2, 10';
    var b = el('button', 'ta22btn primary', 'احسب الاستهلاك'); var o = out(s);
    b.onclick = function () {
      var parts = digits(f.value).split(/[,\s،]+/).filter(Boolean).map(Number);
      var r = L.dataSaver({ messages: parts[0], images: parts[1], voiceMinutes: parts[2], videoMinutes: parts[3], searches: parts[4] });
      scored(o, r);
      var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (conn) o.textContent += '\n• اتصالك الحي: ' + (conn.effectiveType || '?') + ' — سرعة تقديرية ' + (conn.downlink || '?') + 'Mbps' + (conn.saveData ? ' — وضع توفير البيانات شغال ✓' : '');
      else o.textContent += '\n• المتصفح مش بيكشف نوع الاتصال هنا — الأرقام فوق تقديرية من مدخلاتك';
    };
    s.appendChild(f); s.appendChild(b);
  });

  tool('288) خطّاف أول 3 كلمات في العنوان', function (s) {
    var t = el('input'); t.placeholder = 'الصق العنوان — هفحص أول 3 كلمات منه';
    var b = el('button', 'ta22btn primary', 'افحص المقدمة'); var o = out(s);
    b.onclick = function () { scored(o, L.titleFrontLoad(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('289) زمن قراءة حسب الصعوبة', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص الطويل — هحسب زمن قراءته العميقة والتصفح حسب صعوبته'; t.style.minHeight = '100px';
    var b = el('button', 'ta22btn primary', 'احسب زمن القراءة'); var o = out(s);
    b.onclick = function () { scored(o, L.difficultyReading(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('290) منطقة آمنة لنص 9:16', function (s) {
    var t = el('input'); t.placeholder = 'نص التغطية المحروق على الفيديو — مثال: ست غريبة دفعت تمن غلطة';
    var pf = el('input'); pf.placeholder = 'المنصة: يوتيوب (افتراضي) / تيك توك / فيسبوك';
    var b = el('button', 'ta22btn primary', 'احسب الموضع الآمن'); var o = out(s);
    b.onclick = function () {
      var r = L.overlaySafeZone(t.value, pf.value); scored(o, r);
      if (r.ok) { o.textContent += '\n\nالسطور:\n' + r.lines.join('\n'); copy(r.lines.join('\n'), 'سطور التغطية اتنسخت ✓'); }
    };
    s.appendChild(t); s.appendChild(pf); s.appendChild(b);
  });

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta55drawerSec')) return;
    var sec = el('div'); sec.id = 'ta55drawerSec';
    sec.appendChild(el('strong', null, '🛠️ أدوات 284–290'));
    var b = el('button', 'ta22btn', '🛠️ دليل ادعاء + تنوع بصري + أجزاء سؤال + بيانات + مقدمة عنوان + قراءة + منطقة آمنة');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta55 = L;
})();
