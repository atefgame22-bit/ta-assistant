// ta-pro85-v1 — hourly 2026-12-17 15:26 Cairo: items 417-423
// 417 reference-clarity audit (quality: مدقق وضوح الإحالات),
// 418 HTTP cache-header planner (speed: مخطط كاش HTTP),
// 419 hreflang audit (browsing: مدقق hreflang),
// 420 shot-spec consistency audit (production: مدقق مواصفات اللقطات),
// 421 shot-reuse audit (production: مدقق إعادة استخدام اللقطات),
// 422 line-height scan (interface: فحص تباعد الأسطر),
// 423 env-file audit (tools: مدقق ملف البيئة).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro85-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function normAr(s) {
    return digits(s).toLowerCase()
      .replace(/[ً-ٰٟـ]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[،؛؟]/g, ' ')
      .replace(/[^؀-ۿa-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function toks(s) { var n = normAr(s); return n ? n.split(' ') : []; }

  // 417) وضوح الإحالات: ضمير بلا مرجع مسمّى قريب بيخلي القارئ يخمّن المقصود
  var PRONOUNS = ['هو', 'هي', 'هم', 'هن', 'هذا', 'هذه', 'ذلك', 'تلك', 'له', 'لها', 'منه', 'منها', 'فيه', 'فيها', 'عليه', 'عليها', 'به', 'بها', 'اياه', 'اياها', 'نفسه', 'نفسها'];
  var STOP = ['في', 'من', 'الي', 'على', 'ان', 'ما', 'لا', 'لم', 'لن', 'ثم', 'او', 'و', 'كان', 'كانت', 'يكون', 'عند', 'بعد', 'قبل', 'مع', 'غير', 'كل', 'اي', 'قد', 'لقد'];
  L.referenceClarity = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق النص — سطر في كل جملة عشان كل ضمير يتربط بمرجعه القريب'] };
    var dangling = [], overloaded = [], totalPronouns = 0, prevNamed = 0;
    ls.forEach(function (ln, i) {
      var ts = toks(ln);
      var pronouns = ts.filter(function (t) { return PRONOUNS.indexOf(t) !== -1; }).length;
      var named = ts.filter(function (t) { return t.length >= 3 && PRONOUNS.indexOf(t) === -1 && STOP.indexOf(t) === -1; }).length;
      totalPronouns += pronouns;
      if (pronouns > 0 && named === 0 && prevNamed === 0) dangling.push(i + 1);
      if (pronouns >= 3) overloaded.push(i + 1);
      prevNamed = named;
    });
    var score = clamp10(10 - dangling.length * 2 - overloaded.length * 1.5);
    var notes = ['جمل: ' + ls.length + ' — ضمائر وإحالات: ' + totalPronouns + ' — إحالات معلّقة بلا مرجع مسمّى قريب: ' + dangling.length + ' — جمل مزدحمة بالضمائر: ' + overloaded.length];
    dangling.slice(0, 6).forEach(function (n) { notes.push('🚨 الجملة ' + n + ' فيها ضمير بلا اسم يرجع له في نفس الجملة أو اللي قبلها — سمِّ المقصود صراحة'); });
    overloaded.slice(0, 4).forEach(function (n) { notes.push('⚠️ الجملة ' + n + ' فيها 3 ضمائر أو أكثر — قسّمها أو استبدل ضميرًا باسم'); });
    if (score >= 9) notes.push('✅ كل إحالة مربوطة بمرجع مسمّى قريب — القارئ مش هيخمّن');
    return { ok: true, score: score, sentences: ls.length, pronouns: totalPronouns, dangling: dangling, overloaded: overloaded, notes: notes };
  };

  // 418) كاش HTTP: HTML متكاش بيقدّم نسخة قديمة، وملف مهشّم بلا immutable بيضيّع سرعة مجانية
  function parseMaxAge(cc) { var m = String(cc || '').toLowerCase().match(/max-age\s*=\s*(\d+)/); return m ? parseInt(m[1], 10) : null; }
  L.cacheHeaders = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الملفات — سطر لكل ملف: الملف | Cache-Control | النوع (html/js/css/img/font/api)'] };
    var files = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      files.push({ name: p[0], cc: p[1], type: normAr(p[2]) });
    });
    if (!files.length) return { ok: false, notes: ['ما لقيتش ملفات مفهومة — الصيغة: الملف | Cache-Control | النوع'] };
    var missing = 0, staleHtml = 0, unhashedLong = 0, hashedNotImmutable = 0, noStoreStatic = 0;
    var suggestions = [];
    files.forEach(function (f) {
      var cc = f.cc.toLowerCase();
      var maxAge = parseMaxAge(cc);
      var hashed = /[.\-_][a-f0-9]{8,}\./i.test(f.name) || /[.\-_][a-f0-9]{8,}$/i.test(f.name);
      var isDoc = f.type === 'html' || f.type === 'api';
      var isStatic = ['js', 'css', 'img', 'font', 'image'].indexOf(f.type) !== -1;
      if (!f.cc || f.cc === '-') { missing++; suggestions.push(f.name + ' ← ' + (isDoc ? 'no-cache' : hashed ? 'public, max-age=31536000, immutable' : 'public, max-age=86400')); return; }
      if (isDoc && maxAge !== null && maxAge > 0 && cc.indexOf('no-cache') === -1 && cc.indexOf('no-store') === -1 && cc.indexOf('must-revalidate') === -1) { staleHtml++; suggestions.push(f.name + ' ← no-cache'); }
      if (isStatic && !hashed && maxAge !== null && maxAge > 86400) { unhashedLong++; suggestions.push(f.name + ' ← public, max-age=86400'); }
      if (isStatic && hashed && (cc.indexOf('immutable') === -1 || maxAge === null || maxAge < 31536000)) { hashedNotImmutable++; suggestions.push(f.name + ' ← public, max-age=31536000, immutable'); }
      if (isStatic && cc.indexOf('no-store') !== -1) { noStoreStatic++; suggestions.push(f.name + ' ← ' + (hashed ? 'public, max-age=31536000, immutable' : 'public, max-age=86400')); }
    });
    var score = clamp10(10 - staleHtml * 2 - missing * 1.5 - unhashedLong * 1.5 - hashedNotImmutable - noStoreStatic - invalid * 0.5);
    var snippet = suggestions.join('\n');
    var notes = ['ملفات: ' + files.length + ' — بلا Cache-Control: ' + missing + ' — HTML/API متكاش بلا إعادة تحقق: ' + staleHtml + ' — ثابت غير مهشّم بكاش طويل: ' + unhashedLong + ' — مهشّم بلا immutable: ' + hashedNotImmutable + ' — ثابت بـno-store: ' + noStoreStatic];
    if (staleHtml) notes.push('🚨 ' + staleHtml + ' صفحة/واجهة متكاشة بمدة بلا no-cache — الزائر هيشوف نسخة قديمة بعد النشر');
    if (unhashedLong) notes.push('⚠️ ' + unhashedLong + ' ملف ثابت اسمه مش مهشّم ومتكاش فوق يوم — أي تعديل هيتأخر عن الزوار');
    if (hashedNotImmutable) notes.push('ℹ️ ' + hashedNotImmutable + ' ملف مهشّم يقدر ياخد immutable سنة كاملة بأمان — سرعة مجانية ضايعة');
    if (noStoreStatic) notes.push('⚠️ ' + noStoreStatic + ' ملف ثابت بـno-store — بيتحمّل من الشبكة كل زيارة بلا سبب');
    if (missing) notes.push('❌ ' + missing + ' ملف بلا Cache-Control صريح — المتصفح هيخمّن مدة الكاش');
    if (score >= 9) notes.push('✅ الكاش مضبوط — الصفحات تتجدد والثوابت المهشّمة ثابتة سنة');
    if (snippet) notes.push('🔧 ترويسات مقترحة اتنسخت');
    return { ok: true, score: score, files: files.length, missing: missing, staleHtml: staleHtml, unhashedLong: unhashedLong, hashedNotImmutable: hashedNotImmutable, noStoreStatic: noStoreStatic, invalid: invalid, snippetText: snippet, notes: notes };
  };

  // 419) hreflang: غياب x-default أو لغة مكررة بيخلي محرك البحث يتجاهل المجموعة كلها
  L.hreflangAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق البدائل — سطر لكل لغة: الكود | الرابط | يرجع (نعم/لا)'] };
    var entries = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0] || !p[1]) { invalid++; return; }
      var back = p[2] ? normAr(p[2]) : '';
      entries.push({ lang: p[0].toLowerCase(), url: p[1], reciprocal: back === 'نعم' || back === 'yes' ? true : (back === 'لا' || back === 'no' ? false : null) });
    });
    if (!entries.length) return { ok: false, notes: ['ما لقيتش بدائل مفهومة — الصيغة: الكود | الرابط | يرجع (نعم/لا)'] };
    var seen = {}, duplicates = 0, badCodes = 0, insecure = 0, noReciprocal = 0, unverified = 0, hasDefault = false, langs = {};
    entries.forEach(function (e) {
      if (seen[e.lang]) duplicates++;
      seen[e.lang] = true;
      if (e.lang === 'x-default') hasDefault = true;
      else if (!/^[a-z]{2}(-[a-z]{2})?$/.test(e.lang)) badCodes++;
      else langs[e.lang.split('-')[0]] = true;
      if (e.url.indexOf('https://') !== 0) insecure++;
      if (e.reciprocal === false) noReciprocal++;
      else if (e.reciprocal === null && e.lang !== 'x-default') unverified++;
    });
    var langCount = Object.keys(langs).length;
    var pairGap = (langs.ar && !langs.en) || (langs.en && !langs.ar);
    var score = clamp10(10 - (!hasDefault ? 2 : 0) - duplicates * 2 - badCodes * 2 - insecure * 1.5 - noReciprocal * 2 - (langCount < 2 ? 2 : 0) - (pairGap ? 1 : 0));
    var snippet = entries.map(function (e) { return '<link rel="alternate" hreflang="' + e.lang + '" href="' + e.url + '">'; }).join('\n');
    var notes = ['بدائل: ' + entries.length + ' — لغات: ' + langCount + ' — x-default: ' + (hasDefault ? 'موجود' : 'ناقص') + ' — مكررة: ' + duplicates + ' — أكواد غلط: ' + badCodes + ' — غير https: ' + insecure + ' — بلا رجوع متبادل: ' + noReciprocal + ' — رجوعها غير متأكد: ' + unverified];
    if (!hasDefault) notes.push('🚨 مفيش x-default — الزائر بلغة غير مذكورة مالوش وجهة افتراضية');
    if (duplicates) notes.push('🚨 ' + duplicates + ' كود لغة مكرر — محرك البحث قد يتجاهل المجموعة كلها');
    if (badCodes) notes.push('❌ ' + badCodes + ' كود مش بصيغة لغة صحيحة (ar أو ar-eg)');
    if (insecure) notes.push('⚠️ ' + insecure + ' بديل برابط غير https');
    if (noReciprocal) notes.push('🚨 ' + noReciprocal + ' بديل مش بيرجع للصفحة دي — hreflang لازم يكون متبادلًا وإلا بيتلغي');
    if (unverified) notes.push('ℹ️ ' + unverified + ' بديل رجوعه المتبادل غير متأكد — افتح صفحته واتأكد إنها بتشاور عليك');
    if (pairGap) notes.push('ℹ️ عندك عربي أو إنجليزي من غير التانية — اتأكد إن النقص مقصود');
    if (score >= 9) notes.push('✅ مجموعة hreflang سليمة — أكواد صحيحة وx-default موجود والرجوع متبادل');
    notes.push('🔧 وسوم hreflang اتنسخت');
    return { ok: true, score: score, entries: entries.length, languages: langCount, hasDefault: hasDefault, duplicates: duplicates, badCodes: badCodes, insecure: insecure, noReciprocal: noReciprocal, unverified: unverified, invalid: invalid, snippetText: snippet, notes: notes };
  };

  // 420) مواصفات اللقطات: خلط أبعاد أو fps بيبان قفزة في المونتاج وبيكلف إعادة توليد
  L.shotSpecs = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق اللقطات — سطر لكل لقطة: المشهد | الأبعاد | fps | المدة ث'] };
    var shots = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4) { invalid++; return; }
      var dm = digits(p[1]).match(/(\d+)\s*[x×]\s*(\d+)/i);
      var fps = num(p[2]), dur = num(p[3]);
      if (!dm || fps === null || dur === null) { invalid++; return; }
      var w = parseInt(dm[1], 10), h = parseInt(dm[2], 10);
      shots.push({ label: p[0], w: w, h: h, fps: fps, dur: dur, ratio: r2(w / h) });
    });
    if (shots.length < 2) return { ok: false, notes: ['محتاج لقطتين على الأقل بأبعاد مفهومة — الصيغة: المشهد | 1080x1920 | 30 | 4'] };
    var ratios = {}, fpsSet = {}, lowRes = 0, badFps = 0, badDur = 0, dominant = null, dominantCount = 0;
    shots.forEach(function (s) {
      ratios[s.ratio] = (ratios[s.ratio] || 0) + 1;
      fpsSet[s.fps] = (fpsSet[s.fps] || 0) + 1;
      if (Math.min(s.w, s.h) < 720) lowRes++;
      if ([24, 25, 30, 60].indexOf(s.fps) === -1) badFps++;
      if (s.dur <= 0) badDur++;
    });
    Object.keys(ratios).forEach(function (k) { if (ratios[k] > dominantCount) { dominantCount = ratios[k]; dominant = parseFloat(k); } });
    var offRatio = shots.filter(function (s) { return s.ratio !== dominant; }).length;
    var fpsCount = Object.keys(fpsSet).length;
    var score = clamp10(10 - offRatio * 2 - (fpsCount > 1 ? 2 : 0) - lowRes * 1.5 - badFps - badDur * 2);
    var notes = ['لقطات: ' + shots.length + ' — نسبة غالبة: ' + dominant + ' — لقطات بره النسبة: ' + offRatio + ' — قيم fps مختلفة: ' + fpsCount + ' — أقل من 720 في الضلع القصير: ' + lowRes + ' — fps غير قياسي: ' + badFps];
    if (offRatio) notes.push('🚨 ' + offRatio + ' لقطة بنسبة أبعاد مختلفة عن الغالبة — هتتقص أو تتمدد في المونتاج، وحّدها قبل التوليد');
    if (fpsCount > 1) notes.push('⚠️ خلط fps (' + Object.keys(fpsSet).join('/') + ') — الحركة هتتقطع بين اللقطات، ثبّت قيمة واحدة');
    if (lowRes) notes.push('⚠️ ' + lowRes + ' لقطة ضلعها القصير أقل من 720 — تكبيرها لـ1080 هيبان نعومة وضعف');
    if (badFps) notes.push('ℹ️ ' + badFps + ' لقطة بـfps بره 24/25/30/60 — اتأكد إنه مقصود مش خطأ إدخال');
    if (score >= 9) notes.push('✅ كل اللقطات على نسبة وfps موحّدين — المونتاج هيبقى نظيفًا');
    return { ok: true, score: score, shots: shots.length, dominantRatio: dominant, offRatio: offRatio, fpsCount: fpsCount, lowRes: lowRes, badFps: badFps, invalid: invalid, notes: notes };
  };

  // 421) إعادة استخدام اللقطات: تكرار نفس اللقطة بيكسر وهم القصة الأصلية
  L.shotReuse = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق اللقطات — سطر لكل ظهور: معرّف اللقطة | المشهد | المدة ث'] };
    var uses = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3) { invalid++; return; }
      var dur = num(p[2]);
      if (!p[0] || dur === null || dur < 0) { invalid++; return; }
      uses.push({ id: p[0], scene: p[1], dur: dur });
    });
    if (uses.length < 3) return { ok: false, notes: ['محتاج 3 ظهورات على الأقل عشان التكرار يبان — الصيغة: المعرّف | المشهد | المدة'] };
    var counts = {}, seconds = {}, total = 0;
    uses.forEach(function (u) { counts[u.id] = (counts[u.id] || 0) + 1; seconds[u.id] = (seconds[u.id] || 0) + u.dur; total += u.dur; });
    var unique = Object.keys(counts).length;
    var overused = Object.keys(counts).filter(function (k) { return counts[k] > 2; });
    var backToBack = 0;
    for (var i = 1; i < uses.length; i++) if (uses[i].id === uses[i - 1].id) backToBack++;
    var reusedSec = 0;
    Object.keys(counts).forEach(function (k) { if (counts[k] > 1) reusedSec += seconds[k]; });
    var reusedPct = total > 0 ? r1(reusedSec / total * 100) : 0;
    var score = clamp10(10 - overused.length * 2 - backToBack * 2 - (reusedPct > 35 ? 2 : reusedPct > 20 ? 1 : 0));
    var notes = ['ظهورات: ' + uses.length + ' — لقطات فريدة: ' + unique + ' — لقطات مستخدمة فوق مرتين: ' + overused.length + ' — تكرار متتالٍ: ' + backToBack + ' — زمن معاد استخدامه: ' + reusedPct + '% من الكلي'];
    overused.slice(0, 5).forEach(function (k) { notes.push('🚨 اللقطة «' + k + '» ظهرت ' + counts[k] + ' مرات — المشاهد هيلاحظ التكرار، بدّل زاوية أو ولّد بديلًا'); });
    if (backToBack) notes.push('⚠️ نفس اللقطة ورا نفسها ' + backToBack + ' مرة — ادمج الظهورين أو افصل بينهما بلقطة رد فعل');
    if (reusedPct > 35) notes.push('⚠️ فوق ثلث زمن الفيديو لقطات معادة — الأصالة والاحتفاظ هيتأثروا');
    if (score >= 9) notes.push('✅ إعادة الاستخدام في حدود آمنة — كل لقطة بتخدم مرة أو مرتين بالكتير');
    return { ok: true, score: score, uses: uses.length, unique: unique, overused: overused.length, backToBack: backToBack, reusedPct: reusedPct, invalid: invalid, notes: notes };
  };

  // 422) تباعد الأسطر: عربي مضغوط تحت 1.3 بيخنق الحروف الطويلة والتشكيل
  L.lineHeight = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['ما لقيتش نصوص أفحص تباعد أسطرها في الصفحة'] };
    var els = samples.filter(function (s) { return s && s.fontSize > 0 && s.lineHeight > 0; });
    if (!els.length) return { ok: true, score: 10, elements: 0, cramped: 0, severe: 0, loose: 0, notes: ['ما فيش نصوص قابلة للقياس', '✅ لا أسطر مضغوطة'] };
    var flagged = [], severe = 0, loose = 0;
    els.forEach(function (s) {
      var ratio = s.lineHeight / s.fontSize;
      if (ratio < 1.3) { var sev = ratio < 1.15; if (sev) severe++; flagged.push({ label: s.label || 'نص', ratio: r2(ratio), severe: sev, kind: 'cramped' }); }
      else if (ratio > 2.2) { loose++; flagged.push({ label: s.label || 'نص', ratio: r2(ratio), severe: false, kind: 'loose' }); }
    });
    var cramped = flagged.filter(function (f) { return f.kind === 'cramped'; }).length;
    var score = clamp10(10 - cramped * 1.5 - severe - loose * 0.5);
    var notes = ['نصوص مفحوصة: ' + els.length + ' — مضغوطة تحت 1.3: ' + cramped + ' — ضغط شديد تحت 1.15: ' + severe + ' — مفرّطة فوق 2.2: ' + loose];
    flagged.slice(0, 6).forEach(function (f) { notes.push(f.kind === 'cramped' ? ((f.severe ? '🚨' : '⚠️') + ' «' + f.label + '» تباعده ' + f.ratio + '× حجم الخط — العربي محتاج 1.5 على الأقل عشان الحروف تتنفس') : ('ℹ️ «' + f.label + '» تباعده ' + f.ratio + '× — الأسطر بعيدة عن بعضها وبتكسر ترابط الفقرة')); });
    if (score >= 9) notes.push('✅ تباعد الأسطر مريح — النص العربي بيتنفس');
    return { ok: true, score: score, elements: els.length, cramped: cramped, severe: severe, loose: loose, flagged: flagged, notes: notes };
  };

  // 423) ملف البيئة: مفتاح مكرر أو قيمة سرية مكشوفة في .env.example بتتسرب للمستودع
  L.envAudit = function (text) {
    var raw = String(text || '');
    if (!raw.trim()) return { ok: false, notes: ['الصق محتوى ملف البيئة — القيم السرية الحقيقية ما تتلصقش هنا أبدًا، الفحص بيحجب أي قيمة يلاقيها'] };
    var ls = lines(raw);
    var required = [];
    var entries = [], malformed = 0;
    ls.forEach(function (ln) {
      if (ln.indexOf('#') === 0) return;
      var rm = ln.match(/^مطلوب\s*[:：]\s*(.+)$/);
      if (rm) { required = required.concat(rm[1].split(/[,،]/).map(function (x) { return x.trim(); }).filter(Boolean)); return; }
      var m = ln.match(/^([A-Za-z0-9_.\-]+)\s*=\s*(.*)$/);
      if (!m) { malformed++; return; }
      entries.push({ key: m[1], value: m[2].trim() });
    });
    if (!entries.length && !required.length) return { ok: false, notes: ['ما لقيتش مفاتيح بصيغة KEY=value — وسطر «مطلوب: KEY1, KEY2» اختياري للمفاتيح اللازمة'] };
    var seen = {}, duplicates = 0, empty = 0, badKeys = 0, exposed = 0;
    entries.forEach(function (e) {
      if (seen[e.key]) duplicates++;
      seen[e.key] = true;
      if (!e.value) empty++;
      if (!/^[A-Z][A-Z0-9_]*$/.test(e.key)) badKeys++;
      var secretKey = /(KEY|SECRET|TOKEN|PASSWORD|PASS|AUTH|PRIVATE)/i.test(e.key);
      var tokenLike = /^[A-Za-z0-9_\-.\/+]{16,}$/.test(e.value.replace(/^['"]|['"]$/g, ''));
      if (e.value && (secretKey && e.value.length >= 8 || tokenLike)) exposed++;
    });
    var missingReq = required.filter(function (k) { return !seen[k]; });
    var score = clamp10(10 - exposed * 3 - duplicates * 2 - missingReq.length * 2 - badKeys - malformed - (empty > 0 && required.length ? 0 : 0));
    var template = entries.map(function (e) { return e.key + '='; }).join('\n');
    var notes = ['مفاتيح: ' + entries.length + ' — مكررة: ' + duplicates + ' — فاضية القيمة: ' + empty + ' — أسماء غير قياسية: ' + badKeys + ' — قيم تبدو سرية مكشوفة: ' + exposed + ' — مطلوبة ناقصة: ' + missingReq.length + ' — سطور غير مفهومة: ' + malformed];
    if (exposed) notes.push('🚨 ' + exposed + ' قيمة تبدو سرية حقيقية في النص — لو ده ملف مثال أو هيتشارك، امسح القيم فورًا ودوّر السر لو اتنشر');
    if (duplicates) notes.push('⚠️ ' + duplicates + ' مفتاح مكرر — آخر قيمة هي اللي بتكسب وباقيها تضليل');
    missingReq.slice(0, 6).forEach(function (k) { notes.push('❌ المفتاح المطلوب ' + k + ' مش موجود في الملف'); });
    if (badKeys) notes.push('ℹ️ ' + badKeys + ' اسم بره صيغة UPPER_SNAKE القياسية — بعض الأدوات بتتجاهلها');
    if (score >= 9) notes.push('✅ ملف البيئة نظيف — مفاتيح قياسية بلا تكرار ولا قيم مكشوفة');
    notes.push('🔧 قالب مفاتيح فارغ القيم اتنسخ (القيم الحقيقية ما ظهرتش في أي مخرج)');
    return { ok: true, score: score, keys: entries.length, duplicates: duplicates, empty: empty, badKeys: badKeys, exposed: exposed, missingRequired: missingReq.length, malformed: malformed, templateText: template, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta85panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 417–423'); h.style.flex = '1';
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

  tool('417) مدقق وضوح الإحالات (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'جملة في كل سطر — الفحص بيمسك الضمير اللي مالوش مرجع مسمّى قريب'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الإحالات'); var o = out(s);
    b.onclick = function () { scored(o, L.referenceClarity(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('418) مخطط كاش HTTP (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ملف — الملف | Cache-Control | النوع:\nindex.html | no-cache | html\napp-a1b2c3d4.js | public, max-age=31536000, immutable | js'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'ابنِ خطة الكاش'); var o = out(s);
    b.onclick = function () { var r = L.cacheHeaders(t.value); scored(o, r); if (r.ok && r.snippetText) copy(r.snippetText, 'ترويسات الكاش اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('419) مدقق hreflang (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل لغة — الكود | الرابط | يرجع:\nar | https://example.com/ar | نعم\nen | https://example.com/en | نعم\nx-default | https://example.com/ | -'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق hreflang'); var o = out(s);
    b.onclick = function () { var r = L.hreflangAudit(t.value); scored(o, r); if (r.ok) copy(r.snippetText, 'وسوم hreflang اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('420) مدقق مواصفات اللقطات (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل لقطة — المشهد | الأبعاد | fps | المدة:\nالشارع | 1080x1920 | 30 | 4\nالبير | 1080x1920 | 30 | 5'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق المواصفات'); var o = out(s);
    b.onclick = function () { scored(o, L.shotSpecs(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('421) مدقق إعادة استخدام اللقطات (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ظهور — معرّف اللقطة | المشهد | المدة:\nL1 | الشارع | 4\nL2 | السوق | 3'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق إعادة الاستخدام'); var o = out(s);
    b.onclick = function () { scored(o, L.shotReuse(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('422) فحص تباعد الأسطر على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص تباعد الأسطر'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('body *');
      for (var i = 0; i < els.length && samples.length < 60; i++) {
        var e2 = els[i];
        if (wrap.contains(e2)) continue;
        var hasText = false;
        for (var j = 0; j < e2.childNodes.length; j++) { if (e2.childNodes[j].nodeType === 3 && e2.childNodes[j].textContent.trim()) { hasText = true; break; } }
        if (!hasText) continue;
        var cs = null;
        try { cs = window.getComputedStyle(e2); } catch (err) {}
        if (!cs) continue;
        var fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight);
        if (!fs || !lh) continue;
        var label = (e2.getAttribute('aria-label') || e2.textContent || e2.id).trim().slice(0, 24) || e2.tagName;
        samples.push({ label: label, fontSize: fs, lineHeight: lh });
      }
      scored(o, L.lineHeight(samples));
    };
    s.appendChild(b);
  });

  tool('423) مدقق ملف البيئة .env (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'مطلوب: GROQ_API_KEY, APP_URL\nGROQ_API_KEY=\nAPP_URL=https://example.com\n(القيم السرية الحقيقية ما تتلصقش — الفحص بيحجبها)'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق ملف البيئة'); var o = out(s);
    b.onclick = function () { var r = L.envAudit(t.value); scored(o, r); if (r.ok) copy(r.templateText, 'قالب المفاتيح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta85drawerSec')) return;
    var sec = el('div'); sec.id = 'ta85drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 417–423');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta85drawerSec')) clearInterval(iv); }, 500);
})();
