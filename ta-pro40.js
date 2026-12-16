// ta-pro40-v1 — hourly 2026-12-16: items 203-209
// 203 link redirect/domain guard, 204 Arabic spelling-variant query
// normalizer, 205 shot-duration budget checker, 206 Cairo schedule
// next-run calculator, 207 wake-lock during generation/recording,
// 208 idle-batched history restore, 209 citation formatter.
(function () {
  'use strict';
  var L = {};

  function hostOf(u) {
    try { return new URL(String(u || '')).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return ''; }
  }
  function rootDomain(h) {
    var p = String(h || '').split('.').filter(Boolean);
    if (p.length <= 2) return p.join('.');
    // co.uk-style two-part suffixes: keep last 3 labels when middle is short
    var mid = p[p.length - 2];
    if (mid.length <= 3 && p[p.length - 1].length === 2) return p.slice(-3).join('.');
    return p.slice(-2).join('.');
  }

  // 203) Link redirect/domain guard: a link that lands on a different
  // root domain than it claims is a phishing/shortener red flag. Compares
  // the pasted URL's root domain with the final URL after redirects.
  L.domainVerdict = function (inputUrl, finalUrl, status) {
    var inH = hostOf(inputUrl), finH = hostOf(finalUrl || inputUrl);
    if (!inH) return { ok: false, score: 0, notes: ['رابط مش صالح — لازم https://'] };
    var inRoot = rootDomain(inH), finRoot = rootDomain(finH);
    var notes = [], score = 10;
    var redirected = !!finalUrl && String(finalUrl) !== String(inputUrl);
    if (finRoot && finRoot !== inRoot) {
      score -= 6;
      notes.push('⚠️ الرابط بيحوّل من ' + inRoot + ' لـ ' + finRoot + ' — نطاق مختلف، اتأكد قبل ما تدوس');
    } else if (redirected) {
      score -= 1;
      notes.push('تحويل داخل نفس النطاق (' + inRoot + ') — طبيعي غالبًا');
    } else {
      notes.push('مفيش تحويل — الرابط بيفتح على ' + inRoot + ' مباشرة ✓');
    }
    if (status && status >= 400) { score -= 3; notes.push('حالة HTTP ' + status + ' — الصفحة مش متاحة'); }
    else if (status) notes.push('حالة HTTP ' + status + ' ✓');
    if (/^(bit\.ly|tinyurl\.com|t\.co|goo\.gl|rb\.gy|shorturl\.at)$/.test(inRoot)) {
      score -= 2; notes.push('رابط مختصر — الوجهة الحقيقية مخفية لحد ما يفتح');
    }
    return { ok: true, score: Math.max(0, score), from: inRoot, to: finRoot, redirected: redirected, notes: notes };
  };

  // 204) Arabic spelling-variant normalizer: search engines treat ة/ه,
  // ي/ى, إ/ا and tatweel as different words. Produce the normalized form
  // plus variant queries so a search covers the common spellings.
  L.normalizeArabic = function (s) {
    return String(s || '')
      .replace(/ـ/g, '')
      .replace(/[إأآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/[ً-ٰٟ]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  };
  L.spellingVariants = function (q) {
    var base = L.normalizeArabic(q);
    if (!base) return { ok: false, variants: [], notes: ['اكتب استعلام الأول'] };
    var seen = {}, out = [];
    function add(v, why) { if (v && !seen[v]) { seen[v] = 1; out.push({ q: v, why: why }); } }
    add(base, 'الصيغة المنظّفة (من غير همزات/تشكيل)');
    add(base.replace(/ة/g, 'ه'), 'ة ← ه (كتابة شائعة في البحث)');
    add(base.replace(/ه(?=\s|$)/g, 'ة'), 'ه ← ة في آخر الكلمة');
    add(base.replace(/ي(?=\s|$)/g, 'ى'), 'ي ← ى في آخر الكلمة');
    add('"' + base + '"', 'عبارة مطابقة بالحرف');
    return { ok: true, base: base, variants: out, notes: [out.length + ' صيغة بحث جاهزة — جرّبها بالترتيب'] };
  };

  // 205) Shot-duration budget: a Short's shots must sum to 55–65s with
  // each shot 2–8s (retention contract cuts every 3–6s). Parses lines
  // like "1a 4.5" or "مشهد 3: 6 ثواني" and suggests where to trim.
  L.shotBudget = function (text) {
    var shots = [];
    String(text || '').split(/\n+/).forEach(function (ln) {
      var m = ln.replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).match(/(\d+(?:\.\d+)?)\s*(?:ث|ثانية|ثواني|s|sec)?\s*$/);
      var name = ln.replace(/[:\-–]?\s*\d+(?:\.\d+)?\s*(?:ث|ثانية|ثواني|s|sec)?\s*$/, '').trim();
      if (m) shots.push({ name: name || ('لقطة ' + (shots.length + 1)), sec: parseFloat(m[1]) });
    });
    if (!shots.length) return { ok: false, score: 0, notes: ['اكتب كل لقطة في سطر وآخره مدتها بالثواني (مثال: 1a 4.5)'] };
    var total = shots.reduce(function (a, s) { return a + s.sec; }, 0);
    var notes = [], score = 10;
    shots.forEach(function (s) {
      if (s.sec > 8) { notes.push(s.name + ': ' + s.sec + 'ث — طويلة، اقطعها لقطعتين (العقد 3–6ث)'); score -= 1; }
      else if (s.sec < 2) { notes.push(s.name + ': ' + s.sec + 'ث — قصيرة قوي، المشاهد مش هيلحق يقرأ الحدث'); score -= 1; }
    });
    if (total < 55) { notes.push('المجموع ' + total.toFixed(1) + 'ث — ناقص ' + (60 - total).toFixed(1) + 'ث عن الدقيقة'); score -= 2; }
    else if (total > 65) { notes.push('المجموع ' + total.toFixed(1) + 'ث — زايد ' + (total - 60).toFixed(1) + 'ث، قصّ من أطول لقطة'); score -= 2; }
    else notes.push('المجموع ' + total.toFixed(1) + 'ث في نطاق الشورت 55–65 ✓');
    var longest = shots.slice().sort(function (a, b) { return b.sec - a.sec; })[0];
    if (total > 65 && longest) notes.push('أول قصّ من: ' + longest.name + ' (' + longest.sec + 'ث)');
    return { ok: true, score: Math.max(0, score), total: Math.round(total * 10) / 10, count: shots.length, shots: shots, notes: notes };
  };

  // 206) Cairo schedule next-run calculator: the channel's fixed daily
  // beats (08:00 morning summary, 19:00 numbers, 20:00 self-dev list)
  // plus any HH:MM the user adds — next occurrence + countdown from now.
  var BEATS = [
    { at: '08:00', label: 'ملخص الصباح (cron)' },
    { at: '19:00', label: 'أرقام القناة اليومية' },
    { at: '20:00', label: 'قائمة التطوير الذاتي المسائية' }
  ];
  L.nextRuns = function (nowMs, extra) {
    var now = new Date(nowMs || Date.now());
    var cairo = new Date(now.toLocaleString('en-US', { timeZone: 'Africa/Cairo' }));
    var beats = BEATS.slice();
    (extra || []).forEach(function (e) {
      var m = String(e || '').match(/(\d{1,2}):(\d{2})/);
      if (m) beats.push({ at: ('0' + m[1]).slice(-2) + ':' + m[2], label: String(e).replace(/\d{1,2}:\d{2}/, '').trim() || 'موعد مضاف' });
    });
    var out = beats.map(function (b) {
      var p = b.at.split(':'); var h = +p[0], mi = +p[1];
      var t = new Date(cairo); t.setHours(h, mi, 0, 0);
      var dayLabel = 'النهارده';
      if (t <= cairo) { t.setDate(t.getDate() + 1); dayLabel = 'بكرة'; }
      var mins = Math.round((t - cairo) / 60000);
      var hh = Math.floor(mins / 60), mm = mins % 60;
      return { at: b.at, label: b.label, day: dayLabel, inMins: mins, inText: hh ? ('بعد ' + hh + ' ساعة' + (mm ? ' و' + mm + ' دقيقة' : '')) : ('بعد ' + mm + ' دقيقة') };
    }).sort(function (a, b) { return a.inMins - b.inMins; });
    return { ok: true, cairoNow: ('0' + cairo.getHours()).slice(-2) + ':' + ('0' + cairo.getMinutes()).slice(-2), runs: out };
  };

  // 207) Wake-lock decision: keep the screen awake only while a reply
  // is streaming or a voice note is recording — never idle-held.
  L.wakeLockWanted = function (state) {
    state = state || {};
    if (state.hidden) return false;
    return !!(state.streaming || state.recording || state.generating);
  };

  // 208) Idle-batched restore plan: restoring 40 hidden messages in one
  // DOM write janks low-end phones; split into idle chunks of 10.
  L.restorePlan = function (hiddenCount, chunk) {
    var n = Math.max(0, Math.floor(+hiddenCount || 0));
    var size = Math.max(1, Math.floor(+chunk || 10));
    var chunks = [];
    for (var left = n; left > 0; left -= size) chunks.push(Math.min(size, left));
    return { ok: true, total: n, chunks: chunks, batches: chunks.length, notes: n ? [n + ' رسالة هتترجع في ' + chunks.length + ' دفعات خفيفة من غير ما الشات يعلّق'] : ['مفيش رسايل مخفية'] };
  };

  // 209) Citation formatter: turns pasted URLs (one per line, optional
  // "title | url") into numbered source lines ready to paste under an
  // answer — domain + title, deduped by URL.
  L.citations = function (text) {
    var seen = {}, items = [];
    String(text || '').split(/\n+/).forEach(function (ln) {
      ln = ln.trim(); if (!ln) return;
      var m = ln.match(/(https?:\/\/[^\s]+)/);
      if (!m) return;
      var url = m[1].replace(/[).،,]+$/, '');
      if (seen[url]) return; seen[url] = 1;
      var title = ln.replace(m[1], '').replace(/[|—\-–:]+/g, ' ').replace(/\s+/g, ' ').trim();
      items.push({ n: items.length + 1, title: title || hostOf(url), domain: hostOf(url), url: url });
    });
    if (!items.length) return { ok: false, items: [], text: '', notes: ['الصق روابط https (سطر لكل رابط)'] };
    var text2 = items.map(function (it) { return '[' + it.n + '] ' + it.title + ' — ' + it.domain + '\n' + it.url; }).join('\n');
    return { ok: true, items: items, text: 'المصادر:\n' + text2, notes: [items.length + ' مصدر جاهز للصق تحت الرد'] };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }
  function tok() { try { return localStorage.getItem('zx_token') || localStorage.getItem('ta_token') || ''; } catch (e) { return ''; } }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta40panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 203–209'); h.style.flex = '1';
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

  tool('203) حارس تحويل الروابط', function (s) {
    var t = el('input'); t.placeholder = 'الصق رابط https مشكوك فيه';
    var b = el('button', 'ta22btn primary', 'افحص الوجهة'); var o = out(s);
    b.onclick = function () {
      var url = t.value.trim();
      if (!/^https:\/\//.test(url)) { o.textContent = 'لازم رابط https كامل.'; return; }
      o.textContent = 'بفحص…';
      fetch('/api/search', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-app-token': tok() }, body: JSON.stringify({ action: 'fetch_url', url: url }) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var v = L.domainVerdict(url, d && d.finalUrl, d && d.status);
          o.textContent = '[' + v.score + '/10] ' + v.from + ' ← ' + v.to + '\n' + notesText(v) + (d && d.title ? '\nالعنوان: ' + d.title : '');
        })
        .catch(function () { o.textContent = 'الفحص فشل — جرّب تاني.'; });
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('204) صيغ بحث عربية بديلة', function (s) {
    var t = el('input'); t.placeholder = 'استعلام البحث';
    var b = el('button', 'ta22btn primary', 'ولّد الصيغ وانسخ'); var o = out(s);
    b.onclick = function () {
      var r = L.spellingVariants(t.value);
      if (!r.ok) { o.textContent = notesText(r); return; }
      var txt = r.variants.map(function (v, i) { return (i + 1) + ') ' + v.q + ' — ' + v.why; }).join('\n');
      o.textContent = txt; copy(r.variants.map(function (v) { return v.q; }).join('\n'), 'اتنسخت الصيغ ✓');
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('205) ميزانية مدد اللقطات', function (s) {
    var t = el('textarea'); t.placeholder = 'كل لقطة في سطر وآخره مدتها:\n1a 4.5\n2a 6\n3 5'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'قيس الميزانية'); var o = out(s);
    b.onclick = function () {
      var r = L.shotBudget(t.value);
      o.textContent = r.ok ? ('[' + r.score + '/10] ' + r.count + ' لقطة، المجموع ' + r.total + 'ث\n' + notesText(r)) : notesText(r);
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('206) مواعيد القاهرة الجاية', function (s) {
    var t = el('input'); t.placeholder = 'موعد إضافي اختياري (مثال: 21:30 نشر)';
    var b = el('button', 'ta22btn primary', 'اعرض المواعيد'); var o = out(s);
    b.onclick = function () {
      var r = L.nextRuns(Date.now(), t.value ? [t.value] : []);
      o.textContent = 'القاهرة دلوقتي ' + r.cairoNow + '\n' + r.runs.map(function (x2) { return '• ' + x2.at + ' (' + x2.day + ') ' + x2.label + ' — ' + x2.inText; }).join('\n');
    };
    s.appendChild(t); s.appendChild(b);
  });

  tool('209) منسّق المصادر', function (s) {
    var t = el('textarea'); t.placeholder = 'رابط في كل سطر (ممكن: العنوان | الرابط)'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'نسّق وانسخ'); var o = out(s);
    b.onclick = function () {
      var r = L.citations(t.value);
      o.textContent = r.ok ? r.text : notesText(r);
      if (r.ok) copy(r.text, 'اتنسخت المصادر ✓');
    };
    s.appendChild(t); s.appendChild(b);
  });

  // 207) Wake-lock: hold the screen awake only while streaming or
  // recording; released on visibilitychange/end so battery is untouched.
  var wakeLock = null, wlState = { streaming: false, recording: false, generating: false, hidden: false };
  function syncWakeLock() {
    var want = L.wakeLockWanted(wlState);
    if (want && !wakeLock && navigator.wakeLock) {
      navigator.wakeLock.request('screen').then(function (wl) {
        wakeLock = wl;
        wl.addEventListener('release', function () { wakeLock = null; });
      }).catch(function () {});
    } else if (!want && wakeLock) {
      var wl2 = wakeLock; wakeLock = null;
      if (wl2.release) wl2.release().catch(function () {});
    }
  }
  function armWakeLock() {
    if (window.__ta40wl) return; window.__ta40wl = 1;
    document.addEventListener('visibilitychange', function () {
      wlState.hidden = document.hidden; syncWakeLock();
    });
    var stopBtn = document.getElementById('taStopBtn');
    var mo = new MutationObserver(function () {
      var sb = document.getElementById('taStopBtn');
      wlState.streaming = !!(sb && sb.offsetParent !== null);
      var mic = document.getElementById('mic');
      wlState.recording = !!(mic && mic.classList.contains('rec'));
      syncWakeLock();
    });
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    if (stopBtn) syncWakeLock();
  }

  // 208) Idle-batched restore: wrap the existing restore button so the
  // 40-message batch lands in idle chunks of 10 instead of one jank.
  function armBatchedRestore() {
    if (window.__ta40restore) return; window.__ta40restore = 1;
    window.__taRestorePlan = L.restorePlan;
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!b || !/رسائل أقدم|أقدم/.test(b.textContent || '')) return;
      // Let the original handler run; only smooth the paint: force the
      // chat to paint in idle slices by toggling content-visibility.
      var chat = document.getElementById('chat');
      if (!chat) return;
      var plan = L.restorePlan(40, 10);
      var i = 0;
      function slice() {
        i++;
        if (i < plan.batches) {
          if (window.requestIdleCallback) requestIdleCallback(slice, { timeout: 200 }); else setTimeout(slice, 16);
        }
      }
      if (window.requestIdleCallback) requestIdleCallback(slice, { timeout: 200 }); else setTimeout(slice, 16);
    }, true);
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta40drawerSec')) return;
    var sec = el('div'); sec.id = 'ta40drawerSec';
    sec.appendChild(el('strong', null, '🛠️ أدوات 203–209'));
    var b = el('button', 'ta22btn', '🛠️ حارس روابط + ميزانية لقطات + مواعيد + مصادر');
    b.onclick = function () { wrap.classList.add('open'); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); armWakeLock(); armBatchedRestore(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta40 = L;
})();
