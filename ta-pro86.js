// ta-pro86-v1 — hourly 2026-12-17 16:26 Cairo: items 424-430
// 424 term-consistency audit (quality: مدقق اتساق المصطلحات),
// 425 responsive-image srcset planner (speed: مخطط الصور المتجاوبة),
// 426 external-link rel audit (browsing: مدقق روابط خارجية آمنة),
// 427 emotion-arc audit (production: مدقق قوس المشاعر),
// 428 safety-coverage planner (production: مخطط لقطات الأمان),
// 429 line-length scan (interface: فحص طول السطر),
// 430 code-naming audit (tools: مدقق أسماء الكود).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro86-v1';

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

  // 424) اتساق المصطلحات: مفهوم واحد بثلاثة أسماء بيشتت القارئ وبيكسر البحث
  L.termConsistency = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق المصطلحات — سطر لكل مفهوم: المفهوم | المصطلحات المستخدمة مفصولة بفواصل'] };
    var concepts = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var terms = p[1].split(/[,،]/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (!terms.length) { invalid++; return; }
      concepts.push({ name: p[0], terms: terms });
    });
    if (!concepts.length) return { ok: false, notes: ['ما لقيتش مفاهيم مفهومة — الصيغة: المفهوم | مصطلح1, مصطلح2'] };
    var termToConcepts = {}, multiTerm = 0, worst = null;
    concepts.forEach(function (c) {
      var uniq = {};
      c.terms.forEach(function (t) { uniq[normAr(t)] = t; });
      var n = Object.keys(uniq).length;
      if (n > 1) { multiTerm++; if (!worst || n > worst.n) worst = { name: c.name, n: n, terms: c.terms }; }
      Object.keys(uniq).forEach(function (k) { (termToConcepts[k] = termToConcepts[k] || []).push(c.name); });
    });
    var collisions = Object.keys(termToConcepts).filter(function (k) { return termToConcepts[k].length > 1; });
    var score = clamp10(10 - multiTerm * 1.5 - collisions.length * 2 - invalid * 0.5);
    var glossary = concepts.map(function (c) { return c.name + ' ← ' + c.terms[0]; }).join('\n');
    var notes = ['مفاهيم: ' + concepts.length + ' — مفاهيم بأكثر من مصطلح: ' + multiTerm + ' — مصطلحات مستخدمة لمفهومين: ' + collisions.length];
    if (worst) notes.push('🚨 مفهوم «' + worst.name + '» له ' + worst.n + ' مصطلحات (' + worst.terms.join(' / ') + ') — ثبّت واحدًا واعتمد الباقي مرادفات موثقة بس');
    collisions.slice(0, 5).forEach(function (k) { notes.push('⚠️ المصطلح «' + k + '» بيوصف مفهومين: ' + termToConcepts[k].join(' و') + ' — القارئ مش هيعرف أنهي المقصود'); });
    if (score >= 9) notes.push('✅ كل مفهوم له مصطلح واحد ثابت — النص متماسك وقابل للبحث');
    notes.push('🔧 مسرد المصطلحات المعتمدة اتنسخ');
    return { ok: true, score: score, concepts: concepts.length, multiTerm: multiTerm, collisions: collisions.length, invalid: invalid, glossaryText: glossary, notes: notes };
  };

  // 425) الصور المتجاوبة: صورة 2400px على شاشة 360 بتهدر بيانات ووقت بلا فرق مرئي
  L.srcsetPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الصور — سطر لكل صورة: الاسم | العرض الأصلي | عرض العرض على الموبايل | الحجم KB'] };
    var imgs = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4) { invalid++; return; }
      var iw = num(p[1]), dw = num(p[2]), kb = num(p[3]);
      if (!p[0] || iw === null || dw === null || kb === null || iw <= 0 || dw <= 0 || kb < 0) { invalid++; return; }
      imgs.push({ name: p[0], iw: iw, dw: dw, kb: kb });
    });
    if (!imgs.length) return { ok: false, notes: ['ما لقيتش صور مفهومة — الصيغة: الاسم | 2400 | 360 | 480'] };
    var oversized = 0, upscaled = 0, totalKb = 0, savedKb = 0, snippets = [];
    imgs.forEach(function (im) {
      totalKb += im.kb;
      var ratio = im.iw / im.dw;
      if (ratio > 2.2) {
        oversized++;
        var est = im.kb * Math.pow((im.dw * 2) / im.iw, 2);
        savedKb += im.kb - est;
        var base = im.name.replace(/\.[a-z0-9]+$/i, '');
        var ext = (im.name.match(/\.[a-z0-9]+$/i) || ['.jpg'])[0];
        snippets.push('<img src="' + base + '-' + Math.round(im.dw * 2) + ext + '" srcset="' + base + '-' + Math.round(im.dw) + ext + ' ' + Math.round(im.dw) + 'w, ' + base + '-' + Math.round(im.dw * 2) + ext + ' ' + Math.round(im.dw * 2) + 'w" sizes="100vw" loading="lazy" alt="">');
      } else if (ratio < 1) { upscaled++; }
    });
    savedKb = Math.round(savedKb);
    var savedSec = r1(savedKb * 8 / 1000 / 10);
    var score = clamp10(10 - oversized * 1.5 - upscaled * 2 - invalid * 0.5);
    var notes = ['صور: ' + imgs.length + ' — حجم كلي: ' + Math.round(totalKb) + ' KB — أكبر من اللازم: ' + oversized + ' — أصغر من العرض (هتتمدد): ' + upscaled + ' — توفير مقدر: ' + savedKb + ' KB (~' + savedSec + ' ثانية على 10 Mbps)'];
    if (oversized) notes.push('⚠️ ' + oversized + ' صورة عرضها الأصلي فوق ضعفين وربع عرض الشاشة — اعمل نسخة بعرض الشاشة×2 للشبكية وخلي المتصفح يختار بـsrcset');
    if (upscaled) notes.push('🚨 ' + upscaled + ' صورة أصلية أصغر من مساحة عرضها — هتتكبر وتفقد حدتها، هات أصلًا أكبر أو صغّر مساحة العرض');
    if (score >= 9) notes.push('✅ أحجام الصور على قد شاشاتها — لا هدر ولا تمدد');
    if (snippets.length) notes.push('🔧 وسوم srcset جاهزة اتنسخت');
    return { ok: true, score: score, images: imgs.length, oversized: oversized, upscaled: upscaled, totalKb: Math.round(totalKb), savedKb: savedKb, savedSec: savedSec, invalid: invalid, snippetText: snippets.join('\n'), notes: notes };
  };

  // 426) الروابط الخارجية: target=_blank بلا noopener بيفتح بابًا لصفحة الوجهة على صفحتك
  L.externalLinks = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الروابط — سطر لكل رابط: الرابط | rel | target | مدفوع (نعم/لا)'] };
    var links = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 1 || !p[0]) { invalid++; return; }
      var rel = (p[1] || '').toLowerCase().split(/\s+/).filter(function (x) { return x && x !== '-'; });
      var target = (p[2] || '').toLowerCase();
      var paid = normAr(p[3] || '');
      links.push({ url: p[0], rel: rel, target: target, paid: paid === 'نعم' || paid === 'yes' });
    });
    if (!links.length) return { ok: false, notes: ['ما لقيتش روابط مفهومة — الصيغة: الرابط | noopener | _blank | لا'] };
    var noOpener = 0, paidNoRel = 0, insecure = 0, snippets = [];
    links.forEach(function (l) {
      var external = /^https?:\/\//i.test(l.url);
      if (external && l.url.indexOf('http://') === 0) insecure++;
      var need = [];
      if (l.target === '_blank' && l.rel.indexOf('noopener') === -1) { noOpener++; need.push('noopener'); }
      if (l.paid && l.rel.indexOf('sponsored') === -1 && l.rel.indexOf('nofollow') === -1) { paidNoRel++; need.push('sponsored'); }
      if (need.length) {
        var fixed = l.rel.concat(need.filter(function (x) { return l.rel.indexOf(x) === -1; })).join(' ');
        snippets.push('<a href="' + l.url + '"' + (l.target ? ' target="' + l.target + '"' : '') + ' rel="' + fixed + '">نص الرابط</a>');
      }
    });
    var score = clamp10(10 - noOpener * 2 - paidNoRel * 2 - insecure - invalid * 0.5);
    var notes = ['روابط: ' + links.length + ' — _blank بلا noopener: ' + noOpener + ' — مدفوعة بلا sponsored/nofollow: ' + paidNoRel + ' — http غير آمنة: ' + insecure];
    if (noOpener) notes.push('🚨 ' + noOpener + ' رابط بيفتح في تبويب جديد بلا noopener — صفحة الوجهة تقدر تتحكم في تبويبك الأصلي، ضيف rel="noopener"');
    if (paidNoRel) notes.push('⚠️ ' + paidNoRel + ' رابط مدفوع أو شراكة بلا sponsored — محركات البحث بتعاقب الإعلانات المخفية');
    if (insecure) notes.push('ℹ️ ' + insecure + ' رابط http — حدّثه لـhttps لو الوجهة بتدعمه');
    if (score >= 9) notes.push('✅ الروابط الخارجية آمنة ومعلنة — noopener موجود والمدفوع موسوم');
    if (snippets.length) notes.push('🔧 روابط مصححة اتنسخت');
    return { ok: true, score: score, links: links.length, noOpener: noOpener, paidNoRel: paidNoRel, insecure: insecure, invalid: invalid, snippetText: snippets.join('\n'), notes: notes };
  };

  // 427) قوس المشاعر: شدة ثابتة ثلاث مشاهد ورا بعض بتنيّم المشاهد قبل الذروة
  L.emotionArc = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق المشاهد — سطر لكل مشهد: المشهد | الشدة 1-10 | الشعور'] };
    var scenes = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2) { invalid++; return; }
      var inten = num(p[1]);
      if (inten === null || inten < 1 || inten > 10) { invalid++; return; }
      scenes.push({ label: p[0], intensity: inten, feeling: p[2] || '' });
    });
    if (scenes.length < 3) return { ok: false, notes: ['محتاج 3 مشاهد على الأقل بشدة من 1 لـ10 عشان القوس يبان — الصيغة: المشهد | 7 | خوف'] };
    var peakIdx = 0;
    scenes.forEach(function (s, i) { if (s.intensity > scenes[peakIdx].intensity) peakIdx = i; });
    var peakPct = Math.round((peakIdx + 1) / scenes.length * 100);
    var flatRuns = 0, run = 1;
    for (var i = 1; i < scenes.length; i++) {
      if (Math.abs(scenes[i].intensity - scenes[i - 1].intensity) <= 1) { run++; if (run === 3) flatRuns++; }
      else run = 1;
    }
    var jumps = 0;
    for (var j = 1; j < scenes.length; j++) if (Math.abs(scenes[j].intensity - scenes[j - 1].intensity) >= 6) jumps++;
    var opensWeak = scenes[0].intensity < 5;
    var endsFlat = scenes[scenes.length - 1].intensity <= 3 && scenes[peakIdx].intensity >= 8;
    var score = clamp10(10 - flatRuns * 2 - jumps - (opensWeak ? 1.5 : 0) - (peakPct < 50 ? 2 : 0) - (endsFlat ? 1 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — الذروة عند المشهد ' + (peakIdx + 1) + ' (' + peakPct + '% من القوس، شدة ' + scenes[peakIdx].intensity + ') — مقاطع مسطحة 3+: ' + flatRuns + ' — قفزات حادة 6+: ' + jumps + ' — افتتاحية بشدة ' + scenes[0].intensity];
    if (flatRuns) notes.push('⚠️ ' + flatRuns + ' مقطع من 3 مشاهد بنفس الشدة تقريبًا — المشاهد هيتعود ويفقد الإحساس، اكسر الرتابة بلحظة عكسية');
    if (peakPct < 50) notes.push('🚨 الذروة قبل نص الفيديو (' + peakPct + '%) — النص التاني هيبقى نزول طويل، أخّر أقوى لحظة للثلث الأخير');
    if (opensWeak) notes.push('⚠️ الافتتاحية بشدة ' + scenes[0].intensity + ' بس — أول 3 ثواني لازم تصدم، ارفع أول مشهد أو بدّله');
    if (jumps) notes.push('ℹ️ ' + jumps + ' قفزة شدة حادة (6+) — اتأكد إنها مقصودة وممهّدة بلقطة انتقال');
    if (endsFlat) notes.push('ℹ️ النهاية هابطة لشدة ' + scenes[scenes.length - 1].intensity + ' بعد ذروة عالية — لو الختام مش لحظة انعكاس مقصودة، اختم بسؤال معلق');
    if (score >= 9) notes.push('✅ القوس بيتصاعد بلا رتابة والذروة في مكانها — الاحتفاظ هيخدمك');
    return { ok: true, score: score, scenes: scenes.length, peakAt: peakIdx + 1, peakPct: peakPct, flatRuns: flatRuns, jumps: jumps, opensWeak: opensWeak, endsFlat: endsFlat, invalid: invalid, notes: notes };
  };

  // 428) لقطات الأمان: مشهد حوار بلا لقطة رد فعل بيقفل باب المونتاج عند أي عيب
  var COVERAGE = {
    'حوار': ['واسعة', 'قريبة', 'رد فعل'],
    'حركة': ['واسعة', 'متابعة', 'تفصيل'],
    'اكتشاف': ['واسعة', 'قريبة', 'تفصيل'],
    'اعتراف': ['قريبة', 'رد فعل'],
    'مطاردة': ['واسعة', 'متابعة', 'رد فعل']
  };
  L.safetyCoverage = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق المشاهد — سطر لكل مشهد: المشهد | النوع (حوار/حركة/اكتشاف/اعتراف/مطاردة) | اللقطات المخططة مفصولة بفواصل'] };
    var scenes = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3) { invalid++; return; }
      var type = normAr(p[1]);
      var need = null;
      Object.keys(COVERAGE).forEach(function (k) { if (normAr(k) === type) need = COVERAGE[k]; });
      if (!need) { invalid++; return; }
      var planned = p[2].split(/[,،]/).map(function (x) { return normAr(x); }).filter(Boolean);
      scenes.push({ label: p[0], type: p[1], need: need, planned: planned });
    });
    if (!scenes.length) return { ok: false, notes: ['ما لقيتش مشاهد بأنواع معروفة — النوع واحد من: حوار، حركة، اكتشاف، اعتراف، مطاردة'] };
    var missingTotal = 0, bareScenes = 0, planLines = [];
    scenes.forEach(function (s) {
      var missing = s.need.filter(function (n) { return s.planned.indexOf(normAr(n)) === -1; });
      missingTotal += missing.length;
      if (s.planned.length <= 1) bareScenes++;
      planLines.push(s.label + ' (' + s.type + '): ' + s.need.map(function (n) { return (s.planned.indexOf(normAr(n)) === -1 ? '➕ ' : '✓ ') + n; }).join('، '));
    });
    var score = clamp10(10 - missingTotal * 1.5 - bareScenes - invalid * 0.5);
    var notes = ['مشاهد: ' + scenes.length + ' — لقطات أمان ناقصة: ' + missingTotal + ' — مشاهد بلقطة واحدة أو بلا لقطات: ' + bareScenes];
    if (missingTotal) notes.push('🚨 ' + missingTotal + ' لقطة أمان ناقصة — أي عيب في اللقطة الأساسية هيجبرك تعيد التوليد، خطط الناقص قبل التصوير');
    if (bareScenes) notes.push('⚠️ ' + bareScenes + ' مشهد معتمد على لقطة واحدة — مفيش بديل في المونتاج لو اللقطة وقعت');
    if (score >= 9) notes.push('✅ كل مشهد مغطى بلقطات أمانه — المونتاج عنده بدائل');
    notes.push('🔧 خطة التغطية اتنسخت');
    return { ok: true, score: score, scenes: scenes.length, missing: missingTotal, bareScenes: bareScenes, invalid: invalid, planText: planLines.join('\n'), notes: notes };
  };

  // 429) طول السطر: سطر فوق 75 حرف بيضيّع العين في الرجوع لأول السطر اللي بعده
  L.lineLength = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['ما لقيتش نصوص أقيس طول سطورها في الصفحة'] };
    var els = samples.filter(function (s) { return s && s.width > 0 && s.fontSize > 0; });
    if (!els.length) return { ok: true, score: 10, elements: 0, longLines: 0, shortLines: 0, notes: ['ما فيش نصوص قابلة للقياس', '✅ لا سطور طويلة'] };
    var flagged = [], shortLines = 0;
    els.forEach(function (s) {
      var chars = Math.round(s.width / (s.fontSize * 0.5));
      if (chars > 75) flagged.push({ label: s.label || 'نص', chars: chars });
      else if (chars < 25 && s.longText) shortLines++;
    });
    var score = clamp10(10 - flagged.length * 1.5 - shortLines * 0.5);
    var notes = ['نصوص مفحوصة: ' + els.length + ' — سطور فوق 75 حرف: ' + flagged.length + ' — فقرات طويلة في سطور قصيرة جدًا: ' + shortLines];
    flagged.slice(0, 6).forEach(function (f) { notes.push('⚠️ «' + f.label + '» سطره ~' + f.chars + ' حرف — حدد عرض الفقرة بـ65 حرف تقريبًا عشان العين ما تضيعش'); });
    if (shortLines) notes.push('ℹ️ ' + shortLines + ' فقرة طويلة محشورة في سطور تحت 25 حرف — القراءة هتبقى متقطعة');
    if (score >= 9) notes.push('✅ أطوال السطور في النطاق المريح للقراءة');
    return { ok: true, score: score, elements: els.length, longLines: flagged.length, shortLines: shortLines, flagged: flagged, notes: notes };
  };

  // 430) أسماء الكود: خلط snake وcamel وأسماء من حرف واحد بيخلي الكود لغز بعد شهر
  function namingStyle(name) {
    if (/^[A-Z][A-Z0-9_]*$/.test(name)) return 'UPPER_SNAKE';
    if (/^[a-z][a-zA-Z0-9]*$/.test(name) && /[A-Z]/.test(name)) return 'camelCase';
    if (/^[A-Z][a-zA-Z0-9]*$/.test(name)) return 'PascalCase';
    if (/^[a-z][a-z0-9_]*$/.test(name) && name.indexOf('_') !== -1) return 'snake_case';
    if (/^[a-z]+$/.test(name)) return 'lower';
    return 'mixed';
  }
  L.codeNaming = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الأسماء — سطر لكل اسم: الاسم | النوع (متغير/دالة/كلاس/ثابت)'] };
    var items = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (!p[0]) { invalid++; return; }
      items.push({ name: p[0], kind: normAr(p[1] || 'متغير') });
    });
    if (!items.length) return { ok: false, notes: ['ما لقيتش أسماء — الصيغة: userName | متغير'] };
    var styles = {}, tooShort = 0, kindMismatch = 0, duplicates = 0, seen = {}, examples = [];
    items.forEach(function (it) {
      var st = namingStyle(it.name);
      styles[st] = (styles[st] || 0) + 1;
      if (seen[it.name]) duplicates++;
      seen[it.name] = true;
      if (it.name.length <= 2 && ['i', 'j', 'k', 'x', 'y'].indexOf(it.name) === -1) { tooShort++; examples.push(it.name); }
      var want = null;
      if (it.kind === 'ثابت' || it.kind === 'constant') want = 'UPPER_SNAKE';
      else if (it.kind === 'كلاس' || it.kind === 'class') want = 'PascalCase';
      if (want && st !== want) kindMismatch++;
    });
    var styleCount = Object.keys(styles).filter(function (s) { return s !== 'lower'; }).length;
    var dominant = null, dominantCount = 0;
    Object.keys(styles).forEach(function (s) { if (styles[s] > dominantCount) { dominantCount = styles[s]; dominant = s; } });
    var score = clamp10(10 - (styleCount > 2 ? 2 : styleCount === 2 ? 1 : 0) - tooShort - kindMismatch * 1.5 - duplicates * 2 - invalid * 0.5);
    var notes = ['أسماء: ' + items.length + ' — أنماط مستخدمة: ' + Object.keys(styles).join(' / ') + ' — النمط الغالب: ' + dominant + ' — قصيرة غامضة: ' + tooShort + ' — مخالفة لنوعها: ' + kindMismatch + ' — مكررة: ' + duplicates];
    if (styleCount > 2) notes.push('⚠️ ' + styleCount + ' أنماط تسمية في نفس الملف — وحّد على النمط الغالب (' + dominant + ') وسيب الباقي');
    if (kindMismatch) notes.push('🚨 ' + kindMismatch + ' اسم مخالف لاتفاقية نوعه (الثابت UPPER_SNAKE والكلاس PascalCase) — القارئ هيخمّن طبيعته غلط');
    if (tooShort) notes.push('ℹ️ أسماء من حرفين أو أقل بلا معنى (' + examples.slice(0, 5).join('، ') + ') — سمِّها بما تحمله');
    if (duplicates) notes.push('🚨 ' + duplicates + ' اسم مكرر — واحد فيهم هيغطي التاني بصمت');
    if (score >= 9) notes.push('✅ التسمية موحدة ومطابقة لأنواعها — الكود بيشرح نفسه');
    return { ok: true, score: score, items: items.length, styles: styles, dominant: dominant, tooShort: tooShort, kindMismatch: kindMismatch, duplicates: duplicates, invalid: invalid, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta86panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 424–430'); h.style.flex = '1';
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

  tool('424) مدقق اتساق المصطلحات (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مفهوم — المفهوم | المصطلحات:\nالمشاهد | المشاهد, المتابع, الجمهور\nاللقطة | اللقطة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق المصطلحات'); var o = out(s);
    b.onclick = function () { var r = L.termConsistency(t.value); scored(o, r); if (r.ok) copy(r.glossaryText, 'المسرد اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('425) مخطط الصور المتجاوبة srcset (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صورة — الاسم | العرض الأصلي | عرض الموبايل | KB:\nhero.jpg | 2400 | 360 | 480'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'ابنِ خطة srcset'); var o = out(s);
    b.onclick = function () { var r = L.srcsetPlan(t.value); scored(o, r); if (r.ok && r.snippetText) copy(r.snippetText, 'وسوم srcset اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('426) مدقق روابط خارجية آمنة (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رابط — الرابط | rel | target | مدفوع:\nhttps://example.com | - | _blank | لا'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الروابط الخارجية'); var o = out(s);
    b.onclick = function () { var r = L.externalLinks(t.value); scored(o, r); if (r.ok && r.snippetText) copy(r.snippetText, 'الروابط المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('427) مدقق قوس المشاعر (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الشدة | الشعور:\nالشارع | 8 | صدمة\nالبير | 6 | خوف\nالنهاية | 9 | انعكاس'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق قوس المشاعر'); var o = out(s);
    b.onclick = function () { scored(o, L.emotionArc(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('428) مخطط لقطات الأمان (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | النوع | اللقطات:\nالمواجهة | حوار | واسعة, قريبة\nالهروب | مطاردة | واسعة, متابعة, رد فعل'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'ابنِ خطة التغطية'); var o = out(s);
    b.onclick = function () { var r = L.safetyCoverage(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التغطية اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('429) فحص طول السطر على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص أطوال السطور'); var o = out(s);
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
        var fs = parseFloat(cs.fontSize);
        var w = 0;
        try { w = e2.getBoundingClientRect().width; } catch (err) {}
        if (!fs || !w) continue;
        var label = (e2.getAttribute('aria-label') || e2.textContent || e2.id).trim().slice(0, 24) || e2.tagName;
        samples.push({ label: label, width: w, fontSize: fs, longText: (e2.textContent || '').length > 120 });
      }
      scored(o, L.lineLength(samples));
    };
    s.appendChild(b);
  });

  tool('430) مدقق أسماء الكود (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل اسم — الاسم | النوع:\nuserName | متغير\nMAX_RETRY | ثابت\nVideoCard | كلاس'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق أسماء الكود'); var o = out(s);
    b.onclick = function () { scored(o, L.codeNaming(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta86drawerSec')) return;
    var sec = el('div'); sec.id = 'ta86drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 424–430');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta86drawerSec')) clearInterval(iv); }, 500);
})();
