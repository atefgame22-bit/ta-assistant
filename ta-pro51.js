// ta-pro51-v1 — hourly 2026-12-16: items 253-259
// 253 search snippet <-> page title alignment (bait-mismatch guard),
// 254 chat render budget estimator + live DOM measure (speed),
// 255 voice breath planner (production: breath groups + pause time),
// 256 question coverage checker (does the answer cover every aspect),
// 257 cron explainer + next run in Cairo time (tools/code),
// 258 viewport & safe-area live audit (mobile UX),
// 259 image weight estimator by format/quality (tools/speed).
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
  var STOP = { 'في': 1, 'من': 1, 'الى': 1, 'إلى': 1, 'على': 1, 'عن': 1, 'ان': 1, 'أن': 1, 'ما': 1, 'هو': 1, 'هي': 1, 'ده': 1, 'دي': 1, 'مع': 1, 'the': 1, 'and': 1, 'for': 1, 'with': 1, 'this': 1, 'that': 1 };
  function contentWords(s) {
    return words(s).filter(function (w) { return w.length >= 3 && !STOP[w]; });
  }
  function wordSet(s) { var o = {}; contentWords(s).forEach(function (w) { o[w] = 1; }); return o; }
  function presentIn(word, set) {
    if (set[word]) return true;
    // light stem tolerance: shared 4+ char prefix counts as present
    if (word.length >= 5) {
      var p = word.slice(0, 4);
      for (var k in set) { if (k.length >= 5 && k.slice(0, 4) === p) return true; }
    }
    return false;
  }

  // 253) A search snippet that does not echo the page title is often
  // bait: the snippet promises one thing, the page delivers another.
  // Measure title-word overlap, optional query coverage, bait phrases.
  var BAIT = /(لن تصدق|لن تصدقي|صدمه|صدمة|مفاجاه|مفاجأة|شاهد ماذا|you won'?t believe|shocking|mind.?blowing|secret trick)/i;
  L.snippetAlignment = function (snippet, pageTitle, query) {
    var sn = String(snippet || '').trim(), ti = String(pageTitle || '').trim();
    if (words(sn).length < 5 || words(ti).length < 2) {
      return { ok: false, notes: ['الصق مقتطف نتيجة البحث (5 كلمات+) وعنوان الصفحة بعد فتحها'] };
    }
    var titleWords = contentWords(ti);
    if (!titleWords.length) return { ok: false, notes: ['عنوان الصفحة قصير جدًا للقياس — الصق العنوان الكامل'] };
    var snSet = wordSet(sn);
    var matched = titleWords.filter(function (w) { return presentIn(w, snSet); });
    var missing = titleWords.filter(function (w) { return !presentIn(w, snSet); });
    var overlap = matched.length / titleWords.length;
    var bait = BAIT.test(sn) || BAIT.test(ti);
    var q = String(query || '').trim();
    var qcov = null;
    if (q) {
      var qw = contentWords(q);
      if (qw.length) qcov = qw.filter(function (w) { return presentIn(w, snSet); }).length / qw.length;
    }
    var score = Math.round(overlap * 6);
    score += (qcov !== null) ? Math.round(qcov * 2) : (overlap > 0.2 ? 2 : 0);
    score += bait ? 0 : 2;
    score = Math.max(0, Math.min(10, score));
    var notes = [];
    notes.push('كلمات العنوان الحاضرة في المقتطف: ' + matched.length + '/' + titleWords.length + ' (' + Math.round(overlap * 100) + '٪)' + (matched.length ? ' — ' + matched.slice(0, 5).join('، ') : ''));
    if (qcov !== null) notes.push('تغطية كلمات بحثك في المقتطف: ' + Math.round(qcov * 100) + '٪');
    if (overlap < 0.3) notes.push('🚨 المقتطف ما بيعكسش عنوان الصفحة — غالبًا طُعم أو نتيجة مضللة؛ افتح الصفحة واتأكد قبل الاعتماد');
    else if (overlap < 0.6) notes.push('⚠️ تطابق جزئي — المقتطف بيغطي جزء من العنوان بس؛ اقرأ الصفحة نفسها');
    if (bait) notes.push('⚠️ عبارات طُعم في المقتطف/العنوان (لن تصدق/صدمة…) — خفّض ثقتك ودوّر على مصدر تاني');
    if (missing.length) notes.push('كلمات عنوان غايبة من المقتطف: ' + missing.slice(0, 5).join('، '));
    if (score >= 8) notes.push('المقتطف صادق مع العنوان — نتيجة قابلة للاعتماد المبدئي ✓');
    return { ok: true, score: score, overlap: Math.round(overlap * 100), matched: matched, missing: missing, bait: bait, queryCoverage: qcov === null ? null : Math.round(qcov * 100), notes: notes };
  };

  // 254) Estimate the chat's render cost from measurable facts
  // (message count, average length, images, code blocks). The live
  // button measures Teva's real DOM; the score maps estimated paint
  // time onto a 60fps frame budget (16.7ms).
  L.renderBudget = function (facts) {
    var f = facts || {};
    function num(v, d) { return (typeof v === 'number' && isFinite(v) && v >= 0) ? v : d; }
    var messages = Math.round(num(f.messages, 0));
    var avgChars = num(f.avgChars, 0);
    var images = Math.round(num(f.images, 0));
    var codeBlocks = Math.round(num(f.codeBlocks, 0));
    var longMessages = Math.round(num(f.longMessages, 0));
    var totalChars = messages * avgChars;
    var estNodes = messages * 3 + images * 2 + codeBlocks * 4 + longMessages * 2;
    var estPaintMs = 3 + messages * 0.05 + images * 0.5 + codeBlocks * 1 + totalChars / 20000;
    estPaintMs = Math.round(estPaintMs * 10) / 10;
    var score = estPaintMs <= 16.7 ? 10 : estPaintMs <= 33 ? 8 : estPaintMs <= 50 ? 6 : estPaintMs <= 100 ? 4 : estPaintMs <= 200 ? 2 : 0;
    var fps = Math.min(60, Math.max(1, Math.round(1000 / Math.max(estPaintMs, 1))));
    var notes = [];
    notes.push(messages + ' رسالة — عقد DOM تقديرية: ' + estNodes + ' — زمن رسم تقديري: ' + estPaintMs + 'ms (≈' + fps + ' إطار/ثانية)');
    if (messages > 120) notes.push('⚠️ الرسايل عدّت سقف الـ120 — الأقدم بيتحول لزر استرجاع تلقائيًا؛ لو لسه بطيء امسح المحادثة');
    if (images > 10) notes.push('⚠️ صور كتير (' + images + ') — التحميل الكسول شغال، بس الصور البعيدة بتتأجل على الشبكات البطيئة');
    if (longMessages > 3) notes.push('⚠️ ردود طويلة كتير (' + longMessages + ') — طيّ الردود الطويلة (بند 222) بيخفف الرسم');
    if (score >= 8) notes.push('الرسم خفيف — التمرير المفروض يبقى ناعم ✓');
    else if (score <= 4) notes.push('🚨 عبء رسم تقيل — قلّل الرسايل المعروضة أو فعّل الوضع الخفيف (بند 163)');
    return { ok: true, score: score, messages: messages, estNodes: estNodes, estPaintMs: estPaintMs, fps: fps, notes: notes };
  };

  // 255) Plan breaths for voice lines: split each line at punctuation
  // into breath groups, hard-split groups over 9 words, and price the
  // pauses (0.35s per breath, 0.5s between lines) at 2.4 words/sec.
  L.breathPlanner = function (text) {
    var lines = String(text || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    var totalWords = 0;
    lines.forEach(function (l) { totalWords += l.split(/\s+/).filter(Boolean).length; });
    if (!lines.length || totalWords < 8) return { ok: false, notes: ['الصق سطور التعليق الصوتي (8 كلمات على الأقل) — سطر لكل جملة'] };
    var groups = [], rawLong = 0, longestRaw = 0, hasPunct = /[،,؛.!؟?…]/.test(text);
    lines.forEach(function (line, li) {
      var segs = line.split(/[،,؛.!؟?…]+/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (!segs.length) segs = [line];
      segs.forEach(function (seg) {
        var ws = seg.split(/\s+/).filter(Boolean);
        if (ws.length > longestRaw) longestRaw = ws.length;
        if (ws.length > 9) rawLong++;
        var i = 0;
        while (i < ws.length) {
          var take = Math.min(8, ws.length - i);
          // prefer ending a group right before a conjunction when close
          if (ws.length - i > 8) {
            for (var j = i + 6; j <= i + 9 && j < ws.length; j++) {
              if (/^(و|ثم|لكن|بعدين|وبعدين)$/.test(ws[j].replace(/[ً-ٰٟ]/g, ''))) { take = j - i; break; }
            }
          }
          groups.push({ line: li + 1, text: ws.slice(i, i + take).join(' '), words: take });
          i += take;
        }
      });
    });
    var speechSec = totalWords / 2.4;
    var pauseSec = groups.length * 0.35 + Math.max(0, lines.length - 1) * 0.5;
    var totalSec = Math.round((speechSec + pauseSec) * 10) / 10;
    var score = 10 - Math.min(4, rawLong) - (longestRaw > 14 ? 2 : 0) - (!hasPunct && totalWords > 30 ? 2 : 0);
    score = Math.max(0, score);
    var planText = groups.map(function (g) { return g.text; }).join(' ⏸ ');
    var notes = [];
    notes.push(totalWords + ' كلمة — ' + groups.length + ' نَفَس — أطول مجموعة أصلية: ' + longestRaw + ' كلمة');
    notes.push('زمن تقديري: كلام ' + Math.round(speechSec * 10) / 10 + 'ث + وقفات ' + Math.round(pauseSec * 10) / 10 + 'ث = ' + totalSec + 'ث' + (totalSec >= 45 && totalSec <= 62 ? ' (داخل نطاق الشورت 45–62ث ✓)' : ''));
    if (rawLong) notes.push('⚠️ ' + rawLong + ' مجموعة أصلية فوق 9 كلمات من غير وقفة — الخطة قسمتها؛ ضيف فاصلة في النص عشان الـTTS يقف صح');
    if (!hasPunct && totalWords > 30) notes.push('⚠️ مفيش علامات ترقيم خالص — الصوت هيجري من غير وقفات طبيعية');
    if (score >= 8) notes.push('التنفس مظبوط — السطور جاهزة للتوليد ✓');
    return { ok: true, score: score, words: totalWords, breaths: groups.length, longestRaw: longestRaw, totalSec: totalSec, groups: groups, planText: planText, notes: notes };
  };

  // 256) Check that an answer covers the question: every content
  // keyword plus every interrogative aspect (who/when/where/why/
  // how/how-many/yes-no) should leave a trace in the answer.
  var ASPECTS = [
    { id: 'who', label: 'مين/من', q: /(^|\s)(مين|من هو|من هي|من الذي|من التي)(\s|$|؟|\?)/, a: /(قال|اسم|يدعى|يُدعى|الشخص|الرجل|الست|الولد|البنت|المدير|المتحدث)/ },
    { id: 'when', label: 'إمتى/متى', q: /(امتى|إمتى|متى|امتي)/, a: /(يوم|ساعه|ساعة|سنة|سنه|شهر|امبارح|بكره|بكرة|النهارده|النهاردة|تاريخ|صباح|مساء|20\d\d|19\d\d)/ },
    { id: 'where', label: 'فين/أين', q: /(فين|اين|أين|مكان)/, a: /(في |مدينة|مدينه|قريه|قرية|مكان|شارع|محافظة|محافظه|عنوان|منطقة|منطقه)/ },
    { id: 'why', label: 'ليه/لماذا', q: /(ليه|لماذا|لايه|إيه السبب|ايه السبب|السبب)/, a: /(لان|لأن|عشان|بسبب|لذلك|السبب|نتيجة|نتيجه)/ },
    { id: 'how', label: 'إزاي/كيف', q: /(ازاي|إزاي|كيف|ازاى|الطريقة|الطريقه)/, a: /(عن طريق|باستخدام|خطوات|اولا|أولاً|اولا|ثم|بعدين|طريقة|طريقه|كده|هكذا)/ },
    { id: 'howmany', label: 'كام/كم', q: /(كام|كم|عدد|قد ايه|قد إيه)/, a: /\d/ },
    { id: 'yesno', label: 'نعم/لا (هل)', q: /(^|\s)(هل|صح ولا|ينفع)(\s|$|؟|\?)/, a: /(ايوه|أيوه|نعم|لا |لأ|ينفع|ما ينفعش|ممكن|مش ممكن)/ }
  ];
  L.questionCoverage = function (question, answer) {
    var q = String(question || '').trim(), a = String(answer || '').trim();
    if (words(q).length < 3 || words(a).length < 5) return { ok: false, notes: ['الصق السؤال (3 كلمات+) والرد (5 كلمات+)'] };
    var nq = normAr(q), na = normAr(a);
    var aSet = wordSet(a);
    var INTERROG = { 'مين': 1, 'امتي': 1, 'امتى': 1, 'متى': 1, 'فين': 1, 'اين': 1, 'ليه': 1, 'لماذا': 1, 'ازاي': 1, 'كيف': 1, 'كام': 1, 'كم': 1, 'هل': 1, 'ايه': 1, 'إيه': 1, 'ماذا': 1, 'ما': 1 };
    var kws = contentWords(q).filter(function (w) { return !INTERROG[w]; });
    var coveredKw = kws.filter(function (w) { return presentIn(w, aSet); });
    var missingKw = kws.filter(function (w) { return !presentIn(w, aSet); });
    var kwCov = kws.length ? coveredKw.length / kws.length : null;
    var aspects = [];
    ASPECTS.forEach(function (asp) {
      if (asp.q.test(nq) || asp.q.test(q)) {
        var covered = asp.id === 'howmany' ? /\d/.test(digits(a)) : asp.a.test(na);
        aspects.push({ id: asp.id, label: asp.label, covered: covered });
      }
    });
    if (kwCov === null && !aspects.length) return { ok: false, notes: ['السؤال ما فيهوش كلمات مفتاحية أو أداة استفهام قابلة للقياس — اكتبه بصياغة أوضح'] };
    var aspCov = aspects.length ? aspects.filter(function (x) { return x.covered; }).length / aspects.length : null;
    var score = 0;
    score += kwCov === null ? 3 : Math.round(kwCov * 6);
    score += aspCov === null ? 2 : Math.round(aspCov * 4);
    score = Math.max(0, Math.min(10, score));
    var notes = [];
    if (kwCov !== null) notes.push('كلمات السؤال المغطاة في الرد: ' + coveredKw.length + '/' + kws.length + ' (' + Math.round(kwCov * 100) + '٪)');
    aspects.forEach(function (x) { notes.push((x.covered ? '✓' : '⚠️') + ' جانب «' + x.label + '»: ' + (x.covered ? 'الرد لمسه' : 'الرد ما جاوبش عليه')); });
    if (missingKw.length) notes.push('كلمات سؤال غايبة من الرد: ' + missingKw.slice(0, 6).join('، ') + ' — يا الرد ناقص يا استخدم مرادفات');
    if (score >= 8) notes.push('الرد بيغطي السؤال من كل جوانبه ✓');
    else if (score < 5) notes.push('🚨 الرد بيهرب من السؤال — اطلب إعادة إجابة بنقطة نقطة');
    return { ok: true, score: score, keywordCoverage: kwCov === null ? null : Math.round(kwCov * 100), coveredKeywords: coveredKw, missingKeywords: missingKw, aspects: aspects, notes: notes };
  };

  // 257) Explain a 5-field cron expression in Arabic and compute its
  // next run (UTC schedule, Cairo wall-clock shown). Supports *,
  // */n, a, a-b and a,b lists — the shapes our vercel.json uses.
  function parseCronField(field, min, max) {
    var out = {};
    var parts = String(field).split(',');
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].trim();
      var step = 1, base = p;
      if (p.indexOf('/') >= 0) {
        var sp = p.split('/');
        base = sp[0]; step = parseInt(sp[1], 10);
        if (!isFinite(step) || step < 1) return null;
      }
      var lo, hi;
      if (base === '*') { lo = min; hi = max; }
      else if (base.indexOf('-') > 0) {
        var rp = base.split('-');
        lo = parseInt(rp[0], 10); hi = parseInt(rp[1], 10);
        if (!isFinite(lo) || !isFinite(hi)) return null;
      } else {
        lo = hi = parseInt(base, 10);
        if (!isFinite(lo)) return null;
      }
      if (lo < min || hi > max || lo > hi) return null;
      for (var v = lo; v <= hi; v += step) out[v] = 1;
    }
    return out;
  }
  var DOW_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  L.cronExplain = function (expr, nowMs) {
    var e = String(expr || '').trim();
    var fields = e.split(/\s+/);
    if (fields.length !== 5) return { ok: false, notes: ['تعبير cron لازم 5 خانات: دقيقة ساعة يوم-شهر شهر يوم-أسبوع — مثال: 0 6 * * *'] };
    var mins = parseCronField(fields[0], 0, 59), hrs = parseCronField(fields[1], 0, 23),
      doms = parseCronField(fields[2], 1, 31), mons = parseCronField(fields[3], 1, 12),
      dows = parseCronField(fields[4], 0, 7);
    if (!mins || !hrs || !doms || !mons || !dows) return { ok: false, notes: ['خانة غير صالحة في التعبير — راجع النطاقات: دقيقة 0-59، ساعة 0-23، يوم 1-31، شهر 1-12، أسبوع 0-7'] };
    if (dows[7]) { dows[0] = 1; delete dows[7]; }
    function listKeys(o) { return Object.keys(o).map(Number).sort(function (a, b) { return a - b; }); }
    var desc = [];
    var ml = listKeys(mins), hl = listKeys(hrs);
    if (fields[0] === '*' && fields[1] === '*') desc.push('كل دقيقة');
    else if (ml.length === 1 && hl.length === 1) desc.push('الساعة ' + String(hl[0]).padStart(2, '0') + ':' + String(ml[0]).padStart(2, '0') + ' UTC');
    else desc.push('دقائق [' + ml.join('،') + '] في ساعات [' + hl.join('،') + '] UTC');
    if (fields[2] !== '*') desc.push('أيام الشهر: ' + listKeys(doms).join('،'));
    if (fields[3] !== '*') desc.push('شهور: ' + listKeys(mons).join('،'));
    if (fields[4] !== '*') desc.push('أيام الأسبوع: ' + listKeys(dows).map(function (d) { return DOW_AR[d]; }).join('، '));
    var now = (typeof nowMs === 'number' && isFinite(nowMs)) ? nowMs : Date.now();
    var t = new Date(now);
    t.setUTCSeconds(0, 0);
    var found = null;
    for (var i = 0; i < 366 * 24 * 60; i++) {
      t = new Date(t.getTime() + 60000);
      if (!mins[t.getUTCMinutes()] || !hrs[t.getUTCHours()] || !mons[t.getUTCMonth() + 1]) continue;
      var domMatch = !!doms[t.getUTCDate()], dowMatch = !!dows[t.getUTCDay()];
      var dayOk = (fields[2] === '*' && fields[4] === '*') ? true
        : (fields[2] !== '*' && fields[4] !== '*') ? (domMatch || dowMatch)
        : (fields[2] !== '*' ? domMatch : dowMatch);
      if (dayOk) { found = t; break; }
    }
    if (!found) return { ok: false, notes: ['ما لقيتش تشغيل جاي خلال سنة — التعبير مستحيل (مثلًا 31 فبراير)'] };
    var cairo = null;
    try {
      cairo = found.toLocaleString('ar-EG', { timeZone: 'Africa/Cairo', weekday: 'long', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (err) { cairo = null; }
    var minutesUntil = Math.round((found.getTime() - now) / 60000);
    var notes = [];
    notes.push('المعنى: ' + desc.join(' — '));
    notes.push('التشغيل الجاي (UTC): ' + found.toISOString().slice(0, 16).replace('T', ' '));
    if (cairo) notes.push('بتوقيت القاهرة: ' + cairo);
    notes.push('بعد ' + minutesUntil + ' دقيقة من دلوقتي');
    return { ok: true, description: desc.join(' — '), nextUTC: found.toISOString(), nextCairo: cairo, minutesUntil: minutesUntil, notes: notes };
  };

  // 258) Score the live viewport facts: meta viewport present, sane
  // width, device pixel ratio, safe-area readable, keyboard inset
  // measurable. The button gathers the real values on Teva's phone.
  L.viewportAudit = function (facts) {
    var f = facts || {};
    function num(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
    var width = num(f.width), height = num(f.height), dpr = num(f.dpr),
      safeBottom = num(f.safeBottom), kbInset = num(f.kbInset);
    var meta = !!f.hasViewportMeta;
    var score = 0;
    score += meta ? 3 : 0;
    score += (width !== null && width >= 320 && width <= 480) ? 3 : (width !== null && width > 480) ? 2 : 0;
    score += (dpr !== null && dpr >= 2) ? 2 : (dpr !== null && dpr >= 1.5) ? 1 : 0;
    score += safeBottom !== null ? 1 : 0;
    score += kbInset !== null ? 1 : 0;
    var notes = [];
    notes.push('العرض: ' + (width === null ? 'غير معروف' : width + 'px') + ' — الارتفاع: ' + (height === null ? 'غير معروف' : height + 'px') + ' — DPR: ' + (dpr === null ? 'غير معروف' : dpr));
    notes.push('meta viewport: ' + (meta ? 'موجود ✓' : 'مش موجود ✗') + ' — safe-area سفلي: ' + (safeBottom === null ? 'غير مقروء' : safeBottom + 'px') + ' — إزاحة الكيبورد: ' + (kbInset === null ? 'غير مقاسة' : kbInset + 'px'));
    if (!meta) notes.push('🚨 من غير meta viewport الموبايل هيعرض الصفحة مصغرة — ده أساس تجربة الموبايل');
    if (width !== null && width < 320) notes.push('⚠️ عرض ضيق جدًا — الأزرار ممكن تتزاحم؛ راجع أحجام اللمس');
    if (dpr !== null && dpr < 1.5) notes.push('⚠️ كثافة بكسل منخفضة — الأيقونات والنصوص هتبان أقل حدة');
    if (kbInset !== null && kbInset > 0) notes.push('الكيبورد مفتوح دلوقتي (إزاحة ' + kbInset + 'px) — الكمبوزر المفروض راكب فوقه');
    if (score >= 8) notes.push('بيئة العرض سليمة لتجربة موبايل مظبوطة ✓');
    return { ok: true, score: score, width: width, height: height, dpr: dpr, safeBottom: safeBottom, kbInset: kbInset, hasViewportMeta: meta, notes: notes };
  };

  // 259) Estimate image weight by format and quality (bytes-per-pixel
  // model), compare all formats at the same quality, and price the
  // saving against PNG — the thumbnail/upload budget decision.
  function bppFor(format, quality) {
    var q = quality / 100;
    if (format === 'jpeg') return 0.08 + q * 0.35;
    if (format === 'webp') return 0.05 + q * 0.25;
    if (format === 'avif') return 0.04 + q * 0.18;
    return 1.8; // png (quality ignored)
  }
  L.imageWeight = function (input) {
    var f = input || {};
    var w = Math.round(Number(f.width)), h = Math.round(Number(f.height));
    if (!isFinite(w) || !isFinite(h) || w < 16 || h < 16 || w > 20000 || h > 20000) {
      return { ok: false, notes: ['ادخل أبعاد صورة صحيحة (عرض × ارتفاع بالبكسل)'] };
    }
    var quality = Math.round(Number(f.quality));
    if (!isFinite(quality)) quality = 80;
    quality = Math.max(10, Math.min(100, quality));
    var format = ['jpeg', 'webp', 'avif', 'png'].indexOf(String(f.format || 'jpeg').toLowerCase()) >= 0 ? String(f.format).toLowerCase() : 'jpeg';
    var pixels = w * h;
    function kb(fmt) { return Math.round(pixels * bppFor(fmt, quality) / 1024); }
    var comparisons = ['jpeg', 'webp', 'avif', 'png'].map(function (fmt) { return { format: fmt, kb: kb(fmt) }; });
    var estKB = kb(format);
    var pngKB = kb('png');
    var savings = pngKB > 0 ? Math.round((1 - estKB / pngKB) * 100) : 0;
    var best = comparisons.slice().sort(function (a, b) { return a.kb - b.kb; })[0];
    var score = estKB <= 200 ? 10 : estKB <= 500 ? 8 : estKB <= 1000 ? 6 : estKB <= 2000 ? 4 : estKB <= 4000 ? 2 : 0;
    var notes = [];
    notes.push(w + '×' + h + ' بصيغة ' + format + ' جودة ' + quality + ' ≈ ' + estKB + 'KB');
    notes.push('المقارنة بنفس الجودة: ' + comparisons.map(function (c) { return c.format + ' ' + c.kb + 'KB'; }).join(' — '));
    if (format !== 'png') notes.push('التوفير مقابل PNG: ' + savings + '٪');
    if (best.format !== format) notes.push('الأخف هنا: ' + best.format + ' (' + best.kb + 'KB) — لو المنصة بتدعمه');
    if (estKB > 1000) notes.push('⚠️ فوق 1MB — صغّر الأبعاد أو اخفض الجودة لـ75 قبل الرفع عشان التحميل ما يبقاش تقيل');
    if (score >= 8) notes.push('وزن خفيف مناسب للرفع والمشاركة ✓');
    return { ok: true, score: score, estKB: estKB, format: format, quality: quality, comparisons: comparisons, best: best.format, savingsVsPng: savings, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta51panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 253–259'); h.style.flex = '1';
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

  tool('253) تطابق مقتطف البحث مع عنوان الصفحة (كشف الطُعم)', function (s) {
    var q = el('input'); q.placeholder = 'كلمات بحثك (اختياري)';
    var t = el('textarea'); t.placeholder = 'الصق مقتطف نتيجة البحث'; t.style.minHeight = '70px';
    var ti = el('input'); ti.placeholder = 'عنوان الصفحة بعد فتحها';
    var b = el('button', 'ta22btn primary', 'افحص التطابق'); var o = out(s);
    b.onclick = function () { scored(o, L.snippetAlignment(t.value, ti.value, q.value)); };
    s.appendChild(q); s.appendChild(t); s.appendChild(ti); s.appendChild(b);
  });

  tool('254) ميزانية رسم المحادثة (قياس حي على جهازك)', function (s) {
    s.appendChild(el('div', null, 'بيقيس رسايل وصور وكتل كود المحادثة الحالية فعليًا ويقدّر زمن الرسم مقابل إطار 60fps.'));
    var b = el('button', 'ta22btn primary', 'قيس الرسم'); var o = out(s);
    b.onclick = function () {
      var msgs = document.querySelectorAll('#chat .msg');
      var total = 0, long = 0;
      msgs.forEach(function (m) { var len = (m.textContent || '').length; total += len; if (len > 1200) long++; });
      var facts = {
        messages: msgs.length,
        avgChars: msgs.length ? Math.round(total / msgs.length) : 0,
        images: document.querySelectorAll('#chat img').length,
        codeBlocks: document.querySelectorAll('#chat pre').length,
        longMessages: long
      };
      scored(o, L.renderBudget(facts));
    };
    s.appendChild(b);
  });

  tool('255) مخطط أنفاس التعليق الصوتي', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق سطور التعليق — سطر لكل جملة، بالفواصل الطبيعية'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'خطط الأنفاس'); var o = out(s);
    b.onclick = function () {
      var r = L.breathPlanner(t.value);
      o.textContent = r.ok ? ('[' + r.score + '/10]\n' + notesText(r) + '\n\nالخطة (⏸ = وقفة نَفَس):\n' + r.planText) : notesText(r);
      if (r.ok) copy(r.planText, 'خطة الأنفاس اتنسخت ✓');
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('256) فاحص تغطية الرد للسؤال', function (s) {
    var q = el('textarea'); q.placeholder = 'الصق السؤال'; q.style.minHeight = '60px';
    var a = el('textarea'); a.placeholder = 'الصق الرد — هفحص كل جانب من السؤال (مين/إمتى/فين/ليه/إزاي/كام)'; a.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'افحص التغطية'); var o = out(s);
    b.onclick = function () { scored(o, L.questionCoverage(q.value, a.value)); };
    s.appendChild(q); s.appendChild(a); s.appendChild(b);
  });

  tool('257) شارح جداول cron والتشغيل الجاي بتوقيت القاهرة', function (s) {
    var t = el('input'); t.placeholder = 'مثال: 0 6 * * *  (ملخص 08:00 القاهرة = 06:00 UTC)';
    t.style.direction = 'ltr';
    var b = el('button', 'ta22btn primary', 'اشرح واحسب'); var o = out(s);
    b.onclick = function () { var r = L.cronExplain(t.value); o.textContent = notesText(r); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('258) تدقيق العرض والـsafe-area على جهازك', function (s) {
    s.appendChild(el('div', null, 'بيقرأ عرض الشاشة وكثافة البكسل والـsafe-area وإزاحة الكيبورد فعليًا من جهازك.'));
    var b = el('button', 'ta22btn primary', 'دقّق العرض'); var o = out(s);
    b.onclick = function () {
      var probe = el('div'); probe.style.cssText = 'position:fixed;visibility:hidden;padding-bottom:env(safe-area-inset-bottom,0px)';
      document.body.appendChild(probe);
      var safe = parseFloat(getComputedStyle(probe).paddingBottom) || 0;
      probe.remove();
      var kbRaw = getComputedStyle(document.documentElement).getPropertyValue('--kb-inset');
      var facts = {
        width: window.innerWidth, height: window.innerHeight,
        dpr: window.devicePixelRatio || 1,
        safeBottom: safe,
        kbInset: kbRaw ? (parseFloat(kbRaw) || 0) : 0,
        hasViewportMeta: !!document.querySelector('meta[name="viewport"]')
      };
      scored(o, L.viewportAudit(facts));
    };
    s.appendChild(b);
  });

  tool('259) مقدّر وزن الصورة بالصيغة والجودة', function (s) {
    var w = el('input'); w.placeholder = 'العرض (مثال 1080)'; w.inputMode = 'numeric';
    var hh = el('input'); hh.placeholder = 'الارتفاع (مثال 1920)'; hh.inputMode = 'numeric';
    var q = el('input'); q.placeholder = 'الجودة 10-100 (افتراضي 80)'; q.inputMode = 'numeric';
    var b = el('button', 'ta22btn primary', 'قدّر الوزن'); var o = out(s);
    b.onclick = function () {
      var r = L.imageWeight({ width: w.value, height: hh.value, format: 'jpeg', quality: q.value || 80 });
      o.textContent = r.ok ? ('[' + r.score + '/10]\n' + notesText(r)) : notesText(r);
    };
    s.appendChild(w); s.appendChild(hh); s.appendChild(q); s.appendChild(b);
  });

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta51drawerSec')) return;
    var sec = el('div'); sec.id = 'ta51drawerSec';
    sec.appendChild(el('strong', null, '🛠️ أدوات 253–259'));
    var b = el('button', 'ta22btn', '🛠️ تطابق مقتطف + ميزانية رسم + أنفاس صوت + تغطية سؤال + cron + تدقيق عرض + وزن صورة');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta51 = L;
})();
