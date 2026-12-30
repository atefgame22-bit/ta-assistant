// ta-pro141-v1 — 2026-12-30 Cairo: items 809-815
// 809 conditional audit (quality: مدقق الجمل الشرطية الناقصة),
// 810 gif video plan (speed: مخطط تحويل GIF إلى فيديو),
// 811 video object audit (browsing: مدقق بيانات الفيديو VideoObject),
// 812 wardrobe audit (production: مدقق استمرارية الملابس),
// 813 stereo balance audit (production: مدقق توازن الستيريو),
// 814 live broken image scan (interface: فحص الصور المكسورة حي),
// 815 youtube link audit (tools: مدقق روابط يوتيوب).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro141-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 809) الجمل الشرطية: شرط من غير جواب بيخلي الجملة معلّقة في الهوا
  L.conditionalAudit = function (text) {
    var src = String(text || '').replace(/[ً-ٰٟ]/g, '');
    var sentences = (src.match(/[^.؟!؛\n]+[.؟!؛]?/g) || []).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!sentences.length) return { ok: false, notes: ['الصق نص فيه جمل شرطية — المدقق بيدوّر على إذا ولو وإنْ وبيشوف جواب الشرط'] };
    var condSet = { 'إذا': 1, 'اذا': 1, 'لو': 1, 'إن': 1, 'ولو': 1, 'فإذا': 1, 'فاذا': 1, 'وإن': 1 };
    var faExclude = { 'فقط': 1, 'فعلا': 1, 'فجأة': 1, 'فوق': 1, 'في': 1, 'فإذا': 1, 'فاذا': 1 };
    var lamExclude = { 'لما': 1, 'لكن': 1, 'لدى': 1, 'ليس': 1, 'لقد': 1, 'لأن': 1, 'لذا': 1, 'لولا': 1, 'لعل': 1, 'لذلك': 1 };
    var resultSet = { 'سوف': 1, 'إذن': 1, 'اذن': 1, 'عندها': 1, 'عندئذ': 1, 'حينها': 1, 'لذلك': 1, 'يبقى': 1, 'هيبقى': 1 };
    function isAnswer(w) {
      if (resultSet[w]) return true;
      if (/^ف[؀-ۿ]{2,}$/.test(w) && !faExclude[w]) return true;
      if (/^ل[؀-ۿ]{3,}$/.test(w) && w.slice(0, 2) !== 'لل' && !lamExclude[w]) return true;
      if (/^ه[؀-ۿ]{3,}$/.test(w) && w !== 'هناك') return true;
      return false;
    }
    var conditionals = 0, missingList = [];
    sentences.forEach(function (sent) {
      var words = sent.match(/[؀-ۿ]+/g) || [];
      var condIdx = -1;
      for (var i = 0; i < words.length; i++) { if (condSet[words[i]]) { condIdx = i; break; } }
      if (condIdx < 0) return;
      conditionals++;
      var answered = false;
      for (var j = condIdx + 1; j < words.length; j++) { if (isAnswer(words[j])) { answered = true; break; } }
      if (!answered) missingList.push(sent);
    });
    if (!conditionals) return { ok: false, notes: ['مفيش جمل شرطية في النص — المدقق محتاج إذا أو لو أو إنْ على الأقل'] };
    var missing = missingList.length;
    var ratio = missing / conditionals;
    var missingPct = r1(ratio * 100);
    var penalty = missing === 0 ? 0 : ratio >= 0.75 ? 8 : ratio >= 0.5 ? 6 : ratio >= 1 / 3 ? 4 : 2;
    var score = clamp10(10 - penalty);
    var notes = ['جمل: ' + sentences.length + ' — شرطية: ' + conditionals + ' — ناقصة الجواب: ' + missing + ' (' + missingPct + '%)'];
    missingList.slice(0, 4).forEach(function (sent) { notes.push('🚨 شرط بلا جواب: «' + sent + '» — كمّلها بجواب يبدأ بـ فـ أو لـ'); });
    if (score >= 9) notes.push('✅ كل الجمل الشرطية ليها جواب');
    notes.push('🔧 الجمل الناقصة اتنسخت');
    var planText = missingList.length ? missingList.map(function (sent) { return '«' + sent + '» ← ضيف جواب الشرط (فـ… أو لـ…)'; }).join('\n') : 'كل الجمل الشرطية ليها جواب';
    return { ok: true, score: score, sentences: sentences.length, conditionals: conditionals, missing: missing, missingPct: missingPct, planText: planText, notes: notes };
  };

  // 810) تحويل GIF لفيديو: الـ GIF أتقل بكتير من mp4 لنفس الحركة
  L.gifVideoPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل ملف — الملف | حجم MB | مدة ث: hero.gif | 8 | 4'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var size = num(p[1]), dur = num(p[2]);
      if (size === null || dur === null || size <= 0 || dur <= 0) return;
      rows.push({ name: p[0], size: size, dur: dur });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج ملف مفهوم على الأقل — hero.gif | 8 | 4'] };
    var totalGif = 0, totalDur = 0, heavyList = [];
    rows.forEach(function (rw) {
      totalGif += rw.size; totalDur += rw.dur;
      if (rw.size > 5) heavyList.push(rw);
    });
    var heavy = heavyList.length;
    var totalMp4 = totalGif * 0.15, totalWebm = totalGif * 0.10;
    var savingMp4 = totalGif - totalMp4, savingWebm = totalGif - totalWebm;
    var score = clamp10(10 - Math.min(heavy * 2, 6));
    var notes = ['ملفات GIF: ' + rows.length + ' — الحجم الكلي: ' + r1(totalGif) + ' MB — المدة الكلية: ' + r1(totalDur) + ' ث — تقيلة فوق 5MB: ' + heavy];
    notes.push('بعد التحويل: mp4 ≈ ' + r1(totalMp4) + ' MB (توفير ' + r1(savingMp4) + ' MB، 85%) — webm ≈ ' + r1(totalWebm) + ' MB (توفير ' + r1(savingWebm) + ' MB، 90%)');
    heavyList.slice(0, 4).forEach(function (rw) { notes.push('🚨 «' + rw.name + '» حجمه ' + r1(rw.size) + ' MB — فوق 5MB، التحويل لفيديو شديد الأهمية'); });
    if (score >= 9) notes.push('✅ أحجام الـ GIF خفيفة — التحويل مكسب إضافي مش إنقاذ');
    notes.push('🔧 خطة التحويل اتنسخت');
    var planLines = rows.map(function (rw) {
      return rw.name + ': GIF ' + r1(rw.size) + ' MB ← mp4 ≈ ' + r1(rw.size * 0.15) + ' MB (توفير ' + r1(rw.size * 0.85) + ' MB، 85%) / webm ≈ ' + r1(rw.size * 0.10) + ' MB (توفير ' + r1(rw.size * 0.90) + ' MB، 90%)';
    });
    return { ok: true, score: score, files: rows.length, heavy: heavy, totalGif: r1(totalGif), totalMp4: r1(totalMp4), totalWebm: r1(totalWebm), savingMp4: r1(savingMp4), savingWebm: r1(savingWebm), savingPct: 85, planText: planLines.join('\n'), notes: notes };
  };

  // 811) بيانات الفيديو: VideoObject ناقص بيخفي الفيديو من نتائج البحث الغنية
  L.videoObjectAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق JSON أو JSON-LD بتاع VideoObject — المدقق بيشوف name وdescription وthumbnailUrl وuploadDate وduration'] };
    var obj = null;
    try { obj = JSON.parse(src); } catch (e) {
      var a = src.indexOf('{'), b = src.lastIndexOf('}');
      if (a >= 0 && b > a) { try { obj = JSON.parse(src.slice(a, b + 1)); } catch (e2) { obj = null; } }
    }
    if (!obj || typeof obj !== 'object') return { ok: false, notes: ['الـ JSON مش مفهوم — الصق كائن VideoObject سليم'] };
    if (Array.isArray(obj)) {
      var picked = null;
      obj.forEach(function (it) { if (!picked && it && it['@type'] === 'VideoObject') picked = it; });
      obj = picked || obj[0];
    }
    if (obj && Array.isArray(obj['@graph'])) {
      var g = null;
      obj['@graph'].forEach(function (it) { if (!g && it && it['@type'] === 'VideoObject') g = it; });
      if (g) obj = g;
    }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, notes: ['الـ JSON مش مفهوم — الصق كائن VideoObject سليم'] };
    function strVal(v) { return typeof v === 'string' && v.trim() ? v.trim() : ''; }
    var thumbRaw = Array.isArray(obj.thumbnailUrl) ? obj.thumbnailUrl[0] : obj.thumbnailUrl;
    var thumb = strVal(thumbRaw);
    var upload = strVal(obj.uploadDate);
    var duration = strVal(obj.duration);
    var uploadOk = false;
    var um = upload.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ]\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:?\d{2})?)?$/);
    if (um) {
      var mo = parseInt(um[2], 10), dy = parseInt(um[3], 10);
      uploadOk = mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31;
    }
    var durationOk = /^PT(?:\d+H)?(?:\d+M)?(?:\d+(?:\.\d+)?S)?$/.test(duration) && /\d/.test(duration);
    var checks = [
      { field: 'name', ok: !!strVal(obj.name), hint: 'اسم الفيديو ناقص' },
      { field: 'description', ok: !!strVal(obj.description), hint: 'وصف الفيديو ناقص' },
      { field: 'thumbnailUrl', ok: /^https?:\/\/\S+$/.test(thumb), hint: 'رابط الصورة المصغرة ناقص أو مش رابط' },
      { field: 'uploadDate', ok: uploadOk, hint: 'تاريخ الرفع ناقص أو مش بصيغة ISO (2026-01-01)' },
      { field: 'duration', ok: durationOk, hint: 'المدة ناقصة أو مش ISO8601 بصيغة PT.. (PT1M30S)' }
    ];
    var missing = checks.filter(function (c) { return !c.ok; }).map(function (c) { return c.field; });
    var typeOk = obj['@type'] === 'VideoObject';
    var issues = missing.length + (typeOk ? 0 : 1);
    var score = clamp10(10 - Math.min(issues * 2, 10));
    var notes = ['حقول سليمة: ' + (5 - missing.length) + '/5 — ناقص أو غلط: ' + (missing.length ? missing.join('، ') : 'مفيش') + ' — النوع: ' + (typeOk ? 'VideoObject' : 'مش VideoObject')];
    if (!typeOk) notes.push('🚨 ‎@type مش VideoObject — محرك البحث مش هيعاملها بيانات فيديو');
    checks.forEach(function (c) { if (!c.ok) notes.push('🚨 ' + c.field + ': ' + c.hint); });
    if (score >= 9) notes.push('✅ بيانات الفيديو كاملة — جاهزة لنتائج البحث الغنية');
    notes.push('🔧 الهيكل المصحح اتنسخ');
    var fixed = {
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: strVal(obj.name) || 'عنوان الفيديو',
      description: strVal(obj.description) || 'وصف الفيديو',
      thumbnailUrl: /^https?:\/\/\S+$/.test(thumb) ? thumb : 'https://example.com/thumbnail.jpg',
      uploadDate: uploadOk ? upload : '2026-01-01',
      duration: durationOk ? duration : 'PT1M30S'
    };
    return { ok: true, score: score, present: 5 - missing.length, missing: missing, issues: issues, planText: JSON.stringify(fixed, null, 2), notes: notes };
  };

  // 812) استمرارية الملابس: نفس الشخصية في نفس المكان بلبس مختلف كسر استمرارية
  L.wardrobeAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل ظهور — الشخصية | المكان | الملابس: أحمد | السوق | قميص أزرق'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0] || !p[1] || !p[2]) return;
      rows.push({ who: p[0], place: p[1], clothes: p.slice(2).join('|').replace(/\s+/g, ' ') });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج ظهور مفهوم على الأقل — أحمد | السوق | قميص أزرق'] };
    var groups = {}, order = [], chars = {};
    rows.forEach(function (rw) {
      chars[rw.who] = true;
      var key = rw.who + '\u0001' + rw.place;
      if (!groups[key]) { groups[key] = { who: rw.who, place: rw.place, outfits: [] }; order.push(key); }
      if (groups[key].outfits.indexOf(rw.clothes) < 0) groups[key].outfits.push(rw.clothes);
    });
    var breaks = 0, breakList = [];
    order.forEach(function (key) {
      var g = groups[key];
      if (g.outfits.length > 1) {
        breaks += g.outfits.length - 1;
        for (var i = 1; i < g.outfits.length; i++) breakList.push({ who: g.who, place: g.place, first: g.outfits[0], other: g.outfits[i] });
      }
    });
    var score = clamp10(10 - Math.min(breaks * 3, 9));
    var notes = ['ظهور: ' + rows.length + ' — شخصيات: ' + Object.keys(chars).length + ' — كسور استمرارية: ' + breaks];
    breakList.slice(0, 4).forEach(function (bk) { notes.push('🚨 «' + bk.who + '» في «' + bk.place + '» لبس «' + bk.other + '» بعد «' + bk.first + '» — نفس المكان بلبس مختلف'); });
    if (score >= 9) notes.push('✅ الملابس مستمرة — تغيير اللبس مع تغيير المكان بس');
    notes.push('🔧 الإصلاحات اتنسخت');
    var planText = breakList.length ? breakList.map(function (bk) { return bk.who + ' في ' + bk.place + ': وحّد الملابس على «' + bk.first + '» بدل «' + bk.other + '»'; }).join('\n') : 'الملابس مستمرة — مفيش كسر استمرارية';
    return { ok: true, score: score, rows: rows.length, characters: Object.keys(chars).length, breaks: breaks, planText: planText, notes: notes };
  };

  // 813) توازن الستيريو: قناة أعلى من التانية بتميّل الصوت لجهة واحدة
  L.stereoBalanceAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مقطع — المقطع | يسار dB | يمين dB: الافتتاحية | -12 | -13'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var left = num(p[1]), right = num(p[2]);
      if (left === null || right === null) return;
      rows.push({ name: p[0], left: left, right: right, diff: r1(Math.abs(left - right)) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مقطع مفهوم على الأقل — الافتتاحية | -12 | -13'] };
    var tiltedList = rows.filter(function (rw) { return rw.diff > 3 && rw.diff <= 6; });
    var severeList = rows.filter(function (rw) { return rw.diff > 6; });
    var maxDiff = 0;
    rows.forEach(function (rw) { if (rw.diff > maxDiff) maxDiff = rw.diff; });
    var score = clamp10(10 - Math.min(tiltedList.length * 2 + severeList.length * 4, 8));
    var notes = ['مقاطع: ' + rows.length + ' — مائلة (فوق 3dB): ' + tiltedList.length + ' — شديدة الميل (فوق 6dB): ' + severeList.length + ' — أكبر فرق: ' + r1(maxDiff) + ' dB'];
    severeList.slice(0, 3).forEach(function (rw) { notes.push('🚨 «' + rw.name + '» فرق ' + rw.diff + ' dB بين القناتين — ميل شديد فوق 6dB'); });
    tiltedList.slice(0, 3).forEach(function (rw) { notes.push('⚠️ «' + rw.name + '» فرق ' + rw.diff + ' dB بين القناتين — ميل فوق 3dB'); });
    if (score >= 9) notes.push('✅ الستيريو متوازن — القناتين قريبين من بعض');
    notes.push('🔧 المستويات المصححة اتنسخت');
    var bad = severeList.concat(tiltedList);
    var planText = bad.length ? bad.map(function (rw) {
      var avg = r1((rw.left + rw.right) / 2);
      return rw.name + ': يسار ' + avg + ' dB / يمين ' + avg + ' dB (متوسط القناتين، من ' + r1(rw.left) + '/' + r1(rw.right) + ' وفرق ' + rw.diff + ' dB)';
    }).join('\n') : 'الستيريو متوازن — مفيش تصحيح مطلوب';
    return { ok: true, score: score, segments: rows.length, tilted: tiltedList.length, severe: severeList.length, maxDiff: r1(maxDiff), planText: planText, notes: notes };
  };

  // 814) الصور المكسورة: صورة كملت تحميل وعرضها صفر يعني رابطها ميت
  L.liveBrokenImageScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على صور الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش صور في الصفحة دي'] };
    var broken = samples.filter(function (s) { return !!(s && s.complete) && Number(s.naturalWidth) === 0; });
    var pending = samples.filter(function (s) { return !(s && s.complete); }).length;
    var issues = broken.length;
    var score = clamp10(10 - Math.min(issues * 2, 6));
    var problems = broken.map(function (s) { return s.id + ': صورة مكسورة (' + String(s.src || 'بدون مصدر') + ') — صلّح الرابط أو شيل الصورة'; });
    var notes = ['صور: ' + samples.length + ' — مكسورة: ' + issues + ' — لسه بتحمّل: ' + pending];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ كل الصور سليمة');
    notes.push('🔧 قائمة الإصلاح اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'كل الصور سليمة';
    return { ok: true, score: score, total: samples.length, broken: issues, pending: pending, planText: planText, notes: notes };
  };

  // 815) روابط يوتيوب: معرف غلط الطول أو http بيكسر الرابط أو بيضعفه
  L.youtubeLinkAudit = function (text) {
    var src = String(text || '');
    var re = /(https?:\/\/)?((?:www\.|m\.)?youtube\.com|youtu\.be)([^\s"'<>]*)/gi;
    var found = [], m;
    while ((m = re.exec(src)) !== null) {
      found.push({ raw: m[0].replace(/[).,،؛]+$/, ''), scheme: m[1] || '', host: m[2].toLowerCase(), rest: (m[3] || '').replace(/[).,،؛]+$/, '') });
    }
    if (!found.length) return { ok: false, notes: ['الصق روابط يوتيوب — المدقق بيدوّر على youtube.com وyoutu.be'] };
    var penalty = 0, issues = 0, valid = 0;
    var notesDetail = [], planLines = [];
    found.forEach(function (f) {
      var id = '';
      if (f.host === 'youtu.be') {
        var ym = f.rest.match(/^\/([A-Za-z0-9_-]+)/);
        id = ym ? ym[1] : '';
      } else {
        var pm = f.rest.match(/^\/(?:shorts|live|embed|v)\/([A-Za-z0-9_-]+)/);
        if (pm) id = pm[1];
        else {
          var vm = f.rest.match(/[?&]v=([A-Za-z0-9_-]+)/);
          id = vm ? vm[1] : '';
        }
      }
      if (/^http:\/\//i.test(f.scheme)) { penalty += 2; issues++; notesDetail.push('🚨 رابط http بدل https: ' + f.raw + ' — حوّله https'); }
      else if (!f.scheme) { penalty += 1; issues++; notesDetail.push('⚠️ رابط من غير https: ' + f.raw + ' — ضيف https:// في أوله'); }
      if (id.length === 11) {
        valid++;
        planLines.push('https://www.youtube.com/watch?v=' + id);
      } else {
        penalty += 3; issues++;
        notesDetail.push('🚨 معرف فيديو غلط (' + id.length + ' حرف): ' + f.raw + ' — المعرف لازم 11 حرف');
        planLines.push('رابط غير صالح: ' + f.raw + ' — المعرف لازم 11 حرف');
      }
    });
    var score = clamp10(10 - Math.min(penalty, 8));
    var notes = ['روابط يوتيوب: ' + found.length + ' — سليمة: ' + valid + ' — مشاكل: ' + issues + ' — خصم كلي: ' + penalty];
    notesDetail.slice(0, 6).forEach(function (n) { notes.push(n); });
    if (score >= 9) notes.push('✅ روابط يوتيوب سليمة وموحدة');
    notes.push('🔧 الروابط الموحدة اتنسخت');
    return { ok: true, score: score, links: found.length, valid: valid, issues: issues, penalty: penalty, planText: planLines.join('\n'), notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta141panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 809–815'); h.style.flex = '1';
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

  tool('809) مدقق الجمل الشرطية الناقصة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nإذا درست بجد فسوف تنجح. لو جاء أخوك مبكرًا.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الشرطية'); var o = out(s);
    b.onclick = function () { var r = L.conditionalAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الجمل الناقصة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('810) مخطط تحويل GIF إلى فيديو (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ملف — الملف | حجم MB | مدة ث:\nhero.gif | 8 | 4\nbanner.gif | 2 | 3'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط التحويل'); var o = out(s);
    b.onclick = function () { var r = L.gifVideoPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التحويل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('811) مدقق بيانات الفيديو VideoObject (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق JSON-LD:\n{"@type":"VideoObject","name":"...","description":"...","thumbnailUrl":"https://...","uploadDate":"2026-01-01","duration":"PT1M30S"}'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق بيانات الفيديو'); var o = out(s);
    b.onclick = function () { var r = L.videoObjectAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الهيكل المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('812) مدقق استمرارية الملابس (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ظهور — الشخصية | المكان | الملابس:\nأحمد | السوق | قميص أزرق\nأحمد | البيت | جلابية'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الملابس'); var o = out(s);
    b.onclick = function () { var r = L.wardrobeAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الإصلاحات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('813) مدقق توازن الستيريو (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مقطع — المقطع | يسار dB | يمين dB:\nالافتتاحية | -12 | -13'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الستيريو'); var o = out(s);
    b.onclick = function () { var r = L.stereoBalanceAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المستويات المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('814) فحص الصور المكسورة على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الصور'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta141drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var imgs = document.images;
      for (var i = 0; i < imgs.length && samples.length < 60; i++) {
        var im = imgs[i];
        if (skip(im)) continue;
        samples.push({ id: im.id || ('img-' + (i + 1)), src: im.currentSrc || im.src || (im.getAttribute && im.getAttribute('src')) || '', complete: !!im.complete, naturalWidth: im.naturalWidth || 0 });
      }
      var r = L.liveBrokenImageScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة الإصلاح اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('815) مدقق روابط يوتيوب (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق روابط يوتيوب:\nhttps://www.youtube.com/watch?v=dQw4w9WgXcQ'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق يوتيوب'); var o = out(s);
    b.onclick = function () { var r = L.youtubeLinkAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الروابط الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta141drawerSec')) return;
    var sec = el('div'); sec.id = 'ta141drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 809–815');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta141drawerSec')) clearInterval(iv); }, 500);
})();
