// ta-pro52-v1 — hourly 2026-12-16: items 260-266
// 260 answer structure checker (quality: answer-first, breaks, close),
// 261 subtitle reading-speed CPS checker (production: chars/sec per cue),
// 262 first-3-seconds hook timer (production: incident inside 3s),
// 263 thumb-zone live auditor (mobile UX: one-hand reach on device),
// 264 Arabic number-to-words for narration (tools: digits -> spoken words),
// 265 download-time estimator (speed: size x connection -> seconds),
// 266 platform title truncation preview (production: YT/FB/TT/IG cuts).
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
  function sentences(s) {
    return String(s || '').split(/[.!؟?\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
  }

  // 260) A good answer leads with the answer, breaks long text into
  // readable chunks, uses lists for enumerations, and closes with a
  // next step. Measure those four structural habits /10.
  var FLUFF_OPEN = /^(سؤال جميل|سؤال رائع|سؤال مهم|شكرا على سؤالك|شكراً على سؤالك|طبعا|طبعاً|بالتاكيد|بالتأكيد|great question|thanks for asking|of course)/i;
  var CLOSE_ACT = /(الخطوه الجايه|الخطوة الجاية|الخطوه التاليه|الخطوة التالية|جرب|جرّب|ابدأ|ابدا|قول لي|قولي|ابعت|اختار|next step|try|start by|tell me)/i;
  L.answerStructure = function (answer) {
    var a = String(answer || '').trim();
    var ss = sentences(a);
    if (ss.length < 2 || words(a).length < 12) {
      return { ok: false, notes: ['الصق رد كامل (جملتين+ و12 كلمة+) عشان أقيس بنيته'] };
    }
    var notes = [], score = 0;
    var first = ss[0];
    var fluff = FLUFF_OPEN.test(normAr(first)) || FLUFF_OPEN.test(first);
    var firstWords = words(first).length;
    var leadOk = !fluff && firstWords >= 3 && firstWords <= 30;
    if (leadOk) { score += 3; notes.push('الافتتاحية بتجاوب على طول من غير مقدمات ✓'); }
    else if (fluff) notes.push('⚠️ الافتتاحية مجاملة/حشو («سؤال جميل»...) — ابدأ بالإجابة نفسها');
    else notes.push('⚠️ أول جملة ' + firstWords + ' كلمة — الإجابة المباشرة بتكون 3–30 كلمة في أول سطر');
    var paras = a.split(/\n\s*\n/).filter(function (p) { return p.trim(); });
    var wall = paras.some(function (p) { return words(p).length > 120; });
    if (!wall) { score += 2; notes.push('مفيش حيطة نص — الفقرات مقسمة (' + paras.length + ' فقرة) ✓'); }
    else notes.push('⚠️ في فقرة فوق 120 كلمة من غير تقسيم — قسّمها كل 60–80 كلمة');
    var listLines = a.split('\n').filter(function (l) { return /^\s*([-*•·]|\d+[.)\-]|[١-٩][.)\-])\s+/.test(l); }).length;
    var enumWords = (normAr(a).match(/(اولا|ثانيا|ثالثا|رابعا|اولا،|first|second|third)/g) || []).length;
    if (listLines >= 2) { score += 2; notes.push('التعداد في قائمة واضحة (' + listLines + ' سطر) ✓'); }
    else if (enumWords >= 2) notes.push('⚠️ في تعداد (أولًا/ثانيًا...) مدفون في فقرة — حوّله لقائمة نقطية');
    else { score += 2; notes.push('مفيش تعداد محتاج قائمة ✓'); }
    var last = ss[ss.length - 1];
    if (CLOSE_ACT.test(normAr(last)) || CLOSE_ACT.test(last)) { score += 2; notes.push('الخاتمة فيها خطوة تالية واضحة ✓'); }
    else notes.push('⚠️ الخاتمة من غير خطوة تالية — اختم بـ«الخطوة الجاية: ...» أو سؤال واحد');
    var totalW = words(a).length;
    if (totalW <= 400) { score += 1; notes.push('الطول مناسب (' + totalW + ' كلمة) ✓'); }
    else notes.push('الرد طويل (' + totalW + ' كلمة) — لو مش مطلوب بالتفصيل، اختصره للنصف');
    return { ok: true, score: Math.min(10, score), leadOk: leadOk, paragraphs: paras.length, listLines: listLines, totalWords: totalW, notes: notes };
  };

  // 261) Burned subtitles fail when the viewer cannot finish reading
  // before the cue disappears. CPS = chars per second on screen.
  // Adult comfort ≤17 CPS, kids ≤13. Input: one cue per line as
  // "seconds | text" or "text | seconds"; bare text assumes 2s.
  L.subtitleCps = function (input, kids) {
    var lines = String(input || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    if (!lines.length) return { ok: false, notes: ['الصق سطور الترجمة — كل سطر: «ثواني | النص» أو النص بس (هفترض ثانيتين)'] };
    var limit = kids ? 13 : 17;
    var cues = lines.map(function (l) {
      var parts = l.split('|').map(function (p) { return p.trim(); });
      var sec = 2, text = l;
      if (parts.length >= 2) {
        var a = parseFloat(digits(parts[0]).replace(',', '.')), b = parseFloat(digits(parts[1]).replace(',', '.'));
        if (!isNaN(a) && a > 0 && a <= 30) { sec = a; text = parts.slice(1).join(' | '); }
        else if (!isNaN(b) && b > 0 && b <= 30) { sec = b; text = parts[0]; }
      }
      var chars = text.replace(/\s+/g, ' ').trim().length;
      var cps = Math.round((chars / sec) * 10) / 10;
      return { text: text, sec: sec, chars: chars, cps: cps, pass: cps <= limit };
    });
    var bad = cues.filter(function (c) { return !c.pass; });
    var avg = Math.round((cues.reduce(function (s, c) { return s + c.cps; }, 0) / cues.length) * 10) / 10;
    var score = Math.round((cues.length - bad.length) / cues.length * 10);
    var notes = [];
    notes.push('الحد: ' + limit + ' حرف/ثانية (' + (kids ? 'أطفال' : 'كبار') + ') — المتوسط عندك ' + avg);
    notes.push('ناجح: ' + (cues.length - bad.length) + ' من ' + cues.length + ' سطر');
    bad.slice(0, 4).forEach(function (c) {
      var need = Math.ceil(c.chars / limit * 10) / 10;
      notes.push('⚠️ «' + c.text.slice(0, 40) + '» = ' + c.cps + ' CPS — محتاج ' + need + ' ثانية على الأقل أو اختصار النص');
    });
    if (!bad.length) notes.push('كل السطور مقروءة في وقتها ✓');
    return { ok: true, score: score, cues: cues, avgCps: avg, limit: limit, badCount: bad.length, notes: notes };
  };

  // 262) The retention contract: the incident must land inside the
  // first 3 seconds. At 2.4 words/sec that is ~7 spoken words.
  // Find the first incident verb / number / question and price it.
  var INCIDENT = /(دفع|دفعت|سرق|اتسرق|وقع|مات|هرب|صرخ|بكى|بكا|ضرب|كسر|اختفى|اختفي|لقى|لقي|فتح|قفل|جرى|جري|رجع|ساب|خد|اخد|باع|اشترى|اشتري|رفض|وافق|كذب|اعترف|حصل|وقع|ضاع|رجعله|دخل|خرج|سمع|شاف|لقيت|فجأه|فجأة|stole|died|ran|found|broke|paid|refused|cried|screamed|disappeared)/;
  L.hookTimer = function (script) {
    var ss = sentences(script);
    if (!ss.length || words(script).length < 5) {
      return { ok: false, notes: ['الصق أول سطور السكريبت (5 كلمات+) عشان أقيس أول 3 ثواني'] };
    }
    var all = words(script);
    var first3 = all.slice(0, 7);
    var first3Text = first3.join(' ');
    var hasIncident = INCIDENT.test(first3Text);
    var hasNumber = /\d/.test(digits(String(script).split(/\s+/).slice(0, 7).join(' ')));
    var hasQuestion = /[؟?]/.test(String(script).split('\n')[0] || '') || /(ليه|ازاي|إزاي|مين|فين|امتى|إمتى)/.test(first3Text);
    var pos = -1;
    for (var i = 0; i < all.length; i++) { if (INCIDENT.test(all[i])) { pos = i; break; } }
    var incidentSec = pos >= 0 ? Math.round((pos + 1) / 2.4 * 10) / 10 : null;
    var score = 0, notes = [];
    if (hasIncident) { score += 5; notes.push('الحادثة جوه أول 3 ثواني («' + first3Text.slice(0, 60) + '») ✓'); }
    else if (pos >= 0) notes.push('⚠️ الحادثة بتوصل عند الثانية ' + incidentSec + ' — قدّمها لأول 7 كلمات');
    else notes.push('⚠️ مفيش فعل حادثة واضح في البداية — ابدأ بفعل (دفع/سرق/وقع/رفض...)');
    if (hasNumber) { score += 2; notes.push('في رقم في أول 3 ثواني بيشد العين ✓'); }
    if (hasQuestion) { score += 2; notes.push('في سؤال مفتوح بدري بيفتح فضول ✓'); }
    if (words(ss[0]).length <= 9) { score += 1; notes.push('أول جملة قصيرة (' + words(ss[0]).length + ' كلمات) — بتتقال في نفَس واحد ✓'); }
    else notes.push('أول جملة ' + words(ss[0]).length + ' كلمة — الهوك بيحتاج ≤9 كلمات');
    if (score >= 8) notes.push('هوك قوي — المشاهد هيفهم الحادثة قبل ما يقلّب ✓');
    return { ok: true, score: Math.min(10, score), hasIncident: hasIncident, incidentSec: incidentSec, hasNumber: hasNumber, hasQuestion: hasQuestion, first3Words: first3, notes: notes };
  };

  // 263) One-hand reach: the thumb comfortably covers the bottom
  // 40% of the screen and the near side. Measure where the key
  // controls actually sit (live facts from the device).
  L.thumbZone = function (facts) {
    var f = facts || {};
    var h = Math.max(0, parseFloat(f.height) || 0);
    var w = Math.max(0, parseFloat(f.width) || 0);
    if (!h || !w) return { ok: false, notes: ['القياس بيشتغل على جهازك من الزرار — بيقرأ أماكن الأزرار الحقيقية'] };
    var controls = Array.isArray(f.controls) ? f.controls : [];
    if (!controls.length) return { ok: false, notes: ['ما لقيتش أزرار أقيسها — افتح الشات الأول'] };
    var zoneTop = h * 0.6;
    var rows = controls.map(function (c) {
      var cy = (parseFloat(c.top) || 0) + (parseFloat(c.height) || 0) / 2;
      var cx = (parseFloat(c.left) || 0) + (parseFloat(c.width) || 0) / 2;
      var inZone = cy >= zoneTop;
      var farSide = cx > w * 0.75 && f.rtl !== true ? true : (f.rtl === true && cx < w * 0.25);
      return { name: String(c.name || 'زر'), inZone: inZone, farSide: farSide, yPct: Math.round(cy / h * 100) };
    });
    var inCount = rows.filter(function (r) { return r.inZone; }).length;
    var score = Math.round(inCount / rows.length * 10);
    var notes = [];
    rows.forEach(function (r) {
      notes.push((r.inZone ? '✓ ' : '⚠️ ') + r.name + ' عند ' + r.yPct + '٪ من ارتفاع الشاشة' + (r.inZone ? ' — في منطقة الإبهام' : ' — بره منطقة الإبهام (تحت 60٪)'));
    });
    if (score === 10) notes.push('كل الأزرار الأساسية في متناول إبهام واحد ✓');
    else notes.push('الأزرار بره المنطقة بتتعب اليد الواحدة — قرّبها لتحت أو كبّر منطقة اللمس');
    return { ok: true, score: score, rows: rows, inZone: inCount, total: rows.length, notes: notes };
  };

  // 264) Narration speaks numbers as words. Convert digits to
  // Arabic spoken form (Egyptian-friendly فصحى مبسطة) up to millions,
  // so TTS lines read naturally instead of digit-by-digit.
  var ONES = ['صفر', 'واحد', 'اتنين', 'تلاتة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'تمانية', 'تسعة'];
  var TEENS = ['عشرة', 'حداشر', 'اتناشر', 'تلاتاشر', 'أربعتاشر', 'خمستاشر', 'ستاشر', 'سبعتاشر', 'تمنتاشر', 'تسعتاشر'];
  var TENS = ['', '', 'عشرين', 'تلاتين', 'أربعين', 'خمسين', 'ستين', 'سبعين', 'تمانين', 'تسعين'];
  var HUND = ['', 'مية', 'ميتين', 'تلاتمية', 'أربعمية', 'خمسمية', 'ستمية', 'سبعمية', 'تمنمية', 'تسعمية'];
  function under1000(n) {
    var parts = [];
    var h = Math.floor(n / 100), rest = n % 100;
    if (h) parts.push(HUND[h]);
    if (rest) {
      if (rest < 10) parts.push(ONES[rest]);
      else if (rest < 20) parts.push(TEENS[rest - 10]);
      else {
        var t = Math.floor(rest / 10), o = rest % 10;
        parts.push(o ? ONES[o] + ' و' + TENS[t] : TENS[t]);
      }
    }
    return parts.join(' و');
  }
  function numberWords(n) {
    n = Math.floor(Math.abs(n));
    if (n === 0) return 'صفر';
    var parts = [];
    var millions = Math.floor(n / 1000000), thousands = Math.floor((n % 1000000) / 1000), rest = n % 1000;
    if (millions) parts.push(millions === 1 ? 'مليون' : millions === 2 ? 'مليونين' : under1000(millions) + ' مليون');
    if (thousands) parts.push(thousands === 1 ? 'ألف' : thousands === 2 ? 'ألفين' : under1000(thousands) + ' ألف');
    if (rest) parts.push(under1000(rest));
    return parts.join(' و');
  }
  L.numberToWords = function (input) {
    var raw = digits(String(input == null ? '' : input)).replace(/,/g, '').trim();
    var m = raw.match(/-?\d+(\.\d+)?/);
    if (!m) return { ok: false, notes: ['اكتب رقم (مثال: 1400 أو 65.5) وأحوّله لكلمات منطوقة للتعليق الصوتي'] };
    var val = parseFloat(m[0]);
    var neg = val < 0;
    var intPart = Math.floor(Math.abs(val));
    var frac = Math.round((Math.abs(val) - intPart) * 100);
    var wordsOut = numberWords(intPart);
    if (frac) wordsOut += ' ونص' + (frac === 50 ? '' : ' (' + frac + ' من مية)');
    if (frac && frac !== 50) wordsOut = numberWords(intPart) + ' و' + numberWords(frac) + ' من مية';
    if (neg) wordsOut = 'سالب ' + wordsOut;
    var notes = [m[0] + ' ← «' + wordsOut + '»'];
    notes.push('استخدم الصيغة دي في سطر التعليق بدل الأرقام عشان الصوت ينطقها طبيعي');
    if (intPart >= 1000000) notes.push('رقم بالمليون — لو ده هدف المشاهدات، قول الرقم التقريبي في التعليق وخلي الدقيق في الوصف');
    return { ok: true, score: 10, value: val, words: wordsOut, notes: notes };
  };

  // 265) Sending a 30MB Short over a weak connection is where
  // deliveries die. Price the wait before pressing upload.
  var SPEEDS = { '2g': 0.05, '3g': 1.5, '4g': 12, '5g': 80, 'wifi': 40 };
  L.downloadTime = function (sizeMB, conn) {
    var size = parseFloat(digits(String(sizeMB == null ? '' : sizeMB)).replace(',', '.'));
    if (isNaN(size) || size <= 0) return { ok: false, notes: ['اكتب حجم الملف بالميجا (مثال: 30)'] };
    var key = String(conn || '4g').toLowerCase().replace(/\s+/g, '');
    var mbps = SPEEDS[key] || SPEEDS['4g'];
    var sec = Math.round(size * 8 / mbps * 10) / 10;
    var rows = Object.keys(SPEEDS).map(function (k) {
      return { conn: k, mbps: SPEEDS[k], sec: Math.round(size * 8 / SPEEDS[k] * 10) / 10 };
    });
    var score = sec <= 10 ? 10 : sec <= 30 ? 8 : sec <= 60 ? 6 : sec <= 180 ? 4 : sec <= 600 ? 2 : 0;
    var notes = [];
    notes.push(size + 'MB على ' + key.toUpperCase() + ' (' + mbps + 'Mbps) ≈ ' + sec + ' ثانية');
    notes.push('المقارنة: ' + rows.map(function (r) { return r.conn.toUpperCase() + ' ' + r.sec + 'ث'; }).join(' — '));
    if (sec > 180) notes.push('⚠️ فوق 3 دقايق — اضغط الفيديو أو استنى WiFi قبل الرفع');
    else if (sec > 60) notes.push('رفع بطيء نسبيًا — خليه شغال في الخلفية وما تقفلش التطبيق');
    else notes.push('رفع سريع — ابعت على طول ✓');
    return { ok: true, score: score, sizeMB: size, conn: key, sec: sec, rows: rows, notes: notes };
  };

  // 266) Each platform cuts titles at a different point. Preview
  // exactly what survives on YouTube/Facebook/TikTok/Instagram.
  var LIMITS = [
    { platform: 'YouTube', limit: 100, feedCut: 50 },
    { platform: 'Facebook', limit: 200, feedCut: 80 },
    { platform: 'TikTok', limit: 2200, feedCut: 70 },
    { platform: 'Instagram', limit: 2200, feedCut: 60 }
  ];
  L.titleTruncation = function (title) {
    var t = String(title || '').trim();
    if (t.length < 5) return { ok: false, notes: ['الصق العنوان (5 حروف+) عشان أعاين قصّه على كل منصة'] };
    var rows = LIMITS.map(function (L2) {
      var overLimit = t.length > L2.limit;
      var feed = t.length > L2.feedCut ? t.slice(0, L2.feedCut) + '…' : t;
      return { platform: L2.platform, limit: L2.limit, feedCut: L2.feedCut, overLimit: overLimit, feedPreview: feed, cutInFeed: t.length > L2.feedCut };
    });
    var overCount = rows.filter(function (r) { return r.overLimit; }).length;
    var feedCutCount = rows.filter(function (r) { return r.cutInFeed; }).length;
    var score = overCount ? 3 : (feedCutCount >= 3 ? 6 : feedCutCount >= 1 ? 8 : 10);
    var notes = [];
    notes.push('طول العنوان: ' + t.length + ' حرف');
    rows.forEach(function (r) {
      notes.push(r.platform + ': ' + (r.overLimit ? '⚠️ فوق الحد (' + r.limit + ') — هيترفض أو يتقص غصب' : 'جوه الحد (' + r.limit + ')') + ' — في الفيد بيظهر: «' + r.feedPreview.slice(0, 90) + '»');
    });
    if (feedCutCount) notes.push('الفضول لازم يبقى في أول ' + Math.min.apply(null, rows.map(function (r) { return r.feedCut; })) + ' حرف عشان ينجو من قص كل المنصات');
    if (score === 10) notes.push('العنوان بيظهر كامل في فيد كل المنصات ✓');
    return { ok: true, score: score, length: t.length, rows: rows, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta52panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 260–266'); h.style.flex = '1';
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
  function scored(o, r) { o.textContent = r.ok ? ('[' + r.score + '/10]\n' + notesText(r)) : notesText(r); }

  tool('260) فاحص بنية الرد (الإجابة أولًا)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق أي رد — هفحص الافتتاحية والتقسيم والقوائم والخاتمة'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'افحص البنية'); var o = out(s);
    b.onclick = function () { scored(o, L.answerStructure(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('261) سرعة قراءة الترجمة (CPS)', function (s) {
    var t = el('textarea'); t.placeholder = 'كل سطر: ثواني | نص الترجمة (أو النص بس = ثانيتين)'; t.style.minHeight = '90px';
    var k = el('label'); var kc = el('input'); kc.type = 'checkbox'; k.appendChild(kc); k.appendChild(document.createTextNode(' محتوى أطفال (حد 13)'));
    var b = el('button', 'ta22btn primary', 'احسب CPS'); var o = out(s);
    b.onclick = function () { scored(o, L.subtitleCps(t.value, kc.checked)); };
    s.appendChild(t); s.appendChild(k); s.appendChild(b);
  });

  tool('262) مؤقّت هوك أول 3 ثواني', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق أول سطور السكريبت — الحادثة لازم توصل في أول 7 كلمات'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'قيس الهوك'); var o = out(s);
    b.onclick = function () { scored(o, L.hookTimer(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('263) تدقيق منطقة الإبهام (قياس حي)', function (s) {
    s.appendChild(el('div', null, 'بيقيس أماكن أزرار الإرسال والمايك والدرج فعليًا على شاشتك.'));
    var b = el('button', 'ta22btn primary', 'دقّق الإبهام'); var o = out(s);
    b.onclick = function () {
      function rectOf(sel, name) {
        var e = document.querySelector(sel); if (!e) return null;
        var r = e.getBoundingClientRect();
        return { name: name, top: r.top, left: r.left, width: r.width, height: r.height };
      }
      var controls = [rectOf('#send', 'زر الإرسال'), rectOf('#mic', 'زر المايك'), rectOf('#taDrawerBtn', 'زر الأدوات 🧰'), rectOf('#input', 'خانة الكتابة')].filter(Boolean);
      scored(o, L.thumbZone({ width: window.innerWidth, height: window.innerHeight, rtl: document.documentElement.dir === 'rtl' || document.dir === 'rtl', controls: controls }));
    };
    s.appendChild(b);
  });

  tool('264) الأرقام بالكلمات للتعليق الصوتي', function (s) {
    var t = el('input'); t.placeholder = 'مثال: 1400 أو 65.5'; t.inputMode = 'decimal';
    var b = el('button', 'ta22btn primary', 'حوّل لكلمات'); var o = out(s);
    b.onclick = function () {
      var r = L.numberToWords(t.value);
      o.textContent = r.ok ? notesText(r) : notesText(r);
      if (r.ok) copy(r.words, 'الصيغة المنطوقة اتنسخت ✓');
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('265) مقدّر زمن الرفع والتنزيل', function (s) {
    var t = el('input'); t.placeholder = 'حجم الملف بالميجا (مثال: 30)'; t.inputMode = 'decimal';
    var c = el('input'); c.placeholder = 'الاتصال: 3g / 4g / 5g / wifi (افتراضي 4g)';
    var b = el('button', 'ta22btn primary', 'قدّر الزمن'); var o = out(s);
    b.onclick = function () { scored(o, L.downloadTime(t.value, c.value || '4g')); };
    s.appendChild(t); s.appendChild(c); s.appendChild(b);
  });

  tool('266) معاينة قص العنوان على المنصات', function (s) {
    var t = el('input'); t.placeholder = 'الصق عنوان الفيديو';
    var b = el('button', 'ta22btn primary', 'عاين القص'); var o = out(s);
    b.onclick = function () { scored(o, L.titleTruncation(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta52drawerSec')) return;
    var sec = el('div'); sec.id = 'ta52drawerSec';
    sec.appendChild(el('strong', null, '🛠️ أدوات 260–266'));
    var b = el('button', 'ta22btn', '🛠️ بنية رد + CPS ترجمة + هوك 3 ثواني + إبهام + أرقام بالكلمات + زمن رفع + قص عنوان');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta52 = L;
})();
