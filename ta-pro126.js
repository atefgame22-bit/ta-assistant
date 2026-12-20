// ta-pro126-v1 — hourly 2026-12-20 Cairo: items 704-710
// 704 ellipsis audit (quality: مدقق علامات الحذف),
// 705 responsive image plan (speed: مخطط الصور المتجاوبة),
// 706 orphan pages audit (browsing: مدقق الصفحات اليتيمة),
// 707 shadow direction audit (production: مدقق اتجاه الظلال),
// 708 volume escalation audit (production: مدقق تصاعد حدة الصوت),
// 709 live landmarks scan (interface: فحص معالم الصفحة حي),
// 710 DOI audit (tools: مدقق أرقام DOI).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro126-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 704) علامات الحذف: نقط كتيرة متلخبطة بتضعف النص وبتخليه شكله مش احترافي
  L.ellipsisAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق النص — المدقق بيقيس علامات الحذف … و... وخلطها'] };
    var proper = (src.match(/…/g) || []).length;
    var dotRuns = src.match(/\.{2,}/g) || [];
    var tripleDots = dotRuns.filter(function (d) { return d.length === 3; }).length;
    var longDots = dotRuns.filter(function (d) { return d.length > 3; }).length;
    var doubleDots = dotRuns.filter(function (d) { return d.length === 2; }).length;
    var sentences = src.split(/[.!؟?؟\n]+/).map(function (s) { return s.trim(); }).filter(Boolean).length;
    var total = proper + dotRuns.length;
    var mixed = proper > 0 && dotRuns.length > 0;
    var densityPenalty = sentences >= 5 && total / sentences > 0.5 ? 2 : 0;
    var score = clamp10(10 - Math.min(longDots * 2, 4) - Math.min(doubleDots, 2) - (mixed ? 2 : 0) - densityPenalty);
    var notes = ['علامات حذف: ' + total + ' — … السليمة: ' + proper + ' — ثلاث نقط: ' + tripleDots + ' — نقطتين: ' + doubleDots + ' — فوق 3 نقط: ' + longDots + ' — جمل: ' + sentences];
    if (longDots) notes.push('🚨 فيه ' + longDots + ' علامة فوق 3 نقط — الحذف 3 نقط أو … بس');
    if (doubleDots) notes.push('⚠️ نقطتان «..» مش علامة حذف — يا نقطة واحدة يا حذف كامل');
    if (mixed) notes.push('⚠️ خلط بين … و... — وحّد الشكل على …');
    if (densityPenalty) notes.push('⚠️ علامات الحذف في أكتر من نص الجمل — النص بقى متردد، قلّلها');
    if (score >= 9) notes.push('✅ علامات الحذف سليمة — موحدة ومحسوبة');
    notes.push('🔧 النص المنظف اتنسخ');
    var cleaned = src.replace(/\.{2,}/g, '…');
    var planText = total ? cleaned : 'مفيش علامات حذف في النص — مفيش تنظيف مطلوب';
    return { ok: true, score: score, total: total, proper: proper, tripleDots: tripleDots, doubleDots: doubleDots, longDots: longDots, mixed: mixed, planText: planText, notes: notes };
  };

  // 705) الصور المتجاوبة: صورة 2400px على موبايل 390px هدر بايتات على الفاضي
  L.responsiveImagePlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل صورة — الصورة | عرض الصورة px | عرض العرض px | الحجم KB: hero | 2400 | 390 | 800'] };
    var imgs = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 4 || !p[0]) return;
      var w = num(p[1]), disp = num(p[2]), kb = num(p[3]);
      if (w === null || disp === null || kb === null || w <= 0 || disp <= 0) return;
      var ratio = w / disp;
      var targetKb = kb * Math.pow(Math.min(disp * 2, w) / w, 2);
      imgs.push({ name: p[0], w: w, disp: disp, kb: kb, ratio: ratio, saving: Math.max(kb - targetKb, 0) });
    });
    if (!imgs.length) return { ok: false, notes: ['محتاج صورة مفهومة على الأقل — hero | 2400 | 390 | 800'] };
    var severe = imgs.filter(function (i) { return i.ratio > 3; });
    var heavy = imgs.filter(function (i) { return i.ratio > 2 && i.ratio <= 3; });
    var totalSaving = imgs.reduce(function (a, i) { return a + i.saving; }, 0);
    var score = clamp10(10 - Math.min(severe.length * 2, 6) - Math.min(heavy.length, 2));
    var notes = ['صور: ' + imgs.length + ' — أكبر من العرض ×3: ' + severe.length + ' — بين ×2 و×3: ' + heavy.length + ' — توفير بنسخة بعرض العرض ×2: ' + r1(totalSaving) + ' KB'];
    severe.slice(0, 3).forEach(function (i) { notes.push('🚨 صورة «' + i.name + '» عرضها ' + i.w + 'px وبتتعرض ' + i.disp + 'px — هدر شديد، وفّر ' + r1(i.saving) + ' KB'); });
    if (heavy.length) notes.push('⚠️ صور بين ×2 و×3 من عرض العرض — نسخة أصغر بتوفّر ' + r1(heavy.reduce(function (a, i) { return a + i.saving; }, 0)) + ' KB');
    if (score >= 9) notes.push('✅ الصور على قد العرض — مفيش هدر');
    notes.push('🔧 وسوم srcset المقترحة اتنسخت');
    var planText = imgs.map(function (i) {
      var widths = [Math.round(i.disp), Math.round(i.disp * 2)].filter(function (w, idx, a) { return w < i.w && a.indexOf(w) === idx; });
      widths.push(i.w);
      return i.name + ': srcset="' + widths.map(function (w) { return i.name + '-' + w + '.jpg ' + w + 'w'; }).join(', ') + '" sizes="' + i.disp + 'px"';
    }).join('\n');
    return { ok: true, score: score, images: imgs.length, severe: severe.length, heavy: heavy.length, totalSaving: r1(totalSaving), planText: planText, notes: notes };
  };

  // 706) الصفحات اليتيمة: صفحة في خريطة الموقع بلا أي رابط داخلي واصل لها محدش هيوصلها
  L.orphanPagesAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل صفحة — الرابط | روابط داخلة: /about | 0'] };
    var pages = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var inc = num(p[1]);
      if (inc === null || inc < 0) return;
      pages.push({ url: p[0], incoming: inc });
    });
    if (!pages.length) return { ok: false, notes: ['محتاج صفحة مفهومة على الأقل — /about | 0'] };
    var orphans = pages.filter(function (p) { return p.incoming === 0; });
    var weak = pages.filter(function (p) { return p.incoming === 1; });
    var score = clamp10(10 - Math.min(orphans.length * 2, 6) - Math.min(weak.length, 2));
    var notes = ['صفحات: ' + pages.length + ' — يتيمة بلا روابط داخلة: ' + orphans.length + ' — ضعيفة برابط واحد: ' + weak.length];
    orphans.slice(0, 4).forEach(function (p) { notes.push('🚨 صفحة يتيمة: ' + p.url + ' — مفيش أي رابط داخلي واصل لها'); });
    weak.slice(0, 3).forEach(function (p) { notes.push('⚠️ صفحة برابط داخلي واحد بس: ' + p.url); });
    if (score >= 9) notes.push('✅ كل الصفحات موصولة — مفيش يتامى');
    notes.push('🔧 خطة ربط الصفحات اليتيمة اتنسخت');
    var hubs = pages.slice().sort(function (a, b) { return b.incoming - a.incoming; }).slice(0, 3).map(function (p) { return p.url; });
    var planLines = orphans.map(function (p) { return 'اربط ' + p.url + ' من: ' + (hubs.length ? hubs.join('، ') : 'الصفحة الرئيسية'); });
    weak.forEach(function (p) { planLines.push('قوّي رابط ' + p.url + ' برابط تاني من صفحة قوية'); });
    var planText = planLines.length ? planLines.join('\n') : 'كل الصفحات موصولة — مفيش ربط مطلوب';
    return { ok: true, score: score, pages: pages.length, orphans: orphans.length, weak: weak.length, planText: planText, notes: notes };
  };

  // 707) اتجاه الظلال: ظل بيقلب يمين وشمال بين المشاهد بيكشف إن الصور متولدة
  L.shadowDirectionAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | اتجاه الظل (يمين/شمال/تحت/بلا): مشهد 1 | يمين'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var d = p[1].toLowerCase();
      var dir = /يمين|right/.test(d) ? 'يمين' : /شمال|يسار|left/.test(d) ? 'شمال' : /تحت|down|وسط/.test(d) ? 'تحت' : /بلا|none|مفيش/.test(d) ? 'بلا' : null;
      if (!dir) return;
      scenes.push({ name: p[0], dir: dir });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — مشهد 1 | يمين'] };
    var flips = [];
    for (var i = 1; i < scenes.length; i++) {
      var a = scenes[i - 1], b = scenes[i];
      if ((a.dir === 'يمين' && b.dir === 'شمال') || (a.dir === 'شمال' && b.dir === 'يمين')) flips.push(b.name);
    }
    var counts = {};
    scenes.forEach(function (s) { counts[s.dir] = (counts[s.dir] || 0) + 1; });
    var dominant = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
    var noShadow = scenes.filter(function (s) { return s.dir === 'بلا'; }).length;
    var score = clamp10(10 - Math.min(flips.length * 3, 6) - Math.min(noShadow, 2));
    var notes = ['مشاهد: ' + scenes.length + ' — قلبات ظل يمين↔شمال: ' + flips.length + ' — بلا ظل: ' + noShadow + ' — الاتجاه الغالب: ' + dominant];
    flips.slice(0, 4).forEach(function (n) { notes.push('🚨 ظل مشهد «' + n + '» قلب عكس اللي قبله — مصدر النور اتنقل فجأة'); });
    if (noShadow) notes.push('⚠️ مشاهد بلا ظل وسط مشاهد بظل — الصورة بتبان مسطحة');
    if (score >= 9) notes.push('✅ الظلال متسقة — مصدر النور ثابت');
    notes.push('🔧 خطة توحيد الظلال اتنسخت');
    var planText = scenes.map(function (s) { return s.name + ': ظل ' + (s.dir === 'بلا' ? dominant + ' (ضيف ظل)' : (flips.indexOf(s.name) >= 0 ? dominant + ' (بدل ' + s.dir + ')' : s.dir)); }).join('\n');
    return { ok: true, score: score, scenes: scenes.length, flips: flips.length, noShadow: noShadow, dominant: dominant, planText: planText, notes: notes };
  };

  // 708) تصاعد حدة الصوت: ذروة أهدى من البداية بتخلي المشاهد يحس إن الفيديو نام
  L.volumeEscalationAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | حدة الصوت dB: مشهد 1 | -20'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var v = num(p[1]);
      if (v === null) return;
      scenes.push({ name: p[0], db: v });
    });
    if (scenes.length < 2) return { ok: false, notes: ['محتاج مشهدين على الأقل — مشهد 1 | -20'] };
    var first = scenes[0], last = scenes[scenes.length - 1];
    var peak = scenes.reduce(function (a, s) { return s.db > a.db ? s : a; }, scenes[0]);
    var peakIdx = scenes.indexOf(peak);
    var quietPeak = peak.db - first.db < 3;
    var earlyPeak = scenes.length >= 4 && peakIdx / (scenes.length - 1) < 0.4;
    var flat = scenes.every(function (s) { return Math.abs(s.db - first.db) <= 1; });
    var score = clamp10(10 - (quietPeak ? 3 : 0) - (earlyPeak ? 2 : 0) - (flat ? 2 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — البداية: ' + r1(first.db) + ' dB — الذروة: ' + r1(peak.db) + ' dB عند «' + peak.name + '» — النهاية: ' + r1(last.db) + ' dB'];
    if (flat) notes.push('🚨 الحدة ثابتة طول الفيديو — مفيش تصاعد، الصوت نايم');
    else if (quietPeak) notes.push('🚨 الذروة أعلى من البداية بأقل من 3 dB — التصاعد مش محسوس');
    if (earlyPeak) notes.push('⚠️ الذروة الصوتية بدري قبل 40% — آخر الفيديو بيهدى على الفاضي');
    if (score >= 9) notes.push('✅ التصاعد الصوتي سليم — الذروة محسوسة ومتأخرة');
    notes.push('🔧 منحنى الحدة المقترح اتنسخ');
    var planText = scenes.map(function (s, i) {
      var t = scenes.length > 1 ? i / (scenes.length - 1) : 0;
      var target = first.db + (peak.db - first.db < 3 ? 6 : peak.db - first.db) * Math.min(t / 0.8, 1);
      return s.name + ': ' + r1(target) + ' dB (من ' + r1(s.db) + ')';
    }).join('\n');
    return { ok: true, score: score, scenes: scenes.length, peakScene: peak.name, quietPeak: quietPeak, earlyPeak: earlyPeak, flat: flat, planText: planText, notes: notes };
  };

  // 709) معالم الصفحة: بلا main قارئ الشاشة بيضيع، وmain مكرر بيبوّظ التنقل
  L.liveLandmarksScan = function (samples) {
    if (!samples || typeof samples !== 'object') return { ok: false, notes: ['الفحص بيشتغل على معالم الصفحة الحية'] };
    var main = samples.main || 0, nav = samples.nav || 0, header = samples.header || 0, footer = samples.footer || 0;
    var problems = [];
    if (main === 0) problems.push('مفيش <main> — قارئ الشاشة مش لاقي المحتوى الرئيسي');
    if (main > 1) problems.push(main + ' عناصر <main> — لازم واحد بس');
    if (nav === 0) problems.push('مفيش <nav> — روابط التنقل مش متعلمة كمعلم');
    if (header === 0) problems.push('مفيش <header> — رأس الصفحة مش معلّم');
    if (footer === 0) problems.push('مفيش <footer> — تذييل الصفحة مش معلّم');
    var score = clamp10(10 - (main === 0 ? 4 : 0) - (main > 1 ? 3 : 0) - (nav === 0 ? 2 : 0) - (header === 0 ? 1 : 0) - (footer === 0 ? 1 : 0));
    var notes = ['معالم — main: ' + main + ' — nav: ' + nav + ' — header: ' + header + ' — footer: ' + footer];
    problems.forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ المعالم سليمة — قارئ الشاشة يقدر يتنقل');
    notes.push('🔧 قائمة إصلاح المعالم اتنسخت');
    var planText = problems.length ? problems.map(function (p) { return 'صلّح: ' + p; }).join('\n') : 'المعالم سليمة — main واحد وnav وheader وfooter موجودين';
    return { ok: true, score: score, main: main, nav: nav, header: header, footer: footer, problems: problems.length, planText: planText, notes: notes };
  };

  // 710) أرقام DOI: صيغة غلط بتقطع رابط البحث نهائيًا
  L.doiAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['سطر لكل DOI — مثال: 10.1000/xyz123'] };
    var tokens = src.split(/[\n,،]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['محتاج DOI واحد على الأقل — 10.1000/xyz123'] };
    var valid = 0, invalid = 0, dupes = 0, bad = [], seen = {}, canonicals = [];
    tokens.forEach(function (tk) {
      var t = digits(tk).replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '').trim();
      var okFmt = /^10\.\d{4,9}\/[^\s]+$/.test(t);
      if (!okFmt) { invalid++; bad.push('«' + tk + '»: صيغة غلط — DOI بيبدأ 10. ورقم مسجّل 4–9 أرقام وشرطة مائلة ولاحقة'); return; }
      valid++;
      var canon = 'https://doi.org/' + t;
      if (seen[t.toLowerCase()]) { dupes++; bad.push('«' + tk + '»: مكرر'); }
      else canonicals.push(canon);
      seen[t.toLowerCase()] = true;
    });
    var score = clamp10(10 - Math.min(invalid * 2, 6) - Math.min(dupes * 2, 4));
    var notes = ['أرقام DOI: ' + tokens.length + ' — صالحة: ' + valid + ' — غير صالحة: ' + invalid + ' — مكررة: ' + dupes];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (score >= 9) notes.push('✅ أرقام DOI سليمة — كلها بصيغة قابلة للحل');
    notes.push('🔧 الروابط الموحدة اتنسخت');
    var planText = canonicals.length ? canonicals.join('\n') : 'مفيش DOI صالح — راجع الصيغة 10.xxxx/لاحقة';
    return { ok: true, score: score, total: tokens.length, valid: valid, invalid: invalid, dupes: dupes, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta126panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 704–710'); h.style.flex = '1';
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

  tool('704) مدقق علامات الحذف (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nوقف الولد عند الباب… ثم دخل.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الحذف'); var o = out(s);
    b.onclick = function () { var r = L.ellipsisAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'النص المنظف اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('705) مخطط الصور المتجاوبة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صورة — الصورة | عرضها | عرض العرض | KB:\nhero | 2400 | 390 | 800'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط الصور'); var o = out(s);
    b.onclick = function () { var r = L.responsiveImagePlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'وسوم srcset اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('706) مدقق الصفحات اليتيمة (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صفحة — الرابط | روابط داخلة:\n/about | 0'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق اليتيمة'); var o = out(s);
    b.onclick = function () { var r = L.orphanPagesAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الربط اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('707) مدقق اتجاه الظلال (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | اتجاه الظل:\nمشهد 1 | يمين\nمشهد 2 | شمال'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الظلال'); var o = out(s);
    b.onclick = function () { var r = L.shadowDirectionAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة توحيد الظلال اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('708) مدقق تصاعد حدة الصوت (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | الحدة dB:\nمشهد 1 | -20\nمشهد 2 | -14'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التصاعد'); var o = out(s);
    b.onclick = function () { var r = L.volumeEscalationAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'منحنى الحدة اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('709) فحص معالم الصفحة على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص المعالم'); var o = out(s);
    b.onclick = function () {
      var samples = {
        main: document.querySelectorAll('main, [role="main"]').length,
        nav: document.querySelectorAll('nav, [role="navigation"]').length,
        header: document.querySelectorAll('header, [role="banner"]').length,
        footer: document.querySelectorAll('footer, [role="contentinfo"]').length
      };
      var r = L.liveLandmarksScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح المعالم اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('710) مدقق أرقام DOI (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل DOI:\n10.1000/xyz123'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق DOI'); var o = out(s);
    b.onclick = function () { var r = L.doiAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الروابط الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta126drawerSec')) return;
    var sec = el('div'); sec.id = 'ta126drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 704–710');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta126drawerSec')) clearInterval(iv); }, 500);
})();
