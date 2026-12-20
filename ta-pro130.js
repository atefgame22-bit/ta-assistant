// ta-pro130-v1 — hourly 2026-12-20 Cairo: items 732-738
// 732 inverted pyramid audit (quality: مدقق الأهم أولًا),
// 733 unused JS plan (speed: مخطط إزالة JavaScript غير المستخدم),
// 734 robots.txt audit (browsing: مدقق ملف robots),
// 735 final shot hold audit (production: مدقق قعود اللقطة الختامية),
// 736 reveal timing audit (production: مدقق توقيت الكشف),
// 737 live required field scan (interface: فحص الحقول الإلزامية حي),
// 738 percent format audit (tools: مدقق صيغ النسب المئوية).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro130-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 732) الأهم أولًا: نص بيبدأ بالتفاصيل وبيخبي الخلاصة في الآخر بيخسر القارئ
  L.invertedPyramidAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق النص — المدقق بيقيس مكان الخلاصة في النص'] };
    var sentences = src.split(/[.!؟?؟\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (sentences.length < 3) return { ok: false, notes: ['محتاج 3 جمل على الأقل عشان يقيس ترتيب الأهمية'] };
    var conclusionHints = /(الخلاصة|النتيجة|باختصار|في النهاية|المهم أن|الأهم|لذلك|إذن|الهدف|المطلوب)/;
    var firstIdx = -1;
    sentences.forEach(function (s, i) { if (firstIdx < 0 && conclusionHints.test(s)) firstIdx = i; });
    var position = firstIdx < 0 ? -1 : firstIdx / (sentences.length - 1);
    var buried = firstIdx >= 0 && position > 0.6;
    var missing = firstIdx < 0;
    var firstWords = sentences[0].split(/\s+/).length;
    var score = clamp10(10 - (buried ? 4 : 0) - (missing ? 3 : 0) - (firstWords > 25 ? 2 : 0));
    var notes = ['جمل: ' + sentences.length + ' — أول خلاصة/هدف عند الجملة: ' + (firstIdx < 0 ? 'غايبة' : (firstIdx + 1) + ' (' + Math.round(position * 100) + '%)') + ' — كلمات أول جملة: ' + firstWords];
    if (buried) notes.push('🚨 الخلاصة مدفونة بعد 60% من النص — القارئ بيزهق قبل ما يوصلها');
    if (missing) notes.push('⚠️ مفيش خلاصة أو هدف معلن في النص — القارئ مش عارف المطلوب');
    if (firstWords > 25) notes.push('⚠️ أول جملة فوق 25 كلمة — البداية تقيلة قبل أي معلومة');
    if (score >= 9) notes.push('✅ الأهم أولًا — الخلاصة بدري وواضحة');
    notes.push('🔧 ترتيب مقترح اتنسخ');
    var planText;
    if (buried) {
      var reordered = [sentences[firstIdx]].concat(sentences.filter(function (_, i) { return i !== firstIdx; }));
      planText = reordered.join('. ') + '.';
    } else if (missing) {
      planText = 'ابدأ بجملة هدف: «المطلوب: …» قبل التفاصيل — النص الحالي بلا خلاصة معلنة';
    } else {
      planText = 'الترتيب سليم — الخلاصة بدري';
    }
    return { ok: true, score: score, sentences: sentences.length, conclusionAt: firstIdx + 1, buried: buried, missing: missing, planText: planText, notes: notes };
  };

  // 733) JavaScript غير المستخدم: كود بيتحمل وبيتنفذ على الفاضي في كل زيارة
  L.unusedJsPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل ملف — الملف | الكلي KB | المستخدم KB: app.js | 300 | 60'] };
    var files = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var total = num(p[1]), used = num(p[2]);
      if (total === null || used === null || total <= 0) return;
      files.push({ name: p[0], total: total, used: used, saving: Math.max(total - used, 0), usePct: used / total });
    });
    if (!files.length) return { ok: false, notes: ['محتاج ملف مفهوم على الأقل — app.js | 300 | 60'] };
    var wasteful = files.filter(function (f) { return f.usePct < 0.3; });
    var low = files.filter(function (f) { return f.usePct >= 0.3 && f.usePct <= 0.6; });
    var totalSaving = files.reduce(function (a, f) { return a + f.saving; }, 0);
    var score = clamp10(10 - Math.min(wasteful.length * 2, 6) - Math.min(low.length, 2));
    var notes = ['ملفات JS: ' + files.length + ' — استخدام تحت 30%: ' + wasteful.length + ' — بين 30 و60%: ' + low.length + ' — توفير الحذف: ' + r1(totalSaving) + ' KB'];
    wasteful.slice(0, 3).forEach(function (f) { notes.push('🚨 ملف «' + f.name + '» بيستخدم ' + Math.round(f.usePct * 100) + '% بس — وفّر ' + r1(f.saving) + ' KB بحذف الميت أو التأجيل'); });
    if (low.length) notes.push('⚠️ ملفات استخدامها 30–60% — تقسيمها بيوفّر ' + r1(low.reduce(function (a, f) { return a + f.saving; }, 0)) + ' KB');
    if (score >= 9) notes.push('✅ JavaScript مستخدم — مفيش كود ميت تقيل');
    notes.push('🔧 خطة حذف الكود الميت اتنسخت');
    var planText = files.slice().sort(function (a, b) { return b.saving - a.saving; }).map(function (f) { return f.name + ': من ' + r1(f.total) + ' إلى ' + r1(f.used) + ' KB — توفير ' + r1(f.saving) + ' KB'; }).join('\n');
    return { ok: true, score: score, files: files.length, wasteful: wasteful.length, low: low.length, totalSaving: r1(totalSaving), planText: planText, notes: notes };
  };

  // 734) ملف robots: سطر Disallow غلط بيقفل الموقع كله عن محركات البحث
  L.robotsAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق محتوى robots.txt — User-agent وDisallow وSitemap'] };
    var ls = lines(src).filter(function (l) { return l.indexOf('#') !== 0; });
    var agents = ls.filter(function (l) { return /^user-agent\s*:/i.test(l); });
    var disallows = ls.filter(function (l) { return /^disallow\s*:/i.test(l); }).map(function (l) { return l.replace(/^disallow\s*:\s*/i, '').trim(); });
    var allows = ls.filter(function (l) { return /^allow\s*:/i.test(l); });
    var sitemaps = ls.filter(function (l) { return /^sitemap\s*:/i.test(l); });
    var blocksAll = disallows.indexOf('/') >= 0;
    var seen = {}, dupes = 0;
    disallows.forEach(function (d) { if (seen[d]) dupes++; seen[d] = true; });
    var relativeSitemap = sitemaps.filter(function (s) { return !/^sitemap\s*:\s*https?:\/\//i.test(s); });
    var score = clamp10(10 - (blocksAll ? 6 : 0) - (agents.length === 0 ? 3 : 0) - Math.min(dupes, 2) - (sitemaps.length === 0 ? 1 : 0) - Math.min(relativeSitemap.length, 2));
    var notes = ['User-agent: ' + agents.length + ' — Disallow: ' + disallows.length + ' — Allow: ' + allows.length + ' — Sitemap: ' + sitemaps.length + ' — بيقفل الكل: ' + (blocksAll ? 'أيوه' : 'لا') + ' — Disallow مكرر: ' + dupes];
    if (blocksAll) notes.push('🚨 Disallow: / بيقفل الموقع كله عن محركات البحث — لو مش مقصود احذفه فورًا');
    if (!agents.length) notes.push('🚨 مفيش User-agent — الملف بلا صاحب، القواعد مش هتتطبق');
    if (!sitemaps.length) notes.push('⚠️ مفيش سطر Sitemap — محرك البحث بيدوّر على الخريطة لوحده');
    relativeSitemap.slice(0, 2).forEach(function (s) { notes.push('🚨 Sitemap نسبي بلا https://: ' + s); });
    if (score >= 9) notes.push('✅ ملف robots سليم — قواعد واضحة وخريطة مربوطة');
    notes.push('🔧 إصلاحات robots اتنسخت');
    var fixes = [];
    if (blocksAll) fixes.push('احذف سطر Disallow: / أو قيّده بمسار معين');
    if (!agents.length) fixes.push('ضيف في الأول: User-agent: *');
    if (dupes) fixes.push('احذف سطور Disallow المكررة (' + dupes + ')');
    if (!sitemaps.length) fixes.push('ضيف: Sitemap: https://example.com/sitemap.xml');
    relativeSitemap.forEach(function (s) { fixes.push('حوّل Sitemap لرابط مطلق https://: ' + s); });
    var planText = fixes.length ? fixes.join('\n') : 'ملف robots سليم — مفيش إصلاح مطلوب';
    return { ok: true, score: score, agents: agents.length, disallows: disallows.length, sitemaps: sitemaps.length, blocksAll: blocksAll, dupes: dupes, planText: planText, notes: notes };
  };

  // 735) قعود اللقطة الختامية: لقطة أخيرة بتطير بسرعة المشاهد ما بيلحقش يحس بالنهاية
  L.finalShotHoldAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | المدة ث: مشهد 1 | 5'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var d = num(p[1]);
      if (d === null || d < 0) return;
      scenes.push({ name: p[0], dur: d });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — مشهد 1 | 5'] };
    var last = scenes[scenes.length - 1];
    var total = scenes.reduce(function (a, s) { return a + s.dur; }, 0);
    var tooShort = last.dur < 1.5;
    var tooLong = last.dur > 4;
    var abrupt = scenes.length >= 2 && scenes[scenes.length - 2].dur > 0 && last.dur < scenes[scenes.length - 2].dur * 0.3 && last.dur < 2;
    var score = clamp10(10 - (tooShort ? 4 : 0) - (tooLong ? 2 : 0) - (abrupt ? 2 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — المدة الكلية: ' + r1(total) + ' ث — اللقطة الختامية «' + last.name + '»: ' + r1(last.dur) + ' ث'];
    if (tooShort) notes.push('🚨 اللقطة الختامية تحت 1.5 ث — النهاية بتطير قبل ما المشاهد يحس بيها');
    if (tooLong) notes.push('⚠️ اللقطة الختامية فوق 4 ث — قعود طويل بيملّل، إلا لو مقصود للوب');
    if (abrupt) notes.push('⚠️ الختامية أقصر من ثلث اللي قبلها — قطع مفاجئ');
    if (score >= 9) notes.push('✅ قعود الختامية مضبوط — نهاية محسوسة');
    notes.push('🔧 المدة المقترحة اتنسخت');
    var planText = last.name + ': ' + r1(Math.max(Math.min(last.dur, 3), 2)) + ' ث (من ' + r1(last.dur) + ') — قعود بين ثانيتين و3';
    return { ok: true, score: score, scenes: scenes.length, lastDur: r1(last.dur), tooShort: tooShort, tooLong: tooLong, abrupt: abrupt, planText: planText, notes: notes };
  };

  // 736) توقيت الكشف: كشف السر بدري بيقتل التشويق، ومتأخر قوي بيضيّع الذروة
  L.revealTimingAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | المدة ث | كشف؟ (أيوه/لا): مشهد 1 | 10 | لا'] };
    var scenes = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var d = num(p[1]);
      if (d === null || d < 0) return;
      scenes.push({ name: p[0], dur: d, reveal: /أيوه|ايوه|نعم|yes|true|كشف/i.test(p[2]) });
    });
    if (!scenes.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — مشهد 1 | 10 | لا'] };
    var total = scenes.reduce(function (a, s) { return a + s.dur; }, 0);
    if (total <= 0) return { ok: false, notes: ['المدد كلها صفر — المدقق محتاج مدد حقيقية'] };
    var revealIdx = -1, acc = 0, revealAt = -1;
    scenes.forEach(function (s, i) { if (revealIdx < 0 && s.reveal) { revealIdx = i; revealAt = (acc + s.dur / 2) / total; } acc += s.dur; });
    var missing = revealIdx < 0;
    var early = !missing && revealAt < 0.5;
    var late = !missing && revealAt > 0.9;
    var score = clamp10(10 - (missing ? 4 : 0) - (early ? 3 : 0) - (late ? 2 : 0));
    var notes = ['مشاهد: ' + scenes.length + ' — الكشف عند: ' + (missing ? 'غايب' : Math.round(revealAt * 100) + '% في «' + scenes[revealIdx].name + '»')];
    if (missing) notes.push('🚨 مفيش كشف أصلًا — الحكاية بلا ذروة معرفة');
    if (early) notes.push('🚨 الكشف قبل 50% — السر اتحرق بدري والباقي تحصيل حاصل');
    if (late) notes.push('⚠️ الكشف بعد 90% — الذروة مضغوطة في آخر لحظة');
    if (score >= 9) notes.push('✅ توقيت الكشف مضبوط — في الثلث الأخير');
    notes.push('🔧 خطة نقل الكشف اتنسخت');
    var planText = missing ? 'ضيف مشهد كشف عند 70–80% من المدة' : early ? 'انقل الكشف من «' + scenes[revealIdx].name + '» لمشهد عند 70–80% — وزّع تلميحات قبله' : late ? 'قدّم الكشف شوية من «' + scenes[revealIdx].name + '» عشان الذروة تاخد نَفَس' : 'توقيت الكشف سليم — مفيش نقل مطلوب';
    return { ok: true, score: score, scenes: scenes.length, revealAt: missing ? -1 : r1(revealAt * 100), missing: missing, early: early, late: late, planText: planText, notes: notes };
  };

  // 737) الحقول الإلزامية: حقل مطلوب بلا نجمة ولا aria-required المستخدم بيكتشف بعد الإرسال
  L.liveRequiredFieldScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على حقول الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش حقول في الصفحة دي'] };
    var required = samples.filter(function (s) { return s.required; });
    var unmarked = required.filter(function (s) { return !s.marked; });
    var ariaOnly = required.filter(function (s) { return s.ariaRequired && !s.visualMark; });
    var score = clamp10(10 - Math.min(unmarked.length * 2, 6) - Math.min(ariaOnly.length, 2));
    var problems = [];
    unmarked.forEach(function (s) { problems.push(s.id + ': حقل إلزامي بلا نجمة ولا aria-required — المستخدم بيكتشف بعد الإرسال'); });
    ariaOnly.forEach(function (s) { problems.push(s.id + ': إلزامي بـ aria بس بلا علامة بصرية — المبصر ما يعرفش'); });
    var notes = ['حقول: ' + samples.length + ' — إلزامية: ' + required.length + ' — بلا أي علامة: ' + unmarked.length + ' — aria بس بلا علامة بصرية: ' + ariaOnly.length];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ الحقول الإلزامية معلّمة — المستخدم عارف المطلوب قبل الإرسال');
    notes.push('🔧 قائمة إصلاح العلامات اتنسخت');
    var planText = problems.length ? problems.map(function (p) { return 'ضيف نجمة * في التسمية وaria-required="true": ' + p; }).join('\n') : 'الحقول الإلزامية معلّمة — مفيش إصلاح مطلوب';
    return { ok: true, score: score, total: samples.length, required: required.length, unmarked: unmarked.length, ariaOnly: ariaOnly.length, planText: planText, notes: notes };
  };

  // 738) صيغ النسب: خلط ٪ و% ونسبة فوق 100 بلا سياق بتلخبط القارئ
  L.percentFormatAudit = function (text) {
    var src = digits(String(text || ''));
    if (!src.trim()) return { ok: false, notes: ['الصق النص — المدقق بيقيس صيغ النسب المئوية'] };
    var arabicSign = (String(text || '').match(/٪/g) || []).length;
    var westernSign = (String(text || '').match(/%/g) || []).length;
    var percents = src.match(/(\d+(?:[.,]\d+)?)\s*[%٪]/g) || [];
    var over100 = percents.filter(function (p) { return parseFloat(p) > 100; });
    var spaced = (src.match(/\d\s+[%٪]/g) || []).length;
    var mixed = arabicSign > 0 && westernSign > 0;
    var score = clamp10(10 - (mixed ? 3 : 0) - Math.min(over100.length * 2, 4) - Math.min(spaced, 2));
    var notes = ['نسب مئوية: ' + percents.length + ' — علامة ٪ عربية: ' + arabicSign + ' — علامة % غربية: ' + westernSign + ' — فوق 100%: ' + over100.length + ' — مسافة قبل العلامة: ' + spaced];
    if (mixed) notes.push('🚨 خلط ٪ و% في نفس النص — وحّد العلامة');
    over100.slice(0, 3).forEach(function (p) { notes.push('⚠️ نسبة فوق 100% «' + p.trim() + '» — اتأكد إن السياق بيبررها (نمو مثلًا)'); });
    if (spaced) notes.push('⚠️ مسافة قبل علامة النسبة — العلامة بتلزق في الرقم');
    if (score >= 9) notes.push('✅ صيغ النسب موحدة');
    notes.push('🔧 النسب الموحدة اتنسخت');
    var planText = percents.length ? percents.map(function (p) { return p.replace(/\s+/g, '').replace('%', '٪'); }).join('\n') : 'مفيش نسب مئوية في النص';
    return { ok: true, score: score, percents: percents.length, mixed: mixed, over100: over100.length, spaced: spaced, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta130panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 732–738'); h.style.flex = '1';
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

  tool('732) مدقق الأهم أولًا (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nالمطلوب: إرسال التقرير اليوم. التفاصيل كالتالي…'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الترتيب'); var o = out(s);
    b.onclick = function () { var r = L.invertedPyramidAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الترتيب المقترح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('733) مخطط إزالة JavaScript غير المستخدم (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ملف — الملف | الكلي | المستخدم KB:\napp.js | 300 | 60'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط الحذف'); var o = out(s);
    b.onclick = function () { var r = L.unusedJsPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الحذف اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('734) مدقق ملف robots.txt (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق robots.txt:\nUser-agent: *\nDisallow: /admin/\nSitemap: https://example.com/sitemap.xml'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق robots'); var o = out(s);
    b.onclick = function () { var r = L.robotsAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الإصلاحات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('735) مدقق قعود اللقطة الختامية (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | المدة ث:\nمشهد 1 | 10\nالختام | 2.5'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الختامية'); var o = out(s);
    b.onclick = function () { var r = L.finalShotHoldAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المدة المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('736) مدقق توقيت الكشف (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | المدة | كشف؟:\nمشهد 1 | 10 | لا\nمشهد 2 | 10 | أيوه'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الكشف'); var o = out(s);
    b.onclick = function () { var r = L.revealTimingAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة النقل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('737) فحص الحقول الإلزامية على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الإلزامية'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta130drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      var fields = document.querySelectorAll('input, select, textarea');
      for (var i = 0; i < fields.length && samples.length < 60; i++) {
        var f = fields[i];
        if (skip(f)) continue;
        var required = !!f.required || (f.getAttribute && f.getAttribute('aria-required') === 'true');
        var ariaRequired = f.getAttribute && f.getAttribute('aria-required') === 'true';
        var labelText = '';
        if (f.id) { var lb = document.querySelector('label[for="' + f.id + '"]'); if (lb) labelText = lb.textContent || ''; }
        if (!labelText && f.closest) { var wrapLb = f.closest('label'); if (wrapLb) labelText = wrapLb.textContent || ''; }
        var visualMark = /\*|مطلوب|إلزامي/.test(labelText);
        samples.push({ id: f.id || (f.tagName.toLowerCase() + '-' + (i + 1)), required: required, ariaRequired: ariaRequired, visualMark: visualMark, marked: ariaRequired || visualMark });
      }
      var r = L.liveRequiredFieldScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة إصلاح العلامات اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('738) مدقق صيغ النسب المئوية (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nزادت المشاهدات 40٪ هذا الأسبوع.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق النسب'); var o = out(s);
    b.onclick = function () { var r = L.percentFormatAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'النسب الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta130drawerSec')) return;
    var sec = el('div'); sec.id = 'ta130drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 732–738');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta130drawerSec')) clearInterval(iv); }, 500);
})();
