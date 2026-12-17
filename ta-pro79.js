// ta-pro79-v1 — hourly 2026-12-17 08:06 Cairo: items 375-381
// 375 event time-order audit (quality: مدقق اتساق الأزمنة),
// 376 lazy-load planner (speed: مخطط التحميل الكسول),
// 377 link-domain audit (browsing: مدقق دومينات الروابط),
// 378 dialogue balance audit (production: مدقق توازن الحوار),
// 379 Shorts title audit (production: مدقق عنوان الشورت),
// 380 live keyboard-focus audit (interface: فحص ترتيب التركيز على الجهاز),
// 381 in-page anchor audit (quality: مدقق الروابط الداخلية).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro79-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }

  // 375) اتساق الأزمنة: حدث مكتوب قبل اللي قبله بيبوّظ أي خط زمني في تقرير
  L.timeOrder = function (text) {
    var ls = lines(text);
    if (ls.length < 2) return { ok: false, notes: ['الصق الأحداث — سطر لكل حدث بصيغة: الحدث | HH:MM'] };
    var evs = [];
    ls.forEach(function (ln) {
      var m = digits(ln).match(/(\d{1,2}):(\d{2})/);
      if (!m) return;
      var hh = parseInt(m[1], 10), mm = parseInt(m[2], 10);
      if (hh > 23 || mm > 59) { evs.push({ name: ln.split('|')[0].trim(), bad: true }); return; }
      evs.push({ name: ln.split('|')[0].trim() || ('حدث ' + (evs.length + 1)), mins: hh * 60 + mm, clock: m[1] + ':' + m[2] });
    });
    var good = evs.filter(function (e) { return !e.bad; });
    var bad = evs.filter(function (e) { return e.bad; });
    if (good.length < 2) return { ok: false, notes: ['محتاج حدثين على الأقل بأوقات صحيحة HH:MM عشان الفحص يبقى له معنى'] };
    var inversions = 0, maxGap = 0, invNotes = [];
    for (var i = 1; i < good.length; i++) {
      var gap = good[i].mins - good[i - 1].mins;
      if (gap < 0) { inversions++; invNotes.push('🔁 «' + good[i].name + '» (' + good[i].clock + ') مكتوب بعد «' + good[i - 1].name + '» (' + good[i - 1].clock + ') وهو قبله بـ' + Math.abs(gap) + ' دقيقة'); }
      else if (gap > maxGap) maxGap = gap;
    }
    var span = good[good.length - 1].mins - good[0].mins;
    var score = clamp10(10 - inversions * 3 - bad.length * 2);
    var notes = ['أحداث: ' + good.length + ' — المدى الكلي: ' + span + ' دقيقة — أطول فجوة بين حدثين: ' + maxGap + ' دقيقة'];
    if (bad.length) notes.push('❌ أوقات مستحيلة: ' + bad.map(function (e) { return e.name; }).join('، ') + ' — راجع الساعة والدقائق');
    if (!inversions && !bad.length) notes.push('✅ الترتيب الزمني سليم من أول حدث لآخر حدث — الخط الزمني جاهز للنشر');
    invNotes.forEach(function (n) { notes.push(n); });
    if (inversions) notes.push('🔧 رتّب الأحداث تصاعديًا أو صحّح الوقت الغلط — حدث بره ترتيبه بيخلي القارئ يشك في التقرير كله');
    return { ok: true, score: score, events: good.length, inversions: inversions, badTimes: bad.length, spanMin: span, maxGap: maxGap, notes: notes };
  };

  // 376) التحميل الكسول: صورة تحت الشاشة بتتحمل مع أول فتح على الفاضي
  L.lazyPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الصور — سطر لكل صورة بصيغة: الاسم | الحجم KB | فوق/تحت'] };
    var imgs = [], totalKB = 0, aboveKB = 0, belowKB = 0, heavyAbove = 0;
    ls.forEach(function (ln) {
      var parts = ln.split('|');
      if (parts.length < 3) return;
      var kb = num(parts[1]); if (kb === null || kb <= 0) return;
      var below = /تحت|below|lazy/i.test(parts[2]);
      imgs.push({ name: parts[0].trim(), kb: kb, below: below });
      totalKB += kb;
      if (below) belowKB += kb; else { aboveKB += kb; if (kb > 300) heavyAbove++; }
    });
    if (!imgs.length) return { ok: false, notes: ['ما لقيتش صور مفهومة — الصيغة: الاسم | الحجم KB | فوق/تحت'] };
    var savedPct = totalKB ? r1(belowKB / totalKB * 100) : 0;
    var secsSaved = r2(belowKB * 8 / 10000);
    var score = clamp10(4 + (savedPct >= 50 ? 4 : savedPct >= 30 ? 3 : savedPct >= 15 ? 2 : 1) - heavyAbove);
    var notes = ['صور: ' + imgs.length + ' — الكل: ' + Math.round(totalKB) + ' KB — فوق الشاشة: ' + Math.round(aboveKB) + ' KB — تحتها: ' + Math.round(belowKB) + ' KB'];
    if (belowKB > 0) notes.push('⚡ التحميل الكسول للي تحت الشاشة يوفّر ' + Math.round(belowKB) + ' KB (' + savedPct + '%) من أول تحميل — ' + secsSaved + ' ثانية على 10 Mbps');
    else notes.push('كل الصور فوق الشاشة — مفيش حاجة تتكاسل، ركّز على الضغط بدل الكسل');
    if (heavyAbove) notes.push('⚠️ ' + heavyAbove + ' صورة فوق الشاشة أكبر من 300 KB — دي أول ما العين تشوفها، اضغطها أو صغّرها قبل أي حاجة');
    notes.push('🔧 التطبيق: loading="lazy" للي تحت بس — اللي فوق الشاشة ما يتكاسلش أبدًا عشان ما يأخرش أول رسم');
    return { ok: true, score: score, imgs: imgs.length, totalKB: Math.round(totalKB), aboveKB: Math.round(aboveKB), belowKB: Math.round(belowKB), savedPct: savedPct, secsSaved: secsSaved, heavyAbove: heavyAbove, notes: notes };
  };

  // 377) دومينات الروابط: دومين شبيه بدومين رسمي بفرق حرفين هو تصيّد متنكر
  function lev(a, b) {
    var m = a.length, n = b.length, dp = [];
    for (var i = 0; i <= m; i++) { dp.push([i]); for (var j = 1; j <= n; j++) dp[i].push(i === 0 ? j : 0); }
    for (var x = 1; x <= m; x++) for (var y = 1; y <= n; y++) dp[x][y] = Math.min(dp[x - 1][y] + 1, dp[x][y - 1] + 1, dp[x - 1][y - 1] + (a[x - 1] === b[y - 1] ? 0 : 1));
    return dp[m][n];
  }
  L.domainAudit = function (text) {
    var urls = String(text || '').match(/https?:\/\/[^\s"'<>]+/gi) || [];
    if (!urls.length) return { ok: false, notes: ['الصق نص فيه روابط http/https عشان الفحص يشتغل'] };
    var byDomain = {}, httpCount = 0, parsed = 0;
    urls.forEach(function (u) {
      var host = null;
      try { host = new URL(u).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return; }
      if (!host) return;
      parsed++;
      byDomain[host] = (byDomain[host] || 0) + 1;
      if (/^http:\/\//i.test(u)) httpCount++;
    });
    if (!parsed) return { ok: false, notes: ['الروابط الموجودة مش قابلة للقراءة — راجع صيغتها'] };
    var domains = Object.keys(byDomain).sort();
    var lookalikes = [];
    for (var i = 0; i < domains.length; i++) for (var j = i + 1; j < domains.length; j++) {
      if (lev(domains[i], domains[j]) <= 2) lookalikes.push(domains[i] + ' ~ ' + domains[j]);
    }
    var score = clamp10(10 - lookalikes.length * 3 - httpCount);
    var notes = ['روابط: ' + parsed + ' — دومينات مختلفة: ' + domains.length + ' — http من غير تشفير: ' + httpCount];
    domains.slice(0, 8).forEach(function (d) { notes.push('🌐 ' + d + ' ×' + byDomain[d]); });
    if (lookalikes.length) notes.push('🚨 دومينات شبيهة ببعض بفرق حرف أو حرفين: ' + lookalikes.join('؛ ') + ' — راجع كل واحد: الشبيه ممكن يكون تصيّد متنكر في الرسمي');
    if (httpCount) notes.push('⚠️ ' + httpCount + ' رابط http — بدّله بـhttps قبل ما تبعته لحد');
    if (!lookalikes.length && !httpCount) notes.push('✅ مفيش دومينات شبيهة ولا روابط مكشوفة — مجموعة الروابط نضيفة');
    return { ok: true, score: score, links: parsed, domains: domains, domainCount: domains.length, lookalikes: lookalikes, httpCount: httpCount, notes: notes };
  };

  // 378) توازن الحوار: صوت واحد واخد ٩٠٪ من الشورت بيقتل الإيقاع
  L.dialogueBalance = function (text) {
    var ls = lines(text);
    if (ls.length < 2) return { ok: false, notes: ['الصق الحوار — سطر لكل كلام بصيغة: المتحدث: النص'] };
    var bySpeaker = {}, order = [], runs = [], cur = null, totalWords = 0, untagged = 0;
    ls.forEach(function (ln) {
      var m = ln.match(/^([^:：]{1,30})[:：]\s*(.+)$/);
      if (!m) { untagged++; return; }
      var sp = m[1].trim();
      var words = m[2].split(/\s+/).filter(Boolean).length;
      if (!bySpeaker[sp]) { bySpeaker[sp] = { words: 0, lines: 0 }; order.push(sp); }
      bySpeaker[sp].words += words; bySpeaker[sp].lines++;
      totalWords += words;
      if (cur && cur.sp === sp) { cur.lines++; cur.words += words; }
      else { cur = { sp: sp, lines: 1, words: words }; runs.push(cur); }
    });
    if (!order.length || totalWords === 0) return { ok: false, notes: ['ما لقيتش سطور متحدثين — الصيغة: الاسم: النص'] };
    var rate = function (sp) { return /نورة|noura/i.test(sp) ? 2.0 : /عائشة|aisha/i.test(sp) ? 2.5 : 2.2; };
    var maxShare = 0, maxSp = '', totalSecs = 0;
    order.forEach(function (sp) {
      var share = bySpeaker[sp].words / totalWords * 100;
      if (share > maxShare) { maxShare = share; maxSp = sp; }
      totalSecs += bySpeaker[sp].words / rate(sp);
    });
    var longestRun = runs.reduce(function (a, r) { return r.lines > a.lines ? r : a; }, runs[0]);
    var imbalanced = order.length >= 2 && maxShare > 70;
    var score = clamp10(10 - (imbalanced ? 3 : 0) - (longestRun.lines > 6 ? 2 : 0) - (untagged ? 1 : 0));
    var notes = ['متحدثون: ' + order.length + ' — كلمات الكل: ' + totalWords + ' — زمن تقريبي: ' + r1(totalSecs) + ' ثانية'];
    order.forEach(function (sp) { notes.push('🎙️ ' + sp + ': ' + bySpeaker[sp].words + ' كلمة (' + r1(bySpeaker[sp].words / totalWords * 100) + '%) في ' + bySpeaker[sp].lines + ' سطر'); });
    if (imbalanced) notes.push('⚠️ «' + maxSp + '» واخد ' + r1(maxShare) + '% من الكلام — صوت واحد مهيمن بيقتل إيقاع الحوار، وزّع أو قصّر');
    if (longestRun.lines > 6) notes.push('⚠️ أطول مونولوج: «' + longestRun.sp + '» ' + longestRun.lines + ' سطر ورا بعض — اكسره برد أو قطع بصري');
    if (untagged) notes.push('ℹ️ ' + untagged + ' سطر من غير اسم متحدث اتجاهلوا — سمّي كل سطر عشان القياس يكمل');
    if (!imbalanced && longestRun.lines <= 6) notes.push('✅ التوازن سليم — مفيش صوت مهيمن ولا مونولوج طويل');
    return { ok: true, score: score, speakers: order.length, totalWords: totalWords, totalSecs: r1(totalSecs), maxShare: r1(maxShare), maxSpeaker: maxSp, longestRunLines: longestRun.lines, imbalanced: imbalanced, notes: notes };
  };

  // 379) عنوان الشورت: سؤال مفتوح من غير ما تحرق العبرة
  var BURN = ['الدرس المستفاد', 'العبرة', 'الحكمة', 'المغزى', 'الخلاصة', 'في النهاية تعلم', 'اتعلمت إن', 'الدرس:', 'النتيجة:'];
  L.titleCheck = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['اكتب عنوان الشورت في سطر واحد'] };
    var title = ls[0];
    var len = title.length;
    var hasQ = /[؟?]/.test(title);
    var hasNum = /[0-9٠-٩]/.test(title);
    var burn = BURN.filter(function (w) { return title.indexOf(w) !== -1; });
    var bangs = (title.match(/[!！]/g) || []).length;
    var words = title.split(/\s+/).filter(Boolean).length;
    var score = 10;
    if (!hasQ) score -= 3;
    if (burn.length) score -= 4;
    if (len > 60) score -= 2; else if (len < 12) score -= 2;
    if (bangs > 1) score -= 1;
    score = clamp10(score);
    var notes = ['العنوان: «' + title + '» — ' + len + ' حرف، ' + words + ' كلمة'];
    notes.push(hasQ ? '✅ سؤال مفتوح موجود — بيشد التعليقات وبيفتح فضول' : '❌ مفيش سؤال — العنوان الخبري بيقفل الفضول، حوّله لسؤال مفتوح');
    notes.push(hasNum ? '✅ فيه رقم — الأرقام بتوقف الإصبع عن التمرير' : 'ℹ️ مفيش رقم — رقم حقيقي من القصة (عمر/مبلغ/عدد) يقوّي الوقفة');
    if (burn.length) notes.push('🚨 بيحرق العبرة: «' + burn.join('، ') + '» — اللي عرف الدرس من العنوان مش هيكمل الفيديو');
    if (len > 60) notes.push('⚠️ أطول من 60 حرف — هيتقطع في نتائج البحث والشاشات الصغيرة، اختصره');
    if (len < 12) notes.push('⚠️ أقصر من 12 حرف — غامض زيادة، زوّد تفصيلة واحدة من الحادثة');
    if (bangs > 1) notes.push('⚠️ علامات تعجب مكررة (' + bangs + ') — بتبان صراخ وبتخصم من المصداقية');
    if (score >= 9) notes.push('✅ العنوان جاهز — فضول مفتوح من غير حرق');
    return { ok: true, score: score, len: len, words: words, hasQ: hasQ, hasNum: hasNum, burn: burn, bangs: bangs, notes: notes };
  };

  // 380) ترتيب التركيز: tabindex موجب بيكسر ترتيب التنقل بلوحة المفاتيح
  L.focusAudit = function (samples) {
    if (!Array.isArray(samples) || !samples.length) return { ok: false, notes: ['ما لقيتش عناصر قابلة للتركيز في الصفحة'] };
    var positive = 0, invisible = 0, total = samples.length;
    var posKinds = [];
    samples.forEach(function (s) {
      if (s.tabindex != null && s.tabindex > 0) { positive++; if (posKinds.length < 5) posKinds.push(s.kind || 'عنصر'); }
      if (!s.visible && s.tabindex != null && s.tabindex >= 0) invisible++;
    });
    var score = clamp10(10 - positive * 2 - invisible * 2);
    var notes = ['عناصر قابلة للتركيز: ' + total + ' — tabindex موجب: ' + positive + ' — قابلة للتركيز ومش باينة: ' + invisible];
    if (positive) notes.push('❌ tabindex موجب (' + posKinds.join('، ') + ') بيقدّم عناصر على ترتيب الصفحة الطبيعي — شيله وخلّي الترتيب من الـHTML نفسه');
    if (invisible) notes.push('⚠️ عناصر مخفية لسه بتستقبل تركيز — اللي بيتنقل بلوحة المفاتيح هيقف على حاجة مش شايفها، عطّلها أو شيلها من الترتيب');
    if (!positive && !invisible) notes.push('✅ ترتيب التركيز طبيعي — مفيش قفزات ولا عناصر شبحية');
    return { ok: true, score: score, total: total, positive: positive, invisible: invisible, notes: notes };
  };

  // 381) الروابط الداخلية: رابط #قسم من غير قسم بيودي لفراغ
  L.anchorAudit = function (text) {
    var src = String(text || '');
    var anchors = [], ids = {}, dupes = [];
    var m;
    var reA = /href\s*=\s*["']#([^"']+)["']/gi;
    while ((m = reA.exec(src))) anchors.push(m[1]);
    var reI = /\bid\s*=\s*["']([^"']+)["']/gi;
    while ((m = reI.exec(src))) { if (ids[m[1]]) dupes.push(m[1]); ids[m[1]] = (ids[m[1]] || 0) + 1; }
    if (!anchors.length && !Object.keys(ids).length) return { ok: false, notes: ['الصق كود HTML فيه روابط #أقسام ومعرّفات id'] };
    var missing = [];
    anchors.forEach(function (a) { if (!ids[a] && missing.indexOf(a) === -1) missing.push(a); });
    var unused = Object.keys(ids).filter(function (id) { return anchors.indexOf(id) === -1; });
    var score = clamp10(10 - missing.length * 2 - dupes.length);
    var notes = ['روابط داخلية: ' + anchors.length + ' — معرّفات: ' + Object.keys(ids).length + ' — روابط ميتة: ' + missing.length + ' — معرّفات مكررة: ' + dupes.length];
    if (missing.length) notes.push('❌ روابط بتودي لفراغ: #' + missing.join('، #') + ' — القسم مش موجود أو اسمه اتغير');
    if (dupes.length) notes.push('⚠️ معرّفات مكررة: ' + dupes.join('، ') + ' — المتصفح هيروح لأول واحد بس والباقي يتجاهل');
    if (unused.length) notes.push('ℹ️ أقسام بلا رابط واصل: ' + unused.slice(0, 6).join('، ') + ' — يا تربطها يا تشيلها');
    if (!missing.length && !dupes.length) notes.push('✅ كل رابط داخلي واصل لقسمه — التنقل جوه الصفحة سليم');
    return { ok: true, score: score, anchors: anchors.length, idCount: Object.keys(ids).length, missing: missing, dupes: dupes, unused: unused, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta79panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 375–381'); h.style.flex = '1';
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

  tool('375) مدقق اتساق الأزمنة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل حدث — الحدث | HH:MM:\nنشر الشورت | 19:00\nقياس الصوت | 19:05\nتقرير الأرقام | 19:00'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'دقق الترتيب الزمني'); var o = out(s);
    b.onclick = function () { scored(o, L.timeOrder(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('376) مخطط التحميل الكسول (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صورة — الاسم | الحجم KB | فوق/تحت:\nhero.png | 900 | فوق\nthumb.jpg | 120 | تحت'; t.style.minHeight = '65px';
    var b = el('button', 'ta22btn primary', 'خطط الكسل'); var o = out(s);
    b.onclick = function () { scored(o, L.lazyPlan(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('377) مدقق دومينات الروابط (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص فيه روابط — الفحص بيجمع الدومينات ويمسك الشبيه والـhttp'; t.style.minHeight = '65px';
    var b = el('button', 'ta22btn primary', 'دقق الدومينات'); var o = out(s);
    b.onclick = function () { var r = L.domainAudit(t.value); scored(o, r); if (r.ok) copy(r.domains.join('\n'), 'قائمة الدومينات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('378) مدقق توازن الحوار (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل كلام — المتحدث: النص:\nنورة: الراجل وقف عند البير وسمع اسمه\nعائشة: مين؟'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'دقق التوازن'); var o = out(s);
    b.onclick = function () { scored(o, L.dialogueBalance(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('379) مدقق عنوان الشورت (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'اكتب عنوان الشورت — الفحص بيدقق السؤال المفتوح وحرق العبرة والطول'; t.style.minHeight = '50px';
    var b = el('button', 'ta22btn primary', 'دقق العنوان'); var o = out(s);
    b.onclick = function () { scored(o, L.titleCheck(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('380) فحص ترتيب التركيز على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص التركيز دلوقتي'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]');
      for (var i = 0; i < els.length && samples.length < 300; i++) {
        var e2 = els[i];
        if (wrap.contains(e2)) continue;
        var visible = !!(e2.offsetParent !== null || (e2.getClientRects && e2.getClientRects().length));
        samples.push({ kind: e2.tagName.toLowerCase(), tabindex: typeof e2.tabIndex === 'number' ? e2.tabIndex : null, visible: visible });
      }
      scored(o, L.focusAudit(samples));
    };
    s.appendChild(b);
  });

  tool('381) مدقق الروابط الداخلية (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق كود HTML — الفحص بيمسك روابط #قسم اللي قسمها مش موجود'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'دقق الروابط الداخلية'); var o = out(s);
    b.onclick = function () { scored(o, L.anchorAudit(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta79drawerSec')) return;
    var sec = el('div'); sec.id = 'ta79drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 375–381');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta79drawerSec')) clearInterval(iv); }, 500);
})();
