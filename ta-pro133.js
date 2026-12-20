// ta-pro133-v1 — hourly 2026-12-20 Cairo: items 753-759
// 753 paragraph echo audit (quality: مدقق التكرار الدلالي للفقرات),
// 754 hero video plan (speed: مخطط تأجيل فيديو الخلفية),
// 755 FAQ schema audit (browsing: مدقق بنية أسئلة FAQ),
// 756 shot scale emotion audit (production: مدقق قرب الكاميرا من الحدث),
// 757 music level jump audit (production: مدقق قفزات مستوى الموسيقى),
// 758 live line height scan (interface: فحص تباعد الأسطر حي),
// 759 DMS coordinate audit (tools: مدقق إحداثيات DMS).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro133-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 753) صدى الفقرات: فقرة بتكرر اللي قبلها بكلمات تانية بتزهق القارئ وبتخفي الجديد
  L.paragraphEchoAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق النص — المدقق بيقيس التكرار الدلالي بين الفقرات'] };
    var paragraphs;
    if (/\n\s*\n/.test(src)) {
      paragraphs = src.split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
    } else {
      paragraphs = lines(src);
    }
    if (paragraphs.length < 2) return { ok: false, notes: ['محتاج فقرتين على الأقل عشان يقيس الصدى بينهم'] };
    var stop = { 'في': 1, 'من': 1, 'إلى': 1, 'على': 1, 'أن': 1, 'ما': 1, 'لا': 1, 'هو': 1, 'هي': 1, 'كان': 1, 'هذا': 1, 'هذه': 1, 'مع': 1, 'عن': 1, 'بعد': 1, 'قبل': 1, 'عند': 1, 'لدى': 1, 'بين': 1, 'غير': 1, 'كل': 1, 'أي': 1 };
    function contentWords(p) {
      var set = {};
      digits(p).toLowerCase().split(/\s+/).forEach(function (w) {
        var clean = w.replace(/[^\p{L}\p{N}]/gu, '');
        if (clean && !stop[clean]) set[clean] = true;
      });
      return set;
    }
    var sets = paragraphs.map(contentWords);
    var echoes = 0, severe = 0, maxSim = 0, pairs = [];
    for (var i = 0; i < sets.length; i++) {
      for (var j = i + 1; j < sets.length; j++) {
        var inter = 0, union = 0, seen = {};
        Object.keys(sets[i]).forEach(function (w) { seen[w] = true; });
        Object.keys(sets[j]).forEach(function (w) { seen[w] = true; });
        Object.keys(seen).forEach(function (w) { union++; if (sets[i][w] && sets[j][w]) inter++; });
        var sim = union ? inter / union : 0;
        if (sim > maxSim) maxSim = sim;
        if (sim >= 0.5) {
          echoes++;
          if (sim >= 0.7) severe++;
          pairs.push({ a: i + 1, b: j + 1, pct: Math.round(sim * 100) });
        }
      }
    }
    var score = clamp10(10 - Math.min(echoes * 2, 6) - Math.min(severe * 2, 4));
    var notes = ['فقرات: ' + paragraphs.length + ' — أزواج صدى (تشابه ≥50%): ' + echoes + ' — صدى شديد (≥70%): ' + severe + ' — أعلى تشابه: ' + Math.round(maxSim * 100) + '%'];
    pairs.slice(0, 3).forEach(function (pr) {
      notes.push((pr.pct >= 70 ? '🚨 صدى شديد' : '⚠️ صدى') + ': فقرة ' + pr.a + ' ≈ فقرة ' + pr.b + ' (' + pr.pct + '%) — نفس الكلام بيتعاد');
    });
    if (score >= 9) notes.push('✅ مفيش صدى — كل فقرة بتضيف جديد');
    notes.push('🔧 أزواج الصدى اتنسخت');
    var planText = pairs.length ? pairs.map(function (pr) { return 'فقرة ' + pr.a + ' ≈ فقرة ' + pr.b + ' (' + pr.pct + '%) — ادمج أو احذف واحدة'; }).join('\n') : 'لا صدى — كل فقرة بتضيف جديد';
    return { ok: true, score: score, paragraphs: paragraphs.length, echoes: echoes, severe: severe, maxSim: Math.round(maxSim * 100), planText: planText, notes: notes };
  };

  // 754) فيديو الخلفية: فيديو تقيل بيشتغل لوحده من غير بوستر بيحرق بيانات الزائر قبل ما يشوف حاجة
  L.heroVideoPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل فيديو — الملف | الحجم MB | تشغيل تلقائي؟ | بوستر؟: hero.mp4 | 8 | أيوه | لا'] };
    var videos = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) return;
      var size = num(p[1]);
      if (size === null || size < 0) return;
      var auto = /أيوه|ايوه|نعم|yes|true/i.test(p[2]);
      var poster = /أيوه|ايوه|نعم|yes|true/i.test(p[3]);
      var saving = !auto ? 0 : poster ? size * 0.5 : size * 0.8;
      videos.push({ name: p[0], size: size, auto: auto, poster: poster, saving: saving });
    });
    if (!videos.length) return { ok: false, notes: ['محتاج فيديو مفهوم على الأقل — hero.mp4 | 8 | أيوه | لا'] };
    var bloated = videos.filter(function (v) { return v.size > 5 && v.auto; });
    var noPosterAuto = videos.filter(function (v) { return v.auto && !v.poster; });
    var totalSaving = videos.reduce(function (a, v) { return a + v.saving; }, 0);
    var score = clamp10(10 - Math.min(bloated.length * 2, 6) - Math.min(noPosterAuto.length * 2, 4));
    var notes = ['فيديوهات: ' + videos.length + ' — منتفخة (فوق 5 MB وتلقائية): ' + bloated.length + ' — تلقائية بلا بوستر: ' + noPosterAuto.length + ' — توفير التأجيل: ' + r1(totalSaving) + ' MB'];
    bloated.slice(0, 3).forEach(function (v) { notes.push('🚨 فيديو «' + v.name + '» حجمه ' + r1(v.size) + ' MB وبيشتغل لوحده — بيحرق البيانات قبل أي تفاعل'); });
    noPosterAuto.slice(0, 3).forEach(function (v) { if (bloated.indexOf(v) < 0) notes.push('⚠️ فيديو «' + v.name + '» تلقائي بلا بوستر — شاشة سودا لحد ما يتحمل'); });
    if (score >= 9) notes.push('✅ فيديوهات الخلفية خفيفة — مفيش تحميل على الفاضي');
    notes.push('🔧 خطة التأجيل اتنسخت');
    var planText = videos.map(function (v) { return v.name + ': بوستر + preload=none — توفير ' + r1(v.saving) + ' MB'; }).join('\n');
    return { ok: true, score: score, videos: videos.length, bloated: bloated.length, noPosterAuto: noPosterAuto.length, totalSaving: r1(totalSaving), planText: planText, notes: notes };
  };

  // 755) بنية FAQ: سؤال بلا إجابة أو مكرر بيضيّع فرصة الظهور في نتائج البحث
  L.faqSchemaAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق JSON FAQPage أو سطور س:/ج: — المدقق بيقيس بنية الأسئلة'] };
    var qas = [];
    function pushQA(q, a) { qas.push({ q: String(q || '').trim(), a: String(a || '').trim() }); }
    var parsed = null;
    if (/^[\[{]/.test(src)) { try { parsed = JSON.parse(src); } catch (e) { parsed = null; } }
    if (parsed) {
      var items = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.mainEntity) ? parsed.mainEntity : []);
      items.forEach(function (it) {
        if (!it || typeof it !== 'object') return;
        var q = it.name || it.question || it.q || '';
        var a = '';
        if (it.acceptedAnswer && typeof it.acceptedAnswer === 'object') a = it.acceptedAnswer.text || '';
        else a = it.answer || it.a || it.text || '';
        if (q) pushQA(q, a);
      });
    }
    if (!qas.length) {
      var current = null;
      lines(src).forEach(function (ln) {
        var qm = ln.match(/^(?:س|سؤال|Q)\s*[:：]\s*(.*)$/i);
        var am = ln.match(/^(?:ج|إجابة|جواب|A)\s*[:：]\s*(.*)$/i);
        if (qm) { current = { q: qm[1].trim(), a: '' }; qas.push(current); }
        else if (am && current) { current.a = (current.a ? current.a + ' ' : '') + am[1].trim(); }
      });
    }
    if (!qas.length) return { ok: false, notes: ['مفيش أسئلة مفهومة — JSON FAQPage أو سطور س:/ج:'] };
    var unanswered = qas.filter(function (x) { return !x.a; });
    var long = qas.filter(function (x) { return x.a.length > 300; });
    var seen = {}, dupes = 0;
    qas.forEach(function (x) {
      var key = x.q.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
      if (seen[key]) dupes++;
      seen[key] = true;
    });
    var score = clamp10(10 - Math.min(unanswered.length * 3, 6) - (qas.length < 2 ? 3 : 0) - Math.min(long.length, 2) - Math.min(dupes, 2));
    var notes = ['أسئلة: ' + qas.length + ' — بلا إجابة: ' + unanswered.length + ' — إجابات فوق 300 حرف: ' + long.length + ' — أسئلة مكررة: ' + dupes];
    unanswered.slice(0, 3).forEach(function (x) { notes.push('🚨 سؤال بلا إجابة: «' + x.q.slice(0, 60) + '» — سؤال فاضي بيكسر البنية'); });
    if (qas.length < 2) notes.push('⚠️ سؤال واحد بس — بنية FAQ محتاجة سؤالين على الأقل');
    long.slice(0, 3).forEach(function (x) { notes.push('⚠️ إجابة فوق 300 حرف على «' + x.q.slice(0, 40) + '» — اختصرها للنتيجة'); });
    if (dupes) notes.push('⚠️ أسئلة مكررة (' + dupes + ') — ادمجها في سؤال واحد');
    if (score >= 9) notes.push('✅ بنية FAQ سليمة — كل سؤال له إجابة');
    notes.push('🔧 JSON FAQPage السليم اتنسخ');
    var answered = qas.filter(function (x) { return x.a; });
    var planText = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: answered.map(function (x) { return { '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } }; })
    }, null, 2);
    return { ok: true, score: score, questions: qas.length, unanswered: unanswered.length, long: long.length, dupes: dupes, planText: planText, notes: notes };
  };

  // 756) قرب الكاميرا: ذروة عاطفة بلقطة واسعة المشاهد ما بيحسش بيها، وقرب بلا عاطفة تضييع
  L.shotScaleEmotionAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | حجم اللقطة (قريبة/متوسطة/واسعة) | شدة العاطفة 1-10: مشهد 1 | واسعة | 9'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var scale = /قريب|close/i.test(p[1]) ? 'close' : /واسع|wide/i.test(p[1]) ? 'wide' : /متوسط|medium/i.test(p[1]) ? 'medium' : null;
      var emo = num(p[2]);
      if (!scale || emo === null) return;
      scenes.push({ name: p[0], scale: scale, emo: emo });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — مشهد 1 | واسعة | 9'] };
    var far = scenes.filter(function (s) { return s.emo >= 8 && s.scale === 'wide'; });
    var severeFar = far.filter(function (s) { return s.emo >= 10; });
    var pointlessClose = scenes.filter(function (s) { return s.scale === 'close' && s.emo <= 2; });
    var score = clamp10(10 - Math.min(far.length * 2, 6) - Math.min(severeFar.length * 2, 4) - Math.min(pointlessClose.length, 2));
    var notes = ['مشاهد: ' + scenes.length + ' — ذروات بعيدة (عاطفة ≥8 بلقطة واسعة): ' + far.length + ' — شديدة (10): ' + severeFar.length + ' — قرب بلا سبب: ' + pointlessClose.length];
    far.slice(0, 3).forEach(function (s) { notes.push((s.emo >= 10 ? '🚨 ذروة قصوى بعيدة' : '🚨 ذروة بعيدة') + ': «' + s.name + '» عاطفة ' + s.emo + ' بلقطة واسعة — المشاهد ما بيحسش بالحدث'); });
    pointlessClose.slice(0, 3).forEach(function (s) { notes.push('⚠️ قرب بلا سبب: «' + s.name + '» لقطة قريبة وعاطفة ' + s.emo + ' — القرب هنا بيضيّع أثره'); });
    if (score >= 9) notes.push('✅ قرب الكاميرا مضبوط — الذروات قريبة');
    notes.push('🔧 خطة التقريب اتنسخت');
    var planText = far.length ? far.map(function (s) { return 'قرّب الكاميرا في ' + s.name + ' — ذروة عاطفة بلقطة واسعة بتضيع'; }).join('\n') : 'قرب الكاميرا مضبوط — مفيش تقريب مطلوب';
    return { ok: true, score: score, scenes: scenes.length, far: far.length, severeFar: severeFar.length, pointlessClose: pointlessClose.length, planText: planText, notes: notes };
  };

  // 757) قفزات الموسيقى: مستوى بيقفز بين المشاهد بيخض المشاهد وبيكسر الإحساس
  L.musicLevelJumpAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | مستوى الموسيقى dB: مشهد 1 | -18'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var db = num(p[1]);
      if (db === null) return;
      scenes.push({ name: p[0], db: db });
    });
    if (scenes.length < 2) return { ok: false, notes: ['محتاج مشهدين على الأقل عشان يقيس القفزة بينهم'] };
    var jumps = 0, severe = 0, maxJump = 0, jumpList = [];
    for (var i = 1; i < scenes.length; i++) {
      var diff = Math.abs(scenes[i].db - scenes[i - 1].db);
      if (diff > maxJump) maxJump = diff;
      if (diff > 6) { jumps++; if (diff > 10) severe++; jumpList.push({ from: scenes[i - 1].name, to: scenes[i].name, diff: r1(diff) }); }
    }
    var score = clamp10(10 - Math.min(jumps * 2, 6) - Math.min(severe * 2, 4));
    var notes = ['مشاهد: ' + scenes.length + ' — قفزات فوق 6 dB: ' + jumps + ' — شديدة فوق 10: ' + severe + ' — أكبر قفزة: ' + r1(maxJump) + ' dB'];
    jumpList.slice(0, 3).forEach(function (j) { notes.push((j.diff > 10 ? '🚨 قفزة شديدة' : '⚠️ قفزة') + ': من «' + j.from + '» لـ«' + j.to + '» فرق ' + j.diff + ' dB — المشاهد بيتحسس من الصوت'); });
    if (score >= 9) notes.push('✅ مستويات الموسيقى ناعمة — مفيش قفزات');
    notes.push('🔧 المستويات المنعّمة اتنسخت');
    var smoothed = [scenes[0].db];
    for (var k = 1; k < scenes.length; k++) {
      var step = scenes[k].db - smoothed[k - 1];
      if (step > 3) step = 3;
      if (step < -3) step = -3;
      smoothed.push(smoothed[k - 1] + step);
    }
    var planText = scenes.map(function (s, idx) { return s.name + ': ' + r1(smoothed[idx]) + ' dB'; }).join('\n');
    return { ok: true, score: score, scenes: scenes.length, jumps: jumps, severe: severe, maxJump: r1(maxJump), planText: planText, notes: notes };
  };

  // 758) تباعد الأسطر: سطر لازق في اللي تحته بيوجع العين، وتباعد مفرط بيقطّع القراءة
  L.liveLineHeightScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على عناصر الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش عناصر نصية في الصفحة دي'] };
    var valid = samples.filter(function (s) { return s && typeof s.lineHeightPx === 'number' && typeof s.fontSizePx === 'number' && s.fontSizePx > 0 && s.lineHeightPx >= 0; });
    if (!valid.length) return { ok: false, notes: ['مفيش عناصر بأحجام خط مقروءة'] };
    var tight = [], severe = [], loose = [];
    valid.forEach(function (s) {
      var ratio = s.lineHeightPx / s.fontSizePx;
      if (ratio < 1.4) { tight.push(s); if (ratio < 1.2) severe.push(s); }
      else if (ratio > 2.2) loose.push(s);
    });
    var score = clamp10(10 - Math.min(tight.length * 2, 6) - Math.min(severe.length * 2, 4) - Math.min(loose.length, 2));
    var notes = ['عناصر نصية: ' + valid.length + ' — ضيّقة (تحت 1.4): ' + tight.length + ' — شديدة (تحت 1.2): ' + severe.length + ' — مفرطة (فوق 2.2): ' + loose.length];
    tight.slice(0, 6).forEach(function (s) {
      var ratio = r1(s.lineHeightPx / s.fontSizePx * 100) / 100;
      notes.push((ratio < 1.2 ? '🚨 تباعد شديد الضيق' : '⚠️ تباعد ضيّق') + ': ' + s.id + ' بنسبة ' + ratio + ' — الأسطر لازقة في بعضها');
    });
    loose.slice(0, 3).forEach(function (s) { notes.push('⚠️ تباعد مفرط: ' + s.id + ' بنسبة ' + (r1(s.lineHeightPx / s.fontSizePx * 100) / 100) + ' — القراءة بتتقطع'); });
    if (score >= 9) notes.push('✅ تباعد الأسطر مريح — القراءة ناعمة');
    notes.push('🔧 قائمة إصلاح التباعد اتنسخت');
    var planText = tight.length ? tight.map(function (s) { return 'ارفع line-height إلى 1.6: ' + s.id; }).join('\n') : 'تباعد الأسطر سليم — مفيش رفع مطلوب';
    return { ok: true, score: score, total: valid.length, tight: tight.length, severe: severe.length, loose: loose.length, planText: planText, notes: notes };
  };

  // 759) إحداثيات DMS: دقائق فوق 60 أو درجات بره المدى مكان غلط على الخريطة
  L.dmsCoordinateAudit = function (text) {
    var src = digits(String(text || ''));
    if (!src.trim()) return { ok: false, notes: ['الصق الإحداثيات — صيغ زي 30°2\'39"N و31°14\'8"E'] };
    var re = /(\d{1,3})°\s*(\d{1,2})['′]\s*(\d{1,2}(?:\.\d+)?)["″]\s*([NSEW])/gi;
    var found = [], m;
    while ((m = re.exec(src)) !== null) {
      found.push({ deg: parseInt(m[1], 10), min: parseInt(m[2], 10), sec: parseFloat(m[3]), dir: m[4].toUpperCase(), raw: m[0] });
    }
    if (!found.length) return { ok: false, notes: ['مفيش صيغ DMS مفهومة — درجات°دقائق\'ثوانٍ"اتجاه زي 30°2\'39"N'] };
    var valid = [], invalid = 0;
    found.forEach(function (c) {
      var isLat = c.dir === 'N' || c.dir === 'S';
      var okRange = c.min < 60 && c.sec < 60 && (isLat ? c.deg <= 90 : c.deg <= 180);
      if (!okRange) { invalid++; return; }
      var dec = c.deg + c.min / 60 + c.sec / 3600;
      if (c.dir === 'S' || c.dir === 'W') dec = -dec;
      c.decimal = Math.round(dec * 10000) / 10000;
      c.isLat = isLat;
      valid.push(c);
    });
    var seen = {}, dupes = 0;
    valid.forEach(function (c) {
      var key = (c.isLat ? 'lat' : 'lon') + ':' + c.decimal.toFixed(4);
      if (seen[key]) dupes++;
      seen[key] = true;
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(dupes, 2));
    var notes = ['إحداثيات DMS: ' + found.length + ' — صالحة: ' + valid.length + ' — غير صالحة: ' + invalid + ' — مكررة بعد التحويل: ' + dupes];
    found.forEach(function (c) {
      var isLat = c.dir === 'N' || c.dir === 'S';
      if (!(c.min < 60 && c.sec < 60 && (isLat ? c.deg <= 90 : c.deg <= 180))) {
        notes.push('🚨 إحداثي غير صالح «' + c.raw + '» — دقائق/ثوانٍ لازم تحت 60 و' + (isLat ? 'العرض ≤90' : 'الطول ≤180'));
      }
    });
    if (dupes) notes.push('⚠️ إحداثيات مكررة بعد التحويل (' + dupes + ') — نفس النقطة متكررة');
    if (score >= 9) notes.push('✅ الإحداثيات سليمة — كلها في المدى');
    notes.push('🔧 الإحداثيات العشرية اتنسخت');
    var planLines = [];
    for (var i = 0; i < valid.length; i++) {
      if (valid[i].isLat && i + 1 < valid.length && !valid[i + 1].isLat) {
        planLines.push(valid[i].decimal.toFixed(4) + ', ' + valid[i + 1].decimal.toFixed(4));
        i++;
      } else {
        planLines.push(valid[i].decimal.toFixed(4) + ' (' + valid[i].dir + ')');
      }
    }
    var planText = planLines.length ? planLines.join('\n') : 'مفيش إحداثيات صالحة للتحويل';
    return { ok: true, score: score, total: found.length, valid: valid.length, invalid: invalid, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta133panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 753–759'); h.style.flex = '1';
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

  tool('753) مدقق التكرار الدلالي للفقرات (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص — فقرات مفصولة بسطر فارغ:\nالفقرة الأولى عن الموضوع…\n\nالفقرة الثانية بتضيف جديد…'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الصدى'); var o = out(s);
    b.onclick = function () { var r = L.paragraphEchoAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'أزواج الصدى اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('754) مخطط تأجيل فيديو الخلفية (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل فيديو — الملف | الحجم MB | تلقائي؟ | بوستر؟:\nhero.mp4 | 8 | أيوه | لا'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط التأجيل'); var o = out(s);
    b.onclick = function () { var r = L.heroVideoPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التأجيل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('755) مدقق بنية أسئلة FAQ (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'JSON FAQPage أو سطور:\nس: إزاي أبدأ؟\nج: ابدأ بالتسجيل.\nس: فيه رسوم؟\nج: لا، مجاني.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق FAQ'); var o = out(s);
    b.onclick = function () { var r = L.faqSchemaAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'JSON FAQPage السليم اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('756) مدقق قرب الكاميرا من الحدث (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | اللقطة | العاطفة:\nمشهد 1 | واسعة | 9\nمشهد 2 | قريبة | 8'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق القرب'); var o = out(s);
    b.onclick = function () { var r = L.shotScaleEmotionAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التقريب اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('757) مدقق قفزات مستوى الموسيقى (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الموسيقى dB:\nمشهد 1 | -18\nمشهد 2 | -6'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق القفزات'); var o = out(s);
    b.onclick = function () { var r = L.musicLevelJumpAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المستويات المنعّمة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('758) فحص تباعد الأسطر على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص التباعد'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta133drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      function hasDirectText(e) {
        for (var n = 0; n < e.childNodes.length; n++) {
          var node = e.childNodes[n];
          if (node.nodeType === 3 && node.textContent && node.textContent.trim()) return true;
        }
        return false;
      }
      var els = document.querySelectorAll('p, li, .msg, span, div');
      for (var i = 0; i < els.length && samples.length < 60; i++) {
        var e = els[i];
        if (skip(e) || !hasDirectText(e)) continue;
        var cs = window.getComputedStyle(e);
        var fontPx = parseFloat(cs.fontSize);
        if (isNaN(fontPx) || fontPx <= 0) fontPx = 16;
        var lhRaw = String(cs.lineHeight || '').trim();
        var lhPx;
        if (!lhRaw || lhRaw === 'normal') lhPx = 1.2 * fontPx;
        else if (/px$/.test(lhRaw)) lhPx = parseFloat(lhRaw);
        else {
          var lhNum = parseFloat(lhRaw);
          lhPx = isNaN(lhNum) ? 1.2 * fontPx : lhNum * fontPx;
        }
        samples.push({ id: e.id || (e.tagName.toLowerCase() + '-' + (i + 1)), lineHeightPx: lhPx, fontSizePx: fontPx });
      }
      var r = L.liveLineHeightScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح التباعد اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('759) مدقق إحداثيات DMS (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق الإحداثيات:\nالقاهرة 30°2\'39"N 31°14\'8"E'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الإحداثيات'); var o = out(s);
    b.onclick = function () { var r = L.dmsCoordinateAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الإحداثيات العشرية اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta133drawerSec')) return;
    var sec = el('div'); sec.id = 'ta133drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 753–759');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta133drawerSec')) clearInterval(iv); }, 500);
})();
