// ta-pro34-v1 — hourly 2026-12-16: items 189-195
// 189 search-result freshness checker, 190 pasted-results domain diversity,
// 191 query refiner (dialect variants + exclusions + time filter),
// 192 multi-link read-queue planner, 193 chat image lazy-load enforcer,
// 194 two-text number contradiction spotter, 195 unified copy toast.
(function () {
  'use strict';
  var L = {};

  function wordsOf(s) { return String(s || '').trim().split(/\s+/).filter(Boolean); }
  function sentsOf(s) { return String(s || '').split(/[.!؟?\n]+/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function normDigits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function numsOf(s) {
    var m = normDigits(s).replace(/,/g, '').match(/\d+(?:\.\d+)?/g);
    return m ? m.map(function (x) { return String(parseFloat(x)); }) : [];
  }
  function domainOf(u) {
    var m = String(u || '').match(/^https?:\/\/([^\/\s]+)/i);
    return m ? m[1].toLowerCase().replace(/^www\./, '') : '';
  }

  // 189) Freshness of pasted search results: each line may carry a date
  // (YYYY-MM-DD, DD/MM/YYYY, or «قبل X يوم/شهر»). Score by share of dated
  // lines and median age; undated lines are flagged, never assumed fresh.
  L.freshness = function (text, nowMs) {
    var lines = String(text || '').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!lines.length) return { ok: false, score: 0, notes: ['مفيش نتائج ملصوقة'] };
    var now = nowMs || Date.now(), ages = [], undated = 0;
    lines.forEach(function (ln) {
      var s = normDigits(ln), t = null, m;
      if ((m = s.match(/(20\d{2})-(\d{1,2})-(\d{1,2})/))) t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
      else if ((m = s.match(/(\d{1,2})\/(\d{1,2})\/(20\d{2})/))) t = Date.UTC(+m[3], +m[2] - 1, +m[1]);
      else if ((m = s.match(/قبل\s*(\d+)\s*(يوم|أيام|شهر|شهور|سنة|سنين)/))) {
        var n = +m[1], mult = /يوم|أيام/.test(m[2]) ? 1 : /شهر|شهور/.test(m[2]) ? 30 : 365;
        t = now - n * mult * 864e5;
      } else if (/اليوم|أمس|امبارح/.test(s)) t = now - (/اليوم/.test(s) ? 0 : 864e5);
      if (t == null) undated++; else ages.push(Math.max(0, Math.round((now - t) / 864e5)));
    });
    ages.sort(function (a, b) { return a - b; });
    var med = ages.length ? ages[Math.floor(ages.length / 2)] : null;
    var score = 0, notes = [];
    var datedShare = ages.length / lines.length;
    score += Math.round(datedShare * 4);
    notes.push('نتائج مؤرخة: ' + ages.length + ' من ' + lines.length + (undated ? ' — ' + undated + ' من غير تاريخ (ما تعتمدش عليها في معلومة متغيرة)' : ' ✓'));
    if (med != null) {
      if (med <= 30) { score += 4; notes.push('الوسيط العمري ' + med + ' يوم — طازج ✓'); }
      else if (med <= 90) { score += 3; notes.push('الوسيط العمري ' + med + ' يوم — مقبول، راجع المتغيرات'); }
      else if (med <= 365) { score += 1; notes.push('الوسيط العمري ' + med + ' يوم — قديم نسبيًا'); }
      else notes.push('الوسيط العمري ' + med + ' يوم — قديم، دوّر على أحدث');
      var stale = ages.filter(function (a) { return a > 365; }).length;
      if (stale) notes.push(stale + ' نتيجة أقدم من سنة');
      if (ages[0] <= 7) { score += 2; notes.push('فيه نتيجة من آخر أسبوع ✓'); }
    }
    return { ok: true, score: Math.min(10, score), lines: lines.length, dated: ages.length, undated: undated, medianDays: med, newestDays: ages.length ? ages[0] : null, notes: notes };
  };

  // 190) Domain diversity of a pasted result list (URLs or lines with URLs):
  // unique domains, biggest-domain share, official-source presence.
  L.domainDiversity = function (text) {
    var urls = String(text || '').match(/https?:\/\/[^\s"'<>]+/gi) || [];
    if (!urls.length) return { ok: false, score: 0, notes: ['مفيش روابط في النص'] };
    var counts = {};
    urls.forEach(function (u) { var d = domainOf(u); if (d) counts[d] = (counts[d] || 0) + 1; });
    var doms = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    var top = doms[0], topShare = counts[top] / urls.length;
    var official = doms.some(function (d) { return /(^|\.)gov\.|(^|\.)edu\.|\.gov$|\.edu$|\.org$/.test(d); });
    var score = 0, notes = [];
    if (doms.length >= 5) { score += 4; notes.push(doms.length + ' نطاق مختلف — تنوع كويس ✓'); }
    else if (doms.length >= 3) { score += 3; notes.push(doms.length + ' نطاقات — مقبول'); }
    else { score += 1; notes.push('نطاقين أو أقل — المصادر ضيقة، وسّع البحث'); }
    if (topShare <= 0.34) { score += 3; notes.push('أكبر نطاق (' + top + ') حصته ' + Math.round(topShare * 100) + '% ✓'); }
    else notes.push('نطاق ' + top + ' مسيطر بـ' + Math.round(topShare * 100) + '% — النتائج منحازة لمصدر واحد');
    if (official) { score += 3; notes.push('فيه مصدر رسمي/تعليمي ✓'); }
    else notes.push('مفيش مصدر رسمي (.gov/.edu) — ضيف واحد للتحقق');
    return { ok: true, score: Math.min(10, score), urls: urls.length, domains: doms.length, topDomain: top, topShare: Math.round(topShare * 100), official: official, notes: notes };
  };

  // 191) Query refiner: dialect→Fusha variants, exclusion terms, time filter.
  var DIALECT = { 'ازاي': 'كيف', 'إزاي': 'كيف', 'ليه': 'لماذا', 'علشان': 'لأن', 'عشان': 'لأن', 'دلوقتي': 'الآن', 'كده': 'هكذا', 'اوي': 'جدًا', 'أوي': 'جدًا', 'عايز': 'أريد', 'عاوز': 'أريد', 'فين': 'أين', 'امتى': 'متى', 'إمتى': 'متى', 'مين': 'من', 'ايه': 'ما', 'إيه': 'ما', 'بكام': 'كم سعر', 'فلوس': 'مال' };
  L.refineQuery = function (q, exclusions, year) {
    var s = String(q || '').trim(); if (!s) return { ok: false, variants: [] };
    var fusha = s.split(/\s+/).map(function (w) { return DIALECT[w] || w; }).join(' ');
    var excl = wordsOf(exclusions).map(function (w) { return '-' + w; }).join(' ');
    var yr = parseInt(year, 10);
    var variants = [
      { name: 'الأصلية', q: s },
      { name: 'فصحى (للمصادر الرسمية)', q: fusha },
      { name: 'عبارة مضبوطة', q: '"' + fusha.replace(/[؟?]/g, '').trim() + '"' },
      { name: 'رسمي فقط', q: fusha + ' (site:gov.eg OR site:edu OR site:org)' }
    ];
    if (excl) variants.push({ name: 'مع استبعاد', q: fusha + ' ' + excl });
    if (yr >= 2000 && yr <= 2100) variants.push({ name: 'من ' + yr + ' وطالع', q: fusha + ' after:' + yr + '-01-01' });
    variants.push({ name: 'سؤال مباشر', q: /^(كيف|لماذا|ما|متى|أين|من)\b/.test(fusha) ? fusha : 'كيف ' + fusha });
    return { ok: true, variants: variants, fusha: fusha };
  };

  // 192) Read-queue planner for a batch of URLs: dedupe, official sources
  // first, then by domain grouping; estimates a skim budget per link.
  L.readQueue = function (text) {
    var urls = (String(text || '').match(/https?:\/\/[^\s"'<>]+/gi) || []).map(function (u) { return u.replace(/[)\].,،؛]+$/, ''); });
    var seen = {}, uniq = [];
    urls.forEach(function (u) { var k = u.toLowerCase().replace(/\/$/, ''); if (!seen[k]) { seen[k] = 1; uniq.push(u); } });
    if (!uniq.length) return { ok: false, queue: [] };
    function rank(u) { var d = domainOf(u); return /(^|\.)gov\.|(^|\.)edu\.|\.gov$|\.edu$/.test(d) ? 0 : /\.org$/.test(d) ? 1 : 2; }
    var queue = uniq.slice().sort(function (a, b) { return rank(a) - rank(b) || domainOf(a).localeCompare(domainOf(b)); })
      .map(function (u, i) { return { n: i + 1, url: u, domain: domainOf(u), official: rank(u) === 0, skimMin: 2 }; });
    return { ok: true, total: urls.length, unique: uniq.length, dupes: urls.length - uniq.length, queue: queue, totalSkimMin: queue.length * 2 };
  };

  // 193) Image loading policy: lazy+async always; on saveData/2g defer
  // off-screen images until tapped (data-src swap).
  L.imagePolicy = function (conn) {
    var et = conn ? String(conn.effectiveType || '') : '';
    var defer = !!(conn && (conn.saveData || et === 'slow-2g' || et === '2g'));
    return { loading: 'lazy', decoding: 'async', deferOffscreen: defer, reason: defer ? 'اتصال موفّر/بطيء — الصور البعيدة تتأجل لحد ما توصلها' : 'اتصال عادي — تحميل كسول بس' };
  };

  // 194) Contradiction spotter: sentences in two texts that share 2+
  // content words but carry different numbers.
  L.contradictions = function (a, b) {
    function keyWords(s) { return wordsOf(s).filter(function (w) { return w.length > 3 && !/^\d+$/.test(normDigits(w)); }); }
    var sa = sentsOf(a), sb = sentsOf(b), hits = [];
    sa.forEach(function (x) {
      var nx = numsOf(x); if (!nx.length) return;
      var kx = keyWords(x);
      sb.forEach(function (y) {
        var ny = numsOf(y); if (!ny.length) return;
        var shared = kx.filter(function (w) { return y.indexOf(w) >= 0; });
        var sameNums = nx.length === ny.length && nx.every(function (n) { return ny.indexOf(n) >= 0; });
        if (shared.length >= 2 && !sameNums) hits.push({ a: x, b: y, aNums: nx, bNums: ny, shared: shared.slice(0, 4) });
      });
    });
    return { ok: true, count: hits.length, hits: hits.slice(0, 8) };
  };

  // 195) Toast text builder (pure): short confirmation with optional count.
  L.toastText = function (msg, count) {
    var s = String(msg || 'اتنسخ ✓');
    if (count && +count > 1) s += ' (' + count + ')';
    return s.slice(0, 80);
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    toast(L.toastText(label || 'اتنسخ ✓'));
  }
  // 195) Unified toast: one visible confirmation for copy actions.
  var toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = el('div'); toastEl.id = 'ta34toast';
      toastEl.style.cssText = 'position:fixed;left:50%;bottom:170px;transform:translateX(-50%) translateY(8px);z-index:90;background:var(--panel,#12182b);color:var(--txt,#f2f2fa);border:1px solid var(--acc,#7c5cff);border-radius:12px;padding:8px 16px;font-size:13px;opacity:0;transition:opacity .18s,transform .18s;pointer-events:none;box-shadow:0 10px 30px rgba(0,0,0,.5);max-width:88vw;text-align:center';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.style.opacity = '1'; toastEl.style.transform = 'translateX(-50%) translateY(0)';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.style.opacity = '0'; toastEl.style.transform = 'translateX(-50%) translateY(8px)'; }, 1800);
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {}
  }
  window.__taToast = toast;

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta34panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🌐 أدوات 189–195'); h.style.flex = '1';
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

  tool('189) مدقّق حداثة نتائج البحث', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نتائج البحث (سطر لكل نتيجة، بالتاريخ لو موجود)'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'دقّق الحداثة'); var o = out(s);
    b.onclick = function () {
      var r = L.freshness(t.value);
      o.textContent = r.ok ? ('[' + r.score + '/10]\n' + r.notes.map(function (n) { return '• ' + n; }).join('\n')) : 'الصق نتائج الأول.';
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('190) تنوع نطاقات النتائج', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق قائمة الروابط/النتائج'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'قيّم التنوع'); var o = out(s);
    b.onclick = function () {
      var r = L.domainDiversity(t.value);
      o.textContent = r.ok ? ('[' + r.score + '/10] روابط: ' + r.urls + ' | نطاقات: ' + r.domains + '\n' + r.notes.map(function (n) { return '• ' + n; }).join('\n')) : 'مفيش روابط في النص.';
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('191) محسّن استعلامات البحث', function (s) {
    var q = el('input'); q.placeholder = 'استعلامك (بالعامية عادي)';
    var ex = el('input'); ex.placeholder = 'كلمات تستبعدها (اختياري، بمسافة)';
    var yr = el('input'); yr.type = 'number'; yr.placeholder = 'من سنة كام؟ (اختياري)';
    var b = el('button', 'ta22btn primary', 'حسّن'); var o = out(s);
    b.onclick = function () {
      var r = L.refineQuery(q.value, ex.value, yr.value);
      if (!r.ok) { o.textContent = 'اكتب استعلام الأول.'; return; }
      o.textContent = r.variants.map(function (v) { return '• ' + v.name + ': ' + v.q; }).join('\n');
      copy(r.variants[1].q, 'اتنسخت النسخة الفصحى ✓');
    };
    s.appendChild(q); s.appendChild(ex); s.appendChild(yr); s.appendChild(b);
  });

  tool('192) مخطط قائمة قراءة الروابط', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق روابط كتير (واحد في سطر أو وسط نص)'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'خطّط'); var o = out(s);
    b.onclick = function () {
      var r = L.readQueue(t.value);
      if (!r.ok) { o.textContent = 'مفيش روابط صالحة.'; return; }
      var txt = 'قائمة القراءة: ' + r.unique + ' رابط فريد (' + r.dupes + ' مكرر اتشال) — تصفح سريع ~' + r.totalSkimMin + ' دقيقة\n' +
        r.queue.map(function (it) { return it.n + ') ' + (it.official ? '🏛️ ' : '') + it.domain + ' — ' + it.url; }).join('\n');
      o.textContent = txt; copy(txt, 'اتنسخت القائمة ✓');
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('194) كاشف تعارض الأرقام بين نصين', function (s) {
    var a = el('textarea'); a.placeholder = 'النص الأول'; a.style.minHeight = '70px';
    var bIn = el('textarea'); bIn.placeholder = 'النص التاني'; bIn.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'قارن'); var o = out(s);
    b.onclick = function () {
      var r = L.contradictions(a.value, bIn.value);
      o.textContent = r.count ? ('⚠️ ' + r.count + ' تعارض محتمل:\n' + r.hits.map(function (hh) { return '• [' + hh.aNums.join(',') + '] «' + hh.a + '»\n  ↔ [' + hh.bNums.join(',') + '] «' + hh.b + '»'; }).join('\n')) : '✅ مفيش تعارض أرقام واضح بين النصين.';
    };
    s.appendChild(a); s.appendChild(bIn); s.appendChild(b);
  });

  // 193) Lazy-load enforcer: every chat image gets loading=lazy +
  // decoding=async; on slow/save-data connections, far-offscreen images
  // are deferred (src parked in data-src) until scrolled near.
  var policy = L.imagePolicy(navigator.connection || null);
  function fixImg(img) {
    if (img.dataset.ta34) return; img.dataset.ta34 = '1';
    img.loading = policy.loading; img.decoding = policy.decoding;
    if (policy.deferOffscreen && img.src && !img.complete) {
      var r = img.getBoundingClientRect();
      if (r.top > window.innerHeight * 1.5) {
        img.dataset.taSrc = img.src; img.removeAttribute('src');
        var io = new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting) { img.src = img.dataset.taSrc; io.disconnect(); } });
        }, { rootMargin: '200px' });
        io.observe(img);
      }
    }
  }
  function sweepImgs() { document.querySelectorAll('#chat img, .msg img, img').forEach(fixImg); }
  var imgObs = new MutationObserver(function (muts) {
    muts.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) { if (n.tagName === 'IMG') fixImg(n); else if (n.querySelectorAll) n.querySelectorAll('img').forEach(fixImg); } }); });
  });

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta34drawerSec')) return;
    var sec = el('div'); sec.id = 'ta34drawerSec';
    sec.appendChild(el('strong', null, '🌐 أدوات 189–195'));
    var b = el('button', 'ta22btn', '🌐 حداثة بحث + تنوع مصادر + تعارض أرقام');
    b.onclick = function () { wrap.classList.add('open'); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() {
    addButtons(); setTimeout(addButtons, 1500);
    sweepImgs(); imgObs.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta34 = L;
})();
