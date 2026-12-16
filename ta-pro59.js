// ta-pro59-v1 — hourly 2026-12-16: items 298-304
// 298 Arabic slug transliterator (tools: safe filenames/URLs from Arabic titles),
// 299 watch-hours YPP calculator (production: 4000h long-form + 10M Shorts paths),
// 300 retention drop-off locator (quality: cliffs in a real retention curve),
// 301 comment triage (production: questions/spam/themes, pinned-question policy),
// 302 SW cache-strategy planner (speed: per-asset strategy + saved-KB estimate),
// 303 outline -> study questions (browsing/quality: headings become check questions),
// 304 composer token meter (interface/speed: live token estimate + context budget).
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
  function hasAny(normText, markers) {
    return markers.some(function (m) { return normText.indexOf(m) !== -1; });
  }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.]/g, '')); return isNaN(n) ? null : n; }

  // 298) عنوان عربي -> slug لاتيني آمن للملفات والروابط. النقحرة مصرية
  // (ج=g) وحروف العلة القصيرة غير المكتوبة ما بتتخترعش — الناتج هيكل
  // صوتي ثابت يصلح اسم ملف، مش ترجمة.
  var TR = {
    'ا': 'a', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'g', 'ح': 'h', 'خ': 'kh',
    'د': 'd', 'ذ': 'z', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 's',
    'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'q',
    'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'w', 'ي': 'y',
    'ة': 'a', 'ى': 'a', 'ؤ': 'o', 'ئ': 'e', 'ء': '', 'أ': 'a', 'إ': 'e',
    'آ': 'a', 'پ': 'p', 'چ': 'ch', 'ڤ': 'v', 'گ': 'g'
  };
  L.slugifyAr = function (title) {
    var t = digits(String(title || '')).replace(/[ً-ٰٟـ]/g, '');
    if (t.trim().length < 3) return { ok: false, notes: ['اكتب العنوان العربي — هحوّله slug آمن للملفات والروابط'] };
    var parts = t.split(/\s+/).map(function (w) {
      var out = '';
      var clean = w.replace(/[^\u0600-\u06FFa-zA-Z0-9]/g, '');
      if (/^ال/.test(clean) && clean.length > 3) { out = 'al-'; clean = clean.slice(2); }
      for (var i = 0; i < clean.length; i++) {
        var ch = clean[i];
        if (TR[ch] != null) out += TR[ch];
        else if (/[a-zA-Z0-9]/.test(ch)) out += ch.toLowerCase();
      }
      return out.replace(/-+/g, '-').replace(/^-|-$/g, '');
    }).filter(Boolean);
    var slug = parts.join('-').replace(/-+/g, '-').slice(0, 60).replace(/-$/, '');
    if (!slug) return { ok: false, notes: ['ما لقيتش حروف قابلة للنقحرة في العنوان ده'] };
    var notes = ['slug: ' + slug];
    notes.push('اسم ملف مقترح: batatas-short-' + slug + '-v1.mp4');
    if (slug.length > 45) notes.push('⚠️ الـ slug طويل (' + slug.length + ' حرف) — اختصر العنوان قبل التسمية');
    else notes.push('طول آمن للملفات والروابط ✓ (' + slug.length + ' حرف)');
    notes.push('النقحرة هيكل صوتي (ج=g مصرية) — راجعها بعينك مرة قبل الاعتماد');
    return { ok: true, slug: slug, file: 'batatas-short-' + slug + '-v1.mp4', notes: notes };
  };

  // 299) طريقا الربح بالأرقام: 4000 ساعة مشاهدة (طويل، 12 شهر) أو
  // 10 ملايين مشاهدة شورتس (90 يوم). ساعات الشورتس من الخلاصة ما
  // بتتحسبش في الـ 4000 — الفصل بين الطريقين هو جوهر الحاسبة.
  L.watchHours = function (views, avgSec, daysLeft, currentHours) {
    var v = num(views), a = num(avgSec), d = num(daysLeft), cur = num(currentHours);
    if (v == null || v <= 0 || a == null || a <= 0) return { ok: false, notes: ['اكتب المشاهدات ومتوسط مدة المشاهدة بالثواني — مثال: 1400 مشاهدة، 30 ثانية'] };
    if (d == null || d <= 0) d = 90;
    if (cur == null || cur < 0) cur = 0;
    var added = v * a / 3600;
    var total = cur + added;
    var remainH = Math.max(0, 4000 - total);
    var needHDay = remainH / d;
    var needViewsDay = a > 0 ? Math.ceil(needHDay * 3600 / a) : 0;
    var shortsRemain = Math.max(0, 10000000 - v);
    var shortsPerDay = Math.ceil(shortsRemain / Math.min(d, 90));
    var notes = [];
    notes.push('ساعات الفيديو ده: ' + added.toFixed(2) + ' ساعة (' + v + ' مشاهدة × ' + a + ' ثانية)');
    notes.push('الإجمالي التراكمي: ' + total.toFixed(1) + ' / 4000 ساعة (' + (total / 40).toFixed(1) + '%)');
    if (remainH > 0) notes.push('فاضل ' + remainH.toFixed(1) + ' ساعة — يعني ' + needHDay.toFixed(2) + ' ساعة/يوم على ' + d + ' يوم ≈ ' + needViewsDay + ' مشاهدة/يوم بنفس المتوسط');
    else notes.push('✅ عديت 4000 ساعة — شرط الساعات اكتمل (لسه شرط المشتركين/المراجعة)');
    notes.push('طريق الشورتس: فاضل ' + shortsRemain.toLocaleString('en-US') + ' مشاهدة على 10M — يعني ' + shortsPerDay.toLocaleString('en-US') + '/يوم على ' + Math.min(d, 90) + ' يوم');
    notes.push('ملحوظة: ساعات الشورتس من الخلاصة ما بتتحسبش في الـ 4000 — الطويل بس هو اللي يبني الساعات');
    var score = clamp10(2 + (total / 4000) * 8);
    return { ok: true, score: score, addedHours: Math.round(added * 100) / 100, totalHours: Math.round(total * 10) / 10, remainHours: Math.round(remainH * 10) / 10, needViewsDay: needViewsDay, shortsPerDay: shortsPerDay, notes: notes };
  };

  // 300) منحنى احتفاظ حقيقي من الاستوديو: فين الجمهور بيقع بالضبط؟
  // يقبل «ثانية:نسبة» أو نسب مفصولة بفواصل مع مدة إجمالية.
  L.retentionCliffs = function (text, duration) {
    var t = digits(String(text || ''));
    var dur = num(duration); if (dur == null || dur <= 0) dur = 60;
    var pts = [];
    var pairRe = /(\d+(?:\.\d+)?)\s*[:=]\s*(\d+(?:\.\d+)?)\s*%?/g, m;
    while ((m = pairRe.exec(t)) !== null) pts.push({ sec: parseFloat(m[1]), val: parseFloat(m[2]) });
    if (pts.length < 3) {
      var vals = (t.match(/\d+(?:\.\d+)?/g) || []).map(parseFloat).filter(function (x) { return x >= 0 && x <= 100; });
      if (vals.length >= 3) pts = vals.map(function (v, i) { return { sec: Math.round(i * dur / (vals.length - 1) * 10) / 10, val: v }; });
    }
    if (pts.length < 3) return { ok: false, notes: ['الصق منحنى الاحتفاظ: «0:100 5:82 15:70…» أو نسب مفصولة بفواصل (3 نقاط+)'] };
    pts.sort(function (x, y) { return x.sec - y.sec; });
    var cliffs = [], biggest = null;
    for (var i = 1; i < pts.length; i++) {
      var drop = Math.round((pts[i - 1].val - pts[i].val) * 10) / 10;
      var span = Math.max(0.1, pts[i].sec - pts[i - 1].sec);
      var rate = Math.round(drop / span * 10) / 10;
      if (drop >= 8) cliffs.push({ at: pts[i].sec, from: pts[i - 1].val, to: pts[i].val, drop: drop, rate: rate });
      if (!biggest || drop > biggest.drop) biggest = { at: pts[i].sec, from: pts[i - 1].val, to: pts[i].val, drop: drop, rate: rate };
    }
    var firstLoss = Math.round((pts[0].val - pts[Math.min(2, pts.length - 1)].val) * 10) / 10;
    var avg = Math.round(pts.reduce(function (s, p) { return s + p.val; }, 0) / pts.length * 10) / 10;
    var endVal = pts[pts.length - 1].val;
    var score = clamp10(avg / 10 - cliffs.length - (firstLoss > 25 ? 2 : 0));
    var notes = ['نقاط: ' + pts.length + ' — متوسط احتفاظ ' + avg + '% — النهاية عند ' + endVal + '%'];
    notes.push('خسارة البداية (أول نقطتين): ' + firstLoss + ' نقطة' + (firstLoss > 25 ? ' ⚠️ الهوك بيخسر ربع الجمهور بدري — راجع أول 3 ثواني' : ' ✓'));
    if (biggest) notes.push('أكبر وقعة: عند ثانية ' + biggest.at + ' (' + biggest.from + '% → ' + biggest.to + '%، -' + biggest.drop + ' نقطة بمعدل ' + biggest.rate + '/ثانية) — بص على اللقطة دي');
    if (cliffs.length) notes.push('وقعات حادة (≥8 نقاط): ' + cliffs.map(function (c) { return 'ث' + c.at + ' (-' + c.drop + ')'; }).join('، '));
    else notes.push('مفيش وقعات حادة ✓ — النزول تدريجي');
    if (endVal >= 40) notes.push('نهاية قوية (' + endVal + '%) — مرشح جزء تاني حسب قاعدة القناة');
    return { ok: true, score: score, points: pts.length, avg: avg, firstLoss: firstLoss, biggest: biggest, cliffs: cliffs, endVal: endVal, notes: notes };
  };

  // 301) فرز تعليقات فيديو: أسئلة/مدح/سلبية/سبام + موضوعات الأسئلة.
  // سياسة القناة «المثبّت بس» — المخرج يقترح سؤال التثبيت الجاي،
  // مش ردود باسم القناة.
  var SPAM_M = ['اشترك في قناتي', 'رابط في', 'واتساب', 'كسبت', 'اربح', 'هدية مجانية', 'تابعني', 'زور قناتي', 'http', 'www.'];
  var NEG_M = ['وحش', 'زفت', 'ملل', 'ممل', 'كرهت', 'فاشل', 'سيئ', 'سيء', 'تافه', 'مش حلو', 'خايب'];
  var PRAISE_M = ['حلو', 'جميل', 'رائع', 'عجبني', 'برافو', 'تحفه', 'تحفة', 'ممتاز', 'استمر', 'احلى', 'أحلى', 'جامد'];
  var Q_M = ['ليه', 'ازاي', 'إزاي', 'امتى', 'إمتى', 'فين', 'مين', 'ايه', 'إيه', 'هل', 'كام', 'بكام', 'هيحصل', 'هيعمل'];
  L.commentTriage = function (text) {
    var ls = lines(text);
    if (ls.length < 3) return { ok: false, notes: ['الصق تعليقات الفيديو (تعليق في كل سطر، 3+) — هفرزها وأطلع موضوعات الأسئلة'] };
    var cats = { question: [], praise: [], negative: [], spam: [], other: [] };
    ls.forEach(function (c) {
      var n = normAr(c);
      var isQ = c.indexOf('؟') !== -1 || c.indexOf('?') !== -1 || hasAny(n, Q_M);
      var isSpam = hasAny(n, SPAM_M) || /(?:\+?2)?01[0-9]{9}/.test(digits(c));
      if (isSpam) cats.spam.push(c);
      else if (isQ) cats.question.push(c);
      else if (hasAny(n, NEG_M)) cats.negative.push(c);
      else if (hasAny(n, PRAISE_M)) cats.praise.push(c);
      else cats.other.push(c);
    });
    var themeCount = {};
    cats.question.forEach(function (q) {
      words(q).forEach(function (w) { if (w.length >= 4 && Q_M.indexOf(w) === -1) themeCount[w] = (themeCount[w] || 0) + 1; });
    });
    var themes = Object.keys(themeCount).map(function (k) { return { w: k, c: themeCount[k] }; })
      .sort(function (a, b) { return b.c - a.c; }).slice(0, 5);
    var total = ls.length;
    var score = clamp10(5 + (cats.praise.length / total) * 6 + (cats.question.length / total) * 4 - (cats.negative.length / total) * 6 - (cats.spam.length / total) * 4);
    var notes = ['تعليقات: ' + total + ' — أسئلة ' + cats.question.length + '، مدح ' + cats.praise.length + '، سلبية ' + cats.negative.length + '، سبام ' + cats.spam.length + '، غير مصنفة ' + cats.other.length];
    if (themes.length) notes.push('موضوعات الأسئلة المتكررة: ' + themes.map(function (t) { return '«' + t.w + '» ×' + t.c; }).join('، '));
    if (cats.question.length) notes.push('📌 سؤال التثبيت الجاي يتبني على أكتر موضوع سؤال — سياسة القناة: مثبّت بس، صفر ردود باسم القناة');
    if (cats.spam.length) notes.push('🧹 سبام للإخفاء (' + cats.spam.length + '): ' + cats.spam.slice(0, 3).map(function (s) { return '«' + s.slice(0, 30) + '…»'; }).join('، '));
    if (cats.negative.length >= 3) notes.push('⚠️ سلبية متكررة (' + cats.negative.length + ') — اقرأها قبل الفيديو الجاي، ممكن تكون ملاحظة حقيقية على الإيقاع');
    return { ok: true, score: score, total: total, counts: { question: cats.question.length, praise: cats.praise.length, negative: cats.negative.length, spam: cats.spam.length, other: cats.other.length }, themes: themes, notes: notes };
  };

  // 302) مخطط استراتيجية كاش: كل أصل حسب معدل تغيره وحرجه.
  // الإدخال: سطر لكل أصل «الاسم | KB | يتغير كل كام يوم | حرج؟»
  L.cachePlanner = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل أصل: الاسم | الحجم KB | يتغير كل كام يوم | حرج (اختياري) — مثال: ta-pro59.js | 30 | 30'] };
    var plan = [], totalKB = 0, savedKB = 0;
    ls.forEach(function (ln) {
      var parts = ln.split('|').map(function (x) { return x.trim(); });
      var name = parts[0] || ln;
      var kb = num(parts[1]); if (kb == null) { var m2 = digits(ln).match(/\d+(?:\.\d+)?/); kb = m2 ? parseFloat(m2[0]) : 0; }
      var chg = num(parts[2]); if (chg == null) chg = 30;
      var critical = hasAny(normAr(ln), ['حرج', 'critical', 'shell', 'اساسي', 'أساسي']) || /index|version\.json/.test(name);
      var strat, hit;
      if (/api\/|version\.json|\.json$/.test(name) && !critical) { strat = 'network-first'; hit = 0.2; }
      else if (critical) { strat = 'precache + SWR'; hit = 0.9; }
      else if (chg >= 7) { strat = 'cache-first'; hit = 0.95; }
      else if (chg >= 1) { strat = 'stale-while-revalidate'; hit = 0.85; }
      else { strat = 'network-first'; hit = 0.2; }
      totalKB += kb; savedKB += kb * hit;
      plan.push({ name: name, kb: kb, changeDays: chg, strategy: strat, hitRate: hit });
    });
    var savedPct = totalKB > 0 ? Math.round(savedKB / totalKB * 100) : 0;
    var score = clamp10(savedPct / 10);
    var notes = ['أصول: ' + plan.length + ' — إجمالي ' + totalKB + 'KB — متوقع يتوفر في الزيارة المتكررة: ' + Math.round(savedKB) + 'KB (' + savedPct + '%)'];
    plan.forEach(function (p) { notes.push('• ' + p.name + ' (' + p.kb + 'KB، يتغير كل ' + p.changeDays + ' يوم) ← ' + p.strategy); });
    if (savedPct >= 80) notes.push('خطة كاش قوية ✓ — أغلب الوزن ثابت أو SWR');
    else if (savedPct >= 50) notes.push('خطة متوسطة — راجع الأصول الكبيرة المتغيرة بسرعة: قلّل حجمها أو افصل الجزء الثابت');
    else notes.push('⚠️ أغلب الوزن network-first — الزيارة المتكررة هتدفع التكلفة كاملة كل مرة');
    return { ok: true, score: score, plan: plan, totalKB: totalKB, savedKB: Math.round(savedKB), savedPct: savedPct, notes: notes };
  };

  // 303) عناوين/مخطط صفحة -> أسئلة فحص فهم. كل عنوان يولد سؤال
  // تعريف وسؤال أهمية، والعناوين الرقمية/الزمنية تاخد سؤال كام/إمتى.
  L.outlineQuestions = function (text) {
    var ls = lines(text).map(function (x) { return x.replace(/^#+\s*/, '').replace(/^\d+[.)]\s*/, '').trim(); }).filter(function (x) { return x.length >= 3; });
    if (!ls.length) return { ok: false, notes: ['الصق عناوين الصفحة أو مخططها (عنوان في كل سطر) — هحوّلها أسئلة فحص فهم'] };
    var qs = [];
    ls.forEach(function (h, i) {
      var n = normAr(h);
      qs.push((i + 1) + '. إيه المقصود بـ«' + h + '»؟');
      if (/\d/.test(digits(h))) qs.push('   • كام الرقم المذكور في «' + h + '» وليه مهم؟');
      else if (hasAny(n, ['تاريخ', 'سنه', 'سنة', 'قرن', 'يوم', 'شهر'])) qs.push('   • إمتى حصل «' + h + '» وإيه اللي اتغير بعده؟');
      else qs.push('   • ليه «' + h + '» مهم؟ وإيه مثال عليه؟');
    });
    var rich = ls.filter(function (h) { return /\d/.test(digits(h)) || words(h).length >= 4; }).length;
    var score = clamp10(4 + (rich / ls.length) * 6);
    var notes = ['عناوين: ' + ls.length + ' — أسئلة فحص: ' + qs.length];
    qs.slice(0, 12).forEach(function (q) { notes.push(q); });
    if (qs.length > 12) notes.push('… وباقي الأسئلة في النسخة المنسوخة');
    notes.push(rich === ls.length ? 'عناوين غنية ✓ — كلها قابلة للفحص بسؤال محدد' : 'عناوين عامة (' + (ls.length - rich) + ') أسئلتها هتفضل عامة — زوّد رقم أو فعل في العنوان');
    return { ok: true, score: score, headings: ls.length, questions: qs, text: qs.join('\n'), notes: notes };
  };

  // 304) تقدير توكن قبل الإرسال: عربي ~2.5 حرف/توكن، لاتيني ~4،
  // أرقام ~3. الميزانية المرجعية 8000 توكن لسياق عمل مريح.
  L.tokenMeter = function (text) {
    var t = String(text || '');
    if (!t.trim()) return { ok: false, notes: ['اكتب أو الصق النص — هقدّر توكناته قبل ما تبعته'] };
    var ar = (t.match(/[\u0600-\u06FF]/g) || []).length;
    var lat = (t.match(/[A-Za-z]/g) || []).length;
    var dig = (digits(t).match(/\d/g) || []).length;
    var spaces = (t.match(/\s/g) || []).length;
    var tokens = Math.max(1, Math.round(ar / 2.5 + lat / 4 + dig / 3 + spaces * 0.15 + t.length * 0.02));
    var budgetPct = Math.round(tokens / 8000 * 1000) / 10;
    var wc = words(t).length;
    var score = tokens <= 2000 ? 10 : tokens <= 4000 ? 8 : tokens <= 8000 ? 5 : 2;
    var notes = ['توكن تقديري: ~' + tokens + ' (' + budgetPct + '% من ميزانية سياق 8000) — حروف ' + t.length + '، كلمات ' + wc];
    notes.push('توزيع: عربي ' + ar + ' حرف، لاتيني ' + lat + '، أرقام ' + dig);
    if (tokens > 8000) notes.push('⚠️ فوق الميزانية — قسّمه بمقسّم النصوص (أداة 172) قبل الإرسال عشان المزوّد ما يرفضش');
    else if (tokens > 4000) notes.push('طويل بس يعدي — الرد ممكن يبطأ، فكّر في التقسيم لو مش محتاج النص كله');
    else notes.push('حجم مريح ✓ — يتبعت في طلب واحد');
    return { ok: true, score: score, tokens: tokens, chars: t.length, words: wc, budgetPct: budgetPct, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  // ---- UI ----
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta59panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 298–304'); h.style.flex = '1';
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

  tool('298) slug عربي آمن للملفات', function (s) {
    var t = el('input'); t.placeholder = 'العنوان العربي — مثال: ست غريبة دفعت تمن غلطة';
    var b = el('button', 'ta22btn primary', 'حوّل لـ slug'); var o = out(s);
    b.onclick = function () {
      var r = L.slugifyAr(t.value); scored(o, r);
      if (r.ok) copy(r.file, 'اسم الملف اتنسخ ✓');
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('299) حاسبة ساعات الربح (4000 ساعة / 10M شورتس)', function (s) {
    var v = el('input'); v.placeholder = 'مشاهدات الفيديو — مثال: 1400';
    var a = el('input'); a.placeholder = 'متوسط مدة المشاهدة بالثواني — مثال: 30';
    var d = el('input'); d.placeholder = 'أيام متبقية للهدف (افتراضي 90)';
    var c = el('input'); c.placeholder = 'ساعاتك الحالية على القناة (اختياري)';
    var b = el('button', 'ta22btn primary', 'احسب الطريقين'); var o = out(s);
    b.onclick = function () { scored(o, L.watchHours(v.value, a.value, d.value, c.value)); };
    s.appendChild(v); s.appendChild(a); s.appendChild(d); s.appendChild(c); s.appendChild(b);
  });

  tool('300) محدّد وقعات منحنى الاحتفاظ', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق المنحنى: 0:100 5:82 15:70 30:65 45:60 60:55 — أو نسب بفواصل'; t.style.minHeight = '80px';
    var d = el('input'); d.placeholder = 'مدة الفيديو بالثواني (لو النسب من غير ثواني — افتراضي 60)';
    var b = el('button', 'ta22btn primary', 'حدّد الوقعات'); var o = out(s);
    b.onclick = function () { scored(o, L.retentionCliffs(t.value, d.value)); };
    s.appendChild(t); s.appendChild(d); s.appendChild(b);
  });

  tool('301) فرز تعليقات الفيديو', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق التعليقات — تعليق في كل سطر'; t.style.minHeight = '100px';
    var b = el('button', 'ta22btn primary', 'افرز التعليقات'); var o = out(s);
    b.onclick = function () { scored(o, L.commentTriage(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('302) مخطط استراتيجية الكاش', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل أصل: الاسم | KB | يتغير كل كام يوم | حرج؟\nمثال: ta-pro59.js | 30 | 30'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'خطط الكاش'); var o = out(s);
    b.onclick = function () { scored(o, L.cachePlanner(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('303) أسئلة فحص من العناوين', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق عناوين الصفحة — عنوان في كل سطر'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'ولّد الأسئلة'); var o = out(s);
    b.onclick = function () {
      var r = L.outlineQuestions(t.value); scored(o, r);
      if (r.ok) copy(r.text, 'الأسئلة اتنسخت ✓');
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('304) عدّاد توكن النص', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص قبل ما تبعته — هقدّر توكناته وميزانية السياق'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'عدّ التوكن'); var o = out(s);
    b.onclick = function () { scored(o, L.tokenMeter(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  // 304 live: pill فوق صف الإرسال يظهر لما المسودة تطول (≥50 حرف).
  function liveMeter() {
    var input = document.getElementById('input');
    var composer = document.getElementById('composer');
    if (!input || !composer || document.getElementById('ta59tok')) return;
    var pill = el('div'); pill.id = 'ta59tok';
    pill.style.cssText = 'display:none;font-size:11.5px;color:var(--mut,#9a9ab8);padding:2px 4px 4px;text-align:start';
    composer.insertBefore(pill, composer.firstChild);
    var raf = 0;
    function paint() {
      raf = 0;
      var v = input.value || '';
      if (v.length < 50) { pill.style.display = 'none'; return; }
      var r = L.tokenMeter(v);
      pill.style.display = 'block';
      pill.textContent = '≈ ' + r.tokens + ' توكن (' + r.budgetPct + '% من سياق 8000)' + (r.tokens > 8000 ? ' — ⚠️ قسّمه قبل الإرسال' : '');
    }
    input.addEventListener('input', function () { if (!raf) raf = requestAnimationFrame(paint); });
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta59drawerSec')) return;
    var sec = el('div'); sec.id = 'ta59drawerSec';
    sec.appendChild(el('strong', null, '🛠️ أدوات 298–304'));
    var b = el('button', 'ta22btn', '🛠️ slug عربي + ساعات ربح + وقعات احتفاظ + فرز تعليقات + كاش + أسئلة عناوين + توكن');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); liveMeter(); setTimeout(function () { addButtons(); liveMeter(); }, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta59 = L;
})();
