// ta-pro47-v1 — hourly 2026-12-16: items 232-238
// 232 stream stall detector (chunk-gap analysis + live slow-reply toast),
// 233 muted-viewing checker (Short understood with sound off?),
// 234 series numbering checker (missing/duplicate episode numbers),
// 235 cross-platform caption dedupe (YT/FB/TT copy-paste guard),
// 236 long-video voice budget (noura 1.8wps vs aisha 2.4wps, 10-min target),
// 237 double-submit guard (same message twice within 3s never sends),
// 238 quote attribution checker (quoted claims need a named source).
(function () {
  'use strict';
  var L = {};

  function normAr(s) {
    return String(s || '').trim().replace(/\s+/g, ' ')
      .replace(/[ً-ٰٟ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[.,،!?؟:؛"«»()\-–—]/g, '').toLowerCase();
  }
  function words(s) { return normAr(s).split(' ').filter(Boolean); }
  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }

  // 232) A streaming reply that stalls mid-answer feels broken on the
  // phone. Measure chunk gaps: stalls over 3s, the longest gap, and
  // the current silence since the last chunk.
  L.stallReport = function (timestamps, nowMs) {
    var ts = (timestamps || []).filter(function (t) { return typeof t === 'number' && isFinite(t); }).slice().sort(function (a, b) { return a - b; });
    if (ts.length < 2) return { ok: false, notes: ['محتاج توقيتين على الأقل (أوقات وصول أجزاء الرد)'] };
    var gaps = [];
    for (var i = 1; i < ts.length; i++) gaps.push(ts[i] - ts[i - 1]);
    var longest = Math.max.apply(null, gaps);
    var stalls = gaps.filter(function (g) { return g > 3000; }).length;
    var total = ts[ts.length - 1] - ts[0];
    var silence = (typeof nowMs === 'number') ? Math.max(0, nowMs - ts[ts.length - 1]) : 0;
    var score = 10 - stalls * 2 - (longest > 8000 ? 3 : longest > 5000 ? 2 : longest > 3000 ? 1 : 0) - (silence > 6000 ? 2 : 0);
    var notes = [];
    notes.push(ts.length + ' جزء في ' + (total / 1000).toFixed(1) + ' ثانية — أطول فجوة ' + (longest / 1000).toFixed(1) + ' ثانية');
    if (stalls) notes.push('⚠️ ' + stalls + ' توقّف أطول من 3 ثواني — الرد هيبان معلّق على الموبايل');
    else notes.push('تدفّق سلس — مفيش توقّفات ✓');
    if (silence > 6000) notes.push('⚠️ صمت حالي ' + (silence / 1000).toFixed(1) + ' ثانية من آخر جزء');
    return { ok: true, score: Math.max(0, score), stalls: stalls, longestMs: longest, silenceMs: silence, notes: notes };
  };
  // Live watchdog decision (pure): warn once per stall episode.
  L.shouldWarnStall = function (lastChangeTs, nowMs, sending, alreadyWarned) {
    if (!sending || alreadyWarned) return false;
    if (typeof lastChangeTs !== 'number' || typeof nowMs !== 'number') return false;
    return (nowMs - lastChangeTs) >= 7000;
  };

  // 233) Most Shorts are first watched muted. The burned subtitles +
  // cover title alone must carry the incident: incident verb present,
  // enough subtitle words to follow, echo of the script's first line.
  var INCIDENT = ['باع', 'مات', 'اختفي', 'هرب', 'سقط', 'انهار', 'اشتعل', 'سرق', 'ضرب', 'صرخ', 'غرق', 'احترق', 'انفجر', 'قتل', 'خطف', 'بكي', 'رجع', 'لقي', 'ضاع', 'وقع', 'اتكسر', 'اتحبس', 'هربت', 'ماتت', 'باعت'];
  L.mutedViewing = function (firstLine, burnedSubs, title) {
    var line = words(firstLine), subs = words(burnedSubs), tit = words(title);
    if (!line.length || !subs.length) return { ok: false, notes: ['اكتب أول سطر في النص ونص الترجمة المحروقة'] };
    var subSet = {}; subs.forEach(function (w) { subSet[w] = 1; });
    var titSet = {}; tit.forEach(function (w) { titSet[w] = 1; });
    var hasIncident = INCIDENT.some(function (v) { return subSet[v] || titSet[v]; });
    var echoHits = line.filter(function (w) { return subSet[w]; }).length;
    var echo = line.length ? Math.round(echoHits / line.length * 100) : 0;
    var score = 10; var notes = [];
    if (!hasIncident) { score -= 4; notes.push('⚠️ مفيش فعل حادثة في الترجمة أو العنوان — المشاهد الصامت مش هيفهم إيه اللي حصل'); }
    else notes.push('فعل الحادثة باين من غير صوت ✓');
    if (subs.length < 8) { score -= 3; notes.push('⚠️ الترجمة ' + subs.length + ' كلمة بس — قليلة على متابعة القصة صامتًا (8+ على الأقل)'); }
    if (echo < 30) { score -= 2; notes.push('⚠️ صدى أول سطر في الترجمة ' + echo + '٪ بس — وحّد الحادثة بين النص والترجمة'); }
    else notes.push('صدى أول سطر ' + echo + '٪ — القصة مفهومة صامتة ✓');
    if (tit.length && (tit.length < 2 || tit.length > 6)) { score -= 1; notes.push('⚠️ عنوان الغلاف ' + tit.length + ' كلمة — المثالي 2–6'); }
    return { ok: true, score: Math.max(0, score), echo: echo, hasIncident: hasIncident, subWords: subs.length, notes: notes };
  };

  // 234) Series files/titles drift: episode numbers go missing or
  // repeat, version suffixes mix. Extract the episode number per line
  // (version vN excluded), then report gaps and duplicates.
  L.seriesCheck = function (text) {
    var lines = String(text || '').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (lines.length < 2) return { ok: false, notes: ['الصق سطرين على الأقل (اسم ملف أو عنوان في كل سطر)'] };
    var eps = [], noNum = 0, versions = {};
    lines.forEach(function (ln) {
      var s = digits(ln);
      var vm = s.match(/[vV](\d+)/g);
      if (vm) vm.forEach(function (v) { versions[v.toLowerCase()] = 1; });
      var stripped = s.replace(/[vV]\d+/g, ' ').replace(/\.(mp4|mov|srt|txt|png|jpg)$/i, ' ');
      var nums = stripped.match(/\d+/g);
      if (!nums) { noNum++; return; }
      var ep = parseInt(nums[nums.length - 1], 10);
      if (ep >= 1 && ep <= 999) eps.push(ep); else noNum++;
    });
    if (!eps.length) return { ok: false, notes: ['مفيش أرقام حلقات واضحة في السطور دي'] };
    var counts = {}; eps.forEach(function (n) { counts[n] = (counts[n] || 0) + 1; });
    var dups = Object.keys(counts).filter(function (k) { return counts[k] > 1; }).map(Number).sort(function (a, b) { return a - b; });
    var min = Math.min.apply(null, eps), max = Math.max.apply(null, eps), missing = [];
    for (var n = min; n <= max; n++) if (!counts[n]) missing.push(n);
    var vList = Object.keys(versions).sort();
    var score = 10 - dups.length * 3 - missing.length * 2 - noNum;
    var notes = [];
    notes.push(eps.length + ' حلقة مرقّمة من ' + min + ' لـ ' + max + ' — ' + lines.length + ' سطر');
    if (dups.length) notes.push('🚨 أرقام مكررة: ' + dups.join('، ') + ' — حلقتين بنفس الرقم هيلخبطوا النشر');
    if (missing.length) notes.push('⚠️ أرقام ناقصة: ' + missing.join('، ') + ' — حلقة ضايعة ولا ترقيم غلط؟');
    if (!dups.length && !missing.length) notes.push('الترقيم متسلسل وكامل ✓');
    if (noNum) notes.push('⚠️ ' + noNum + ' سطر من غير رقم حلقة واضح');
    if (vList.length > 1) notes.push('نسخ مخلوطة (' + vList.join('، ') + ') — اتأكد إن كل حلقة على أحدث نسخة');
    else if (vList.length === 1) notes.push('نسخة موحّدة: ' + vList[0] + ' ✓');
    return { ok: true, score: Math.max(0, score), dups: dups, missing: missing, noNum: noNum, versions: vList, notes: notes };
  };

  // 235) Posting the identical caption on YouTube/Facebook/TikTok
  // reads as copy-paste and wastes each platform's hook. Pairwise
  // word-overlap (Jaccard) flags near-identical captions.
  function jaccard(a, b) {
    var sa = {}, sb = {};
    a.forEach(function (w) { sa[w] = 1; }); b.forEach(function (w) { sb[w] = 1; });
    var inter = 0, union = {};
    Object.keys(sa).forEach(function (w) { union[w] = 1; if (sb[w]) inter++; });
    Object.keys(sb).forEach(function (w) { union[w] = 1; });
    var u = Object.keys(union).length;
    return u ? inter / u : 0;
  }
  L.captionDedupe = function (yt, fb, tt) {
    var caps = [['يوتيوب', words(yt)], ['فيسبوك', words(fb)], ['تيك توك', words(tt)]].filter(function (c) { return c[1].length > 0; });
    if (caps.length < 2) return { ok: false, notes: ['اكتب وصفين على الأقل (يوتيوب/فيسبوك/تيك توك)'] };
    var pairs = [], score = 10, notes = [];
    for (var i = 0; i < caps.length; i++) for (var j = i + 1; j < caps.length; j++) {
      var sim = Math.round(jaccard(caps[i][1], caps[j][1]) * 100);
      pairs.push({ a: caps[i][0], b: caps[j][0], sim: sim });
      notes.push(caps[i][0] + ' × ' + caps[j][0] + ': تشابه ' + sim + '٪');
      if (sim >= 85) { score -= 4; notes.push('🚨 ' + caps[i][0] + ' و' + caps[j][0] + ' شبه متطابقين — غيّر أول 5 كلمات وسؤال التعليق لكل منصة'); }
      else if (sim >= 60) { score -= 2; notes.push('⚠️ ' + caps[i][0] + ' و' + caps[j][0] + ' متقاربين — نوّع الافتتاحية'); }
    }
    if (score === 10) notes.push('كل منصة واخدة صياغتها — مفيش نسخ ولصق ✓');
    return { ok: true, score: Math.max(0, score), pairs: pairs, notes: notes };
  };

  // 236) Long-video budget with the measured voice rates: aisha
  // 2.4 wps, noura 1.8 wps (noura read 16s where aisha read 12s on
  // identical text). Long narration is noura's lane (Teva's rule),
  // so the 10-minute target is judged on noura.
  L.longBudget = function (input) {
    var w = (typeof input === 'number') ? Math.round(input) : words(input).length;
    if (!w || w < 10) return { ok: false, notes: ['الصق نص الفيديو الطويل أو اكتب عدد الكلمات (10+ على الأقل)'] };
    var nouraMin = Math.round(w / 1.8 / 60 * 10) / 10;
    var aishaMin = Math.round(w / 2.4 / 60 * 10) / 10;
    var nouraTarget = 1080, diff = nouraTarget - w;
    var notes = [];
    notes.push(w + ' كلمة — نورة: ~' + nouraMin + ' دقيقة | عائشة: ~' + aishaMin + ' دقيقة');
    if (Math.abs(diff) <= 90) notes.push('قريب من هدف الـ10 دقايق بنورة ✓ (الفرق ' + Math.abs(diff) + ' كلمة)');
    else if (diff > 0) notes.push('⚠️ ناقص ~' + diff + ' كلمة عشان توصل 10 دقايق بنورة');
    else notes.push('⚠️ زايد ~' + Math.abs(diff) + ' كلمة عن 10 دقايق بنورة — قصّ أو قسّم جزئين');
    notes.push('مرجع: شورت 60 ثانية = ~108 كلمة بنورة / ~144 بعائشة');
    return { ok: true, words: w, nouraMin: nouraMin, aishaMin: aishaMin, diffWords: diff, notes: notes };
  };

  // 237) On a slow connection a double-tap sends the same message
  // twice. Block an identical normalized text re-sent within 3s.
  L.shouldBlockSend = function (lastText, lastTs, text, nowMs) {
    var t = normAr(text);
    if (!t) return true;
    if (!lastText || typeof lastTs !== 'number' || typeof nowMs !== 'number') return false;
    if (nowMs - lastTs < 0 || nowMs - lastTs >= 3000) return false;
    return normAr(lastText) === t;
  };

  // 238) A quoted claim with no named source nearby is how invented
  // attributions slip into answers. Find «...» / "..." spans of 3+
  // words and require attribution within 60 chars on either side.
  var ATTRIB = /(قال|قالت|حسب|وفق|نقل|صرّح|صرح|ذكر|المصدر|روى|أعلن|https?:\/\/)/;
  L.quoteAttribution = function (text) {
    var s = String(text || '');
    var quotes = [];
    var re = /«([^»]{3,200})»|"([^"]{3,200})"/g, m;
    while ((m = re.exec(s)) !== null) {
      var q = (m[1] || m[2] || '').trim();
      if (words(q).length < 3) continue;
      var before = s.slice(Math.max(0, m.index - 60), m.index);
      var after = s.slice(m.index + m[0].length, m.index + m[0].length + 60);
      quotes.push({ text: q, attributed: ATTRIB.test(before) || ATTRIB.test(after) });
    }
    if (!quotes.length) return { ok: true, score: 10, total: 0, unattributed: 0, notes: ['مفيش اقتباسات في النص — مفيش حاجة تتنسب ✓'] };
    var bad = quotes.filter(function (q) { return !q.attributed; });
    var score = Math.max(0, 10 - bad.length * 3);
    var notes = [];
    notes.push(quotes.length + ' اقتباس — ' + bad.length + ' من غير مصدر مذكور جنبه');
    bad.slice(0, 3).forEach(function (q) { notes.push('⚠️ «' + q.text.slice(0, 50) + '» — مين قال كده؟ اذكر المصدر أو شيل علامات الاقتباس'); });
    if (!bad.length) notes.push('كل اقتباس منسوب لمصدره ✓');
    return { ok: true, score: score, total: quotes.length, unattributed: bad.length, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta47panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 232–238'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { wrap.classList.remove('open'); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) wrap.classList.remove('open'); });
  document.body.appendChild(wrap);

  function tool(title, build) {
    var s = el('div'); s.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:12px 0';
    s.appendChild(el('h4', null, title)); build(s); body.appendChild(s); return s;
  }
  function out(s) { var o = el('div'); o.style.cssText = 'font-size:13px;line-height:1.7;white-space:pre-wrap;margin-top:6px'; s.appendChild(o); return o; }
  function notesText(r) { return r.notes.map(function (n) { return '• ' + n; }).join('\n'); }
  function scored(o, r) { o.textContent = r.ok ? ('[' + r.score + '/10]\n' + notesText(r)) : notesText(r); }

  tool('232) محلّل توقّفات تدفّق الرد', function (s) {
    var t = el('input'); t.placeholder = 'فجوات بالثواني مفصولة بفواصل: 0.4, 0.3, 4.2, 0.5'; t.style.direction = 'ltr';
    var b = el('button', 'ta22btn primary', 'حلّل التدفّق'); var o = out(s);
    b.onclick = function () {
      var gaps = String(t.value || '').split(/[,،\s]+/).map(Number).filter(function (n) { return isFinite(n) && n >= 0; });
      if (gaps.length < 1) { o.textContent = '• اكتب فجوة واحدة على الأقل بالثواني'; return; }
      var ts = [0]; gaps.forEach(function (g) { ts.push(ts[ts.length - 1] + Math.round(g * 1000)); });
      scored(o, L.stallReport(ts, ts[ts.length - 1]));
    };
    s.appendChild(t); s.appendChild(b);
    s.appendChild(el('div', null, 'وكمان: لو رد حقيقي وقف 7 ثواني من غير نص جديد، هيظهر تنبيه «لسه شغال» مرة واحدة.'));
  });

  tool('233) فاحص المشاهدة الصامتة', function (s) {
    var a = el('input'); a.placeholder = 'أول سطر في نص القصة';
    var c = el('textarea'); c.placeholder = 'نص الترجمة المحروقة على الفيديو'; c.style.minHeight = '70px';
    var d = el('input'); d.placeholder = 'عنوان الغلاف (اختياري)';
    var b = el('button', 'ta22btn primary', 'افحص الصامت'); var o = out(s);
    b.onclick = function () { scored(o, L.mutedViewing(a.value, c.value, d.value)); };
    s.appendChild(a); s.appendChild(c); s.appendChild(d); s.appendChild(b);
  });

  tool('234) فاحص ترقيم الحلقات', function (s) {
    var t = el('textarea'); t.placeholder = 'اسم ملف أو عنوان حلقة في كل سطر'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'افحص الترقيم'); var o = out(s);
    b.onclick = function () {
      var r = L.seriesCheck(t.value); scored(o, r);
      if (r.ok) copy('فحص ترقيم الحلقات [' + r.score + '/10]:\n' + notesText(r), 'النتيجة اتنسخت ✓');
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('235) مانع نسخ الوصف بين المنصات', function (s) {
    var a = el('textarea'); a.placeholder = 'وصف يوتيوب'; a.style.minHeight = '60px';
    var c = el('textarea'); c.placeholder = 'وصف فيسبوك'; c.style.minHeight = '60px';
    var d = el('textarea'); d.placeholder = 'وصف تيك توك'; d.style.minHeight = '60px';
    var b = el('button', 'ta22btn primary', 'قارن الأوصاف'); var o = out(s);
    b.onclick = function () { scored(o, L.captionDedupe(a.value, c.value, d.value)); };
    s.appendChild(a); s.appendChild(c); s.appendChild(d); s.appendChild(b);
  });

  tool('236) ميزانية كلمات الفيديو الطويل (نورة/عائشة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص الفيديو الطويل'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'احسب الدقايق'); var o = out(s);
    b.onclick = function () {
      var r = L.longBudget(t.value);
      o.textContent = notesText(r);
      if (r.ok) copy('ميزانية الفيديو الطويل:\n' + notesText(r), 'الميزانية اتنسخت ✓');
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('237) حارس الإرسال المزدوج', function (s) {
    s.appendChild(el('div', null, 'شغال تلقائيًا: نفس الرسالة لو اتبعتت مرتين في أقل من 3 ثواني (دوسة مزدوجة على اتصال بطيء) التانية بتتوقف. جرّبه هنا:'));
    var a = el('input'); a.placeholder = 'الرسالة اللي اتبعتت';
    var c = el('input'); c.placeholder = 'الرسالة الجديدة';
    var d = el('input'); d.placeholder = 'الفرق بالثواني (مثال 1.5)'; d.style.direction = 'ltr';
    var b = el('button', 'ta22btn primary', 'جرّب الحارس'); var o = out(s);
    b.onclick = function () {
      var secs = parseFloat(d.value);
      if (!isFinite(secs)) { o.textContent = '• اكتب الفرق بالثواني'; return; }
      var blocked = L.shouldBlockSend(a.value, 100000, c.value, 100000 + Math.round(secs * 1000));
      o.textContent = blocked ? '🚫 هيتوقف — دي نسخة مكررة في أقل من 3 ثواني' : '✅ هيتبعت — مش تكرار سريع';
    };
    s.appendChild(a); s.appendChild(c); s.appendChild(d); s.appendChild(b);
  });

  tool('238) فاحص نسبة الاقتباسات لمصادرها', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق رد أو نص فيه اقتباسات «...»'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'افحص النسبة'); var o = out(s);
    b.onclick = function () { scored(o, L.quoteAttribution(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  // 232 live) Slow-reply watchdog: while a reply streams (stop button
  // visible), if the last bot message text does not grow for 7s, say
  // so once instead of leaving a silent hang on the phone.
  function armStallWatchdog() {
    if (window.__ta47stall) return; window.__ta47stall = 1;
    var lastLen = -1, lastChange = Date.now(), warned = false;
    setInterval(function () {
      var stop = document.getElementById('taStopBtn');
      var sending = !!(stop && stop.offsetParent !== null);
      var bots = document.querySelectorAll('#chat .msg.bot');
      var len = bots.length ? (bots[bots.length - 1].textContent || '').length : 0;
      var now = Date.now();
      if (len !== lastLen) { lastLen = len; lastChange = now; warned = false; }
      if (!sending) { warned = false; lastChange = now; return; }
      if (L.shouldWarnStall(lastChange, now, sending, warned)) {
        warned = true;
        if (window.__taToast) window.__taToast('الرد بياخد وقت أطول من المعتاد — لسه شغال ⏳');
      }
    }, 2000);
  }

  // 237 live) Capture-phase double-submit guard on the send button
  // and Enter: an identical message within 3s is stopped with a
  // toast; anything else passes untouched.
  function armDoubleSendGuard() {
    if (window.__ta47dbl) return; window.__ta47dbl = 1;
    var lastText = '', lastTs = 0;
    function guard(e) {
      var input = document.getElementById('input'); if (!input) return;
      var now = Date.now();
      if (L.shouldBlockSend(lastText, lastTs, input.value, now)) {
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        if (window.__taToast) window.__taToast('اتبعتت خلاص — استنى لحظة ⏳');
        return;
      }
      if (String(input.value || '').trim()) { lastText = input.value; lastTs = now; }
    }
    document.addEventListener('click', function (e) {
      if (e.target && e.target.id === 'send') guard(e);
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target && e.target.id === 'input' && !e.shiftKey) guard(e);
    }, true);
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta47drawerSec')) return;
    var sec = el('div'); sec.id = 'ta47drawerSec';
    sec.appendChild(el('strong', null, '🛠️ أدوات 232–238'));
    var b = el('button', 'ta22btn', '🛠️ توقّفات رد + مشاهدة صامتة + ترقيم حلقات + أوصاف منصات + ميزانية طويل + إرسال مزدوج + اقتباسات');
    b.onclick = function () { wrap.classList.add('open'); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); armStallWatchdog(); armDoubleSendGuard(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta47 = L;
})();
