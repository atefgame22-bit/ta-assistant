// ta-pro54-v1 — hourly 2026-12-16: items 277-283
// 277 twist-position checker (production: the twist must land at 50-75%),
// 278 dialogue/narration ratio (production: voices vs flat narration),
// 279 emoji density checker (quality: packaging without decoration spam),
// 280 drawer tool search (interface speed: filter 50+ drawer tools by word),
// 281 connection jitter meter (speed: 5 live pings, median + jitter verdict),
// 282 Franco/Arabizi -> Arabic converter (mobile/quality: 3arabi -> عربي),
// 283 subtitle line balancer (production: even burned-subtitle lines <=42).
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

  // 277) A story Short lives or dies by where its twist lands: burned in
  // the first third it kills curiosity; after 85% there is no time for
  // it to land. Find the first strong twist marker and grade its spot.
  var TWIST = ['فجاه', 'اتضح', 'المفاجاه', 'مفاجاه', 'اكتشف', 'اكتشفت', 'اكتشفوا', 'انقلب', 'انقلبت', 'الصدمه', 'صدمه', 'الحقيقه ان', 'طلع ان', 'سر خطير', 'سر كبير', 'لكن فجاه', 'المفاجاه كانت'];
  L.twistPosition = function (script) {
    var w = words(script);
    if (w.length < 30) return { ok: false, notes: ['الصق السكريبت كامل (30 كلمة+) عشان أحدد موضع اللفة'] };
    var joined = ' ' + w.join(' ') + ' ';
    var firstAt = -1, firstMark = '', count = 0;
    TWIST.forEach(function (mk) {
      var idx = joined.indexOf(' ' + mk + ' ');
      if (idx === -1) return;
      count++;
      var wordIdx = joined.slice(0, idx).trim().split(' ').filter(Boolean).length;
      if (firstAt === -1 || wordIdx < firstAt) { firstAt = wordIdx; firstMark = mk; }
    });
    var totalSec = w.length / 2.4;
    if (firstAt === -1) {
      var atSec = Math.round(totalSec * 0.6);
      return { ok: true, score: 3, found: false, markers: 0, notes: [
        'ما لقيتش علامة لفة واضحة (فجأة/اتضح/اكتشف/المفاجأة...) في السكريبت',
        'حط اللفة حوالين الثانية ' + atSec + ' من ' + Math.round(totalSec) + ' (60% من النص) عشان تقلب حكم المشاهد',
        'لو اللفة موجودة بصياغة تانية، اكتبها بعلامة صريحة عشان تتقاس'
      ] };
    }
    var pct = Math.round((firstAt / w.length) * 100);
    var atSec2 = Math.round(firstAt / 2.4);
    var afterSec = Math.round(totalSec - atSec2);
    var score, verdict;
    if (pct >= 50 && pct <= 75) { score = 10; verdict = 'موضع مثالي — اللفة بتيجي بعد ما المشاهد اتعلّق ولسه في وقت تهبط ✓'; }
    else if (pct >= 40 && pct < 50) { score = 7; verdict = 'بدري شوية — قرّبها من 60% عشان الفضول يعيش أطول'; }
    else if (pct > 75 && pct <= 85) { score = 7; verdict = 'متأخرة شوية — قدّمها حبة عشان النهاية تتنفس'; }
    else if (pct < 40) { score = 5; verdict = '⚠️ اللفة محروقة بدري — المشاهد عرف السر قبل ما يتعلّق'; }
    else { score = 5; verdict = '⚠️ اللفة متأخرة جدًا — مش هيبقى في وقت تقلب الحكم قبل ما الفيديو يخلص'; }
    if (afterSec < 8 && score > 5) { score = 5; verdict += ' (وبعدها ' + afterSec + ' ثواني بس — أقل من 8 ثواني هبوط)'; }
    return { ok: true, score: score, found: true, marker: firstMark, markers: count, positionPct: pct, atSecond: atSec2, afterSeconds: afterSec, totalSeconds: Math.round(totalSec), notes: [
      'أول لفة («' + firstMark + '») عند ' + pct + '% من النص — الثانية ' + atSec2 + ' من ' + Math.round(totalSec),
      verdict,
      'بعد اللفة ' + afterSec + ' ثانية للهبوط والسؤال الختامي' + (count > 1 ? ' — وعلامات لفة تانية: ' + count : '')
    ] };
  };

  // 278) Stories need voices: too much dialogue turns a Short into a
  // radio play, zero dialogue reads flat. Measure the dialogue share.
  var SPEECH = /(قال|قالت|رد|صرخ|صرخت|همس|همست|نادي|نادى|سأل|سال|جاوب|جاوبت|عيط|ضحك وقال)/;
  L.dialogueRatio = function (script) {
    var ls = lines(script);
    var all = words(script);
    if (all.length < 30) return { ok: false, notes: ['الصق السكريبت (30 كلمة+) — هقيس نسبة الحوار للسرد'] };
    var dLines = 0, dWords = 0;
    ls.forEach(function (ln) {
      var isD = ln.indexOf('«') !== -1 || /^[-—–]/.test(ln) || SPEECH.test(normAr(ln));
      if (isD) { dLines++; dWords += words(ln).length; }
    });
    var pct = Math.round((dWords / all.length) * 100);
    var score, verdict;
    if (pct >= 10 && pct <= 50) { score = 10; verdict = 'توازن سليم — أصوات حاضرة والسرد شايل القصة ✓'; }
    else if (pct > 50 && pct <= 65) { score = 7; verdict = 'الحوار غالب شوية — خفف سطرين كلام وحطهم سرد بصري'; }
    else if (pct > 65) { score = 4; verdict = '⚠️ مسرحية إذاعية — أكتر من 65% كلام، القصة محتاجة سرد وحركة'; }
    else if (pct > 0) { score = 6; verdict = 'الحوار رفيع — زوّد جملة أو اتنين بصوت الشخصيات عشان المشاهد يحس بيهم'; }
    else { score = 3; verdict = '⚠️ صفر حوار — النص كله سرد، مفيش صوت شخصية واحدة'; }
    return { ok: true, score: score, dialoguePct: pct, dialogueLines: dLines, totalLines: ls.length, notes: [
      'الحوار ' + pct + '% من الكلمات (' + dLines + ' سطر حوار من ' + ls.length + ' سطر)',
      verdict
    ] };
  };

  // 279) Emoji help a title once; repeated they read as spam and burn
  // characters the hook needs. Count, density, repeats, per surface.
  L.emojiDensity = function (text, kind) {
    var t = String(text || '');
    if (t.trim().length < 5) return { ok: false, notes: ['الصق العنوان أو الوصف (5 حروف+)'] };
    var stripped = t.replace(/‍[\u{1F000}-\u{1FAFF}]/gu, '').replace(/[\u{1F3FB}-\u{1F3FF}️]/gu, '');
    var found = stripped.match(/[\u{1F000}-\u{1FAFF}☀-➿⬀-⯿]/gu) || [];
    var n = found.length;
    var per100 = Math.round((n / Math.max(1, t.length)) * 1000) / 10;
    var counts = {};
    found.forEach(function (e) { counts[e] = (counts[e] || 0) + 1; });
    var repeated = Object.keys(counts).filter(function (e) { return counts[e] >= 3; });
    var limit = kind === 'desc' ? 6 : 2;
    var score = 10, notes = [];
    notes.push('إيموجي: ' + n + ' (' + per100 + ' لكل 100 حرف)');
    if (n === 0) { notes.push('من غير إيموجي خالص — نضيف، وواحد بس في أول العنوان ممكن يشد العين'); score = 9; }
    if (n > limit) { score -= Math.min(6, (n - limit) * 2); notes.push('⚠️ فوق حد ' + (kind === 'desc' ? 'الوصف (6)' : 'العنوان (2)') + ' — الزيادة بتاكل مكان الخطّاف وتبان سبام'); }
    if (per100 > 6 && t.length >= 60) { score -= 2; notes.push('⚠️ الكثافة عالية (' + per100 + '/100 حرف) — النص بيبان مزخرف مش مكتوب'); }
    if (repeated.length) { score -= 2; notes.push('⚠️ تكرار نفس الإيموجي 3+ مرات: ' + repeated.join(' ')); }
    if (score >= 9 && n > 0) notes.push('زخرفة محسوبة ✓');
    score = Math.max(1, Math.min(10, score));
    return { ok: true, score: score, emoji: n, per100: per100, repeated: repeated, notes: notes };
  };

  // 280) The drawer now holds 50+ tools; finding one by scrolling is
  // the slowest part of using Ziko. Pure filter: normalized Arabic
  // substring match, multi-word queries need every word present.
  L.drawerFilter = function (query, texts) {
    var list = Array.isArray(texts) ? texts : [];
    var q = normAr(query);
    if (!q) return { ok: true, matched: list.map(function (_, i) { return i; }), count: list.length, total: list.length, notes: ['كل الأدوات ظاهرة (' + list.length + ')'] };
    var qw = q.split(' ').filter(Boolean);
    var matched = [];
    list.forEach(function (txt, i) {
      var n = normAr(txt);
      var allIn = qw.every(function (w) { return n.indexOf(w) !== -1; });
      if (allIn) matched.push(i);
    });
    return { ok: true, matched: matched, count: matched.length, total: list.length, notes: [matched.length ? 'لقينا ' + matched.length + ' أداة من ' + list.length + ' مطابقة لـ«' + String(query).trim() + '»' : 'مفيش أداة مطابقة — جرّب كلمة أقصر'] };
  };

  // 281) Streaming quality is median latency AND jitter: a fast but
  // jumpy connection stalls mid-reply. Grade 5 live ping samples.
  L.jitterMeter = function (samples) {
    var arr = Array.isArray(samples) ? samples : [];
    var valid = arr.filter(function (x) { return typeof x === 'number' && isFinite(x) && x >= 0; });
    var fails = arr.length - valid.length;
    if (valid.length < 3) return { ok: false, notes: ['محتاج 3 قياسات ناجحة على الأقل — الاتصال بيقطع (' + fails + ' فشل من ' + arr.length + ')'] };
    var sorted = valid.slice().sort(function (a, b) { return a - b; });
    var median = sorted[Math.floor(sorted.length / 2)];
    var p95 = sorted[Math.min(sorted.length - 1, Math.floor(0.95 * sorted.length))];
    var diffs = [];
    for (var i = 1; i < valid.length; i++) diffs.push(Math.abs(valid[i] - valid[i - 1]));
    diffs.sort(function (a, b) { return a - b; });
    var jitter = diffs.length ? diffs[Math.floor(diffs.length / 2)] : 0;
    var score = 10;
    if (median > 1500) score -= 5; else if (median > 800) score -= 3; else if (median > 400) score -= 1;
    if (jitter > 300) score -= 4; else if (jitter > 150) score -= 2; else if (jitter > 80) score -= 1;
    score -= fails * 2;
    score = Math.max(1, Math.min(10, score));
    var verdict = score >= 9 ? 'اتصال ممتاز للبث — الردود هتوصل ناعمة ✓'
      : score >= 7 ? 'اتصال كويس — وقفات صغيرة ممكنة في الردود الطويلة'
      : score >= 4 ? '⚠️ اتصال متذبذب — توقع وقفات وسط الرد، فعّل الوضع الخفيف لو استمر'
      : '⚠️ اتصال ضعيف — البث هيقطع، جرّب شبكة تانية قبل الشغل الطويل';
    return { ok: true, score: score, median: Math.round(median), p95: Math.round(p95), jitter: Math.round(jitter), fails: fails, notes: [
      'وسيط الزمن: ' + Math.round(median) + 'ms — أبطأ قياس قريب من القمة: ' + Math.round(p95) + 'ms',
      'التذبذب (jitter): ' + Math.round(jitter) + 'ms' + (fails ? ' — فشل ' + fails + ' قياس' : ''),
      verdict
    ] };
  };

  // 282) Teva sometimes gets Franco (Arabizi) text — 3arabi, 7abibi.
  // Letter-map it back to Arabic so it can be read, searched, narrated.
  var FR_DIGRAPH = [['3\'', 'غ'], ['7\'', 'خ'], ['sh', 'ش'], ['kh', 'خ'], ['gh', 'غ'], ['th', 'ث'], ['dh', 'ذ'], ['ch', 'تش']];
  var FR_MAP = { '2': 'ء', '3': 'ع', '5': 'خ', '6': 'ط', '7': 'ح', '8': 'غ', '9': 'ق',
    a: 'ا', b: 'ب', c: 'س', d: 'د', e: 'ي', f: 'ف', g: 'ج', h: 'ه', i: 'ي', j: 'ج', k: 'ك', l: 'ل', m: 'م', n: 'ن', o: 'و', p: 'ب', q: 'ق', r: 'ر', s: 'س', t: 'ت', u: 'و', v: 'ف', w: 'و', x: 'كس', y: 'ي', z: 'ز',
    S: 'ص', D: 'ض', T: 'ط', H: 'ح', Z: 'ظ', G: 'ج', K: 'ك' };
  L.francoToArabic = function (text) {
    var t = String(text || '');
    if (t.trim().length < 3) return { ok: false, notes: ['الصق نص فرانكو (3 حروف+) — مثال: ana 7abibi'] };
    var arabicChars = (t.match(/[؀-ۿ]/g) || []).length;
    var latinChars = (t.match(/[A-Za-z0-9]/g) || []).length;
    if (arabicChars > latinChars) return { ok: false, notes: ['النص ده عربي أصلًا — المحوّل ده للفرانكو (حروف لاتينية وأرقام زي 3 و7)'] };
    var out = t, digraphs = 0;
    FR_DIGRAPH.forEach(function (pair) {
      var re = new RegExp(pair[0].replace(/'/g, "'"), 'gi');
      out = out.replace(re, function () { digraphs++; return pair[1]; });
    });
    var letters = 0, digitsConverted = 0, leftover = {};
    out = out.replace(/[A-Za-z0-9]/g, function (ch) {
      var m = FR_MAP[ch] || FR_MAP[ch.toLowerCase()];
      if (m) { if (/[0-9]/.test(ch)) digitsConverted++; else letters++; return m; }
      leftover[ch] = true; return ch;
    });
    var left = Object.keys(leftover);
    var score = left.length ? 7 : 10;
    var notes = ['اتحوّل ' + letters + ' حرف و' + digitsConverted + ' رقم فرانكو' + (digraphs ? ' و' + digraphs + ' تركيبة (sh/kh/...)' : '')];
    if (left.length) notes.push('حروف ما اتعرفتش: ' + left.join(' '));
    notes.push('تحويل حرفي مساعد — راجع الكلمات قبل النشر، الفرانكو ملوش إملاء ثابت');
    return { ok: true, score: score, converted: out, letters: letters, digitsConverted: digitsConverted, digraphs: digraphs, notes: notes };
  };

  // 283) Burned subtitles read best as even lines: a 42-char line over
  // a 10-char line looks broken. Balance each cue to near-equal widths.
  function packLines(ws, cap) {
    var out = [], cur = '';
    ws.forEach(function (w) {
      if (!cur) { cur = w; return; }
      if ((cur + ' ' + w).length <= cap) cur += ' ' + w;
      else { out.push(cur); cur = w; }
    });
    if (cur) out.push(cur);
    return out;
  }
  function ragged(ls) {
    if (ls.length < 2) return 0;
    var avg = ls.reduce(function (a, l) { return a + l.length; }, 0) / ls.length;
    return ls.reduce(function (a, l) { return a + Math.abs(l.length - avg); }, 0);
  }
  L.subtitleBalancer = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق سطور الترجمة — هظبطها سطور متوازنة ≤42 حرف'] };
    var outLines = [], before = 0, after = 0, longWords = 0;
    ls.forEach(function (ln) {
      var ws = ln.split(/\s+/).filter(Boolean);
      ws.forEach(function (w) { if (w.length > 42) longWords++; });
      if (ln.length <= 42) { outLines.push(ln); return; }
      var naive = packLines(ws, 42);
      var n = naive.length;
      var target = Math.max(10, Math.ceil(ln.length / n));
      var balanced = packLines(ws, Math.min(42, target));
      // If balancing to target produced more lines than naive, keep naive.
      if (balanced.length > n) balanced = naive;
      before += ragged(naive); after += ragged(balanced);
      balanced.forEach(function (b) { outLines.push(b); });
    });
    var maxLen = outLines.reduce(function (a, l) { return Math.max(a, l.length); }, 0);
    var improvement = before > 0 ? Math.round(((before - after) / before) * 100) : 0;
    var score = maxLen <= 42 ? (improvement >= 30 ? 10 : improvement >= 10 ? 9 : 8) : 5;
    var notes = [
      'الناتج ' + outLines.length + ' سطر — أطول سطر ' + maxLen + ' حرف (الحد 42)',
      before > 0 ? 'التوازن اتحسّن ' + improvement + '% عن التقطيع العادي' : 'السطور أصلًا قصيرة ومتوازنة ✓'
    ];
    if (longWords) notes.push('⚠️ ' + longWords + ' كلمة أطول من 42 حرف لوحدها — راجعها، ما ينفعش تتقسم');
    return { ok: true, score: score, lines: outLines, maxLen: maxLen, improvement: improvement, balancedText: outLines.join('\n'), notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta54panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 277–283'); h.style.flex = '1';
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

  tool('277) موضع اللفة في السكريبت', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق السكريبت — هحدد اللفة جت عند كام % من النص'; t.style.minHeight = '100px';
    var b = el('button', 'ta22btn primary', 'حدد موضع اللفة'); var o = out(s);
    b.onclick = function () { scored(o, L.twistPosition(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('278) نسبة الحوار للسرد', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق السكريبت — هقيس كام % منه كلام شخصيات'; t.style.minHeight = '100px';
    var b = el('button', 'ta22btn primary', 'قس نسبة الحوار'); var o = out(s);
    b.onclick = function () { scored(o, L.dialogueRatio(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('279) كثافة الإيموجي', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق العنوان أو الوصف — هعدّ الإيموجي والتكرار'; t.style.minHeight = '70px';
    var kind = el('input'); kind.placeholder = 'اكتب «وصف» لو ده وصف (الحد 6) — سيبها فاضية للعنوان (الحد 2)';
    var b = el('button', 'ta22btn primary', 'افحص الإيموجي'); var o = out(s);
    b.onclick = function () { scored(o, L.emojiDensity(t.value, /وصف/.test(kind.value) ? 'desc' : 'title')); };
    s.appendChild(t); s.appendChild(kind); s.appendChild(b);
  });

  tool('280) بحث أدوات الدرج', function (s) {
    s.appendChild(el('div', null, 'في خانة بحث جديدة أعلى درج الأدوات 🧰 — اكتب كلمة (زي «ترجمة» أو «صوت») والدرج هيفلتر الأدوات فورًا. جرّبها هنا كمان:'));
    var t = el('input'); t.placeholder = 'كلمة البحث — مثال: ترجمة';
    var b = el('button', 'ta22btn primary', 'دوّر في الأدوات'); var o = out(s);
    b.onclick = function () {
      var drawer = document.getElementById('taDrawer');
      var btns = drawer ? Array.prototype.slice.call(drawer.querySelectorAll('button')) : [];
      var texts = btns.map(function (bb) { return bb.textContent || ''; });
      var r = L.drawerFilter(t.value, texts);
      o.textContent = notesText(r) + (r.ok && r.matched.length ? '\n' + r.matched.slice(0, 8).map(function (i) { return '• ' + texts[i].trim().slice(0, 60); }).join('\n') : '');
      applyDrawerFilter(t.value);
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('281) مقياس تذبذب الاتصال (قياس حي)', function (s) {
    s.appendChild(el('div', null, 'هيقيس 5 مرات زمن الوصول للسيرفر ويحسب الوسيط والتذبذب — الحكم على نعومة البث.'));
    var b = el('button', 'ta22btn primary', 'قس الاتصال'); var o = out(s);
    b.onclick = function () {
      o.textContent = 'بقيس...';
      var samples = [];
      function step(i) {
        if (i >= 5) { scored(o, L.jitterMeter(samples)); return; }
        var t0 = performance.now();
        fetch('/version.json?ping=' + Date.now() + '-' + i, { cache: 'no-store' })
          .then(function () { samples.push(performance.now() - t0); step(i + 1); })
          .catch(function () { samples.push(null); step(i + 1); });
      }
      step(0);
    };
    s.appendChild(b);
  });

  tool('282) فرانكو → عربي', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص فرانكو — مثال: ana 7abibi w 3ayez akallemak'; t.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'حوّل لعربي'); var o = out(s);
    b.onclick = function () {
      var r = L.francoToArabic(t.value); scored(o, r);
      if (r.ok) { o.textContent += '\n\n' + r.converted; copy(r.converted, 'النص العربي اتنسخ ✓'); }
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('283) موازنة سطور الترجمة المحروقة', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق سطور الترجمة — هرجعها سطور متوازنة ≤42 حرف'; t.style.minHeight = '100px';
    var b = el('button', 'ta22btn primary', 'وازن السطور'); var o = out(s);
    b.onclick = function () {
      var r = L.subtitleBalancer(t.value); scored(o, r);
      if (r.ok) { o.textContent += '\n\n' + r.balancedText; copy(r.balancedText, 'السطور المتوازنة اتنسخت ✓'); }
    };
    s.appendChild(t); s.appendChild(b);
  });

  // 280 DOM: search box pinned at the top of the tools drawer.
  function applyDrawerFilter(q) {
    var drawer = document.getElementById('taDrawer');
    if (!drawer) return;
    var btns = Array.prototype.slice.call(drawer.querySelectorAll('button')).filter(function (bb) { return !bb.closest || !bb.closest('#ta54drawerSearchWrap'); });
    var texts = btns.map(function (bb) { return bb.textContent || ''; });
    var r = L.drawerFilter(q, texts);
    var keep = {};
    r.matched.forEach(function (i) { keep[i] = true; });
    btns.forEach(function (bb, i) { bb.style.display = keep[i] ? '' : 'none'; });
    var secs = drawer.querySelectorAll(':scope > div');
    Array.prototype.forEach.call(secs, function (sec) {
      if (sec.id === 'ta54drawerSearchWrap') return;
      var vis = Array.prototype.some.call(sec.querySelectorAll('button'), function (bb) { return bb.style.display !== 'none'; });
      sec.style.display = vis ? '' : 'none';
    });
    var cnt = document.getElementById('ta54drawerCount');
    if (cnt) cnt.textContent = normAr(q) ? ('ظاهرة ' + r.count + ' من ' + r.total + ' أداة') : '';
  }
  function installDrawerSearch() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta54drawerSearchWrap')) return;
    var wrapEl = el('div'); wrapEl.id = 'ta54drawerSearchWrap';
    wrapEl.style.cssText = 'padding:10px 4px 4px';
    var inp = el('input'); inp.id = 'ta54drawerSearch';
    inp.placeholder = '🔎 دوّر في الأدوات... (ترجمة / صوت / عنوان)';
    inp.style.cssText = 'width:100%;padding:11px 12px;border-radius:12px;border:1px solid var(--line,#2a3352);background:var(--panel2,#17172a);color:var(--txt,#f2f2fa);font-size:16px';
    var cnt = el('div'); cnt.id = 'ta54drawerCount';
    cnt.style.cssText = 'font-size:12px;color:var(--mut,#9a9ab8);margin-top:4px;min-height:16px';
    inp.addEventListener('input', function () { applyDrawerFilter(inp.value); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { inp.value = ''; applyDrawerFilter(''); }
      e.stopPropagation();
    });
    wrapEl.appendChild(inp); wrapEl.appendChild(cnt);
    drawer.insertBefore(wrapEl, drawer.firstChild);
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer) return;
    installDrawerSearch();
    if (document.getElementById('ta54drawerSec')) return;
    var sec = el('div'); sec.id = 'ta54drawerSec';
    sec.appendChild(el('strong', null, '🛠️ أدوات 277–283'));
    var b = el('button', 'ta22btn', '🛠️ موضع لفة + نسبة حوار + إيموجي + بحث درج + تذبذب اتصال + فرانكو + موازنة ترجمة');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta54 = L;
})();
