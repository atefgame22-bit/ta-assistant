// ta-pro140-v1 — 2026-12-20 Cairo: items 802-808
// 802 dialect mix audit (quality: مدقق خلط العامية والفصحى),
// 803 repaint plan (speed: مخطط خصائص إعادة الرسم),
// 804 meta robots audit (browsing: مدقق وسوم روبوتات الصفحات),
// 805 shot reverse shot audit (production: مدقق تناوب المتكلمين),
// 806 ending fade audit (production: مدقق خبو نهاية الصوت),
// 807 live link text scan (interface: فحص نصوص الروابط حي),
// 808 whatsapp link audit (tools: مدقق روابط واتساب).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro140-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 802) خلط العامية والفصحى: نص بيقلب بين اللهجتين بيشتت القارئ
  L.dialectMixAudit = function (text) {
    var src = String(text || '').replace(/[ً-ٰٟ]/g, '');
    var words = src.match(/[؀-ۿ]+/g) || [];
    if (words.length < 20) return { ok: false, notes: ['الصق نص من 20 كلمة عربية على الأقل — المدقق بيقيس خلط العامية والفصحى'] };
    var dialectSet = { 'عايز': 1, 'عاوز': 1, 'كده': 1, 'أوي': 1, 'اوي': 1, 'علشان': 1, 'عشان': 1, 'إزاي': 1, 'ازاي': 1, 'دلوقتي': 1, 'مش': 1, 'دي': 1, 'ده': 1, 'لسه': 1, 'بقى': 1, 'خالص': 1 };
    var fushaSet = { 'سوف': 1, 'الذي': 1, 'التي': 1, 'الذين': 1, 'لم': 1, 'لن': 1, 'إن': 1, 'أن': 1, 'لدى': 1, 'حيث': 1, 'إذ': 1, 'قد': 1, 'لقد': 1, 'بينما': 1, 'غير': 1 };
    var equiv = { 'عايز': 'يريد', 'عاوز': 'يريد', 'كده': 'هكذا', 'أوي': 'جدًا', 'اوي': 'جدًا', 'علشان': 'لأن', 'عشان': 'لأن', 'إزاي': 'كيف', 'ازاي': 'كيف', 'دلوقتي': 'الآن', 'مش': 'ليس', 'دي': 'هذه', 'ده': 'هذا', 'لسه': 'ما زال', 'بقى': 'أصبح', 'خالص': 'تمامًا' };
    var dCount = 0, fCount = 0, foundDialect = [];
    words.forEach(function (w) {
      if (dialectSet[w]) { dCount++; if (foundDialect.indexOf(w) < 0) foundDialect.push(w); }
      if (fushaSet[w]) fCount++;
    });
    var total = dCount + fCount;
    var minorityPct = total ? r1(Math.min(dCount, fCount) / total * 100) : 0;
    if (total < 3) {
      var notes0 = ['كلمات: ' + words.length + ' — علامات عامية: ' + dCount + ' — علامات فصحى: ' + fCount];
      notes0.push('✅ علامات اللهجة قليلة — الخلط مش قابل للقياس، مفيش دليل على خلط');
      notes0.push('🔧 النتيجة اتنسخت');
      return { ok: true, score: 10, words: words.length, dialect: dCount, fusha: fCount, minorityPct: minorityPct, planText: 'علامات اللهجة قليلة — الخلط مش قابل للقياس', notes: notes0 };
    }
    var minorityRatio = Math.min(dCount, fCount) / total;
    var penalty = minorityRatio >= 0.3 ? 4 : minorityRatio >= 0.15 ? 2 : 0;
    var score = clamp10(10 - penalty);
    var notes = ['كلمات: ' + words.length + ' — علامات عامية: ' + dCount + ' — علامات فصحى: ' + fCount + ' — الأقلية: ' + minorityPct + '%'];
    if (penalty === 4) notes.push('🚨 خلط شديد بين العامية والفصحى — الأقلية فوق 30%، النص بيقلب بين لهجتين');
    else if (penalty === 2) notes.push('⚠️ خلط ملحوظ بين العامية والفصحى — الأقلية فوق 15%، وحّد اللهجة');
    if (score >= 9) notes.push('✅ اللهجة متسقة — مفيش خلط يشتت القارئ');
    notes.push('🔧 المقابلات الفصيحة اتنسخت');
    var planText = foundDialect.length ? foundDialect.map(function (w) { return '«' + w + '» ← ' + equiv[w]; }).join('\n') : 'النص فصيح متسق';
    return { ok: true, score: score, words: words.length, dialect: dCount, fusha: fCount, minorityPct: minorityPct, planText: planText, notes: notes };
  };

  // 803) إعادة الرسم: خصائص التخطيط في الحركة بتجبر المتصفح يعيد حساب الصفحة كل إطار
  L.repaintPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل خاصية — الخاصية | عدد العناصر: left | 12'] };
    var layoutSet = { 'width': 1, 'height': 1, 'top': 1, 'left': 1, 'right': 1, 'bottom': 1, 'margin': 1, 'padding': 1, 'font-size': 1, 'border-width': 1 };
    var alt = { 'left': 'transform: translateX()', 'right': 'transform: translateX()', 'top': 'transform: translateY()', 'bottom': 'transform: translateY()', 'width': 'transform: scale()', 'height': 'transform: scale()', 'margin': 'transform: translate()', 'padding': 'transform: translate()', 'font-size': 'transform: scale()', 'border-width': 'box-shadow inset أو outline' };
    var props = 0, layoutElements = 0, layoutSeen = {}, layoutOrder = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var prop = p[0].toLowerCase();
      var elCount = num(p[1]);
      if (elCount === null || elCount < 0) return;
      elCount = Math.floor(elCount);
      props++;
      if (layoutSet[prop]) {
        layoutElements += elCount;
        if (!layoutSeen[prop]) { layoutSeen[prop] = true; layoutOrder.push(prop); }
      }
    });
    if (!props) return { ok: false, notes: ['محتاج خاصية مفهومة على الأقل — left | 12'] };
    var layoutProps = layoutOrder.length;
    var score = clamp10(10 - Math.min(layoutProps * 2, 6) - (layoutElements > 50 ? 1 : 0));
    var notes = ['خصائص: ' + props + ' — خصائص تخطيط: ' + layoutProps + ' — عناصر بتتحرك بالتخطيط: ' + layoutElements];
    layoutOrder.slice(0, 4).forEach(function (pr) { notes.push('🚨 خاصية «' + pr + '» بتجبر إعادة تخطيط — حرّكها بـ ' + alt[pr]); });
    if (layoutElements > 50) notes.push('⚠️ عناصر التخطيط فوق 50 — إعادة الحساب تقيلة على الموبايل');
    if (score >= 9) notes.push('✅ خصائص الحركة على المُركّب — مفيش إعادة تخطيط');
    notes.push('🔧 البدائل اتنسخت');
    var planText = layoutOrder.length ? layoutOrder.map(function (pr) { return pr + ' ← ' + alt[pr]; }).join('\n') : 'خصائص الحركة على المُركّب — مفيش إعادة تخطيط';
    return { ok: true, score: score, props: props, layoutProps: layoutProps, layoutElements: layoutElements, planText: planText, notes: notes };
  };

  // 804) وسوم الروبوتات: noindex على صفحة مهمة بيخفيها من البحث خالص
  L.metaRobotsAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل صفحة — الصفحة | التوجيهات: الرئيسية | index, follow'] };
    var recognized = { 'index': 1, 'noindex': 1, 'follow': 1, 'nofollow': 1, 'all': 1, 'none': 1, 'noarchive': 1, 'nosnippet': 1, 'noimageindex': 1, 'max-snippet': 1, 'max-image-preview': 1, 'max-video-preview': 1 };
    var pages = [], importantNoindex = 0, invalid = 0, contradiction = false;
    var importantList = [], invalidList = [], contradictionList = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var page = p[0];
      var dirText = p.slice(1).join('|');
      var tokens = dirText.split(/[\s,]+/).map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean);
      var prefixes = tokens.map(function (tk) { return tk.split(':')[0]; });
      pages.push(page);
      var important = /رئيسية|home|index|الرئيسية/i.test(page);
      var hasNoindex = prefixes.indexOf('noindex') >= 0 || prefixes.indexOf('none') >= 0;
      if (important && hasNoindex) { importantNoindex++; importantList.push(page); }
      tokens.forEach(function (tk) {
        if (!recognized[tk.split(':')[0]]) { invalid++; invalidList.push({ page: page, token: tk }); }
      });
      if (prefixes.indexOf('index') >= 0 && prefixes.indexOf('noindex') >= 0) { contradiction = true; contradictionList.push(page); }
    });
    if (!pages.length) return { ok: false, notes: ['محتاج صفحة مفهومة على الأقل — الرئيسية | index, follow'] };
    var score = clamp10(10 - Math.min(importantNoindex * 4, 4) - Math.min(invalid * 2, 4) - (contradiction ? 2 : 0));
    var notes = ['صفحات: ' + pages.length + ' — مهمة مخفية بـ noindex: ' + importantNoindex + ' — توجيهات غير معروفة: ' + invalid + ' — تناقض index/noindex: ' + (contradiction ? 'موجود' : 'مفيش')];
    importantList.slice(0, 3).forEach(function (pg) { notes.push('🚨 صفحة مهمة «' + pg + '» عليها noindex — هتختفي من نتائج البحث'); });
    invalidList.slice(0, 3).forEach(function (iv) { notes.push('⚠️ توجيه غير معروف «' + iv.token + '» في «' + iv.page + '» — محركات البحث هتتجاهله'); });
    contradictionList.slice(0, 3).forEach(function (pg) { notes.push('🚨 تناقض في «' + pg + '» — index وnoindex معًا في نفس الصفحة'); });
    if (score >= 9) notes.push('✅ توجيهات الروبوتات سليمة');
    notes.push('🔧 الإصلاحات اتنسخت');
    var planLines = [];
    importantList.forEach(function (pg) { planLines.push(pg + ': شيل noindex — دي صفحة مهمة لازم تتفهرس'); });
    invalidList.forEach(function (iv) { planLines.push(iv.page + ': توجيه غير معروف «' + iv.token + '» — احذفه'); });
    contradictionList.forEach(function (pg) { planLines.push(pg + ': index وnoindex معًا — اختار واحد'); });
    var planText = planLines.length ? planLines.join('\n') : 'توجيهات الروبوتات سليمة';
    return { ok: true, score: score, pages: pages.length, importantNoindex: importantNoindex, invalid: invalid, contradiction: contradiction, planText: planText, notes: notes };
  };

  // 805) تناوب المتكلمين: متكلم واحد ماسك المشهد كله بيملّل المشاهد
  L.shotReverseShotAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل لقطة — اللقطة | المتكلم: لقطة 1 | أحمد'] };
    var shots = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0] || !p[1]) return;
      shots.push({ shot: p[0], speaker: p[1] });
    });
    if (shots.length < 3) return { ok: false, notes: ['محتاج 3 لقطات على الأقل عشان يقيس التناوب — لقطة 1 | أحمد'] };
    var counts = {}, order = [];
    shots.forEach(function (s) { if (!counts[s.speaker]) { counts[s.speaker] = 0; order.push(s.speaker); } counts[s.speaker]++; });
    var speakers = order.length;
    var topSpeaker = order[0];
    order.forEach(function (sp) { if (counts[sp] > counts[topSpeaker]) topSpeaker = sp; });
    var topShare = r1(counts[topSpeaker] / shots.length * 100);
    var longRunsList = [];
    var runStart = 0;
    for (var i = 1; i <= shots.length; i++) {
      if (i === shots.length || shots[i].speaker !== shots[runStart].speaker) {
        var len = i - runStart;
        if (len >= 4) longRunsList.push({ speaker: shots[runStart].speaker, fourth: shots[runStart + 3].shot, len: len });
        runStart = i;
      }
    }
    var longRuns = longRunsList.length;
    var single = speakers === 1;
    var score = clamp10(10 - Math.min(longRuns * 2, 4) - (topShare > 80 ? 3 : 0) - (single ? 3 : 0));
    var notes = ['لقطات: ' + shots.length + ' — متكلمين: ' + speakers + ' — تتابعات طويلة (4+): ' + longRuns + ' — أكبر حصة: «' + topSpeaker + '» ' + topShare + '%'];
    longRunsList.slice(0, 3).forEach(function (rn) { notes.push('🚨 تتابع «' + rn.speaker + '» ' + rn.len + ' لقطات ورا بعض — اكسره بلقطة رد فعل'); });
    if (topShare > 80) notes.push('⚠️ «' + topSpeaker + '» واخد ' + topShare + '% من اللقطات — الحوار مش متوازن');
    if (single) notes.push('🚨 متكلم واحد بس — مفيش تناوب أصلًا');
    if (score >= 9) notes.push('✅ تناوب المتكلمين متوازن');
    notes.push('🔧 الإصلاحات اتنسخت');
    var planLines = [];
    longRunsList.forEach(function (rn) { planLines.push('اكسر تتابع «' + rn.speaker + '» عند «' + rn.fourth + '» بلقطة رد فعل'); });
    if (topShare > 80) planLines.push('«' + topSpeaker + '» واخد ' + topShare + '% من اللقطات — وزّع الحوار');
    if (single) planLines.push('متكلم واحد بس — ضيف طرف تاني أو لقطات رد فعل');
    var planText = planLines.length ? planLines.join('\n') : 'تناوب المتكلمين متوازن';
    return { ok: true, score: score, shots: shots.length, speakers: speakers, longRuns: longRuns, topShare: topShare, planText: planText, notes: notes };
  };

  // 806) خبو نهاية الصوت: قطع مفاجئ في آخر الصوت بيخض المشاهد
  L.endingFadeAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مقطع — المقطع | آخر مستوى dB | مدة الخبو ث: الختام | -24 | 1.2'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var level = num(p[1]), fade = num(p[2]);
      if (level === null || fade === null || fade < 0) return;
      rows.push({ name: p[0], level: level, fade: fade });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مقطع مفهوم على الأقل — الختام | -24 | 1.2'] };
    var end = rows[rows.length - 1];
    var abrupt = end.level > -12;
    var shortFade = end.fade < 0.3;
    var longFade = end.fade > 3;
    var tooQuiet = end.level < -40;
    var penalty = (abrupt ? 3 : 0) + (shortFade ? 2 : 0) + (longFade ? 1 : 0) + (tooQuiet ? 2 : 0);
    var score = clamp10(10 - penalty);
    var notes = ['مقاطع: ' + rows.length + ' — النهاية «' + end.name + '»: ' + r1(end.level) + ' dB وخبو ' + r1(end.fade) + ' ث'];
    if (abrupt) notes.push('🚨 النهاية عند ' + r1(end.level) + ' dB — قطع مفاجئ فوق -12، الصوت بيقف فجأة');
    if (shortFade) notes.push('⚠️ الخبو ' + r1(end.fade) + ' ث بس — أقل من 0.3 ث، النهاية حادة');
    if (longFade) notes.push('⚠️ الخبو ' + r1(end.fade) + ' ث — فوق 3 ث، النهاية بتتسحب على الفاضي');
    if (tooQuiet) notes.push('🚨 النهاية عند ' + r1(end.level) + ' dB — تحت -40، آخر الصوت بيضيع خالص');
    if (score >= 9) notes.push('✅ نهاية الصوت ناعمة');
    notes.push('🔧 إصلاح النهاية اتنسخ');
    var planText = penalty ? end.name + ': اختم عند -24 dB بخبو 1.2 ث (من ' + r1(end.level) + ' dB وخبو ' + r1(end.fade) + ' ث)' : 'نهاية الصوت ناعمة';
    return { ok: true, score: score, level: r1(end.level), fade: r1(end.fade), abrupt: abrupt, shortFade: shortFade, longFade: longFade, tooQuiet: tooQuiet, planText: planText, notes: notes };
  };

  // 807) نصوص الروابط: «اضغط هنا» ما بتقولش لقارئ الشاشة الرابط بيودي فين
  L.liveLinkTextScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على روابط الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش روابط في الصفحة دي'] };
    var vagueSet = { 'اضغط هنا': 1, 'هنا': 1, 'المزيد': 1, 'اقرأ المزيد': 1, 'click here': 1, 'here': 1, 'more': 1, 'read more': 1, 'link': 1, 'رابط': 1 };
    var bad = samples.filter(function (s) {
      var tx = String((s && s.text) || '').trim().toLowerCase();
      var aria = String((s && s.ariaLabel) || '').trim();
      return (tx === '' && !aria) || (!!vagueSet[tx] && !aria);
    });
    var issues = bad.length;
    var score = clamp10(10 - Math.min(issues * 2, 6));
    var problems = bad.map(function (s) { return s.id + ': نص رابط غامض — اكتب وصفًا واضحًا أو ضيف aria-label'; });
    var notes = ['روابط: ' + samples.length + ' — نصوص غامضة: ' + issues];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ نصوص الروابط وصفية');
    notes.push('🔧 قائمة الإصلاح اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'نصوص الروابط وصفية';
    return { ok: true, score: score, total: samples.length, issues: issues, planText: planText, notes: notes };
  };

  // 808) روابط واتساب: رقم بصفر محلي أو نص عربي مش مشفّر بيكسر الرابط
  L.whatsappLinkAudit = function (text) {
    var src = String(text || '');
    var re = /(https?:\/\/)?(wa\.me|api\.whatsapp\.com\/send|chat\.whatsapp\.com)([^\s"'<>]*)?/gi;
    var found = [], m;
    while ((m = re.exec(src)) !== null) {
      found.push({ raw: m[0], scheme: m[1] || '', host: m[2].toLowerCase(), path: m[3] || '' });
    }
    if (!found.length) return { ok: false, notes: ['الصق روابط واتساب — المدقق بيدوّر على wa.me وapi.whatsapp.com وchat.whatsapp.com'] };
    var penalty = 0, issues = 0;
    var notesDetail = [], planLines = [];
    function fixDigits(dgs) {
      if (dgs.charAt(0) === '0' && dgs.length === 11 && dgs.slice(0, 2) === '01') return '20' + dgs.slice(1);
      var stripped = dgs.replace(/^0+/, '');
      return stripped || dgs;
    }
    function encodedText(raw) {
      var tm = raw.match(/text=([^\s&]*)/);
      if (!tm || !tm[1]) return '';
      var val = tm[1];
      try { val = decodeURIComponent(val); } catch (e) { /* keep raw */ }
      return encodeURIComponent(val);
    }
    found.forEach(function (f) {
      var linkPenalty = 0;
      if (/^http:\/\//i.test(f.scheme)) { linkPenalty += 2; issues++; notesDetail.push('🚨 رابط http بدل https: ' + f.raw + ' — حوّله https'); }
      var unencoded = /text=[^&\s]*[؀-ۿ]/.test(f.raw);
      if (f.host === 'chat.whatsapp.com') {
        if (f.path.length < 10) { linkPenalty += 2; issues++; notesDetail.push('🚨 رابط دعوة قصير: ' + f.raw + ' — مسار الدعوة أقل من 10 حروف'); }
        planLines.push('https://chat.whatsapp.com' + f.path);
      } else {
        var rawPhone = '';
        if (f.host === 'wa.me') {
          rawPhone = f.path.replace(/^\//, '').split(/[?#]/)[0];
        } else {
          var pm = f.raw.match(/phone=([^\s&]*)/);
          rawPhone = pm ? pm[1] : '';
        }
        var dgs = rawPhone.replace(/\D/g, '');
        if (rawPhone.charAt(0) === '0') { linkPenalty += 3; issues++; notesDetail.push('🚨 رقم بيبدأ بصفر محلي: ' + f.raw + ' — شيل الصفر وحط كود الدولة'); }
        if (dgs.length < 10 || dgs.length > 15) { linkPenalty += 3; issues++; notesDetail.push('🚨 طول الرقم غلط (' + dgs.length + ' رقم): ' + f.raw + ' — الرقم الدولي من 10 لـ 15 رقم'); }
        if (unencoded) { linkPenalty += 2; issues++; notesDetail.push('🚨 نص عربي مش مشفّر في الرابط: ' + f.raw + ' — شفّره بـ encodeURIComponent'); }
        var fixed = 'https://wa.me/' + fixDigits(dgs);
        var enc = encodedText(f.raw);
        if (enc) fixed += '?text=' + enc;
        planLines.push(fixed);
      }
      penalty += linkPenalty;
    });
    var score = clamp10(10 - Math.min(penalty, 8));
    var notes = ['روابط واتساب: ' + found.length + ' — مشاكل: ' + issues + ' — خصم كلي: ' + penalty];
    notesDetail.slice(0, 6).forEach(function (n) { notes.push(n); });
    if (score >= 9) notes.push('✅ روابط واتساب سليمة — أرقام دولية ونصوص مشفّرة');
    notes.push('🔧 الروابط المصححة اتنسخت');
    return { ok: true, score: score, links: found.length, issues: issues, penalty: penalty, planText: planLines.join('\n'), notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta140panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 802–808'); h.style.flex = '1';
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

  tool('802) مدقق خلط العامية والفصحى (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nذهب الولد إلى السوق في الصباح واشترى الخبز ثم عاد إلى البيت قبل الظهر.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الخلط'); var o = out(s);
    b.onclick = function () { var r = L.dialectMixAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المقابلات الفصيحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('803) مخطط خصائص إعادة الرسم (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل خاصية — الخاصية | عدد العناصر:\nleft | 12\ntransform | 30'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط الرسم'); var o = out(s);
    b.onclick = function () { var r = L.repaintPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'البدائل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('804) مدقق وسوم روبوتات الصفحات (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صفحة — الصفحة | التوجيهات:\nالرئيسية | index, follow\nصفحة الشكر | noindex'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الروبوتات'); var o = out(s);
    b.onclick = function () { var r = L.metaRobotsAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الإصلاحات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('805) مدقق تناوب المتكلمين (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل لقطة — اللقطة | المتكلم:\nلقطة 1 | أحمد\nلقطة 2 | سارة\nلقطة 3 | أحمد'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التناوب'); var o = out(s);
    b.onclick = function () { var r = L.shotReverseShotAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الإصلاحات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('806) مدقق خبو نهاية الصوت (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مقطع — المقطع | آخر مستوى dB | مدة الخبو ث:\nالختام | -24 | 1.2'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الخبو'); var o = out(s);
    b.onclick = function () { var r = L.endingFadeAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'إصلاح النهاية اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('807) فحص نصوص الروابط على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الروابط'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta140drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var anchors = document.querySelectorAll('a');
      for (var i = 0; i < anchors.length && samples.length < 60; i++) {
        var a = anchors[i];
        if (skip(a)) continue;
        samples.push({ id: a.id || ('a-' + (i + 1)), text: (a.textContent || '').trim(), ariaLabel: (a.getAttribute && a.getAttribute('aria-label')) || '' });
      }
      var r = L.liveLinkTextScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة الإصلاح اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('808) مدقق روابط واتساب (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق روابط واتساب:\nhttps://wa.me/201012345678?text=مرحبا'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق واتساب'); var o = out(s);
    b.onclick = function () { var r = L.whatsappLinkAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الروابط المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta140drawerSec')) return;
    var sec = el('div'); sec.id = 'ta140drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 802–808');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta140drawerSec')) clearInterval(iv); }, 500);
})();
