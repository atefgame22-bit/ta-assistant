// ta-pro135-v1 — hourly 2026-12-20 Cairo: items 767-773
// 767 rare word audit (quality: مدقق إفراط الكلمات النادرة),
// 768 DPR image plan (speed: مخطط صور حسب كثافة الشاشة),
// 769 social link audit (browsing: مدقق روابط التواصل الاجتماعي),
// 770 screen direction audit (production: مدقق استمرارية اتجاه الحركة),
// 771 dynamic range audit (production: مدقق المدى الديناميكي للصوت),
// 772 live img dimension scan (interface: فحص صور بلا أبعاد حي),
// 773 disposable email audit (tools: مدقق البريد المؤقت).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro135-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 767) الكلمات النادرة: كلمة طويلة نادرة بتتكرر بتتقل النص على القارئ
  L.rareWordAudit = function (text) {
    var src = String(text || '').replace(/[ً-ٰٟ]/g, '');
    var words = src.match(/[؀-ۿA-Za-z]+/g) || [];
    if (words.length < 10) return { ok: false, notes: ['الصق نص من 10 كلمات على الأقل — المدقق بيقيس إفراط الكلمات النادرة'] };
    var common = { 'المستخدمون': 1, 'المستخدمين': 1, 'المعلومات': 1, 'الاستخدام': 1, 'التطبيقات': 1, 'التطبيق': 1, 'المحادثات': 1, 'التعليقات': 1, 'الإعلانات': 1, 'الخدمات': 1, 'المنشورات': 1, 'المشاركات': 1 };
    var counts = {}, rare = 0;
    function isCommon(w) { return common[w] || common[w.replace(/^[وف]/, '')]; }
    words.forEach(function (w) {
      if (w.length > 8 && !isCommon(w)) { rare++; counts[w] = (counts[w] || 0) + 1; }
    });
    var overusedList = Object.keys(counts).filter(function (w) { return counts[w] >= 3; }).sort(function (a, b) { return counts[b] - counts[a]; });
    var overused = overusedList.length;
    var rarePct = r1(rare / words.length * 100);
    var heavyRatio = words.length > 30 && rarePct > 8;
    var score = clamp10(10 - Math.min(overused * 2, 6) - (heavyRatio ? 2 : 0));
    var notes = ['كلمات: ' + words.length + ' — كلمات نادرة (فوق 8 حروف): ' + rare + ' (' + rarePct + '%) — مفرطة (3+ مرات): ' + overused];
    overusedList.slice(0, 4).forEach(function (w) { notes.push('🚨 كلمة «' + w + '» اتكررت ' + counts[w] + ' مرات — كلمة نادرة تقيلة على القارئ'); });
    if (heavyRatio) notes.push('⚠️ الكلمات النادرة فوق 8% في نص فوق 30 كلمة — النص متكلف، بسّط اللغة');
    if (score >= 9) notes.push('✅ لغة خفيفة — مفيش إفراط في الكلمات النادرة');
    notes.push('🔧 اقتراحات التبسيط اتنسخت');
    var planText = overusedList.length ? overusedList.map(function (w) { return w + ' (' + counts[w] + ' مرات): استبدل بعض مرات ' + w + ' بمرادف أقصر'; }).join('\n') : 'مفيش كلمة نادرة مفرطة — نسبة النادرة ' + rarePct + '%';
    return { ok: true, score: score, words: words.length, rare: rare, overused: overused, rarePct: rarePct, heavyRatio: heavyRatio, planText: planText, notes: notes };
  };

  // 768) صور كثافة الشاشة: شاشة 1x بتحمّل صورة 2x على الفاضي لو مفيش srcset
  L.dprImagePlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل صورة — الصورة | حجم 1x KB | حجم 2x KB | نسبة مستخدمي 2x %: hero.jpg | 80 | 300 | 40'] };
    var images = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) return;
      var s1 = num(p[1]), s2 = num(p[2]), pct = num(p[3]);
      if (s1 === null || s2 === null || pct === null || s1 <= 0 || s2 <= 0) return;
      pct = Math.max(0, Math.min(100, pct));
      var saving = (100 - pct) * Math.max(s2 - s1, 0);
      images.push({ name: p[0], s1: s1, s2: s2, pct2x: pct, saving: saving, bloated: s2 > 3 * s1 });
    });
    if (!images.length) return { ok: false, notes: ['محتاج صورة مفهومة على الأقل — hero.jpg | 80 | 300 | 40'] };
    var bloated = images.filter(function (im) { return im.bloated; });
    var totalSaving = images.reduce(function (a, im) { return a + im.saving; }, 0);
    var score = clamp10(10 - Math.min(bloated.length * 2, 6) - (totalSaving > 500 ? 1 : 0));
    var notes = ['صور: ' + images.length + ' — منتفخة (2x فوق 3 أضعاف 1x): ' + bloated.length + ' — التوفير المتوقع لكل 100 زيارة: ' + r1(totalSaving) + ' KB'];
    bloated.slice(0, 3).forEach(function (im) { notes.push('🚨 صورة «' + im.name + '» نسخة 2x أثقل من 3 أضعاف 1x (' + r1(im.s2) + ' مقابل ' + r1(im.s1) + ' KB) — اضغطها من جديد'); });
    if (totalSaving > 500) notes.push('⚠️ التوفير فوق 500 KB لكل 100 زيارة — خدمة كل شاشة نسختها بتفرق كتير');
    if (score >= 9) notes.push('✅ أحجام الصور متوازنة بين الشاشات');
    notes.push('🔧 وسوم srcset المقترحة اتنسخت');
    var planText = images.map(function (im) {
      var m = im.name.match(/^(.*?)(\.[A-Za-z0-9]+)?$/);
      var base = m[1], ext = m[2] || '.jpg';
      return '<img src="' + base + '-1x' + ext + '" srcset="' + base + '-1x' + ext + ' 1x, ' + base + '-2x' + ext + ' 2x" alt="">';
    }).join('\n');
    return { ok: true, score: score, images: images.length, bloated: bloated.length, totalSaving: r1(totalSaving), planText: planText, notes: notes };
  };

  // 769) روابط التواصل: رابط منصة بلا حساب أو http قديم بيضيّع المتابع
  L.socialLinkAudit = function (text) {
    var src = String(text || '');
    var re = /(https?:\/\/)?(www\.)?(facebook\.com|instagram\.com|x\.com|twitter\.com|youtube\.com|tiktok\.com|linkedin\.com|bit\.ly|t\.co)(\/[^\s"'<>]*)?/gi;
    var found = [], m;
    while ((m = re.exec(src)) !== null) {
      var domain = m[3].toLowerCase();
      var path = (m[4] || '').replace(/[.,;:!?)\]]+$/, '');
      var isShort = domain === 'bit.ly' || domain === 't.co';
      var platform = domain === 'twitter.com' ? 'x.com' : domain;
      var bare = !isShort && path.replace(/\//g, '').replace(/\?.*$/, '').trim() === '';
      found.push({ raw: m[0].replace(/[.,;:!?)\]]+$/, ''), domain: domain, platform: platform, path: path, isShort: isShort, bare: bare, http: /^http:\/\//i.test(m[1] || '') });
    }
    var platformLinks = found.filter(function (f) { return !f.isShort; });
    var shortLinks = found.filter(function (f) { return f.isShort; });
    if (!platformLinks.length && !shortLinks.length) return { ok: false, notes: ['الصق روابط التواصل — المدقق بيدوّر على روابط المنصات المعروفة'] };
    var bareLinks = platformLinks.filter(function (f) { return f.bare; });
    var httpLinks = platformLinks.filter(function (f) { return f.http; });
    var byPlatform = {};
    platformLinks.forEach(function (f) { (byPlatform[f.platform] = byPlatform[f.platform] || {})['https://' + f.domain + f.path] = true; });
    var dupPlatforms = Object.keys(byPlatform).filter(function (p) { return Object.keys(byPlatform[p]).length > 1; }).length;
    var score = clamp10(10 - Math.min(bareLinks.length * 2, 4) - Math.min(httpLinks.length * 2, 4) - Math.min(dupPlatforms * 2, 4) - Math.min(shortLinks.length, 2));
    var notes = ['روابط منصات: ' + platformLinks.length + ' — بلا مسار حساب: ' + bareLinks.length + ' — http قديم: ' + httpLinks.length + ' — منصات برابطين مختلفين: ' + dupPlatforms + ' — روابط قصيرة: ' + shortLinks.length];
    bareLinks.slice(0, 3).forEach(function (f) { notes.push('🚨 رابط ' + f.domain + ' بلا مسار حساب — بيودي لصفحة المنصة العامة مش حسابك'); });
    httpLinks.slice(0, 3).forEach(function (f) { notes.push('🚨 رابط http بدل https: ' + f.raw + ' — حوّله https'); });
    if (dupPlatforms) notes.push('⚠️ منصات مكررة برابطين مختلفين — وحّد رابط كل منصة');
    shortLinks.slice(0, 3).forEach(function (f) { notes.push('⚠️ رابط قصير ' + f.raw + ' — الرابط المباشر للحساب أوضح وأأمن'); });
    if (score >= 9) notes.push('✅ روابط التواصل موحدة وآمنة');
    notes.push('🔧 الروابط الموحدة اتنسخت');
    var seenP = {}, planLines = [];
    platformLinks.forEach(function (f) {
      if (seenP[f.platform]) return;
      seenP[f.platform] = true;
      planLines.push('https://' + f.domain + (f.bare ? '/<اسم الحساب>' : f.path));
    });
    shortLinks.forEach(function (f) { planLines.push('وسّع الرابط القصير ' + f.raw + ' لرابط الحساب المباشر https'); });
    return { ok: true, score: score, links: found.length, bare: bareLinks.length, httpLinks: httpLinks.length, dupPlatforms: dupPlatforms, shortLinks: shortLinks.length, planText: planLines.join('\n'), notes: notes };
  };

  // 770) اتجاه الحركة: اللي بيخرج يمين لازم يدخل من الشمال عشان الحركة تكمل
  L.screenDirectionAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | اتجاه الخروج | اتجاه الدخول التالي: مشهد 1 | يمين | شمال'] };
    function dir(x) {
      var s = String(x || '').trim();
      if (/ثابت|ثبات|واقف|واقفة|still|static/i.test(s)) return 'S';
      if (/يمين|right/i.test(s)) return 'R';
      if (/شمال|يسار|left/i.test(s)) return 'L';
      return null;
    }
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var ex = dir(p[1]), en = dir(p[2]);
      if (!ex || !en) return;
      scenes.push({ name: p[0], exit: ex, entry: en });
    });
    if (scenes.length < 2) return { ok: false, notes: ['محتاج مشهدين على الأقل عشان يقيس استمرارية الاتجاه — مشهد 1 | يمين | شمال'] };
    var jumps = [];
    for (var i = 0; i < scenes.length - 1; i++) {
      var ex = scenes[i].exit, en = scenes[i].entry;
      if (ex === 'S' || en === 'S') continue;
      if (ex === en) jumps.push(scenes[i + 1].name);
    }
    var score = clamp10(10 - Math.min(jumps.length * 2, 6) - (jumps.length >= 3 ? 2 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — قفزات اتجاه: ' + jumps.length];
    jumps.slice(0, 4).forEach(function (n) { notes.push('🚨 قفزة اتجاه عند «' + n + '» — البطل دخل من نفس جهة خروجه، الحركة اتعكست في عين المشاهد'); });
    if (jumps.length >= 3) notes.push('⚠️ 3 قفزات أو أكثر — الاتجاه العام للحركة مش مستقر');
    if (score >= 9) notes.push('✅ اتجاه الحركة مستمر — الخروج والدخول بيكملوا بعض');
    notes.push('🔧 إصلاحات الاتجاه اتنسخت');
    var planText = jumps.length ? jumps.map(function (n) { return 'اعكس دخول ' + n + ' ليكمل اتجاه الحركة'; }).join('\n') : 'اتجاه الحركة مستمر — مفيش إصلاح مطلوب';
    return { ok: true, score: score, scenes: scenes.length, jumps: jumps.length, planText: planText, notes: notes };
  };

  // 771) المدى الديناميكي: همس صارخ وصراخ خافت بيكسروا إحساس المشهد
  L.dynamicRangeAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل سطر صوتي — السطر | المستوى dB | النوع (همس/عادي/صراخ): سطر 1 | -28 | همس'] };
    var target = { whisper: -28, normal: -16, shout: -6 };
    var label = { whisper: 'همس', normal: 'عادي', shout: 'صراخ' };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var db = num(p[1]);
      if (db === null) return;
      var type = /همس/.test(p[2]) ? 'whisper' : /صراخ|صياح/.test(p[2]) ? 'shout' : /عادي/.test(p[2]) ? 'normal' : null;
      if (!type) return;
      rows.push({ name: p[0], db: db, type: type });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج سطر صوتي مفهوم على الأقل — سطر 1 | -28 | همس'] };
    var loudWhispers = rows.filter(function (r) { return r.type === 'whisper' && r.db > -20; });
    var quietShouts = rows.filter(function (r) { return r.type === 'shout' && r.db < -12; });
    var dbs = rows.map(function (r) { return r.db; });
    var range = r1(Math.max.apply(null, dbs) - Math.min.apply(null, dbs));
    var score = clamp10(10 - Math.min(loudWhispers.length * 2, 4) - Math.min(quietShouts.length * 2, 4) - (range > 24 ? 2 : 0));
    var notes = ['سطور صوتية: ' + rows.length + ' — همس صارخ (فوق -20): ' + loudWhispers.length + ' — صراخ خافت (تحت -12): ' + quietShouts.length + ' — المدى الكلي: ' + range + ' dB'];
    loudWhispers.slice(0, 3).forEach(function (r) { notes.push('🚨 همس «' + r.name + '» عند ' + r1(r.db) + ' dB — بيتسمع ككلام عادي، اخفضه قرب -28'); });
    quietShouts.slice(0, 3).forEach(function (r) { notes.push('🚨 صراخ «' + r.name + '» عند ' + r1(r.db) + ' dB — خافت ما يوصلش، ارفعه قرب -6'); });
    if (range > 24) notes.push('⚠️ المدى الكلي فوق 24 dB — متعب على سماعة الموبايل، اضغط المدى');
    if (score >= 9) notes.push('✅ المدى الديناميكي متوازن — الهمس همس والصراخ صراخ');
    notes.push('🔧 المستويات المقترحة اتنسخت');
    var bad = {};
    loudWhispers.concat(quietShouts).forEach(function (r) { bad[r.name] = r; });
    if (range > 24) rows.forEach(function (r) { if (r.db === Math.max.apply(null, dbs) || r.db === Math.min.apply(null, dbs)) bad[r.name] = r; });
    var badList = Object.keys(bad).map(function (k) { return bad[k]; });
    var planText = badList.length ? badList.map(function (r) { return r.name + ': ' + target[r.type] + ' dB (' + label[r.type] + '، من ' + r1(r.db) + ')'; }).join('\n') : 'المستويات متوازنة — مفيش تعديل مطلوب';
    return { ok: true, score: score, lines: rows.length, loudWhispers: loudWhispers.length, quietShouts: quietShouts.length, range: range, planText: planText, notes: notes };
  };

  // 772) صور بلا أبعاد: الصفحة بتقفز وهي بتحمّل وبتزحلق المحتوى تحت صباع المستخدم
  L.liveImgDimensionScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على صور الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش صور في الصفحة دي'] };
    var missing = samples.filter(function (s) { return !(s.hasWidth && s.hasHeight) && !s.hasAspectRatio; });
    var score = clamp10(10 - Math.min(missing.length * 2, 6));
    var problems = missing.map(function (s) { return s.id + ': صورة بلا width وheight وبلا aspect-ratio — الصفحة بتقفز وهي بتحمّل'; });
    var notes = ['صور: ' + samples.length + ' — بلا أبعاد محجوزة: ' + missing.length];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ كل الصور ليها أبعاد محجوزة — مفيش قفزات تخطيط');
    notes.push('🔧 قائمة إصلاح الأبعاد اتنسخت');
    var planText = problems.length ? missing.map(function (s) { return 'ضيف width وheight أو aspect-ratio: ' + s.id; }).join('\n') : 'كل الصور ليها أبعاد — مفيش إصلاح مطلوب';
    return { ok: true, score: score, total: samples.length, missing: missing.length, planText: planText, notes: notes };
  };

  // 773) البريد المؤقت: تسجيلات وهمية بعناوين بتترمي بعد دقائق
  L.disposableEmailAudit = function (text) {
    var src = String(text || '');
    var tokens = src.split(/[\s,;]+/).map(function (x) { return x.replace(/^["'<(\[]+/, '').replace(/["'>)\].]+$/, ''); }).filter(Boolean);
    var candidates = tokens.filter(function (tk) { return tk.indexOf('@') >= 0 || /^[A-Za-z0-9._%+-]+\.[A-Za-z]{2,}$/.test(tk); });
    if (!candidates.length) return { ok: false, notes: ['الصق عناوين البريد — المدقق بيدوّر على العناوين المؤقتة وغير الصالحة'] };
    var disposableDomains = { 'mailinator.com': 1, 'tempmail.com': 1, '10minutemail.com': 1, 'guerrillamail.com': 1, 'yopmail.com': 1, 'throwawaymail.com': 1, 'fakeinbox.com': 1, 'sharklasers.com': 1 };
    var validRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var seen = {}, dupes = 0, disposable = 0, invalid = 0, clean = [];
    var disposableList = [], invalidList = [];
    candidates.forEach(function (tk) {
      var norm = tk.toLowerCase();
      if (seen[norm]) dupes++; seen[norm] = true;
      if (!validRe.test(tk) || (tk.match(/@/g) || []).length !== 1) { invalid++; invalidList.push(tk); return; }
      var domain = norm.split('@')[1];
      if (disposableDomains[domain]) { disposable++; disposableList.push(tk); return; }
      if (clean.indexOf(tk) < 0) clean.push(tk);
    });
    var score = clamp10(10 - Math.min(disposable * 3, 6) - Math.min(invalid * 2, 4) - Math.min(dupes, 2));
    var notes = ['عناوين: ' + candidates.length + ' — مؤقتة: ' + disposable + ' — غير صالحة: ' + invalid + ' — مكررة: ' + dupes + ' — نظيفة: ' + clean.length];
    disposableList.slice(0, 4).forEach(function (e) { notes.push('🚨 بريد مؤقت «' + e + '» — خطر تسجيل وهمي، العنوان بيترمي بعد دقائق'); });
    invalidList.slice(0, 3).forEach(function (e) { notes.push('⚠️ عنوان بصيغة غلط «' + e + '» — بلا @ أو نطاق بلا نقطة'); });
    if (dupes) notes.push('⚠️ عناوين مكررة — كل عنوان مرة واحدة تكفي');
    if (score >= 9) notes.push('✅ عناوين نظيفة — صالحة وغير مؤقتة');
    notes.push('🔧 العناوين النظيفة اتنسخت');
    var planText = clean.length ? clean.join('\n') : 'مفيش عنوان نظيف — كل العناوين مؤقتة أو غير صالحة';
    return { ok: true, score: score, total: candidates.length, disposable: disposable, invalid: invalid, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta135panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 767–773'); h.style.flex = '1';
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

  tool('767) مدقق إفراط الكلمات النادرة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nذهب الولد إلى السوق صباحًا واشترى الخبز ثم عاد إلى البيت مسرعًا.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الكلمات'); var o = out(s);
    b.onclick = function () { var r = L.rareWordAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'اقتراحات التبسيط اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('768) مخطط صور حسب كثافة الشاشة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صورة — الصورة | 1x | 2x KB | مستخدمي 2x %:\nhero.jpg | 80 | 300 | 40'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط الصور'); var o = out(s);
    b.onclick = function () { var r = L.dprImagePlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'وسوم srcset اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('769) مدقق روابط التواصل الاجتماعي (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق روابط التواصل:\nhttps://facebook.com/batatas\nhttps://youtube.com/@batatas'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الروابط'); var o = out(s);
    b.onclick = function () { var r = L.socialLinkAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الروابط الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('770) مدقق استمرارية اتجاه الحركة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الخروج | الدخول التالي:\nمشهد 1 | يمين | شمال\nمشهد 2 | شمال | يمين'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الاتجاه'); var o = out(s);
    b.onclick = function () { var r = L.screenDirectionAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'إصلاحات الاتجاه اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('771) مدقق المدى الديناميكي للصوت (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل سطر صوتي — السطر | dB | النوع:\nسطر 1 | -28 | همس\nسطر 2 | -16 | عادي\nسطر 3 | -6 | صراخ'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق المدى'); var o = out(s);
    b.onclick = function () { var r = L.dynamicRangeAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المستويات المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('772) فحص صور بلا أبعاد على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الصور'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta135drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var imgs = document.querySelectorAll('img');
      for (var i = 0; i < imgs.length && samples.length < 60; i++) {
        var im = imgs[i];
        if (skip(im)) continue;
        var hasWidth = !!(im.getAttribute && im.getAttribute('width')) || !!(im.style && im.style.width);
        var hasHeight = !!(im.getAttribute && im.getAttribute('height')) || !!(im.style && im.style.height);
        var ar = '';
        try { ar = (window.getComputedStyle ? window.getComputedStyle(im).aspectRatio : '') || (im.style && im.style.aspectRatio) || ''; } catch (e) { ar = (im.style && im.style.aspectRatio) || ''; }
        var hasAspectRatio = !!ar && ar !== 'auto';
        samples.push({ id: im.id || ('img-' + (i + 1)), hasWidth: hasWidth, hasHeight: hasHeight, hasAspectRatio: hasAspectRatio });
      }
      var r = L.liveImgDimensionScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح الأبعاد اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('773) مدقق البريد المؤقت (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق عناوين البريد:\nahmed@gmail.com\ntest@mailinator.com'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق البريد'); var o = out(s);
    b.onclick = function () { var r = L.disposableEmailAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'العناوين النظيفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta135drawerSec')) return;
    var sec = el('div'); sec.id = 'ta135drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 767–773');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta135drawerSec')) clearInterval(iv); }, 500);
})();
