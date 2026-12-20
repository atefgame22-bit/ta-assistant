// ta-pro137-v1 — hourly 2026-12-20 Cairo: items 781-787
// 781 opening paragraph audit (quality: مدقق الفقرة الافتتاحية),
// 782 icon sprite plan (speed: مخطط تجميع الأيقونات),
// 783 article schema audit (browsing: مدقق بيانات المقال المنظمة),
// 784 blocking audit (production: مدقق حضور الشخصيات),
// 785 pause audit (production: مدقق الصمت بين الجمل),
// 786 live decorative alt scan (interface: فحص بدائل الصور الزخرفية حي),
// 787 postal code audit (tools: مدقق الرموز البريدية).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro137-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 781) الفقرة الافتتاحية: أول فقرة هي اللي بتقرر القارئ هيكمّل ولا يمشي
  L.openingParagraphAudit = function (text) {
    var paras = String(text || '').split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    function wc(s) { var m = String(s || '').trim().match(/\S+/g); return m ? m.length : 0; }
    var total = paras.reduce(function (a, p) { return a + wc(p); }, 0);
    if (!paras.length || total < 10) return { ok: false, notes: ['الصق نص من 10 كلمات على الأقل — المدقق بيقيس قوة الفقرة الافتتاحية'] };
    var first = paras[0];
    var w = wc(first);
    var burnWords = ['المغزى', 'الدرس المستفاد', 'تعلم أن', 'نتعلم أن', 'العبرة'];
    var hookWords = ['؟', '?', 'سر', 'فجأة', 'غريب', 'لماذا', 'كيف', 'حادث', 'صرخة', 'اختفى'];
    var burned = burnWords.some(function (x) { return first.indexOf(x) >= 0; });
    var hooked = hookWords.some(function (x) { return first.indexOf(x) >= 0; });
    var pen = 0;
    if (w > 60) pen += 3;
    if (w < 8) pen += 2;
    if (burned) pen += 3;
    if (!hooked) pen += 2;
    var score = clamp10(10 - pen);
    var notes = ['فقرات: ' + paras.length + ' — كلمات الفقرة الأولى: ' + w + ' — حرق مغزى: ' + (burned ? 'أيوه' : 'لا') + ' — خطاف: ' + (hooked ? 'أيوه' : 'لا')];
    if (w > 60) notes.push('🚨 الفقرة الأولى فوق 60 كلمة (' + w + ') — طويلة بتخنق الافتتاح، قصّرها');
    if (w < 8) notes.push('🚨 الفقرة الأولى أقل من 8 كلمات (' + w + ') — قصيرة ما بتشدش، كبّرها شوية');
    if (burned) notes.push('🚨 الفقرة الأولى بتحرق المغزى من أولها — سيب العبرة للنهاية عشان الفضول يعيش');
    if (!hooked) notes.push('⚠️ مفيش خطاف في الفقرة الأولى — ضيف سؤال أو سر أو حدث مفاجئ يشد القارئ');
    if (score >= 9) notes.push('✅ افتتاحية قوية — قصيرة وبتشد من غير ما تحرق المغزى');
    notes.push('🔧 الافتتاحية المقترحة اتنسخت');
    var wordsArr = first.trim().match(/\S+/g) || [];
    var planText = 'افتتاحية مقترحة: ' + wordsArr.slice(0, 40).join(' ') + (wordsArr.length > 40 ? '…' : '');
    return { ok: true, score: score, words: w, paragraphs: paras.length, burned: burned, hooked: hooked, planText: planText, notes: notes };
  };

  // 782) تجميع الأيقونات: كل أيقونة لوحدها طلب شبكة زيادة على الفاضي
  L.iconSpritePlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل أيقونة — الأيقونة | الحجم KB: home.svg | 2'] };
    var icons = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var size = num(p[1]);
      if (size === null || size <= 0) return;
      icons.push({ name: p[0], size: size });
    });
    if (!icons.length) return { ok: false, notes: ['محتاج أيقونة مفهومة على الأقل — home.svg | 2'] };
    var n = icons.length;
    var total = icons.reduce(function (a, ic) { return a + ic.size; }, 0);
    var separate = total + n * 1.2;
    var sprite = total * 0.9 + 1.2;
    var saving = r1(separate - sprite);
    var score = clamp10(10 - (n >= 10 ? 4 : n >= 6 ? 2 : 0) - (saving > 20 ? 1 : 0));
    var notes = ['أيقونات: ' + n + ' — الحجم الكلي: ' + r1(total) + ' KB — التوفير المتوقع من التجميع: ' + saving + ' KB'];
    if (n >= 10) notes.push('🚨 10 أيقونات أو أكثر منفصلة — كل واحدة طلب شبكة، جمّعهم في sprite واحد');
    else if (n >= 6) notes.push('⚠️ 6 أيقونات أو أكثر — التجميع في sprite هيفرق في سرعة التحميل');
    if (saving > 20) notes.push('⚠️ التوفير فوق 20 KB — التجميع يستاهل يتعمل دلوقتي');
    if (score >= 9) notes.push('✅ عدد الأيقونات خفيف — التجميع مش ضروري دلوقتي');
    notes.push('🔧 كود الـ sprite المقترح اتنسخ');
    function iconName(name) {
      var base = String(name || '').replace(/\.[^.]+$/, '');
      var nm = base.replace(/[^A-Za-z0-9\u0600-\u06FF]+/g, '-').replace(/^-+|-+$/g, '');
      return nm || 'icon';
    }
    var planText = '<svg style="display:none">\n' + icons.map(function (ic) {
      return '<symbol id="icon-' + iconName(ic.name) + '" viewBox="0 0 24 24">...</symbol>';
    }).join('\n') + '\n</svg>';
    return { ok: true, score: score, icons: n, total: r1(total), saving: saving, planText: planText, notes: notes };
  };

  // 783) بيانات المقال المنظمة: محرك البحث بيقرأ الـ JSON-LD قبل ما يقرأ المقال
  L.articleSchemaAudit = function (text) {
    var src = String(text || '');
    if (src.indexOf('{') < 0) return { ok: false, notes: ['الصق كود JSON-LD بتاع المقال — المدقق بيدوّر على بيانات المقال المنظمة'] };
    var skeleton = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: '<العنوان>', author: { '@type': 'Person', name: '<الكاتب>' }, datePublished: '<YYYY-MM-DD>', image: '<رابط الصورة>' }, null, 2);
    var cleaned = src.replace(/```json/gi, '').replace(/```/g, '').trim();
    var parsed;
    try { parsed = JSON.parse(cleaned); } catch (e) {
      var failNotes = ['🚨 خطأ في قراءة JSON: ' + (e && e.message ? e.message : 'صيغة غير صالحة') + ' — الكود مش بيتحلل أصلًا', '🔧 هيكل JSON-LD سليم اتنسخ — املأ الحقول وحطه مكان الكود الخربان'];
      return { ok: true, score: 2, missing: 5, planText: skeleton, notes: failNotes };
    }
    var obj = (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
    var typeOk = /Article|NewsArticle|BlogPosting/.test(String(obj['@type'] || ''));
    var headlineOk = typeof obj.headline === 'string' && obj.headline.trim() !== '';
    var authorOk = (typeof obj.author === 'string' && obj.author.trim() !== '') ||
      (obj.author && typeof obj.author === 'object' && typeof obj.author.name === 'string' && obj.author.name.trim() !== '');
    var dateOk = /^\d{4}-\d{2}-\d{2}/.test(String(obj.datePublished || ''));
    var imageOk = (typeof obj.image === 'string' && obj.image.trim() !== '') ||
      (Array.isArray(obj.image) && obj.image.length > 0) ||
      (obj.image && typeof obj.image === 'object' && Object.keys(obj.image).length > 0);
    var checks = [
      { ok: typeOk, label: 'النوع (@type لازم يكون Article أو NewsArticle أو BlogPosting)' },
      { ok: headlineOk, label: 'العنوان (headline)' },
      { ok: authorOk, label: 'الكاتب (author باسم واضح)' },
      { ok: dateOk, label: 'تاريخ النشر (datePublished بصيغة YYYY-MM-DD)' },
      { ok: imageOk, label: 'الصورة (image)' }
    ];
    var missingList = checks.filter(function (c) { return !c.ok; });
    var missing = missingList.length;
    var score = clamp10(10 - missing * 2);
    var notes = ['حقول ناقصة: ' + missing + ' من 5'];
    missingList.forEach(function (c) { notes.push('🚨 ناقص: ' + c.label); });
    if (score >= 9) notes.push('✅ بيانات المقال المنظمة كاملة — محرك البحث هيفهم المقال على طول');
    notes.push('🔧 هيكل JSON-LD كامل اتنسخ');
    return { ok: true, score: score, missing: missing, planText: skeleton, notes: notes };
  };

  // 784) حضور الشخصيات: شخصية بتظهر مرة واحدة بتضيع، والبطل لازم يختم
  L.blockingAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | الشخصيات: مشهد 1 | أحمد، سارة'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|');
      if (p.length !== 2) return;
      var name = p[0].trim();
      if (!name) return;
      var chars = p[1].split(/[،,]/).map(function (x) { return x.trim(); }).filter(Boolean);
      scenes.push({ name: name, chars: chars });
    });
    if (scenes.length < 2) return { ok: false, notes: ['محتاج مشهدين على الأقل عشان يقيس حضور الشخصيات — مشهد 1 | أحمد، سارة'] };
    var freq = {}, order = [];
    scenes.forEach(function (sc) {
      sc.chars.forEach(function (c) {
        if (!(c in freq)) { freq[c] = 0; order.push(c); }
        freq[c]++;
      });
    });
    var orphanList = order.filter(function (c) { return freq[c] === 1; });
    var orphans = orphanList.length;
    var hero = null, best = -1;
    order.forEach(function (c) { if (freq[c] > best) { best = freq[c]; hero = c; } });
    var last = scenes[scenes.length - 1];
    var heroAbsentFinal = hero ? last.chars.indexOf(hero) < 0 : false;
    var emptyList = scenes.filter(function (sc) { return sc.chars.length === 0; });
    var emptyScenes = emptyList.length;
    var score = clamp10(10 - Math.min(orphans * 1, 4) - (heroAbsentFinal ? 3 : 0) - Math.min(emptyScenes * 2, 4));
    var notes = ['مشاهد: ' + scenes.length + ' — شخصيات بتظهر مرة واحدة: ' + orphans + ' — مشاهد بلا شخصيات: ' + emptyScenes + (hero ? ' — البطل: ' + hero : '')];
    orphanList.slice(0, 4).forEach(function (c) { notes.push('🚨 «' + c + '» بيظهر مرة واحدة — اديله ظهور تاني أو ادمجه'); });
    if (heroAbsentFinal) notes.push('🚨 البطل «' + hero + '» غايب عن المشهد الأخير — رجّعه للختام');
    emptyList.slice(0, 3).forEach(function (sc) { notes.push('⚠️ المشهد «' + sc.name + '» بلا شخصيات — ضيف حضور أو احذفه'); });
    if (score >= 9) notes.push('✅ حضور الشخصيات متوازن — كل شخصية ليها وزنها والبطل بيختم');
    notes.push('🔧 إصلاحات الحضور اتنسخت');
    var planLines = [];
    orphanList.forEach(function (c) { planLines.push('«' + c + '» بيظهر مرة واحدة — اديله ظهور تاني أو ادمجه'); });
    if (heroAbsentFinal) planLines.push('البطل «' + hero + '» غايب عن المشهد الأخير — رجّعه للختام');
    emptyList.forEach(function (sc) { planLines.push('المشهد «' + sc.name + '» بلا شخصيات — ضيف حضور أو احذفه'); });
    var planText = planLines.length ? planLines.join('\n') : 'حضور الشخصيات متوازن';
    return { ok: true, score: score, scenes: scenes.length, orphans: orphans, heroAbsentFinal: heroAbsentFinal, hero: hero, planText: planText, notes: notes };
  };

  // 785) الصمت بين الجمل: صمت طويل بيقتل الإيقاع، وغيابه بيخنق النطق
  L.pauseAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل جملة — الجملة | الصمت بعدها ث: سطر 1 | 0.5'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var pause = num(p[1]);
      if (pause === null || pause < 0) return;
      rows.push({ name: p[0], pause: pause });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج جملة مفهومة على الأقل — سطر 1 | 0.5'] };
    var deadList = rows.filter(function (r) { return r.pause > 1.2; });
    var deadAir = deadList.length;
    var rushedCount = rows.filter(function (r) { return r.pause < 0.1; }).length;
    var rushed = rows.length >= 5 && rushedCount >= 3;
    var pauses = rows.map(function (r) { return r.pause; });
    var robotic = rows.length >= 4 && (Math.max.apply(null, pauses) - Math.min.apply(null, pauses) < 0.05);
    var score = clamp10(10 - Math.min(deadAir * 2, 6) - (rushed ? 2 : 0) - (robotic ? 2 : 0));
    var notes = ['جمل: ' + rows.length + ' — صمت ميت (فوق 1.2 ث): ' + deadAir + ' — متعجّل: ' + (rushed ? 'أيوه' : 'لا') + ' — آلي: ' + (robotic ? 'أيوه' : 'لا')];
    deadList.slice(0, 3).forEach(function (r) { notes.push('🚨 صمت ميت بعد «' + r.name + '» (' + r1(r.pause) + ' ث) — بيقتل الإيقاع، قصّره لـ 0.8'); });
    if (rushed) notes.push('⚠️ 3 جمل أو أكثر بصمت أقل من 0.1 ث — النطق متعجّل ومخنوق، وسّع الصمت لـ 0.3');
    if (robotic) notes.push('⚠️ كل الصمت متساوي تقريبًا — الإيقاع آلي، نوّع الصمت بين الجمل');
    if (score >= 9) notes.push('✅ الصمت بين الجمل متوازن — الإيقاع طبيعي ومريح');
    notes.push('🔧 الصمت المعدّل اتنسخ');
    var planLines = [];
    rows.forEach(function (r) {
      if (r.pause > 1.2) planLines.push(r.name + ': 0.8 ث');
      else if (r.pause < 0.1) planLines.push(r.name + ': 0.3 ث');
    });
    var planText = planLines.length ? planLines.join('\n') : 'الصمت بين الجمل متوازن';
    return { ok: true, score: score, lines: rows.length, deadAir: deadAir, rushed: rushed, robotic: robotic, planText: planText, notes: notes };
  };

  // 786) بدائل الصور الزخرفية: قارئ الشاشة بيقرأ الزخرفة لو الـ alt مش فاضي
  L.liveDecorativeAltScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على صور الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش صور في الصفحة دي'] };
    var problems = [];
    samples.forEach(function (s) {
      var alt = s.alt === undefined ? null : s.alt;
      if (s.decorative && alt !== '') problems.push({ id: s.id, text: s.id + ': صورة زخرفية — خلي alt=""' });
      else if (!s.decorative && (alt === null || alt === '')) problems.push({ id: s.id, text: s.id + ': صورة معلوماتية — اكتب alt وصفي' });
    });
    var issues = problems.length;
    var score = clamp10(10 - Math.min(issues * 2, 6));
    var notes = ['صور: ' + samples.length + ' — مشاكل بدائل: ' + issues];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p.text); });
    if (score >= 9) notes.push('✅ بدائل الصور سليمة — الزخرفية فاضية والمعلوماتية موصوفة');
    notes.push('🔧 قائمة إصلاح البدائل اتنسخت');
    var planText = problems.length ? problems.map(function (p) { return p.text; }).join('\n') : 'بدائل الصور سليمة';
    return { ok: true, score: score, total: samples.length, issues: issues, planText: planText, notes: notes };
  };

  // 787) الرموز البريدية: الرمز المصري 5 أرقام، غير كده الشحنة بتتوه
  L.postalCodeAudit = function (text) {
    var tokens = String(text || '').split(/[\s,;،؛]+/).map(function (x) { return x.replace(/^["'<(\[]+/, '').replace(/["'>)\].]+$/, ''); }).filter(Boolean);
    var candidates = [];
    tokens.forEach(function (tk) {
      var norm = digits(tk);
      if (/[0-9]/.test(norm)) candidates.push(norm);
    });
    if (!candidates.length) return { ok: false, notes: ['الصق الرموز البريدية — المدقق بيدوّر على الرموز المصرية الصالحة (5 أرقام)'] };
    var seen = {}, validUnique = [], invalidList = [], dupes = 0, invalid = 0;
    candidates.forEach(function (c) {
      if (/^\d{5}$/.test(c)) {
        if (seen[c]) dupes++;
        else { seen[c] = true; validUnique.push(c); }
      } else { invalid++; invalidList.push(c); }
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(dupes, 2));
    var notes = ['رموز: ' + candidates.length + ' — غير صالحة: ' + invalid + ' — مكررة: ' + dupes + ' — صالحة: ' + validUnique.length];
    invalidList.slice(0, 4).forEach(function (c) { notes.push('🚨 رمز غير صالح «' + c + '» — الرمز المصري 5 أرقام بس'); });
    if (dupes) notes.push('⚠️ رموز مكررة — كل رمز مرة واحدة تكفي');
    if (score >= 9) notes.push('✅ رموز بريدية صالحة — كلها 5 أرقام ومن غير تكرار');
    notes.push('🔧 الرموز الصالحة اتنسخت');
    var planText = validUnique.length ? validUnique.join('\n') : 'مفيش رمز بريدي صالح';
    return { ok: true, score: score, total: candidates.length, invalid: invalid, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta137panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 781–787'); h.style.flex = '1';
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

  tool('781) مدقق الفقرة الافتتاحية (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nلماذا اختفى الولد فجأة في السوق؟ ذهب الجميع يبحثون عنه في كل مكان.\n\nوفي اليوم التالي ظهرت علامة جديدة قرب الباب.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الافتتاحية'); var o = out(s);
    b.onclick = function () { var r = L.openingParagraphAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الافتتاحية المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('782) مخطط تجميع الأيقونات (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل أيقونة — الأيقونة | الحجم KB:\nhome.svg | 2\nuser.svg | 3'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط الأيقونات'); var o = out(s);
    b.onclick = function () { var r = L.iconSpritePlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'كود الـ sprite اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('783) مدقق بيانات المقال المنظمة (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق كود JSON-LD:\n{"@context":"https://schema.org","@type":"Article","headline":"العنوان","author":{"@type":"Person","name":"الكاتب"},"datePublished":"2026-12-20","image":"https://example.com/a.jpg"}'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق البيانات'); var o = out(s);
    b.onclick = function () { var r = L.articleSchemaAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'هيكل JSON-LD اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('784) مدقق حضور الشخصيات (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الشخصيات:\nمشهد 1 | أحمد، سارة\nمشهد 2 | أحمد، سارة'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الحضور'); var o = out(s);
    b.onclick = function () { var r = L.blockingAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'إصلاحات الحضور اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('785) مدقق الصمت بين الجمل (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل جملة — الجملة | الصمت بعدها ث:\nسطر 1 | 0.4\nسطر 2 | 0.6'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الصمت'); var o = out(s);
    b.onclick = function () { var r = L.pauseAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الصمت المعدّل اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('786) فحص بدائل الصور الزخرفية على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص البدائل'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta137drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var imgs = document.querySelectorAll('img');
      for (var i = 0; i < imgs.length && samples.length < 60; i++) {
        var im = imgs[i];
        if (skip(im)) continue;
        var alt = (im.hasAttribute && im.hasAttribute('alt')) ? im.getAttribute('alt') : null;
        var role = (im.getAttribute && im.getAttribute('role')) || '';
        var ariaHidden = (im.getAttribute && im.getAttribute('aria-hidden')) || '';
        var decorative = role === 'presentation' || role === 'none' || ariaHidden === 'true';
        samples.push({ id: im.id || ('img-' + (i + 1)), alt: alt, decorative: decorative });
      }
      var r = L.liveDecorativeAltScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح البدائل اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('787) مدقق الرموز البريدية (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق الرموز البريدية:\n11511 11512 11513'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الرموز'); var o = out(s);
    b.onclick = function () { var r = L.postalCodeAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الرموز الصالحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta137drawerSec')) return;
    var sec = el('div'); sec.id = 'ta137drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 781–787');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta137drawerSec')) clearInterval(iv); }, 500);
})();
