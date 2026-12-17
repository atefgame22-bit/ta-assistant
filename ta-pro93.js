// ta-pro93-v1 — hourly 2026-12-17 23:26 Cairo: items 473-479
// 473 declared-count audit (quality: مدقق العدد المعلن مقابل القائمة),
// 474 download-time planner (speed: مخطط زمن التنزيل على سرعات الشبكة),
// 475 contact-link audit (browsing: مدقق روابط الاتصال mailto/tel/واتساب),
// 476 narration pacing audit (production: مدقق إيقاع نطق السطور),
// 477 publish-pack completeness (production: مدقق اكتمال حزمة النشر),
// 478 live duplicate-id scan (interface: فحص المعرّفات المكررة),
// 479 git branch naming audit (tools: مدقق أسماء فروع Git).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro93-v1';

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
  function words(s) { return normAr(s).split(' ').filter(Boolean); }

  // 473) العدد المعلن: «3 أسباب» وبعدين 4 بنود — القارئ بيعدّ وبيفقد الثقة
  L.declaredCount = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['السطر الأول فيه العدد المعلن، وبعده بنود القائمة سطرًا سطرًا'] };
    var first = digits(ls[0]);
    var m = first.match(/\d+/);
    if (!m) return { ok: false, notes: ['السطر الأول لازم يحتوي عددًا معلنًا — زي: 3 أسباب لنجاح الشورت'] };
    var declared = parseInt(m[0], 10);
    var items = ls.slice(1);
    if (items.length < 1) return { ok: false, notes: ['محتاج بند قائمة واحد على الأقل بعد سطر العدد المعلن'] };
    var listed = items.length;
    var diff = listed - declared;
    var dupes = 0, seen = {};
    items.forEach(function (it) { var k = normAr(it); if (seen[k]) dupes++; seen[k] = true; });
    var score = clamp10(10 - (diff !== 0 ? Math.min(4, Math.abs(diff) * 2) : 0) - dupes * 1.5 - (declared <= 0 ? 2 : 0));
    var notes = ['معلن: ' + declared + ' — بنود فعليًا: ' + listed + ' — مكررة: ' + dupes];
    if (diff > 0) notes.push('🚨 القائمة فيها ' + listed + ' بندًا والعنوان بيعد بـ ' + declared + ' بس — ' + diff + ' زيادة القارئ هيكتشفها');
    if (diff < 0) notes.push('🚨 القائمة فيها ' + listed + ' بندًا والعنوان بيعد بـ ' + declared + ' — ناقص ' + (-diff) + '، الوعد أكبر من التسليم');
    if (dupes) notes.push('⚠️ بنود مكررة: ' + dupes + ' — التكرار بيضخّم العدد بلا قيمة');
    if (score >= 9) notes.push('✅ العدد المعلن مطابق للقائمة — الوعد على قد التسليم');
    notes.push('🔧 سطر العدد المصحح اتنسخ');
    var fixedText = first.replace(/\d+/, String(listed)) + '\n' + items.join('\n');
    return { ok: true, score: score, declared: declared, listed: listed, diff: diff, dupes: dupes, fixedText: fixedText, notes: notes };
  };

  // 474) زمن التنزيل: 2 ميجا على شبكة ضعيفة يعني نصف المشاهدين بيمشوا قبل الفتح
  L.downloadTime = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مورد — المورد | الحجم KB | حرج للفتح؟: hero.jpg | 800 | نعم'] };
    var SPEEDS = [
      { name: '2G بطيئة (0.4 Mbps)', mbps: 0.4 },
      { name: '3G (1.6 Mbps)', mbps: 1.6 },
      { name: '4G (10 Mbps)', mbps: 10 },
      { name: 'واي فاي (50 Mbps)', mbps: 50 }
    ];
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var kb = num(p[1]);
      if (kb === null || kb <= 0) { invalid++; return; }
      var critN = normAr(p[2] || '');
      var critical = critN.indexOf('نعم') !== -1 || critN.indexOf('حرج') !== -1 || critN.indexOf('yes') !== -1 || critN.indexOf('critical') !== -1;
      rows.push({ name: p[0], kb: kb, critical: critical });
    });
    if (rows.length < 2) return { ok: false, notes: ['محتاج موردين مفهومين على الأقل — الصيغة: hero.jpg | 800 | نعم'] };
    var totalKB = 0, critKB = 0;
    rows.forEach(function (r) { totalKB += r.kb; if (r.critical) critKB += r.kb; });
    function secs(kb, mbps) { return r1(kb * 8 / 1000 / mbps); }
    var slowCrit = secs(critKB, 1.6);
    var heavy = rows.filter(function (r) { return r.critical && r.kb > 300; });
    var totalPenalty = slowCrit > 5 ? 3.5 : slowCrit > 3 ? 2 : slowCrit > 1.5 ? 1 : 0;
    var score = clamp10(10 - totalPenalty - heavy.length - invalid * 0.5);
    var notes = ['موارد: ' + rows.length + ' — كلي: ' + totalKB + ' KB — حرج للفتح: ' + critKB + ' KB (' + slowCrit + ' ث على 3G)'];
    SPEEDS.forEach(function (sp) { notes.push('⏱️ الحرج على ' + sp.name + ': ' + secs(critKB, sp.mbps) + ' ث — الكلي: ' + secs(totalKB, sp.mbps) + ' ث'); });
    if (slowCrit > 3) notes.push('🚨 الفتح الحرج بياخد ' + slowCrit + ' ث على 3G — فوق 3 ثوانٍ أغلب الزوار بيمشوا');
    heavy.slice(0, 4).forEach(function (r) { notes.push('⚠️ «' + r.name + '» ' + r.kb + ' KB وحرج — صغّره أو أجّل جزءه، لوحده ' + secs(r.kb, 1.6) + ' ث على 3G'); });
    if (score >= 9) notes.push('✅ الفتح سريع حتى على الشبكات الضعيفة');
    notes.push('🔧 خطة التخفيف اتنسخت');
    var planText = rows.map(function (r) {
      return r.name + ' (' + r.kb + ' KB): ' + (r.critical ? (r.kb > 300 ? 'حرج ثقيل — صغّر أو قسّم' : 'حرج خفيف — يبقى') : 'مش حرج — تحميل كسول');
    }).join('\n') + '\nالحرج ' + critKB + ' KB = ' + slowCrit + ' ث على 3G — المستهدف تحت 3 ث (نحو 600 KB)';
    return { ok: true, score: score, rows: rows.length, totalKB: totalKB, critKB: critKB, slowCrit: slowCrit, heavy: heavy.length, planText: planText, notes: notes };
  };

  // 475) روابط الاتصال: رقم واتساب بصفر بادئ أو mailto بلا عنوان — نقرة ميتة
  L.contactLinks = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق روابط الاتصال سطرًا سطرًا: mailto:.. أو tel:.. أو https://wa.me/..'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var url = ln.split('|')[0].trim();
      if (!url) { invalid++; return; }
      var low = url.toLowerCase();
      var kind = 'أخرى', bad = null;
      if (low.indexOf('mailto:') === 0) {
        kind = 'بريد';
        var addr = url.slice(7).split('?')[0];
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(addr)) bad = 'عنوان بريد ناقص أو مشوّه';
        else if (/\s/.test(url)) bad = 'مسافة في الرابط بتكسره في بعض التطبيقات';
      } else if (low.indexOf('tel:') === 0) {
        kind = 'هاتف';
        var telNum = url.slice(4);
        if (!/^\+?[0-9\s\-()]+$/.test(telNum)) bad = 'حروف غريبة في رقم الهاتف';
        else if (telNum.replace(/[^0-9]/g, '').length < 7) bad = 'رقم قصير — مش رقمًا كاملًا';
        else if (telNum.indexOf('+') !== 0) bad = 'بلا كود دولة (+) — بيشتغل محليًا بس';
      } else if (low.indexOf('wa.me') !== -1 || low.indexOf('api.whatsapp.com') !== -1) {
        kind = 'واتساب';
        var wm = url.match(/(?:wa\.me\/|phone=)(\+?\d+)/);
        if (!wm) bad = 'رقم واتساب مش باين في الرابط';
        else if (/^0/.test(wm[1]) || /^\+/.test(wm[1])) bad = 'واتساب بيحتاج الرقم بكود الدولة بلا + وبلا صفر بادئ';
        else if (wm[1].length < 10) bad = 'رقم واتساب قصير — كود الدولة ناقص غالبًا';
      } else if (low.indexOf('http://') === 0) {
        kind = 'ويب'; bad = 'رابط http غير مشفر';
      } else if (low.indexOf('https://') === 0) {
        kind = 'ويب';
      } else {
        invalid++; return;
      }
      rows.push({ url: url, kind: kind, bad: bad });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج رابط اتصال مفهوم على الأقل — mailto: أو tel: أو wa.me'] };
    var badRows = rows.filter(function (r) { return r.bad; });
    var score = clamp10(10 - badRows.length * 2 - invalid * 0.5);
    var notes = ['روابط: ' + rows.length + ' — معطوبة: ' + badRows.length];
    badRows.slice(0, 6).forEach(function (r) { notes.push('🚨 ' + r.kind + ' «' + r.url.slice(0, 60) + '» — ' + r.bad); });
    if (score >= 9) notes.push('✅ روابط الاتصال سليمة — كل نقرة بتوصل');
    notes.push('🔧 النسخ المصححة اتنسخت');
    var fixedText = rows.map(function (r) {
      if (r.kind === 'واتساب' && r.bad) {
        var wm = r.url.match(/(\+?\d{7,})/);
        if (wm) { var d = wm[1].replace(/^\+/, '').replace(/^0+/, ''); return 'https://wa.me/' + d + ' (تأكد إن كود الدولة في أوله)'; }
      }
      if (r.kind === 'هاتف' && r.bad && r.url.indexOf('+') === -1) return r.url.replace('tel:', 'tel:+') + ' (أضف كود الدولة بعد +)';
      if (r.kind === 'ويب' && r.bad) return r.url.replace('http://', 'https://');
      return r.url;
    }).join('\n');
    return { ok: true, score: score, rows: rows.length, bad: badRows.length, fixedText: fixedText, notes: notes };
  };

  // 476) إيقاع النطق: سطر طويل في ثوانٍ قليلة بيطلع مستعجلًا ومش مفهوم
  L.narrationPacing = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل جملة — النص | مدة المشهد ث | الصوت: البير عميق | 6 | نورة'] };
    var RATES = { 'نورة': 2.0, 'عائشة': 2.5, 'noura': 2.0, 'aisha': 2.5 };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var dur = num(p[1]);
      if (dur === null || dur <= 0) { invalid++; return; }
      var voiceN = normAr(p[2] || '');
      var rate = 2.2, voice = 'افتراضي';
      Object.keys(RATES).forEach(function (k) { if (voiceN.indexOf(normAr(k)) !== -1) { rate = RATES[k]; voice = k; } });
      var w = words(p[0]).length;
      var needed = r1(w / rate);
      var fill = r1(needed / dur * 100);
      rows.push({ text: p[0], words: w, dur: dur, voice: voice, rate: rate, needed: needed, fill: fill, rushed: fill > 100, dead: fill < 50 });
    });
    if (rows.length < 2) return { ok: false, notes: ['محتاج سطرين مفهومين على الأقل — الصيغة: النص | 6 | نورة'] };
    var rushed = rows.filter(function (r) { return r.rushed; });
    var dead = rows.filter(function (r) { return r.dead; });
    var score = clamp10(10 - rushed.length * 2 - dead.length - invalid * 0.5);
    var notes = ['سطور: ' + rows.length + ' — مستعجلة: ' + rushed.length + ' — هواء ميت: ' + dead.length];
    rushed.slice(0, 4).forEach(function (r) { notes.push('🚨 «' + r.text.slice(0, 40) + '» ' + r.words + ' كلمة على ' + r.dur + ' ث بصوت ' + r.voice + ' — محتاج ' + r.needed + ' ث، النطق هيبقى مستعجلًا'); });
    dead.slice(0, 3).forEach(function (r) { notes.push('📌 «' + r.text.slice(0, 40) + '» بيملأ ' + r.fill + '% بس من مشهده — هواء ميت بيقتل الإيقاع، قصّر المشهد أو زوّد السطر'); });
    if (score >= 9 && !rushed.length && !dead.length) notes.push('✅ الإيقاع مضبوط — كل سطر على قد مشهده');
    notes.push('🔧 مدد مصححة اتنسخت');
    var planText = rows.map(function (r) { return r.text + ' | ' + Math.max(r.needed, 1) + ' | ' + r.voice; }).join('\n');
    return { ok: true, score: score, rows: rows.length, rushed: rushed.length, dead: dead.length, planText: planText, notes: notes };
  };

  // 477) حزمة النشر: فيديو بلا وصف أو بلا إفصاح ذكاء اصطناعي بيخسر مرتين
  L.publishPack = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل عنصر — العنصر | جاهز؟: العنوان | نعم'] };
    var REQUIRED = [
      { key: 'العنوان', match: ['العنوان', 'عنوان'] },
      { key: 'الوصف', match: ['الوصف', 'وصف'] },
      { key: 'الكلمات المفتاحية', match: ['الكلمات', 'هاشتاج', 'وسوم', 'tags'] },
      { key: 'الصورة المصغرة', match: ['المصغرة', 'صورة', 'thumbnail'] },
      { key: 'سؤال التعليق المثبّت', match: ['المثبت', 'المثبّت', 'سؤال التعليق'] },
      { key: 'إفصاح الذكاء الاصطناعي', match: ['افصاح', 'إفصاح', 'ذكاء اصطناعي', 'ai'] },
      { key: 'قياس LUFS على الملف النهائي', match: ['lufs', 'الصوت', 'قياس'] },
      { key: 'مراجعة 9/10', match: ['9/10', 'مراجعة', 'تقييم'] }
    ];
    var found = {};
    var invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var nameN = normAr(p[0]);
      var yesN = normAr(p[1]);
      var ready = yesN.indexOf('نعم') !== -1 || yesN.indexOf('جاهز') !== -1 || yesN.indexOf('yes') !== -1 || yesN.indexOf('تم') !== -1;
      REQUIRED.forEach(function (req) {
        req.match.forEach(function (mk) { if (nameN.indexOf(normAr(mk)) !== -1) found[req.key] = ready; });
      });
    });
    var missing = REQUIRED.filter(function (req) { return !(req.key in found); });
    var notReady = REQUIRED.filter(function (req) { return found[req.key] === false; });
    var readyCount = REQUIRED.length - missing.length - notReady.length;
    var score = clamp10(10 - missing.length * 1.5 - notReady.length * 1.5 - invalid * 0.5);
    var notes = ['حزمة: ' + readyCount + '/' + REQUIRED.length + ' جاهزة — غايبة: ' + missing.length + ' — مش جاهزة: ' + notReady.length];
    missing.slice(0, 6).forEach(function (req) { notes.push('🚨 «' + req.key + '» غايبة من الحزمة أصلًا'); });
    notReady.slice(0, 6).forEach(function (req) { notes.push('⚠️ «' + req.key + '» موجودة بس مش جاهزة — النشر قبلها بيخسر'); });
    if (score >= 9) notes.push('✅ الحزمة كاملة — جاهزة لبوابة النشر');
    notes.push('🔧 قائمة الناقص اتنسخت');
    var todoText = missing.concat(notReady).map(function (req) { return '☐ ' + req.key; }).join('\n') || 'الحزمة كاملة — لا ناقص';
    return { ok: true, score: score, ready: readyCount, total: REQUIRED.length, missing: missing.length, notReady: notReady.length, todoText: todoText, notes: notes };
  };

  // 478) المعرّفات المكررة: id واحد لعنصرين بيخلي الربط والتركيز يروحوا للأول دايمًا
  L.duplicateIds = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص الحي بيشتغل على معرّفات الصفحة مباشرة'] };
    var counts = {};
    samples.forEach(function (id) { if (id) counts[id] = (counts[id] || 0) + 1; });
    var dupes = Object.keys(counts).filter(function (k) { return counts[k] > 1; });
    var extra = 0;
    dupes.forEach(function (k) { extra += counts[k] - 1; });
    var score = clamp10(10 - extra * 2);
    var notes = ['معرّفات: ' + samples.length + ' — مكررة: ' + dupes.length + ' — نسخ زائدة: ' + extra];
    dupes.slice(0, 6).forEach(function (k) { notes.push('🚨 «' + k + '» مستخدم ' + counts[k] + ' مرات — الروابط والتركيز والجافاسكربت هيوصلوا للأول بس'); });
    if (score >= 9) notes.push('✅ كل معرّف وحيد — الربط والتركيز بيوصلوا لمكانهم');
    return { ok: true, score: score, ids: samples.length, dupes: dupes.length, extra: extra, notes: notes };
  };

  // 479) أسماء الفروع: فرع اسمه «Fix Stuff!!» بيضيع في أي مراجعة
  L.branchNames = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل فرع: feature/horror-frames'] };
    var TYPES = ['feature', 'fix', 'hotfix', 'chore', 'docs', 'refactor', 'test', 'release'];
    var rows = ls.map(function (ln) {
      var name = ln.split('|')[0].trim();
      var issues = [];
      if (/\s/.test(name)) issues.push('مسافات في الاسم');
      if (/[A-Z]/.test(name)) issues.push('حروف كبيرة');
      if (/[^a-zA-Z0-9\/._-]/.test(name)) issues.push('رموز غريبة');
      if (name.length > 50) issues.push('طويل فوق 50 حرفًا');
      var seg = name.split('/');
      var hasType = seg.length >= 2 && TYPES.indexOf(seg[0].toLowerCase()) !== -1;
      if (!hasType) issues.push('بلا نوع (feature/fix/...)');
      if (/--/.test(name) || /\/$/.test(name) || /^\//.test(name)) issues.push('شرطات مكسورة');
      if (/^(main|master|develop)$/.test(name)) issues = [];
      var fixed = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9\/._-]/g, '').replace(/--+/g, '-').replace(/^\/+|\/+$/g, '');
      if (!hasType && !/^(main|master|develop)$/.test(name)) fixed = 'feature/' + fixed;
      return { name: name, issues: issues, fixed: fixed };
    });
    var bad = rows.filter(function (r) { return r.issues.length; });
    var score = clamp10(10 - bad.length * 1.5);
    var notes = ['فروع: ' + rows.length + ' — معيبة: ' + bad.length];
    bad.slice(0, 6).forEach(function (r) { notes.push('⚠️ «' + r.name + '» — ' + r.issues.join('، ') + ' ← «' + r.fixed + '»'); });
    if (score >= 9) notes.push('✅ أسماء الفروع منظمة — أي مراجع بيفهم الغرض من الاسم');
    notes.push('🔧 الأسماء المنظمة اتنسخت');
    var fixedText = rows.map(function (r) { return r.fixed; }).join('\n');
    return { ok: true, score: score, rows: rows.length, bad: bad.length, fixedText: fixedText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta93panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 473–479'); h.style.flex = '1';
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

  tool('473) مدقق العدد المعلن مقابل القائمة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'السطر الأول العدد المعلن وبعده البنود:\n3 أسباب لنجاح الشورت\nالهوك\nالصوت\nالعنوان'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق العدد المعلن'); var o = out(s);
    b.onclick = function () { var r = L.declaredCount(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'العدد المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('474) مخطط زمن التنزيل على سرعات الشبكة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مورد — المورد | KB | حرج؟:\nhero.jpg | 800 | نعم\napp.js | 200 | نعم'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب زمن التنزيل'); var o = out(s);
    b.onclick = function () { var r = L.downloadTime(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التخفيف اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('475) مدقق روابط الاتصال (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رابط:\nmailto:hello@example.com\nhttps://wa.me/201012345678'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق روابط الاتصال'); var o = out(s);
    b.onclick = function () { var r = L.contactLinks(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'النسخ المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('476) مدقق إيقاع نطق السطور (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل جملة — النص | ث | الصوت:\nالبير عميق والصوت جاي من تحت | 6 | نورة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق إيقاع النطق'); var o = out(s);
    b.onclick = function () { var r = L.narrationPacing(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المدد المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('477) مدقق اكتمال حزمة النشر (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل عنصر — العنصر | جاهز؟:\nالعنوان | نعم\nالوصف | لا'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق حزمة النشر'); var o = out(s);
    b.onclick = function () { var r = L.publishPack(t.value); scored(o, r); if (r.ok) copy(r.todoText, 'قائمة الناقص اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('478) فحص المعرّفات المكررة على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص المعرّفات المكررة'); var o = out(s);
    b.onclick = function () {
      var ids = [];
      var els = document.querySelectorAll('[id]');
      for (var i = 0; i < els.length && ids.length < 400; i++) {
        if (wrap.contains(els[i])) continue;
        ids.push(els[i].getAttribute('id'));
      }
      scored(o, L.duplicateIds(ids));
    };
    s.appendChild(b);
  });

  tool('479) مدقق أسماء فروع Git (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل فرع:\nfeature/horror-frames\nfix/lufs-gate'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق أسماء الفروع'); var o = out(s);
    b.onclick = function () { var r = L.branchNames(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'الأسماء المنظمة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta93drawerSec')) return;
    var sec = el('div'); sec.id = 'ta93drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 473–479');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta93drawerSec')) clearInterval(iv); }, 500);
})();
