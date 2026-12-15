// ta-pro26-v1 — hourly 2026-12-16: items 175-181
// 175 answer grounding checker (numbers vs source text), 176 daily engine
// credit planner (Flow/Agnes/Colab), 177 reading-list digest, 178 edge-swipe
// drawer gestures, 179 Arabic readability estimator, 180 loop-bridge
// generator, 181 long-press message menu (copy/star/save).
(function () {
  'use strict';
  var L = {};

  function normDigits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function numsOf(s) {
    var m = normDigits(s).replace(/,/g, '').match(/\d+(?:\.\d+)?/g);
    return m ? m.map(function (x) { return String(parseFloat(x)); }) : [];
  }
  function wordsOf(s) { return String(s || '').trim().split(/\s+/).filter(Boolean); }
  function sentsOf(s) { return String(s || '').split(/[.!؟?\n]+/).map(function (x) { return x.trim(); }).filter(Boolean); }

  // 175) Grounding: every numeric claim in the answer must appear in source.
  L.grounding = function (answer, source) {
    var src = {}; numsOf(source).forEach(function (n) { src[n] = 1; });
    var claims = [], supported = 0;
    sentsOf(answer).forEach(function (s) {
      var ns = numsOf(s); if (!ns.length) return;
      var bad = ns.filter(function (n) { return !src[n]; });
      if (bad.length) claims.push({ sentence: s, missing: bad }); else supported++;
    });
    var total = supported + claims.length;
    return { total: total, supported: supported, pct: total ? Math.round(supported / total * 100) : 100, unsupported: claims };
  };

  // 176) Engine credit plan for a day: Flow 10/clip, Agnes ~133/shot,
  // Colab free when quota lives; stills are free image generation.
  L.creditPlan = function (o) {
    o = o || {};
    var motion = Math.max(0, +o.motionShots || 0), stills = Math.max(0, +o.stillShots || 0);
    var flowCr = o.flowCredits == null ? 50 : +o.flowCredits;
    var agnesCr = o.agnesCredits == null ? 600 : +o.agnesCredits;
    var colab = !!o.colab;
    var flowClips = Math.min(motion, Math.floor(flowCr / 10));
    var rest = motion - flowClips;
    var colabClips = colab ? rest : 0; rest -= colabClips;
    var agnesClips = Math.min(rest, Math.floor(agnesCr / 133));
    rest -= agnesClips;
    return {
      flowClips: flowClips, flowSpend: flowClips * 10, flowLeft: flowCr - flowClips * 10,
      colabClips: colabClips, agnesClips: agnesClips, agnesSpend: agnesClips * 133,
      deferred: rest, stills: stills, fitsToday: rest === 0,
      verdict: rest === 0 ? 'الخطة تكفي النهاردة' : 'فيه ' + rest + ' لقطة حركة هتتأجل لبكرة أو محتاجة محرك تاني'
    };
  };

  // 177) Reading-list digest grouped by domain.
  L.readingDigest = function (list) {
    var by = {}, order = [];
    (list || []).forEach(function (x) {
      var d = 'أخرى'; try { d = new URL(x.url).hostname.replace(/^www\./, ''); } catch (e) {}
      if (!by[d]) { by[d] = []; order.push(d); }
      by[d].push(x);
    });
    var lines = ['📚 ملخص قائمة القراءة — ' + (list || []).length + ' رابط'];
    order.forEach(function (d) {
      lines.push('', '— ' + d + ' (' + by[d].length + ')');
      by[d].forEach(function (x) { lines.push('• ' + (x.title || x.url) + (x.note ? ' — ' + x.note : '') + '\n  ' + x.url); });
    });
    return { domains: order.length, text: lines.join('\n') };
  };

  // 178) Edge swipe: from the right edge (drawer side in RTL) opens,
  // a clear leftward-to-right swipe while open closes. Vertical = ignore.
  L.swipeAction = function (dx, dy, startX, width, isOpen) {
    if (Math.abs(dy) > 60) return '';
    if (!isOpen && startX > width - 28 && dx < -60) return 'open';
    if (isOpen && dx > 60) return 'close';
    return '';
  };

  // 179) Arabic readability: sentence length + long-word share.
  L.readability = function (text) {
    var ss = sentsOf(text), ws = wordsOf(text);
    if (!ws.length) return { ok: false };
    var avg = ws.length / Math.max(1, ss.length);
    var longW = ws.filter(function (w) { return w.replace(/[^\u0600-\u06FFA-Za-z]/g, '').length > 7; }).length;
    var longPct = Math.round(longW / ws.length * 100);
    var level = (avg <= 7 && longPct <= 10) ? 'بسيط — يناسب الأطفال' : (avg <= 14 && longPct <= 22) ? 'متوسط — جمهور عام' : 'تقيل — قسّم الجمل';
    return { ok: true, words: ws.length, sentences: ss.length, avgWords: Math.round(avg * 10) / 10, longPct: longPct, level: level, kidsOk: avg <= 7 && longPct <= 10 };
  };

  // 180) Loop bridges: closing lines that echo the opening line's key words.
  L.loopBridges = function (first, last) {
    var fw = wordsOf(first).filter(function (w) { return w.length > 2; });
    var key = fw.slice(0, 3).join(' ');
    var lw = wordsOf(last);
    var tail = lw.slice(-3).join(' ');
    var bridges = [
      'ومن هنا بدأت الحكاية من الأول… ' + key,
      'بس اللي محدش يعرفه إن ' + (tail || key) + ' كان مجرد البداية',
      'ارجع لأول ثانية وهتفهم ليه ' + key
    ];
    return bridges.map(function (b) {
      var bw = wordsOf(b), shared = bw.filter(function (w) { return fw.indexOf(w) >= 0; }).length;
      return { text: b, score: Math.min(10, 4 + shared * 2 + (/\?|؟|\.\.\.|…/.test(b) ? 1 : 0)) };
    }).sort(function (a, b) { return b.score - a.score; });
  };

  // 181) Long-press menu actions for a message.
  L.longPressActions = function (text) {
    var t = String(text || '').trim();
    return { ok: !!t, actions: ['copy', 'star', 'save'], preview: t.slice(0, 120) };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function copy(txt) { if (navigator.clipboard) navigator.clipboard.writeText(txt); }
  function load(key) { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { return []; } }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta26panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🧪 أدوات 175–181'); h.style.flex = '1';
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

  tool('175) مدقّق تأصيل الأرقام في الرد', function (s) {
    var a = el('textarea'); a.placeholder = 'الصق الرد اللي فيه أرقام'; a.style.minHeight = '80px';
    var src = el('textarea'); src.placeholder = 'الصق نص المصدر (الصفحة/الأرقام الأصلية)'; src.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'دقّق'); var o = out(s);
    b.onclick = function () {
      var r = L.grounding(a.value, src.value);
      o.textContent = r.total ? ('مدعوم ' + r.supported + '/' + r.total + ' (' + r.pct + '%)' + (r.unsupported.length ? '\nغير مدعوم:\n' + r.unsupported.map(function (u) { return '• ' + u.sentence + ' ← أرقام ناقصة: ' + u.missing.join(', '); }).join('\n') : '\n✓ كل الأرقام موجودة في المصدر')) : 'مفيش أرقام في الرد.';
    };
    s.appendChild(a); s.appendChild(src); s.appendChild(b);
  });

  tool('176) مخطط كريديت المحركات لليوم', function (s) {
    var m = el('input'); m.type = 'number'; m.placeholder = 'لقطات حركة مطلوبة';
    var st = el('input'); st.type = 'number'; st.placeholder = 'لقطات صور ثابتة';
    var lab = el('label', 'ta22row'); var cb = el('input'); cb.type = 'checkbox'; cb.style.width = 'auto';
    lab.appendChild(cb); lab.appendChild(el('span', null, 'Colab متاح النهاردة (كوتا شغالة)'));
    var b = el('button', 'ta22btn primary', 'خطّط'); var o = out(s);
    b.onclick = function () {
      var r = L.creditPlan({ motionShots: m.value, stillShots: st.value, colab: cb.checked });
      o.textContent = 'Flow: ' + r.flowClips + ' لقطة (' + r.flowSpend + ' كريديت، يفضل ' + r.flowLeft + ')\nColab: ' + r.colabClips + ' لقطة\nAgnes: ' + r.agnesClips + ' لقطة (~' + r.agnesSpend + ' كريديت)\nصور ثابتة: ' + r.stills + ' (توليد الصور مجاني)\n' + (r.fitsToday ? '✓ ' : '⚠️ ') + r.verdict;
    };
    s.appendChild(m); s.appendChild(st); s.appendChild(lab); s.appendChild(b);
  });

  tool('177) ملخص قائمة القراءة حسب النطاق', function (s) {
    var b = el('button', 'ta22btn primary', 'اعمل الملخص وانسخه'); var o = out(s);
    b.onclick = function () {
      var list = load('zx_readlist');
      if (!list.length) { o.textContent = 'قائمة القراءة فاضية — ضيف روابط من أداة قائمة القراءة.'; return; }
      var r = L.readingDigest(list); o.textContent = r.text; copy(r.text);
    };
    s.appendChild(b);
  });

  tool('179) مقياس سهولة القراءة بالعربي', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'قيّم'); var o = out(s);
    b.onclick = function () {
      var r = L.readability(t.value);
      o.textContent = r.ok ? ('كلمات: ' + r.words + ' | جمل: ' + r.sentences + ' | متوسط الجملة: ' + r.avgWords + ' كلمة | كلمات طويلة: ' + r.longPct + '%\nالمستوى: ' + r.level + (r.kidsOk ? '\n✓ يناسب أطفال 3–6' : '')) : 'النص فاضي.';
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('180) مولّد جسور اللووب (نهاية ترجع للبداية)', function (s) {
    var f = el('input'); f.placeholder = 'أول سطر في الفيديو';
    var l = el('input'); l.placeholder = 'آخر سطر قبل الجسر';
    var b = el('button', 'ta22btn primary', 'ولّد'); var o = out(s);
    b.onclick = function () {
      var r = L.loopBridges(f.value, l.value);
      o.textContent = r.map(function (x, i) { return (i + 1) + ') [' + x.score + '/10] ' + x.text; }).join('\n');
      if (r[0]) copy(r[0].text);
    };
    s.appendChild(f); s.appendChild(l); s.appendChild(b);
  });

  // 178) Edge-swipe drawer gestures.
  var tsX = 0, tsY = 0;
  document.addEventListener('touchstart', function (e) { var t = e.touches[0]; tsX = t.clientX; tsY = t.clientY; }, { passive: true });
  document.addEventListener('touchend', function (e) {
    var t = e.changedTouches[0], drawer = document.getElementById('taDrawer');
    if (!drawer) return;
    var open = drawer.classList.contains('open');
    var act = L.swipeAction(t.clientX - tsX, t.clientY - tsY, tsX, window.innerWidth, open);
    if (act === 'open') drawer.classList.add('open');
    if (act === 'close') drawer.classList.remove('open');
  }, { passive: true });

  // 181) Long-press a bot message: copy / star / save menu.
  var lpTimer = null;
  function showMenu(msg) {
    var old = document.getElementById('ta26menu'); if (old) old.remove();
    var text = msg.textContent.replace(/[⭐📋]/g, '').trim();
    var m = el('div'); m.id = 'ta26menu';
    m.style.cssText = 'position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:70;background:var(--panel,#12182b);border:1px solid var(--line,#2a3352);border-radius:14px;padding:10px;display:flex;gap:8px;box-shadow:0 10px 30px rgba(0,0,0,.5)';
    [['📋 انسخ', function () { copy(text); }], ['⭐ نجّم', function () {
      var a = load('zx_stars'); if (!a.some(function (x) { return x.text === text; })) { a.unshift({ text: text }); save('zx_stars', a.slice(0, 20)); }
    }], ['💾 احفظ', function () {
      var a = load('zx_saved'); if (!a.some(function (x) { return x.text === text; })) { a.unshift({ text: text, at: Date.now() }); save('zx_saved', a.slice(0, 20)); }
    }], ['✕', function () {}]].forEach(function (p) {
      var b = el('button', 'ta22btn', p[0]); b.onclick = function () { p[1](); m.remove(); }; m.appendChild(b);
    });
    document.body.appendChild(m);
    setTimeout(function () { if (m.parentNode) m.remove(); }, 6000);
    if (navigator.vibrate) navigator.vibrate(20);
  }
  document.addEventListener('pointerdown', function (e) {
    var msg = e.target.closest && e.target.closest('.msg.bot'); if (!msg) return;
    lpTimer = setTimeout(function () { showMenu(msg); }, 550);
  });
  ['pointerup', 'pointercancel', 'pointermove'].forEach(function (ev) {
    document.addEventListener(ev, function () { if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; } }, { passive: true });
  });

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta26drawerSec')) return;
    var sec = el('div'); sec.id = 'ta26drawerSec';
    sec.appendChild(el('strong', null, '🧪 أدوات 175–181'));
    var b = el('button', 'ta22btn', '🧪 تأصيل أرقام + كريديت + لووب + قراءة');
    b.onclick = function () { wrap.classList.add('open'); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta26 = L;
})();
