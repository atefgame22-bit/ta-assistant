// ta-pro76-v1 — hourly 2026-12-17 04:26 Cairo: items 354-360
// 354 rounding audit (quality: مدقق اتساق الأعداد المقرّبة),
// 355 retry-probability planner (speed: مخطط احتمالات إعادة المحاولة),
// 356 page-version diff (browsing: مقارنة نسختين من نص صفحة),
// 357 long-video chapter generator (production: مولّد فصول الفيديو الطويل),
// 358 narration breath-pause planner (production: مخطط أنفاس التعليق),
// 359 live RTL/LTR direction audit (interface: فحص اتجاه النص على الجهاز),
// 360 evidence completeness audit (quality: مدقق اكتمال الأدلة).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro76-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }

  // 354) مدقق التقريب: المعروض لازم يبقى تقريبًا صحيحًا للدقيق، مش قصًّا متنكرًا
  L.roundingAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الأعداد — سطر لكل عدد بصيغة: 41563.17 | 41563'] };
    var re = /(-?\d[\d,.]*)\s*(?:\||←|->|=>|:)\s*(-?\d[\d,.]*)/;
    var results = []; var bad = 0; var parsed = 0;
    ls.forEach(function (ln) {
      var m = digits(ln).match(re);
      if (!m) return;
      parsed++;
      var exact = parseFloat(m[1].replace(/,/g, ''));
      var shownStr = m[2].replace(/,/g, '');
      var shown = parseFloat(shownStr);
      var dec = shownStr.indexOf('.') >= 0 ? shownStr.split('.')[1].length : 0;
      var f = Math.pow(10, dec);
      var expected = Math.round(exact * f) / f;
      var trunc = Math.trunc(exact * f) / f;
      var okEq = Math.abs(expected - shown) < 1e-9;
      var isTrunc = !okEq && Math.abs(trunc - shown) < 1e-9;
      if (!okEq) bad++;
      var errPct = exact !== 0 ? r2(Math.abs(shown - exact) / Math.abs(exact) * 100) : 0;
      var note;
      if (okEq) note = '✅ ' + ln + ' — تقريب سليم (خطأ ' + errPct + '%)';
      else if (isTrunc) note = '❌ ' + ln + ' — ده قصّ مش تقريب؛ الصح ' + expected + ' (خطأ ' + errPct + '%)';
      else note = '❌ ' + ln + ' — الصح ' + expected + ' (خطأ ' + errPct + '%)';
      results.push({ line: ln, ok: okEq, expected: expected, shown: shown, errPct: errPct, trunc: isTrunc, note: note });
    });
    if (!parsed) return { ok: false, notes: ['ما لقيتش أزواج أعداد — الصيغة: الدقيق | المعروض (مثال: 41563.17 | 41563)'] };
    var notes = ['أعداد اتفحصت: ' + parsed + ' — مقرّبة صح: ' + (parsed - bad) + ' — غلط: ' + bad];
    results.slice(0, 8).forEach(function (r) { notes.push(r.note); });
    if (!bad) notes.push('✅ كل المعروض تقريب سليم — أرقام التقرير ما بتكذبش بالتقريب');
    else notes.push('⚠️ صلّح التقريبات الغلط قبل التقرير — قصّ متنكر في صورة تقريب بيحرّف المطلوب اليومي');
    return { ok: true, score: clamp10((parsed - bad) / parsed * 10), parsed: parsed, bad: bad, results: results, notes: notes };
  };

  // 355) مخطط إعادة المحاولة: احتمال النجاح بعد n محاولة مقابل مهلة البث
  L.retryPlan = function (failPctText, secsText, budgetText) {
    var fp = num(failPctText);
    if (fp === null || fp < 0 || fp >= 100) return { ok: false, notes: ['اكتب نسبة فشل المحاولة الواحدة (٠–٩٩٪) — مثال: 40'] };
    var t = num(secsText) || 8;
    if (t <= 0) t = 8;
    var budget = num(budgetText) || 55;
    if (budget <= 0) budget = 55;
    var p = fp / 100;
    function successAfter(n) { return r1((1 - Math.pow(p, n)) * 100); }
    var maxByBudget = Math.max(1, Math.floor(budget / t));
    var table = [];
    for (var n = 1; n <= 6; n++) table.push({ n: n, success: successAfter(n), seconds: r1(n * t) });
    var rec = maxByBudget;
    for (var i = 0; i < table.length; i++) { if (table[i].n <= maxByBudget && table[i].success >= 95) { rec = table[i].n; break; } }
    var recSuccess = successAfter(rec);
    var expAttempts = p === 0 ? 1 : r2(1 / (1 - p));
    var expTime = r1(expAttempts * t);
    var score = recSuccess >= 99 ? 10 : recSuccess >= 95 ? 8 : recSuccess >= 90 ? 6 : recSuccess >= 75 ? 4 : 2;
    var notes = ['نسبة فشل المحاولة: ' + fp + '% — زمن المحاولة: ' + t + ' ث — المهلة الكلية: ' + budget + ' ث (أقصى محاولات في المهلة: ' + maxByBudget + ')'];
    table.slice(0, Math.min(6, maxByBudget + 1)).forEach(function (row) { notes.push('🔁 بعد ' + row.n + ' محاولة: نجاح ' + row.success + '% — زمن أقصى ' + row.seconds + ' ث'); });
    notes.push('🎯 الموصى به: ' + rec + ' محاولة — نجاح ' + recSuccess + '% — الزمن المتوقع فعليًا: ≈ ' + expTime + ' ث (متوسط ' + expAttempts + ' محاولة)');
    if (recSuccess < 95) notes.push('⚠️ حتى بأقصى محاولات المهلة النجاح تحت ٩٥٪ — المشكلة في المزوّد نفسه، بدّل مزوّد مش محاولات');
    if (expTime > budget) notes.push('⚠️ الزمن المتوقع فوق المهلة — قلّل زمن المحاولة أو وسّع المهلة بدل ما تزود محاولات');
    else if (recSuccess >= 95) notes.push('✅ الخطة بتوصّل فوق ٩٥٪ جوه المهلة — المحاولات الزيادة بعد كده حرق وقت');
    return { ok: true, score: score, table: table, recommended: rec, recSuccess: recSuccess, expTime: expTime, maxByBudget: maxByBudget, notes: notes };
  };

  // 356) مقارنة نسختين: إيه اتضاف وإيه اتشال وإيه أرقام اتغيّرت
  L.versionDiff = function (oldText, newText) {
    var oldLs = lines(oldText); var newLs = lines(newText);
    if (!oldLs.length || !newLs.length) return { ok: false, notes: ['الصق النسختين — القديمة فوق والجديدة تحت، سطر لكل فقرة أو عنصر'] };
    function counts(arr) { var c = {}; arr.forEach(function (x) { c[x] = (c[x] || 0) + 1; }); return c; }
    var oc = counts(oldLs); var nc = counts(newLs);
    var added = []; var removed = []; var common = 0;
    Object.keys(nc).forEach(function (k) { var d = nc[k] - (oc[k] || 0); if (d > 0) { for (var i = 0; i < d; i++) added.push(k); } });
    Object.keys(oc).forEach(function (k) { var d = oc[k] - (nc[k] || 0); if (d > 0) { for (var i = 0; i < d; i++) removed.push(k); } common += Math.min(oc[k], nc[k] || 0); });
    function numsOf(arr) { var out = []; arr.forEach(function (x) { var ms = digits(x).match(/-?\d[\d,.]*/g) || []; ms.forEach(function (v) { out.push(v.replace(/,/g, '')); }); }); return out; }
    var oldNums = numsOf(removed); var newNums = numsOf(added);
    var changedNums = [];
    var pool = newNums.slice();
    oldNums.forEach(function (v) { var idx = pool.indexOf(v); if (idx >= 0) pool.splice(idx, 1); else changedNums.push({ from: v, to: pool.length ? pool.shift() : null }); });
    var total = Math.max(oldLs.length, newLs.length);
    var similarity = total ? r1(common / total * 100) : 100;
    var identical = !added.length && !removed.length;
    var score = identical ? 10 : similarity >= 80 ? 8 : similarity >= 50 ? 6 : 4;
    var notes = ['أسطر قديمة: ' + oldLs.length + ' — جديدة: ' + newLs.length + ' — مشتركة: ' + common + ' — تشابه: ' + similarity + '%'];
    notes.push('➕ اتضاف: ' + added.length + ' — ➖ اتشال: ' + removed.length + ' — 🔢 أرقام اتغيّرت: ' + changedNums.length);
    added.slice(0, 4).forEach(function (x) { notes.push('➕ «' + x.slice(0, 60) + '»'); });
    removed.slice(0, 4).forEach(function (x) { notes.push('➖ «' + x.slice(0, 60) + '»'); });
    changedNums.slice(0, 5).forEach(function (c) { notes.push('🔢 رقم اتغيّر: ' + c.from + (c.to !== null ? ' ← ' + c.to : ' (اتشال من غير بديل)')); });
    if (identical) notes.push('⚠️ النسختان متطابقتان حرفيًا — التعديل المتوقع ما ظهرش في النص ده؛ اتأكد إنك قارنت النسخة الحية مش نسخة قديمة');
    else if (similarity >= 80) notes.push('✅ تعديل موضعي واضح — سهل يتدقق سطر سطر');
    else notes.push('⚠️ التغيير واسع — راجع الأسطر المضافة والمحذوفة كلها قبل ما تعتمد النسخة');
    return { ok: true, score: score, added: added, removed: removed, changedNums: changedNums, similarity: similarity, identical: identical, notes: notes };
  };

  // 357) مولّد فصول الفيديو الطويل: مدد المشاهد ← طوابع زمنية جاهزة للوصف
  function parseDur(s) {
    var d = digits(s || '');
    var mm = d.match(/(\d{1,3}):([0-5]\d)/);
    if (mm) return (+mm[1]) * 60 + (+mm[2]);
    var m = d.match(/(\d[\d.]*)/);
    return m ? parseFloat(m[1]) : null;
  }
  function fmtTime(sec) {
    sec = Math.round(sec);
    var h = Math.floor(sec / 3600); var m = Math.floor((sec % 3600) / 60); var s = sec % 60;
    function p2(x) { return (x < 10 ? '0' : '') + x; }
    return h > 0 ? h + ':' + p2(m) + ':' + p2(s) : p2(m) + ':' + p2(s);
  }
  L.chapterGen = function (text) {
    var ls = lines(text);
    if (ls.length < 2) return { ok: false, notes: ['الصق المشاهد — سطر لكل مشهد بصيغة: عنوان المشهد | 45 (ثوانٍ) أو 1:30'] };
    var rows = []; var t = 0; var shortCh = 0; var missing = 0;
    ls.forEach(function (ln) {
      var parts = ln.split('|');
      var title = (parts[0] || ln).trim();
      var dur = parts.length > 1 ? parseDur(parts[1]) : parseDur(title.replace(/^[^\d]*/, ''));
      if (dur === null || dur <= 0) { missing++; rows.push({ title: title, start: t, dur: null, warn: 'مدة ناقصة — اكتب الثواني بعد |' }); return; }
      if (dur < 10) shortCh++;
      rows.push({ title: title, start: t, dur: dur, warn: dur < 10 ? 'فصل أقصر من ١٠ ثوانٍ — يوتيوب بيخفيه، ادمجه مع اللي قبله' : null });
      t += dur;
    });
    var total = t;
    var valid = rows.filter(function (r) { return r.dur !== null; }).length;
    var score = clamp10(10 - Math.min(4, shortCh * 2) - Math.min(4, missing * 2) - (total < 300 ? 2 : 0));
    var notes = ['مشاهد: ' + ls.length + ' — بمدد صالحة: ' + valid + ' — المدة الكلية: ' + fmtTime(total) + ' (' + Math.round(total) + ' ث)'];
    rows.slice(0, 10).forEach(function (r) { notes.push('🎬 ' + fmtTime(r.start) + ' — ' + r.title + (r.warn ? ' ⚠️ ' + r.warn : '')); });
    if (total < 300) notes.push('⚠️ الكل تحت ٥ دقائق — ده مش فيديو طويل بعد؛ زوّد مشاهد أو اعتبره شورت ممتد');
    if (valid >= 3 && !missing) notes.push('✅ بلوك الفصول اتنسخ جاهز للوصف — أول فصل 00:00 وكل فصل فوق ١٠ ثوانٍ');
    else if (valid < 3) notes.push('⚠️ يوتيوب بيحتاج ٣ فصول على الأقل عشان يظهرهم — زوّد مشاهد بمدد');
    var copyText = rows.filter(function (r) { return r.dur !== null; }).map(function (r) { return fmtTime(r.start) + ' ' + r.title; }).join('\n');
    return { ok: true, score: score, rows: rows, totalSec: Math.round(total), shortChapters: shortCh, missing: missing, notes: notes, copyText: copyText };
  };

  // 358) مخطط أنفاس التعليق: أطول جريان بلا وقفة بيخنق الصوت
  L.breathPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق أسطر التعليق — سطر لكل جملة منطوقة'] };
    var WPS = 2.2; var PAUSE = 0.4; var MAXRUN = 14;
    var rows = []; var total = 0; var choked = 0; var totalPauses = 0;
    ls.forEach(function (ln, i) {
      var words = ln.split(/\s+/).filter(Boolean);
      var punct = (ln.match(/[،.؟!…:؛]/g) || []).length;
      var runs = ln.split(/[،.؟!…:؛]/).map(function (x) { return x.split(/\s+/).filter(Boolean).length; });
      var longest = runs.reduce(function (a, b) { return Math.max(a, b); }, 0);
      var suggested = Math.max(0, Math.floor(words.length / 12) - punct);
      var pauses = punct + suggested;
      totalPauses += pauses;
      var secs = r1(words.length / WPS + pauses * PAUSE);
      total += secs;
      var warn = null;
      if (longest > MAXRUN) { warn = 'جريان ' + longest + ' كلمة من غير وقفة — حط فاصلة أو اقسم الجملة'; choked++; }
      rows.push({ n: i + 1, words: words.length, punct: punct, longest: longest, pauses: pauses, secs: secs, warn: warn });
    });
    total = r1(total);
    var over = total > 62; var under = total < 40;
    var score = clamp10(10 - Math.min(5, choked) - (over ? 3 : 0) - (under ? 2 : 0));
    var notes = ['أسطر: ' + ls.length + ' — وقفات كلية (ترقيم + مقترحة): ' + totalPauses + ' — الزمن بالوقفات: ' + total + ' ثانية'];
    rows.slice(0, 10).forEach(function (r) { notes.push('🎙️ سطر ' + r.n + ': ' + r.words + ' كلمة — أطول جريان ' + r.longest + ' — وقفات ' + r.pauses + ' ≈ ' + r.secs + ' ث' + (r.warn ? ' ⚠️ ' + r.warn : '')); });
    if (choked) notes.push('⚠️ ' + choked + ' سطر بيخنق النَفَس — الصوت هيجري من غير ما يتنفس؛ الفواصل المقترحة في النسخة المنسوخة (⏸)');
    if (over) notes.push('⚠️ بالوقفات فوق ٦٢ ثانية — اختصر كلمات مش وقفات، الوقفة هي اللي بتبيع اللحظة');
    else if (under) notes.push('⚠️ تحت ٤٠ ثانية حتى بالوقفات — زوّد لحظة قبل الالتواء');
    else if (!choked) notes.push('✅ الأنفاس مظبوطة والزمن في نطاق الشورت — جاهز للتوليد');
    var copyText = ls.map(function (ln, i) {
      var words = ln.split(/\s+/).filter(Boolean);
      if (rows[i].longest <= MAXRUN) return ln;
      var out = [];
      words.forEach(function (w, wi) { out.push(w); if ((wi + 1) % 12 === 0 && wi + 1 < words.length && !/[،.؟!…:؛]$/.test(w)) out.push('⏸'); });
      return out.join(' ');
    }).join('\n');
    return { ok: true, score: score, rows: rows, totalSec: total, choked: choked, totalPauses: totalPauses, notes: notes, copyText: copyText };
  };

  // 359) اتجاه النص: خلط عربي ولاتيني/أرقام من غير علامات اتجاه بيقلب الترتيب بصريًا
  L.bidiAudit = function (samples) {
    if (!Array.isArray(samples) || !samples.length) return { ok: false, notes: ['مفيش عينات اتقاست — شغّل الفحص من الصفحة نفسها'] };
    var AR = /[\u0600-\u06FF]/; var LAT = /[A-Za-z]/; var RLM = /[\u200F\u200E\u2066-\u2069]/;
    var checked = 0; var flagged = [];
    samples.forEach(function (s) {
      if (!s || !s.text) return;
      var txt = String(s.text).trim();
      if (txt.length < 4 || !AR.test(txt)) return;
      checked++;
      var dir = s.dir || 'rtl';
      var glued = /[\u0600-\u06FF]\d|\d[\u0600-\u06FF]/.test(txt) && !RLM.test(txt);
      var latinStart = dir === 'rtl' && /^[A-Za-z0-9]/.test(txt) && LAT.test(txt) && !RLM.test(txt);
      if (glued) flagged.push({ text: txt.slice(0, 40), issue: 'رقم ملزوق في كلمة عربية من غير مسافة أو علامة اتجاه — الرقم ممكن يظهر في مكان غلط' });
      else if (latinStart) flagged.push({ text: txt.slice(0, 40), issue: 'نص عربي بيبدأ بلاتيني/رقم في سياق RTL — البداية ممكن تتنقل لآخر السطر بصريًا' });
    });
    if (!checked) return { ok: false, notes: ['ما لقيتش نصوص عربية في العينات — الفحص بيشتغل على نصوص الصفحة العربية'] };
    var score = clamp10(10 - Math.min(7, flagged.length));
    var notes = ['نصوص عربية اتفحصت: ' + checked + ' — ملاحظات اتجاه: ' + flagged.length];
    flagged.slice(0, 5).forEach(function (f) { notes.push('⚠️ «' + f.text + '» — ' + f.issue); });
    if (!flagged.length) notes.push('✅ مفيش خلط اتجاه خطر — الأرقام واللاتيني قاعدين في مكانهم البصري');
    else notes.push('🔧 الإصلاح: مسافة أو علامة RLM قبل الرقم/اللاتيني، أو bdi حوالين المقطع المختلط');
    return { ok: true, score: score, checked: checked, flagged: flagged.length, issues: flagged, notes: notes };
  };

  // 360) اكتمال الأدلة: «تم» من غير دليل (رابط/رقم/لقطة/وقت) مش إنجاز
  L.evidenceAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق بنود القائمة — سطر لكل بند بصيغة: البند | الدليل'] };
    var doneRe = /تم|خلص|اكتمل|✓|✔|done/i;
    var evRe = /https?:\/\/|\d|لقطة|سكرين|screenshot|\.mp4|\.png|\.jpg|\d{1,2}:\d{2}/i;
    var rows = []; var evidenced = 0; var doneNoEv = 0; var open = 0;
    ls.forEach(function (ln) {
      var parts = ln.split('|');
      var item = (parts[0] || ln).trim();
      var ev = parts.length > 1 ? parts.slice(1).join('|').trim() : '';
      var hasEv = evRe.test(ev) || (parts.length > 1 && evRe.test(ln.split('|').slice(1).join(' ')));
      var isDone = doneRe.test(ln);
      var status;
      if (hasEv) { status = 'موثّق'; evidenced++; }
      else if (isDone) { status = 'منجز بلا دليل'; doneNoEv++; }
      else { status = 'مفتوح'; open++; }
      rows.push({ item: item, evidence: ev, status: status, ok: hasEv });
    });
    var total = ls.length;
    var score = clamp10(Math.round(evidenced / total * 10) - Math.min(3, doneNoEv));
    var notes = ['بنود: ' + total + ' — موثّقة بدليل: ' + evidenced + ' — منجزة بلا دليل: ' + doneNoEv + ' — مفتوحة: ' + open];
    rows.slice(0, 10).forEach(function (r) {
      notes.push((r.ok ? '✅ ' : r.status === 'منجز بلا دليل' ? '❌ ' : '⏳ ') + r.item.slice(0, 50) + ' — ' + r.status + (r.ok ? ' (' + r.evidence.slice(0, 40) + ')' : ''));
    });
    if (doneNoEv) notes.push('❌ ' + doneNoEv + ' بند «تم» من غير دليل — الرقم الحرفي أو اللقطة أو الرابط هو الإنجاز، الكلمة لوحدها لأ');
    if (evidenced === total) notes.push('✅ كل بند وراه دليل — القائمة دي تقدر تطلع في تقرير');
    else if (!doneNoEv) notes.push('⏳ المفتوح لسه شغل — كمّله واربط كل بند بدليله قبل ما يتقفل');
    return { ok: true, score: score, rows: rows, evidenced: evidenced, doneNoEvidence: doneNoEv, open: open, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta76panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 354–360'); h.style.flex = '1';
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

  tool('354) مدقق اتساق الأعداد المقرّبة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل عدد — الدقيق | المعروض:\n41563.17 | 41563\n56.36 | 56.4'; t.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'دقق التقريب'); var o = out(s);
    b.onclick = function () { scored(o, L.roundingAudit(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('355) مخطط احتمالات إعادة المحاولة (سرعة)', function (s) {
    var fp = el('input'); fp.placeholder = 'نسبة فشل المحاولة الواحدة ٪ — مثال: 40'; fp.inputMode = 'decimal';
    var sc = el('input'); sc.placeholder = 'زمن المحاولة بالثواني (الافتراضي 8)'; sc.inputMode = 'decimal';
    var bg = el('input'); bg.placeholder = 'المهلة الكلية بالثواني (الافتراضي 55)'; bg.inputMode = 'decimal';
    var b = el('button', 'ta22btn primary', 'احسب الخطة'); var o = out(s);
    b.onclick = function () { scored(o, L.retryPlan(fp.value, sc.value, bg.value)); };
    s.appendChild(fp); s.appendChild(sc); s.appendChild(bg); s.appendChild(b);
  });

  tool('356) مقارنة نسختين من نص صفحة (تصفح)', function (s) {
    var o1 = el('textarea'); o1.placeholder = 'النص القديم — سطر لكل فقرة أو عنصر'; o1.style.minHeight = '60px';
    var n1 = el('textarea'); n1.placeholder = 'النص الجديد بعد التعديل'; n1.style.minHeight = '60px';
    var b = el('button', 'ta22btn primary', 'قارن النسختين'); var o = out(s);
    b.onclick = function () { scored(o, L.versionDiff(o1.value, n1.value)); };
    s.appendChild(o1); s.appendChild(n1); s.appendChild(b);
  });

  tool('357) مولّد فصول الفيديو الطويل (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — العنوان | الثواني:\nالافتتاح | 45\nالمشهد الأول | 1:30'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'ولّد الفصول'); var o = out(s);
    b.onclick = function () { var r = L.chapterGen(t.value); scored(o, r); if (r.ok && r.copyText) copy(r.copyText, 'بلوك الفصول اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('358) مخطط أنفاس التعليق (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق أسطر التعليق — سطر لكل جملة منطوقة'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'خطط الأنفاس'); var o = out(s);
    b.onclick = function () { var r = L.breathPlan(t.value); scored(o, r); if (r.ok) copy(r.copyText, 'الأسطر بعلامات الوقفة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('359) فحص اتجاه النص عربي/لاتيني على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الاتجاه دلوقتي'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('body p, body div, body span, body li, body h1, body h2, body h3, body h4, body button');
      for (var i = 0; i < els.length && samples.length < 300; i++) {
        var e = els[i];
        if (e.children && e.children.length > 3) continue;
        var txt = (e.textContent || '').trim();
        if (!txt) continue;
        var dir = 'rtl';
        try { dir = getComputedStyle(e).direction || 'rtl'; } catch (err) {}
        samples.push({ text: txt, dir: dir });
      }
      scored(o, L.bidiAudit(samples));
    };
    s.appendChild(b);
  });

  tool('360) مدقق اكتمال الأدلة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل بند — البند | الدليل:\nنشر الشورت | https://youtube.com/shorts/WQkPrawr-8E\nفحص الصوت | -16.05 LUFS'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'دقق الأدلة'); var o = out(s);
    b.onclick = function () { scored(o, L.evidenceAudit(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta76drawerSec')) return;
    var sec = el('div'); sec.id = 'ta76drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 354–360');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta76drawerSec')) clearInterval(iv); }, 500);
})();
