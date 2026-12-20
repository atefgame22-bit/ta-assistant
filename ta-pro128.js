// ta-pro128-v1 — hourly 2026-12-20 Cairo: items 718-724
// 718 number words audit (quality: مدقق كتابة الأرقام),
// 719 text compression plan (speed: مخطط ضغط النصوص),
// 720 security headers audit (browsing: مدقق ترويسات الأمن),
// 721 weather continuity audit (production: مدقق استمرارية الطقس),
// 722 music entry audit (production: مدقق توقيت دخول الموسيقى),
// 723 live new window scan (interface: فحص الروابط اللي بتفتح نافذة جديدة حي),
// 724 IATA audit (tools: مدقق أكواد المطارات).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro128-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 718) كتابة الأرقام: خلط «ثلاثة» و«3» و«٣» في نفس النص بيبان شغل مرتجل
  L.numberWordsAudit = function (text) {
    var src = digits(String(text || ''));
    if (!src.trim()) return { ok: false, notes: ['الصق النص — المدقق بيقيس خلط الأرقام بالحروف والأرقام'] };
    var digitNums = src.match(/\d+(?:[.,]\d+)?/g) || [];
    var smallDigits = digitNums.filter(function (n) { var v = parseFloat(n); return v >= 0 && v <= 10 && n.indexOf('.') < 0 && n.indexOf(',') < 0; });
    var wordNums = src.match(/(^|[\s،.؛:«»"()])و?(واحد|اثنان|اثنين|ثلاثة|ثلاث|أربعة|أربع|خمسة|خمس|ستة|ست|سبعة|سبع|ثمانية|ثماني|تسعة|تسع|عشرة|عشر)(?=[\s،.؛:؟!«»"()]|$)/g) || [];
    var arabicDigits = (String(text || '').match(/[٠-٩]/g) || []).length;
    var westernDigits = (String(text || '').match(/[0-9]/g) || []).length;
    var mixedScripts = arabicDigits > 0 && westernDigits > 0;
    var mixedForms = smallDigits.length > 0 && wordNums.length > 0;
    var score = clamp10(10 - (mixedForms ? 3 : 0) - (mixedScripts ? 3 : 0) - Math.min(smallDigits.length, 2));
    var notes = ['أرقام بالأرقام: ' + digitNums.length + ' — منها صغيرة 0–10: ' + smallDigits.length + ' — أرقام بالحروف: ' + wordNums.length + ' — أرقام عربية ٠-٩: ' + arabicDigits + ' — غربية 0-9: ' + westernDigits];
    if (mixedForms) notes.push('🚨 خلط أرقام صغيرة بالأرقام وبالحروف — وحّد: الصغيرة بالحروف في السرد');
    if (mixedScripts) notes.push('🚨 خلط أرقام عربية وغربية في نفس النص — وحّد النظام');
    if (smallDigits.length && !mixedForms) notes.push('⚠️ أرقام صغيرة مكتوبة بالأرقام — في السرد الحروف أخف');
    if (score >= 9) notes.push('✅ كتابة الأرقام موحدة');
    notes.push('🔧 قائمة الأرقام الصغيرة اتنسخت');
    var planText = smallDigits.length ? 'حوّل الأرقام الصغيرة لحروف: ' + smallDigits.join('، ') : 'كتابة الأرقام موحدة — مفيش تحويل مطلوب';
    return { ok: true, score: score, digitNums: digitNums.length, smallDigits: smallDigits.length, wordNums: wordNums.length, mixedForms: mixedForms, mixedScripts: mixedScripts, planText: planText, notes: notes };
  };

  // 719) ضغط النصوص: ملفات نصية بلا gzip/brotli بتسافر أتقل 3 مرات على الفاضي
  L.textCompressionPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل ملف — الملف | الحجم KB | مضغوط؟ (أيوه/لا): app.js | 300 | لا'] };
    var files = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var kb = num(p[1]);
      if (kb === null || kb <= 0) return;
      var compressed = /أيوه|ايوه|نعم|yes|true|gzip|brotli/i.test(p[2]);
      var saving = compressed ? 0 : kb * 0.7;
      files.push({ name: p[0], kb: kb, compressed: compressed, saving: saving });
    });
    if (!files.length) return { ok: false, notes: ['محتاج ملف مفهوم على الأقل — app.js | 300 | لا'] };
    var raw = files.filter(function (f) { return !f.compressed; });
    var severe = raw.filter(function (f) { return f.kb >= 100; });
    var totalSaving = raw.reduce(function (a, f) { return a + f.saving; }, 0);
    var score = clamp10(10 - Math.min(severe.length * 2, 6) - Math.min(raw.length, 2));
    var notes = ['ملفات: ' + files.length + ' — بلا ضغط: ' + raw.length + ' — تقيلة بلا ضغط 100+ KB: ' + severe.length + ' — توفير الضغط ~70%: ' + r1(totalSaving) + ' KB'];
    severe.slice(0, 3).forEach(function (f) { notes.push('🚨 ملف «' + f.name + '» ' + r1(f.kb) + ' KB بلا ضغط — الضغط بيوفّر ' + r1(f.saving) + ' KB'); });
    if (raw.length && !severe.length) notes.push('⚠️ ملفات نصية بلا ضغط — فعّل gzip أو brotli');
    if (score >= 9) notes.push('✅ النصوص مضغوطة — مفيش هدر');
    notes.push('🔧 خطة الضغط اتنسخت');
    var planText = raw.length ? raw.slice().sort(function (a, b) { return b.saving - a.saving; }).map(function (f) { return f.name + ': اضغطه — من ' + r1(f.kb) + ' إلى ~' + r1(f.kb - f.saving) + ' KB'; }).join('\n') : 'كل الملفات مضغوطة — مفيش ضغط مطلوب';
    return { ok: true, score: score, files: files.length, raw: raw.length, severe: severe.length, totalSaving: r1(totalSaving), planText: planText, notes: notes };
  };

  // 720) ترويسات الأمن: غياب CSP وX-Frame بيفتح باب حقن وتضمين خبيث
  L.securityHeadersAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق ترويسات الاستجابة — سطر لكل ترويسة: Content-Security-Policy: ...'] };
    function has(name) { return new RegExp('^' + name.replace(/-/g, '\\-') + '\\s*:', 'im').test(src); }
    var checks = [
      { name: 'Content-Security-Policy', weight: 3, fix: "Content-Security-Policy: default-src 'self'" },
      { name: 'X-Content-Type-Options', weight: 1, fix: 'X-Content-Type-Options: nosniff' },
      { name: 'X-Frame-Options', weight: 2, fix: 'X-Frame-Options: SAMEORIGIN' },
      { name: 'Strict-Transport-Security', weight: 2, fix: 'Strict-Transport-Security: max-age=31536000; includeSubDomains' },
      { name: 'Referrer-Policy', weight: 1, fix: 'Referrer-Policy: strict-origin-when-cross-origin' },
      { name: 'Permissions-Policy', weight: 1, fix: 'Permissions-Policy: camera=(), microphone=(), geolocation=()' }
    ];
    var missing = checks.filter(function (c) { return !has(c.name); });
    var present = checks.length - missing.length;
    var score = clamp10(10 - missing.reduce(function (a, c) { return a + c.weight; }, 0));
    var notes = ['ترويسات أمن موجودة: ' + present + '/' + checks.length + ' — ناقصة: ' + missing.map(function (c) { return c.name; }).join('، ')];
    missing.slice(0, 4).forEach(function (c) { notes.push((c.weight >= 2 ? '🚨' : '⚠️') + ' ناقصة: ' + c.name); });
    if (score >= 9) notes.push('✅ ترويسات الأمن كاملة');
    notes.push('🔧 الترويسات الناقصة الجاهزة اتنسخت');
    var planText = missing.length ? missing.map(function (c) { return c.fix; }).join('\n') : 'ترويسات الأمن كاملة — مفيش إضافة مطلوبة';
    return { ok: true, score: score, present: present, missing: missing.length, planText: planText, notes: notes };
  };

  // 721) استمرارية الطقس: مطر في مشهد وشمس في اللي بعده بنفس المكان بيكشف التوليد
  L.weatherContinuityAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | المكان | الطقس: مشهد 1 | الشارع | مطر'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0] || !p[1]) return;
      var w = p[2].toLowerCase();
      var weather = /مطر|rain/.test(w) ? 'مطر' : /شمس|مشمس|sun/.test(w) ? 'شمس' : /غيوم|غائم|cloud/.test(w) ? 'غيوم' : /ثلج|snow/.test(w) ? 'ثلج' : /عاصفة|storm/.test(w) ? 'عاصفة' : /ضباب|fog/.test(w) ? 'ضباب' : null;
      if (!weather) return;
      scenes.push({ name: p[0], place: p[1], weather: weather });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — مشهد 1 | الشارع | مطر'] };
    var jumps = [];
    for (var i = 1; i < scenes.length; i++) {
      var a = scenes[i - 1], b = scenes[i];
      if (a.place === b.place && a.weather !== b.weather) jumps.push(b.name);
    }
    var places = {};
    scenes.forEach(function (s) { places[s.place] = places[s.place] || {}; places[s.place][s.weather] = (places[s.place][s.weather] || 0) + 1; });
    var score = clamp10(10 - Math.min(jumps.length * 3, 6));
    var notes = ['مشاهد: ' + scenes.length + ' — أماكن: ' + Object.keys(places).length + ' — قفزات طقس في نفس المكان: ' + jumps.length];
    jumps.slice(0, 4).forEach(function (n) { notes.push('🚨 طقس مشهد «' + n + '» اتغير في نفس المكان بلا فاصل زمني — المشاهد هيلاحظ'); });
    if (score >= 9) notes.push('✅ الطقس متسق — كل مكان بطقسه');
    notes.push('🔧 خطة توحيد الطقس اتنسخت');
    var planText = scenes.map(function (s) {
      var counts = places[s.place];
      var dom = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
      return s.name + ' (' + s.place + '): ' + (jumps.indexOf(s.name) >= 0 ? dom + ' بدل ' + s.weather : s.weather);
    }).join('\n');
    return { ok: true, score: score, scenes: scenes.length, jumps: jumps.length, planText: planText, notes: notes };
  };

  // 722) دخول الموسيقى: موسيقى بتدخل فوق أول كلمة بتغطي على الحادث
  L.musicEntryAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مقطع — المقطع | بداية الموسيقى ث | أول كلمة ث: افتتاح | 0 | 0.5'] };
    var segs = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var m = num(p[1]), w = num(p[2]);
      if (m === null || w === null) return;
      segs.push({ name: p[0], music: m, word: w, gap: w - m });
    });
    if (!segs.length) return { ok: false, notes: ['محتاج مقطع مفهوم على الأقل — افتتاح | 0 | 0.5'] };
    var clash = segs.filter(function (s) { return Math.abs(s.gap) < 0.3; });
    var late = segs.filter(function (s) { return s.gap < -1; });
    var early = segs.filter(function (s) { return s.gap > 2; });
    var score = clamp10(10 - Math.min(clash.length * 2, 4) - Math.min(late.length * 2, 4) - Math.min(early.length, 2));
    var notes = ['مقاطع: ' + segs.length + ' — موسيقى فوق الكلمة (±0.3 ث): ' + clash.length + ' — موسيقى متأخرة بعد الكلمة بثانية+: ' + late.length + ' — موسيقى بدري فوق ثانيتين: ' + early.length];
    clash.slice(0, 3).forEach(function (s) { notes.push('🚨 مقطع «' + s.name + '» الموسيقى والكلمة في نفس اللحظة — الموسيقى بتغطي أول كلمة'); });
    late.slice(0, 3).forEach(function (s) { notes.push('⚠️ مقطع «' + s.name + '» الموسيقى دخلت بعد أول كلمة بـ' + r1(-s.gap) + ' ث — دخول متأخر'); });
    early.slice(0, 3).forEach(function (s) { notes.push('⚠️ مقطع «' + s.name + '» الموسيقى بدري ' + r1(s.gap) + ' ث قبل الكلمة — فراغ صوتي'); });
    if (score >= 9) notes.push('✅ دخول الموسيقى مضبوط — قبل الكلمة بنَفَس');
    notes.push('🔧 توقيتات الدخول المصححة اتنسخت');
    var planText = segs.map(function (s) { return s.name + ': موسيقى عند ' + r1(Math.max(s.word - 0.5, 0)) + ' ث (قبل الكلمة بنص ثانية)'; }).join('\n');
    return { ok: true, score: score, segments: segs.length, clash: clash.length, late: late.length, early: early.length, planText: planText, notes: notes };
  };

  // 723) روابط النافذة الجديدة: رابط بيفتح تبويب جديد بلا تحذير بيخض مستخدم قارئ الشاشة
  L.liveNewWindowScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على روابط الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش روابط في الصفحة دي'] };
    var blank = samples.filter(function (s) { return s.targetBlank; });
    var unwarned = blank.filter(function (s) { return !s.warned; });
    var noRel = blank.filter(function (s) { return !s.noopener; });
    var score = clamp10(10 - Math.min(unwarned.length * 2, 6) - Math.min(noRel.length, 2));
    var problems = [];
    unwarned.forEach(function (s) { problems.push(s.id + ': بيفتح نافذة جديدة بلا تحذير في النص أو aria-label'); });
    noRel.forEach(function (s) { problems.push(s.id + ': target=_blank بلا rel=noopener'); });
    var notes = ['روابط: ' + samples.length + ' — بتفتح نافذة جديدة: ' + blank.length + ' — بلا تحذير: ' + unwarned.length + ' — بلا noopener: ' + noRel.length];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ روابط النافذة الجديدة سليمة — محذّرة ومؤمّنة');
    notes.push('🔧 قائمة إصلاح الروابط اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'روابط النافذة الجديدة سليمة — مفيش إصلاح مطلوب';
    return { ok: true, score: score, total: samples.length, blank: blank.length, unwarned: unwarned.length, noRel: noRel.length, planText: planText, notes: notes };
  };

  // 724) أكواد المطارات: كود غلط بيودّي الحجز لمطار تاني
  L.iataAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل كود مطار IATA — مثال: CAI'] };
    var known = { CAI: 'القاهرة', HRG: 'الغردقة', SSH: 'شرم الشيخ', LXR: 'الأقصر', ASW: 'أسوان', ALY: 'الإسكندرية', DXB: 'دبي', DOH: 'الدوحة', RUH: 'الرياض', JED: 'جدة', KWI: 'الكويت', AUH: 'أبوظبي', MCT: 'مسقط', BAH: 'البحرين', AMM: 'عمّان', BEY: 'بيروت', IST: 'إسطنبول', LHR: 'لندن', CDG: 'باريس', FRA: 'فرانكفورت', JFK: 'نيويورك', LAX: 'لوس أنجلوس', ORD: 'شيكاغو', ATL: 'أتلانتا', MIA: 'ميامي', YYZ: 'تورونتو', NRT: 'طوكيو', HND: 'طوكيو هانيدا', SIN: 'سنغافورة', BKK: 'بانكوك', DEL: 'دلهي', BOM: 'مومباي', PEK: 'بكين', PVG: 'شنغهاي', ICN: 'سيول', SYD: 'سيدني', MAD: 'مدريد', FCO: 'روما', AMS: 'أمستردام', VIE: 'فيينا', ZRH: 'زيورخ', ATH: 'أثينا', PRG: 'براغ', WAW: 'وارسو', BUD: 'بودابست', OTP: 'بوخارست', SOF: 'صوفيا', SKG: 'سالونيك' };
    var tokens = src.split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج كود مطار واحد على الأقل — CAI'] };
    var valid = 0, invalid = 0, unknown = 0, dupes = 0, bad = [], seen = {}, canonicals = [];
    tokens.forEach(function (tk) {
      var t = digits(tk).replace(/\s+/g, '').toUpperCase();
      if (!/^[A-Z]{3}$/.test(t)) { invalid++; bad.push('«' + tk + '»: صيغة غلط — كود IATA ‏3 حروف لاتينية'); return; }
      if (!known[t]) { unknown++; bad.push('«' + tk + '»: كود مش في القائمة المعروفة — اتأكد إنه مطار حقيقي'); canonicals.push(t + ' — غير مؤكد'); return; }
      valid++;
      if (seen[t]) { dupes++; bad.push('«' + tk + '»: مكرر'); }
      else canonicals.push(t + ' — ' + known[t]);
      seen[t] = true;
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(unknown, 3) - Math.min(dupes * 2, 4));
    var notes = ['أكواد مطارات: ' + tokens.length + ' — معروفة: ' + valid + ' — صيغة غلط: ' + invalid + ' — غير معروفة: ' + unknown + ' — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ أكواد المطارات سليمة');
    notes.push('🔧 الأكواد بأسماء المطارات اتنسخت');
    var planText = canonicals.length ? canonicals.join('\n') : 'مفيش أكواد صالحة — راجع الصيغة (3 حروف)';
    return { ok: true, score: score, total: tokens.length, valid: valid, invalid: invalid, unknown: unknown, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta128panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 718–724'); h.style.flex = '1';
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

  tool('718) مدقق كتابة الأرقام (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nاشترى ثلاثة كتب و5 أقلام.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الأرقام'); var o = out(s);
    b.onclick = function () { var r = L.numberWordsAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة الأرقام اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('719) مخطط ضغط النصوص (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ملف — الملف | KB | مضغوط؟:\napp.js | 300 | لا'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط الضغط'); var o = out(s);
    b.onclick = function () { var r = L.textCompressionPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الضغط اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('720) مدقق ترويسات الأمن (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق ترويسات الاستجابة:\nContent-Security-Policy: default-src \'self\''; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الترويسات'); var o = out(s);
    b.onclick = function () { var r = L.securityHeadersAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الترويسات الناقصة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('721) مدقق استمرارية الطقس (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | المكان | الطقس:\nمشهد 1 | الشارع | مطر\nمشهد 2 | الشارع | شمس'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الطقس'); var o = out(s);
    b.onclick = function () { var r = L.weatherContinuityAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة توحيد الطقس اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('722) مدقق توقيت دخول الموسيقى (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مقطع — المقطع | الموسيقى ث | أول كلمة ث:\nافتتاح | 0 | 0.5'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الدخول'); var o = out(s);
    b.onclick = function () { var r = L.musicEntryAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'التوقيتات المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('723) فحص روابط النافذة الجديدة على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الروابط'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta128drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var links = document.querySelectorAll('a[href]');
      for (var i = 0; i < links.length && samples.length < 60; i++) {
        var a = links[i];
        if (skip(a)) continue;
        var blank = a.getAttribute('target') === '_blank';
        var label = (a.textContent || '') + ' ' + (a.getAttribute('aria-label') || '') + ' ' + (a.getAttribute('title') || '');
        var warned = /نافذة جديدة|تبويب جديد|new (window|tab)/i.test(label);
        var rel = (a.getAttribute('rel') || '').toLowerCase();
        samples.push({ id: a.id || ('a-' + (i + 1)), targetBlank: blank, warned: warned, noopener: rel.indexOf('noopener') >= 0 });
      }
      var r = L.liveNewWindowScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح الروابط اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('724) مدقق أكواد المطارات IATA (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل كود مطار:\nCAI'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق المطارات'); var o = out(s);
    b.onclick = function () { var r = L.iataAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الأكواد بأسمائها اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta128drawerSec')) return;
    var sec = el('div'); sec.id = 'ta128drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 718–724');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta128drawerSec')) clearInterval(iv); }, 500);
})();
