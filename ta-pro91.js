// ta-pro91-v1 — hourly 2026-12-17 21:26 Cairo: items 459-465
// 459 threshold-verdict audit (quality: مدقق أحكام العتبات),
// 460 brotli compression planner (speed: مخطط ترقية الضغط Brotli),
// 461 link-text audit (browsing: مدقق نصوص الروابط الوصفية),
// 462 reaction-shot coverage (production: مدقق تغطية لقطات رد الفعل),
// 463 fixed-title timing audit (production: مدقق ظهور العنوان الثابت),
// 464 viewport density scan (interface: فحص كثافة عناصر الشاشة),
// 465 commit-message audit (tools: مدقق رسائل الكوميت).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro91-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function normAr(s) {
    return digits(s).toLowerCase()
      .replace(/[ً-ٰٟـ]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[،؛؟]/g, ' ')
      .replace(/[^؀-ۿa-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  // 459) أحكام العتبات: تقرير بيقول «ناجح» ورقمه تحت الحد — الحكم بيتحسب من جديد
  L.thresholdVerdict = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مؤشر — المؤشر | القيمة | الحد | الاتجاه | الحكم المعلن: احتفاظ | 65 | 55 | >= | ناجح'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var v = num(p[1]), th = num(p[2]);
      if (v === null || th === null) { invalid++; return; }
      var dirRaw = p[3] || '';
      var dir = (dirRaw.indexOf('<') !== -1 || dirRaw.indexOf('≤') !== -1 || normAr(dirRaw).indexOf('اقل') !== -1) ? '<=' : '>=';
      var declared = null;
      if (p[4]) {
        var d = normAr(p[4]);
        if (d.indexOf('ناجح') !== -1 || d.indexOf('pass') !== -1 || d.indexOf('عدي') !== -1) declared = true;
        else if (d.indexOf('فاشل') !== -1 || d.indexOf('fail') !== -1 || d.indexOf('راسب') !== -1 || d.indexOf('ساقط') !== -1) declared = false;
      }
      var actual = dir === '>=' ? v >= th : v <= th;
      var margin = dir === '>=' ? v - th : th - v;
      var borderline = th !== 0 && Math.abs(v - th) <= Math.abs(th) * 0.05;
      rows.push({ name: p[0], value: v, threshold: th, dir: dir, actual: actual, declared: declared, margin: r1(margin), borderline: borderline, mismatch: declared !== null && declared !== actual });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج سطر مفهوم على الأقل — الصيغة: احتفاظ | 65 | 55 | >= | ناجح'] };
    var mismatches = rows.filter(function (r) { return r.mismatch; });
    var borderlines = rows.filter(function (r) { return r.borderline; });
    var passed = rows.filter(function (r) { return r.actual; }).length;
    var score = clamp10(10 - mismatches.length * 2.5 - borderlines.length - invalid * 0.5);
    var notes = ['مؤشرات: ' + rows.length + ' — ناجحة فعليًا: ' + passed + ' — أحكام معلنة غلط: ' + mismatches.length + ' — على الحافة: ' + borderlines.length];
    mismatches.slice(0, 4).forEach(function (r) { notes.push('🚨 «' + r.name + '» معلن ' + (r.declared ? 'ناجح' : 'فاشل') + ' لكن قيمته ' + r.value + ' مقابل حد ' + r.threshold + ' (' + r.dir + ') يعني ' + (r.actual ? 'ناجح' : 'فاشل') + ' — الحكم المعلن غلط'); });
    borderlines.slice(0, 4).forEach(function (r) { notes.push('⚠️ «' + r.name + '» على الحافة: هامشه ' + r.margin + ' بس (داخل 5% من الحد) — أي اهتزاز صغير بيقلب الحكم'); });
    if (score >= 9) notes.push('✅ الأحكام محسوبة صح — كل حكم معلن بيطابق رقمه وحده');
    notes.push('🔧 الأحكام المصححة اتنسخت');
    var correctedText = rows.map(function (r) {
      return r.name + ': ' + r.value + ' مقابل حد ' + r.threshold + ' (' + r.dir + ') → ' + (r.actual ? 'ناجح' : 'فاشل') + ' (هامش ' + (r.margin >= 0 ? '+' : '') + r.margin + ')';
    }).join('\n');
    return { ok: true, score: score, rows: rows.length, passed: passed, mismatches: mismatches.length, borderline: borderlines.length, correctedText: correctedText, notes: notes };
  };

  // 460) ترقية الضغط: Brotli بيكسب ~8% زيادة على النصوص فوق gzip، والصور ما بتكسبش
  L.brotliPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل ملف — الملف | حجمه KB | نوعه: app.js | 200 | js'] };
    var TEXT_EXT = { js: 1, css: 1, html: 1, htm: 1, json: 1, svg: 1, txt: 1, md: 1, xml: 1 };
    var files = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var kb = num(p[1]);
      if (kb === null || kb <= 0) { invalid++; return; }
      var extM = p[0].match(/\.([a-z0-9]+)$/i);
      var ext = (p[2] ? normAr(p[2]).replace(/\s/g, '') : (extM ? extM[1].toLowerCase() : ''));
      var textLike = !!TEXT_EXT[ext];
      var saving = textLike ? kb * 0.08 : 0;
      files.push({ name: p[0], kb: kb, ext: ext, textLike: textLike, saving: r1(saving), bigText: textLike && kb > 100 });
    });
    if (files.length < 2) return { ok: false, notes: ['محتاج ملفين مفهومين على الأقل — النوع بيستنتج من الامتداد لو ما اتكتبش'] };
    var totalSaving = 0;
    files.forEach(function (f) { totalSaving += f.saving; });
    totalSaving = r1(totalSaving);
    var savingMs = Math.round(totalSaving * 8 / 10); // 10 Mbps: KB*8 kbit / 10000 kbit/s * 1000
    var bigText = files.filter(function (f) { return f.bigText; });
    var noGain = files.filter(function (f) { return !f.textLike; });
    var score = clamp10(10 - bigText.length * 1.5 - invalid * 0.5);
    var notes = ['ملفات: ' + files.length + ' — توفير Brotli التقديري: ' + totalSaving + ' KB (' + savingMs + 'ms على 10 Mbps) — نصوص كبيرة: ' + bigText.length + ' — بلا مكسب: ' + noGain.length];
    bigText.slice(0, 4).forEach(function (f) { notes.push('⚠️ «' + f.name + '» ' + f.kb + ' KB نصي — Brotli بيوفّر منه ~' + f.saving + ' KB فوق gzip، فعّله على الخادم'); });
    noGain.slice(0, 3).forEach(function (f) { notes.push('📌 «' + f.name + '» مضغوط أصلًا (' + (f.ext || 'غير نصي') + ') — Brotli مش هيكسب منه، وفّر جهد الضغط لغيره'); });
    if (score >= 9) notes.push('✅ لا نصوص كبيرة بلا Brotli — مكسب الترقية الباقي صغير');
    notes.push('🔧 خطة الضغط اتنسخت');
    var planText = files.map(function (f) {
      return f.name + ' (' + f.kb + ' KB): ' + (f.textLike ? 'Brotli — توفير ~' + f.saving + ' KB' : 'سيبه — مضغوط أصلًا');
    }).join('\n') + '\nالمجموع: ~' + totalSaving + ' KB (' + savingMs + 'ms على 10 Mbps)';
    return { ok: true, score: score, files: files.length, totalSaving: totalSaving, savingMs: savingMs, bigText: bigText.length, noGain: noGain.length, planText: planText, notes: notes };
  };

  // 461) نصوص الروابط: «اضغط هنا» ما بيقولش الرابط رايح فين — لا للقارئ ولا لقارئ الشاشة
  L.linkTextAudit = function (text) {
    var html = String(text || '');
    var matches = html.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) || [];
    if (!matches.length) return { ok: false, notes: ['الصق كود HTML فيه روابط <a href="...">نص</a> عشان أدقق نصوصها'] };
    var GENERIC = { 'اضغط هنا': 1, 'هنا': 1, 'click here': 1, 'here': 1, 'link': 1, 'رابط': 1, 'المزيد': 1, 'اقرا المزيد': 1, 'more': 1, 'read more': 1 };
    var empty = [], generic = [], urlText = [];
    var byText = {};
    matches.forEach(function (m) {
      var openM = m.match(/<a\b([^>]*)>/i);
      var attrs = openM ? openM[1] : '';
      var hrefM = attrs.match(/href\s*=\s*["']([^"']*)["']/i);
      var href = hrefM ? hrefM[1] : '';
      var ariaM = attrs.match(/aria-label\s*=\s*["']([^"']*)["']/i);
      var inner = m.replace(/<a\b[^>]*>/i, '').replace(/<\/a>/i, '').replace(/<[^>]*>/g, '').trim();
      if (!inner && !(ariaM && ariaM[1].trim())) { empty.push(href || 'رابط'); return; }
      var key = normAr(inner);
      if (GENERIC[key]) generic.push({ text: inner, href: href });
      if (/^https?:\/\//i.test(inner)) urlText.push(href);
      if (key) { (byText[key] = byText[key] || {}); byText[key][href] = true; }
    });
    var sameText = Object.keys(byText).filter(function (k) { return Object.keys(byText[k]).length > 1; });
    var score = clamp10(10 - empty.length * 2 - generic.length * 1.5 - sameText.length - urlText.length * 0.5);
    var notes = ['روابط: ' + matches.length + ' — فارغة النص: ' + empty.length + ' — عامة: ' + generic.length + ' — نص واحد لوجهات مختلفة: ' + sameText.length];
    if (empty.length) notes.push('🚨 روابط بلا نص ولا aria-label: ' + empty.slice(0, 4).join('، ') + ' — قارئ الشاشة بيعدي عليها صامت');
    generic.slice(0, 4).forEach(function (g) { notes.push('⚠️ «' + g.text + '» (' + g.href + ') نص عام — اكتب الوجهة نفسها بدل «اضغط هنا»'); });
    sameText.slice(0, 3).forEach(function (k) { notes.push('📌 نص «' + k + '» بيودي لأكتر من وجهة — القارئ مش هيعرف الفرق'); });
    if (urlText.length) notes.push('📌 روابط نصها هو الرابط الخام: ' + urlText.length + ' — استبدله بوصف الوجهة');
    if (score >= 9) notes.push('✅ نصوص الروابط وصفية — كل رابط بيقول رايح فين');
    notes.push('🔧 قائمة الإصلاح اتنسخت');
    var fix = [];
    empty.forEach(function (h) { fix.push(h + ': أضف نصًا وصفيًا أو aria-label'); });
    generic.forEach(function (g) { fix.push(g.href + ': استبدل «' + g.text + '» باسم الوجهة'); });
    sameText.forEach(function (k) { fix.push('«' + k + '»: ميّز كل وجهة بنص مختلف'); });
    return { ok: true, score: score, links: matches.length, empty: empty.length, generic: generic.length, sameText: sameText.length, urlText: urlText.length, fixText: fix.length ? fix.join('\n') : 'لا إصلاحات مطلوبة', notes: notes };
  };

  // 462) لقطات رد الفعل: حوار طويل على وش واحد بيملّ — رد فعل كل 3 سطور تقريبًا
  L.reactionCoverage = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | سطور الحوار | لقطات رد الفعل المخططة: البير | 9 | 2'] };
    var scenes = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var dlg = num(p[1]);
      if (dlg === null || dlg < 0) { invalid++; return; }
      var react = p.length >= 3 ? num(p[2]) : 0;
      if (react === null || react < 0) react = 0;
      var needed = dlg > 0 ? Math.max(1, Math.ceil(dlg / 3)) : 0;
      scenes.push({ name: p[0], dialogue: dlg, reactions: react, needed: needed, missing: react < needed, overkill: react > needed + 2, waste: dlg === 0 && react > 0 });
    });
    if (scenes.length < 2) return { ok: false, notes: ['محتاج مشهدين مفهومين على الأقل — الصيغة: البير | 9 | 2'] };
    var missing = scenes.filter(function (s) { return s.missing; });
    var overkill = scenes.filter(function (s) { return s.overkill; });
    var waste = scenes.filter(function (s) { return s.waste; });
    var score = clamp10(10 - missing.length * 2 - overkill.length - waste.length * 1.5 - invalid * 0.5);
    var notes = ['مشاهد: ' + scenes.length + ' — ناقصة ردود فعل: ' + missing.length + ' — مبالغ فيها: ' + overkill.length + ' — ردود بلا حوار: ' + waste.length];
    missing.slice(0, 4).forEach(function (s) { notes.push('⚠️ «' + s.name + '» ' + s.dialogue + ' سطور حوار و' + s.reactions + ' رد فعل بس — محتاج ' + s.needed + ' عشان وش المستمع يبان'); });
    overkill.slice(0, 3).forEach(function (s) { notes.push('📌 «' + s.name + '» ردود فعل ' + s.reactions + ' على ' + s.dialogue + ' سطور — أكتر من اللازم، كريديت بيروح على وشوش زيادة'); });
    waste.slice(0, 3).forEach(function (s) { notes.push('⚠️ «' + s.name + '» بلا حوار ومخطط له ' + s.reactions + ' رد فعل — رد فعل على إيه؟'); });
    if (score >= 9) notes.push('✅ تغطية ردود الفعل متوازنة — الحوار متشاف من الطرفين');
    notes.push('🔧 خطة ردود الفعل المصححة اتنسخت');
    var planText = scenes.map(function (s) {
      var fixed = s.waste ? 0 : s.needed;
      return s.name + ' | ' + s.dialogue + ' | ' + fixed + (fixed !== s.reactions ? ' (كان ' + s.reactions + ')' : '');
    }).join('\n');
    return { ok: true, score: score, scenes: scenes.length, missing: missing.length, overkill: overkill.length, waste: waste.length, planText: planText, notes: notes };
  };

  // 463) العنوان الثابت: عنوان ذهبي صغير ثابت من أول ثوانٍ — متأخر أو تحت بيضيع أو يزحم الترجمة
  L.titleTiming = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر للعنوان — العنوان | بداية ث | نهاية ث | موضع | حجم %: أول بكاء | 0 | 60 | فوق | 6'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var start = num(p[1]), end = num(p[2]);
      if (start === null || end === null || end <= start) { invalid++; return; }
      var posN = normAr(p[3] || '');
      var bottom = posN.indexOf('تحت') !== -1 || posN.indexOf('اسفل') !== -1 || posN.indexOf('bottom') !== -1;
      var size = p.length >= 5 ? num(p[4]) : null;
      if (size === null || size <= 0) size = 6;
      rows.push({ title: p[0], start: start, end: end, dur: r1(end - start), bottom: bottom, size: size, late: start > 3, short: (end - start) < 2, big: size > 10 });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج سطر عنوان مفهوم — الصيغة: أول بكاء | 0 | 60 | فوق | 6'] };
    var titles = rows.map(function (r) { return normAr(r.title); }).filter(function (t, i, a) { return a.indexOf(t) === i; });
    var notFixed = titles.length > 1;
    var late = rows.filter(function (r) { return r.late; }).length;
    var short = rows.filter(function (r) { return r.short; }).length;
    var bottom = rows.filter(function (r) { return r.bottom; }).length;
    var big = rows.filter(function (r) { return r.big; }).length;
    var score = clamp10(10 - late * 2 - short * 1.5 - bottom * 2 - big - (notFixed ? 2 : 0) - invalid * 0.5);
    var notes = ['عناوين: ' + rows.length + ' — متأخرة الظهور: ' + late + ' — قصيرة: ' + short + ' — تحت (تزحم الترجمة): ' + bottom + ' — كبيرة: ' + big];
    rows.slice(0, 4).forEach(function (r) {
      if (r.late) notes.push('⚠️ «' + r.title + '» بيظهر عند ' + r.start + ' ث — العنوان الثابت لازم يبان في أول 3 ثوانٍ مع الهوك');
      if (r.short) notes.push('⚠️ «' + r.title + '» بيقعد ' + r.dur + ' ث بس — أقل من ثانيتين ما بيتلحقش يقرأ');
      if (r.bottom) notes.push('🚨 «' + r.title + '» تحت — بيصطدم بمنطقة الترجمة، مكانه فوق');
      if (r.big) notes.push('📌 «' + r.title + '» حجمه ' + r.size + '% — فوق 10% بياكل الشاشة، العنوان صغير وثابت');
    });
    if (notFixed) notes.push('⚠️ أكتر من عنوان مختلف (' + titles.length + ') — القاعدة عنوان واحد ثابت طول الشورت');
    if (score >= 9) notes.push('✅ العنوان ثابت ومبكر وصغير — على القاعدة');
    notes.push('🔧 مواصفة العنوان المصححة اتنسخت');
    var first = rows[0];
    var fixedEnd = Math.max(first.end, 2);
    var planText = first.title + ' | 0 | ' + fixedEnd + ' | فوق | ' + Math.min(first.size, 8);
    return { ok: true, score: score, rows: rows.length, late: late, short: short, bottom: bottom, big: big, notFixed: notFixed, planText: planText, notes: notes };
  };

  // 464) كثافة الشاشة: 40 زر وروابط في شاشة واحدة = عين تايهة وإصبع متردد
  L.viewportDensity = function (samples, viewportH) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص الحي بيشتغل على عناصر الصفحة مباشرة'] };
    var vh = (typeof viewportH === 'number' && viewportH > 0) ? viewportH : 800;
    var inView = 0, edgeCut = 0;
    samples.forEach(function (s) {
      var top = (s && typeof s.top === 'number') ? s.top : 0;
      var h = (s && typeof s.h === 'number') ? s.h : 0;
      if (h <= 0) return;
      if (top < vh && top + h > 0) {
        inView++;
        if (top + h > vh && (vh - top) < h * 0.5) edgeCut++;
      }
    });
    var crowded = inView > 25, severe = inView > 40;
    var score = clamp10(10 - (severe ? 4 : crowded ? 2.5 : 0) - Math.min(3, edgeCut * 0.5));
    var notes = ['عناصر تفاعلية في الشاشة: ' + inView + ' — مقصوصة عند الحافة: ' + edgeCut];
    if (severe) notes.push('🚨 الشاشة مزدحمة جدًا: ' + inView + ' عنصر تفاعلي في شاشة واحدة (فوق 40) — خفف أو جمّع في قوائم');
    else if (crowded) notes.push('⚠️ الشاشة مزدحمة: ' + inView + ' عنصر تفاعلي (فوق 25) — العين بتتعب في الاختيار');
    if (edgeCut) notes.push('📌 ' + edgeCut + ' عنصر مقصوص عند حافة الشاشة بأقل من نصه باين — ادّي مسافة أو انقله');
    if (score >= 9) notes.push('✅ كثافة الشاشة مريحة — عناصر قليلة وواضحة');
    return { ok: true, score: score, inView: inView, edgeCut: edgeCut, crowded: crowded, severe: severe, notes: notes };
  };

  // 465) رسائل الكوميت: «fix» لوحدها ما بتقولش اتصلح إيه — بعد شهر محدش هيفتكر
  L.commitAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل رسالة كوميت: feat(tools): add threshold audit'] };
    var TYPE_RE = /^(feat|fix|docs|style|refactor|test|chore|perf|build|ci)(\([^)]*\))?:\s*(.+)$/i;
    var VAGUE = { 'fix': 1, 'update': 1, 'تعديل': 1, 'اصلاح': 1, 'تحديث': 1, 'changes': 1, 'wip': 1, 'stuff': 1, 'misc': 1 };
    var rows = ls.map(function (ln) {
      var m = ln.match(TYPE_RE);
      var subject = m ? m[3].trim() : ln;
      var subjectNorm = normAr(subject);
      return {
        msg: ln, hasType: !!m, subject: subject,
        long: subject.length > 50,
        vague: !!VAGUE[subjectNorm],
        period: /\.\s*$/.test(subject)
      };
    });
    var missingType = rows.filter(function (r) { return !r.hasType; });
    var longOnes = rows.filter(function (r) { return r.long; });
    var vagueOnes = rows.filter(function (r) { return r.vague; });
    var periodOnes = rows.filter(function (r) { return r.period; });
    var score = clamp10(10 - missingType.length * 2 - longOnes.length * 1.5 - vagueOnes.length * 2 - periodOnes.length * 0.5);
    var notes = ['رسائل: ' + rows.length + ' — بلا نوع: ' + missingType.length + ' — موضوع طويل: ' + longOnes.length + ' — غامضة: ' + vagueOnes.length];
    missingType.slice(0, 4).forEach(function (r) { notes.push('⚠️ «' + r.msg.slice(0, 40) + '» بلا نوع (feat/fix/docs...) — النوع بيقول طبيعة التغيير من أول كلمة'); });
    longOnes.slice(0, 3).forEach(function (r) { notes.push('⚠️ موضوع أطول من 50 حرف: «' + r.subject.slice(0, 50) + '…» — اختصره وخلي التفاصيل في جسم الرسالة'); });
    vagueOnes.slice(0, 3).forEach(function (r) { notes.push('🚨 «' + r.msg + '» غامضة تمامًا — بعد شهر محدش هيعرف اتغير إيه'); });
    if (periodOnes.length) notes.push('📌 ' + periodOnes.length + ' رسالة بتنتهي بنقطة — أسلوب الكوميت من غير نقطة أخيرة');
    if (score >= 9) notes.push('✅ رسائل الكوميت واضحة — نوع وموضوع قصير ومحدد');
    notes.push('🔧 نسخ مقترحة اتنسخت');
    var fixedText = rows.map(function (r) {
      if (r.vague) return 'fix: صِف ما تم إصلاحه بدقة (بدل «' + r.msg + '»)';
      var subj = r.subject.replace(/\.\s*$/, '');
      if (subj.length > 50) subj = subj.slice(0, 47) + '...';
      return r.hasType ? r.msg.replace(r.subject, subj) : 'chore: ' + subj;
    }).join('\n');
    return { ok: true, score: score, messages: rows.length, missingType: missingType.length, long: longOnes.length, vague: vagueOnes.length, period: periodOnes.length, fixedText: fixedText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta91panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 459–465'); h.style.flex = '1';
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

  tool('459) مدقق أحكام العتبات (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مؤشر — المؤشر | القيمة | الحد | الاتجاه | الحكم:\nاحتفاظ | 65 | 55 | >= | ناجح\nاحتفاظ | 40 | 55 | >= | ناجح'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الأحكام'); var o = out(s);
    b.onclick = function () { var r = L.thresholdVerdict(t.value); scored(o, r); if (r.ok) copy(r.correctedText, 'الأحكام المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('460) مخطط ترقية الضغط Brotli (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ملف — الملف | KB | النوع:\napp.js | 200 | js\nlogo.png | 80 | png'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'ابنِ خطة الضغط'); var o = out(s);
    b.onclick = function () { var r = L.brotliPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الضغط اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('461) مدقق نصوص الروابط الوصفية (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق HTML فيه روابط:\n<a href="/horror">اضغط هنا</a>\n<a href="/about">من نحن</a>'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق نصوص الروابط'); var o = out(s);
    b.onclick = function () { var r = L.linkTextAudit(t.value); scored(o, r); if (r.ok) copy(r.fixText, 'قائمة الإصلاح اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('462) مدقق تغطية لقطات رد الفعل (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | سطور الحوار | ردود الفعل:\nالبير | 9 | 1\nالبيت | 3 | 1'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التغطية'); var o = out(s);
    b.onclick = function () { var r = L.reactionCoverage(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة ردود الفعل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('463) مدقق ظهور العنوان الثابت (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر للعنوان — العنوان | بداية ث | نهاية ث | موضع | حجم %:\nأول بكاء | 0 | 60 | فوق | 6'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق العنوان'); var o = out(s);
    b.onclick = function () { var r = L.titleTiming(t.value); scored(o, r); if (r.ok) copy(r.planText, 'مواصفة العنوان اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('464) فحص كثافة عناصر الشاشة على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص كثافة الشاشة'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('button, a[href], input, select, textarea, [role="button"]');
      for (var i = 0; i < els.length && samples.length < 120; i++) {
        if (wrap.contains(els[i])) continue;
        var r = els[i].getBoundingClientRect();
        if (!r || r.width <= 0 || r.height <= 0) continue;
        samples.push({ label: (els[i].textContent || els[i].getAttribute('aria-label') || els[i].tagName).trim().slice(0, 24) || els[i].tagName, top: r.top, h: r.height });
      }
      scored(o, L.viewportDensity(samples, window.innerHeight || 800));
    };
    s.appendChild(b);
  });

  tool('465) مدقق رسائل الكوميت (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رسالة كوميت:\nfeat(tools): add threshold audit\nfix'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الرسائل'); var o = out(s);
    b.onclick = function () { var r = L.commitAudit(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'النسخ المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta91drawerSec')) return;
    var sec = el('div'); sec.id = 'ta91drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 459–465');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta91drawerSec')) clearInterval(iv); }, 500);
})();
