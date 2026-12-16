// ta-pro50-v1 — hourly 2026-12-16: items 246-252
// 246 answer evidence map (each claim sentence -> source marker coverage),
// 247 hook promise-payoff checker (does the ending pay the opening promise),
// 248 scene transition continuity checker (character/location carry-over),
// 249 comment-reply safety checker (de-escalation, no insult-back, no promises),
// 250 offline readiness scorer (SW/cache/queue/version age on the device),
// 251 numeral style converter for subtitles (Western <-> Arabic-Indic),
// 252 panel focus-restore + Escape stack (mobile/accessibility UX).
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
  function sentencesOf(s) {
    return String(s || '').split(/(?<=[.!؟?\n])\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
  }

  // 246) Map every claim-bearing sentence (has a number, a date, or a
  // factual verb) to a source marker in the same sentence: [n], a URL,
  // or «حسب/وفق/المصدر». Unsupported claims are listed, not hidden.
  var CLAIM_HINT = /(زاد|نقص|بلغ|وصل|حقق|سجل|نشر|اعلن|أعلن|قال|حدث|وقع|بدأ|انتهى|ارتفع|انخفض)/;
  var SOURCE_HINT = /(\[\d+\]|https?:\/\/|حسب|وفق|المصدر|دراسة|تقرير|بيانات)/;
  L.evidenceMap = function (text) {
    var s = String(text || '').trim();
    if (words(s).length < 12) return { ok: false, notes: ['الصق رد فيه ادعاءات وأرقام (12 كلمة على الأقل)'] };
    var sents = sentencesOf(s);
    var claims = [], supported = 0, unsupported = [];
    sents.forEach(function (sent) {
      var hasNumber = /\d/.test(digits(sent));
      var isClaim = hasNumber || CLAIM_HINT.test(normAr(sent));
      if (!isClaim) return;
      var sup = SOURCE_HINT.test(sent);
      claims.push({ text: sent.slice(0, 100), supported: sup, hasNumber: hasNumber });
      if (sup) supported++; else unsupported.push(sent.slice(0, 90));
    });
    if (!claims.length) return { ok: true, score: 10, claims: 0, supported: 0, unsupported: [], coverage: 100, notes: ['مفيش ادعاءات رقمية أو وقائعية مكشوفة — النص رأي/سرد مش محتاج مصادر ✓'] };
    var coverage = Math.round(supported / claims.length * 100);
    var score = Math.max(0, Math.round(coverage / 10) - (unsupported.length > 2 ? 1 : 0));
    var notes = [];
    notes.push(claims.length + ' ادعاء — مدعوم بمصدر في نفس الجملة: ' + supported + ' (' + coverage + '٪ تغطية)');
    unsupported.slice(0, 3).forEach(function (u) { notes.push('⚠️ من غير مصدر: «' + u + '» — ضيف [رقم المصدر] أو «حسب…» أو خفّفها لتقدير'); });
    if (coverage >= 80) notes.push('التغطية قوية — الرد قابل للتدقيق ✓');
    else if (coverage < 50) notes.push('🚨 أقل من نص الادعاءات مدعوم — راجع قبل ما تعتمد الرد');
    return { ok: true, score: score, claims: claims.length, supported: supported, unsupported: unsupported, coverage: coverage, map: claims, notes: notes };
  };

  // 247) The hook makes a promise (a question, a mystery object, a
  // number). The payoff must echo that promise in the last third —
  // otherwise viewers feel cheated and retention dies at the end.
  L.promisePayoff = function (script) {
    var lines = String(script || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    if (lines.length < 4) return { ok: false, notes: ['الصق السكربت سطر لكل مشهد/جملة (4 سطور على الأقل)'] };
    var hook = lines[0];
    var hookWords = words(hook).filter(function (w) { return w.length >= 3; });
    var hasQuestion = /[؟?]/.test(hook);
    var hasNumber = /\d/.test(digits(hook));
    var mystery = /(سر|لغز|اختف|مختفي|غريب|محدش|لا احد|لا أحد|مجهول|رسالة|صوت|ظل)/.test(normAr(hook));
    var promiseStrength = (hasQuestion ? 1 : 0) + (hasNumber ? 1 : 0) + (mystery ? 1 : 0) + (hookWords.length <= 9 ? 1 : 0);
    var lastThird = lines.slice(Math.floor(lines.length * 2 / 3)).join(' ');
    var ltWords = {}; words(lastThird).forEach(function (w) { ltWords[w] = 1; });
    var echoed = hookWords.filter(function (w) { return ltWords[w]; });
    var echoShare = hookWords.length ? echoed.length / hookWords.length : 0;
    var reveal = /(اكتشف|ظهر|بان|اتضح|الحقيقة|طلع|كان|رجع|فتح|وجد|لقى|لقي)/.test(normAr(lastThird));
    var score = 0;
    score += Math.min(4, promiseStrength);
    score += echoShare >= 0.4 ? 3 : echoShare >= 0.2 ? 2 : echoShare > 0 ? 1 : 0;
    score += reveal ? 3 : 0;
    var notes = [];
    notes.push('قوة الوعد في أول سطر: ' + promiseStrength + '/4' + (hasQuestion ? ' (سؤال)' : '') + (hasNumber ? ' (رقم)' : '') + (mystery ? ' (لغز)' : ''));
    notes.push('صدى الوعد في الثلث الأخير: ' + echoed.length + '/' + hookWords.length + ' كلمة (' + Math.round(echoShare * 100) + '٪)' + (echoed.length ? ' — ' + echoed.slice(0, 5).join('، ') : ''));
    if (echoShare < 0.2) notes.push('⚠️ النهاية ما بترجعش للوعد — المشاهد هيحس إن الهوك كان طُعم؛ اربط كشف النهاية بكلمة من أول سطر');
    if (!reveal) notes.push('⚠️ مفيش فعل كشف في الثلث الأخير (اكتشف/ظهر/اتضح…) — الوعد محتاج لحظة إيفاء واضحة');
    if (promiseStrength < 2) notes.push('⚠️ الوعد نفسه ضعيف — ضيف سؤال أو رقم أو لغز في أول سطر');
    if (score >= 8) notes.push('الوعد بيتدفع في النهاية — بناء سليم ✓');
    return { ok: true, score: score, promiseStrength: promiseStrength, echoShare: Math.round(echoShare * 100), echoed: echoed, reveal: reveal, notes: notes };
  };

  // 248) Between scenes, at least one anchor (a character name or a
  // place word) should carry over, or the cut needs an explicit time/
  // place bridge. Abrupt anchor-less jumps are flagged per transition.
  var PLACE_HINT = /(بيت|شارع|قريه|قرية|سوق|مدرسه|مدرسة|بحر|جبل|غرفه|غرفة|باب|حاره|حارة|ميدان|محطه|محطة|سطح|بئر|بير)/;
  var BRIDGE_HINT = /(بعد|في اليوم|تاني يوم|ثاني يوم|صباح|مساء|ليل|ساعه|ساعة|مرت|عدت|في نفس|بينما|عندما|لما)/;
  L.sceneContinuity = function (text, namesCsv) {
    var blocks = String(text || '').split(/\n\s*\n/).map(function (b) { return b.trim(); }).filter(Boolean);
    if (blocks.length === 1) {
      var lines = String(text || '').split('\n').map(function (b) { return b.trim(); }).filter(Boolean);
      var sceneLines = lines.filter(function (l) { return /مشهد|scene/i.test(l); });
      if (sceneLines.length >= 2) {
        blocks = []; var cur = '';
        lines.forEach(function (l) {
          if (/مشهد|scene/i.test(l) && cur) { blocks.push(cur); cur = l; } else cur += (cur ? '\n' : '') + l;
        });
        if (cur) blocks.push(cur);
      }
    }
    if (blocks.length < 2) return { ok: false, notes: ['افصل المشاهد بسطر فاضي أو ابدأ كل مشهد بـ«مشهد N» (مشهدين على الأقل)'] };
    var names = String(namesCsv || '').split(/[,،]/).map(function (n) { return normAr(n); }).filter(Boolean);
    var jumps = [];
    for (var i = 1; i < blocks.length; i++) {
      var prev = normAr(blocks[i - 1]), next = normAr(blocks[i]);
      var nameCarry = names.some(function (n) { return prev.indexOf(n) >= 0 && next.indexOf(n) >= 0; });
      var placeCarry = PLACE_HINT.test(prev) && PLACE_HINT.test(next) &&
        (prev.match(new RegExp(PLACE_HINT.source, 'g')) || []).some(function (p) { return next.indexOf(p) >= 0; });
      var bridge = BRIDGE_HINT.test(next.slice(0, 120));
      var anchored = nameCarry || placeCarry || bridge;
      jumps.push({ to: i + 1, anchored: anchored, nameCarry: nameCarry, placeCarry: placeCarry, bridge: bridge });
    }
    var bad = jumps.filter(function (j) { return !j.anchored; });
    var score = Math.max(0, 10 - bad.length * 2 - (names.length ? 0 : 1));
    var notes = [];
    notes.push(blocks.length + ' مشهد — ' + jumps.length + ' انتقال، من غير مرساة استمرارية: ' + bad.length);
    bad.forEach(function (j) { notes.push('⚠️ الانتقال للمشهد ' + j.to + ' قفزة مفاجئة — اسم شخصية أو مكان مشترك، أو جسر زمني («تاني يوم…»)'); });
    if (!names.length) notes.push('ملحوظة: من غير قائمة أسماء الشخصيات الفحص بيعتمد على الأماكن والجسور بس — ضيف الأسماء لنتيجة أدق');
    if (!bad.length) notes.push('كل الانتقالات مربوطة — المشاهد هيتابع من غير توهان ✓');
    return { ok: true, score: score, scenes: blocks.length, jumps: jumps, abrupt: bad.length, notes: notes };
  };

  // 249) A reply to a hostile comment must de-escalate: no insult
  // back, no absolute promises, no personal-data requests, and at
  // least one calm acknowledgement. Score the draft before posting.
  var INSULT_BACK = /(انت غبي|انتى غبية|انت جاهل|اخرس|اسكت|انت مريض|تافه|حقير|غبي|جاهل|مجنون)/;
  var PROMISE_RISK = /(اوعدك|أوعدك|هنزل بكره|هنزل بكرة|اكيد هنعمل|أكيد هنعمل|مضمون|100%|100٪)/;
  var PERSONAL_ASK = /(رقم تليفونك|رقم موبايلك|عنوانك|ابعت رقمك|كلمني خاص|واتسابك)/;
  var CALM = /(شكرا|شكرًا|معاك حق|فاهمك|وجهة نظر|هنراجع|بنراجع|رايك مهم|رأيك مهم|اسف|آسف|نعتذر)/;
  L.replySafety = function (reply) {
    var s = String(reply || '').trim();
    if (words(s).length < 3) return { ok: false, notes: ['الصق مسودة الرد على التعليق'] };
    var ns = normAr(s);
    var insult = INSULT_BACK.test(ns), promise = PROMISE_RISK.test(s) || PROMISE_RISK.test(ns),
      personal = PERSONAL_ASK.test(ns), calm = CALM.test(ns);
    var caps = (s.match(/[!؟?]{2,}/g) || []).length;
    var score = 10 - (insult ? 5 : 0) - (personal ? 3 : 0) - (promise ? 2 : 0) - (calm ? 0 : 2) - Math.min(2, caps);
    var notes = [];
    if (insult) notes.push('🚨 الرد فيه رد إهانة — ده بيصعّد وبيضر القناة؛ احذف أي وصف للمعلّق');
    if (personal) notes.push('🚨 طلب بيانات شخصية/تواصل خاص — ممنوع في الردود العامة');
    if (promise) notes.push('⚠️ وعد مطلق أو موعد مؤكد — خفّفه («هنراجع ونعلن») عشان ما يبقاش التزام عليك');
    if (!calm) notes.push('⚠️ مفيش إقرار هادي (شكرًا/معاك حق/هنراجع) — الرد الجاف بيبان دفاعي');
    if (caps) notes.push('⚠️ علامات تعجب/استفهام مكررة (' + caps + ') — بتبان صراخ');
    if (score >= 8) notes.push('الرد هادي وآمن للنشر ✓');
    else if (score < 5) notes.push('ما تنشرش الرد ده — اكتبه من جديد بنبرة هادية');
    return { ok: true, score: Math.max(0, score), insult: insult, promise: promise, personal: personal, calm: calm, notes: notes };
  };

  // 250) Offline readiness from measurable device facts: service
  // worker active, cached static files count, queued offline messages,
  // and how old the running version is. Pure scoring; the button
  // gathers the real values on Teva's phone.
  L.offlineReadiness = function (facts) {
    var f = facts || {};
    var sw = !!f.swActive, cached = (typeof f.cachedCount === 'number') ? f.cachedCount : 0,
      queued = (typeof f.queuedCount === 'number') ? f.queuedCount : 0,
      ageH = (typeof f.versionAgeHours === 'number' && isFinite(f.versionAgeHours)) ? f.versionAgeHours : null,
      online = f.online !== false;
    var score = 0;
    score += sw ? 4 : 0;
    score += cached >= 30 ? 3 : cached >= 10 ? 2 : cached >= 1 ? 1 : 0;
    score += ageH === null ? 1 : ageH <= 24 ? 2 : ageH <= 72 ? 1 : 0;
    score += queued === 0 ? 1 : 0;
    var notes = [];
    notes.push('عامل الخدمة (SW): ' + (sw ? 'شغال ✓' : 'مش شغال ✗') + ' — ملفات مخزّنة: ' + cached + ' — رسايل في طابور الأوفلاين: ' + queued + ' — النت: ' + (online ? 'متصل' : 'غير متصل'));
    if (!sw) notes.push('🚨 من غير SW التطبيق مش هيفتح أوفلاين — افتحه مرة أونلاين وسيبه ثواني عشان يثبّت');
    if (cached < 10) notes.push('⚠️ الكاش شبه فاضي — افتح الأدوات مرة وانت أونلاين عشان تتخزن');
    if (queued) notes.push('⚠️ ' + queued + ' رسالة مستنية نت — هتتبعت لوحدها أول ما الاتصال يرجع');
    if (ageH !== null && ageH > 72) notes.push('⚠️ نسختك عمرها ' + Math.round(ageH) + ' ساعة — حدّث عشان آخر إصلاحات توصل');
    if (score >= 8) notes.push('جاهز يشتغل أوفلاين ويبعت لما النت يرجع ✓');
    return { ok: true, score: score, swActive: sw, cachedCount: cached, queuedCount: queued, versionAgeHours: ageH, notes: notes };
  };

  // 251) Convert every digit in subtitle/description text to one
  // numeral system (Western 123 or Arabic-Indic ١٢٣) so a video never
  // mixes systems. Percent sign follows the chosen system.
  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  L.convertNumerals = function (text, target) {
    var s = String(text || '');
    if (!s.trim()) return { ok: false, notes: ['الصق نص الترجمة أو الوصف'] };
    var toAr = target === 'ar';
    var converted = 0;
    var out = s.replace(/[0-9٠-٩۰-۹]/g, function (c) {
      var n = digits(c);
      var d = parseInt(n, 10);
      if (!isFinite(d)) return c;
      converted++;
      return toAr ? AR_DIGITS[d] : String(d);
    });
    out = toAr ? out.replace(/%/g, '٪') : out.replace(/٪/g, '%');
    var hadWestern = /[0-9]/.test(s), hadArabic = /[٠-٩۰-۹]/.test(s);
    var notes = [];
    notes.push('اتحوّل ' + converted + ' رقم لنظام ' + (toAr ? 'الأرقام العربية ١٢٣' : 'الأرقام الغربية 123'));
    if (hadWestern && hadArabic) notes.push('النص كان مخلوط النظامين — بقى موحّد ✓');
    else notes.push('النص كان بنظام واحد أصلًا — التحويل للتنسيق بس');
    return { ok: true, text: out, converted: converted, mixed: hadWestern && hadArabic, notes: notes };
  };

  // 252) Panel stack discipline: opening a panel remembers the
  // element that had focus; Escape closes only the top panel; closing
  // restores focus to the opener (composer keeps the keyboard context
  // on mobile instead of losing it behind a panel).
  L.panelStackStep = function (stack, action, id) {
    var st = (stack || []).slice();
    if (action === 'open') {
      if (st.indexOf(id) < 0) st.push(id);
      return { stack: st, top: id, closed: null };
    }
    if (action === 'escape' || action === 'closeTop') {
      var closed = st.length ? st.pop() : null;
      return { stack: st, top: st.length ? st[st.length - 1] : null, closed: closed };
    }
    if (action === 'close') {
      var i = st.indexOf(id);
      if (i >= 0) st.splice(i, 1);
      return { stack: st, top: st.length ? st[st.length - 1] : null, closed: id };
    }
    return { stack: st, top: st.length ? st[st.length - 1] : null, closed: null };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta50panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 246–252'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { closePanel(); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) closePanel(); });
  document.body.appendChild(wrap);

  // 252 wiring: remember the opener, restore focus on close, Escape
  // closes this panel only when it is the topmost open .ta22panel.
  var openerEl = null, stack = [];
  function openPanel() {
    openerEl = document.activeElement || null;
    stack = L.panelStackStep(stack, 'open', 'ta50panel').stack;
    wrap.classList.add('open');
    var first = wrap.querySelector('textarea, input, button');
    if (first) setTimeout(function () { try { first.focus(); } catch (e) {} }, 60);
  }
  function closePanel() {
    stack = L.panelStackStep(stack, 'close', 'ta50panel').stack;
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

  tool('246) خريطة أدلة الرد (ادعاء ↔ مصدر)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق رد فيه أرقام وادعاءات — هرصد اللي من غير مصدر في نفس الجملة'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'اعمل الخريطة'); var o = out(s);
    b.onclick = function () { scored(o, L.evidenceMap(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('247) فاحص وعد الهوك وإيفائه في النهاية', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق السكربت — سطر لكل جملة/مشهد'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'افحص الوعد'); var o = out(s);
    b.onclick = function () { scored(o, L.promisePayoff(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('248) فاحص استمرارية انتقالات المشاهد', function (s) {
    var n = el('input'); n.placeholder = 'أسماء الشخصيات (مفصولة بفاصلة) — مثال: سامي، نورة';
    var t = el('textarea'); t.placeholder = 'المشاهد مفصولة بسطر فاضي، أو كل مشهد يبدأ بـ«مشهد N»'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'افحص الانتقالات'); var o = out(s);
    b.onclick = function () { scored(o, L.sceneContinuity(t.value, n.value)); };
    s.appendChild(n); s.appendChild(t); s.appendChild(b);
  });

  tool('249) فاحص أمان الرد على تعليق سلبي', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق مسودة ردك على تعليق هجومي قبل ما تنشرها'; t.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'افحص الرد'); var o = out(s);
    b.onclick = function () { scored(o, L.replySafety(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('250) قياس الجاهزية للأوفلاين على جهازك', function (s) {
    s.appendChild(el('div', null, 'بيقيس عامل الخدمة والكاش وطابور الرسايل وعمر النسخة فعليًا على جهازك.'));
    var b = el('button', 'ta22btn primary', 'قيس الجاهزية'); var o = out(s);
    b.onclick = function () {
      var facts = { swActive: false, cachedCount: 0, queuedCount: 0, versionAgeHours: null, online: navigator.onLine };
      try {
        var q = JSON.parse(localStorage.getItem('zx_chatq') || '[]');
        facts.queuedCount = Array.isArray(q) ? q.length : 0;
      } catch (e) { facts.queuedCount = 0; }
      var meta = document.querySelector('meta[name="app-version"]');
      if (meta) {
        var m = /(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})/.exec(meta.content || '');
        if (m) {
          var built = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 2, +m[5]);
          facts.versionAgeHours = Math.max(0, (Date.now() - built) / 3600000);
        }
      }
      var finish = function () { scored(o, L.offlineReadiness(facts)); };
      if (navigator.serviceWorker && navigator.serviceWorker.controller) facts.swActive = true;
      if (window.caches) {
        caches.keys().then(function (keys) {
          if (!keys.length) { finish(); return; }
          caches.open(keys[keys.length - 1]).then(function (c) { return c.keys(); })
            .then(function (reqs) { facts.cachedCount = reqs.length; finish(); })
            .catch(finish);
        }).catch(finish);
      } else finish();
    };
    s.appendChild(b);
  });

  tool('251) موحّد نظام الأرقام للترجمة والوصف', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص فيه أرقام مخلوطة (123 و١٢٣)'; t.style.minHeight = '70px';
    var bAr = el('button', 'ta22btn primary', 'حوّل لعربي ١٢٣');
    var bW = el('button', 'ta22btn', 'حوّل لغربي 123');
    var o = out(s);
    bAr.onclick = function () { var r = L.convertNumerals(t.value, 'ar'); o.textContent = r.ok ? (notesText(r) + '\n\n' + r.text) : notesText(r); if (r.ok) copy(r.text, 'النص الموحّد اتنسخ ✓'); };
    bW.onclick = function () { var r = L.convertNumerals(t.value, 'west'); o.textContent = r.ok ? (notesText(r) + '\n\n' + r.text) : notesText(r); if (r.ok) copy(r.text, 'النص الموحّد اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(bAr); s.appendChild(bW);
  });

  tool('252) استرجاع التركيز وزر الهروب للوحات', function (s) {
    s.appendChild(el('div', null, 'شغال دلوقتي في اللوحة دي: الإغلاق بيرجّع التركيز للزرار اللي فتحها، وEscape بيقفل اللوحة العليا بس. جرّب: اقفل بـEscape وشوف التركيز راح فين.'));
    var b = el('button', 'ta22btn primary', 'اقفل ورجّع التركيز'); var o = out(s);
    b.onclick = function () { o.textContent = 'بيقفل… التركيز هيرجع لزرار الدرج اللي فتح اللوحة.'; setTimeout(closePanel, 400); };
    s.appendChild(b);
  });

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta50drawerSec')) return;
    var sec = el('div'); sec.id = 'ta50drawerSec';
    sec.appendChild(el('strong', null, '🛠️ أدوات 246–252'));
    var b = el('button', 'ta22btn', '🛠️ خريطة أدلة + وعد الهوك + استمرارية مشاهد + أمان رد + جاهزية أوفلاين + توحيد أرقام + تركيز اللوحات');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta50 = L;
})();
