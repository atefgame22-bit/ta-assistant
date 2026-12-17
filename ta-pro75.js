// ta-pro75-v1 — hourly 2026-12-17 03:26 Cairo: items 347-353
// 347 percentage verifier (quality: مدقق النسب المئوية),
// 348 video transfer-time calculator (speed: حاسبة زمن رفع وتنزيل الفيديو),
// 349 video-ID extractor + canonical links (browsing: مستخرج معرفات الفيديو),
// 350 voice-line budget noura/aisha (production: موزّع أسطر الصوت بالزمن),
// 351 live horizontal-overflow audit (interface: فحص الفيض الأفقي على الجهاز),
// 352 publish-description completeness (production: مدقق اكتمال وصف النشر),
// 353 date + weekday verifier (quality: مدقق التواريخ وأيام الأسبوع).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro75-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }

  // 347) مدقق النسب: كل سطر «جزء من كل = نسبة٪» تتحسب من جديد
  L.pctCheck = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق النسب — سطر لكل نسبة بصيغة: 1400 من 2484 = 56.4%'] };
    var re = /(-?\d[\d,.]*)\s*(?:من|\/)\s*(-?\d[\d,.]*)\s*=\s*(-?\d[\d,.]*)\s*[%٪]?/;
    var results = []; var bad = 0; var parsed = 0;
    ls.forEach(function (ln) {
      var m = digits(ln).match(re);
      if (!m) return;
      parsed++;
      var part = parseFloat(m[1].replace(/,/g, '')); var whole = parseFloat(m[2].replace(/,/g, ''));
      var claimed = parseFloat(m[3].replace(/,/g, ''));
      if (whole === 0) { results.push({ line: ln, ok: false, note: '❌ الكل صفر في: ' + ln + ' — النسبة ما تتحسبش' }); bad++; return; }
      var exp = part / whole * 100;
      var tol = Math.max(0.15, Math.abs(exp) * 0.01);
      var okEq = Math.abs(exp - claimed) <= tol;
      if (!okEq) bad++;
      var extra = '';
      if (part > whole && whole > 0) extra = ' ⚠️ الجزء أكبر من الكل — راجع الأرقام';
      if (claimed > 100 && part <= whole) extra = ' ⚠️ نسبة فوق ١٠٠ والجزء أصغر من الكل — مستحيلة';
      results.push({ line: ln, ok: okEq, expected: r1(exp), claimed: claimed,
        note: (okEq ? '✅ ' + ln : '❌ ' + ln + ' — الصح ' + r1(exp) + '% (فرق ' + r1(Math.abs(exp - claimed)) + ' نقطة)') + extra });
    });
    if (!parsed) return { ok: false, notes: ['ما لقيتش ولا نسبة — الصيغة: جزء من كل = نسبة% (مثال: 5 من 14 = 35.7%)'] };
    var notes = ['نسب اتفحصت: ' + parsed + ' — صح: ' + (parsed - bad) + ' — غلط: ' + bad];
    results.slice(0, 8).forEach(function (r) { notes.push(r.note); });
    if (!bad) notes.push('✅ كل النسب سليمة — تقدر تطلع في تقرير المشاهدات والاحتفاظ');
    else notes.push('⚠️ صلّح النسب الغلط قبل التقرير — نسبة احتفاظ غلط بتغيّر قرار الجزء التاني');
    return { ok: true, score: clamp10((parsed - bad) / parsed * 10), parsed: parsed, bad: bad, results: results, notes: notes };
  };

  // 348) زمن رفع/تنزيل الفيديو: حجم الملف على سرعات حقيقية، بالدقائق
  L.transferTime = function (sizeText, upText) {
    var s = digits(sizeText || '');
    var m = s.match(/(-?\d[\d,.]*)\s*(gb|mb|kb|جيجا|ميجا|كيلو)?/i);
    if (!m || !s.trim()) return { ok: false, notes: ['اكتب حجم الفيديو — مثال: 85 MB أو 1.2 GB'] };
    var v = parseFloat(m[1].replace(/,/g, ''));
    if (isNaN(v) || v <= 0) return { ok: false, notes: ['الحجم لازم يبقى رقم أكبر من صفر'] };
    var unit = (m[2] || 'mb').toLowerCase();
    var mb = unit === 'gb' || unit === 'جيجا' ? v * 1024 : (unit === 'kb' || unit === 'كيلو' ? v / 1024 : v);
    var up = num(upText) || 10;
    if (up <= 0) up = 10;
    function mins(mbps) { return r1(mb * 8 / mbps / 60); }
    var upMin = mins(up);
    var table = [5, 10, 20, 50].map(function (sp) { return { mbps: sp, minutes: mins(sp) }; });
    var downMin = mins(25);
    var score = upMin <= 5 ? 10 : upMin <= 15 ? 8 : upMin <= 30 ? 6 : upMin <= 60 ? 4 : 2;
    var notes = ['حجم الفيديو: ' + r1(mb) + ' MB — سرعة الرفع المحسوبة: ' + up + ' Mbps'];
    notes.push('⬆️ زمن الرفع على سرعتك: ≈ ' + upMin + ' دقيقة — ⬇️ زمن التنزيل (25 Mbps): ≈ ' + downMin + ' دقيقة');
    table.forEach(function (t2) { notes.push('📶 رفع على ' + t2.mbps + ' Mbps: ≈ ' + t2.minutes + ' دقيقة'); });
    if (upMin > 30) notes.push('⚠️ الرفع هياكل أكتر من نص ساعة من هامش الموعد — ابدأ الرفع بدري أو قلّل الحجم بضغط خفيف من غير ما تلمس الجودة المقاسة');
    else notes.push('✅ الرفع خفيف على مواعيد اليوم — سيب هامش ٥ دقائق معالجة بعد الرفع قبل الحكم على النشر');
    return { ok: true, score: score, sizeMB: r1(mb), upMin: upMin, downMin: downMin, table: table, notes: notes };
  };

  // 349) مستخرج معرفات الفيديو: ID نضيف ورابط رسمي موحّد لكل فيديو
  L.videoIds = function (text) {
    var t = String(text || '');
    if (t.trim().length < 10) return { ok: false, notes: ['الصق روابط الفيديوهات — هطلّع المعرف والرابط الرسمي النضيف لكل واحد'] };
    var found = [];
    var seen = {};
    function add(platform, kind, id, canonical, warn) {
      var k = platform + ':' + id;
      if (seen[k]) return;
      seen[k] = 1;
      found.push({ platform: platform, kind: kind, id: id, url: canonical, warn: warn || null });
    }
    var m;
    var ytRe = /(?:youtube\.com\/(?:watch\?[^ \s]*?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,20})/g;
    while ((m = ytRe.exec(t))) {
      var id = m[1];
      var kind = /shorts\//.test(m[0]) ? 'شورت' : 'فيديو';
      var warn = id.length !== 11 ? 'معرف يوتيوب طوله ' + id.length + ' مش 11 — غالبًا مقصوص، اتأكد من الرابط الأصلي' : null;
      add('يوتيوب', kind, id, kind === 'شورت' ? 'https://youtube.com/shorts/' + id : 'https://youtube.com/watch?v=' + id, warn);
    }
    var fbRe = /facebook\.com\/(?:reel\/|[^ \s]*?videos\/|watch\/?\?v=)(\d{5,})/g;
    while ((m = fbRe.exec(t))) {
      var fkind = /reel\//.test(m[0]) ? 'ريل' : 'فيديو';
      add('فيسبوك', fkind, m[1], 'https://www.facebook.com/reel/' + m[1], null);
    }
    var ttRe = /tiktok\.com\/[^ \s]*?\/video\/(\d{5,})/g;
    while ((m = ttRe.exec(t))) {
      add('تيك توك', 'فيديو', m[1], 'https://www.tiktok.com/video/' + m[1], null);
    }
    var shortRe = /(vm\.tiktok\.com|vt\.tiktok\.com|fb\.watch)\/[A-Za-z0-9]+/g;
    var shorts = t.match(shortRe) || [];
    if (!found.length && !shorts.length) return { ok: false, notes: ['ما لقيتش روابط فيديو معروفة (يوتيوب/فيسبوك/تيك توك) في النص'] };
    var warns = found.filter(function (f) { return f.warn; }).length;
    var notes = ['فيديوهات اتعرفت: ' + found.length + (shorts.length ? ' — روابط مختصرة ما بتتفتحش من هنا: ' + shorts.length : '')];
    found.slice(0, 8).forEach(function (f) { notes.push('🎬 [' + f.platform + ' ' + f.kind + '] ' + f.id + (f.warn ? ' ⚠️ ' + f.warn : '')); });
    shorts.slice(0, 3).forEach(function (x) { notes.push('🔗 رابط مختصر «' + x + '» — افتحه مرة عشان يتحول لرابط كامل قبل ما يتسجل في التقرير'); });
    if (!warns && !shorts.length) notes.push('✅ كل المعرفات كاملة والروابط الرسمية اتنسخت — جاهزة لجدول التدقيق والتقرير');
    else notes.push('⚠️ صلّح المعرفات الناقصة والمختصرات قبل ما تدخل جدول التدقيق — معرف مقصوص يعني فيديو ضايع من السجل');
    var copyText = found.map(function (f) { return f.url; }).join('\n');
    return { ok: true, score: clamp10(10 - warns * 2 - Math.min(3, shorts.length)), found: found, shorts: shorts.length, notes: notes, copyText: copyText };
  };

  // 350) موزّع أسطر الصوت: سطر قصير = عائشة، طويل = نورة، بالزمن المقاس
  L.voiceBudget = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق سكريبت الشورت — سطر لكل جملة منطوقة'] };
    var NOURA_WPS = 2.0; var AISHA_WPS = 2.5;
    var rows = []; var total = 0; var longLines = 0; var nNoura = 0; var nAisha = 0;
    ls.forEach(function (ln, i) {
      var words = ln.split(/\s+/).filter(Boolean).length;
      var chars = ln.length;
      var voice = (words > 6 || chars > 45) ? 'نورة' : 'عائشة';
      var secs = r1(words / (voice === 'نورة' ? NOURA_WPS : AISHA_WPS));
      total += secs;
      if (voice === 'نورة') nNoura++; else nAisha++;
      var warn = null;
      if (chars > 90) { warn = 'أطول من ٩٠ حرف — قسّمه على جملتين قبل التوليد'; longLines++; }
      rows.push({ n: i + 1, words: words, chars: chars, voice: voice, secs: secs, warn: warn });
    });
    total = r1(total);
    var over60 = total > 62; var under = total < 40;
    var score = clamp10(10 - Math.min(4, longLines) - (over60 ? 3 : 0) - (under ? 2 : 0));
    var notes = ['أسطر: ' + ls.length + ' — نورة (طويل): ' + nNoura + ' — عائشة (قصير): ' + nAisha + ' — الزمن الكلي التقديري: ' + total + ' ثانية'];
    rows.slice(0, 10).forEach(function (r) { notes.push('🎙️ سطر ' + r.n + ': ' + r.voice + ' — ' + r.words + ' كلمة ≈ ' + r.secs + ' ث' + (r.warn ? ' ⚠️ ' + r.warn : '')); });
    if (over60) notes.push('⚠️ فوق ٦٢ ثانية — الشورت هيطول عن الدقيقة؛ اختصر أسطر أو سرّع الإيقاع بقص الفجوات');
    else if (under) notes.push('⚠️ تحت ٤٠ ثانية — الشورت قصير على قصة كاملة؛ زوّد لحظة قبل الالتواء');
    else notes.push('✅ الزمن في نطاق الشورت (٤٠–٦٢ ثانية) — العيّنة تتولد على التوزيع ده');
    var copyText = rows.map(function (r) { return 'سطر ' + r.n + ' [' + r.voice + '] ' + ls[r.n - 1]; }).join('\n');
    return { ok: true, score: score, rows: rows, totalSec: total, longLines: longLines, noura: nNoura, aisha: nAisha, notes: notes, copyText: copyText };
  };

  // 351) الفيض الأفقي: عنصر أعرض من الشاشة بيكسر تجربة الموبايل
  L.overflowAudit = function (samples, viewportW) {
    if (!Array.isArray(samples) || !samples.length) return { ok: false, notes: ['مفيش عينات اتقاست — شغّل الفحص من الصفحة نفسها'] };
    var vw = num(viewportW) || 390;
    var valid = samples.filter(function (s) { return s && num(s.w) !== null && num(s.w) > 0; });
    if (!valid.length) return { ok: false, notes: ['العينات مفيهاش عروض صالحة'] };
    var over = valid.filter(function (s) { return num(s.w) > vw + 1; });
    var widest = valid.reduce(function (a, s) { return Math.max(a, num(s.w)); }, 0);
    var score = clamp10(10 - Math.min(7, over.length));
    var notes = ['عناصر اتقاست: ' + valid.length + ' — عرض الشاشة: ' + vw + 'px — أعرض عنصر: ' + Math.round(widest) + 'px — فيض أفقي: ' + over.length];
    over.slice(0, 5).forEach(function (s) { notes.push('⚠️ عنصر أعرض من الشاشة بـ ' + Math.round(num(s.w) - vw) + 'px' + (s.tag ? ' (' + s.tag + ')' : '') + (s.text ? ': «' + String(s.text).slice(0, 30) + '»' : '')); });
    if (!over.length) notes.push('✅ مفيش فيض أفقي — الصفحة ثابتة على عرض الموبايل من غير سحب جانبي');
    else notes.push('🔧 العنصر الفايض غالبًا صورة أو سطر طويل من غير كسر — max-width:100% أو word-break بيصلحه');
    return { ok: true, score: score, count: valid.length, over: over.length, widest: Math.round(widest), notes: notes };
  };

  // 352) اكتمال وصف النشر: سطر الذكاء الاصطناعي + سؤال تعليق + هاشتاجات + روابط
  L.descCheck = function (text) {
    var t = String(text || '');
    if (t.trim().length < 20) return { ok: false, notes: ['الصق وصف النشر كامل — هفحص سطر الذكاء الاصطناعي وسؤال التعليق والهاشتاجات والروابط'] };
    var hasAI = /ذكاء اصطناعي|مصنوع بالذكاء|made with AI|AI-generated|content was made with AI/i.test(t);
    var hasQ = /[؟?]/.test(t);
    var tags = t.match(/#[^\s#]+/g) || [];
    var links = t.match(/https?:\/\/[^\s]+/g) || [];
    var len = t.trim().length;
    var score = 0;
    if (hasAI) score += 3;
    if (hasQ) score += 3;
    if (tags.length >= 3 && tags.length <= 8) score += 2; else if (tags.length > 0) score += 1;
    if (links.length >= 1) score += 1;
    if (len >= 100 && len <= 1200) score += 1;
    var notes = ['طول الوصف: ' + len + ' حرف — هاشتاجات: ' + tags.length + ' — روابط: ' + links.length];
    notes.push(hasAI ? '✅ سطر الإفصاح عن الذكاء الاصطناعي موجود' : '❌ سطر الإفصاح عن الذكاء الاصطناعي ناقص — بوابة نشر صلبة، زوّده قبل الرفع');
    notes.push(hasQ ? '✅ سؤال تعليق موجود — بيفتح باب التعليقات' : '❌ مفيش سؤال تعليق (؟) — الوصف من غير سؤال بيقفل التفاعل');
    if (tags.length >= 3 && tags.length <= 8) notes.push('✅ الهاشتاجات في النطاق (٣–٨)');
    else if (tags.length === 0) notes.push('⚠️ مفيش هاشتاجات — زوّد ٣–٥ على الأقل');
    else notes.push('⚠️ الهاشتاجات ' + tags.length + ' — النطاق الآمن ٣–٨، الزحمة بتضعف الوصف');
    notes.push(links.length ? '✅ روابط موجودة (' + links.length + ')' : '⚠️ مفيش روابط في الوصف — رابط القصة أو القناة بيخدم الرجوع');
    if (len < 100) notes.push('⚠️ الوصف قصير (' + len + ' حرف) — زوّد سطرين عن القصة');
    if (score >= 9) notes.push('✅ الوصف جاهز للنشر من ناحية الاكتمال');
    else notes.push('🔧 كمّل الناقص فوق قبل الرفع — الوصف الناقص بيتلقط في التدقيق بعد النشر');
    return { ok: true, score: clamp10(score), hasAI: hasAI, hasQ: hasQ, tags: tags.length, links: links.length, len: len, notes: notes };
  };

  // 353) مدقق التواريخ: اليوم المكتوب جنب التاريخ لازم يطابق التقويم
  var WEEKDAYS = { 'الأحد': 0, 'الاحد': 0, 'الاثنين': 1, 'الإثنين': 1, 'الثلاثاء': 2, 'الأربعاء': 3, 'الاربعاء': 3, 'الخميس': 4, 'الجمعة': 5, 'السبت': 6 };
  var WD_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  L.dateCheck = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق التواريخ — سطر لكل تاريخ بصيغة: 2026-12-17 الخميس'] };
    var results = []; var bad = 0; var parsed = 0;
    ls.forEach(function (ln) {
      var d = digits(ln);
      var y = null, mo = null, da = null;
      var m1 = d.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
      var m2 = d.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
      if (m1) { y = +m1[1]; mo = +m1[2]; da = +m1[3]; }
      else if (m2) { da = +m2[1]; mo = +m2[2]; y = +m2[3]; }
      if (!y) return;
      parsed++;
      var dt = new Date(Date.UTC(y, mo - 1, da));
      var valid = dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === da;
      if (!valid) { results.push({ line: ln, ok: false, note: '❌ ' + ln + ' — تاريخ مش موجود في التقويم' }); bad++; return; }
      var actual = dt.getUTCDay();
      var claimed = null;
      Object.keys(WEEKDAYS).forEach(function (k) { if (ln.indexOf(k) >= 0) claimed = WEEKDAYS[k]; });
      if (claimed === null) {
        results.push({ line: ln, ok: true, actual: WD_NAMES[actual], note: 'ℹ️ ' + ln + ' — اليوم الفعلي: ' + WD_NAMES[actual] + ' (مفيش يوم مكتوب للمقارنة)' });
        return;
      }
      var okEq = claimed === actual;
      if (!okEq) bad++;
      results.push({ line: ln, ok: okEq, actual: WD_NAMES[actual], note: okEq ? '✅ ' + ln + ' — اليوم مطابق' : '❌ ' + ln + ' — الصح: ' + WD_NAMES[actual] });
    });
    if (!parsed) return { ok: false, notes: ['ما لقيتش تواريخ — الصيغة: 2026-12-17 الخميس أو 17/12/2026 الخميس'] };
    var notes = ['تواريخ اتفحصت: ' + parsed + ' — سليمة: ' + (parsed - bad) + ' — غلط: ' + bad];
    results.slice(0, 8).forEach(function (r) { notes.push(r.note); });
    if (!bad) notes.push('✅ كل التواريخ وأيامها مطابقة للتقويم — آمنة للتقارير والمواعيد');
    else notes.push('⚠️ صلّح التواريخ الغلط قبل ما تطلع — يوم غلط بيبوّظ موعد نشر كامل');
    return { ok: true, score: clamp10((parsed - bad) / parsed * 10), parsed: parsed, bad: bad, results: results, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta75panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 347–353'); h.style.flex = '1';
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

  tool('347) مدقق النسب المئوية (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل نسبة — مثال:\n1400 من 2484 = 56.4%\n5 من 14 = 35.7%'; t.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'دقق النسب'); var o = out(s);
    b.onclick = function () { scored(o, L.pctCheck(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('348) حاسبة زمن رفع وتنزيل الفيديو (سرعة)', function (s) {
    var sz = el('input'); sz.placeholder = 'حجم الفيديو — مثال: 85 MB'; sz.inputMode = 'decimal';
    var up = el('input'); up.placeholder = 'سرعة الرفع Mbps (الافتراضي 10)'; up.inputMode = 'decimal';
    var b = el('button', 'ta22btn primary', 'احسب الزمن'); var o = out(s);
    b.onclick = function () { scored(o, L.transferTime(sz.value, up.value)); };
    s.appendChild(sz); s.appendChild(up); s.appendChild(b);
  });

  tool('349) مستخرج معرفات الفيديو وروابطها الرسمية (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق روابط يوتيوب/فيسبوك/تيك توك — هطلّع المعرف والرابط النضيف'; t.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'استخرج المعرفات'); var o = out(s);
    b.onclick = function () { var r = L.videoIds(t.value); scored(o, r); if (r.ok && r.copyText) copy(r.copyText, 'الروابط الرسمية اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('350) موزّع أسطر الصوت نورة/عائشة بالزمن (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق السكريبت — سطر لكل جملة منطوقة'; t.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'وزّع الأسطر'); var o = out(s);
    b.onclick = function () { var r = L.voiceBudget(t.value); scored(o, r); if (r.ok) copy(r.copyText, 'توزيع الأسطر اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('351) فحص الفيض الأفقي على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الفيض دلوقتي'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('body *');
      for (var i = 0; i < els.length && samples.length < 400; i++) {
        var e = els[i];
        var r = e.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        samples.push({ w: r.width, tag: e.tagName ? e.tagName.toLowerCase() : '', text: (e.textContent || '').trim() });
      }
      scored(o, L.overflowAudit(samples, window.innerWidth || 390));
    };
    s.appendChild(b);
  });

  tool('352) مدقق اكتمال وصف النشر (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق وصف النشر كامل — سطر الذكاء الاصطناعي وسؤال التعليق والهاشتاجات'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'افحص الوصف'); var o = out(s);
    b.onclick = function () { scored(o, L.descCheck(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('353) مدقق التواريخ وأيام الأسبوع (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل تاريخ — مثال:\n2026-12-17 الخميس\n18/12/2026 الجمعة'; t.style.minHeight = '65px';
    var b = el('button', 'ta22btn primary', 'دقق التواريخ'); var o = out(s);
    b.onclick = function () { scored(o, L.dateCheck(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta75drawerSec')) return;
    var sec = el('div'); sec.id = 'ta75drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 347–353');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta75drawerSec')) clearInterval(iv); }, 500);
})();
