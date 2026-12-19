// ta-pro124-v1 — hourly 2026-12-19 Cairo: items 690-696
// 690 hamza consistency audit (quality: مدقق اتساق الهمزة والألف),
// 691 font subset plan (speed: مخطط قصّ الخطوط),
// 692 script loading audit (browsing: مدقق تحميل السكربتات),
// 693 character scale audit (production: مدقق مقياس الشخصيات),
// 694 climax cut rate audit (production: مدقق إيقاع قطع الذروة),
// 695 live dialog scan (interface: فحص الحوارات المنبثقة حي),
// 696 tracking number audit (tools: مدقق أرقام التتبع).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro124-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 690) اتساق الهمزة: «إن» و«ان» في نص واحد بيبانوا كأن كاتبين مختلفين كتبوه
  L.hamzaConsistencyAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق النص — المدقق بيقارن صيغ الهمزة والألف لنفس الكلمات'] };
    var toks = src.split(/\s+/).map(function (w) { return w.replace(/[.,!?؟،؛:«»"()]/g, '').replace(/[ً-ْٰ]/g, ''); }).filter(Boolean);
    var alefToks = toks.filter(function (w) { return 'أإآا'.indexOf(w[0]) >= 0; });
    if (!alefToks.length) return { ok: false, notes: ['مفيش كلمات بتبدأ بألف أو همزة في النص — المدقق بيقارن صيغ الهمزة'] };
    var groups = {}, order = [];
    alefToks.forEach(function (w) {
      var key = 'ا' + w.slice(1);
      if (!groups[key]) { groups[key] = { forms: {}, order: [] }; order.push(key); }
      if (!groups[key].forms[w]) { groups[key].forms[w] = 0; groups[key].order.push(w); }
      groups[key].forms[w]++;
    });
    var mixed = [];
    order.forEach(function (key) {
      var g = groups[key];
      var hasHamza = g.order.some(function (f) { return 'أإآ'.indexOf(f[0]) >= 0; });
      var hasPlain = g.order.some(function (f) { return f[0] === 'ا'; });
      if (!hasHamza || !hasPlain) return;
      var approved = g.order.slice().sort(function (a, b) {
        var d = g.forms[b] - g.forms[a];
        if (d) return d;
        var ah = 'أإآ'.indexOf(a[0]) >= 0 ? 0 : 1, bh = 'أإآ'.indexOf(b[0]) >= 0 ? 0 : 1;
        return ah - bh;
      })[0];
      mixed.push({ key: key, forms: g.order, approved: approved });
    });
    var score = clamp10(10 - Math.min(mixed.length * 2, 6));
    var notes = ['كلمات مفحوصة: ' + alefToks.length + ' — أزواج مخلوطة: ' + mixed.length];
    mixed.slice(0, 6).forEach(function (m) { notes.push('🚨 خلط: ' + m.forms.join(' / ') + ' — وحّدها على «' + m.approved + '»'); });
    if (score >= 9) notes.push('✅ الهمزة موحّدة — كل كلمة بصيغة واحدة');
    notes.push('🔧 قائمة التوحيد اتنسخت');
    var planText = mixed.length ? mixed.map(function (m) { return m.forms.join(' / ') + ' → اعتمد «' + m.approved + '» في كل النص'; }).join('\n') : 'الهمزة موحّدة — مفيش خلط بين الصيغ';
    return { ok: true, score: score, checked: alefToks.length, mixedPairs: mixed.length, planText: planText, notes: notes };
  };

  // 691) قصّ الخطوط: خط 150KB والمستخدم منه 100 حرف بيحمّل على الفاضي
  L.fontSubsetPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل خط — الاسم | الحجم KB | الحروف المستخدمة: Cairo | 120 | 120'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var size = num(p[1]), used = num(p[2]);
      if (size === null || used === null || size <= 0 || used < 0) return;
      var pct = Math.min(0.9, Math.max(0, 1 - used / 2000));
      var saving = r1(size * pct);
      rows.push({ name: p[0], size: size, used: used, pct: pct, saving: saving, after: r1(size - saving), severe: size > 100 && used < 200, lowUse: used < 500 });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج خط مفهوم على الأقل — Cairo | 120 | 120'] };
    var severe = rows.filter(function (r) { return r.severe; });
    var lowUse = rows.filter(function (r) { return !r.severe && r.lowUse; });
    var totalSaving = r1(rows.reduce(function (a, r) { return a + r.saving; }, 0));
    var score = clamp10(10 - Math.min(severe.length * 3, 6) - Math.min(lowUse.length, 3));
    var notes = ['خطوط: ' + rows.length + ' — شديدة: ' + severe.length + ' — قليلة الاستخدام: ' + lowUse.length + ' — توفير تقديري: ' + totalSaving + ' KB'];
    severe.slice(0, 3).forEach(function (r) { notes.push('🚨 خط «' + r.name + '» حجمه ' + r.size + ' KB ومستخدم منه ' + r.used + ' حرف بس — قصّه بيوفّر ~' + r.saving + ' KB'); });
    if (lowUse.length) notes.push('⚠️ خطوط استخدامها قليل — القصّ بيوفّر وزن تحميل على كل زيارة');
    if (score >= 9) notes.push('✅ الخطوط مقصوصة كويس — مفيش وزن ضايع');
    notes.push('🔧 خطة القصّ اتنسخت');
    var planText = rows.map(function (r) { return r.name + ': قصّ إلى ' + r.used + ' حرف — توفير ~' + r.saving + ' KB (' + Math.round(r.pct * 100) + '%) — الحجم بعد القص ~' + r.after + ' KB'; }).join('\n');
    return { ok: true, score: score, fonts: rows.length, severe: severe.length, lowUse: lowUse.length, totalSavingKB: totalSaving, planText: planText, notes: notes };
  };

  // 692) تحميل السكربتات: سكربت خارجي بلا defer بيوقف تحليل الصفحة كله
  L.scriptLoadingAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق HTML الصفحة — المدقق بيقيس السكربتات الحاجبة للتحليل'] };
    var headOpen = src.search(/<head\b/i), headClose = src.search(/<\/head>/i);
    var re = /<script\b[^>]*>/gi, m, scripts = 0, external = 0, blocking = [], headBlocking = false;
    while ((m = re.exec(src)) !== null) {
      scripts++;
      var tag = m[0];
      var srcM = tag.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      if (!srcM) continue;
      external++;
      if (/\basync\b/i.test(tag) || /\bdefer\b/i.test(tag)) continue;
      var srcVal = srcM[1] || srcM[2] || srcM[3] || '';
      blocking.push('<script src="' + srcVal + '" defer></script>');
      if (headOpen >= 0 && headClose > headOpen && m.index > headOpen && m.index < headClose) headBlocking = true;
    }
    var score = clamp10(10 - Math.min(blocking.length * 2, 6) - (headBlocking ? 2 : 0));
    var notes = ['سكربتات خارجية: ' + external + ' — حاجبة للتحليل: ' + blocking.length + ' — حاجبة في head: ' + (headBlocking ? 'أيوه' : 'لا')];
    if (blocking.length) notes.push('🚨 ' + blocking.length + ' سكربت خارجي بلا async ولا defer — بيوقفوا تحليل الصفحة');
    if (headBlocking) notes.push('🚨 سكربت حاجب في الـ head — الصفحة بتفضل بيضاء لحد ما يتحمّل');
    if (score >= 9) notes.push('✅ التحميل سليم — كل السكربتات الخارجية مؤجلة');
    notes.push('🔧 الوسوم المصححة اتنسخت');
    var planText = blocking.length ? blocking.join('\n') : 'كل السكربتات الخارجية مؤجلة — مفيش حجب للتحليل';
    return { ok: true, score: score, scripts: scripts, external: external, blocking: blocking.length, headBlocking: headBlocking, planText: planText, notes: notes };
  };

  // 693) مقياس الشخصية: البطل 50% من الشاشة وبعدين 95% فجأة بيبان عملاق
  L.characterScaleAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — الشخصية | المشهد | الارتفاع %: أحمد | 1 | 50'] };
    var rows = [], byChar = {}, charOrder = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var h = num(p[2]);
      if (h === null) return;
      var row = { character: p[0], scene: p[1], height: h };
      rows.push(row);
      if (!byChar[p[0]]) { byChar[p[0]] = []; charOrder.push(p[0]); }
      byChar[p[0]].push(row);
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — أحمد | 1 | 50'] };
    var jumps = 0, bigJumps = 0, jumpList = [];
    charOrder.forEach(function (c) {
      var seq = byChar[c];
      for (var i = 1; i < seq.length; i++) {
        var d = Math.abs(seq[i].height - seq[i - 1].height);
        if (d > 25) { jumps++; jumpList.push(c + ' عند المشهد ' + seq[i].scene + ': قفزة ' + r1(d) + ' نقطة'); if (d > 40) bigJumps++; }
      }
    });
    var score = clamp10(10 - Math.min(jumps * 3, 6) - Math.min(bigJumps, 2));
    var notes = ['مشاهد: ' + rows.length + ' — شخصيات: ' + charOrder.length + ' — كسور مقياس: ' + jumps + ' — قفزات كبيرة: ' + bigJumps];
    jumpList.slice(0, 6).forEach(function (j) { notes.push('🚨 كسر مقياس: ' + j + ' — الشخصية بتكبر أو تصغر فجأة'); });
    if (score >= 9) notes.push('✅ المقاييس ثابتة — الشخصيات بحجم متناسق');
    notes.push('🔧 الارتفاعات المنعّمة اتنسخت');
    var planParts = [];
    charOrder.forEach(function (c) {
      var prev = null;
      byChar[c].forEach(function (row) {
        var sm;
        if (prev === null) sm = row.height;
        else { var diff = row.height - prev; sm = diff > 15 ? prev + 15 : diff < -15 ? prev - 15 : row.height; }
        prev = sm;
        planParts.push(c + ' — المشهد ' + row.scene + ': ' + r1(sm) + '%');
      });
    });
    var planText = planParts.join('\n');
    return { ok: true, score: score, scenes: rows.length, characters: charOrder.length, jumps: jumps, bigJumps: bigJumps, planText: planText, notes: notes };
  };

  // 694) إيقاع الذروة: ذروة أبطأ من البناء بتبان نايمة مهما كانت الأحداث قوية
  L.climaxCutRateAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | القطعات | المدة ث | ذروة؟: 1 | 4 | 20 | لا'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3) return;
      var cuts = num(p[1]), dur = num(p[2]);
      if (cuts === null || dur === null || dur <= 0 || cuts < 0) return;
      rows.push({ scene: p[0], cuts: cuts, dur: dur, rate: r1(cuts / dur * 10), climax: !!(p[3] && /نعم/.test(p[3])) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — 1 | 4 | 20 | لا'] };
    var build = rows.filter(function (r) { return !r.climax; });
    var climaxRows = rows.filter(function (r) { return r.climax; });
    var buildAvg = build.length ? r1(build.reduce(function (a, r) { return a + r.rate; }, 0) / build.length) : 0;
    var climaxAvg = climaxRows.length ? r1(climaxRows.reduce(function (a, r) { return a + r.rate; }, 0) / climaxRows.length) : null;
    var sleepyClimax = !!(build.length && climaxRows.some(function (r) { return r.rate < buildAvg; }));
    var inverted = !!(build.length && climaxRows.length && buildAvg > climaxAvg);
    var score = clamp10(10 - (sleepyClimax ? 4 : 0) - (inverted ? 3 : 0));
    var notes = ['مشاهد: ' + rows.length + ' — متوسط البناء: ' + buildAvg + ' — متوسط الذروة: ' + (climaxAvg === null ? 'مفيش ذروة' : climaxAvg) + ' — ذروة نايمة: ' + (sleepyClimax ? 'أيوه' : 'لا') + ' — مقلوب: ' + (inverted ? 'أيوه' : 'لا')];
    if (sleepyClimax) notes.push('🚨 مشهد ذروة أبطأ من متوسط البناء — الذروة بتبان نايمة');
    if (inverted) notes.push('🚨 البناء أسرع من الذروة — الإيقاع مقلوب');
    if (!climaxRows.length) notes.push('⚠️ مفيش مشاهد ذروة معلّمة — علّم مشاهد الذروة بـ«نعم»');
    if (score >= 9) notes.push('✅ الإيقاع سليم — الذروة أسرع من البناء');
    notes.push('🔧 المعدلات المقترحة اتنسخت');
    var target = r1(buildAvg * 1.5);
    var planParts = [];
    if (!climaxRows.length) planParts.push('مفيش مشاهد ذروة معلّمة — علّم مشاهد الذروة بـ«نعم»');
    else if (!build.length) planParts.push('مفيش مشاهد بناء للمقارنة — ضيف مشاهد بناء بـ«لا»');
    else {
      climaxRows.forEach(function (r) {
        if (r.rate < target) planParts.push('المشهد ' + r.scene + ': ارفع القطعات إلى ' + Math.ceil(target / 10 * r.dur) + ' (معدل ' + target + ' كل 10 ثوانٍ)');
      });
      if (!planParts.length) planParts.push('إيقاع الذروة سليم — الذروة أسرع من البناء بمرة ونص على الأقل');
    }
    var planText = planParts.join('\n');
    return { ok: true, score: score, scenes: rows.length, climaxScenes: climaxRows.length, buildAvg: buildAvg, climaxAvg: climaxAvg, sleepyClimax: sleepyClimax, inverted: inverted, planText: planText, notes: notes };
  };

  // 695) الحوارات المنبثقة: حوار بلا زر إغلاق بيحبس المستخدم جواه
  L.liveDialogScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على الحوارات المنبثقة في الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش حوارات منبثقة في الصفحة دي — الفحص مالقاش حاجة يفحصها'] };
    var noClose = samples.filter(function (s) { return !s.hasClose; });
    var unlabelled = samples.filter(function (s) { return !s.labelled; });
    var noModal = samples.filter(function (s) { return !s.ariaModal; });
    var problems = [], warns = [];
    noClose.forEach(function (s) { problems.push(s.id + ': بلا زر إغلاق — ضيف زر إغلاق واضح'); });
    unlabelled.forEach(function (s) { problems.push(s.id + ': بلا تسمية — ضيف aria-label أو aria-labelledby'); });
    noModal.forEach(function (s) { warns.push(s.id + ': بلا aria-modal="true" — قارئ الشاشة مش هيعرف إنه حوار حاجب'); });
    var score = clamp10(10 - Math.min(noClose.length * 3, 6) - Math.min(unlabelled.length * 2, 4) - Math.min(noModal.length, 2));
    var notes = ['حوارات: ' + samples.length + ' — بلا زر إغلاق: ' + noClose.length + ' — بلا تسمية: ' + unlabelled.length + ' — بلا aria-modal: ' + noModal.length];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    warns.slice(0, 3).forEach(function (w) { notes.push('⚠️ ' + w); });
    if (score >= 9) notes.push('✅ الحوارات سليمة — إغلاق وتسمية وaria-modal في مكانهم');
    notes.push('🔧 قائمة إصلاح الحوارات اتنسخت');
    var all = problems.concat(warns);
    var planText = all.length ? all.join('\n') : 'الحوارات سليمة — مفيش إصلاح مطلوب';
    return { ok: true, score: score, total: samples.length, noClose: noClose.length, unlabelled: unlabelled.length, noModal: noModal.length, planText: planText, notes: notes };
  };

  // 696) أرقام التتبع: رقم ناقص أو بمسافات بيترفض عند شركة الشحن
  L.trackingNumberAudit = function (text) {
    var tokens = lines(text);
    if (!tokens.length) return { ok: false, notes: ['سطر لكل رقم تتبع — مثال: RA123456789EG'] };
    var valid = 0, invalid = 0, dupes = 0, spaced = 0, bad = [], seen = {}, cleanedList = [];
    tokens.forEach(function (tk) {
      if (/\s/.test(tk)) spaced++;
      var cleaned = digits(tk).replace(/\s+/g, '');
      cleanedList.push(cleaned);
      var key = cleaned.toUpperCase();
      if (seen[key]) { dupes++; bad.push('«' + tk + '»: مكرر'); }
      seen[key] = true;
      var okNum = /^\d{10,22}$/.test(cleaned) || /^[A-Za-z]{2}\d{9}[A-Za-z]{2}$/.test(cleaned) || (/^[A-Za-z]{1,4}\d{9,20}[A-Za-z]{0,2}$/.test(cleaned) && cleaned.length >= 10 && cleaned.length <= 22);
      if (okNum) valid++;
      else { invalid++; bad.push('«' + tk + '»: صيغة مش معروفة' + (cleaned.length < 8 ? ' — قصير تحت 8' : '') + ' (أرقام 10–22 أو UPU)'); }
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(dupes * 2, 4) - Math.min(spaced, 2));
    var notes = ['أرقام: ' + tokens.length + ' — صالحة: ' + valid + ' — غير صالحة: ' + invalid + ' — مكررة: ' + dupes + ' — فيها مسافات: ' + spaced];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (spaced) notes.push('⚠️ أرقام فيها مسافات داخلية — النسخ المنظفة في الحافظة');
    if (score >= 9) notes.push('✅ أرقام التتبع سليمة — صيغ معروفة وبلا تكرار');
    notes.push('🔧 النسخ المنظفة اتنسخت');
    var planText = cleanedList.join('\n');
    return { ok: true, score: score, total: tokens.length, valid: valid, invalid: invalid, dupes: dupes, spaced: spaced, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta124panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 690–696'); h.style.flex = '1';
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

  tool('690) مدقق اتساق الهمزة والألف (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nإن الله معنا ان شاء الله.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الهمزة'); var o = out(s);
    b.onclick = function () { var r = L.hamzaConsistencyAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة التوحيد اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('691) مخطط قصّ الخطوط (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل خط — الاسم | الحجم KB | الحروف:\nCairo | 120 | 120'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب قصّ الخطوط'); var o = out(s);
    b.onclick = function () { var r = L.fontSubsetPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة القصّ اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('692) مدقق تحميل السكربتات (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق HTML الصفحة:\n<script src="app.js"></script>'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق السكربتات'); var o = out(s);
    b.onclick = function () { var r = L.scriptLoadingAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الوسوم المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('693) مدقق مقياس الشخصيات (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — الشخصية | المشهد | الارتفاع %:\nأحمد | 1 | 50\nأحمد | 2 | 100'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق المقاييس'); var o = out(s);
    b.onclick = function () { var r = L.characterScaleAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الارتفاعات المنعّمة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('694) مدقق إيقاع قطع الذروة (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | القطعات | المدة | ذروة؟:\n1 | 4 | 20 | لا\n2 | 10 | 20 | نعم'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق إيقاع الذروة'); var o = out(s);
    b.onclick = function () { var r = L.climaxCutRateAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المعدلات المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('695) فحص الحوارات المنبثقة على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الحوارات'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta124drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var dialogs = document.querySelectorAll('dialog, [role="dialog"]');
      for (var i = 0; i < dialogs.length && samples.length < 40; i++) {
        var dEl = dialogs[i];
        if (skip(dEl)) continue;
        var btns = dEl.querySelectorAll('button'), hasClose = false;
        for (var j = 0; j < btns.length; j++) {
          var bt = btns[j];
          var label = (bt.textContent || '') + ' ' + (bt.getAttribute('aria-label') || '');
          if (/إغلاق|اغلاق|close|×|✕/i.test(label)) { hasClose = true; break; }
          var f = bt.closest ? bt.closest('form') : null;
          if (f && (f.getAttribute('method') || '').toLowerCase() === 'dialog') { hasClose = true; break; }
        }
        samples.push({ id: dEl.id || ('dialog-' + (i + 1)), isDialog: true, ariaModal: dEl.getAttribute('aria-modal') === 'true', hasClose: hasClose, labelled: !!((dEl.getAttribute('aria-label') || '').trim() || (dEl.getAttribute('aria-labelledby') || '').trim()) });
      }
      var r = L.liveDialogScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح الحوارات اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('696) مدقق أرقام التتبع (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رقم تتبع:\nRA123456789EG\n1234567890'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التتبع'); var o = out(s);
    b.onclick = function () { var r = L.trackingNumberAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'النسخ المنظفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta124drawerSec')) return;
    var sec = el('div'); sec.id = 'ta124drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 690–696');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta124drawerSec')) clearInterval(iv); }, 500);
})();
