// ta-pro38-v1 — hourly 2026-12-16: items 196-202
// 196 beat-density checker (words per 10s window), 197 first-3-seconds hook
// simulator, 198 character-name variant detector, 199 publish-package
// completeness scorer, 200 paste-length guard, 201 offline outbox viewer,
// 202 number-to-Arabic-words converter for voice lines.
(function () {
  'use strict';
  var L = {};

  function wordsOf(s) { return String(s || '').trim().split(/\s+/).filter(Boolean); }
  function linesOf(s) { return String(s || '').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function normDigits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  var WPS = 2.4;

  // 196) Beat density: bucket the script into 10-second windows at 2.4wps.
  // A healthy Short keeps every full window between 12 and 30 words:
  // above = breathless, below = dead air the viewer swipes away from.
  L.beatDensity = function (script) {
    var lines = linesOf(script);
    if (!lines.length) return { ok: false, score: 0, notes: ['مفيش سكريبت'] };
    var totalWords = 0, windows = [], t = 0;
    // A line belongs to the 10s window in which it STARTS — long breathless
    // lines pile words into one window, choppy short lines starve theirs.
    lines.forEach(function (ln) {
      var w = wordsOf(ln).length; totalWords += w;
      var idx = Math.floor(t / 10);
      while (windows.length <= idx) windows.push(0);
      windows[idx] += w;
      t += w / WPS;
    });
    var totalSec = totalWords / WPS;
    var flags = [], score = 10;
    windows.forEach(function (ww, i) {
      var last = i === windows.length - 1;
      if (ww > 30) { flags.push('النافذة ' + (i + 1) + ' (' + (i * 10) + '–' + ((i + 1) * 10) + 'ث): ' + ww + ' كلمة — مزدحمة، خفف'); score -= 2; }
      else if (ww < 12 && !last) { flags.push('النافذة ' + (i + 1) + ' (' + (i * 10) + '–' + ((i + 1) * 10) + 'ث): ' + ww + ' كلمة بس — هوا ميت، زوّد حدث'); score -= 2; }
    });
    if (totalSec < 45 || totalSec > 62) { flags.push('المدة الكلية ~' + totalSec.toFixed(0) + 'ث — برّه نطاق الشورت 45–62'); score -= 2; }
    if (!flags.length) flags.push('الكثافة متوازنة في كل النوافذ ✓');
    return { ok: true, score: Math.max(0, score), windows: windows, totalWords: totalWords, totalSec: Math.round(totalSec * 10) / 10, notes: flags };
  };

  // 197) First-3-seconds hook simulator: at 2.4wps the viewer hears ~7
  // words before deciding. Those 7 must carry an incident verb and an
  // open curiosity; the whole first line should stay tight.
  var INCIDENT = ['باع', 'سرق', 'وقع', 'مات', 'اختفى', 'هرب', 'كسر', 'فتح', 'لقى', 'لقي', 'ضاع', 'صرخ', 'بكى', 'جري', 'جريت', 'خد', 'أخد', 'رمي', 'رمى', 'ساب', 'رجع', 'دخل', 'طلع', 'شاف', 'سمع', 'اكتشف', 'خطف', 'ضرب', 'حرق', 'غرق', 'اتقفل', 'اتفتح', 'بان', 'ظهر'];
  L.hook3s = function (firstLine) {
    var w = wordsOf(firstLine);
    if (!w.length) return { ok: false, score: 0, notes: ['مفيش سطر أول'] };
    var first7 = w.slice(0, 7).join(' ');
    var score = 0, notes = [];
    var hasVerb = INCIDENT.some(function (v) { return first7.indexOf(v) >= 0; });
    if (hasVerb) { score += 4; notes.push('فعل حدث في أول 7 كلمات ✓'); } else notes.push('مفيش فعل حدث في أول 3 ثواني — ابدأ بالحادثة نفسها');
    var curiosity = /ليه|إزاي|ازاي|مين|إيه|ايه|؟|\?|بس|لكن|فجأة|محدش|ولا حد/.test(first7);
    if (curiosity) { score += 3; notes.push('فضول مفتوح في أول 3 ثواني ✓'); } else notes.push('مفيش خطاف فضول بدري — سؤال أو «فجأة/بس»');
    if (w.length <= 12) { score += 2; notes.push('السطر الأول قصير (' + w.length + ' كلمة) ✓'); }
    else if (w.length <= 18) { score += 1; notes.push('السطر الأول ' + w.length + ' كلمة — قصّره شوية'); }
    else notes.push('السطر الأول طويل (' + w.length + ' كلمة) — الحادثة بتتأخر');
    var hasNumber = /\d/.test(normDigits(firstLine));
    if (hasNumber) { score += 1; notes.push('فيه رقم ملموس بيشد ✓'); }
    return { ok: true, score: Math.min(10, score), first7: first7, words: w.length, notes: notes };
  };

  // 198) Character-name variant detector: script words that look like a
  // misspelling/variant of a canonical character name (edit distance 1-2,
  // same first letter) — catches سامي/سامى/سلمى-style continuity breaks.
  function lev(a, b) {
    var m = a.length, n = b.length, d = [];
    for (var i = 0; i <= m; i++) d[i] = [i];
    for (var j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    return d[m][n];
  }
  L.nameVariants = function (namesCsv, script) {
    var names = String(namesCsv || '').split(/[،,;\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!names.length) return { ok: false, variants: [], notes: ['اكتب أسماء الشخصيات الأول'] };
    var canon = {}; names.forEach(function (nm) { canon[nm] = true; });
    var counts = {};
    wordsOf(script).forEach(function (raw) {
      var w = raw.replace(/[«»"''،.!؟?:؛()]/g, '');
      if (w.length < 3 || canon[w]) return;
      names.forEach(function (nm) {
        if (w[0] === nm[0] && Math.abs(w.length - nm.length) <= 2) {
          var dist = lev(w, nm);
          if (dist >= 1 && dist <= 2) counts[w + '→' + nm] = (counts[w + '→' + nm] || 0) + 1;
        }
      });
    });
    var variants = Object.keys(counts).map(function (k) {
      var p = k.split('→'); return { found: p[0], canonical: p[1], count: counts[k] };
    }).sort(function (a, b) { return b.count - a.count; });
    return { ok: true, variants: variants, notes: variants.length ? variants.map(function (v) { return '«' + v.found + '» ×' + v.count + ' — قصدك «' + v.canonical + '»؟'; }) : ['مفيش صيغ بديلة مشبوهة ✓'] };
  };

  // 199) Publish-package completeness: presence + platform limits for the
  // five package parts (quality is item 88's job; this catches omissions).
  L.packageCompleteness = function (p) {
    p = p || {};
    var score = 0, notes = [];
    var title = String(p.title || '').trim(), desc = String(p.desc || '').trim(), pinned = String(p.pinned || '').trim(), disclosure = String(p.disclosure || '').trim();
    var tags = String(p.tags || '').split(/[\s،,]+/).filter(function (t) { return t.replace(/^#/, '').length > 1; });
    if (title) { score += 2; notes.push('العنوان موجود (' + title.length + ' حرف) ✓'); if (title.length > 100) { score -= 1; notes.push('العنوان أطول من 100 حرف — يوتيوب هيقصه'); } }
    else notes.push('العنوان ناقص ✗');
    if (desc) { score += 2; notes.push('الوصف موجود ✓'); if (!/[؟?]/.test(desc)) { score -= 1; notes.push('الوصف من غير سؤال تعليق'); } }
    else notes.push('الوصف ناقص ✗');
    if (pinned && /[؟?]/.test(pinned)) { score += 2; notes.push('التعليق المثبت سؤال ✓'); }
    else if (pinned) { score += 1; notes.push('التعليق المثبت موجود بس مش سؤال'); }
    else notes.push('التعليق المثبت ناقص ✗');
    if (tags.length >= 3 && tags.length <= 15) { score += 2; notes.push('الهاشتاجات ' + tags.length + ' في النطاق ✓'); }
    else if (tags.length) { score += 1; notes.push('الهاشتاجات ' + tags.length + ' — المثالي 3–15'); }
    else notes.push('الهاشتاجات ناقصة ✗');
    if (/ذكاء اصطناعي|AI|اصطناعي/i.test(disclosure)) { score += 2; notes.push('إفصاح الذكاء الاصطناعي موجود ✓'); }
    else notes.push('إفصاح الذكاء الاصطناعي ناقص ✗ (بوابة صلبة)');
    return { ok: true, score: Math.max(0, Math.min(10, score)), tags: tags.length, notes: notes };
  };

  // 200) Paste-length guard verdict: big pastes risk provider token
  // errors; over 3500 chars should go through the chunk splitter (172).
  L.pasteVerdict = function (len) {
    len = Math.max(0, +len || 0);
    var chunks = Math.max(1, Math.ceil(len / 3500));
    return {
      ok: true, len: len, chunks: chunks, estTokens: Math.round(len / 3.5),
      warn: len > 3500,
      msg: len > 3500 ? 'النص الملصوق ' + len + ' حرف (~' + Math.round(len / 3.5) + ' توكن) — قسّمه ' + chunks + ' أجزاء بمقسّم النصوص (172) قبل الإرسال عشان ما يقعش خطأ توكن' : 'الطول آمن (' + len + ' حرف)'
    };
  };

  // 201) Offline outbox summary: parses the zx_chatq queue (item 96)
  // into a manageable list; malformed data reports honestly.
  L.queueSummary = function (raw) {
    if (!raw) return { ok: true, count: 0, items: [], notes: ['الطابور فاضي ✓'] };
    var arr;
    try { arr = JSON.parse(raw); } catch (e) { return { ok: false, count: 0, items: [], notes: ['بيانات الطابور تالفة — امسحها من أداة التخزين (149)'] }; }
    if (!Array.isArray(arr)) return { ok: false, count: 0, items: [], notes: ['شكل الطابور مش قائمة — امسحه من أداة التخزين (149)'] };
    var items = arr.map(function (it, i) {
      var txt = String((it && (it.text || it.msg || it.content)) || it || '');
      return { n: i + 1, preview: txt.slice(0, 60), chars: txt.length };
    });
    return { ok: true, count: items.length, items: items, notes: items.length ? [items.length + ' رسالة مستنية الاتصال'] : ['الطابور فاضي ✓'] };
  };

  // 202) Number-to-Arabic-words: TTS voices stumble on digits; spell
  // numbers out in voice lines (0–99999, Arabic-Indic digits accepted).
  var ONES = ['صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
  var TEENS = ['عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  var TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  var HUND = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
  function under1000(n) {
    var parts = [], h = Math.floor(n / 100), r = n % 100;
    if (h) parts.push(HUND[h]);
    if (r) {
      if (r < 10) parts.push(ONES[r]);
      else if (r < 20) parts.push(TEENS[r - 10]);
      else { var u = r % 10, t = Math.floor(r / 10); parts.push(u ? ONES[u] + ' و' + TENS[t] : TENS[t]); }
    }
    return parts.join(' و');
  }
  L.numWord = function (n) {
    n = Math.floor(Math.abs(+n || 0));
    if (n === 0) return ONES[0];
    if (n < 1000) return under1000(n);
    var th = Math.floor(n / 1000), r = n % 1000, thTxt;
    if (th === 1) thTxt = 'ألف';
    else if (th === 2) thTxt = 'ألفان';
    else if (th <= 10) thTxt = ONES[th] + ' آلاف';
    else thTxt = under1000(th) + ' ألف';
    return r ? thTxt + ' و' + under1000(r) : thTxt;
  };
  L.spellNumbers = function (text) {
    var count = 0;
    var out = normDigits(text).replace(/\d[\d,]*(?:\.\d+)?/g, function (m) {
      var clean = m.replace(/,/g, '');
      var num = parseFloat(clean);
      if (!isFinite(num) || num > 99999) return m;
      count++;
      if (clean.indexOf('.') >= 0) {
        var p = clean.split('.');
        return L.numWord(+p[0]) + ' فاصلة ' + p[1].split('').map(function (d) { return ONES[+d]; }).join(' ');
      }
      return L.numWord(num);
    });
    return { ok: true, text: out, count: count };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta38panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🎬 أدوات 196–202'); h.style.flex = '1';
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

  tool('196) كثافة الإيقاع (كل 10 ثواني)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق السكريبت (سطر لكل جملة)'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'قيس الكثافة'); var o = out(s);
    b.onclick = function () {
      var r = L.beatDensity(t.value);
      o.textContent = r.ok ? ('[' + r.score + '/10] ' + r.totalWords + ' كلمة ≈ ' + r.totalSec + 'ث | نوافذ: ' + r.windows.join('، ') + '\n' + r.notes.map(function (n) { return '• ' + n; }).join('\n')) : 'الصق سكريبت الأول.';
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('197) محاكاة أول 3 ثواني', function (s) {
    var t = el('input'); t.placeholder = 'السطر الأول من السكريبت';
    var b = el('button', 'ta22btn primary', 'حاكي'); var o = out(s);
    b.onclick = function () {
      var r = L.hook3s(t.value);
      o.textContent = r.ok ? ('[' + r.score + '/10] أول 7 كلمات: «' + r.first7 + '»\n' + r.notes.map(function (n) { return '• ' + n; }).join('\n')) : 'اكتب السطر الأول.';
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('198) كاشف صيغ أسماء الشخصيات', function (s) {
    var nm = el('input'); nm.placeholder = 'أسماء الشخصيات (بفاصلة): سامي، عم رزق';
    var t = el('textarea'); t.placeholder = 'الصق السكريبت'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'دقّق الأسماء'); var o = out(s);
    b.onclick = function () {
      var r = L.nameVariants(nm.value, t.value);
      o.textContent = r.notes.map(function (n) { return '• ' + n; }).join('\n');
    };
    s.appendChild(nm); s.appendChild(t); s.appendChild(b);
  });

  tool('199) اكتمال حزمة النشر', function (s) {
    var ti = el('input'); ti.placeholder = 'العنوان';
    var de = el('textarea'); de.placeholder = 'الوصف'; de.style.minHeight = '60px';
    var pi = el('input'); pi.placeholder = 'التعليق المثبت';
    var tg = el('input'); tg.placeholder = 'الهاشتاجات';
    var di = el('input'); di.placeholder = 'سطر إفصاح الذكاء الاصطناعي';
    var b = el('button', 'ta22btn primary', 'قيس الاكتمال'); var o = out(s);
    b.onclick = function () {
      var r = L.packageCompleteness({ title: ti.value, desc: de.value, pinned: pi.value, tags: tg.value, disclosure: di.value });
      o.textContent = '[' + r.score + '/10]\n' + r.notes.map(function (n) { return '• ' + n; }).join('\n');
    };
    s.appendChild(ti); s.appendChild(de); s.appendChild(pi); s.appendChild(tg); s.appendChild(di); s.appendChild(b);
  });

  tool('201) طابور الرسايل الأوفلاين', function (s) {
    var b = el('button', 'ta22btn primary', 'اعرض الطابور'); var o = out(s);
    var clr = el('button', 'ta22btn', 'امسح الطابور');
    b.onclick = function () {
      var raw = null; try { raw = localStorage.getItem('zx_chatq'); } catch (e) {}
      var r = L.queueSummary(raw);
      o.textContent = r.notes.join('\n') + (r.items.length ? '\n' + r.items.map(function (it) { return it.n + ') [' + it.chars + ' حرف] ' + it.preview; }).join('\n') : '');
    };
    clr.onclick = function () {
      try { localStorage.removeItem('zx_chatq'); } catch (e) {}
      o.textContent = 'الطابور اتمسح ✓';
      if (window.__taToast) window.__taToast('الطابور اتمسح ✓');
    };
    s.appendChild(b); s.appendChild(clr);
  });

  tool('202) الأرقام كلمات لأسطر الصوت', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق أسطر الصوت اللي فيها أرقام'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'حوّل وانسخ'); var o = out(s);
    b.onclick = function () {
      var r = L.spellNumbers(t.value);
      o.textContent = r.text + '\n— اتحوّل ' + r.count + ' رقم';
      if (r.count) copy(r.text, 'اتنسخت الأسطر بالكلمات ✓');
    };
    s.appendChild(t); s.appendChild(b);
  });

  // 200) Paste guard: warn (once per paste) when a huge paste lands in
  // the composer, pointing at the chunk splitter instead of failing later.
  function armPasteGuard() {
    var input = document.getElementById('input');
    if (!input || input.dataset.ta38paste) return;
    input.dataset.ta38paste = '1';
    input.addEventListener('paste', function (e) {
      var txt = (e.clipboardData && e.clipboardData.getData('text')) || '';
      var v = L.pasteVerdict(txt.length);
      if (v.warn && window.__taToast) window.__taToast('⚠️ ' + v.msg);
    });
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta38drawerSec')) return;
    var sec = el('div'); sec.id = 'ta38drawerSec';
    sec.appendChild(el('strong', null, '🎬 أدوات 196–202'));
    var b = el('button', 'ta22btn', '🎬 كثافة إيقاع + أول 3 ثواني + اكتمال نشر');
    b.onclick = function () { wrap.classList.add('open'); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); armPasteGuard(); setTimeout(armPasteGuard, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta38 = L;
})();
