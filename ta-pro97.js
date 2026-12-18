// ta-pro97-v1 — hourly 2026-12-18 03:26 Cairo: items 501-507
// 501 spelled vs digit number consistency (quality: مدقق اتساق الأعداد),
// 502 third-party script defer planner (speed: مخطط تأجيل سكربتات الطرف الثالث),
// 503 media URL audit (browsing: مدقق روابط الوسائط),
// 504 subtitle contrast audit (production: مدقق تباين الترجمة),
// 505 cut rhythm audit (production: مدقق إيقاع القطع),
// 506 live input type scan (interface: فحص أنواع حقول الإدخال حي),
// 507 color format audit (tools: مدقق صيغ الألوان).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro97-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }

  // 501) اتساق الأعداد: «خمسة (4)» تناقض بيعدي على العين وبيبان في النطق
  var WORD_NUM = {
    'واحد': 1, 'واحدة': 1, 'اتنين': 2, 'اثنان': 2, 'اثنين': 2, 'اتنينن': 2, 'تلاتة': 3, 'ثلاثة': 3, 'تلات': 3, 'ثلاث': 3,
    'اربعة': 4, 'أربعة': 4, 'اربع': 4, 'أربع': 4, 'خمسة': 5, 'خمس': 5, 'ستة': 6, 'ست': 6, 'سبعة': 7, 'سبع': 7,
    'تمانية': 8, 'ثمانية': 8, 'تمان': 8, 'تسعة': 9, 'تسع': 9, 'عشرة': 10, 'عشر': 10,
    'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10
  };
  L.numberConsistency = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق النص — المدقق بيقارن العدد المكتوب بالحروف مع الرقم اللي جنبه'] };
    var pairs = 0, mismatch = 0, digitOnly = 0, wordOnly = 0, bad = [], fixed = [];
    ls.forEach(function (ln) {
      var d = digits(ln);
      var m;
      var re = /([^\s(،,:؛]+)\s*\(\s*(\d+)\s*\)/g;
      var found = false;
      while ((m = re.exec(d)) !== null) {
        var w = m[1].replace(/[^\u0600-\u06FFa-zA-Z]/g, '').toLowerCase();
        if (WORD_NUM[w] == null && w.charAt(0) === 'و' && WORD_NUM[w.slice(1)] != null) w = w.slice(1);
        var n = +m[2];
        if (WORD_NUM[w] != null) {
          found = true; pairs++;
          if (WORD_NUM[w] !== n) { mismatch++; bad.push('«' + m[1] + ' (' + n + ')» — الحروف بتقول ' + WORD_NUM[w] + ' والرقم بيقول ' + n); }
        }
      }
      if (!found) {
        if (/\d/.test(d)) digitOnly++;
        var words = d.split(/\s+/).map(function (x) { return x.replace(/[^\u0600-\u06FFa-zA-Z]/g, '').toLowerCase(); });
        if (words.some(function (w) { return WORD_NUM[w] != null; })) wordOnly++;
      }
      fixed.push(ln.replace(/([^\s(،,:؛]+)\s*\(\s*(\d+)\s*\)/g, function (whole, wRaw, nStr) {
        var w = wRaw.replace(/[^\u0600-\u06FFa-zA-Z]/g, '').toLowerCase();
        if (WORD_NUM[w] == null && w.charAt(0) === 'و' && WORD_NUM[w.slice(1)] != null) w = w.slice(1);
        return WORD_NUM[w] != null ? wRaw + ' (' + WORD_NUM[w] + ')' : whole;
      }));
    });
    var score = clamp10(10 - mismatch * 3);
    var notes = ['أزواج عدد/رقم: ' + pairs + ' — متناقضة: ' + mismatch + ' — سطور بأرقام بس: ' + digitOnly + ' — بحروف بس: ' + wordOnly];
    bad.slice(0, 5).forEach(function (b) { notes.push('🚨 ' + b); });
    if (mismatch) notes.push('⚠️ التناقض بيبان في النطق الصوتي قبل العين — النطق بيقرأ الرقم أو الحروف واحد منهم');
    if (score >= 9) notes.push('✅ الأعداد متسقة — الحروف والرقم بيقولوا نفس الرقم');
    notes.push('🔧 النص المصحح اتنسخ (الرقم اتظبط على الحروف)');
    return { ok: true, score: score, pairs: pairs, mismatch: mismatch, fixedText: fixed.join('\n'), notes: notes };
  };

  // 502) سكربتات الطرف الثالث: كل 100ms منها بتتخصم من سرعة فتح الصفحة
  L.thirdParty = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل سكربت — الاسم | الحجم KB | زمن التنفيذ ms | حرج؟ (نعم/لا): تحليلات | 90 | 140 | لا'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var kb = num(p[1]), ms = num(p[2]);
      if (kb === null || ms === null || kb < 0 || ms < 0) { invalid++; return; }
      var crit = /نعم|yes|حرج|critical/i.test(p[3] || '');
      rows.push({ name: p[0], kb: kb, ms: Math.round(ms), crit: crit });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج سكربت مفهوم على الأقل — تحليلات | 90 | 140 | لا'] };
    var totalMs = rows.reduce(function (s, r) { return s + r.ms; }, 0);
    var totalKb = rows.reduce(function (s, r) { return s + r.kb; }, 0);
    var deferrable = rows.filter(function (r) { return !r.crit; });
    var saveMs = deferrable.reduce(function (s, r) { return s + r.ms; }, 0);
    var heavy = rows.filter(function (r) { return r.ms > 200; });
    var critHeavy = rows.filter(function (r) { return r.crit && r.ms > 200; });
    var score = clamp10(10 - heavy.length - (totalMs > 1000 ? 2 : (totalMs > 500 ? 1 : 0)) - critHeavy.length);
    var notes = ['سكربتات: ' + rows.length + ' — تنفيذ كلي: ' + totalMs + 'ms — حجم كلي: ' + r1(totalKb) + ' KB — قابل للتأجيل: ' + deferrable.length + ' (توفير ' + saveMs + 'ms)'];
    heavy.slice(0, 4).forEach(function (r) { notes.push('🚨 «' + r.name + '» بيتنفذ ' + r.ms + 'ms' + (r.crit ? ' وهو حرج — قسّمه أو خففه' : ' وهو مش حرج — أجّله لبعد الفتح')); });
    if (totalMs > 500) notes.push('⚠️ تنفيذ الطرف الثالث ' + totalMs + 'ms — الزائر بيستنى كود مش بتاعك قبل ما يلمس الصفحة');
    if (score >= 9) notes.push('✅ الطرف الثالث خفيف — مفيش سكربت بيخنق الفتح');
    notes.push('🔧 خطة التأجيل اتنسخت');
    var planText = rows.map(function (r) {
      return r.name + ': ' + (r.crit ? (r.ms > 200 ? 'حرج وثقيل — قسّم أو خفف (' + r.ms + 'ms)' : 'خليه (' + r.ms + 'ms)') : 'أجّله لبعد أول تفاعل — توفير ' + r.ms + 'ms');
    }).join('\n') + '\nإجمالي التوفير بالتأجيل: ' + saveMs + 'ms';
    return { ok: true, score: score, scripts: rows.length, totalMs: totalMs, saveMs: saveMs, heavy: heavy.length, planText: planText, notes: notes };
  };

  // 503) روابط الوسائط: رابط صورة من غير امتداد أو على http بيكسر العرض
  L.mediaUrls = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل رابط وسائط (صورة/فيديو/صوت)'] };
    var urls = [], invalid = 0;
    ls.forEach(function (ln) {
      var raw = ln.split('|')[0].trim();
      if (/^data:/i.test(raw)) { urls.push({ raw: raw, data: true }); return; }
      if (!/^https?:\/\//i.test(raw)) { invalid++; return; }
      urls.push({ raw: raw, data: false });
    });
    if (!urls.length) return { ok: false, notes: ['محتاج رابط وسائط مفهوم على الأقل'] };
    var http = 0, noExt = 0, dataHeavy = 0, spaces = 0, clean = [], bad = [];
    urls.forEach(function (u) {
      var flags = [];
      if (u.data) {
        var approxKb = Math.round(u.raw.length * 0.75 / 1024);
        if (approxKb > 100) { dataHeavy++; flags.push('data URI تقيل ~' + approxKb + ' KB'); }
        clean.push(u.raw);
      } else {
        if (/^http:\/\//i.test(u.raw)) { http++; flags.push('http غير مشفر'); }
        var path = u.raw.split('?')[0].split('#')[0];
        if (!/\.(png|jpe?g|webp|avif|gif|svg|mp4|webm|mov|mp3|wav|ogg)$/i.test(path)) { noExt++; flags.push('بلا امتداد وسائط'); }
        if (/\s/.test(u.raw)) { spaces++; flags.push('فيه مسافات'); }
        clean.push(u.raw.replace(/^http:\/\//i, 'https://').replace(/\s/g, '%20'));
      }
      if (flags.length) bad.push(u.raw.slice(0, 60) + (u.raw.length > 60 ? '…' : '') + ': ' + flags.join('، '));
    });
    var score = clamp10(10 - http * 2 - noExt - dataHeavy - spaces);
    var notes = ['روابط: ' + urls.length + ' — http: ' + http + ' — بلا امتداد: ' + noExt + ' — data تقيلة: ' + dataHeavy + ' — بمسافات: ' + spaces];
    bad.slice(0, 5).forEach(function (b) { notes.push('🚨 ' + b); });
    if (http) notes.push('⚠️ وسائط http على صفحة https بتتحظر (محتوى مختلط) — الصورة بتظهر مكسورة');
    if (score >= 9) notes.push('✅ روابط الوسائط سليمة — هتتعرض على كل الأجهزة');
    notes.push('🔧 الروابط المصححة اتنسخت');
    return { ok: true, score: score, urls: urls.length, http: http, noExt: noExt, dataHeavy: dataHeavy, spaces: spaces, fixedText: clean.join('\n'), notes: notes };
  };

  // 504) تباين الترجمة: نص أبيض على مشهد فاتح بيضيع — WCAG 4.5:1 حد القراءة
  function relLum(hex) {
    var m = String(hex || '').trim().replace('#', '');
    if (/^[0-9a-fA-F]{3}$/.test(m)) m = m.split('').map(function (c) { return c + c; }).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(m)) return null;
    var ch = [0, 2, 4].map(function (i) {
      var v = parseInt(m.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }
  L.subContrast = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | لون النص | لون الخلفية الغالب: F1 | #FFFFFF | #1A1A2E'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var lf = relLum(p[1]), lb = relLum(p[2]);
      if (lf === null || lb === null) { invalid++; return; }
      var ratio = (Math.max(lf, lb) + 0.05) / (Math.min(lf, lb) + 0.05);
      rows.push({ name: p[0], fg: p[1], bg: p[2], ratio: ratio });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — F1 | #FFFFFF | #000000'] };
    var fail = rows.filter(function (r) { return r.ratio < 4.5; });
    var weak = rows.filter(function (r) { return r.ratio >= 4.5 && r.ratio < 7; });
    var score = clamp10(10 - fail.length * 2 - weak.length);
    var notes = ['مشاهد: ' + rows.length + ' — تباين فاشل تحت 4.5:1: ' + fail.length + ' — ضعيف 4.5–7: ' + weak.length];
    fail.slice(0, 5).forEach(function (r) { notes.push('🚨 ' + r.name + ': تباين ' + r2(r.ratio) + ':1 — الترجمة هتضيع في الخلفية، ضيف ظل/شريط غامق أو بدّل اللون'); });
    weak.slice(0, 3).forEach(function (r) { notes.push('⚠️ ' + r.name + ': تباين ' + r2(r.ratio) + ':1 — بيعدي بس بيجهد العين على موبايل في شمس'); });
    if (score >= 9) notes.push('✅ تباين الترجمة قوي — هتتقرأ على أي خلفية');
    notes.push('🔧 إصلاحات التباين اتنسخت');
    var planText = rows.map(function (r) {
      return r.name + ': ' + r2(r.ratio) + ':1' + (r.ratio < 4.5 ? ' — شريط خلفي شفاف غامق 60% أو نص ' + (relLum(r.bg) > 0.4 ? '#000000' : '#FFFFFF') : ' — تمام');
    }).join('\n');
    return { ok: true, score: score, scenes: rows.length, fail: fail.length, weak: weak.length, planText: planText, notes: notes };
  };

  // 505) إيقاع القطع: قطع متساوي تمامًا = إيقاع آلي ممل، وقطع تحت 0.4 ث = وميض
  L.cutRhythm = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل لقطة — اللقطة | مدتها بالثواني: F1 | 3.2'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var d = num(p[1]);
      if (d === null || d <= 0 || d > 120) { invalid++; return; }
      rows.push({ name: p[0], d: d });
    });
    if (rows.length < 3) return { ok: false, notes: ['محتاج 3 لقطات على الأقل عشان الإيقاع يتحسب'] };
    var total = rows.reduce(function (s, r) { return s + r.d; }, 0);
    var mean = total / rows.length;
    var variance = rows.reduce(function (s, r) { return s + Math.pow(r.d - mean, 2); }, 0) / rows.length;
    var cv = mean > 0 ? Math.sqrt(variance) / mean : 0;
    var flashes = rows.filter(function (r) { return r.d < 0.4; });
    var slow = rows.filter(function (r) { return r.d > 8; });
    var monotonous = cv < 0.15;
    var score = clamp10(10 - flashes.length * 2 - slow.length - (monotonous ? 2 : 0));
    var notes = ['لقطات: ' + rows.length + ' — المدة الكلية: ' + r1(total) + ' ث — متوسط اللقطة: ' + r2(mean) + ' ث — تنوع الإيقاع (CV): ' + r2(cv) + ' — وميض تحت 0.4 ث: ' + flashes.length + ' — بطيئة فوق 8 ث: ' + slow.length];
    flashes.slice(0, 4).forEach(function (r) { notes.push('🚨 ' + r.name + ': ' + r.d + ' ث — وميض أسرع من إدراك العين، هيبان غلطة مش قطع'); });
    if (monotonous) notes.push('🚨 كل اللقطات تقريبًا نفس الطول (CV ' + r2(cv) + ') — إيقاع آلي بيطفّش، نوّع: قصّر قبل الذروة وطوّل عليها');
    if (slow.length) notes.push('⚠️ ' + slow.length + ' لقطة فوق 8 ثوانٍ — في شورت دي مساحة موت إلا لو هي الذروة نفسها');
    if (score >= 9) notes.push('✅ إيقاع القطع متنوع — العين هتفضل صاحية');
    notes.push('🔧 إيقاع مقترح اتنسخ');
    var planText = rows.map(function (r) {
      var sug = r.d < 0.4 ? 0.8 : (r.d > 8 ? 6 : r.d);
      return r.name + ' | ' + r1(sug);
    }).join('\n');
    return { ok: true, score: score, shots: rows.length, total: r1(total), cv: r2(cv), flashes: flashes.length, slow: slow.length, monotonous: monotonous, planText: planText, notes: notes };
  };

  // 506) أنواع الحقول: حقل إيميل بنوع text بيفتح كيبورد غلط على الموبايل
  L.inputTypes = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على حقول الصفحة الحية'] };
    var wrong = 0, noAutocomplete = 0, bad = [];
    samples.forEach(function (s) {
      var hint = ((s.name || '') + ' ' + (s.label || '')).toLowerCase();
      var expect = null;
      if (/mail|بريد|ايميل|إيميل/.test(hint)) expect = 'email';
      else if (/tel|phone|موبايل|هاتف|رقم/.test(hint)) expect = 'tel';
      else if (/pass|كلمة السر|باسورد/.test(hint)) expect = 'password';
      else if (/search|بحث/.test(hint)) expect = 'search';
      var flags = [];
      if (expect && s.type !== expect) { wrong++; flags.push('نوعه ' + s.type + ' والمفروض ' + expect); }
      if (expect && !s.autocomplete) { noAutocomplete++; flags.push('بلا autocomplete'); }
      if (flags.length) bad.push(s.name + ': ' + flags.join('، '));
    });
    var score = clamp10(10 - wrong * 2 - noAutocomplete);
    var notes = ['حقول مفحوصة: ' + samples.length + ' — نوع غلط: ' + wrong + ' — بلا autocomplete: ' + noAutocomplete];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (wrong) notes.push('⚠️ النوع الغلط بيفتح كيبورد غلط على الموبايل (حروف بدل أرقام) وبيبطأ الإدخال');
    if (score >= 9) notes.push('✅ أنواع الحقول مظبوطة — الكيبورد الصح لكل حقل');
    return { ok: true, score: score, total: samples.length, wrong: wrong, noAutocomplete: noAutocomplete, notes: notes };
  };

  // 507) صيغ الألوان: #FFF وrgb(255,255,255) وhsl في نفس الملف = فوضى صيانة
  function parseColor(raw) {
    var s = String(raw || '').trim().toLowerCase();
    var m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
    if (m) {
      var h = m[1];
      if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
      return { hex: '#' + h.toUpperCase(), family: 'hex' };
    }
    m = s.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*[\d.]+)?\s*\)$/);
    if (m) {
      var rgb = [+m[1], +m[2], +m[3]];
      if (rgb.some(function (v) { return v > 255; })) return { invalid: true };
      return { hex: '#' + rgb.map(function (v) { return ('0' + v.toString(16)).slice(-2).toUpperCase(); }).join(''), family: 'rgb' };
    }
    m = s.match(/^hsla?\(\s*(\d{1,3})\s*,\s*(\d{1,3})%\s*,\s*(\d{1,3})%(?:\s*,\s*[\d.]+)?\s*\)$/);
    if (m) {
      var hDeg = +m[1], sat = +m[2] / 100, lig = +m[3] / 100;
      if (hDeg > 360 || sat > 1 || lig > 1) return { invalid: true };
      var c = (1 - Math.abs(2 * lig - 1)) * sat, x = c * (1 - Math.abs(((hDeg / 60) % 2) - 1)), mm = lig - c / 2;
      var trip = hDeg < 60 ? [c, x, 0] : hDeg < 120 ? [x, c, 0] : hDeg < 180 ? [0, c, x] : hDeg < 240 ? [0, x, c] : hDeg < 300 ? [x, 0, c] : [c, 0, x];
      return { hex: '#' + trip.map(function (v) { return ('0' + Math.round((v + mm) * 255).toString(16)).slice(-2).toUpperCase(); }).join(''), family: 'hsl' };
    }
    return { invalid: true };
  }
  L.colorFormats = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل لون — #FFD700 أو rgb(255,215,0) أو hsl(51,100%,50%)'] };
    var rows = [], invalid = 0, families = {};
    ls.forEach(function (ln) {
      var raw = ln.split('|')[0].trim();
      var p = parseColor(raw);
      if (p.invalid) { invalid++; return; }
      families[p.family] = true;
      rows.push({ raw: raw, hex: p.hex });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج لون مفهوم على الأقل — #FFD700'] };
    var seen = {}, dups = 0;
    rows.forEach(function (r) { if (seen[r.hex]) dups++; seen[r.hex] = true; });
    var mixed = Object.keys(families).length > 1;
    var score = clamp10(10 - invalid * 2 - (mixed ? 1 : 0) - dups);
    var notes = ['ألوان: ' + rows.length + ' — غير صالحة: ' + invalid + ' — مكررة بنفس القيمة: ' + dups + (mixed ? ' — صيغ مختلطة (' + Object.keys(families).join('/') + ')' : '')];
    if (invalid) notes.push('🚨 ' + invalid + ' لون غير صالح (زي rgb(300,0,0) أو #GGGGGG) — المتصفح هيتجاهله بصمت');
    if (dups) notes.push('⚠️ ' + dups + ' لون مكرر بصيغ مختلفة — وحّده في متغير واحد');
    if (mixed) notes.push('⚠️ صيغ مختلطة في نفس الملف — وحّدها hex للصيانة الأسهل');
    if (score >= 9) notes.push('✅ الألوان متسقة الصيغة — صيانة سهلة');
    notes.push('🔧 الألوان الموحدة hex اتنسخت');
    return { ok: true, score: score, count: rows.length, invalid: invalid, dups: dups, mixed: mixed, fixedText: rows.map(function (r) { return r.hex; }).join('\n'), notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta97panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 501–507'); h.style.flex = '1';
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

  tool('501) مدقق اتساق الأعداد (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nفيه خمسة (4) أسباب للنجاح'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق اتساق الأعداد'); var o = out(s);
    b.onclick = function () { var r = L.numberConsistency(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'النص المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('502) مخطط تأجيل سكربتات الطرف الثالث (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل سكربت — الاسم | KB | ms | حرج؟:\nتحليلات | 90 | 140 | لا\nدفع | 200 | 260 | نعم'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب خطة التأجيل'); var o = out(s);
    b.onclick = function () { var r = L.thirdParty(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التأجيل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('503) مدقق روابط الوسائط (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رابط وسائط:\nhttp://example.com/pic.png'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق روابط الوسائط'); var o = out(s);
    b.onclick = function () { var r = L.mediaUrls(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'الروابط المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('504) مدقق تباين الترجمة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | لون النص | الخلفية:\nF1 | #FFFFFF | #EEEEEE'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق تباين الترجمة'); var o = out(s);
    b.onclick = function () { var r = L.subContrast(t.value); scored(o, r); if (r.ok) copy(r.planText, 'إصلاحات التباين اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('505) مدقق إيقاع القطع (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل لقطة — اللقطة | الثواني:\nF1 | 3.2\nF2 | 3.1'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق إيقاع القطع'); var o = out(s);
    b.onclick = function () { var r = L.cutRhythm(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الإيقاع المقترح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('506) فحص أنواع حقول الإدخال على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص أنواع الحقول'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var inputs = document.querySelectorAll('input');
      for (var i = 0; i < inputs.length && samples.length < 200; i++) {
        var inp = inputs[i];
        if (wrap.contains(inp)) continue;
        var label = '';
        try {
          var lb = inp.id ? document.querySelector('label[for="' + inp.id + '"]') : null;
          label = (lb ? lb.textContent : '') + ' ' + (inp.getAttribute('aria-label') || '') + ' ' + (inp.placeholder || '');
        } catch (e) {}
        samples.push({
          name: 'input' + (inp.id ? '#' + inp.id : '') + (inp.name ? '[' + inp.name + ']' : ''),
          type: (inp.type || 'text').toLowerCase(),
          label: label,
          autocomplete: !!(inp.getAttribute('autocomplete') && inp.getAttribute('autocomplete') !== 'off')
        });
      }
      scored(o, L.inputTypes(samples));
    };
    s.appendChild(b);
  });

  tool('507) مدقق صيغ الألوان (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل لون:\n#FFD700\nrgb(255,215,0)\nhsl(51,100%,50%)'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق صيغ الألوان'); var o = out(s);
    b.onclick = function () { var r = L.colorFormats(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'الألوان الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta97drawerSec')) return;
    var sec = el('div'); sec.id = 'ta97drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 501–507');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta97drawerSec')) clearInterval(iv); }, 500);
})();
