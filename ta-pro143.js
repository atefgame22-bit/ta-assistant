// ta-pro143-v1 — 2026-12-30 Cairo: items 823-829
// 823 bracket balance audit (quality: مدقق الأقواس المتوازنة),
// 824 redirect chain plan (speed: مخطط سلاسل إعادة التوجيه),
// 825 event data audit (browsing: مدقق بيانات الحدث Event),
// 826 camera shake audit (production: مدقق اهتزاز الكاميرا),
// 827 horizon tilt audit (production: مدقق ميل الأفق),
// 828 live mixed content scan (interface: فحص المحتوى المختلط حي),
// 829 post length audit (tools: مدقق طول المنشورات).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro143-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 823) الأقواس المتوازنة: قوس مفتوح بلا قفل أو تداخل غلط بيبوّظ قراءة النص والكود
  L.bracketBalanceAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق النص — المدقق بيدوّر على () و[] و{} و«» وبيعلّم اللي مش متوازن بموضعه'] };
    var openOf = { '(': ')', '[': ']', '{': '}', '«': '»' };
    var closeOf = { ')': '(', ']': '[', '}': '{', '»': '«' };
    var stack = [], pairs = 0, strayList = [], mismatchList = [];
    for (var i = 0; i < src.length; i++) {
      var ch = src.charAt(i);
      if (openOf[ch]) { stack.push({ ch: ch, pos: i + 1 }); continue; }
      if (!closeOf[ch]) continue;
      var want = closeOf[ch];
      if (!stack.length) { strayList.push({ ch: ch, pos: i + 1 }); continue; }
      if (stack[stack.length - 1].ch === want) { stack.pop(); pairs++; continue; }
      var deeper = -1;
      for (var j = stack.length - 1; j >= 0; j--) { if (stack[j].ch === want) { deeper = j; break; } }
      if (deeper >= 0) {
        mismatchList.push({ ch: ch, pos: i + 1, top: stack[stack.length - 1].ch, topPos: stack[stack.length - 1].pos });
        stack.splice(deeper, 1); pairs++;
      } else {
        strayList.push({ ch: ch, pos: i + 1 });
      }
    }
    var unclosedList = stack.slice();
    var unclosed = unclosedList.length, stray = strayList.length, mismatches = mismatchList.length;
    var issues = unclosed + stray + mismatches;
    var penalty = unclosed * 2 + stray * 2 + mismatches * 3;
    var score = clamp10(10 - Math.min(penalty, 8));
    var notes = ['أزواج مقفولة صح: ' + pairs + ' — مفتوح بلا قفل: ' + unclosed + ' — قفل بلا فتح: ' + stray + ' — تداخل غلط: ' + mismatches];
    unclosedList.slice(0, 4).forEach(function (o) { notes.push('🚨 قوس فتح «' + o.ch + '» في موضع ' + o.pos + ' بلا قفل — اقفله بـ «' + openOf[o.ch] + '»'); });
    strayList.slice(0, 4).forEach(function (c) { notes.push('🚨 قفل «' + c.ch + '» في موضع ' + c.pos + ' بلا فتح قبله — احذفه أو ضيف فتحه'); });
    mismatchList.slice(0, 4).forEach(function (mm) { notes.push('🚨 تداخل غلط عند موضع ' + mm.pos + ' — القفل «' + mm.ch + '» جه قبل قفل «' + mm.top + '» المفتوح في موضع ' + mm.topPos); });
    if (score >= 9) notes.push('✅ الأقواس متوازنة');
    notes.push('🔧 الإصلاحات اتنسخت');
    var planLines = [];
    if (unclosed) {
      var missing = unclosedList.slice().reverse().map(function (o) { return openOf[o.ch]; }).join('');
      planLines.push('أضف الإغلاقات الناقصة بالترتيب ده: ' + missing);
    }
    strayList.forEach(function (c) { planLines.push('احذف القفل «' + c.ch + '» في موضع ' + c.pos + ' — مفيش فتح قبله'); });
    mismatchList.forEach(function (mm) { planLines.push('رتّب التداخل عند موضع ' + mm.pos + ' — اقفل «' + mm.top + '» قبل «' + mm.ch + '»'); });
    var planText = planLines.length ? planLines.join('\n') : 'الأقواس متوازنة';
    return { ok: true, score: score, pairs: pairs, unclosed: unclosed, strayClosers: stray, mismatches: mismatches, issues: issues, planText: planText, notes: notes };
  };

  // 824) سلاسل إعادة التوجيه: كل قفزة زيادة زمن ضايع قبل ما الصفحة تبدأ تحمل
  L.redirectChainPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل رابط — الرابط | عدد القفزات | زمن كل قفزة ms: example.com/old | 3 | 120'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var hops = num(p[1]), perHop = num(p[2]);
      if (hops === null || perHop === null || hops < 0 || perHop < 0) return;
      hops = Math.floor(hops);
      rows.push({ url: p[0], hops: hops, perHop: perHop, wasted: Math.max(0, hops - 1) * perHop });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج رابط مفهوم على الأقل — example.com/old | 3 | 120'] };
    var wastefulList = rows.filter(function (r) { return r.hops > 1; });
    var severeList = rows.filter(function (r) { return r.hops > 3; });
    var wasteful = wastefulList.length, severe = severeList.length;
    var totalWasted = rows.reduce(function (a, r) { return a + r.wasted; }, 0);
    var totalHops = rows.reduce(function (a, r) { return a + r.hops; }, 0);
    var penalty = wastefulList.reduce(function (a, r) { return a + (r.hops > 3 ? 3 : 2); }, 0);
    var score = clamp10(10 - Math.min(penalty, 8));
    var notes = ['روابط: ' + rows.length + ' — قفزات كلية: ' + totalHops + ' — فيها هدر (فوق قفزة): ' + wasteful + ' — شديدة (فوق 3): ' + severe + ' — زمن مهدر: ' + r1(totalWasted) + 'ms'];
    severeList.slice(0, 3).forEach(function (r) { notes.push('🚨 «' + r.url + '» بيعدّي ' + r.hops + ' قفزات — هدر شديد، ' + r1(r.wasted) + 'ms ضايعة'); });
    wastefulList.filter(function (r) { return r.hops <= 3; }).slice(0, 3).forEach(function (r) { notes.push('⚠️ «' + r.url + '» فيه ' + r.hops + ' قفزات — ' + r1(r.wasted) + 'ms مهدرة، خليه قفزة واحدة'); });
    if (score >= 9) notes.push('✅ سلاسل التوجيه قصيرة — مفيش هدر');
    notes.push('🔧 الروابط المباشرة اتنسخت');
    var planLines = wastefulList.map(function (r) { return r.url + ': رابط مباشر بدل ' + r.hops + ' قفزات — وفّر ' + r1(r.wasted) + 'ms'; });
    var planText = planLines.length ? planLines.join('\n') : 'سلاسل التوجيه قصيرة — مفيش هدر';
    return { ok: true, score: score, links: rows.length, totalHops: totalHops, wasteful: wasteful, severe: severe, totalWastedMs: r1(totalWasted), planText: planText, notes: notes };
  };

  // 825) بيانات الحدث: حدث ناقص الاسم أو التاريخ أو المكان مش بيظهر في نتائج الأحداث
  L.eventDataAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق JSON أو JSON-LD بتاع الحدث — المدقق بيدوّر على name وstartDate وlocation'] };
    var parsed = null;
    try { parsed = JSON.parse(src); } catch (e) { parsed = null; }
    if (parsed === null) {
      var a = src.indexOf('{'), b = src.lastIndexOf('}');
      if (a >= 0 && b > a) { try { parsed = JSON.parse(src.slice(a, b + 1)); } catch (e2) { parsed = null; } }
    }
    if (parsed === null || typeof parsed !== 'object') return { ok: false, notes: ['مش لاقي JSON مفهوم — الصق كائن الحدث نفسه: {"@type":"Event","name":"...","startDate":"2026-01-01T19:00","location":{"name":"..."}}'] };
    var ev = parsed;
    if (Array.isArray(ev)) {
      var foundEv = null;
      ev.forEach(function (item) { if (!foundEv && item && typeof item === 'object' && String(item['@type'] || '') === 'Event') foundEv = item; });
      ev = foundEv || ev[0];
    }
    if (ev && Array.isArray(ev['@graph'])) {
      var graphEv = null;
      ev['@graph'].forEach(function (item) { if (!graphEv && item && typeof item === 'object' && String(item['@type'] || '') === 'Event') graphEv = item; });
      if (graphEv) ev = graphEv;
    }
    if (!ev || typeof ev !== 'object' || Array.isArray(ev)) return { ok: false, notes: ['مش لاقي كائن حدث مفهوم في الـ JSON ده'] };
    var name = typeof ev.name === 'string' ? ev.name.trim() : '';
    var startDate = typeof ev.startDate === 'string' ? ev.startDate.trim() : '';
    var locName = '';
    if (typeof ev.location === 'string') locName = ev.location.trim();
    else if (ev.location && typeof ev.location === 'object' && typeof ev.location.name === 'string') locName = ev.location.name.trim();
    var typeOk = String(ev['@type'] || '') === 'Event';
    var iso = false;
    var isoM = startDate.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:Z|[+-]\d{2}:?\d{2})?)?$/);
    if (isoM) {
      var mo = +isoM[2], dy = +isoM[3], hh = isoM[4] == null ? 0 : +isoM[4], mi = isoM[5] == null ? 0 : +isoM[5];
      iso = mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31 && hh <= 23 && mi <= 59;
    }
    var missing = [];
    if (!name) missing.push('name');
    if (!startDate) missing.push('startDate');
    if (!locName) missing.push('location');
    var penalty = (name ? 0 : 3) + (startDate ? 0 : 3) + (locName ? 0 : 2) + (startDate && !iso ? 2 : 0) + (typeOk ? 0 : 1);
    var score = clamp10(10 - Math.min(penalty, 9));
    var notes = ['الحقول الناقصة: ' + (missing.length ? missing.join('، ') : 'مفيش') + ' — startDate بصيغة ISO: ' + (startDate ? (iso ? 'أيوه' : 'لأ') : 'مش موجود')];
    if (!typeOk) notes.push('⚠️ @type مش «Event» — محركات البحث مش هتقراه كحدث');
    if (!name) notes.push('🚨 name ناقص — الحدث من غير اسم مش بيظهر');
    if (!startDate) notes.push('🚨 startDate ناقص — الحدث من غير تاريخ مش بيظهر');
    else if (!iso) notes.push('🚨 startDate «' + startDate + '» مش بصيغة ISO — اكتبه 2026-01-01T19:00:00+02:00');
    if (!locName) notes.push('🚨 location ناقص أو من غير name — ضيف مكان الحدث واسمه');
    if (score >= 9) notes.push('✅ بيانات الحدث كاملة');
    notes.push('🔧 الهيكل المصحح اتنسخ');
    var fixed = {
      '@context': 'https://schema.org',
      '@type': 'Event',
      'name': name || 'اسم الحدث',
      'startDate': startDate && iso ? startDate : '2026-01-01T19:00:00+02:00',
      'location': { '@type': 'Place', 'name': locName || 'اسم المكان' }
    };
    return { ok: true, score: score, missing: missing, missingCount: missing.length, nameOk: !!name, startDateOk: !!startDate, locationOk: !!locName, isoDate: iso, typeOk: typeOk, planText: JSON.stringify(fixed, null, 2), notes: notes };
  };

  // 826) اهتزاز الكاميرا: انحراف كبير لكل إطار بيخلي اللقطة ترقص في عين المشاهد
  L.cameraShakeAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل لقطة — اللقطة | انحراف بكسل لكل إطار: لقطة 1 | 2.5'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var dev = num(p[1]);
      if (dev === null || dev < 0) return;
      rows.push({ shot: p[0], dev: dev });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج لقطة مفهومة على الأقل — لقطة 1 | 2.5'] };
    var noticeableList = rows.filter(function (r) { return r.dev > 4; });
    var severeList = rows.filter(function (r) { return r.dev > 8; });
    var noticeable = noticeableList.length, severe = severeList.length;
    var maxDev = rows.reduce(function (a, r) { return Math.max(a, r.dev); }, 0);
    var avgDev = rows.reduce(function (a, r) { return a + r.dev; }, 0) / rows.length;
    var runsList = [], runStart = -1;
    for (var i = 0; i <= rows.length; i++) {
      var shaky = i < rows.length && rows[i].dev > 4;
      if (shaky && runStart < 0) runStart = i;
      if (!shaky && runStart >= 0) {
        if (i - runStart >= 3) runsList.push({ from: rows[runStart].shot, to: rows[i - 1].shot, len: i - runStart });
        runStart = -1;
      }
    }
    var runs = runsList.length;
    var penalty = Math.min(severe * 2, 6) + Math.min((noticeable - severe) * 1, 3) + Math.min(runs * 2, 4);
    var score = clamp10(10 - Math.min(penalty, 8));
    var notes = ['لقطات: ' + rows.length + ' — مهتزة ملحوظة (فوق 4px): ' + noticeable + ' — شديدة (فوق 8px): ' + severe + ' — تتابعات مهتزة (3+): ' + runs + ' — أكبر انحراف: ' + r1(maxDev) + 'px — المتوسط: ' + r1(avgDev) + 'px'];
    severeList.slice(0, 3).forEach(function (r) { notes.push('🚨 «' + r.shot + '» انحرافها ' + r1(r.dev) + 'px — اهتزاز شديد فوق 8، لازم تثبيت'); });
    noticeableList.filter(function (r) { return r.dev <= 8; }).slice(0, 3).forEach(function (r) { notes.push('⚠️ «' + r.shot + '» انحرافها ' + r1(r.dev) + 'px — اهتزاز ملحوظ فوق 4'); });
    runsList.slice(0, 3).forEach(function (rn) { notes.push('🚨 تتابع مهتز من «' + rn.from + '» لـ «' + rn.to + '» (' + rn.len + ' لقطات) — المشهد كله بيرقص'); });
    if (score >= 9) notes.push('✅ الكاميرا ثابتة — مفيش اهتزاز ملحوظ');
    notes.push('🔧 لقطات التثبيت اتنسخت');
    var planLines = noticeableList.map(function (r) { return r.shot + ': ثبّت اللقطة (انحراف ' + r1(r.dev) + 'px) — تثبيت رقمي أو جيمبال'; });
    runsList.forEach(function (rn) { planLines.push('التتابع من «' + rn.from + '» لـ «' + rn.to + '» مهتز كله — ثبّته كمشهد واحد'); });
    var planText = planLines.length ? planLines.join('\n') : 'الكاميرا ثابتة — مفيش اهتزاز ملحوظ';
    return { ok: true, score: score, shots: rows.length, noticeable: noticeable, severe: severe, runs: runs, maxDev: r1(maxDev), avgDev: r1(avgDev), planText: planText, notes: notes };
  };

  // 827) ميل الأفق: أفق مايل بيبان فورًا وبيخلي اللقطة شكلها غلط
  L.horizonTiltAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل لقطة — اللقطة | الميل بالدرجات: لقطة 1 | 2.5 (الموجب يمين والسالب شمال)'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var tilt = num(p[1]);
      if (tilt === null) return;
      rows.push({ shot: p[0], tilt: tilt });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج لقطة مفهومة على الأقل — لقطة 1 | 2.5'] };
    function signed(n) { return (n > 0 ? '+' : '') + r1(n); }
    var noticeableList = rows.filter(function (r) { return Math.abs(r.tilt) > 1.5; });
    var severeList = rows.filter(function (r) { return Math.abs(r.tilt) > 4; });
    var noticeable = noticeableList.length, severe = severeList.length;
    var maxAbsTilt = rows.reduce(function (a, r) { return Math.max(a, Math.abs(r.tilt)); }, 0);
    var penalty = Math.min(severe * 2, 6) + Math.min((noticeable - severe) * 1, 3);
    var score = clamp10(10 - Math.min(penalty, 8));
    var notes = ['لقطات: ' + rows.length + ' — ميل ملحوظ (فوق 1.5°): ' + noticeable + ' — شديد (فوق 4°): ' + severe + ' — أكبر ميل: ' + r1(maxAbsTilt) + '°'];
    severeList.slice(0, 3).forEach(function (r) { notes.push('🚨 «' + r.shot + '» ميلها ' + signed(r.tilt) + '° — ميل شديد فوق 4 درجات'); });
    noticeableList.filter(function (r) { return Math.abs(r.tilt) <= 4; }).slice(0, 3).forEach(function (r) { notes.push('⚠️ «' + r.shot + '» ميلها ' + signed(r.tilt) + '° — ميل ملحوظ فوق 1.5 درجة'); });
    if (score >= 9) notes.push('✅ الأفق مستوٍ — مفيش ميل ملحوظ');
    notes.push('🔧 زوايا التصحيح اتنسخت');
    var planLines = noticeableList.map(function (r) { return r.shot + ': صحّح بـ ' + signed(-r.tilt) + '° (الميل ' + signed(r.tilt) + '°)'; });
    var planText = planLines.length ? planLines.join('\n') : 'الأفق مستوٍ — مفيش ميل ملحوظ';
    return { ok: true, score: score, shots: rows.length, noticeable: noticeable, severe: severe, maxAbsTilt: r1(maxAbsTilt), planText: planText, notes: notes };
  };

  // 828) المحتوى المختلط: مورد http على صفحة https المتصفح بيحجبه أو بيحذّر منه
  L.liveMixedContentScan = function (samples, pageProtocol) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على موارد الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش موارد (صور/سكريبتات/روابط) في الصفحة دي'] };
    var proto = String(pageProtocol || '').toLowerCase();
    if (proto && proto !== 'https:') {
      var notes0 = ['موارد: ' + samples.length + ' — الصفحة مش https (' + proto + ')، المحتوى المختلط ما بيتحسبش هنا'];
      notes0.push('✅ مفيش محتوى مختلط على صفحة غير آمنة أصلًا');
      notes0.push('🔧 النتيجة اتنسخت');
      return { ok: true, score: 10, total: samples.length, mixed: 0, severeMixed: 0, passiveMixed: 0, planText: 'الصفحة مش https — المحتوى المختلط ما بيتحسبش', notes: notes0 };
    }
    var severeTags = { 'script': 1, 'link': 1, 'iframe': 1 };
    var mixedList = samples.filter(function (s) { return /^http:\/\//i.test(String((s && s.url) || '').trim()); });
    var severeList = mixedList.filter(function (s) { return !!severeTags[String(s.tag || '').toLowerCase()]; });
    var mixed = mixedList.length, severeMixed = severeList.length, passiveMixed = mixed - severeMixed;
    var penalty = severeMixed * 3 + passiveMixed * 1;
    var score = clamp10(10 - Math.min(penalty, 8));
    var problems = mixedList.map(function (s) {
      var tag = String(s.tag || '').toLowerCase();
      var fixed = String(s.url).trim().replace(/^http:\/\//i, 'https://');
      return s.id + ' (' + tag + '): مورد http على صفحة https — حوّله ' + fixed;
    });
    var notes = ['موارد: ' + samples.length + ' — مختلطة http: ' + mixed + ' — شديدة (سكريبت/رابط/إطار): ' + severeMixed + ' — خفيفة (صور وغيرها): ' + passiveMixed];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ مفيش محتوى مختلط — كل الموارد https');
    notes.push('🔧 قائمة الإصلاح اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'مفيش محتوى مختلط — كل الموارد https';
    return { ok: true, score: score, total: samples.length, mixed: mixed, severeMixed: severeMixed, passiveMixed: passiveMixed, planText: planText, notes: notes };
  };

  // 829) طول المنشور: نص أطول من حد المنصة بيترفض أو بيتقص من غير ما تحس
  L.postLengthAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق المنشور — المدقق بيقيسه مقابل X ‏(280) وThreads ‏(500) وإنستجرام وتيك توك (2200)'] };
    var chars = Array.from(src);
    var length = chars.length;
    var platforms = [
      { key: 'x', label: 'X', limit: 280, penalty: 3 },
      { key: 'threads', label: 'Threads', limit: 500, penalty: 2 },
      { key: 'instagram', label: 'إنستجرام كابشن', limit: 2200, penalty: 2 },
      { key: 'tiktok', label: 'تيك توك وصف', limit: 2200, penalty: 2 }
    ];
    var remaining = {}, exceededList = [], penalty = 0;
    platforms.forEach(function (pf) {
      remaining[pf.key] = pf.limit - length;
      if (length > pf.limit) { exceededList.push(pf); penalty += pf.penalty; }
    });
    var exceeded = exceededList.length;
    var score = clamp10(10 - Math.min(penalty, 8));
    var notes = ['طول المنشور: ' + length + ' حرف — منصات متجاوزة: ' + exceeded + ' من 4'];
    exceededList.forEach(function (pf) { notes.push('🚨 تجاوز حد ' + pf.label + ' (' + pf.limit + ') بـ ' + (length - pf.limit) + ' حرف'); });
    if (score >= 9) notes.push('✅ المنشور يناسب كل المنصات');
    notes.push('🔧 المتبقي لكل منصة اتنسخ');
    var planLines = platforms.map(function (pf) {
      return remaining[pf.key] >= 0 ? pf.label + ': متبقي ' + remaining[pf.key] + ' حرف' : pf.label + ': تجاوز بـ ' + (-remaining[pf.key]) + ' حرف';
    });
    if (length > 280) {
      planLines.push('نسخة X المقصوصة:');
      planLines.push(chars.slice(0, 279).join('') + '…');
    }
    return { ok: true, score: score, length: length, exceeded: exceeded, remaining: remaining, planText: planLines.join('\n'), notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta143panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 823–829'); h.style.flex = '1';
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

  tool('823) مدقق الأقواس المتوازنة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nقال (وهو بيضحك) «تمام» [ملحوظة]'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الأقواس'); var o = out(s);
    b.onclick = function () { var r = L.bracketBalanceAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الإصلاحات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('824) مخطط سلاسل إعادة التوجيه (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رابط — الرابط | عدد القفزات | زمن كل قفزة ms:\nexample.com/old | 3 | 120'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط التوجيه'); var o = out(s);
    b.onclick = function () { var r = L.redirectChainPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الروابط المباشرة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('825) مدقق بيانات الحدث Event (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق JSON-LD بتاع الحدث:\n{"@type":"Event","name":"حفلة","startDate":"2026-01-01T19:00","location":{"name":"القاهرة"}}'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الحدث'); var o = out(s);
    b.onclick = function () { var r = L.eventDataAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الهيكل المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('826) مدقق اهتزاز الكاميرا (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل لقطة — اللقطة | انحراف بكسل لكل إطار:\nلقطة 1 | 2.5\nلقطة 2 | 9'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الاهتزاز'); var o = out(s);
    b.onclick = function () { var r = L.cameraShakeAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'لقطات التثبيت اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('827) مدقق ميل الأفق (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل لقطة — اللقطة | الميل بالدرجات:\nلقطة 1 | 2.5\nلقطة 2 | -1'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الميل'); var o = out(s);
    b.onclick = function () { var r = L.horizonTiltAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'زوايا التصحيح اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('828) فحص المحتوى المختلط على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص المحتوى المختلط'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta143drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var els = document.querySelectorAll('img, script, link, iframe');
      for (var i = 0; i < els.length && samples.length < 80; i++) {
        var e = els[i];
        if (skip(e)) continue;
        var tag = e.tagName.toLowerCase();
        var url = (e.getAttribute && (e.getAttribute('src') || e.getAttribute('href'))) || '';
        if (!url) continue;
        samples.push({ id: e.id || (tag + '-' + (i + 1)), tag: tag, url: url });
      }
      var r = L.liveMixedContentScan(samples, location.protocol);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة الإصلاح اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('829) مدقق طول المنشورات (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق المنشور:\nقصة جديدة من قناة بطاطس الليلة، تابعونا'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق طول المنشور'); var o = out(s);
    b.onclick = function () { var r = L.postLengthAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المتبقي لكل منصة اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta143drawerSec')) return;
    var sec = el('div'); sec.id = 'ta143drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 823–829');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta143drawerSec')) clearInterval(iv); }, 500);
})();
