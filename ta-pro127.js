// ta-pro127-v1 — hourly 2026-12-20 Cairo: items 711-717
// 711 nominal sentences audit (quality: مدقق الجمل الاسمية والفعلية),
// 712 duplicate CSS plan (speed: مخطط إزالة CSS المكرر),
// 713 mailto/tel audit (browsing: مدقق روابط البريد والموبايل),
// 714 first spoken line audit (production: مدقق أول سطر صوتي),
// 715 character entrance audit (production: مدقق إيقاع دخول الشخصيات),
// 716 live focusable hidden scan (interface: فحص العناصر المخفية القابلة للتركيز حي),
// 717 UPC-A audit (tools: مدقق أكواد UPC).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro127-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 711) الجمل الاسمية: نص كله جمل اسمية بيبقى واقف، الفعل هو اللي بيحرّك الحكاية
  L.nominalSentencesAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق النص — المدقق بيقيس نسبة الجمل اللي بتبدأ باسم'] };
    var sentences = src.split(/[.!؟?؟\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!sentences.length) return { ok: false, notes: ['مفيش جمل مفهومة في النص'] };
    var verbHints = /^(ذهب|جاء|خرج|دخل|وقف|جرى|ركض|قال|صرخ|ضحك|بكى|نظر|أخذ|فتح|أغلق|مشى|عاد|سقط|قام|جلس|نام|استيقظ|هرب|صعد|نزل|ضرب|كسر|بنى|كتب|قرأ|سمع|رأى|وصل|بدأ|انتهى|ظهر|اختفى|اشترى|باع|أكل|شرب|لعب|عمل|سافر|انتظر|ابتسم|حمل|وضع|أمسك|ترك|عرف|وجد|كان|أصبح|صار|ليس|ما زال)/;
    var nominal = sentences.filter(function (s) {
      var first = s.replace(/^[^\p{L}\p{N}]+/gu, '').split(/\s+/)[0] || '';
      return !verbHints.test(first);
    });
    var ratio = nominal.length / sentences.length;
    var ratioPenalty = sentences.length < 5 ? 0 : ratio > 0.85 ? 4 : ratio > 0.70 ? 2 : 0;
    var run = 0, maxRun = 0;
    sentences.forEach(function (s) {
      var first = s.replace(/^[^\p{L}\p{N}]+/gu, '').split(/\s+/)[0] || '';
      if (!verbHints.test(first)) { run++; maxRun = Math.max(maxRun, run); } else run = 0;
    });
    var score = clamp10(10 - ratioPenalty - (maxRun >= 4 ? 2 : 0));
    var notes = ['جمل: ' + sentences.length + ' — اسمية البداية: ' + nominal.length + ' (' + Math.round(ratio * 100) + '%) — أطول تتابع اسمي: ' + maxRun];
    if (sentences.length >= 5 && ratio > 0.85) notes.push('🚨 أكتر من 85% من الجمل اسمية — النص واقف، حرّكه بأفعال');
    else if (sentences.length >= 5 && ratio > 0.70) notes.push('⚠️ أكتر من 70% من الجمل اسمية — النص تقيل الحركة');
    if (maxRun >= 4) notes.push('⚠️ ' + maxRun + ' جمل اسمية ورا بعض — اكسر التتابع بجملة فعلية');
    if (score >= 9) notes.push('✅ التوازن سليم — أفعال بتحرّك النص');
    notes.push('🔧 الجمل الاسمية المتعلمة اتنسخت');
    var planText = nominal.length ? nominal.slice(0, 8).map(function (s) { return '✎ ' + s + ' — ابدأها بفعل'; }).join('\n') : 'كل الجمل فعلية البداية — النص بيتحرك';
    return { ok: true, score: score, sentences: sentences.length, nominal: nominal.length, ratio: r1(ratio * 100), maxRun: maxRun, planText: planText, notes: notes };
  };

  // 712) CSS المكرر: نفس القاعدة متكررة في ملفات كتيرة بتتوزن على الفاضي
  L.duplicateCssPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل قاعدة — المحدد | مرات التكرار | حجم القاعدة KB: .btn | 3 | 2'] };
    var rules = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var count = num(p[1]), kb = num(p[2]);
      if (count === null || kb === null || count < 1) return;
      rules.push({ sel: p[0], count: count, kb: kb, saving: (count - 1) * kb });
    });
    if (!rules.length) return { ok: false, notes: ['محتاج قاعدة مفهومة على الأقل — .btn | 3 | 2'] };
    var dupes = rules.filter(function (r) { return r.count > 1; });
    var severe = rules.filter(function (r) { return r.count >= 4; });
    var totalSaving = dupes.reduce(function (a, r) { return a + r.saving; }, 0);
    var score = clamp10(10 - Math.min(severe.length * 2, 4) - Math.min(dupes.length, 4));
    var notes = ['قواعد: ' + rules.length + ' — مكررة: ' + dupes.length + ' — مكررة 4+: ' + severe.length + ' — توفير حذف التكرار: ' + r1(totalSaving) + ' KB'];
    severe.slice(0, 3).forEach(function (r) { notes.push('🚨 قاعدة «' + r.sel + '» متكررة ' + r.count + ' مرات — وفّر ' + r1(r.saving) + ' KB بحذف الزيادات'); });
    if (dupes.length && !severe.length) notes.push('⚠️ قواعد مكررة — احتفظ بنسخة واحدة من كل قاعدة');
    if (score >= 9) notes.push('✅ مفيش تكرار — كل قاعدة مرة واحدة');
    notes.push('🔧 خطة حذف التكرار اتنسخت');
    var planText = dupes.length ? dupes.slice().sort(function (a, b) { return b.saving - a.saving; }).map(function (r) { return r.sel + ': احذف ' + (r.count - 1) + ' نسخة — توفير ' + r1(r.saving) + ' KB'; }).join('\n') : 'مفيش قواعد مكررة — مفيش حذف مطلوب';
    return { ok: true, score: score, rules: rules.length, dupes: dupes.length, severe: severe.length, totalSaving: r1(totalSaving), planText: planText, notes: notes };
  };

  // 713) روابط البريد والموبايل: بريد مكتوب كنص بلا mailto ما بيفتحش حاجة على الموبايل
  L.mailtoTelAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML أو سطور روابط — mailto: وtel: وروابط عادية'] };
    var hrefs = [];
    var m, re = /href\s*=\s*"([^"]*)"/gi;
    while ((m = re.exec(src))) hrefs.push(m[1].trim());
    if (!hrefs.length) {
      hrefs = lines(src).map(function (l) { return l.split('|')[0].trim(); }).filter(Boolean);
    }
    if (!hrefs.length) return { ok: false, notes: ['محتاج رابط واحد على الأقل — mailto:info@example.com'] };
    var badMail = [], badTel = [], plainEmail = [], plainPhone = [], fixes = [];
    hrefs.forEach(function (h) {
      if (/^mailto:/i.test(h)) {
        var addr = h.slice(7).split('?')[0];
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)) { badMail.push(h); fixes.push('صلّح صيغة البريد: ' + h); }
      } else if (/^tel:/i.test(h)) {
        var numPart = digits(h.slice(4)).replace(/[\s\-()]/g, '');
        if (!/^\+?\d{7,15}$/.test(numPart)) { badTel.push(h); fixes.push('صلّح صيغة الرقم (أرقام بس و+ اختياري): ' + h); }
      } else if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(h)) {
        plainEmail.push(h); fixes.push('حوّل البريد لرابط: mailto:' + h);
      } else if (/^\+?[\d\s\-()]{7,}$/.test(digits(h))) {
        plainPhone.push(h); fixes.push('حوّل الرقم لرابط: tel:' + digits(h).replace(/[\s\-()]/g, ''));
      }
    });
    var score = clamp10(10 - Math.min(badMail.length * 2, 4) - Math.min(badTel.length * 2, 4) - Math.min(plainEmail.length, 2) - Math.min(plainPhone.length, 2));
    var notes = ['روابط: ' + hrefs.length + ' — mailto بصيغة غلط: ' + badMail.length + ' — tel بصيغة غلط: ' + badTel.length + ' — بريد بلا mailto: ' + plainEmail.length + ' — رقم بلا tel: ' + plainPhone.length];
    badMail.slice(0, 3).forEach(function (h) { notes.push('🚨 mailto بصيغة غلط: ' + h); });
    badTel.slice(0, 3).forEach(function (h) { notes.push('🚨 tel بصيغة غلط: ' + h); });
    plainEmail.slice(0, 3).forEach(function (h) { notes.push('⚠️ بريد مكتوب بلا mailto: ' + h + ' — ما بيفتحش بريد على الموبايل'); });
    plainPhone.slice(0, 3).forEach(function (h) { notes.push('⚠️ رقم مكتوب بلا tel: ' + h + ' — ما بيتصلش بلمسة'); });
    if (score >= 9) notes.push('✅ روابط التواصل سليمة — كلها قابلة للمس');
    notes.push('🔧 الروابط المصححة اتنسخت');
    var planText = fixes.length ? fixes.join('\n') : 'روابط التواصل سليمة — مفيش إصلاح مطلوب';
    return { ok: true, score: score, total: hrefs.length, badMail: badMail.length, badTel: badTel.length, plainEmail: plainEmail.length, plainPhone: plainPhone.length, planText: planText, notes: notes };
  };

  // 714) أول سطر صوتي: لو أول سطر تمهيدي المشاهد بيقلب قبل ما الحكاية تبدأ
  L.firstSpokenLineAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل سطر صوتي بالترتيب — أول سطر هو اللي بيتحكم'] };
    var first = ls[0];
    var words = first.split(/\s+/).filter(Boolean);
    var warmup = /^(في يوم من الأيام|كان يا مكان|في قرية|في مدينة|في زمن|يحكى أن|قصة اليوم|أهلًا|مرحبًا|تعالوا)/.test(first);
    var hasQuestion = /[؟?]/.test(first);
    var incidentWords = /(فجأة|صرخ|سقط|انكسر|اختفى|مات|هرب|ضرب|سرق|وجد|اكتشف|باب|غريب|سر|ممنوع|لا تفتح|توقف)/.test(first);
    var tooLong = words.length > 14;
    var tooShort = words.length < 3;
    var score = clamp10(10 - (warmup ? 3 : 0) - (!incidentWords ? 3 : 0) - (tooLong ? 2 : 0) - (tooShort ? 2 : 0));
    var notes = ['أول سطر: «' + first + '» — كلمات: ' + words.length + ' — تمهيدي: ' + (warmup ? 'أيوه' : 'لا') + ' — فيه حادث/سر: ' + (incidentWords ? 'أيوه' : 'لا') + ' — سؤال: ' + (hasQuestion ? 'أيوه' : 'لا')];
    if (warmup) notes.push('🚨 أول سطر تمهيدي «في يوم من الأيام» — المشاهد بيقلب قبل الحادث');
    if (!incidentWords) notes.push('🚨 أول سطر بلا حادث ولا سر — مفيش حاجة تشد في أول 3 ثوانٍ');
    if (tooLong) notes.push('⚠️ أول سطر فوق 14 كلمة — بيطول قبل ما يوصل للحادث');
    if (tooShort) notes.push('⚠️ أول سطر تحت 3 كلمات — ما بيقولش حاجة');
    if (score >= 9) notes.push('✅ أول سطر بيشد — حادث من أول ثانية');
    notes.push('🔧 قالب أول سطر مقترح اتنسخ');
    var planText = score >= 9 ? 'أول سطر سليم — «' + first + '»' : 'جرّب: «فجأة، [الحادث]… و[الشخصية] ما كانتش تعرف إن [السر]» — حادث وسر في أول سطر، تحت 14 كلمة';
    return { ok: true, score: score, words: words.length, warmup: warmup, incident: incidentWords, question: hasQuestion, planText: planText, notes: notes };
  };

  // 715) دخول الشخصيات: شخصيتان جديدتان في مشهد واحد بيلخبطوا المشاهد
  L.characterEntranceAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | الشخصيات الظاهرة: مشهد 1 | البطل، الأم'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var chars = p[1].split(/[،,]+/).map(function (c) { return c.trim(); }).filter(Boolean);
      scenes.push({ name: p[0], chars: chars });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — مشهد 1 | البطل'] };
    var seen = {}, crowdedEntrances = [], lateHero = false;
    scenes.forEach(function (s, idx) {
      var fresh = s.chars.filter(function (c) { return !seen[c]; });
      if (idx > 0 && fresh.length >= 2) crowdedEntrances.push(s.name);
      fresh.forEach(function (c) { seen[c] = true; });
    });
    var hero = scenes[0].chars[0] || null;
    var allChars = Object.keys(seen);
    var total = scenes.length;
    var heroScenes = hero ? scenes.filter(function (s) { return s.chars.indexOf(hero) >= 0; }).length : 0;
    if (hero && total >= 4 && heroScenes / total < 0.5) lateHero = true;
    var score = clamp10(10 - Math.min(crowdedEntrances.length * 2, 4) - (lateHero ? 2 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — شخصيات: ' + allChars.length + ' — دخول مزدحم (جديدتان+ في مشهد): ' + crowdedEntrances.length + ' — بطل أول مشهد: ' + (hero || '؟') + ' ظاهر في ' + heroScenes + '/' + total];
    crowdedEntrances.slice(0, 4).forEach(function (n) { notes.push('🚨 مشهد «' + n + '» بيدخّل شخصيتين جداد مرة واحدة — المشاهد بيتلخبط مين مين'); });
    if (lateHero) notes.push('⚠️ البطل ظاهر في أقل من نص المشاهد — الحكاية بتضيع منه');
    if (score >= 9) notes.push('✅ الدخول متدرج — شخصية جديدة واحدة في المشهد');
    notes.push('🔧 خطة توزيع الدخول اتنسخت');
    var planText = crowdedEntrances.length ? crowdedEntrances.map(function (n) { return 'مشهد «' + n + '»: انقل شخصية جديدة واحدة منه لمشهد قبله أو بعده'; }).join('\n') : 'الدخول متدرج — مفيش نقل مطلوب';
    return { ok: true, score: score, scenes: scenes.length, characters: allChars.length, crowded: crowdedEntrances.length, hero: hero, heroScenes: heroScenes, planText: planText, notes: notes };
  };

  // 716) العناصر المخفية القابلة للتركيز: تاب بيقف على عنصر مش باين بيضيّع مستخدم الكيبورد
  L.liveFocusableHiddenScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على عناصر الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش عناصر قابلة للتركيز في الصفحة دي'] };
    var hiddenFocusable = samples.filter(function (s) { return s.hidden && s.tabIndex >= 0; });
    var ariaHiddenFocusable = samples.filter(function (s) { return s.ariaHidden && s.tabIndex >= 0; });
    var score = clamp10(10 - Math.min(hiddenFocusable.length * 2, 6) - Math.min(ariaHiddenFocusable.length * 2, 4));
    var problems = [];
    hiddenFocusable.forEach(function (s) { problems.push(s.id + ': مخفي بصريًا ولسه بياخد تركيز بالتاب'); });
    ariaHiddenFocusable.forEach(function (s) { problems.push(s.id + ': aria-hidden ولسه قابل للتركيز — قارئ الشاشة بيتلخبط'); });
    var notes = ['عناصر قابلة للتركيز: ' + samples.length + ' — مخفية وقابلة للتركيز: ' + hiddenFocusable.length + ' — aria-hidden وقابلة للتركيز: ' + ariaHiddenFocusable.length];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ التركيز سليم — التاب بيقف على الباين بس');
    notes.push('🔧 قائمة إصلاح التركيز اتنسخت');
    var planText = problems.length ? problems.map(function (p) { return 'حط tabindex="-1" أو اخفي العنصر من التاب: ' + p; }).join('\n') : 'التركيز سليم — مفيش عنصر مخفي بياخد تاب';
    return { ok: true, score: score, total: samples.length, hiddenFocusable: hiddenFocusable.length, ariaHiddenFocusable: ariaHiddenFocusable.length, planText: planText, notes: notes };
  };

  // 717) أكواد UPC: رقم تحقق غلط بيوقف البيع عند الكاشير
  function upcCheckDigit(eleven) {
    var sum = 0;
    for (var i = 0; i < 11; i++) sum += parseInt(eleven[i], 10) * (i % 2 === 0 ? 3 : 1);
    return String((10 - (sum % 10)) % 10);
  }
  L.upcAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل كود UPC-A — مثال: 036000291452'] };
    var tokens = src.split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج كود UPC واحد على الأقل — 036000291452'] };
    var valid = 0, invalid = 0, dupes = 0, bad = [], seen = {}, canonicals = [];
    tokens.forEach(function (tk) {
      var t = digits(tk).replace(/[\s\-]/g, '');
      if (!/^\d{12}$/.test(t)) { invalid++; bad.push('«' + tk + '»: صيغة غلط — UPC-A ‏12 رقمًا بالظبط'); return; }
      var expected = upcCheckDigit(t.slice(0, 11));
      if (t[11] !== expected) { invalid++; bad.push('«' + tk + '»: رقم التحقق غلط — الصح ' + t.slice(0, 11) + expected); return; }
      valid++;
      if (seen[t]) { dupes++; bad.push('«' + tk + '»: مكرر'); }
      else canonicals.push(t);
      seen[t] = true;
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(dupes * 2, 4));
    var notes = ['أكواد UPC: ' + tokens.length + ' — صالحة: ' + valid + ' — غير صالحة: ' + invalid + ' — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ أكواد UPC سليمة — صيغة وتحقق صح');
    notes.push('🔧 الأكواد الصحيحة اتنسخت');
    var planParts = canonicals.slice();
    bad.forEach(function (b) { var m = b.match(/الصح (\d{12})/); if (m) planParts.push('صحّح رقم التحقق إلى: ' + m[1]); });
    var planText = planParts.length ? planParts.join('\n') : 'مفيش أكواد صالحة — راجع الـ12 رقمًا ورقم التحقق';
    return { ok: true, score: score, total: tokens.length, valid: valid, invalid: invalid, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta127panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 711–717'); h.style.flex = '1';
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

  tool('711) مدقق الجمل الاسمية والفعلية (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nذهب الولد إلى السوق. اشترى الخبز وعاد.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الجمل'); var o = out(s);
    b.onclick = function () { var r = L.nominalSentencesAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الجمل المتعلمة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('712) مخطط إزالة CSS المكرر (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل قاعدة — المحدد | التكرار | KB:\n.btn | 3 | 2'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط الحذف'); var o = out(s);
    b.onclick = function () { var r = L.duplicateCssPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الحذف اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('713) مدقق روابط البريد والموبايل (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق HTML أو سطور روابط:\nmailto:info@example.com\ntel:+201000000000'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الروابط'); var o = out(s);
    b.onclick = function () { var r = L.mailtoTelAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الروابط المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('714) مدقق أول سطر صوتي (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل سطر صوتي بالترتيب:\nفجأة سمع صوت الباب بيخبط لوحده.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق أول سطر'); var o = out(s);
    b.onclick = function () { var r = L.firstSpokenLineAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'القالب المقترح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('715) مدقق إيقاع دخول الشخصيات (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الشخصيات:\nمشهد 1 | البطل\nمشهد 2 | البطل، الأم'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الدخول'); var o = out(s);
    b.onclick = function () { var r = L.characterEntranceAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التوزيع اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('716) فحص العناصر المخفية القابلة للتركيز على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص التركيز'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta127drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var els = document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]');
      for (var i = 0; i < els.length && samples.length < 60; i++) {
        var f = els[i];
        if (skip(f)) continue;
        var cs = window.getComputedStyle ? window.getComputedStyle(f) : null;
        var hidden = cs ? (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') : false;
        var ariaHidden = f.getAttribute && f.getAttribute('aria-hidden') === 'true';
        var ti = typeof f.tabIndex === 'number' ? f.tabIndex : 0;
        samples.push({ id: f.id || (f.tagName.toLowerCase() + '-' + (i + 1)), hidden: hidden, ariaHidden: ariaHidden, tabIndex: ti });
      }
      var r = L.liveFocusableHiddenScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح التركيز اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('717) مدقق أكواد UPC (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل كود UPC-A:\n036000291452'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق UPC'); var o = out(s);
    b.onclick = function () { var r = L.upcAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الأكواد الصحيحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta127drawerSec')) return;
    var sec = el('div'); sec.id = 'ta127drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 711–717');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta127drawerSec')) clearInterval(iv); }, 500);
})();
