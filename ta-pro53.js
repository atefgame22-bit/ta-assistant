// ta-pro53-v1 — hourly 2026-12-16: items 267-276
// 267 source freshness checker (browsing: how old is this source?),
// 268 quote verifier (quality: verbatim match against source text),
// 269 comment-bait risk checker (production: policy-safe engagement),
// 270 character name-lock checker (production: one spelling per name),
// 271 Arabic time-phrase parser (tools: «بكرة ٨ بالليل» -> datetime),
// 272 thumbnail size estimator (tools: KB estimate vs platform limits),
// 273 safe-area live auditor (mobile UX: notch/home-bar overlap probe),
// 274 overconfidence checker (quality: absolute claims without hedges),
// 275 loop + end-screen planner (production: last-seconds timing plan),
// 276 skim planner (browsing: 30s / 2min reading plan for long text).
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
  function sentences(s) {
    return String(s || '').split(/[.!؟?\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function mmss(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + pad(sec % 60); }

  // 267) A search result is only as good as its date. Parse the date a
  // page/result carries (ISO, d/m/y, Arabic or English month names, or
  // a relative «منذ ٣ أيام») and grade its age against today.
  var MONTHS_AR = { 'يناير': 0, 'فبراير': 1, 'مارس': 2, 'ابريل': 3, 'أبريل': 3, 'مايو': 4, 'يونيو': 5, 'يوليو': 6, 'اغسطس': 7, 'أغسطس': 7, 'سبتمبر': 8, 'اكتوبر': 9, 'أكتوبر': 9, 'نوفمبر': 10, 'ديسمبر': 11 };
  var MONTHS_EN = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  L.freshness = function (dateText, todayISO) {
    var t = digits(String(dateText || '')).trim();
    if (!t) return { ok: false, notes: ['الصق تاريخ المصدر (مثال: 2026-12-10 أو 10 ديسمبر 2026 أو «منذ 3 أيام»)'] };
    var today = todayISO ? new Date(todayISO + 'T12:00:00') : new Date();
    if (isNaN(today.getTime())) today = new Date();
    today.setHours(12, 0, 0, 0);
    var d = null, m;
    if ((m = t.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))) d = new Date(+m[1], +m[2] - 1, +m[3], 12);
    else if ((m = t.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/))) d = new Date(+m[3], +m[2] - 1, +m[1], 12);
    else if ((m = t.match(/(\d{1,2})\s+([^\d\s]+)\s+(\d{4})/))) {
      var mon = MONTHS_AR[m[2]] != null ? MONTHS_AR[m[2]] : MONTHS_EN[String(m[2]).slice(0, 3).toLowerCase()];
      if (mon != null) d = new Date(+m[3], mon, +m[1], 12);
    }
    if (!d) {
      var n = normAr(t);
      if (/(اليوم|النهارده|today)/.test(n)) d = new Date(today);
      else if (/(امس|امبارح|yesterday)/.test(n)) { d = new Date(today); d.setDate(d.getDate() - 1); }
      else if ((m = n.match(/(\d+)\s*(يوم|ايام|days?)/))) { d = new Date(today); d.setDate(d.getDate() - (+m[1])); }
      else if ((m = n.match(/(\d+)\s*(اسبوع|اسابيع|weeks?)/))) { d = new Date(today); d.setDate(d.getDate() - (+m[1]) * 7); }
      else if ((m = n.match(/(\d+)\s*(شهر|اشهر|months?)/))) { d = new Date(today); d.setMonth(d.getMonth() - (+m[1])); }
      else if ((m = n.match(/(\d+)\s*(سنه|سنين|years?)/))) { d = new Date(today); d.setFullYear(d.getFullYear() - (+m[1])); }
    }
    if (!d || isNaN(d.getTime())) return { ok: false, notes: ['ما عرفتش أقرأ التاريخ — جرّب صيغة: 2026-12-10 أو «10 ديسمبر 2026» أو «منذ 3 أيام»'] };
    var age = Math.round((today - d) / 86400000);
    var iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    var notes = ['تاريخ المصدر: ' + iso];
    var score;
    if (age < 0) { score = 2; notes.push('⚠️ التاريخ في المستقبل (' + (-age) + ' يوم) — راجع المصدر، ممكن يكون خطأ أو محتوى مجدول'); }
    else if (age <= 7) { score = 10; notes.push('مصدر طازج (' + age + ' يوم) — صالح للأخبار والأسعار ✓'); }
    else if (age <= 30) { score = 8; notes.push('حديث نسبيًا (' + age + ' يوم) ✓'); }
    else if (age <= 90) { score = 6; notes.push('عمره ' + age + ' يوم — كويس للمعلومات العامة، بحذر في الأخبار'); }
    else if (age <= 365) { score = 4; notes.push('⚠️ قديم (' + age + ' يوم) — دوّر على مصدر أحدث قبل ما تعتمد عليه'); }
    else { score = 2; notes.push('⚠️ قديم جدًا (' + age + ' يوم) — للخلفية بس، مش لدليل حالي'); }
    return { ok: true, score: score, ageDays: age, iso: iso, notes: notes };
  };

  // 268) A quote attributed to a source must exist in that source word
  // for word (modulo Arabic spelling variants). Verbatim = 10; a
  // paraphrase dressed as a quote gets flagged with its missing words.
  L.quoteCheck = function (quote, source) {
    var q = words(quote), s = words(source);
    if (q.length < 4) return { ok: false, notes: ['الصق الاقتباس (4 كلمات+)'] };
    if (s.length < 8) return { ok: false, notes: ['الصق نص المصدر كامل (8 كلمات+) عشان أقارن بيه'] };
    var qn = q.join(' '), sn = s.join(' ');
    var verbatim = sn.indexOf(qn) !== -1;
    var bag = {};
    s.forEach(function (w) { bag[w] = (bag[w] || 0) + 1; });
    var missing = [], matched = 0;
    q.forEach(function (w) {
      if (bag[w] > 0) { bag[w]--; matched++; }
      else if (missing.indexOf(w) === -1) missing.push(w);
    });
    var pct = Math.round((matched / q.length) * 100);
    var score = verbatim ? 10 : pct >= 90 ? 8 : pct >= 75 ? 6 : pct >= 55 ? 4 : 2;
    var notes = [];
    if (verbatim) notes.push('الاقتباس موجود حرفيًا في المصدر ✓');
    else {
      notes.push('الاقتباس مش حرفي — تطابق الكلمات ' + pct + '%');
      if (missing.length) notes.push('كلمات في الاقتباس مش في المصدر: ' + missing.slice(0, 8).join('، '));
      notes.push(pct >= 75 ? 'قريب من النص — صلّح الكلمات المختلفة أو قدّمه كتلخيص مش اقتباس' : '⚠️ ده تلخيص بصياغتك — ما يتحطش بين علامات تنصيص');
    }
    return { ok: true, score: score, verbatim: verbatim, matchPct: pct, missing: missing, notes: notes };
  };

  // 269) Engagement bait («اكتب رقمك», «اشترك عشان تكسب») risks
  // platform penalties; an opinion question is the safe pinned-comment
  // form the channel already uses. Scan description/pinned text.
  var BAIT = [
    { re: /(اكتب|سيب|علق ب|علّق ب)\s*(رقم|رقمك|رقم موبايل)/, label: 'طلب رقم موبايل في التعليقات' },
    { re: /(اشترك|لايك|شير).{0,20}(عشان|للفوز|تكسب|هتكسب|جايزه|جائزه)/, label: 'اشتراك/لايك مقابل جائزة' },
    { re: /(مسابقه|مسابقة).{0,30}(اشترك|علق|علّق|شير)/, label: 'مسابقة مشروطة بالتفاعل' },
    { re: /(ابعت|ابعث)\s*(كلمه|كلمة|رساله|رسالة)\s*(في|علي|على)?\s*(الخاص|الواتس)/, label: 'توجيه لرسائل خاصة' },
    { re: /(هختار|هنختار|سيتم اختيار)\s*(فائز|فايز|واحد من)/, label: 'وعد باختيار فائز من المعلقين' },
    { re: /(علق|علّق)\s*(بـ|ب)?\s*(تم|نعم|لا|رقم)/, label: 'تعليق بكلمة/رقم جاهز' },
    { re: /like (and|&) subscribe to win/i, label: 'like-and-subscribe-to-win' }
  ];
  var SAFE_Q = /(انت شايف|إنت شايف|مين الغلطان|مين الصح|لو كنت مكانه|لو كنتي مكانها|ايه رايك|إيه رأيك|تفتكر|تتوقع ايه)/;
  L.baitRisk = function (text) {
    var t = String(text || '').trim();
    if (t.length < 10) return { ok: false, notes: ['الصق نص الوصف أو التعليق المثبّت (10 حروف+)'] };
    var n = normAr(t);
    var hits = BAIT.filter(function (b) { return b.re.test(t) || b.re.test(n); }).map(function (b) { return b.label; });
    var safe = SAFE_Q.test(t) || SAFE_Q.test(n);
    var score = Math.max(0, 10 - hits.length * 3 - (safe ? 0 : 1));
    var notes = [];
    if (hits.length) hits.forEach(function (h) { notes.push('⚠️ طُعم تفاعل: ' + h); });
    else notes.push('مفيش طُعم تفاعل مكشوف ✓');
    if (safe) notes.push('في سؤال رأي آمن (صيغة التعليق المثبّت المعتمدة) ✓');
    else notes.push('مفيش سؤال رأي — أضف «مين الغلطان؟» أو «لو كنت مكانه؟» بدل أي طُعم');
    if (hits.length) notes.push('البديل الآمن: سؤال رأي واحد مثبّت، من غير وعود ولا أرقام');
    return { ok: true, score: score, hits: hits, safeQuestion: safe, notes: notes };
  };

  // 270) Same character, three spellings (سامي/سامى/ساميي) breaks
  // subtitle consistency and TTS pronunciation. Group spelling
  // variants of each name and lock the majority spelling.
  function skeleton(w) {
    return normAr(w).replace(/(.)\1+/g, '$1');
  }
  L.nameLock = function (script, namesCsv) {
    var text = String(script || '');
    if (words(text).length < 20) return { ok: false, notes: ['الصق السكريبت (20 كلمة+)'] };
    var names = String(namesCsv || '').split(/[،,]/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!names.length) {
      var found = {};
      var re = /(قال|قالت|رد|ردت|سأل|سالت|صرخ|صرخت|همس|همست)\s+([^\s.,،!?؟:؛"«»()]+)/g, mm;
      while ((mm = re.exec(text))) { if (mm[2] && mm[2].length >= 2) found[mm[2]] = true; }
      names = Object.keys(found);
    }
    if (!names.length) return { ok: false, notes: ['ما لقيتش أسماء بعد «قال/قالت» — اكتب الأسماء مفصولة بفواصل في الخانة التانية'] };
    var toks = text.split(/[\s.,،!?؟:؛"«»()\-–—\[\]\n]+/).filter(Boolean);
    var groups = names.map(function (name) {
      var sk = skeleton(name), variants = {};
      toks.forEach(function (tok) { if (skeleton(tok) === sk) variants[tok] = (variants[tok] || 0) + 1; });
      var forms = Object.keys(variants).sort(function (a, b) { return variants[b] - variants[a]; });
      return { name: name, forms: forms, counts: variants, total: forms.reduce(function (a, f) { return a + variants[f]; }, 0), inconsistent: forms.length > 1 };
    }).filter(function (g) { return g.total > 0; });
    if (!groups.length) return { ok: false, notes: ['الأسماء دي مش ظاهرة في النص — راجع الإملاء'] };
    var bad = groups.filter(function (g) { return g.inconsistent; });
    var score = bad.length === 0 ? 10 : bad.length === 1 ? 7 : bad.length === 2 ? 5 : 3;
    var notes = [];
    groups.forEach(function (g) {
      if (g.inconsistent) notes.push('⚠️ «' + g.name + '» مكتوب ' + g.forms.length + ' صيغ: ' + g.forms.map(function (f) { return f + '×' + g.counts[f]; }).join('، ') + ' — اقفل على «' + g.forms[0] + '»');
      else notes.push('«' + g.forms[0] + '» ثابت (' + g.total + ' مرة) ✓');
    });
    var lockText = groups.map(function (g) { return g.forms[0]; }).join('، ');
    notes.push('قائمة القفل: ' + lockText);
    return { ok: true, score: score, groups: groups, inconsistentCount: bad.length, lockText: lockText, notes: notes };
  };

  // 271) «بكرة ٨ بالليل» is how deadlines are actually spoken. Parse
  // Egyptian time phrases into a concrete datetime + countdown.
  var WEEKDAYS = { 'الاحد': 0, 'الأحد': 0, 'الاتنين': 1, 'الاثنين': 1, 'التلات': 2, 'الثلاثاء': 2, 'الاربع': 3, 'الأربعاء': 3, 'الخميس': 4, 'الجمعه': 5, 'الجمعة': 5, 'السبت': 6 };
  L.timePhrase = function (text, baseISO) {
    var t = digits(String(text || '')).trim();
    if (!t) return { ok: false, notes: ['اكتب معاد بالعامية — مثال: «بكرة ٨ بالليل» أو «بعد ساعتين» أو «الخميس 10 الصبح»'] };
    var base = baseISO ? new Date(baseISO) : new Date();
    if (isNaN(base.getTime())) base = new Date();
    var n = normAr(t);
    var d = new Date(base); var m; var daySet = false;
    if (/(بعد بكره|بعد بكرة)/.test(n)) { d.setDate(d.getDate() + 2); daySet = true; }
    else if (/(بكره|بكرة|غدا|غدًا)/.test(n)) { d.setDate(d.getDate() + 1); daySet = true; }
    else if (/(النهارده|اليوم|انهارده)/.test(n)) { daySet = true; }
    else {
      for (var wd in WEEKDAYS) {
        if (n.indexOf(normAr(wd)) !== -1) {
          var diff = (WEEKDAYS[wd] - d.getDay() + 7) % 7;
          if (diff === 0) diff = 7;
          d.setDate(d.getDate() + diff); daySet = true; break;
        }
      }
    }
    var relMin = null;
    if ((m = n.match(/بعد\s*(نص\s*ساعه|نصف\s*ساعه)/))) relMin = 30;
    else if ((m = n.match(/بعد\s*(ساعتين)/))) relMin = 120;
    else if ((m = n.match(/بعد\s*(\d+)\s*(ساعه|ساعات|ساعة)/))) relMin = (+m[1]) * 60;
    else if ((m = n.match(/بعد\s*(\d+)\s*(دقيقه|دقايق|دقيقة)/))) relMin = (+m[1]);
    else if (/بعد\s*ساعه/.test(n)) relMin = 60;
    if (relMin != null) { d = new Date(base.getTime() + relMin * 60000); daySet = true; }
    else {
      var hour = null, min = 0;
      if ((m = n.match(/(?:الساعه|الساعة)\s*(\d{1,2})(?:[:.](\d{2}))?/))) { hour = +m[1]; min = m[2] ? +m[2] : 0; }
      else if ((m = n.match(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(بالليل|الصبح|العصر|المغرب|الضهر|الظهر|مساء|صباحا)/))) { hour = +m[1]; min = m[2] ? +m[2] : 0; }
      if (hour != null) {
        if (/(بالليل|المغرب|مساء)/.test(n) && hour < 12) hour += 12;
        else if (/العصر/.test(n) && hour < 12) hour += 12;
        else if (/(الصبح|صباحا)/.test(n) && hour === 12) hour = 0;
        d.setHours(hour, min, 0, 0);
        if (!daySet && d.getTime() <= base.getTime()) d.setDate(d.getDate() + 1);
      } else if (!daySet) {
        return { ok: false, notes: ['ما فهمتش المعاد — جرّب: «بكرة ٨ بالليل»، «بعد ساعتين»، «الخميس 10 الصبح»'] };
      } else {
        d.setHours(12, 0, 0, 0);
      }
    }
    var inMin = Math.round((d.getTime() - base.getTime()) / 60000);
    var iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    var human = inMin < 60 ? ('بعد ' + inMin + ' دقيقة') : inMin < 1440 ? ('بعد ' + Math.round(inMin / 60 * 10) / 10 + ' ساعة') : ('بعد ' + Math.round(inMin / 1440 * 10) / 10 + ' يوم');
    return { ok: true, iso: iso, inMinutes: inMin, notes: ['المعاد: ' + iso + ' (' + human + ')'] };
  };

  // 272) A thumbnail over the platform size limit gets recompressed
  // into mush. Estimate file size from dimensions/format/quality and
  // grade it against YouTube's 2MB cap before uploading.
  L.thumbSize = function (w, h, format, quality) {
    var W = parseInt(digits(String(w || '')), 10), H = parseInt(digits(String(h || '')), 10);
    if (!W || !H || W < 50 || H < 50) return { ok: false, notes: ['اكتب أبعاد الصورة (مثال: 1280 × 720)'] };
    var f = String(format || 'jpg').toLowerCase().replace('jpeg', 'jpg');
    var q = parseInt(digits(String(quality || '')), 10); if (!q || q < 10 || q > 100) q = 85;
    var bpp = f === 'png' ? 1.1 : f === 'webp' ? 0.13 * (q / 85) : 0.22 * (q / 85);
    var kb = Math.round(W * H * bpp / 1024);
    var mb = Math.round(kb / 1024 * 100) / 100;
    var notes = ['الحجم التقديري: ' + kb + ' كيلوبايت (' + mb + ' ميجا) بصيغة ' + f.toUpperCase() + ' جودة ' + q];
    var score;
    if (kb <= 2048) { score = 10; notes.push('جوه حد يوتيوب (2 ميجا) ✓'); }
    else if (kb <= 4096) { score = 6; notes.push('⚠️ فوق حد يوتيوب 2 ميجا — قلّل الجودة لـ80 أو حوّل JPG'); }
    else { score = 3; notes.push('⚠️ كبير جدًا على كل المنصات — صغّر لـ1280×720 وJPG جودة 80'); }
    if (f === 'png' && kb > 500) notes.push('PNG للصور الفوتوغرافية تقيل — JPG أوفر بكتير بنفس الشكل');
    var ratio = Math.round(W / H * 100) / 100;
    notes.push(Math.abs(ratio - 16 / 9) < 0.03 ? 'النسبة 16:9 ✓' : 'النسبة ' + ratio + ':1 — يوتيوب بيحب 16:9 (1280×720)');
    return { ok: true, score: score, kb: kb, mb: mb, notes: notes };
  };

  // 273) On notched phones the composer/header can slide under the
  // home bar or camera cutout. Grade a live probe of safe-area
  // insets + viewport-fit + control distances from the edges.
  L.safeArea = function (probe) {
    var p = probe || {};
    if (!p.insets || typeof p.viewportFitCover !== 'boolean') return { ok: false, notes: ['القياس محتاج قراءة حية من الشاشة — دوس الزرار على موبايلك'] };
    var ins = p.insets, notes = [], score = 0;
    if (p.viewportFitCover) { score += 3; notes.push('viewport-fit=cover مفعّل — التطبيق بيستخدم الشاشة كلها صح ✓'); }
    else notes.push('⚠️ viewport-fit=cover مش موجود — المحتوى ممكن ينزل تحت النوتش');
    var cb = typeof p.composerBottom === 'number' ? p.composerBottom : null;
    if (cb != null) {
      if (cb >= ins.bottom) { score += 4; notes.push('الكومبوزر فوق شريط الهوم بمسافة آمنة (' + Math.round(cb) + 'px ≥ ' + Math.round(ins.bottom) + 'px) ✓'); }
      else notes.push('⚠️ الكومبوزر نازل ' + Math.round(ins.bottom - cb) + 'px تحت منطقة الأمان — أضف padding-bottom: env(safe-area-inset-bottom)');
    }
    var ht = typeof p.headerTop === 'number' ? p.headerTop : null;
    if (ht != null) {
      if (ht >= ins.top) { score += 3; notes.push('الهيدر تحت النوتش بمسافة آمنة (' + Math.round(ht) + 'px ≥ ' + Math.round(ins.top) + 'px) ✓'); }
      else notes.push('⚠️ الهيدر لازق في النوتش — أضف padding-top: env(safe-area-inset-top)');
    }
    if (ins.top === 0 && ins.bottom === 0) notes.push('الجهاز ده مالوش نوتش/شريط هوم — المناطق الآمنة صفر، وده طبيعي');
    return { ok: true, score: Math.min(10, score), notes: notes };
  };

  // 274) Absolute claims («دايمًا», «مستحيل», «100% أكيد») without a
  // hedge or source are where answers go wrong. Count absolutes vs
  // hedges and grade the calibration.
  var ABSOLUTES = ['دايما', 'دائما', 'ابدا', 'أبدا', 'مستحيل', 'اكيد', 'أكيد', 'مضمون', 'كل الناس', 'مفيش حد', 'مافيش حد', 'نهائيا', 'نهائيًا', 'always', 'never', 'definitely', 'guaranteed', '100%'];
  var HEDGES = ['غالبا', 'غالبًا', 'ممكن', 'علي الارجح', 'على الأرجح', 'حسب', 'تقريبا', 'تقريبًا', 'احيانا', 'أحيانًا', 'usually', 'probably', 'might', 'around'];
  L.overconfidence = function (text) {
    var t = String(text || '');
    var w = words(t);
    if (w.length < 20) return { ok: false, notes: ['الصق الرد (20 كلمة+) عشان أقيس ثقته'] };
    var n = ' ' + normAr(t) + ' ';
    function count(list) {
      var c = 0, found = [];
      list.forEach(function (term) {
        var tt = normAr(term);
        var idx = n.indexOf(tt);
        while (idx !== -1) { c++; if (found.indexOf(term) === -1) found.push(term); idx = n.indexOf(tt, idx + tt.length); }
      });
      return { c: c, found: found };
    }
    var abs = count(ABSOLUTES), hed = count(HEDGES);
    var per100 = Math.round(abs.c / w.length * 1000) / 10;
    var score = abs.c === 0 ? 10 : abs.c <= 2 && hed.c >= 1 ? 8 : abs.c <= 2 ? 7 : abs.c <= 4 ? 5 : 3;
    var notes = ['إطلاقات: ' + abs.c + ' (' + per100 + ' لكل 100 كلمة) — تخفيفات: ' + hed.c];
    if (abs.found.length) notes.push('كلمات الإطلاق: ' + abs.found.slice(0, 6).join('، '));
    if (abs.c >= 3 && hed.c === 0) notes.push('⚠️ ثقة زايدة — خفّف بـ«غالبًا/حسب المصدر» أو هات دليل لكل إطلاق');
    else if (abs.c === 0) notes.push('معايرة ممتازة — مفيش إطلاقات من غير دليل ✓');
    else notes.push('الثقة معقولة — راجع كل إطلاق: له مصدر ولا تخفيف؟');
    return { ok: true, score: score, absolutes: abs.c, hedges: hed.c, per100: per100, notes: notes };
  };

  // 275) The last seconds decide loops (Shorts) and end-screen clicks
  // (long videos). Turn a duration into an exact timing plan.
  L.loopPlanner = function (durationSec, kind) {
    var D = parseFloat(digits(String(durationSec || '')).replace(',', '.'));
    if (!D || D < 10) return { ok: false, notes: ['اكتب مدة الفيديو بالثواني (10+)'] };
    var isShort = String(kind || 'short').toLowerCase().indexOf('long') === -1 && D <= 180;
    var notes = [], score, plan;
    if (isShort) {
      var loopStart = Math.max(0, D - 2);
      plan = 'آخر ثانيتين (' + mmss(loopStart) + '–' + mmss(D) + '): نفس كادر/جملة أول ثانية عشان اللوب يكمّل من غير ما يبان';
      score = D >= 45 && D <= 62 ? 10 : D >= 30 && D <= 90 ? 8 : 6;
      notes.push(plan);
      notes.push('سؤال التعليق يظهر قبل ' + mmss(Math.max(0, D - 5)) + ' عشان المشاهد يلحق يقراه');
      notes.push('الشورتات مالهاش شاشة نهاية — اللوب هو أداة الاحتفاظ الوحيدة هنا');
      if (score < 10) notes.push('المدة المثالية للشورت 45–62 ثانية — المدة دي ' + D + ' ثانية');
    } else {
      var endStart = Math.max(0, D - 20), cardAt = Math.min(D - 30, 60);
      plan = 'شاشة النهاية: ' + mmss(endStart) + '–' + mmss(D) + ' (آخر 5–20 ثانية) — فيديو تالي + اشتراك';
      score = D >= 480 ? 10 : D >= 180 ? 8 : 6;
      notes.push(plan);
      notes.push('أول بطاقة (Card) عند ' + mmss(cardAt) + ' على أقوى لحظة فضول، مش في أول 30 ثانية');
      notes.push('آخر 20 ثانية من غير محتوى جديد — خاتمة + توجيه للفيديو التالي بس');
    }
    return { ok: true, score: score, isShort: isShort, plan: plan, notes: notes };
  };

  // 276) Nobody reads 4000 words on a phone. Build a skim plan: the
  // lead sentence of every paragraph, total reading time, and what
  // fits in 30 seconds vs 2 minutes.
  L.skimPlan = function (text) {
    var t = String(text || '').trim();
    var all = words(t);
    if (all.length < 80) return { ok: false, notes: ['الصق مقال طويل (80 كلمة+) عشان أعمل خطة قراءة سريعة'] };
    var paras = t.split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
    if (paras.length < 2) paras = sentences(t).reduce(function (acc, s, i) { if (i % 3 === 0) acc.push(s); else acc[acc.length - 1] += '. ' + s; return acc; }, []);
    var leads = paras.map(function (p) { var ss = sentences(p); return ss.length ? ss[0] : p.slice(0, 120); });
    var minutes = Math.round(all.length / 180 * 10) / 10;
    var skim30 = [], acc = 0;
    for (var i = 0; i < leads.length && acc < 90; i++) { skim30.push(leads[i]); acc += words(leads[i]).length; }
    var planText = leads.map(function (l, i2) { return (i2 + 1) + '. ' + l; }).join('\n');
    var notes = [
      'النص ' + all.length + ' كلمة ≈ ' + minutes + ' دقيقة قراءة كاملة',
      'خطة 30 ثانية (' + skim30.length + ' فقرة): ' + skim30.join(' — ').slice(0, 300),
      'خطة دقيقتين: كل جمل الافتتاح تحت (' + leads.length + ' فقرة)'
    ];
    return { ok: true, score: 10, words: all.length, minutes: minutes, paragraphs: paras.length, leads: leads, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta53panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 267–276'); h.style.flex = '1';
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
  function cairoToday() {
    try {
      var parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
      return parts;
    } catch (e) { return null; }
  }

  tool('267) فاحص حداثة المصدر', function (s) {
    var t = el('input'); t.placeholder = 'تاريخ المصدر: 2026-12-10 أو «10 ديسمبر 2026» أو «منذ 3 أيام»';
    var b = el('button', 'ta22btn primary', 'افحص الحداثة'); var o = out(s);
    b.onclick = function () { scored(o, L.freshness(t.value, cairoToday())); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('268) التحقق من اقتباس', function (s) {
    var q = el('textarea'); q.placeholder = 'الاقتباس المنسوب للمصدر'; q.style.minHeight = '60px';
    var src = el('textarea'); src.placeholder = 'نص المصدر نفسه — هقارن حرفيًا'; src.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'تحقق من الاقتباس'); var o = out(s);
    b.onclick = function () { scored(o, L.quoteCheck(q.value, src.value)); };
    s.appendChild(q); s.appendChild(src); s.appendChild(b);
  });

  tool('269) فاحص طُعم التعليقات', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق الوصف أو التعليق المثبّت — هفحص طُعم التفاعل المحظور'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'افحص الطُعم'); var o = out(s);
    b.onclick = function () { scored(o, L.baitRisk(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('270) قفل أسماء الشخصيات', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق السكريبت — هطلع صيغ كل اسم'; t.style.minHeight = '90px';
    var nm = el('input'); nm.placeholder = 'الأسماء بفواصل (اختياري — أو سيبها وأنا أطلعها من «قال/قالت»)';
    var b = el('button', 'ta22btn primary', 'اقفل الأسماء'); var o = out(s);
    b.onclick = function () {
      var r = L.nameLock(t.value, nm.value); scored(o, r);
      if (r.ok) copy(r.lockText, 'قائمة القفل اتنسخت ✓');
    };
    s.appendChild(t); s.appendChild(nm); s.appendChild(b);
  });

  tool('271) معاد بالعامية → تاريخ', function (s) {
    var t = el('input'); t.placeholder = 'مثال: بكرة ٨ بالليل / بعد ساعتين / الخميس 10 الصبح';
    var b = el('button', 'ta22btn primary', 'حوّل المعاد'); var o = out(s);
    b.onclick = function () {
      var r = L.timePhrase(t.value); scored(o, r);
      if (r.ok) copy(r.iso, 'المعاد اتنسخ ✓');
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('272) مقدّر حجم الصورة المصغّرة', function (s) {
    var w = el('input'); w.placeholder = 'العرض (1280)'; w.inputMode = 'numeric';
    var hh = el('input'); hh.placeholder = 'الارتفاع (720)'; hh.inputMode = 'numeric';
    var f = el('input'); f.placeholder = 'الصيغة: jpg / png / webp';
    var b = el('button', 'ta22btn primary', 'قدّر الحجم'); var o = out(s);
    b.onclick = function () { scored(o, L.thumbSize(w.value, hh.value, f.value || 'jpg', 85)); };
    s.appendChild(w); s.appendChild(hh); s.appendChild(f); s.appendChild(b);
  });

  tool('273) تدقيق منطقة الأمان (قياس حي)', function (s) {
    s.appendChild(el('div', null, 'بيقيس النوتش وشريط الهوم على جهازك فعليًا ويتأكد إن الكومبوزر والهيدر مش تحتها.'));
    var b = el('button', 'ta22btn primary', 'دقّق منطقة الأمان'); var o = out(s);
    b.onclick = function () {
      var probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)';
      document.body.appendChild(probe);
      var cs = getComputedStyle(probe);
      var insets = { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0, left: parseFloat(cs.paddingLeft) || 0, right: parseFloat(cs.paddingRight) || 0 };
      probe.remove();
      var meta = document.querySelector('meta[name="viewport"]');
      var cover = !!(meta && /viewport-fit\s*=\s*cover/.test(meta.getAttribute('content') || ''));
      var comp = document.getElementById('composer') || document.querySelector('.composer, #row');
      var hdr = document.querySelector('header, .header, #hdr');
      var vh = window.innerHeight;
      scored(o, L.safeArea({
        insets: insets, viewportFitCover: cover,
        composerBottom: comp ? Math.round(vh - comp.getBoundingClientRect().bottom) : null,
        headerTop: hdr ? Math.round(hdr.getBoundingClientRect().top) : null
      }));
    };
    s.appendChild(b);
  });

  tool('274) فاحص الثقة الزايدة', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق أي رد — هعدّ الإطلاقات («دايمًا/مستحيل/100%») مقابل التخفيفات'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'افحص الثقة'); var o = out(s);
    b.onclick = function () { scored(o, L.overconfidence(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('275) مخطط اللوب وشاشة النهاية', function (s) {
    var t = el('input'); t.placeholder = 'مدة الفيديو بالثواني (مثال: 58 أو 620)'; t.inputMode = 'decimal';
    var b = el('button', 'ta22btn primary', 'خطط النهاية'); var o = out(s);
    b.onclick = function () {
      var d = parseFloat(digits(t.value).replace(',', '.'));
      var r = L.loopPlanner(t.value, d > 180 ? 'long' : 'short'); scored(o, r);
      if (r.ok) copy(r.plan, 'خطة النهاية اتنسخت ✓');
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('276) خطة قراءة سريعة لمقال طويل', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق مقال أو صفحة طويلة — هرجعلك خطة 30 ثانية ودقيقتين'; t.style.minHeight = '100px';
    var b = el('button', 'ta22btn primary', 'اعمل خطة القراءة'); var o = out(s);
    b.onclick = function () {
      var r = L.skimPlan(t.value); scored(o, r);
      if (r.ok) copy(r.planText, 'خطة القراءة اتنسخت ✓');
    };
    s.appendChild(t); s.appendChild(b);
  });

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta53drawerSec')) return;
    var sec = el('div'); sec.id = 'ta53drawerSec';
    sec.appendChild(el('strong', null, '🛠️ أدوات 267–276'));
    var b = el('button', 'ta22btn', '🛠️ حداثة مصدر + تحقق اقتباس + طُعم تعليقات + قفل أسماء + معاد عامية + حجم مصغّرة + أمان شاشة + ثقة + لوب + قراءة سريعة');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta53 = L;
})();
