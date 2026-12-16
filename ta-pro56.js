// ta-pro56-v1 — hourly 2026-12-16: items 291-297
// 291 claim specificity checker (quality: vague quantifiers without numbers),
// 292 thumbnail contrast checker (design: WCAG ratio + small-size readability),
// 293 citation formatter (browsing: ready-to-paste source line),
// 294 pace-curve word-budget planner (production: hook/setup/twist/payoff words),
// 295 font-scaling overflow audit (mobile: live 130% font overflow scan),
// 296 waterfall load estimator (speed: serial vs parallel asset loading),
// 297 TTS emotion-tag checker (production: delivery cues per voice line).
(function () {
  'use strict';
  var L = {};

  function normAr(s) {
    return String(s || '').trim().replace(/\s+/g, ' ')
      .replace(/[ً-ٰٟ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[.,،!?؟:؛"«»()\-–—\[\]]/g, '').toLowerCase();
  }
  function words(s) { return normAr(s).split(' ').filter(Boolean); }
  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) {
    return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function sentences(s) {
    return String(s || '').split(/[.!؟?\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function hasAny(normText, markers) {
    return markers.some(function (m) { return normText.indexOf(m) !== -1; });
  }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }

  // 291) «أغلب الناس» و«كتير» و«دايمًا» ادعاءات بلا رقم — تتصدق كحقيقة وهي
  // مجرد انطباع. الفاحص يعدّ المعمّمات المبهمة ويقارنها بالأرقام الفعلية.
  var VAGUE_Q = ['اغلب', 'معظم', 'كتير من', 'كثير من', 'دايما', 'دائما', 'ابدا', 'كل الناس', 'الناس كلها', 'في كل مكان', 'نادرا', 'غالبا', 'عادة', 'عموما', 'بشكل عام'];
  L.claimSpecificity = function (text) {
    var t = digits(String(text || ''));
    if (t.trim().length < 30) return { ok: false, notes: ['الصق الادعاء أو الفقرة (30 حرف+) — هقيس تحديدها'] };
    var n = normAr(t);
    var vagueHits = VAGUE_Q.filter(function (m) { return n.indexOf(m) !== -1; });
    var numbers = (t.match(/\d+(?:[.,]\d+)?\s*(?:%|٪)?/g) || []).length;
    var hasRange = /\d+\s*(?:-|–|إلى|الى)\s*\d+/.test(t);
    var hasSample = hasAny(n, ['من اصل', 'من أصل', 'عينه', 'حاله', 'حالات', 'شخص', 'مشارك', 'من كل']);
    var score = 10, notes = [];
    score -= vagueHits.length * 2;
    if (numbers === 0 && vagueHits.length) score -= 2;
    if (numbers >= 2) score += 1;
    if (hasRange) score += 1;
    if (hasSample) score += 1;
    score = clamp10(score);
    if (vagueHits.length) notes.push('معمّمات مبهمة (' + vagueHits.length + '): ' + vagueHits.slice(0, 5).join('، '));
    else notes.push('مفيش معمّمات مبهمة ✓');
    notes.push('أرقام صريحة في النص: ' + numbers + (hasSample ? ' — ومعاها حجم عيّنة/قاعدة ✓' : ''));
    if (score <= 5) notes.push('⚠️ الادعاء انطباع أكتر منه قياس — بدّل كل معمّم برقم: «أغلب» → «68% من 500»');
    else if (score <= 7) notes.push('مقبول جزئيًا — زوّد رقم واحد على الأقل ورا كل تعميم');
    else notes.push('تحديد كويس ✓ — الأرقام شايلة الادعاء');
    return { ok: true, score: score, vagueHits: vagueHits, numbers: numbers, hasRange: hasRange, hasSample: hasSample, notes: notes };
  };

  // 292) نص الغلاف على خلفية ضعيفة التباين يموت في الخلاصة الصغيرة.
  // نسبة تباين WCAG حقيقية + حكم قراءة عند الحجم الصغير.
  function parseHex(c) {
    var m = String(c || '').trim().match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
    if (!m) return null;
    var h = m[1];
    if (h.length === 3) h = h.split('').map(function (x) { return x + x; }).join('');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function lum(rgb) {
    function f(v) { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
  }
  L.contrastRatio = function (fg, bg) {
    var a = parseHex(fg), b = parseHex(bg);
    if (!a || !b) return { ok: false, notes: ['اكتب لونين بصيغة هيكس — مثال: نص #FFD700 على خلفية #10131f'] };
    var l1 = lum(a), l2 = lum(b);
    var ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    var r2 = Math.round(ratio * 100) / 100;
    var score, notes = ['نسبة التباين: ' + r2 + ':1'];
    if (ratio >= 7) { score = 10; notes.push('ممتاز (AAA) — يقرأ حتى في أصغر حجم خلاصة ✓'); }
    else if (ratio >= 4.5) { score = 8; notes.push('كويس (AA للنص العادي) — مناسب لنص الغلاف الكبير ✓'); }
    else if (ratio >= 3) { score = 5; notes.push('⚠️ يكفي للنص الكبير جدًا بس — في الخلاصة الصغيرة هيبهت'); }
    else { score = 2; notes.push('⚠️ ضعيف — النص هيختفي في الخلاصة؛ غمّق الخلفية أو افتح النص'); }
    if (ratio < 4.5) notes.push('إصلاح سريع: جرّب نص أبيض #FFFFFF أو ذهبي #FFD700 على خلفية أغمق، أو زوّد ظل/حدّ للنص');
    notes.push('قاعدة الغلاف: تباين ≥4.5 + كلمات قليلة كبيرة = يقرأ في ثانية');
    return { ok: true, score: score, ratio: r2, notes: notes };
  };

  // 293) سطر مصدر جاهز للصق تحت أي رد أو وصف: عنوان، موقع، تاريخ، رابط.
  L.citationFormatter = function (title, site, date, url) {
    var ti = String(title || '').trim(), si = String(site || '').trim(), da = String(date || '').trim(), ur = String(url || '').trim();
    if (!ti && !ur) return { ok: false, notes: ['اكتب عنوان المصدر أو رابطه على الأقل — هبني سطر الاستشهاد'] };
    var host = '';
    var hm = ur.match(/^https?:\/\/([^\/\s]+)/i);
    if (hm) host = hm[1].replace(/^www\./, '');
    if (!si && host) si = host;
    var parts = [];
    if (ti) parts.push('«' + ti + '»');
    if (si) parts.push(si);
    if (da) parts.push(da);
    var line = 'المصدر: ' + parts.join(' — ') + (ur ? '\n' + ur : '');
    var short = parts.join('، ') + (ur ? ' (' + ur + ')' : '');
    var score = 4 + (ti ? 2 : 0) + (si ? 1 : 0) + (da ? 2 : 0) + (ur ? 1 : 0);
    var notes = ['سطر الاستشهاد الكامل:\n' + line, 'الصيغة المختصرة:\n' + short];
    if (!da) notes.push('⚠️ من غير تاريخ — التاريخ بيفرق في قوة المصدر، ضيفه لو معروف');
    if (!ur) notes.push('⚠️ من غير رابط — الرابط بيخلي أي حد يتحقق بنفسه');
    return { ok: true, score: clamp10(score), line: line, short: short, host: host, notes: notes };
  };

  // 294) منحنى الإيقاع: كلمات كل مقطع محسوبة من مدته المستهدفة عند
  // 2.4 كلمة/ثانية — خطّاف 3 ثوانٍ، إعداد، تويست، خاتمة بسؤال/لوب.
  L.paceCurve = function (totalSeconds, scriptText) {
    var total = Number(digits(String(totalSeconds || ''))) || 60;
    if (total < 15 || total > 3600) return { ok: false, notes: ['اكتب المدة المستهدفة بالثواني (15–3600) — مثال: 60'] };
    var wps = 2.4;
    var hookSec = Math.min(3, total * 0.1);
    var twistAt = Math.round(total * 0.6);
    var payoffSec = Math.max(4, Math.round(total * 0.15));
    var setupSec = total - hookSec - payoffSec - Math.round(total * 0.1);
    var twistSec = total - hookSec - setupSec - payoffSec;
    function seg(name, sec) { return { name: name, seconds: Math.round(sec * 10) / 10, words: Math.round(sec * wps) }; }
    var segs = [seg('خطّاف (الحادثة فورًا)', hookSec), seg('إعداد وبناء', setupSec), seg('تويست عند ~' + twistAt + 'ث', twistSec), seg('خاتمة: سؤال/لوب', payoffSec)];
    var budget = segs.reduce(function (a, s) { return a + s.words; }, 0);
    var notes = segs.map(function (s) { return s.name + ': ' + s.seconds + 'ث ≈ ' + s.words + ' كلمة'; });
    notes.push('ميزانية الكلمات الكلية ≈ ' + budget + ' كلمة عند 2.4 ك/ث');
    var score = 8;
    var actual = words(scriptText || '').length;
    if (actual) {
      var diff = actual - budget;
      notes.push('نصك الحالي: ' + actual + ' كلمة (' + (diff > 0 ? '+' + diff + ' فوق الميزانية — قصّ من الإعداد أولًا' : diff < 0 ? diff + ' تحت الميزانية — في مساحة تنفّس' : 'مطابق تمامًا ✓') + ')');
      var firstLine = sentences(scriptText)[0] || '';
      var flw = words(firstLine).length;
      if (flw > 9) { score -= 2; notes.push('⚠️ أول جملة ' + flw + ' كلمة — الخطّاف لازم ≤9 كلمات عشان الحادثة توصل في 3 ثوانٍ'); }
      else if (flw) notes.push('أول جملة ' + flw + ' كلمات — داخل ميزانية الخطّاف ✓');
      if (Math.abs(diff) > budget * 0.2) score -= 2;
    } else notes.push('الصق النص كمان وهقارنه بالميزانية مقطعًا مقطعًا');
    return { ok: true, score: clamp10(score), total: total, budget: budget, segments: segs, actualWords: actual, notes: notes };
  };

  // 295) كبار السن وإعدادات إمكانية الوصول بيكبّروا الخط — الفحص الحي
  // يقيس عناصر الشات اللي بتفيض أفقيًا عند خط 130%.
  L.fontScaleAudit = function (sample) {
    var items = Array.isArray(sample) ? sample : [];
    if (!items.length) return { ok: false, notes: ['مفيش عناصر للقياس — شغّل الفحص الحي من الزر'] };
    var overflow = items.filter(function (i) { return i && i.scrollW > i.clientW + 2; });
    var score = clamp10(10 - overflow.length * 2);
    var notes = ['عناصر اتفحصت: ' + items.length + ' — فائضة أفقيًا: ' + overflow.length];
    overflow.slice(0, 5).forEach(function (i) { notes.push('⚠️ «' + String(i.label || 'عنصر').slice(0, 30) + '» بيفيض ' + (i.scrollW - i.clientW) + 'px'); });
    if (!overflow.length) notes.push('مفيش فيض ✓ — النص بيتلفّ صح عند خط أكبر');
    else notes.push('الإصلاح: word-wrap:anywhere للنصوص الطويلة + min-width:0 في الحاويات المرنة');
    return { ok: true, score: score, checked: items.length, overflowCount: overflow.length, notes: notes };
  };

  // 296) تحميل الأصول: متسلسل (كل ملف يستنى اللي قبله) مقابل متوازٍ
  // (6 اتصالات) — الفرق هو زمن أول رسمة فعليًا.
  L.waterfall = function (assetsText, rttMs, mbps) {
    var sizes = digits(String(assetsText || '')).split(/[\s,،\n]+/).map(Number).filter(function (n) { return n > 0; });
    if (!sizes.length) return { ok: false, notes: ['اكتب أحجام الملفات بالكيلوبايت مفصولة بفواصل — مثال: 90, 45, 120, 30'] };
    var rtt = Number(rttMs) || 80, bw = Number(mbps) || 10;
    if (rtt < 1 || rtt > 2000 || bw <= 0 || bw > 1000) return { ok: false, notes: ['زمن الرحلة 1–2000ms والسرعة 0.1–1000Mbps'] };
    var msPerKB = 8 / bw; // 1 KB at bw Mbps takes 8/bw ms
    var serial = sizes.reduce(function (a, kb) { return a + rtt + kb * msPerKB; }, 0);
    var parallel = 0, lanes = [0, 0, 0, 0, 0, 0];
    sizes.slice().sort(function (a, b) { return b - a; }).forEach(function (kb) {
      var i = lanes.indexOf(Math.min.apply(null, lanes));
      lanes[i] += rtt + kb * msPerKB;
    });
    parallel = Math.max.apply(null, lanes);
    var totalKB = sizes.reduce(function (a, b) { return a + b; }, 0);
    var saved = Math.round((1 - parallel / serial) * 100);
    var score = parallel <= 1000 ? 10 : parallel <= 2000 ? 8 : parallel <= 3500 ? 6 : parallel <= 6000 ? 4 : 2;
    var notes = [
      'أصول: ' + sizes.length + ' ملف — إجمالي ' + totalKB + 'KB',
      'تحميل متسلسل: ' + Math.round(serial) + 'ms',
      'تحميل متوازٍ (6 اتصالات): ' + Math.round(parallel) + 'ms — توفير ' + saved + '%',
      parallel > 2000 ? '⚠️ فوق ثانيتين — اجمع الملفات الصغيرة، أجّل غير الحرج، واضغط الأكبر (' + Math.max.apply(null, sizes) + 'KB)' : 'داخل ميزانية ثانيتين ✓'
    ];
    return { ok: true, score: score, totalKB: totalKB, serialMs: Math.round(serial), parallelMs: Math.round(parallel), savedPct: saved, notes: notes };
  };

  // 297) سطور الصوت من غير إشارات أداء بتتقرأ بنغمة واحدة. الفاحص يلاقي
  // السطور الطويلة الخالية من علامات همس/غضب/حزن/دهشة ويقترح وسمًا.
  var EMO_TAGS = ['[همس]', '[غضب]', '[حزن]', '[دهشة]', '[فرح]', '[خوف]', '[هدوء]', '[حماس]', '[سخرية]', '[بكاء]'];
  var EMO_CUES = [
    { tag: '[غضب]', cues: ['صرخ', 'زعق', 'غضب', 'عصب', 'هدد'] },
    { tag: '[همس]', cues: ['همس', 'سر', 'بهدوء', 'من غير ما حد يسمع'] },
    { tag: '[حزن]', cues: ['بكي', 'عيط', 'حزن', 'دموع', 'مات', 'فراق'] },
    { tag: '[دهشة]', cues: ['اتصدم', 'مصدقش', 'فجأة', 'مفاجأة', 'ازاي'] },
    { tag: '[خوف]', cues: ['خاف', 'رعب', 'ارتعش', 'قلبه وقف'] }
  ];
  L.emotionTags = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق سطور الصوت (سطر لكل مقطع) — هفحص إشارات الأداء'] };
    var tagged = 0, suggestions = [], flatLong = 0;
    ls.forEach(function (ln, i) {
      var hasTag = EMO_TAGS.some(function (tg) { return ln.indexOf(tg) !== -1; });
      if (hasTag) { tagged++; return; }
      var n = normAr(ln);
      var sug = null;
      EMO_CUES.forEach(function (e) { if (!sug && hasAny(n, e.cues)) sug = e.tag; });
      var wc = words(ln).length;
      if (sug) suggestions.push('سطر ' + (i + 1) + ': جرّب ' + sug + ' — «' + ln.slice(0, 40) + '…»');
      else if (wc > 12) { flatLong++; suggestions.push('سطر ' + (i + 1) + ' طويل (' + wc + ' كلمة) من غير إشارة أداء — قسّمه أو وسمه'); }
    });
    var coverage = Math.round(tagged / ls.length * 100);
    var score = clamp10(4 + coverage / 20 - flatLong);
    if (tagged === ls.length) score = 10;
    var notes = ['سطور: ' + ls.length + ' — موسومة بإشارة أداء: ' + tagged + ' (' + coverage + '%)'];
    suggestions.slice(0, 6).forEach(function (s) { notes.push('• ' + s); });
    if (coverage < 30) notes.push('⚠️ أغلب السطور هتتقرأ بنغمة واحدة — وسم كل مقطع شعوري قبل التوليد');
    else if (coverage >= 70) notes.push('تغطية أداء كويسة ✓ — الصوت هيتحرك مع القصة');
    return { ok: true, score: score, total: ls.length, tagged: tagged, coverage: coverage, suggestions: suggestions, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  // ---- UI ----
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta56panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 291–297'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { closePanel(); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) closePanel(); });
  document.body.appendChild(wrap);

  var openerEl = null;
  function openPanel() {
    openerEl = document.activeElement || null;
    wrap.classList.add('open');
    var first = wrap.querySelector('textarea, input, button');
    if (first) setTimeout(function () { try { first.focus(); } catch (e) {} }, 60);
  }
  function closePanel() {
    wrap.classList.remove('open');
    if (openerEl && document.contains(openerEl)) { try { openerEl.focus(); } catch (e) {} }
    openerEl = null;
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !wrap.classList.contains('open')) return;
    var openPanels = document.querySelectorAll('.ta22panel.open');
    if (openPanels.length && openPanels[openPanels.length - 1] !== wrap) return;
    closePanel();
  });

  function tool(title, build) {
    var s = el('div'); s.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:12px 0';
    s.appendChild(el('h4', null, title)); build(s); body.appendChild(s); return s;
  }
  function out(s) { var o = el('div'); o.style.cssText = 'font-size:13px;line-height:1.7;white-space:pre-wrap;margin-top:6px'; s.appendChild(o); return o; }
  function notesText(r) { return r.notes.map(function (n) { return '• ' + n; }).join('\n'); }
  function scored(o, r) { o.textContent = r.ok && typeof r.score === 'number' ? ('[' + r.score + '/10]\n' + notesText(r)) : notesText(r); }

  tool('291) تحديد الادعاء (أرقام ولا انطباعات؟)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق الادعاء — هعدّ المعمّمات المبهمة (أغلب/دايمًا/كتير) مقابل الأرقام'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'قيس التحديد'); var o = out(s);
    b.onclick = function () { scored(o, L.claimSpecificity(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('292) تباين نص الغلاف', function (s) {
    var fg = el('input'); fg.placeholder = 'لون النص هيكس — مثال: #FFD700';
    var bg = el('input'); bg.placeholder = 'لون الخلفية هيكس — مثال: #10131f';
    var b = el('button', 'ta22btn primary', 'احسب التباين'); var o = out(s);
    b.onclick = function () { scored(o, L.contrastRatio(fg.value, bg.value)); };
    s.appendChild(fg); s.appendChild(bg); s.appendChild(b);
  });

  tool('293) منسّق الاستشهاد بالمصدر', function (s) {
    var ti = el('input'); ti.placeholder = 'عنوان المصدر';
    var si = el('input'); si.placeholder = 'الموقع/الجهة (اختياري — هيتاخد من الرابط)';
    var da = el('input'); da.placeholder = 'التاريخ — مثال: 2026-12-16';
    var ur = el('input'); ur.placeholder = 'الرابط https://…';
    var b = el('button', 'ta22btn primary', 'ابنِ سطر المصدر'); var o = out(s);
    b.onclick = function () {
      var r = L.citationFormatter(ti.value, si.value, da.value, ur.value); scored(o, r);
      if (r.ok) copy(r.line, 'سطر المصدر اتنسخ ✓');
    };
    s.appendChild(ti); s.appendChild(si); s.appendChild(da); s.appendChild(ur); s.appendChild(b);
  });

  tool('294) مخطط منحنى الإيقاع', function (s) {
    var d = el('input'); d.placeholder = 'المدة المستهدفة بالثواني — مثال: 60';
    var t = el('textarea'); t.placeholder = 'النص (اختياري) — هقارنه بميزانية كلمات كل مقطع'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'خطط الإيقاع'); var o = out(s);
    b.onclick = function () { scored(o, L.paceCurve(d.value, t.value)); };
    s.appendChild(d); s.appendChild(t); s.appendChild(b);
  });

  tool('295) فحص فيض الخط الكبير (حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص شاشتي بخط 130%'); var o = out(s);
    b.onclick = function () {
      var chat = document.getElementById('chat');
      if (!chat) { o.textContent = '• منطقة الشات مش ظاهرة دلوقتي — افتح الشات وجرّب تاني'; return; }
      var prev = chat.style.fontSize;
      chat.style.fontSize = '130%';
      var sample = [];
      var els = chat.querySelectorAll('.msg, p, div');
      for (var i = 0; i < els.length && sample.length < 60; i++) {
        var e = els[i];
        if (e.clientWidth > 40) sample.push({ label: (e.textContent || '').trim().slice(0, 30), scrollW: e.scrollWidth, clientW: e.clientWidth });
      }
      chat.style.fontSize = prev;
      scored(o, L.fontScaleAudit(sample));
    };
    s.appendChild(b);
  });

  tool('296) مقدّر تحميل الشلال', function (s) {
    var a = el('input'); a.placeholder = 'أحجام الملفات KB مفصولة بفواصل — مثال: 90, 45, 120, 30';
    var r = el('input'); r.placeholder = 'زمن الرحلة ms (افتراضي 80) — 4G ≈ 80، 3G ≈ 200';
    var v = el('input'); v.placeholder = 'السرعة Mbps (افتراضي 10)';
    var b = el('button', 'ta22btn primary', 'احسب التحميل'); var o = out(s);
    b.onclick = function () { scored(o, L.waterfall(a.value, r.value, v.value)); };
    s.appendChild(a); s.appendChild(r); s.appendChild(v); s.appendChild(b);
  });

  tool('297) فاحص وسوم أداء الصوت', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق سطور الصوت — سطر لكل مقطع، والوسوم زي [همس] [غضب]'; t.style.minHeight = '100px';
    var b = el('button', 'ta22btn primary', 'افحص الوسوم'); var o = out(s);
    b.onclick = function () { scored(o, L.emotionTags(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta56drawerSec')) return;
    var sec = el('div'); sec.id = 'ta56drawerSec';
    sec.appendChild(el('strong', null, '🛠️ أدوات 291–297'));
    var b = el('button', 'ta22btn', '🛠️ تحديد ادعاء + تباين غلاف + استشهاد + إيقاع + خط كبير + شلال + وسوم صوت');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta56 = L;
})();
