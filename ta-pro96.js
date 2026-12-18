// ta-pro96-v1 — hourly 2026-12-18 02:26 Cairo: items 494-500
// 494 step dependency order audit (quality: مدقق ترتيب خطوات الإجراء),
// 495 layout reflow planner (speed: مخطط إعادة رسم التخطيط),
// 496 URL query param audit (browsing: مدقق معلمات الروابط),
// 497 lip-sync offset audit (production: مدقق تزامن حركة الشفاه),
// 498 exposure jump audit (production: مدقق قفزات التعريض),
// 499 live image dimension scan (interface: فحص أبعاد الصور حي),
// 500 duration format audit (tools: مدقق صيغ المدد الزمنية).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro96-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 494) ترتيب الخطوات: خطوة معتمدة على خطوة لاحقة = تنفيذ هيقف في النص
  L.stepOrder = function (text) {
    var ls = lines(text);
    if (ls.length < 2) return { ok: false, notes: ['سطر لكل خطوة — الخطوة | بعد: خطوة سابقة: توليد | بعد: تحضير'] };
    var steps = [], index = {}, dups = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      var name = p[0];
      if (!name) return;
      var deps = [];
      if (p[1]) {
        deps = p[1].replace(/^بعد\s*[:：]?\s*/, '').split(/[،,+]/).map(function (x) { return x.trim(); }).filter(Boolean);
      }
      if (index[name] != null) { dups++; return; }
      index[name] = steps.length;
      steps.push({ name: name, deps: deps });
    });
    if (steps.length < 2 && dups === 0) return { ok: false, notes: ['محتاج خطوتين مفهومتين على الأقل'] };
    var forward = 0, unknown = 0, selfDeps = 0, forwardList = [], unknownList = [];
    steps.forEach(function (st, i) {
      st.deps.forEach(function (d) {
        if (d === st.name) { selfDeps++; return; }
        if (index[d] == null) { unknown++; unknownList.push(st.name + ' ← ' + d); return; }
        if (index[d] > i) { forward++; forwardList.push(st.name + ' معتمدة على «' + d + '» اللي جاية بعدها'); }
      });
    });
    // topological order, stable by original position; leftovers = cycle
    var done = {}, order = [], remaining = steps.slice();
    var guard = 0;
    while (remaining.length && guard++ < 100) {
      var progressed = false;
      remaining = remaining.filter(function (st) {
        var ready = st.deps.every(function (d) { return d === st.name || index[d] == null || done[d]; });
        if (ready) { done[st.name] = true; order.push(st.name); progressed = true; return false; }
        return true;
      });
      if (!progressed) break;
    }
    var cycle = remaining.length > 0;
    if (cycle) remaining.forEach(function (st) { order.push(st.name); });
    var score = clamp10(10 - forward * 2 - unknown - dups - selfDeps * 2 - (cycle ? 2 : 0));
    var notes = ['خطوات: ' + steps.length + ' — اعتماد على لاحق: ' + forward + ' — اعتماد مجهول: ' + unknown + ' — مكررة: ' + dups + (cycle ? ' — دورة اعتماد: نعم' : '')];
    forwardList.slice(0, 4).forEach(function (f) { notes.push('🚨 ' + f + ' — الترتيب الحالي هيقف عندها'); });
    unknownList.slice(0, 3).forEach(function (u) { notes.push('⚠️ اعتماد على خطوة مش موجودة: ' + u); });
    if (cycle) notes.push('🚨 دورة اعتماد بين: ' + remaining.map(function (s) { return s.name; }).join('، ') + ' — كل واحدة مستنية التانية');
    if (score >= 9) notes.push('✅ الترتيب سليم — كل خطوة بعد اللي بتعتمد عليها');
    notes.push('🔧 الترتيب المصحح اتنسخ');
    return { ok: true, score: score, steps: steps.length, forward: forward, unknown: unknown, dups: dups, selfDeps: selfDeps, cycle: cycle, planText: order.join('\n'), notes: notes };
  };

  // 495) إعادة الرسم: قراءة بعد كتابة = المتصفح يعيد حساب التخطيط فورًا
  L.reflow = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل عملية — العملية | قراءة/كتابة | عدد المرات: قياس العرض | قراءة | 10'] };
    var ops = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var kindRaw = digits(p[1]).toLowerCase();
      var kind = /قرا|read/.test(kindRaw) ? 'read' : (/كتاب|write/.test(kindRaw) ? 'write' : null);
      if (!kind) { invalid++; return; }
      var count = p[2] != null ? num(p[2]) : 1;
      if (count === null || count <= 0) count = 1;
      ops.push({ name: p[0], kind: kind, count: Math.round(count) });
    });
    if (!ops.length) return { ok: false, notes: ['محتاج عملية مفهومة على الأقل — قياس | قراءة | 5'] };
    var dirty = false, reflowLines = 0, forced = 0, worst = null;
    ops.forEach(function (op) {
      if (op.kind === 'write') { dirty = true; return; }
      if (dirty) {
        reflowLines++; forced += op.count;
        if (!worst || op.count > worst.count) worst = op;
        dirty = false;
      }
    });
    var estMs = forced * 2;
    var score = clamp10(10 - reflowLines * 2 - (estMs > 100 ? 2 : (estMs > 30 ? 1 : 0)));
    var reads = ops.filter(function (o) { return o.kind === 'read'; });
    var writes = ops.filter(function (o) { return o.kind === 'write'; });
    var notes = ['عمليات: ' + ops.length + ' — قراءات بعد كتابة: ' + reflowLines + ' — إعادات رسم قسرية: ' + forced + ' — زمن تقديري: ' + estMs + 'ms'];
    if (worst) notes.push('🚨 «' + worst.name + '» بتقرأ بعد كتابة ' + worst.count + ' مرة — كل مرة إعادة حساب تخطيط كاملة');
    if (estMs > 30) notes.push('⚠️ ' + estMs + 'ms إعادة رسم في كل إطار تمرير تقريبًا = تهنيج محسوس');
    if (score >= 9) notes.push('✅ القراءات قبل الكتابات — التخطيط بيتحسب مرة واحدة');
    notes.push('🔧 الخطة اتنسخت: اقرأ الكل الأول وبعدين اكتب الكل');
    var planText = 'اقرأ الكل الأول:\n' + reads.map(function (o) { return o.name + ' ×' + o.count; }).join('\n') + '\nبعدين اكتب الكل:\n' + writes.map(function (o) { return o.name + ' ×' + o.count; }).join('\n');
    return { ok: true, score: score, ops: ops.length, reflowLines: reflowLines, forced: forced, estMs: estMs, planText: planText, notes: notes };
  };

  // 496) معلمات الروابط: utm وfbclid بيلوثوا الرابط المنسوخ والمشارك
  var TRACKING = { fbclid: 1, gclid: 1, mc_cid: 1, mc_eid: 1, igshid: 1, _ga: 1, msclkid: 1, ttclid: 1, yclid: 1 };
  L.queryParams = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل رابط كامل بمعلماته'] };
    var urls = [], invalid = 0;
    ls.forEach(function (ln) {
      var raw = ln.split('|')[0].trim();
      if (!/^https?:\/\//i.test(raw)) { invalid++; return; }
      urls.push(raw);
    });
    if (!urls.length) return { ok: false, notes: ['محتاج رابط http(s) مفهوم على الأقل'] };
    var tracking = 0, emptyParams = 0, dupKeys = 0, malformed = 0, cleaned = [];
    urls.forEach(function (u) {
      var hashIdx = u.indexOf('#');
      var frag = hashIdx >= 0 ? u.slice(hashIdx) : '';
      var base = hashIdx >= 0 ? u.slice(0, hashIdx) : u;
      var qIdx = base.indexOf('?');
      if (qIdx < 0) { cleaned.push(u); return; }
      var path = base.slice(0, qIdx), query = base.slice(qIdx + 1);
      var seen = {}, keep = [];
      query.split('&').forEach(function (pair) {
        if (!pair) return;
        var eq = pair.indexOf('=');
        var key = eq >= 0 ? pair.slice(0, eq) : pair;
        var val = eq >= 0 ? pair.slice(eq + 1) : null;
        var lk = key.toLowerCase();
        if (/^utm_/.test(lk) || TRACKING[lk]) { tracking++; return; }
        if (val === null || val === '') { emptyParams++; return; }
        if (seen[lk]) { dupKeys++; return; }
        seen[lk] = true;
        keep.push(key + '=' + val);
      });
      cleaned.push(path + (keep.length ? '?' + keep.join('&') : '') + frag);
    });
    var score = clamp10(10 - tracking - emptyParams - dupKeys - malformed * 2);
    var notes = ['روابط: ' + urls.length + ' — معلمات تتبع: ' + tracking + ' — فارغة: ' + emptyParams + ' — مفاتيح مكررة: ' + dupKeys];
    if (tracking) notes.push('🚨 ' + tracking + ' معلمة تتبع (utm/fbclid…) بتلوث الرابط المنسوخ وبتكشف مصدر الزيارة');
    if (emptyParams) notes.push('⚠️ ' + emptyParams + ' معلمة بلا قيمة — غالبًا بقايا قالب');
    if (dupKeys) notes.push('⚠️ ' + dupKeys + ' مفتاح مكرر — الخادم بياخد واحد منهم بس');
    if (score >= 9) notes.push('✅ الروابط نظيفة — جاهزة للمشاركة');
    notes.push('🔧 الروابط المنظفة اتنسخت');
    return { ok: true, score: score, urls: urls.length, tracking: tracking, emptyParams: emptyParams, dupKeys: dupKeys, fixedText: cleaned.join('\n'), notes: notes };
  };

  // 497) تزامن الشفاه: فرق فوق 80ms بيبان للعين فورًا
  L.lipSync = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | إزاحة الصوت ms (موجب = الصوت سابق الصورة): F1 | 120'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var off = num(p[1]);
      if (off === null || Math.abs(off) > 2000) { invalid++; return; }
      rows.push({ name: p[0], off: Math.round(off) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — F1 | 40'] };
    var severe = rows.filter(function (r) { return Math.abs(r.off) > 80; });
    var noticeable = rows.filter(function (r) { return Math.abs(r.off) > 40 && Math.abs(r.off) <= 80; });
    var offs = rows.map(function (r) { return r.off; });
    var spread = Math.max.apply(null, offs) - Math.min.apply(null, offs);
    var drift = spread > 60;
    var score = clamp10(10 - severe.length * 2 - noticeable.length - (drift ? 1 : 0));
    var notes = ['مشاهد: ' + rows.length + ' — فرق شديد فوق 80ms: ' + severe.length + ' — ملحوظ 41–80ms: ' + noticeable.length + ' — مدى الانحراف: ' + spread + 'ms'];
    severe.slice(0, 4).forEach(function (r) { notes.push('🚨 ' + r.name + ': الصوت ' + (r.off > 0 ? 'سابق' : 'متأخر') + ' ' + Math.abs(r.off) + 'ms — الشفاه والكلام منفصلين بوضوح'); });
    noticeable.slice(0, 3).forEach(function (r) { notes.push('⚠️ ' + r.name + ': فرق ' + Math.abs(r.off) + 'ms — بيتلاحظ في اللقطات القريبة'); });
    if (drift) notes.push('⚠️ الإزاحة بتتغير ' + spread + 'ms بين المشاهد — انحراف متدرج، صلح كل مشهد لوحده');
    if (score >= 9) notes.push('✅ التزامن داخل ±40ms — مش هيتلاحظ');
    notes.push('🔧 إزاحات التصحيح اتنسخت');
    var planText = rows.map(function (r) { return r.name + ': حرّك الصوت ' + (-r.off > 0 ? '+' : '') + (-r.off) + 'ms'; }).join('\n');
    return { ok: true, score: score, scenes: rows.length, severe: severe.length, noticeable: noticeable.length, spread: spread, drift: drift, planText: planText, notes: notes };
  };

  // 498) قفزات التعريض: قفزة فوق 1.5 EV بين لقطتين متجاورتين بترفّ العين
  L.exposure = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل لقطة بالترتيب — اللقطة | التعريض EV: F1 | 0.3'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var ev = num(p[1]);
      if (ev === null || ev < -6 || ev > 6) { invalid++; return; }
      rows.push({ name: p[0], ev: ev });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج لقطة مفهومة على الأقل — F1 | 0'] };
    var jumps = 0, severeJumps = 0, clipped = 0, jumpList = [];
    rows.forEach(function (r, i) {
      if (r.ev < -2 || r.ev > 2) clipped++;
      if (i > 0) {
        var d = Math.abs(r.ev - rows[i - 1].ev);
        if (d > 1.5) { jumps++; jumpList.push(rows[i - 1].name + ' ← ' + r.name + ' قفزة ' + r1(d) + ' EV'); if (d > 2.5) severeJumps++; }
      }
    });
    var corrected = [], prev = null;
    rows.forEach(function (r) {
      var c = Math.max(-2, Math.min(2, r.ev));
      if (prev !== null) c = prev + Math.max(-1, Math.min(1, c - prev));
      c = r1(c);
      corrected.push(r.name + ' | ' + c);
      prev = c;
    });
    var score = clamp10(10 - jumps - severeJumps - clipped);
    var notes = ['لقطات: ' + rows.length + ' — قفزات فوق 1.5 EV: ' + jumps + ' — شديدة فوق 2.5: ' + severeJumps + ' — مقصوصة بره ±2: ' + clipped];
    jumpList.slice(0, 4).forEach(function (j) { notes.push('🚨 ' + j + ' — العين هتحس بفلاش بين اللقطتين'); });
    if (clipped) notes.push('⚠️ ' + clipped + ' لقطة بره ±2 EV — تفاصيل ضايعة في الظل أو الإضاءة');
    if (score >= 9) notes.push('✅ التعريض متدرج — القطع بين اللقطات هادي');
    notes.push('🔧 التعريض المصحح اتنسخ (خطوات ≤1 EV)');
    return { ok: true, score: score, shots: rows.length, jumps: jumps, severeJumps: severeJumps, clipped: clipped, planText: corrected.join('\n'), notes: notes };
  };

  // 499) أبعاد الصور: صورة بلا width/height = الصفحة بتنط وهي بتحمّل
  L.imageDims = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على صور الصفحة الحية'] };
    var noDims = 0, upscale = 0, oversized = 0, bad = [];
    samples.forEach(function (s) {
      var flags = [];
      if (!s.hasDims) { noDims++; flags.push('بلا أبعاد'); }
      if (s.naturalW > 0 && s.displayW > 0) {
        if (s.displayW > s.naturalW * 1.5) { upscale++; flags.push('متمددة ×' + r1(s.displayW / s.naturalW)); }
        if (s.naturalW > s.displayW * 3) { oversized++; flags.push('أكبر من العرض ×' + r1(s.naturalW / s.displayW)); }
      }
      if (flags.length) bad.push(s.name + ': ' + flags.join('، '));
    });
    var score = clamp10(10 - noDims * 2 - upscale - oversized);
    var notes = ['صور مفحوصة: ' + samples.length + ' — بلا أبعاد: ' + noDims + ' — متمددة: ' + upscale + ' — أكبر من اللازم: ' + oversized];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (noDims) notes.push('⚠️ الصور بلا أبعاد بتزحزح المحتوى وهي بتحمّل (CLS) — ضيف width/height');
    if (score >= 9) notes.push('✅ الصور بأبعاد سليمة — مفيش نط ولا تمدد');
    return { ok: true, score: score, total: samples.length, noDims: noDims, upscale: upscale, oversized: oversized, notes: notes };
  };

  // 500) صيغ المدد: 1:30 و90s و1m30s في نفس القائمة = لخبطة حساب
  function parseDuration(raw) {
    var s = digits(raw).trim().toLowerCase().replace(/\s+/g, '');
    if (!s) return null;
    if (/^-/.test(s)) return null;
    var colon = s.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
    if (colon) {
      var a = +colon[1], b = +colon[2], c = colon[3] != null ? +colon[3] : null;
      if (c !== null) {
        if (b >= 60 || c >= 60) return { invalid: true };
        return { seconds: a * 3600 + b * 60 + c, family: 'colon' };
      }
      if (b >= 60) return { invalid: true };
      return { seconds: a * 60 + b, family: 'colon' };
    }
    var unit = s.match(/^(?:(\d+(?:\.\d+)?)h)?(?:(\d+(?:\.\d+)?)m)?(?:(\d+(?:\.\d+)?)s)?$/);
    if (unit && (unit[1] || unit[2] || unit[3])) {
      return { seconds: Math.round((+(unit[1] || 0)) * 3600 + (+(unit[2] || 0)) * 60 + (+(unit[3] || 0))), family: 'unit' };
    }
    var plain = s.match(/^(\d+(?:\.\d+)?)$/);
    if (plain) return { seconds: Math.round(+plain[1]), family: 'plain' };
    return { invalid: true };
  }
  function fmtDuration(sec) {
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    var ss = (s < 10 ? '0' : '') + s;
    if (h > 0) return h + ':' + (m < 10 ? '0' : '') + m + ':' + ss;
    return m + ':' + ss;
  }
  L.durations = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مدة — 1:30 أو 90s أو 1m30s أو 1:02:03'] };
    var rows = [], invalid = 0, families = {};
    ls.forEach(function (ln) {
      var raw = ln.split('|')[0].trim();
      var p = parseDuration(raw);
      if (!p || p.invalid) { invalid++; return; }
      families[p.family] = true;
      rows.push({ raw: raw, seconds: p.seconds });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مدة مفهومة على الأقل — 1:30'] };
    var total = rows.reduce(function (s, r) { return s + r.seconds; }, 0);
    var mixed = Object.keys(families).length > 1;
    var score = clamp10(10 - invalid * 2 - (mixed ? 1 : 0));
    var notes = ['مدد: ' + rows.length + ' — غير صالحة: ' + invalid + ' — المجموع: ' + total + ' ثانية (' + fmtDuration(total) + ')' + (mixed ? ' — صيغ مختلطة' : '')];
    if (invalid) notes.push('🚨 ' + invalid + ' مدة غير صالحة (زي 1:75 — الثواني فوق 59)');
    if (mixed) notes.push('⚠️ صيغ مختلطة في نفس القائمة — وحّدها قبل الجمع');
    if (score >= 9) notes.push('✅ المدد متسقة — المجموع موثوق');
    notes.push('🔧 المدد الموحدة اتنسخت');
    var fixedText = rows.map(function (r) { return fmtDuration(r.seconds); }).join('\n');
    return { ok: true, score: score, count: rows.length, invalid: invalid, totalSeconds: total, mixed: mixed, fixedText: fixedText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta96panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 494–500'); h.style.flex = '1';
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

  tool('494) مدقق ترتيب خطوات الإجراء (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل خطوة — الخطوة | بعد: خطوة سابقة:\nتحضير\nتوليد | بعد: تحضير\nمونتاج | بعد: توليد'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق ترتيب الخطوات'); var o = out(s);
    b.onclick = function () { var r = L.stepOrder(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الترتيب المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('495) مخطط إعادة رسم التخطيط (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل عملية — العملية | قراءة/كتابة | عدد المرات:\nقياس العرض | قراءة | 10\nتعديل اللون | كتابة | 10'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب إعادة الرسم'); var o = out(s);
    b.onclick = function () { var r = L.reflow(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التجميع اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('496) مدقق معلمات الروابط (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رابط كامل:\nhttps://example.com/a?utm_source=x&id=5'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'نظّف معلمات الروابط'); var o = out(s);
    b.onclick = function () { var r = L.queryParams(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'الروابط المنظفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('497) مدقق تزامن حركة الشفاه (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | إزاحة الصوت ms:\nF1 | 120\nF2 | -30'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق تزامن الشفاه'); var o = out(s);
    b.onclick = function () { var r = L.lipSync(t.value); scored(o, r); if (r.ok) copy(r.planText, 'إزاحات التصحيح اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('498) مدقق قفزات التعريض (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل لقطة بالترتيب — اللقطة | التعريض EV:\nF1 | 0.3\nF2 | 2.0'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق قفزات التعريض'); var o = out(s);
    b.onclick = function () { var r = L.exposure(t.value); scored(o, r); if (r.ok) copy(r.planText, 'التعريض المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('499) فحص أبعاد الصور على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص أبعاد الصور'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var imgs = document.querySelectorAll('img');
      for (var i = 0; i < imgs.length && samples.length < 200; i++) {
        var im = imgs[i];
        if (wrap.contains(im)) continue;
        var hasDims = !!(im.getAttribute('width') && im.getAttribute('height'));
        var displayW = 0;
        try { displayW = Math.round(im.getBoundingClientRect().width); } catch (e) {}
        var name = 'img' + (im.id ? '#' + im.id : '') + (im.className && typeof im.className === 'string' && im.className ? '.' + im.className.split(' ')[0] : '');
        samples.push({ name: name, hasDims: hasDims, naturalW: im.naturalWidth || 0, displayW: displayW });
      }
      scored(o, L.imageDims(samples));
    };
    s.appendChild(b);
  });

  tool('500) مدقق صيغ المدد الزمنية (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مدة:\n1:30\n90s\n1m30s'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق صيغ المدد'); var o = out(s);
    b.onclick = function () { var r = L.durations(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'المدد الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta96drawerSec')) return;
    var sec = el('div'); sec.id = 'ta96drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 494–500');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta96drawerSec')) clearInterval(iv); }, 500);
})();
