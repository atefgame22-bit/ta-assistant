// ta-pro63-v1 — hourly 2026-12-16: items 305-311
// 305 filler/repetition detector (quality: حشو وتكرار في النص),
// 306 publish-slot spacing planner (production: تباعد مواعيد النشر),
// 307 research source-diversity checker (browsing: تنوع المصادر),
// 308 request-batching latency estimator (speed: تجميع الطلبات),
// 309 story-beat completeness checker (production: اكتمال ضربات القصة),
// 310 kids narration simplicity checker (quality: بساطة نص الأطفال 3-6),
// 311 live chat contrast audit (interface: تباين فقاعات الشات على الجهاز).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro63-v1';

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
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.]/g, '')); return isNaN(n) ? null : n; }

  // 305) كاشف الحشو والتكرار: كلمات حشو مصرية شائعة + أكتر كلمات
  // محتوى مكررة. الحشو فوق 6% بيبطّأ الإيقاع ويضعف الاحتفاظ.
  var FILLER = ['يعني', 'كده', 'كدا', 'اصلا', 'أصلا', 'بقى', 'بقي', 'هو', 'هي', 'ده', 'دي', 'كمان', 'برضه', 'برضو', 'جدا', 'أوي', 'اوي', 'خالص', 'طبعا', 'طبعاً', 'مثلا', 'مثلاً', 'زي', 'كأن', 'علشان', 'عشان', 'بس'];
  var STOP = ['في', 'من', 'على', 'الى', 'إلى', 'عن', 'ان', 'أن', 'إن', 'ما', 'لا', 'لم', 'لن', 'هو', 'هي', 'كان', 'كانت', 'مع', 'بعد', 'قبل', 'عند', 'لدى', 'بين', 'غير', 'كل', 'اي', 'أي', 'ذو', 'ذات', 'هذا', 'هذه', 'ذلك', 'تلك', 'التي', 'الذي', 'لها', 'له', 'بها', 'به', 'فيها', 'فيه', 'عليها', 'عليه', 'منها', 'منه', 'لهم', 'أو', 'او', 'ثم', 'قد', 'لقد', 'لو', 'اذا', 'إذا', 'حتى', 'كي', 'لأن', 'لان'];
  L.fillerScan = function (text) {
    var ws = words(text);
    if (ws.length < 20) return { ok: false, notes: ['الصق نصًا من 20 كلمة على الأقل — هقيس الحشو والتكرار'] };
    var fillerSet = {}; FILLER.forEach(function (f) { fillerSet[normAr(f)] = 1; });
    var stopSet = {}; STOP.forEach(function (f) { stopSet[normAr(f)] = 1; });
    var fillerCount = 0, fillerHits = {};
    var freq = {};
    ws.forEach(function (w) {
      if (fillerSet[w]) { fillerCount++; fillerHits[w] = (fillerHits[w] || 0) + 1; }
      if (!stopSet[w] && w.length > 2) freq[w] = (freq[w] || 0) + 1;
    });
    var fillerPct = Math.round(fillerCount / ws.length * 1000) / 10;
    var top = Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, 5)
      .map(function (w) { return { w: w, n: freq[w] }; });
    var topFiller = Object.keys(fillerHits).sort(function (a, b) { return fillerHits[b] - fillerHits[a]; }).slice(0, 4)
      .map(function (w) { return w + '×' + fillerHits[w]; });
    var overused = top.filter(function (t) { return t.n >= Math.max(4, ws.length * 0.04); });
    var score = clamp10(10 - Math.max(0, fillerPct - 3) * 0.8 - overused.length * 1.5);
    var notes = ['كلمات: ' + ws.length + ' — حشو: ' + fillerCount + ' (' + fillerPct + '%)'];
    if (topFiller.length) notes.push('أكتر حشو: ' + topFiller.join('، '));
    notes.push(fillerPct > 6 ? '⚠️ الحشو فوق 6% — احذف نصه وهتلاقي الإيقاع شدّ' : 'نسبة الحشو في الحد الآمن (≤6%) ✓');
    notes.push('أكتر كلمات محتوى: ' + top.map(function (t) { return t.w + '×' + t.n; }).join('، '));
    if (overused.length) notes.push('⚠️ تكرار زائد: ' + overused.map(function (t) { return t.w; }).join('، ') + ' — بدّل بمرادف أو ضمير');
    return { ok: true, score: score, fillerPct: fillerPct, top: top, notes: notes };
  };

  // 306) مخطط تباعد النشر: مواعيد المنصات في نفس اليوم — أي موعدين
  // أقرب من 30 دقيقة بيتنافسوا على نفس دفعة الجمهور وبيصعّبوا القياس.
  function parseTime(s) {
    var m = digits(String(s || '')).match(/(\d{1,2})[:.](\d{2})/);
    if (!m) return null;
    var h = parseInt(m[1], 10), mi = parseInt(m[2], 10);
    if (h > 23 || mi > 59) return null;
    return h * 60 + mi;
  }
  function fmtTime(mins) {
    var h = Math.floor(mins / 60) % 24, m = mins % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }
  L.slotSpacing = function (text) {
    var slots = [];
    lines(text).forEach(function (ln) {
      var t = parseTime(ln);
      if (t == null) return;
      var name = ln.replace(/[\d٠-٩۰-۹]{1,2}[:.][\d٠-٩۰-۹]{2}/, '').replace(/[|\-–—:]/g, ' ').trim() || 'منصة';
      slots.push({ name: name, t: t });
    });
    if (slots.length < 2) return { ok: false, notes: ['سطر لكل موعد: المنصة | الوقت — مثال: يوتيوب | 19:00'] };
    slots.sort(function (a, b) { return a.t - b.t; });
    var clashes = [];
    for (var i = 1; i < slots.length; i++) {
      var gap = slots[i].t - slots[i - 1].t;
      if (gap < 30) clashes.push({ a: slots[i - 1], b: slots[i], gap: gap });
    }
    var span = slots[slots.length - 1].t - slots[0].t;
    var score = clamp10(10 - clashes.length * 3 - (span < 60 ? 2 : 0));
    var notes = ['المواعيد مرتبة: ' + slots.map(function (s) { return s.name + ' ' + fmtTime(s.t); }).join(' ← ')];
    notes.push('مدى اليوم: ' + Math.floor(span / 60) + 'س ' + (span % 60) + 'د من أول لآخر نشر');
    if (clashes.length) clashes.forEach(function (c) {
      notes.push('⚠️ ' + c.a.name + ' و' + c.b.name + ' بينهم ' + c.gap + ' دقيقة بس — زحزح ' + c.b.name + ' لـ ' + fmtTime(c.a.t + 45) + ' على الأقل');
    });
    else notes.push('كل المواعيد متباعدة 30+ دقيقة ✓ — القياس لكل منصة نضيف');
    return { ok: true, score: score, slots: slots, clashes: clashes, notes: notes };
  };

  // 307) تنوع مصادر البحث: بحث معتمد على دومين واحد = نقطة عمى.
  // بيحسب الدومينات الفريدة، حصة أكبر مصدر، ووجود مصدر أولي.
  L.sourceDiversity = function (text) {
    var urls = String(text || '').match(/https?:\/\/[^\s<>"']+/gi) || [];
    if (urls.length < 2) return { ok: false, notes: ['الصق روابط نتائج البحث (رابطين على الأقل) — هقيس تنوع المصادر'] };
    var hosts = {};
    var primary = 0;
    urls.forEach(function (u) {
      var h = (u.match(/^https?:\/\/([^\/:?#]+)/i) || [])[1] || '';
      h = h.toLowerCase().replace(/^www\./, '');
      if (!h) return;
      hosts[h] = (hosts[h] || 0) + 1;
      if (/\.(gov|edu|org)(\.|$)/.test(h) || /(youtube|youtu\.be|wikipedia)/.test(h)) primary++;
    });
    var domains = Object.keys(hosts);
    var topHost = domains.sort(function (a, b) { return hosts[b] - hosts[a]; })[0];
    var topShare = Math.round(hosts[topHost] / urls.length * 100);
    var score = clamp10(2 + Math.min(5, domains.length) + (primary > 0 ? 2 : 0) - (topShare > 60 ? 3 : topShare > 40 ? 1 : 0));
    var notes = ['روابط: ' + urls.length + ' — دومينات فريدة: ' + domains.length];
    notes.push('أكبر مصدر: ' + topHost + ' (' + topShare + '%)' + (topShare > 60 ? ' ⚠️ اعتماد زائد على مصدر واحد' : ' ✓'));
    notes.push(primary > 0 ? 'مصادر أولية/مرجعية: ' + primary + ' ✓' : '⚠️ مفيش مصدر أولي (حكومي/تعليمي/منظمة/منصة أصلية) — دوّر على واحد');
    if (domains.length < 3) notes.push('⚠️ التنوع ضعيف — أضف دومينين مختلفين على الأقل قبل ما تبني قرار');
    return { ok: true, score: score, domains: domains.length, topShare: topShare, primary: primary, notes: notes };
  };

  // 308) مقدّر تجميع الطلبات: N طلب شبكة متسلسل مقابل دفعات متوازية.
  // النموذج: كل طلب = RTT + زمن نقل، والدفعات بتتقسم على قنوات.
  L.batchLatency = function (count, rttMs, payloadKB, mbps, lanes) {
    var n = num(count), rtt = num(rttMs), kb = num(payloadKB), bw = num(mbps), ln = num(lanes);
    if (n == null || n < 1) return { ok: false, notes: ['اكتب عدد الطلبات — مثال: 12 طلب، RTT 120ms، 40KB للطلب، 20Mbps، 4 قنوات'] };
    if (rtt == null || rtt < 0) rtt = 120;
    if (kb == null || kb < 0) kb = 40;
    if (bw == null || bw <= 0) bw = 20;
    if (ln == null || ln < 1) ln = 4;
    ln = Math.min(Math.round(ln), Math.round(n));
    var perReq = rtt + (kb * 8 / (bw * 1000)) * 1000;
    var serial = Math.round(n * perReq);
    var rounds = Math.ceil(n / ln);
    var parallel = Math.round(rounds * perReq);
    var savedPct = serial > 0 ? Math.round((1 - parallel / serial) * 100) : 0;
    var score = clamp10(3 + savedPct / 14);
    var notes = ['زمن الطلب الواحد: ' + Math.round(perReq) + 'ms (RTT ' + rtt + ' + نقل ' + Math.round(perReq - rtt) + 'ms)'];
    notes.push('متسلسل: ' + serial + 'ms — متوازي (' + ln + ' قنوات، ' + rounds + ' جولات): ' + parallel + 'ms');
    notes.push('التوفير: ' + savedPct + '%' + (savedPct >= 50 ? ' ✓ التجميع بيفرق جامد هنا' : ' — الفرق محدود، راجع حجم الحمولة'));
    if (rtt > perReq * 0.7) notes.push('العنق هو الـ RTT مش الحجم — قلّل عدد الطلبات نفسها (دمج/كاش) قبل ما تزود قنوات');
    return { ok: true, score: score, serialMs: serial, parallelMs: parallel, savedPct: savedPct, notes: notes };
  };

  // 309) اكتمال ضربات القصة: بداية/حدث/تصعيد/تويست/خاتمة. كل ضربة
  // ليها علامات لغوية؛ الغايبة بتتسمّى عشان تتصلح قبل التوليد.
  var BEATS = [
    { id: 'setup', name: 'تمهيد (شخصية + عالم)', marks: ['كان', 'عايش', 'بيشتغل', 'كل يوم', 'في حي', 'في قرية', 'في مدينة', 'اسمه', 'اسمها'] },
    { id: 'incident', name: 'حدث محرّك', marks: ['فجأة', 'فجاه', 'لقي', 'لقى', 'اكتشف', 'حصل', 'وقع', 'جات', 'جاله', 'وصلته', 'ظهر'] },
    { id: 'escalation', name: 'تصعيد', marks: ['بس', 'لكن', 'المشكلة', 'المشكله', 'زاد', 'كبر', 'اتعقد', 'رفض', 'هدد', 'خاف', 'قرر'] },
    { id: 'twist', name: 'تويست', marks: ['اتضح', 'المفاجأة', 'المفاجاه', 'في الحقيقة', 'طلع', 'اكتشفت', 'سر', 'محدش كان يعرف'] },
    { id: 'payoff', name: 'خاتمة/حسم', marks: ['في الآخر', 'في الاخر', 'أخيرا', 'اخيرا', 'انتهى', 'رجع', 'سامح', 'اتعلم', 'فهم', 'سؤال', '؟'] }
  ];
  L.beatCompleteness = function (text) {
    var t = normAr(text);
    var ws = words(text);
    if (ws.length < 30) return { ok: false, notes: ['الصق نص القصة (30+ كلمة) — هفحص ضرباتها الخمسة'] };
    var found = [], missing = [];
    BEATS.forEach(function (b) {
      var hit = b.marks.some(function (m) { var nm = normAr(m); return nm.length > 1 && t.indexOf(nm) !== -1; });
      (hit ? found : missing).push(b.name);
    });
    var score = clamp10(found.length * 2);
    var notes = ['ضربات موجودة (' + found.length + '/5): ' + (found.join('، ') || 'لا شيء')];
    if (missing.length) notes.push('⚠️ ناقص: ' + missing.join('، ') + ' — دي أماكن التسريب قبل أي توليد');
    else notes.push('الهيكل كامل ✓ — راجع التوقيت بأداة موضع التويست (277)');
    notes.push('ملحوظة: العلامات لغوية تقريبية — حكم أذنك على النص هو النهائي');
    return { ok: true, score: score, found: found, missing: missing, notes: notes };
  };

  // 310) بساطة نص أطفال 3-6 (سلسلة تالة): جمل ≤7 كلمات، كلمات قصيرة،
  // فصحى بسيطة. الدرجة بتقيس قابلية طفل صغير للفهم من أول سماع.
  L.kidsSimplicity = function (text) {
    var raw = String(text || '').trim();
    if (raw.length < 30) return { ok: false, notes: ['الصق نص الحلقة (30+ حرف) — هقيس بساطته لسن 3-6'] };
    var sents = raw.split(/[.!؟?\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!sents.length) return { ok: false, notes: ['ما لقيتش جمل في النص'] };
    var totalW = 0, longSents = 0, longWords = 0, wordCount = 0;
    sents.forEach(function (s) {
      var w = words(s);
      totalW += w.length;
      if (w.length > 7) longSents++;
      w.forEach(function (x) { wordCount++; if (x.length > 7) longWords++; });
    });
    var avgSent = Math.round(totalW / sents.length * 10) / 10;
    var longWordPct = wordCount ? Math.round(longWords / wordCount * 100) : 0;
    var dialect = ['عايز', 'عاوز', 'كده', 'كدا', 'دلوقتي', 'علشان', 'عشان', 'هيروح', 'هايروح', 'مش', 'اوي', 'أوي'];
    var t = normAr(raw);
    var dialectHits = dialect.filter(function (d) { return t.indexOf(normAr(d)) !== -1; });
    var score = clamp10(10 - Math.max(0, avgSent - 5) * 1.2 - longWordPct * 0.08 - dialectHits.length);
    var notes = ['جمل: ' + sents.length + ' — متوسط الجملة: ' + avgSent + ' كلمة (هدف ≤7)'];
    notes.push(longSents ? '⚠️ ' + longSents + ' جملة أطول من 7 كلمات — قسّمها' : 'كل الجمل قصيرة ✓');
    notes.push('كلمات طويلة (>7 حروف): ' + longWordPct + '%' + (longWordPct > 10 ? ' ⚠️ بدّلها بأقصر' : ' ✓'));
    notes.push(dialectHits.length ? '⚠️ عامية في نص فصحى: ' + dialectHits.join('، ') : 'فصحى نظيفة من العامية الشائعة ✓');
    notes.push(score >= 8 ? 'مناسب لسن 3-6 من أول سماع ✓' : 'لسه تقيل على السن ده — بسّط قبل التسجيل');
    return { ok: true, score: score, avgSent: avgSent, longSents: longSents, longWordPct: longWordPct, dialectHits: dialectHits, notes: notes };
  };

  // 311) تباين فقاعات الشات الحي: بيقرأ ألوان الفقاعات الفعلية من
  // الجهاز (computed style) ويحسب نسبة WCAG — النص الضعيف بيبان هنا.
  function parseRgb(s) {
    var m = String(s || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return null;
    return { r: +m[1], g: +m[2], b: +m[3], a: m[4] == null ? 1 : parseFloat(m[4]) };
  }
  function luminance(c) {
    function f(v) { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }
  L.contrastRatio = function (fg, bg) {
    var a = parseRgb(fg), b = parseRgb(bg);
    if (!a || !b) return null;
    var l1 = luminance(a), l2 = luminance(b);
    var hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    return Math.round((hi + 0.05) / (lo + 0.05) * 100) / 100;
  };
  L.contrastVerdict = function (ratio) {
    if (ratio == null) return { ok: false, notes: ['ما قدرتش أقرأ الألوان — افتح الشات الأول'] };
    var band = ratio >= 7 ? 'AAA ممتاز' : ratio >= 4.5 ? 'AA مقبول' : ratio >= 3 ? 'ضعيف للنص الصغير' : 'غير مقروء عمليًا';
    var score = clamp10(ratio >= 7 ? 10 : ratio >= 4.5 ? 8 : ratio >= 3 ? 5 : 2);
    return { ok: true, score: score, ratio: ratio, band: band, notes: ['نسبة التباين: ' + ratio + ':1 — ' + band + (ratio < 4.5 ? ' ⚠️ غمّق الخلفية أو فتّح النص' : ' ✓')] };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  // ---- UI ----
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta63panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 305–311'); h.style.flex = '1';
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

  tool('305) كاشف الحشو والتكرار', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص — هقيس كلمات الحشو والتكرار الزائد'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'افحص الحشو'); var o = out(s);
    b.onclick = function () { scored(o, L.fillerScan(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('306) مخطط تباعد مواعيد النشر', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل موعد: يوتيوب | 19:00\nفيسبوك | 19:15\nتيك توك | 20:30'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'افحص التباعد'); var o = out(s);
    b.onclick = function () { scored(o, L.slotSpacing(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('307) تنوع مصادر البحث', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق روابط النتائج — هقيس الدومينات الفريدة وحصة أكبر مصدر'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'قيس التنوع'); var o = out(s);
    b.onclick = function () { scored(o, L.sourceDiversity(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('308) مقدّر تجميع الطلبات (سرعة)', function (s) {
    var n = el('input'); n.placeholder = 'عدد الطلبات — مثال: 12';
    var r = el('input'); r.placeholder = 'RTT بالمللي ثانية (افتراضي 120)';
    var k = el('input'); k.placeholder = 'حجم الطلب KB (افتراضي 40)';
    var bw = el('input'); bw.placeholder = 'السرعة Mbps (افتراضي 20)';
    var ln = el('input'); ln.placeholder = 'قنوات متوازية (افتراضي 4)';
    var b = el('button', 'ta22btn primary', 'قدّر الزمن'); var o = out(s);
    b.onclick = function () { scored(o, L.batchLatency(n.value, r.value, k.value, bw.value, ln.value)); };
    s.appendChild(n); s.appendChild(r); s.appendChild(k); s.appendChild(bw); s.appendChild(ln); s.appendChild(b);
  });

  tool('309) اكتمال ضربات القصة', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص القصة — هفحص: تمهيد/حدث/تصعيد/تويست/خاتمة'; t.style.minHeight = '100px';
    var b = el('button', 'ta22btn primary', 'افحص الضربات'); var o = out(s);
    b.onclick = function () { scored(o, L.beatCompleteness(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('310) بساطة نص أطفال 3-6', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص حلقة تالة — هقيس طول الجمل والكلمات والعامية'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'قيس البساطة'); var o = out(s);
    b.onclick = function () { scored(o, L.kidsSimplicity(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('311) تباين فقاعات الشات (حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'قيس التباين دلوقتي'); var o = out(s);
    b.onclick = function () {
      var bot = document.querySelector('.msg.bot') || document.querySelector('.msg');
      if (!bot) { o.textContent = '• افتح الشات الأول — محتاج فقاعة رسالة حقيقية أقيس عليها'; return; }
      var cs = getComputedStyle(bot);
      var r = L.contrastVerdict(L.contrastRatio(cs.color, cs.backgroundColor));
      scored(o, r);
      if (r.ok) copy('تباين الشات: ' + r.ratio + ':1 (' + r.band + ')', 'النتيجة اتنسخت ✓');
    };
    s.appendChild(b);
  });

  // Drawer entry.
  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta63drawerSec')) return;
    var sec = el('div'); sec.id = 'ta63drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 305–311');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta63drawerSec')) clearInterval(iv); }, 500);
})();
