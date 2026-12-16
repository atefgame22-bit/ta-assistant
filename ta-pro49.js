// ta-pro49-v1 — hourly 2026-12-16: items 239-245
// 239 search-snippet quality checker (query coverage, dates, clickbait,
//     duplicate snippets — judge results before opening them),
// 240 answer honesty checker (absolute claims without hedge or source),
// 241 research reading planner (full vs skim allocation inside a minute
//     budget, highest importance first),
// 242 mobile tap-target auditor (44px rule on the live DOM),
// 243 Arabic bidi display checker (Latin/numbers/URLs inside Arabic text),
// 244 page load budget checker (KB totals, 4G/3G seconds, defer list;
//     live Performance entries on the device),
// 245 question sharpener (vague question -> criteria-scored variants).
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
  function jaccard(a, b) {
    var sa = {}, sb = {}, inter = 0, uni = 0;
    a.forEach(function (w) { sa[w] = 1; }); b.forEach(function (w) { sb[w] = 1; });
    Object.keys(sa).forEach(function (w) { uni++; if (sb[w]) inter++; });
    Object.keys(sb).forEach(function (w) { if (!sa[w]) uni++; });
    return uni ? inter / uni : 0;
  }

  // 239) Judge search snippets before opening anything: does each
  // snippet actually cover the query terms, is it dated, is it
  // clickbait, and are two snippets the same text twice?
  var CLICKBAIT = ['لن تصدق', 'مش هتصدق', 'صدمة العمر', 'شاهد قبل الحذف', 'قبل ما يتحذف', 'سر خطير', 'فضيحة', 'هتصدمك', 'مستحيل تصدق', 'انظر ماذا حدث'];
  var DATE_RE = /(20\d{2}|\d{1,2}[/-]\d{1,2}([/-]\d{2,4})?|(قبل|منذ)\s+\d+\s*(يوم|ايام|أيام|شهر|شهور|سنة|سنين|ساعه|ساعة))/;
  L.snippetQuality = function (query, text) {
    var qTerms = words(query).filter(function (w) { return w.length >= 3; });
    var raw = String(text || '').trim();
    if (!qTerms.length || !raw) return { ok: false, notes: ['اكتب سؤال البحث والصق المقتطفات (كل نتيجة في سطر، أو بلوكات مفصولة بسطر فاضي)'] };
    var blocks = raw.split(/\n\s*\n/).map(function (b) { return b.trim(); }).filter(Boolean);
    if (blocks.length === 1) {
      var lines = raw.split('\n').map(function (b) { return b.trim(); }).filter(Boolean);
      if (lines.length >= 2) blocks = lines;
    }
    if (blocks.length < 2) return { ok: false, notes: ['محتاج مقتطفين على الأقل عشان أقارن بينهم'] };
    var per = blocks.map(function (b) {
      var ws = words(b); var set = {}; ws.forEach(function (w) { set[w] = 1; });
      var hit = qTerms.filter(function (t) { return set[t]; }).length;
      var nb = normAr(b);
      return {
        chars: b.length, words: ws,
        coverage: Math.round(hit / qTerms.length * 100),
        dated: DATE_RE.test(digits(b)),
        clickbait: CLICKBAIT.some(function (c) { return nb.indexOf(normAr(c)) >= 0; }),
        tooShort: b.length < 40, tooLong: b.length > 220
      };
    });
    var avgCov = Math.round(per.reduce(function (a, p) { return a + p.coverage; }, 0) / per.length);
    var datedShare = per.filter(function (p) { return p.dated; }).length / per.length;
    var bait = per.filter(function (p) { return p.clickbait; }).length;
    var shorts = per.filter(function (p) { return p.tooShort; }).length;
    var dups = 0;
    for (var i = 0; i < per.length; i++) for (var j = i + 1; j < per.length; j++) {
      if (jaccard(per[i].words, per[j].words) >= 0.85) dups++;
    }
    var score = 10 - (avgCov < 50 ? 3 : avgCov < 75 ? 1 : 0) - Math.min(3, bait)
      - (datedShare < 0.34 ? 2 : datedShare < 0.67 ? 1 : 0) - Math.min(2, dups) - (shorts ? 1 : 0);
    var notes = [];
    notes.push(per.length + ' مقتطف — متوسط تغطية كلمات البحث ' + avgCov + '٪، المؤرّخ منها ' + Math.round(datedShare * 100) + '٪');
    if (avgCov < 50) notes.push('⚠️ التغطية ضعيفة — النتائج مش بتجاوب على السؤال نفسه، عدّل صياغة البحث');
    if (bait) notes.push('🚨 ' + bait + ' مقتطف بأسلوب طُعم نقرات — اقراه بحذر أو استبعده');
    if (datedShare < 0.34) notes.push('⚠️ أغلب المقتطفات من غير تاريخ — ما تفترضش إنها حديثة');
    if (dups) notes.push('⚠️ ' + dups + ' زوج مقتطفات شبه متطابق — نفس المصدر مكرر، مش تأكيد مستقل');
    if (shorts) notes.push(shorts + ' مقتطف قصير جدًا (<40 حرف) — مش كافي للحكم');
    if (score >= 8) notes.push('المقتطفات صالحة للبدء — افتح الأعلى تغطية والأحدث تاريخًا ✓');
    return { ok: true, score: Math.max(0, score), avgCoverage: avgCov, datedShare: Math.round(datedShare * 100), clickbait: bait, dups: dups, per: per.map(function (p) { return { coverage: p.coverage, dated: p.dated, clickbait: p.clickbait }; }), notes: notes };
  };

  // 240) Absolute claims («دائمًا»، «مستحيل»، «100٪») with no hedge and
  // no source nearby are where invented certainty hides. Hedged or
  // sourced absolutes pass; bare ones are listed by sentence.
  var ABSOLUTE = ['دائما', 'ابدا', 'مستحيل', 'موكد', 'اكيد', 'اطلاقا', 'كل الناس', 'مفيش اي', '100%', '100٪', '١٠٠٪', 'بدون شك', 'قطعا'];
  var HEDGE = /(غالبا|عاده|قد |ربما|ممكن|تقريبا|حوالي|حسب|وفق|المصدر|تقدير|يقدر)/;
  L.honestyCheck = function (text) {
    var s = String(text || '').trim();
    if (words(s).length < 8) return { ok: false, notes: ['الصق رد أو فقرة (8 كلمات على الأقل)'] };
    var sentences = s.split(/(?<=[.!؟?\n])\s+/).map(function (x) { return x.trim(); }).filter(Boolean);
    var flagged = [], hedged = 0;
    sentences.forEach(function (sent) {
      var ns = normAr(sent);
      var hasAbs = ABSOLUTE.some(function (a) { return ns.indexOf(normAr(a)) >= 0; }) || /100\s*[%٪]/.test(digits(sent));
      if (!hasAbs) return;
      if (HEDGE.test(ns) || /https?:\/\//.test(sent)) hedged++;
      else flagged.push(sent.slice(0, 90));
    });
    var score = Math.max(0, 10 - flagged.length * 2);
    var notes = [];
    notes.push(sentences.length + ' جملة — ادعاءات مطلقة من غير تحفّظ أو مصدر: ' + flagged.length + (hedged ? ' (و' + hedged + ' مطلقة لكن محفوظة بتحفّظ/مصدر ✓)' : ''));
    flagged.slice(0, 3).forEach(function (f) { notes.push('⚠️ «' + f + '» — خفّفها (غالبًا/تقريبًا) أو اذكر مصدرها'); });
    if (!flagged.length) notes.push('مفيش يقين زائف مكشوف — الصياغة متوازنة ✓');
    return { ok: true, score: score, flagged: flagged.length, hedged: hedged, notes: notes };
  };

  // 241) Research reading planner: full read at 200 wpm, skim at
  // 600 wpm. Highest importance gets full reads first; whatever does
  // not fit the minute budget is skimmed or dropped — named, not lost.
  L.readPlan = function (text, budgetMin) {
    var budget = (typeof budgetMin === 'number') ? budgetMin : parseFloat(digits(budgetMin));
    if (!isFinite(budget) || budget <= 0) return { ok: false, notes: ['اكتب ميزانية القراءة بالدقايق (رقم أكبر من صفر)'] };
    var rows = [];
    String(text || '').split('\n').forEach(function (line) {
      var parts = line.split('|').map(function (p) { return p.trim(); });
      if (parts.length < 2 || !parts[0]) return;
      var w = parseInt(digits(parts[1]).replace(/[^\d]/g, ''), 10);
      if (!isFinite(w) || w <= 0) return;
      var imp = parseInt(digits(parts[2] || '3').replace(/[^\d]/g, ''), 10);
      if (!isFinite(imp) || imp < 1) imp = 3; if (imp > 5) imp = 5;
      rows.push({ title: parts[0], words: w, importance: imp, fullMin: Math.round(w / 200 * 10) / 10, skimMin: Math.max(0.5, Math.round(w / 600 * 10) / 10) });
    });
    if (!rows.length) return { ok: false, notes: ['اكتب كل صفحة في سطر: العنوان | عدد الكلمات | الأهمية 1-5'] };
    var sorted = rows.slice().sort(function (a, b) { return b.importance - a.importance || a.words - b.words; });
    var left = budget, plan = [];
    sorted.forEach(function (r) {
      var mode, mins;
      if (r.fullMin <= left) { mode = 'قراءة كاملة'; mins = r.fullMin; }
      else if (r.skimMin <= left) { mode = 'تصفّح سريع'; mins = r.skimMin; }
      else { mode = 'تأجيل'; mins = 0; }
      left = Math.round((left - mins) * 10) / 10;
      plan.push({ title: r.title, importance: r.importance, mode: mode, minutes: mins });
    });
    var used = Math.round((budget - left) * 10) / 10;
    var deferred = plan.filter(function (p) { return p.mode === 'تأجيل'; }).length;
    var notes = [];
    notes.push(rows.length + ' صفحة — هتاخد ' + used + ' من ' + budget + ' دقيقة (المتبقي ' + left + ')');
    plan.forEach(function (p) { notes.push((p.mode === 'تأجيل' ? '⏸️ ' : '• ') + p.title + ' — ' + p.mode + (p.minutes ? ' (' + p.minutes + ' د)' : '')); });
    if (deferred) notes.push('⚠️ ' + deferred + ' صفحة اتأجلت — زوّد الميزانية أو اخفض أهميتها رسميًا بدل ما تضيع');
    return { ok: true, usedMinutes: used, leftMinutes: left, deferred: deferred, plan: plan, notes: notes };
  };

  // 242) Tap targets under 44px are the top mobile miss-tap cause.
  // Pure scoring over measured boxes; the live button measures the
  // real DOM on Teva's phone.
  L.tapAudit = function (items) {
    var list = (items || []).filter(function (it) { return it && typeof it.w === 'number' && typeof it.h === 'number'; });
    if (!list.length) return { ok: false, notes: ['مفيش عناصر قابلة للقياس'] };
    var small = list.filter(function (it) { return it.w < 44 || it.h < 44; });
    var tiny = list.filter(function (it) { return it.w < 32 || it.h < 32; });
    var worst = list.slice().sort(function (a, b) { return Math.min(a.w, a.h) - Math.min(b.w, b.h); }).slice(0, 5);
    var score = Math.max(0, 10 - Math.round(small.length / list.length * 7) - (tiny.length ? 1 : 0));
    var notes = [];
    notes.push(list.length + ' عنصر قابل للدوس — أصغر من 44px: ' + small.length + ' (' + Math.round(small.length / list.length * 100) + '٪)، ومنها ' + tiny.length + ' أصغر من 32px');
    worst.forEach(function (it) {
      if (it.w < 44 || it.h < 44) notes.push('⚠️ «' + String(it.label || 'عنصر').slice(0, 30) + '» — ' + Math.round(it.w) + '×' + Math.round(it.h) + 'px');
    });
    if (!small.length) notes.push('كل الأهداف 44px أو أكبر — دوس مريح بالإبهام ✓');
    return { ok: true, score: score, total: list.length, small: small.length, tiny: tiny.length, worst: worst, notes: notes };
  };

  // 243) Arabic text with Latin words, URLs, phone numbers or percents
  // renders in surprising order without Unicode isolates. Flag the
  // risky shapes and show the isolated fix.
  L.bidiCheck = function (text) {
    var s = String(text || '');
    if (!/[\u0600-\u06FF]/.test(s)) return { ok: false, notes: ['الصق نص عربي فيه كلمات أو أرقام لاتينية'] };
    var hazards = [];
    var hasIsolate = /[\u2066-\u2069]/.test(s);
    var latinAdj = s.match(/[A-Za-z]{2,}[٠-٩۰-۹%]|[٠-٩۰-۹][A-Za-z]{2,}/g);
    if (latinAdj) hazards.push({ kind: 'latin-digit', count: latinAdj.length, note: 'كلمة لاتينية ملزوقة في رقم عربي/٪ — حط مسافة أو عزل ⁦…⁩ حواليها' });
    var urls = s.match(/https?:\/\/[^\s]+/g);
    if (urls && !hasIsolate) hazards.push({ kind: 'url', count: urls.length, note: 'رابط جوه نص عربي من غير عزل — الترتيب ممكن يتلخبط؛ اعزله بـ⁦الرابط⁩ أو حطه في سطر لوحده' });
    var phones = s.match(/(?:\+?\d[\d\s-]{8,}\d)/g);
    if (phones) hazards.push({ kind: 'phone', count: phones.length, note: 'رقم تليفون طويل جوه جملة عربية — اعزله أو اكتبه في سطر مستقل عشان ما يتقلبش' });
    var pctBefore = s.match(/%\s*\d|٪\s*\d/g);
    if (pctBefore) hazards.push({ kind: 'pct', count: pctBefore.length, note: 'علامة ٪ قبل الرقم — في العربي الرقم الأول وبعده ٪ (مثال: ٥٠٪)' });
    var parenLatin = s.match(/\([A-Za-z][^)]*\)/g);
    if (parenLatin && !hasIsolate) hazards.push({ kind: 'paren', count: parenLatin.length, note: 'قوسين فيهم لاتيني جوه عربي من غير عزل — الأقواس ممكن تظهر معكوسة؛ اعزل المحتوى' });
    var total = hazards.reduce(function (a, h) { return a + h.count; }, 0);
    var score = Math.max(0, 10 - hazards.length * 2);
    var notes = [];
    notes.push(hazards.length ? (hazards.length + ' نوع خطر اتجاه (' + total + ' موضع)') : 'مفيش مخاطر اتجاه مكشوفة ✓');
    hazards.forEach(function (h) { notes.push('⚠️ ' + h.note); });
    if (hazards.length) notes.push('العزل: حط ⁦ قبل الجزء اللاتيني و⁩ بعده (أحرف غير مرئية بتثبّت الاتجاه)');
    return { ok: true, score: score, hazards: hazards, notes: notes };
  };

  // 244) Load budget: total + critical KB, seconds on 4G (10 Mbps)
  // and 3G (1.6 Mbps), and the defer list (non-critical over 100KB).
  L.parseResources = function (text) {
    var items = [];
    String(text || '').split('\n').forEach(function (line) {
      var parts = line.split('|').map(function (p) { return p.trim(); });
      if (parts.length < 2 || !parts[0]) return;
      var kb = parseFloat(digits(parts[1]).replace(/[^\d.]/g, ''));
      if (!isFinite(kb) || kb < 0) return;
      var crit = /مهم|critical|حرج|أساسي|اساسي/i.test(parts[2] || '');
      items.push({ name: parts[0], kb: kb, critical: crit });
    });
    return items;
  };
  L.loadBudget = function (items) {
    var list = (items || []).filter(function (it) { return it && typeof it.kb === 'number' && isFinite(it.kb); });
    if (!list.length) return { ok: false, notes: ['اكتب كل مورد في سطر: الاسم | الحجم KB | مهم/عادي'] };
    var total = Math.round(list.reduce(function (a, it) { return a + it.kb; }, 0));
    var critical = Math.round(list.filter(function (it) { return it.critical; }).reduce(function (a, it) { return a + it.kb; }, 0));
    var defer = list.filter(function (it) { return !it.critical && it.kb > 100; }).sort(function (a, b) { return b.kb - a.kb; });
    var s4 = Math.round(total * 8 / 10000 * 10) / 10;
    var s3 = Math.round(total * 8 / 1600 * 10) / 10;
    var score = 10 - (total > 1500 ? 3 : total > 800 ? 2 : total > 400 ? 1 : 0) - (critical > 600 ? 2 : critical > 300 ? 1 : 0) - Math.min(3, defer.length);
    var notes = [];
    notes.push(list.length + ' مورد — الإجمالي ' + total + 'KB (الحرج ' + critical + 'KB)');
    notes.push('زمن التحميل التقريبي: 4G ~' + s4 + ' ثانية | 3G ~' + s3 + ' ثانية');
    defer.slice(0, 4).forEach(function (it) { notes.push('⚠️ «' + it.name.slice(0, 30) + '» ' + Math.round(it.kb) + 'KB غير حرج — أجّله لبعد أول رسم'); });
    if (score >= 8) notes.push('الميزانية خفيفة — الصفحة هتفتح بسرعة حتى على شبكة ضعيفة ✓');
    return { ok: true, score: Math.max(0, score), totalKB: total, criticalKB: critical, seconds4G: s4, seconds3G: s3, defer: defer.map(function (d) { return d.name; }), notes: notes };
  };
  L.perfSummary = function (entries) {
    var list = (entries || []).filter(function (e) { return e && typeof e.transferSize === 'number'; });
    if (!list.length) return { ok: false, notes: ['مفيش قياسات تحميل متاحة في المتصفح ده'] };
    var items = list.map(function (e) {
      var name = String(e.name || '').split('/').pop().split('?')[0] || 'مورد';
      return { name: name, kb: Math.round(e.transferSize / 1024 * 10) / 10, critical: /\.html$/.test(name) || name === '' };
    });
    var r = L.loadBudget(items);
    if (r.ok) r.notes.unshift('قياس حي من جهازك: ' + list.length + ' مورد اتحمّل فعليًا');
    return r;
  };

  // 245) A vague question gets a vague answer. Score the question on
  // five criteria (goal, audience, constraint, timeframe, comparison)
  // and rewrite it into three sharp variants with the gaps named.
  L.sharpenQuestion = function (q) {
    var s = String(q || '').trim();
    if (words(s).length < 3) return { ok: false, notes: ['اكتب سؤالك زي ما هو في دماغك (3 كلمات على الأقل)'] };
    var ns = normAr(s);
    var crit = {
      goal: /(عايز|اريد|هدفي|عشان|لاجل|لأجل|اختيار|اختار|اعمل|ابني|اكتب)/.test(ns),
      audience: /(اطفال|أطفال|جمهور|مشاهدين|سن |عمر|مبتدئ|محترف|للناس|لتيفا|للقناة)/.test(ns),
      constraint: /(ميزانية|جنيه|مجاني|بدون|دقيقة|دقايق|ساعة|يوم|اسبوع|أسبوع|شهر|حد اقصى|حد أقصى|ممنوع)/.test(ns),
      timeframe: /(النهاردة|بكره|بكرة|قبل|الاسبوع|الأسبوع|الشهر|2026|دلوقتي|حاليا|حاليًا)/.test(ns),
      comparison: /(ولا|مقارنة|قارن|بين|الفرق|احسن من|أحسن من|افضل من|أفضل من)/.test(ns)
    };
    var vagueWords = ['حاجه', 'حاجة', 'كده', 'احسن', 'أحسن', 'افضل', 'أفضل', 'كويس', 'حلو', 'اي حاجه', 'أي حاجة', 'حاجه كويسه'];
    var vague = vagueWords.some(function (v) { return ns.indexOf(normAr(v)) >= 0; });
    var have = Object.keys(crit).filter(function (k) { return crit[k]; });
    var missingNames = { goal: 'هدف واضح', audience: 'لمن؟ (الجمهور)', constraint: 'قيد (ميزانية/مدة/مجاني)', timeframe: 'موعد أو إطار زمني', comparison: 'معايير مقارنة' };
    var missing = Object.keys(crit).filter(function (k) { return !crit[k]; }).map(function (k) { return missingNames[k]; });
    var score = Math.max(0, Math.min(10, have.length * 2 - (vague ? 1 : 0)));
    var topic = s.replace(/[؟?]/g, '').replace(/^(ازاي|إزاي|كيف|ما|ماذا|ايه|إيه)\s+/, '').replace(/(احسن|أحسن|افضل|أفضل|كويس|حلو)/g, '').trim() || s;
    var variants = [
      'قرار: أختار إيه في «' + topic + '» لـ[الجمهور] بشرط [القيد: ميزانية/مدة]؟ قارن بمعايير: [معيار 1، معيار 2].',
      'بحث: إيه أحدث مصدر موثوق عن «' + topic + '»؟ اذكر التاريخ والجهة، وفرّق بين المؤكد والتقدير.',
      'تنفيذ: خطوات عملية لـ«' + topic + '» في [مدة] بأدوات مجانية، مع أول خطوة أبدأ بيها دلوقتي.'
    ];
    var notes = [];
    notes.push('معايير موجودة: ' + have.length + '/5' + (vague ? ' — وفيه كلمة غامضة بتضعّف السؤال' : ''));
    if (missing.length) notes.push('الناقص: ' + missing.join('، '));
    variants.forEach(function (v, i) { notes.push((i + 1) + ') ' + v); });
    return { ok: true, score: score, have: have, missing: missing, vague: vague, variants: variants, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta49panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 239–245'); h.style.flex = '1';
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

  tool('239) فاحص جودة مقتطفات البحث', function (s) {
    var a = el('input'); a.placeholder = 'سؤال البحث';
    var c = el('textarea'); c.placeholder = 'الصق المقتطفات — كل نتيجة في سطر أو بلوك مفصول بسطر فاضي'; c.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'افحص المقتطفات'); var o = out(s);
    b.onclick = function () { scored(o, L.snippetQuality(a.value, c.value)); };
    s.appendChild(a); s.appendChild(c); s.appendChild(b);
  });

  tool('240) فاحص صدق اليقين في الردود', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق رد أو فقرة — هرصد «دائمًا/مستحيل/100٪» من غير مصدر'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'افحص اليقين'); var o = out(s);
    b.onclick = function () { scored(o, L.honestyCheck(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('241) مخطّط قراءة البحث بالدقايق', function (s) {
    var t = el('textarea'); t.placeholder = 'كل صفحة: العنوان | الكلمات | الأهمية 1-5'; t.style.minHeight = '80px';
    var d = el('input'); d.placeholder = 'ميزانية القراءة بالدقايق (مثال 20)'; d.style.direction = 'ltr';
    var b = el('button', 'ta22btn primary', 'اعمل الخطة'); var o = out(s);
    b.onclick = function () {
      var r = L.readPlan(t.value, d.value);
      o.textContent = notesText(r);
      if (r.ok) copy('خطة القراءة:\n' + notesText(r), 'الخطة اتنسخت ✓');
    };
    s.appendChild(t); s.appendChild(d); s.appendChild(b);
  });

  tool('242) مدقّق أهداف اللمس 44px', function (s) {
    s.appendChild(el('div', null, 'بيقيس أزرار وروابط التطبيق الظاهرة دلوقتي على جهازك — أي هدف أصغر من 44px هيتعلّم.'));
    var b = el('button', 'ta22btn primary', 'قيس أهداف الشاشة'); var o = out(s);
    b.onclick = function () {
      var items = [];
      document.querySelectorAll('button, a, input, [role="button"]').forEach(function (n) {
        if (n.offsetParent === null && n !== document.body) return;
        var r = n.getBoundingClientRect();
        if (!r.width && !r.height) return;
        var label = (n.textContent || n.placeholder || n.id || 'عنصر').trim().slice(0, 30);
        items.push({ label: label, w: r.width, h: r.height });
      });
      scored(o, L.tapAudit(items));
    };
    s.appendChild(b);
  });

  tool('243) فاحص اتجاه النص العربي (Bidi)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص عربي فيه روابط أو أرقام أو كلمات لاتينية'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'افحص الاتجاه'); var o = out(s);
    b.onclick = function () { scored(o, L.bidiCheck(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('244) ميزانية تحميل الصفحة', function (s) {
    var t = el('textarea'); t.placeholder = 'كل مورد: الاسم | KB | مهم/عادي — أو سيبها فاضية وقيّس تحميل جهازك الحي'; t.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'احسب الميزانية'); var o = out(s);
    b.onclick = function () {
      if (String(t.value || '').trim()) { scored(o, L.loadBudget(L.parseResources(t.value))); return; }
      var entries = [];
      try { entries = performance.getEntriesByType('resource').map(function (e) { return { name: e.name, transferSize: e.transferSize || 0 }; }); } catch (e) { entries = []; }
      scored(o, L.perfSummary(entries));
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('245) مشحّذ الأسئلة الغامضة', function (s) {
    var t = el('textarea'); t.placeholder = 'اكتب سؤالك زي ما هو — مثال: عايز حاجة كويسة للقناة'; t.style.minHeight = '60px';
    var b = el('button', 'ta22btn primary', 'اشحذ السؤال'); var o = out(s);
    b.onclick = function () {
      var r = L.sharpenQuestion(t.value);
      scored(o, r);
      if (r.ok) copy(r.variants.join('\n'), 'الصياغات اتنسخت ✓');
    };
    s.appendChild(t); s.appendChild(b);
  });

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta49drawerSec')) return;
    var sec = el('div'); sec.id = 'ta49drawerSec';
    sec.appendChild(el('strong', null, '🛠️ أدوات 239–245'));
    var b = el('button', 'ta22btn', '🛠️ مقتطفات بحث + صدق يقين + خطة قراءة + أهداف لمس + اتجاه نص + ميزانية تحميل + شحذ سؤال');
    b.onclick = function () { wrap.classList.add('open'); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta49 = L;
})();
