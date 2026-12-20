// ta-pro132-v1 — hourly 2026-12-20 Cairo: items 746-752
// 746 comma density audit (quality: مدقق الجمل الطويلة بلا فواصل),
// 747 svg shrink plan (speed: مخطط تقليل حجم SVG),
// 748 share image audit (browsing: مدقق أبعاد صورة المشاركة),
// 749 eyeline audit (production: مدقق استمرارية اتجاه النظر),
// 750 subtitle CPS audit (production: مدقق سرعة قراءة الترجمة),
// 751 live image link scan (interface: فحص روابط الصور بلا اسم حي),
// 752 card Luhn audit (tools: مدقق أرقام البطاقات Luhn).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro132-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 746) الجمل الخانقة: جملة طويلة بلا فاصلة بتخنق القارئ قبل ما ياخد نَفَس
  L.commaDensityAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق النص — المدقق بيقيس الجمل الطويلة بلا فواصل'] };
    var sentences = src.split(/[.!؟?؟\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (sentences.length < 2) return { ok: false, notes: ['محتاج جملتين على الأقل عشان يقيس كثافة الفواصل'] };
    var connectors = ['لكن', 'ثم', 'بينما', 'حتى', 'لأن'];
    var chokingList = [];
    sentences.forEach(function (s) {
      var words = s.split(/\s+/).filter(Boolean);
      var hasComma = /[,،]/.test(s);
      if (words.length > 18 && !hasComma) chokingList.push({ text: s, words: words.length, severe: words.length > 25 });
    });
    var choking = chokingList.length;
    var severe = chokingList.filter(function (c) { return c.severe; }).length;
    var score = clamp10(10 - Math.min(choking * 2, 6) - Math.min(severe * 2, 4));
    var notes = ['جمل: ' + sentences.length + ' — خانقة (فوق 18 كلمة بلا فاصلة): ' + choking + ' — شديدة (فوق 25): ' + severe];
    chokingList.slice(0, 3).forEach(function (c) { notes.push((c.severe ? '🚨' : '⚠️') + ' جملة ' + (c.severe ? 'شديدة الخنق' : 'خانقة') + ' ' + c.words + ' كلمة بلا فاصلة: «' + c.text.slice(0, 60) + '…»'); });
    if (score >= 9) notes.push('✅ الفواصل متنفسة — مفيش جمل خانقة');
    notes.push('🔧 الجمل المعلّمة اتنسخت');
    var planText;
    if (chokingList.length) {
      planText = chokingList.map(function (c) {
        var best = null, bestIdx = Infinity;
        connectors.forEach(function (w) { var i = c.text.indexOf(w); if (i >= 0 && i < bestIdx) { bestIdx = i; best = w; } });
        var hint = best ? 'ضيف فاصلة بعد «' + best + '»' : 'قسّم الجملة';
        return '✎ ' + c.text + ' — ' + hint;
      }).join('\n');
    } else {
      planText = 'الفواصل سليمة — مفيش جمل خانقة';
    }
    return { ok: true, score: score, sentences: sentences.length, choking: choking, severe: severe, planText: planText, notes: notes };
  };

  // 747) تقليل SVG: منازل عشرية زائدة وبيانات وصفية بتضخّم ملف أيقونة صغير
  L.svgShrinkPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل ملف — الملف | الحجم KB | عدد النقاط | دقة المنازل: logo.svg | 100 | 5000 | 5'] };
    var files = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) return;
      var size = num(p[1]), points = num(p[2]), decimals = num(p[3]);
      if (size === null || points === null || decimals === null || size <= 0 || points < 0 || decimals < 0) return;
      var precisionSaving = decimals > 2 ? points * (decimals - 2) * 0.001 : 0;
      var metadataSaving = size * 0.08;
      var saving = r1(Math.min(precisionSaving + metadataSaving, size * 0.6));
      files.push({ name: p[0], size: size, points: points, decimals: decimals, saving: saving, bloated: saving > size * 0.3 });
    });
    if (!files.length) return { ok: false, notes: ['محتاج ملف مفهوم على الأقل — logo.svg | 100 | 5000 | 5'] };
    var bloated = files.filter(function (f) { return f.bloated; });
    var totalSaving = r1(files.reduce(function (a, f) { return a + f.saving; }, 0));
    var score = clamp10(10 - Math.min(bloated.length * 2, 6) - (totalSaving > 100 ? 2 : 0));
    var notes = ['ملفات SVG: ' + files.length + ' — منتفخة (توفير فوق 30%): ' + bloated.length + ' — التوفير الكلي: ' + totalSaving + ' KB'];
    bloated.slice(0, 3).forEach(function (f) { notes.push('🚨 ملف «' + f.name + '» منتفخ — تقليل الدقة لمنزلتين وحذف البيانات الوصفية بيوفّر ' + f.saving + ' KB من ' + r1(f.size)); });
    if (totalSaving > 100) notes.push('⚠️ التوفير الكلي فوق 100 KB — الحزمة تقيلة على التحميل');
    if (score >= 9) notes.push('✅ ملفات SVG رشيقة — مفيش انتفاخ');
    notes.push('🔧 خطة التقليل اتنسخت');
    var planText = files.map(function (f) { return f.name + ': من ' + r1(f.size) + ' إلى ' + r1(f.size - f.saving) + ' KB'; }).join('\n');
    return { ok: true, score: score, files: files.length, bloated: bloated.length, totalSaving: totalSaving, planText: planText, notes: notes };
  };

  // 748) صورة المشاركة: مقاس غلط بيخلي المعاينة مشوهة أو صغيرة في كل منصة
  L.shareImageAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل صورة — الرابط | العرض | الارتفاع: https://x/img.png | 1200 | 630'] };
    var images = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var w = num(p[1]), h = num(p[2]);
      if (w === null || h === null || w <= 0 || h <= 0) return;
      var ratio = w / h;
      images.push({ link: p[0], w: w, h: h, ratio: ratio, small: w < 600, badRatio: ratio < 1.7 || ratio > 2.1, tall: h > 1200 });
    });
    if (!images.length) return { ok: false, notes: ['محتاج صورة مفهومة على الأقل — https://x/img.png | 1200 | 630'] };
    var small = images.filter(function (i) { return i.small; }).length;
    var badRatio = images.filter(function (i) { return i.badRatio; }).length;
    var tall = images.filter(function (i) { return i.tall; }).length;
    var score = clamp10(10 - Math.min(small * 2, 4) - Math.min(badRatio * 2, 4) - Math.min(tall, 2));
    var notes = ['صور مشاركة: ' + images.length + ' — صغيرة (عرض تحت 600): ' + small + ' — نسبة مشوهة (خارج 1.7–2.1): ' + badRatio + ' — تقيلة (ارتفاع فوق 1200): ' + tall];
    images.filter(function (i) { return i.small; }).slice(0, 2).forEach(function (i) { notes.push('⚠️ صورة صغيرة «' + i.link + '» عرضها ' + i.w + ' — المعاينة هتطلع مبكسلة'); });
    images.filter(function (i) { return i.badRatio; }).slice(0, 2).forEach(function (i) { notes.push('🚨 نسبة مشوهة «' + i.link + '» نسبتها ' + r1(i.ratio) + ' — القص هيشوّهها'); });
    images.filter(function (i) { return i.tall; }).slice(0, 2).forEach(function (i) { notes.push('⚠️ صورة تقيلة «' + i.link + '» ارتفاعها ' + i.h + ' — حمّل نسخة أخف'); });
    if (score >= 9) notes.push('✅ صور المشاركة بالمقاس المثالي 1200×630');
    notes.push('🔧 المقاسات المقترحة اتنسخت');
    var planText = images.map(function (i) { return i.link + ': 1200×630 (من ' + i.w + '×' + i.h + ')'; }).join('\n');
    return { ok: true, score: score, images: images.length, small: small, badRatio: badRatio, tall: tall, planText: planText, notes: notes };
  };

  // 749) اتجاه النظر: متحدثين بيبصوا نفس الاتجاه بيكسروا وهم الحوار قدام المشاهد
  L.eyelineAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل لقطة حوار — اللقطة | اتجاه النظر (يمين/شمال/كاميرا): لقطة 1 | يمين'] };
    var shots = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var dir = null;
      if (/كاميرا/.test(p[1])) dir = 'camera';
      else if (/يمين/.test(p[1])) dir = 'right';
      else if (/شمال|يسار/.test(p[1])) dir = 'left';
      if (!dir) return;
      shots.push({ name: p[0], dir: dir });
    });
    if (shots.length < 2) return { ok: false, notes: ['محتاج لقطتين حوار على الأقل عشان يقيس تعاكس الاتجاهات'] };
    var breakList = [];
    for (var i = 1; i < shots.length; i++) {
      if (shots[i].dir !== 'camera' && shots[i].dir === shots[i - 1].dir) breakList.push(shots[i].name);
    }
    var cameraLooks = shots.filter(function (s, idx) { return s.dir === 'camera' && idx < shots.length - 1; }).length;
    var score = clamp10(10 - Math.min(breakList.length * 2, 6) - Math.min(cameraLooks, 2));
    var notes = ['لقطات حوار: ' + shots.length + ' — كسور اتجاه: ' + breakList.length + ' — نظر للكاميرا في لقطة غير ختامية: ' + cameraLooks];
    breakList.slice(0, 3).forEach(function (n) { notes.push('🚨 كسر اتجاه عند «' + n + '» — نفس اتجاه اللي قبلها، الحوار بيبان بيكلم نفسه'); });
    if (cameraLooks) notes.push('⚠️ نظر للكاميرا قبل اللقطة الختامية — بيكسر الحائط الرابع بدري');
    if (score >= 9) notes.push('✅ اتجاهات النظر متعاكسة — الحوار سليم');
    notes.push('🔧 إصلاحات الاتجاه اتنسخت');
    var planText = breakList.length ? breakList.map(function (n) { return 'اعكس اتجاه نظر ' + n + ' أو أعد تأطيرها'; }).join('\n') : 'اتجاهات النظر سليمة — مفيش كسر';
    return { ok: true, score: score, breaks: breakList.length, cameraLooks: cameraLooks, shots: shots.length, planText: planText, notes: notes };
  };

  // 750) سرعة الترجمة: سطر بيعدي أسرع من القراءة بيضيّع المعنى على المشاهد
  L.subtitleCpsAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل سطر ترجمة — النص | المدة ث: مرحبًا بكم في القناة | 2'] };
    var items = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var dur = num(p[1]);
      if (dur === null || dur <= 0) return;
      var chars = p[0].trim().length;
      var cps = chars / dur;
      items.push({ text: p[0], chars: chars, dur: dur, cps: cps, fast: cps > 17, severe: cps > 21, slow: cps < 5 && chars > 10 });
    });
    if (!items.length) return { ok: false, notes: ['محتاج سطر ترجمة مفهوم على الأقل — مرحبًا بكم | 2'] };
    var fast = items.filter(function (i) { return i.fast; }).length;
    var severe = items.filter(function (i) { return i.severe; }).length;
    var slow = items.filter(function (i) { return i.slow; }).length;
    var maxCps = r1(items.reduce(function (a, i) { return Math.max(a, i.cps); }, 0));
    var score = clamp10(10 - Math.min(fast * 2, 6) - Math.min(severe * 2, 4) - Math.min(slow, 2));
    var notes = ['أسطر ترجمة: ' + items.length + ' — سريعة (فوق 17 CPS): ' + fast + ' — شديدة (فوق 21): ' + severe + ' — بطيئة جدًا (تحت 5): ' + slow + ' — أقصى سرعة: ' + maxCps + ' CPS'];
    items.filter(function (i) { return i.fast; }).slice(0, 3).forEach(function (i) { notes.push((i.severe ? '🚨' : '⚠️') + ' سطر ' + (i.severe ? 'شديد السرعة' : 'سريع') + ' ' + r1(i.cps) + ' CPS: «' + i.text.slice(0, 40) + '»'); });
    if (slow) notes.push('⚠️ أسطر بطيئة جدًا بتقعد على الشاشة بعد ما تخلص قرايتها');
    if (score >= 9) notes.push('✅ سرعة الترجمة مريحة للقراءة');
    notes.push('🔧 المدد المقترحة اتنسخت');
    var fastItems = items.filter(function (i) { return i.fast; });
    var planText = fastItems.length ? fastItems.map(function (i) { return i.text + ': مدة مقترحة ' + r1(i.chars / 15) + ' ث (من ' + r1(i.dur) + ')'; }).join('\n') : 'سرعة الترجمة سليمة — مفيش سطر سريع';
    return { ok: true, score: score, lines: items.length, fast: fast, severe: severe, slow: slow, maxCps: maxCps, planText: planText, notes: notes };
  };

  // 751) روابط الصور بلا اسم: قارئ الشاشة بيعلن «رابط» وخلاص والمستخدم تايه
  L.liveImageLinkScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على روابط صور الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش روابط صور في الصفحة دي'] };
    function blank(v) { return v == null || String(v).trim() === ''; }
    var unnamed = samples.filter(function (s) { return blank(s.imgAlt) && blank(s.linkText) && blank(s.ariaLabel); });
    var score = clamp10(10 - Math.min(unnamed.length * 2, 6));
    var notes = ['روابط صور: ' + samples.length + ' — بلا اسم: ' + unnamed.length];
    unnamed.slice(0, 6).forEach(function (s) { notes.push('🚨 رابط صورة بلا اسم: ' + s.id + ' — alt فاضي وبلا نص وبلا aria-label'); });
    if (score >= 9) notes.push('✅ روابط الصور مسماة — قارئ الشاشة عارف وجهتها');
    notes.push('🔧 قائمة إضافة الأسماء اتنسخت');
    var planText = unnamed.length ? unnamed.map(function (s) { return 'ضيف alt وصفي أو aria-label: ' + s.id; }).join('\n') : 'روابط الصور مسماة — مفيش إصلاح مطلوب';
    return { ok: true, score: score, total: samples.length, unnamed: unnamed.length, planText: planText, notes: notes };
  };

  // 752) أرقام البطاقات: رقم غلط بيعدي الشكل وبيفشل عند الدفع، وLuhn بيمسكه بدري
  L.cardLuhnAudit = function (text) {
    var src = digits(String(text || ''));
    if (!src.trim()) return { ok: false, notes: ['الصق النص — المدقق بيستخرج تسلسلات أرقام البطاقات وبيتحقق بـ Luhn'] };
    var tokens = src.match(/[0-9]+(?:[ -]+[0-9]+)*/g) || [];
    var candidates = [];
    tokens.forEach(function (tok) {
      var d = tok.replace(/[^0-9]/g, '');
      if (d.length >= 13 && d.length <= 19) candidates.push(d);
    });
    if (!candidates.length) return { ok: false, notes: ['مفيش تسلسلات أرقام 13–19 رقمًا في النص'] };
    function luhnOk(d) {
      var sum = 0, alt = false;
      for (var i = d.length - 1; i >= 0; i--) {
        var n = d.charCodeAt(i) - 48;
        if (alt) { n = n * 2; if (n > 9) n = n - 9; }
        sum += n; alt = !alt;
      }
      return sum % 10 === 0;
    }
    function networkOf(d) {
      if (d.indexOf('4') === 0) return 'Visa';
      if (d.indexOf('34') === 0 || d.indexOf('37') === 0) return 'Amex';
      if (d.indexOf('5') === 0 || d.indexOf('2') === 0) return 'Mastercard';
      return 'غير معروفة';
    }
    var seen = {}, dupes = 0, valid = 0, invalid = 0, unknown = 0;
    var validUnique = [];
    candidates.forEach(function (d) {
      var isDupe = !!seen[d];
      if (isDupe) dupes++; else seen[d] = true;
      var net = networkOf(d);
      if (net === 'غير معروفة') unknown++;
      if (luhnOk(d)) { valid++; if (!isDupe) validUnique.push({ d: d, net: net }); } else invalid++;
    });
    var score = clamp10(10 - Math.min(invalid * 3, 6) - Math.min(dupes, 2) - Math.min(unknown, 2));
    var notes = ['تسلسلات أرقام: ' + candidates.length + ' — صالحة Luhn: ' + valid + ' — غير صالحة: ' + invalid + ' — مكررة: ' + dupes + ' — شبكة غير معروفة: ' + unknown];
    if (invalid) notes.push('🚨 أرقام غير صالحة بـ Luhn: ' + invalid + ' — غالبًا رقم مكتوب غلط');
    if (dupes) notes.push('⚠️ أرقام مكررة بعد حذف المسافات: ' + dupes);
    if (unknown) notes.push('⚠️ أرقام بشبكة غير معروفة: ' + unknown + ' — اتأكد من البادئة');
    if (score >= 9) notes.push('✅ أرقام البطاقات صالحة ومقنّعة');
    notes.push('🔧 الأرقام المقنّعة اتنسخت');
    var planText = validUnique.length ? validUnique.map(function (v) { return v.d.slice(0, 4) + '****' + v.d.slice(-4) + ' — ' + v.net; }).join('\n') : 'مفيش أرقام صالحة لعرضها مقنّعة';
    return { ok: true, score: score, total: candidates.length, valid: valid, invalid: invalid, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta132panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 746–752'); h.style.flex = '1';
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

  tool('746) مدقق الجمل الطويلة بلا فواصل (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nذهب الولد إلى السوق. اشترى الخبز وعاد.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الفواصل'); var o = out(s);
    b.onclick = function () { var r = L.commaDensityAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الجمل المعلّمة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('747) مخطط تقليل حجم SVG (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ملف — الملف | الحجم KB | النقاط | المنازل:\nlogo.svg | 100 | 5000 | 5'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط التقليل'); var o = out(s);
    b.onclick = function () { var r = L.svgShrinkPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التقليل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('748) مدقق أبعاد صورة المشاركة (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صورة — الرابط | العرض | الارتفاع:\nhttps://x/img.png | 1200 | 630'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الأبعاد'); var o = out(s);
    b.onclick = function () { var r = L.shareImageAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المقاسات المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('749) مدقق استمرارية اتجاه النظر (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل لقطة حوار — اللقطة | اتجاه النظر:\nلقطة 1 | يمين\nلقطة 2 | شمال'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق النظر'); var o = out(s);
    b.onclick = function () { var r = L.eyelineAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'إصلاحات الاتجاه اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('750) مدقق سرعة قراءة الترجمة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل سطر ترجمة — النص | المدة ث:\nمرحبًا بكم في القناة | 2'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق السرعة'); var o = out(s);
    b.onclick = function () { var r = L.subtitleCpsAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المدد المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('751) فحص روابط الصور بلا اسم على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الروابط'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta132drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var links = document.querySelectorAll('a');
      for (var i = 0; i < links.length && samples.length < 60; i++) {
        var a = links[i];
        if (skip(a)) continue;
        var img = a.querySelector ? a.querySelector('img') : null;
        if (!img) continue;
        samples.push({
          id: a.id || ('link-' + (samples.length + 1)),
          imgAlt: img.getAttribute ? img.getAttribute('alt') : null,
          linkText: (a.textContent || '').trim(),
          ariaLabel: a.getAttribute ? a.getAttribute('aria-label') : null
        });
      }
      var r = L.liveImageLinkScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إضافة الأسماء اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('752) مدقق أرقام البطاقات Luhn (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص اللي فيه أرقام البطاقات للتحقق منها:'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق البطاقات'); var o = out(s);
    b.onclick = function () { var r = L.cardLuhnAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الأرقام المقنّعة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta132drawerSec')) return;
    var sec = el('div'); sec.id = 'ta132drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 746–752');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta132drawerSec')) clearInterval(iv); }, 500);
})();
