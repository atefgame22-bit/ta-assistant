// ta-pro116-v1 — hourly 2026-12-19 Cairo: items 634-640
// 634 temporal reference audit (quality: مدقق وضوح المرجع الزمني),
// 635 duplicate request plan (speed: مخطط إلغاء الطلبات المكررة),
// 636 download link audit (browsing: مدقق روابط التنزيل),
// 637 day/night balance audit (production: مدقق توازن النهاري والليلي),
// 638 hand prompt audit (production: مدقق سلامة اليدين في البرومبتات),
// 639 live focus indicator scan (interface: فحص مؤشر التركيز المرئي حي),
// 640 MAC address audit (tools: مدقق عناوين MAC).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro116-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 634) المرجع الزمني: «بكرة» و«قريبًا» بيضيعوا لما النص يتقرأ بعد أسبوع
  var REL_WORDS = ['امبارح', 'أمس', 'بكرة', 'غدًا', 'غدا', 'قريبًا', 'قريبا', 'مؤخرًا', 'مؤخرا', 'النهاردة', 'الأسبوع الجاي', 'الشهر الجاي', 'بعدين', 'دلوقتي', 'الآن', 'حاليًا', 'حاليا', 'زمان'];
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  L.temporalReferenceAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق نص فيه مواعيد — المدقق بيقيس الكلمات الزمنية النسبية بلا تاريخ صريح'] };
    var vague = 0, dated = 0, vagueLines = [];
    ls.forEach(function (ln, li) {
      var conv = digits(ln);
      var hasDate = /\d{4}/.test(conv) || /\d{1,2}\s*[\/\-]\s*\d{1,2}/.test(conv) || MONTHS.some(function (m) { return ln.indexOf(m) >= 0; });
      var rel = REL_WORDS.filter(function (w) { return ln.indexOf(w) >= 0; });
      if (hasDate) dated++;
      if (rel.length && !hasDate) { vague += rel.length; vagueLines.push('سطر ' + (li + 1) + ' («' + rel[0] + '»): استبدلها بتاريخ صريح'); }
    });
    if (!vague && !dated) return { ok: false, notes: ['مفيش مراجع زمنية في النص — لا كلمات نسبية ولا تواريخ'] };
    var score = clamp10(10 - Math.min(vague * 2, 6));
    var notes = ['أسطر: ' + ls.length + ' — مراجع نسبية بلا تاريخ: ' + vague + ' — أسطر بتاريخ صريح: ' + dated];
    vagueLines.slice(0, 5).forEach(function (x) { notes.push('⚠️ ' + x); });
    if (vague) notes.push('⚠️ الكلمات النسبية بتتغير معناها مع وقت القراءة — التاريخ الصريح ما بيضيعش');
    if (score >= 9) notes.push('✅ كل المواعيد بتاريخ صريح — النص يتقرأ في أي وقت بنفس المعنى');
    notes.push('🔧 قائمة الأسطر الغامضة اتنسخت');
    var planText = vagueLines.length ? vagueLines.join('\n') : 'كل المواعيد بتاريخ صريح';
    return { ok: true, score: score, vague: vague, dated: dated, planText: planText, notes: notes };
  };

  // 635) الطلبات المكررة: نفس الملف بيتحمل مرتين بيضيع وقت وحجم على الفاضي
  L.duplicateRequestPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مورد — المورد | مرات الطلب | الحجم KB | الزمن ms: style.css | 3 | 40 | 120'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) return;
      var count = num(p[1]), size = num(p[2]), ms = num(p[3]);
      if (count === null || size === null || ms === null || count < 1 || size < 0 || ms < 0) return;
      rows.push({ name: p[0], count: count, size: size, ms: ms, dup: count - 1 });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مورد مفهوم على الأقل — style.css | 3 | 40 | 120'] };
    var dupRows = rows.filter(function (r) { return r.dup > 0; });
    var savingKb = dupRows.reduce(function (a, r) { return a + r.dup * r.size; }, 0);
    var savingMs = dupRows.reduce(function (a, r) { return a + r.dup * r.ms; }, 0);
    var score = clamp10(10 - Math.min(dupRows.length * 2, 6) - (savingMs > 500 ? 2 : savingMs > 200 ? 1 : 0));
    var notes = ['موارد: ' + rows.length + ' — موارد مكررة الطلب: ' + dupRows.length + ' — توفير الإلغاء: ' + savingKb + ' KB و' + savingMs + 'ms'];
    dupRows.slice(0, 4).forEach(function (r) { notes.push('🚨 «' + r.name + '» مطلوب ' + r.count + ' مرات — مرة واحدة تكفي'); });
    if (score >= 9) notes.push('✅ مفيش طلبات مكررة — كل مورد بيتحمل مرة واحدة');
    notes.push('🔧 خطة إلغاء التكرار اتنسخت');
    var planText = dupRows.length ? dupRows.map(function (r) { return r.name + ': اطلبه مرة واحدة — توفير ' + (r.dup * r.size) + ' KB و' + (r.dup * r.ms) + 'ms'; }).join('\n') : 'مفيش تكرار — كل مورد مرة واحدة';
    return { ok: true, score: score, resources: rows.length, dupRows: dupRows.length, savingKb: savingKb, savingMs: savingMs, planText: planText, notes: notes };
  };

  // 636) روابط التنزيل: رابط ملف بلا download بيفتح الملف بدل ما ينزله، وdownload على نطاق تاني بيتم تجاهله
  var FILE_EXTS = ['pdf', 'zip', 'rar', '7z', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'mp3', 'mp4', 'csv'];
  L.downloadLinkAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML فيه روابط ملفات — المدقق بيقيس download واسم الملف'] };
    var anchors = src.match(/<a\b[^>]*>/gi) || [];
    function attr(t, name) { var m = t.match(new RegExp(name + '\\s*=\\s*["\']([^"\']*)["\']', 'i')); return m ? m[1] : null; }
    var fileLinks = anchors.filter(function (t) {
      var href = attr(t, 'href') || '';
      var ext = (href.split(/[?#]/)[0].split('.').pop() || '').toLowerCase();
      return FILE_EXTS.indexOf(ext) >= 0;
    });
    if (!fileLinks.length) return { ok: false, notes: ['مفيش روابط ملفات (pdf/zip/...) في النص — الصق روابط التحميل'] };
    var missing = 0, crossOrigin = 0, unnamed = 0, fixed = [];
    fileLinks.forEach(function (t) {
      var href = attr(t, 'href') || '';
      var hasDl = /\bdownload\b/i.test(t);
      var dlVal = attr(t, 'download');
      var isAbsolute = /^https?:\/\//i.test(href);
      if (!hasDl) missing++;
      if (hasDl && isAbsolute) crossOrigin++;
      if (hasDl && (dlVal === '' || dlVal === null)) unnamed++;
      var fname = href.split(/[?#]/)[0].split('/').pop() || 'file';
      fixed.push('<a href="' + href + '" download="' + fname + '">تحميل</a>');
    });
    var score = clamp10(10 - Math.min(missing * 2, 6) - Math.min(crossOrigin, 2) - Math.min(unnamed, 2));
    var notes = ['روابط ملفات: ' + fileLinks.length + ' — بلا download: ' + missing + ' — download على رابط مطلق (بيتجاهل عبر النطاقات): ' + crossOrigin + ' — بلا اسم ملف: ' + unnamed];
    if (missing) notes.push('🚨 رابط ملف بلا download — المتصفح هيفتح الملف بدل ما ينزله');
    if (crossOrigin) notes.push('⚠️ download على رابط من نطاق تاني المتصفحات بتتجاهله — انقل الملف لنطاقك أو اقبل الفتح');
    if (unnamed) notes.push('⚠️ download بلا اسم — سمِّ الملف اسمًا واضحًا');
    if (score >= 9) notes.push('✅ روابط التنزيل سليمة — الملفات هتنزل بأسماء واضحة');
    notes.push('🔧 الوسوم المصححة اتنسخت');
    var planText = fixed.join('\n');
    return { ok: true, score: score, fileLinks: fileLinks.length, missing: missing, crossOrigin: crossOrigin, unnamed: unnamed, planText: planText, notes: notes };
  };

  // 637) النهاري والليلي: شورت كله ليل بيخنق العين، وقلبات سريعة بتتعب المشاهد
  L.dayNightBalance = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | نهار أو ليل: 1 | ليل'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2) return;
      var v = p.slice(1).join(' ');
      if (/ليل/.test(v)) scenes.push('ليل'); else if (/نهار/.test(v)) scenes.push('نهار');
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — 1 | ليل'] };
    var night = scenes.filter(function (s) { return s === 'ليل'; }).length;
    var day = scenes.length - night;
    var nightPct = Math.round(night / scenes.length * 100);
    var longRuns = 0, runLen = 1;
    for (var i = 1; i <= scenes.length; i++) {
      if (i < scenes.length && scenes[i] === scenes[i - 1]) runLen++;
      else { if (runLen >= 4) longRuns++; runLen = 1; }
    }
    var allOne = scenes.length >= 3 && (night === scenes.length || day === scenes.length);
    var score = clamp10(10 - (allOne ? 3 : 0) - Math.min(longRuns * 2, 4));
    var notes = ['مشاهد: ' + scenes.length + ' — ليل: ' + night + ' (' + nightPct + '%) — نهار: ' + day + ' — تتابعات طويلة (4+): ' + longRuns];
    if (allOne) notes.push('🚨 كل المشاهد ' + (night === scenes.length ? 'ليل' : 'نهار') + ' — اكسر الرتابة بمشهد مقابل');
    if (longRuns) notes.push('⚠️ ' + longRuns + ' تتابع من 4 مشاهد فأكثر بنفس الإضاءة — بدّل أو قصّر');
    if (score >= 9) notes.push('✅ التوازن سليم — تنوع إضاءة بلا قلبات متعبة');
    notes.push('🔧 خطة التوازن اتنسخت');
    var planParts = [];
    if (allOne) planParts.push('كل المشاهد ' + (night === scenes.length ? 'ليل' : 'نهار') + ' — ضيف مشهد ' + (night === scenes.length ? 'نهاري' : 'ليلي') + ' يكسر الرتابة');
    if (longRuns) planParts.push('تتابعات طويلة بنفس الإضاءة — بدّل مشهد في المنتصف');
    var planText = planParts.length ? planParts.join('\n') : 'التوازن سليم — نهار وليل موزعين كويس';
    return { ok: true, score: score, scenes: scenes.length, night: night, day: day, nightPct: nightPct, longRuns: longRuns, planText: planText, notes: notes };
  };

  // 638) اليدين في البرومبتات: يد بلا وصف تشريحي هي أشهر مصدر تشوه في توليد الصور
  var HAND_WORDS = ['يد', 'يدين', 'إيد', 'أصابع', 'صوابع', 'يمسك', 'ماسك', 'يقبض', 'قبضة'];
  var HAND_SAFE = ['خمسة أصابع', 'أصابع طبيعية', 'يد طبيعية', 'تشريح صحيح', 'five fingers', 'natural hands', 'anatomically correct'];
  L.handPromptAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل برومبت — المشهد | البرومبت: 1 | رجل يمسك كوبًا'] };
    var prompts = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      prompts.push({ name: p[0], text: p.slice(1).join(' ') });
    });
    if (!prompts.length) return { ok: false, notes: ['محتاج برومبت مفهوم على الأقل — 1 | رجل يمسك كوبًا'] };
    var risky = 0, holdingNoHand = 0, withHands = 0, fixes = [];
    prompts.forEach(function (pr) {
      var hasHand = HAND_WORDS.some(function (w) { return pr.text.indexOf(w) >= 0; });
      var hasHandNoun = /يد|إيد/.test(pr.text);
      var safe = HAND_SAFE.some(function (w) { return pr.text.toLowerCase().indexOf(w.toLowerCase()) >= 0; });
      var holding = /يمسك|ماسك|يقبض/.test(pr.text);
      if (hasHand) withHands++;
      if (hasHand && !safe) { risky++; fixes.push('المشهد ' + pr.name + ': ضيف «يد طبيعية بخمسة أصابع» للبرومبت'); }
      if (holding && !hasHandNoun) { holdingNoHand++; fixes.push('المشهد ' + pr.name + ': فعل مسك بلا يد مذكورة — اذكر اليد صراحة'); }
    });
    var score = clamp10(10 - Math.min(risky * 2, 6) - Math.min(holdingNoHand, 2));
    var notes = ['برومبتات: ' + prompts.length + ' — فيها يد أو مسك: ' + withHands + ' — خطرة بلا وصف تشريحي: ' + risky + ' — مسك بلا يد: ' + holdingNoHand];
    if (risky) notes.push('🚨 ' + risky + ' برومبت فيه يد بلا وصف تشريحي — أصابع مشوهة متوقعة');
    if (holdingNoHand) notes.push('⚠️ فعل مسك بلا ذكر يد — المولّد هيخترع اليد بنفسه');
    if (score >= 9) notes.push('✅ البرومبتات آمنة — اليدين موصوفة تشريحيًا');
    notes.push('🔧 إصلاحات البرومبتات اتنسخت');
    var planText = fixes.length ? fixes.join('\n') : 'مفيش برومبتات خطرة — اليدين موصوفة أو غايبة';
    return { ok: true, score: score, prompts: prompts.length, withHands: withHands, risky: risky, holdingNoHand: holdingNoHand, planText: planText, notes: notes };
  };

  // 639) مؤشر التركيز: outline:none بلا بديل بيخلي مستخدم الكيبورد تايه
  L.liveFocusScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على قواعد التركيز في الصفحة الحية'] };
    var bad = 0, problems = [];
    samples.forEach(function (s) {
      if (s.outlineNone && !s.hasAlternative) { bad++; problems.push(s.selector + ': بيلغي مؤشر التركيز بلا بديل — ضيف box-shadow أو border واضح عند :focus-visible'); }
    });
    var score = clamp10(10 - Math.min(bad * 2, 6));
    var notes = ['قواعد تركيز مفحوصة: ' + samples.length + ' — بلا مؤشر مرئي: ' + bad];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ مؤشر التركيز سليم — مستخدم الكيبورد شايف هو فين');
    notes.push('🔧 قائمة إصلاح التركيز اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'كل قواعد التركيز سليمة';
    return { ok: true, score: score, total: samples.length, bad: bad, planText: planText, notes: notes };
  };

  // 640) عناوين MAC: صيغة غلط أو عنوان بث بيوقع إعدادات الشبكة
  L.macAddressAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل عنوان MAC — مثال: AA:BB:CC:DD:EE:FF'] };
    var tokens = src.split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج عنوان MAC واحد على الأقل — AA:BB:CC:DD:EE:FF'] };
    var valid = 0, invalid = 0, dupes = 0, multicast = 0, broadcast = 0, bad = [], seen = {}, normalized = [];
    tokens.forEach(function (tk) {
      var hex = tk.replace(/[:.\-]/g, '');
      var shapeOk = /^[0-9A-Fa-f]{12}$/.test(hex) && (/^([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$/.test(tk) || /^([0-9A-Fa-f]{4}\.){2}[0-9A-Fa-f]{4}$/.test(tk) || /^[0-9A-Fa-f]{12}$/.test(tk));
      if (!shapeOk) { invalid++; bad.push('«' + tk + '»: صيغة غلط — 6 مجموعات hex (AA:BB:CC:DD:EE:FF)'); return; }
      valid++;
      var lower = hex.toLowerCase();
      var norm = lower.match(/.{2}/g).join(':');
      if (normalized.indexOf(norm) < 0) normalized.push(norm);
      if (seen[lower]) { dupes++; bad.push('«' + tk + '»: مكرر'); }
      seen[lower] = true;
      if (lower === 'ffffffffffff') { broadcast++; bad.push('«' + tk + '»: عنوان بث عام — مش عنوان جهاز'); }
      else if (parseInt(lower.slice(0, 2), 16) % 2 === 1) { multicast++; bad.push('«' + tk + '»: عنوان multicast — اتأكد إنه مقصود'); }
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(dupes, 2) - Math.min(multicast, 2) - (broadcast ? 2 : 0));
    var notes = ['عناوين: ' + tokens.length + ' — صالحة: ' + valid + ' — غير صالحة: ' + invalid + ' — مكررة: ' + dupes + ' — multicast: ' + multicast + ' — بث عام: ' + broadcast];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ العناوين سليمة — صيغة صحيحة بلا تكرار');
    var planText = normalized.join('\n');
    if (planText) notes.push('🔧 العناوين الموحدة اتنسخت');
    return { ok: true, score: score, total: tokens.length, valid: valid, invalid: invalid, dupes: dupes, multicast: multicast, broadcast: broadcast, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta116panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 634–640'); h.style.flex = '1';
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

  tool('634) مدقق وضوح المرجع الزمني (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nهنبدأ بكرة\nالاجتماع يوم 2026-12-20'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق المراجع الزمنية'); var o = out(s);
    b.onclick = function () { var r = L.temporalReferenceAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة الأسطر الغامضة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('635) مخطط إلغاء الطلبات المكررة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مورد — المورد | مرات | KB | ms:\nstyle.css | 3 | 40 | 120'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب إلغاء التكرار'); var o = out(s);
    b.onclick = function () { var r = L.duplicateRequestPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة إلغاء التكرار اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('636) مدقق روابط التنزيل (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق رابط ملف:\n<a href="/guide.pdf">تحميل الدليل</a>'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق روابط التنزيل'); var o = out(s);
    b.onclick = function () { var r = L.downloadLinkAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الوسوم المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('637) مدقق توازن النهاري والليلي (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | نهار/ليل:\n1 | ليل\n2 | نهار'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق توازن الإضاءة'); var o = out(s);
    b.onclick = function () { var r = L.dayNightBalance(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التوازن اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('638) مدقق سلامة اليدين في البرومبتات (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل برومبت — المشهد | البرومبت:\n1 | رجل يمسك كوبًا'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق برومبتات اليدين'); var o = out(s);
    b.onclick = function () { var r = L.handPromptAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'إصلاحات البرومبتات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('639) فحص مؤشر التركيز المرئي على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص مؤشر التركيز'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      try {
        // نقرأ نص قواعد <style> الخام: cssText المطبّع في بعض المحركات بيضيّع outline:none
        var styleEls = document.querySelectorAll('style');
        for (var i = 0; i < styleEls.length && samples.length < 40; i++) {
          var chunks = (styleEls[i].textContent || '').split('}');
          for (var j = 0; j < chunks.length && samples.length < 40; j++) {
            var brace = chunks[j].indexOf('{');
            if (brace < 0) continue;
            var selector = chunks[j].slice(0, brace).trim();
            if (selector.indexOf(':focus') < 0) continue;
            var css = chunks[j].slice(brace + 1);
            var outlineNone = /outline\s*:\s*(none|0\b)/i.test(css) || /outline-style\s*:\s*none/i.test(css);
            var hasAlt = /box-shadow|border|background/i.test(css);
            samples.push({ selector: selector, outlineNone: outlineNone, hasAlternative: hasAlt });
          }
        }
      } catch (e) {}
      var r = L.liveFocusScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح التركيز اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('640) مدقق عناوين MAC (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل عنوان MAC:\nAA:BB:CC:DD:EE:FF'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق MAC'); var o = out(s);
    b.onclick = function () { var r = L.macAddressAudit(t.value); scored(o, r); if (r.ok && r.planText) copy(r.planText, 'العناوين الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta116drawerSec')) return;
    var sec = el('div'); sec.id = 'ta116drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 634–640');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta116drawerSec')) clearInterval(iv); }, 500);
})();
