// ta-pro43-v1 — hourly 2026-12-16: items 210-217
// 210 wire ta-pro42 panda top-center (Teva 05:25; shipped in index/sw),
// 211 thumbnail contrast+size checker, 212 TTS ambiguity scanner,
// 213 search-query intent classifier, 214 long-text share splitter,
// 215 compact-mode double-tap toggle, 216 visibility-return prefetch
// throttle, 217 Shorts safe-zone checker.
(function () {
  'use strict';
  var L = {};

  // 211) Thumbnail text checker: WCAG contrast ratio between text and
  // background hex colors, word budget (2-4), and the font size in px
  // that fits a 1080-wide cover at the longest word length.
  function lum(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    if (!m) return null;
    var n = parseInt(m[1], 16);
    function ch(c) { c = c / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    return 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
  }
  L.thumbContrast = function (text, fg, bg) {
    var words = String(text || '').trim().split(/\s+/).filter(Boolean);
    var lf = lum(fg), lb = lum(bg);
    if (!words.length) return { ok: false, notes: ['اكتب نص الغلاف الأول'] };
    if (lf === null || lb === null) return { ok: false, notes: ['الألوان لازم تكون بصيغة #RRGGBB (مثال: #FFFFFF و #14142C)'] };
    var ratio = (Math.max(lf, lb) + 0.05) / (Math.min(lf, lb) + 0.05);
    var longest = Math.max.apply(null, words.map(function (w) { return w.length; }));
    var fontPx = Math.max(40, Math.min(220, Math.floor(900 / Math.max(4, longest))));
    var notes = [], score = 10;
    if (ratio >= 7) notes.push('تباين ممتاز ' + ratio.toFixed(1) + ':1 — يتشاف من بعيد ✓');
    else if (ratio >= 4.5) { score -= 1; notes.push('تباين كويس ' + ratio.toFixed(1) + ':1 — مقبول على الموبايل'); }
    else if (ratio >= 3) { score -= 3; notes.push('تباين ضعيف ' + ratio.toFixed(1) + ':1 — النص هيضيع على شاشات صغيرة'); }
    else { score -= 5; notes.push('تباين خطر ' + ratio.toFixed(1) + ':1 — غيّر لون النص أو الخلفية'); }
    if (words.length >= 2 && words.length <= 4) notes.push(words.length + ' كلمات — في المنطقة الآمنة (2–4) ✓');
    else { score -= 2; notes.push(words.length + ' كلمات — الغلاف الأقوى 2–4 كلمات بس'); }
    notes.push('حجم خط مقترح على عرض 1080: حوالي ' + fontPx + 'px لأطول كلمة (' + longest + ' حرف)');
    if (longest > 12) { score -= 1; notes.push('أطول كلمة طويلة — اختصرها أو اكسرها سطرين'); }
    return { ok: true, score: Math.max(0, score), ratio: Math.round(ratio * 10) / 10, fontPx: fontPx, words: words.length, notes: notes };
  };

  // 212) TTS ambiguity scanner: noura misreads unvocalized homographs.
  // Flags risky tokens, suggests pause marks and a split into safe lines.
  var AMBIG = ['من', 'ما', 'ان', 'أن', 'إن', 'على', 'الى', 'إلى', 'عن', 'عند', 'بعد', 'قبل', 'كل', 'اي', 'أي', 'ده', 'دا', 'كده', 'مش', 'بس', 'عشان', 'علشان', 'لما', 'لو', 'ولا', 'او', 'أو'];
  L.ttsAmbiguity = function (text) {
    var lines = String(text || '').split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!lines.length) return { ok: false, notes: ['الصق سطور الصوت الأول'] };
    var hits = [], longLines = 0, totalWords = 0;
    lines.forEach(function (ln, i) {
      var ws = ln.split(/\s+/).filter(Boolean);
      totalWords += ws.length;
      if (ln.length > 90) longLines++;
      ws.forEach(function (w) {
        var clean = w.replace(/[ً-ٰٟ.,،!?؟:؛"«»()]/g, '');
        if (AMBIG.indexOf(clean) >= 0) hits.push({ line: i + 1, word: clean });
      });
    });
    var density = totalWords ? Math.round(hits.length / totalWords * 100) : 0;
    var notes = [];
    notes.push(hits.length + ' كلمة ملتبسة محتملة من ' + totalWords + ' كلمة (' + density + '٪)');
    if (hits.length) notes.push('أماكن الخطر: ' + hits.slice(0, 8).map(function (h) { return 'سطر ' + h.line + ' «' + h.word + '»'; }).join('، '));
    if (density > 12) notes.push('الكثافة عالية — شكّل الكلمات دي أو بدّلها بمرادف أوضح قبل التوليد');
    else if (density > 5) notes.push('كثافة متوسطة — اسمع أول سطرين قبل توليد الكل');
    else notes.push('كثافة منخفضة — آمن نسبيًا للتوليد ✓');
    if (longLines) notes.push(longLines + ' سطر أطول من 90 حرف — اقسمه عند فاصلة أو نقطة');
    var score = Math.max(0, 10 - Math.floor(density / 4) - longLines);
    return { ok: true, score: score, hits: hits.length, density: density, longLines: longLines, notes: notes };
  };

  // 213) Query intent classifier: informational / navigational /
  // transactional / comparative, with the source types that fit.
  L.queryIntent = function (q) {
    var s = String(q || '').trim();
    if (!s) return { ok: false, notes: ['اكتب الاستعلام الأول'] };
    var low = s.toLowerCase();
    var rules = [
      { intent: 'مقارنة واختيار', re: /(افضل|أفضل|احسن|أحسن|مقارن|vs|ضد|الفرق|ايهما|أيهما|best|compare)/, sources: 'مراجعات ومقارنات موثقة + صفحات رسمية للمواصفات' },
      { intent: 'تنفيذي/شراء', re: /(اشتري|شراء|سعر|ثمن|بكام|حجز|احجز|تحميل|نزّل|اشترك|buy|price|download|book)/, sources: 'المتجر أو الموقع الرسمي نفسه — أي مصدر تاني وسيط' },
      { intent: 'وصول مباشر', re: /(تسجيل دخول|دخول|الموقع الرسمي|رابط|login|sign in|official site)/, sources: 'الموقع الرسمي بس — احذر روابط التصيّد المتشابهة' },
      { intent: 'معلوماتي', re: /(ازاي|إزاي|كيف|ليه|لماذا|ايه|إيه|ما هو|متى|امتى|خطوات|طريقة|how|why|what|when)/, sources: 'مصادر رسمية/تعليمية + تحقق برقمين من مصدرين' }
    ];
    for (var i = 0; i < rules.length; i++) {
      if (rules[i].re.test(low)) {
        return { ok: true, intent: rules[i].intent, sources: rules[i].sources, notes: ['نية البحث: ' + rules[i].intent, 'أنسب مصادر: ' + rules[i].sources] };
      }
    }
    return { ok: true, intent: 'عام/استكشافي', sources: 'ابدأ بنتائج متنوعة النطاقات ثم ضيّق الاستعلام', notes: ['نية البحث: عام/استكشافي', 'أنسب مصادر: نتائج متنوعة النطاقات ثم تضييق الاستعلام'] };
  };

  // 214) Long-text share splitter: chunks at sentence boundaries for
  // pasting into chats that truncate; numbered (1/N) when >1 chunk.
  L.shareChunks = function (text, max) {
    var limit = Math.max(200, Math.min(2000, Number(max) || 900));
    var s = String(text || '').trim();
    if (!s) return { ok: false, chunks: [], notes: ['الصق النص الأول'] };
    var sentences = s.match(/[^.!؟?…\n]+[.!؟?…]?\s*/g) || [s];
    var chunks = [], cur = '';
    function push() { if (cur.trim()) chunks.push(cur.trim()); cur = ''; }
    sentences.forEach(function (sen) {
      var piece = sen.trim();
      if (!piece) return;
      while (piece.length > limit) {
        var cut = piece.lastIndexOf(' ', limit);
        if (cut < limit * 0.5) cut = limit;
        if (cur) push();
        chunks.push(piece.slice(0, cut).trim());
        piece = piece.slice(cut).trim();
      }
      if ((cur + ' ' + piece).trim().length > limit) push();
      cur = cur ? cur + ' ' + piece : piece;
    });
    push();
    var numbered = chunks.length > 1
      ? chunks.map(function (c, i) { return '(' + (i + 1) + '/' + chunks.length + ')\n' + c; })
      : chunks;
    return { ok: true, chunks: numbered, count: chunks.length, notes: [chunks.length + ' جزء بحد أقصى ' + limit + ' حرف — انسخهم بالترتيب'] };
  };

  // 215) Compact mode: pure toggle decision (persisted by caller).
  L.compactNext = function (current) { return !current; };
  L.compactCss = function (on) {
    return on
      ? '#chat{gap:6px!important;padding:8px 6px!important}.msg{padding:8px 11px!important;font-size:14px!important;line-height:1.55!important;border-radius:14px!important}'
      : '';
  };

  // 216) Prefetch throttle: only refetch version when the tab returns
  // visible and at least 60s passed since the last check.
  L.shouldPrefetch = function (lastTs, nowTs, hidden) {
    if (hidden) return false;
    if (!lastTs) return true;
    return (nowTs - lastTs) >= 60000;
  };

  // 217) Shorts safe-zone checker: YouTube overlays title/description
  // on the bottom ~20%, action rail on the right ~14%, top ~8% under
  // the status area. Text block given by top% + height%.
  L.safeZone = function (topPct, heightPct, side) {
    var top = Number(topPct), h = Number(heightPct);
    if (!isFinite(top) || !isFinite(h) || h <= 0) return { ok: false, notes: ['ادخل موضع النص من فوق٪ وارتفاعه٪'] };
    var bottom = top + h, notes = [], score = 10;
    if (top < 8) { score -= 2; notes.push('النص داخل منطقة الشريط العلوي (أول 8٪) — انزله لتحت'); }
    if (bottom > 80) { score -= 4; notes.push('النص بيوصل لـ ' + Math.round(bottom) + '٪ — هيتغطى بعنوان يوتيوب والوصف (آخر 20٪)'); }
    else if (bottom > 72) { score -= 1; notes.push('قريب من منطقة العنوان — سيب هامش أمان أكبر'); }
    else notes.push('النص فوق منطقة العنوان والوصف ✓');
    if (side === 'right') { score -= 2; notes.push('الناحية اليمين فيها أزرار الإعجاب والتعليق (حوالي 14٪) — وسّط النص أو حرّكه شمال'); }
    else if (side === 'left') notes.push('الناحية الشمال آمنة من شريط الأزرار ✓');
    else notes.push('النص في المنتصف — آمن من الشريطين ✓');
    if (h > 30) { score -= 1; notes.push('كتلة النص كبيرة (' + Math.round(h) + '٪ من الشاشة) — قسّمها أو صغّر الخط'); }
    return { ok: true, score: Math.max(0, score), bottom: Math.round(bottom), notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta43panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 210–217'); h.style.flex = '1';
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

  tool('211) فاحص تباين وحجم نص الغلاف', function (s) {
    var t = el('input'); t.placeholder = 'نص الغلاف (2–4 كلمات)';
    var fg = el('input'); fg.placeholder = 'لون النص #FFFFFF'; fg.value = '#FFFFFF';
    var bg = el('input'); bg.placeholder = 'لون الخلفية #14142C'; bg.value = '#14142C';
    var b = el('button', 'ta22btn primary', 'قيس التباين'); var o = out(s);
    b.onclick = function () {
      var r = L.thumbContrast(t.value, fg.value, bg.value);
      o.textContent = r.ok ? ('[' + r.score + '/10] تباين ' + r.ratio + ':1 — خط حوالي ' + r.fontPx + 'px\n' + notesText(r)) : notesText(r);
    };
    s.appendChild(t); s.appendChild(fg); s.appendChild(bg); s.appendChild(b);
  });

  tool('212) ماسح كلمات الالتباس للصوت', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق سطور الصوت (سطر لكل جملة)'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'امسح الالتباس'); var o = out(s);
    b.onclick = function () {
      var r = L.ttsAmbiguity(t.value);
      o.textContent = r.ok ? ('[' + r.score + '/10]\n' + notesText(r)) : notesText(r);
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('213) مصنّف نية البحث', function (s) {
    var t = el('input'); t.placeholder = 'استعلام البحث';
    var b = el('button', 'ta22btn primary', 'صنّف النية'); var o = out(s);
    b.onclick = function () { o.textContent = notesText(L.queryIntent(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('214) مقسّم النصوص الطويلة للمشاركة', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص الطويل'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'قسّم وانسخ'); var o = out(s);
    b.onclick = function () {
      var r = L.shareChunks(t.value, 900);
      if (!r.ok) { o.textContent = notesText(r); return; }
      o.textContent = r.chunks.join('\n\n———\n\n');
      copy(r.chunks.join('\n\n'), 'اتنسخت الأجزاء ✓');
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('217) فاحص منطقة الأمان في الشورت', function (s) {
    var top = el('input'); top.placeholder = 'موضع النص من فوق ٪ (مثال: 55)'; top.inputMode = 'numeric';
    var hh = el('input'); hh.placeholder = 'ارتفاع كتلة النص ٪ (مثال: 12)'; hh.inputMode = 'numeric';
    var side = el('select');
    [['center', 'في المنتصف'], ['left', 'شمال'], ['right', 'يمين']].forEach(function (p) {
      var op = el('option', null, p[1]); op.value = p[0]; side.appendChild(op);
    });
    var b = el('button', 'ta22btn primary', 'قيس الأمان'); var o = out(s);
    b.onclick = function () {
      var r = L.safeZone(top.value, hh.value, side.value);
      o.textContent = r.ok ? ('[' + r.score + '/10]\n' + notesText(r)) : notesText(r);
    };
    s.appendChild(top); s.appendChild(hh); s.appendChild(side); s.appendChild(b);
  });

  // 215) Compact mode: double-tap on chat background toggles density.
  var compactStyle = el('style'); compactStyle.id = 'ta43compact'; document.head.appendChild(compactStyle);
  function applyCompact(on) {
    compactStyle.textContent = L.compactCss(on);
    try { localStorage.setItem('zx_compact', on ? '1' : '0'); } catch (e) {}
  }
  function armCompact() {
    if (window.__ta43compact) return; window.__ta43compact = 1;
    var on = false;
    try { on = localStorage.getItem('zx_compact') === '1'; } catch (e) {}
    applyCompact(on);
    var chat = document.getElementById('chat');
    if (!chat) return;
    var lastTap = 0;
    chat.addEventListener('click', function (e) {
      if (e.target !== chat) return;
      var now = Date.now();
      if (now - lastTap < 350) {
        on = L.compactNext(on); applyCompact(on);
        if (window.__taToast) window.__taToast(on ? 'الوضع المضغوط اشتغل ✓' : 'الوضع المضغوط اتقفل');
        lastTap = 0;
      } else lastTap = now;
    });
  }

  // 216) On tab return, quietly refetch version.json (throttled) so
  // the update banner appears without a manual reload.
  function armPrefetch() {
    if (window.__ta43prefetch) return; window.__ta43prefetch = 1;
    var last = 0;
    document.addEventListener('visibilitychange', function () {
      if (!L.shouldPrefetch(last, Date.now(), document.hidden)) return;
      last = Date.now();
      fetch('/version.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
        var m = document.querySelector('meta[name="app-version"]');
        var running = m ? m.content : '';
        if (d && d.version && running && d.version !== running) {
          var bar = document.getElementById('updBar');
          if (bar) bar.style.display = 'block';
        }
      }).catch(function () {});
    });
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta43drawerSec')) return;
    var sec = el('div'); sec.id = 'ta43drawerSec';
    sec.appendChild(el('strong', null, '🛠️ أدوات 210–217'));
    var b = el('button', 'ta22btn', '🛠️ تباين غلاف + التباس صوت + نية بحث + منطقة أمان');
    b.onclick = function () { wrap.classList.add('open'); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); armCompact(); armPrefetch(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta43 = L;
})();
