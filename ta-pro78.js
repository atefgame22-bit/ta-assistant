// ta-pro78-v1 — hourly 2026-12-17 06:26 Cairo: items 368-374
// 368 table totals audit (quality: مدقق مجاميع الجداول),
// 369 image compression planner (speed: مخطط ضغط الصور),
// 370 query-param analyzer (browsing: محلل باراميترات الرابط),
// 371 cut-rhythm audit (production: مدقق إيقاع القص),
// 372 phrase-repetition audit (production: مدقق تكرار العبارات),
// 373 live accessible-name audit (interface: فحص تسمية الأزرار والروابط على الجهاز),
// 374 proper-name consistency audit (quality: مدقق اتساق أسماء الأعلام).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro78-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }

  // 368) مجاميع الجداول: مجموع معلن ما بيساويش جمع الصفوف بيكذّب التقرير كله
  L.tableTotals = function (text) {
    var ls = lines(text);
    if (ls.length < 2) return { ok: false, notes: ['الصق الجدول — سطر لكل صف بصيغة: الاسم | القيمة، وآخر سطر: المجموع | الرقم المعلن'] };
    var rows = []; var stated = null;
    ls.forEach(function (ln) {
      var parts = ln.split('|');
      var v = num(parts.length > 1 ? parts.slice(1).join('|') : ln);
      if (v === null) return;
      var name = parts.length > 1 ? parts[0].trim() : '';
      if (/مجموع|الإجمالي|اجمالي|total/i.test(name)) stated = v;
      else rows.push({ name: name || ('صف ' + (rows.length + 1)), value: v });
    });
    if (rows.length < 2) return { ok: false, notes: ['محتاج صفين على الأقل + سطر المجموع المعلن عشان الفحص يبقى له معنى'] };
    if (stated === null) return { ok: false, notes: ['ما لقيتش سطر المجموع المعلن — اكتبه بصيغة: المجموع | الرقم'] };
    var sum = rows.reduce(function (a, r) { return a + r.value; }, 0);
    var diff = r2(stated - sum);
    var tol = rows.length * 0.5; // rounding slack only: half a unit per row, never a % of the total
    var okEq = Math.abs(diff) <= tol;
    var pct = sum !== 0 ? r1(diff / sum * 100) : 0;
    var score = okEq ? (diff === 0 ? 10 : 9) : clamp10(10 - Math.min(8, Math.abs(pct) * 2));
    var notes = ['صفوف: ' + rows.length + ' — جمعها الفعلي: ' + r2(sum) + ' — المجموع المعلن: ' + r2(stated) + ' — الفرق: ' + diff + ' (' + pct + '%)'];
    if (okEq && diff === 0) notes.push('✅ المجموع المعلن بيساوي جمع الصفوف بالظبط — الجدول بيجمع صح');
    else if (okEq) notes.push('✅ الفرق جوه حدود التقريب المسموحة (' + r2(tol) + ') — غالبًا تقريب صفوف، بس اذكره في التقرير');
    else notes.push('❌ المجموع المعلن غلط بـ' + diff + ' — راجع صف صف: رقم منسي أو مكرر أو علامة عشرية ضايعة');
    var matchRow = rows.filter(function (r) { return Math.abs(Math.abs(diff) - Math.abs(r.value)) <= tol; })[0];
    if (!okEq && matchRow) notes.push('🔍 الفرق بيساوي قيمة «' + matchRow.name + '» (' + matchRow.value + ') — شكله اتنسى من الجمع أو اتحسب مرتين');
    return { ok: true, score: score, rows: rows.length, sum: r2(sum), stated: r2(stated), diff: diff, pct: pct, okEq: okEq, notes: notes };
  };

  // 369) ضغط الصور: صورة ٤٠٠٠ بكسل معروضة في ٣٩٠ بتهدر بايتات كل زيارة
  L.imageCompress = function (text, targetText) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق الصور — سطر لكل صورة بصيغة: الاسم | الحجم KB | العرض px'] };
    var target = num(targetText); if (target === null || target < 100 || target > 4000) target = 780;
    var imgs = []; var totalKB = 0; var newTotalKB = 0;
    ls.forEach(function (ln) {
      var parts = ln.split('|');
      if (parts.length < 3) return;
      var kb = num(parts[1]); var w = num(parts[2]);
      if (kb === null || w === null || kb <= 0 || w <= 0) return;
      var ratio = Math.min(1, target / w);
      var est = Math.max(8, Math.round(kb * ratio * ratio * 0.8)); // area scale + webp-ish gain
      imgs.push({ name: parts[0].trim(), kb: kb, w: w, est: est, saved: Math.max(0, kb - est) });
      totalKB += kb; newTotalKB += est;
    });
    if (!imgs.length) return { ok: false, notes: ['ما لقيتش صور مفهومة — الصيغة: الاسم | الحجم KB | العرض px'] };
    var savedKB = totalKB - newTotalKB;
    var savedPct = totalKB ? r1(savedKB / totalKB * 100) : 0;
    var secsSaved = r2(savedKB * 8 / 10000);
    var score = clamp10(4 + (savedPct >= 60 ? 4 : savedPct >= 40 ? 3 : savedPct >= 20 ? 2 : 1) + (imgs.some(function (i) { return i.w > target * 2; }) ? 2 : 0));
    var notes = ['صور: ' + imgs.length + ' — الحجم الحالي: ' + Math.round(totalKB) + ' KB — بعد التصغير لـ' + target + 'px: ~' + Math.round(newTotalKB) + ' KB'];
    notes.push('💾 توفير: ' + Math.round(savedKB) + ' KB (' + savedPct + '%) — و' + secsSaved + ' ثانية من كل تحميل على 10 Mbps');
    imgs.slice().sort(function (a, b) { return b.saved - a.saved; }).slice(0, 5).forEach(function (i) {
      notes.push('🖼️ ' + i.name + ': ' + Math.round(i.kb) + ' KB @' + Math.round(i.w) + 'px ← ~' + i.est + ' KB' + (i.w > target * 2 ? ' — أكبر من العرض بأكتر من الضعف' : ''));
    });
    if (savedPct < 15) notes.push('ℹ️ الصور أصلًا قريبة من حجم العرض — الضغط هنا مكسبه صغير، ركّز على عدد الصور فوق الشاشة');
    else notes.push('✅ صغّر لعرض ' + target + 'px (ضعف شاشة الموبايل للحدة) وحوّل WebP — التقدير تقريبي والقياس بعد التحويل هو الحكم');
    return { ok: true, score: score, imgs: imgs.length, totalKB: Math.round(totalKB), newTotalKB: Math.round(newTotalKB), savedKB: Math.round(savedKB), savedPct: savedPct, secsSaved: secsSaved, notes: notes };
  };

  // 370) باراميترات الرابط: تتبع وجلسات ملزوقة في رابط بيتنشر بتسرّب وبتطوّل
  var TRACK = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid', 'msclkid', 'ref', 'ref_src', 'igshid', 'si', 'feature'];
  var SESSIONY = ['sid', 'session', 'sessionid', 'token', 'auth', 'key', 'access_token'];
  L.queryParams = function (text) {
    var raw = String(text || '');
    var m = raw.match(/https?:\/\/[^\s]+|www\.[^\s]+/i);
    if (!m) return { ok: false, notes: ['الصق رابط واحد — التحليل بيفرز باراميتراته: تتبع ولا جلسة ولا محتوى'] };
    var link = m[0].replace(/[.,،؛:!?؟)\]]+$/, '');
    var u;
    try { u = new URL(/^www\./i.test(link) ? 'https://' + link : link); } catch (e) { return { ok: false, notes: ['الرابط مش بيتحلل — صلّح صياغته الأول (أداة 363)'] }; }
    var params = [];
    u.searchParams.forEach(function (v, k) { params.push({ key: k, value: v }); });
    var track = params.filter(function (p) { return TRACK.indexOf(p.key.toLowerCase()) >= 0; });
    var sess = params.filter(function (p) { return SESSIONY.indexOf(p.key.toLowerCase()) >= 0; });
    var content = params.filter(function (p) { return TRACK.indexOf(p.key.toLowerCase()) < 0 && SESSIONY.indexOf(p.key.toLowerCase()) < 0; });
    var clean = new URL(u.toString());
    track.concat(sess).forEach(function (p) { clean.searchParams.delete(p.key); });
    var cleanStr = clean.toString();
    var score = clamp10(10 - Math.min(4, track.length) - (sess.length ? 5 : 0));
    var notes = ['باراميترات: ' + params.length + ' — تتبع: ' + track.length + ' — جلسة/مفاتيح: ' + sess.length + ' — محتوى: ' + content.length];
    if (track.length) notes.push('🕵️ تتبع: ' + track.map(function (p) { return p.key; }).join('، ') + ' — شيله قبل النشر، بيطوّل الرابط وبيكشف مصدر الزيارة');
    if (sess.length) notes.push('🚨 باراميتر جلسة/مفتاح (' + sess.map(function (p) { return p.key; }).join('، ') + ') — نشر الرابط ده ممكن يسرّب جلسة؛ ما تنشرهوش أبدًا');
    if (content.length) notes.push('✅ محتوى لازم يفضل: ' + content.map(function (p) { return p.key + '=' + p.value.slice(0, 24); }).join('، '));
    if (!params.length) notes.push('✅ رابط نضيف من غير أي باراميترات — جاهز للنشر');
    else notes.push('🧹 النسخة النضيفة اتنسخت: ' + cleanStr.slice(0, 90) + (cleanStr.length > 90 ? '…' : ''));
    return { ok: true, score: score, total: params.length, track: track.length, sess: sess.length, content: content.length, clean: cleanStr, notes: notes };
  };

  // 371) إيقاع القص: لقطة طويلة بلا قص بتنيّم، وقصات خاطفة ورا بعض بتتعب
  L.cutRhythm = function (text) {
    var ls = lines(text);
    if (ls.length < 4) return { ok: false, notes: ['الصق مدد اللقطات — رقم بالثواني في كل سطر (أو: النوع | الثواني)'] };
    var durs = [];
    ls.forEach(function (ln) {
      var parts = ln.split('|');
      var v = num(parts.length > 1 ? parts.slice(1).join('|') : ln);
      if (v !== null && v > 0) durs.push(v);
    });
    if (durs.length < 4) return { ok: false, notes: ['محتاج ٤ لقطات على الأقل بمدد صالحة'] };
    var total = durs.reduce(function (a, b) { return a + b; }, 0);
    var avg = r1(total / durs.length);
    var long = durs.filter(function (d) { return d > 6; });
    var flash = durs.filter(function (d) { return d < 1; });
    var maxD = Math.max.apply(null, durs);
    var cutsPer10 = total ? r1(durs.length / total * 10) : 0;
    var score = clamp10(10 - Math.min(4, long.length * 2) - Math.min(3, flash.length) - (avg > 5 ? 2 : avg < 1.5 ? 2 : 0));
    var notes = ['لقطات: ' + durs.length + ' — الزمن الكلي: ' + r1(total) + ' ث — متوسط اللقطة: ' + avg + ' ث — قصات لكل ١٠ ثوانٍ: ' + cutsPer10];
    notes.push('⏱️ أطول لقطة: ' + maxD + ' ث — لقطات فوق ٦ ثوانٍ: ' + long.length + ' — لقطات خاطفة تحت ثانية: ' + flash.length);
    if (long.length) notes.push('⚠️ ' + long.length + ' لقطة فوق ٦ ثوانٍ بلا قص — العين هتسرح؛ اقسمها أو حرّك الكاميرا جواها (المستهدف ٣–٦ ثوانٍ)');
    if (flash.length >= 2) notes.push('⚠️ لقطات خاطفة متكررة تحت ثانية — الإيقاع بقى عصبي؛ خلي الخاطفة للحظات الصدمة بس');
    if (avg >= 2.5 && avg <= 5 && !long.length) notes.push('✅ الإيقاع في المنطقة الصحية — قص كل ٣–٦ ثوانٍ بيحافظ على الانتباه من غير إرهاق');
    else if (!long.length && flash.length < 2) notes.push('ℹ️ الإيقاع مقبول بس بره المستهدف المثالي — جرّب تقرّب المتوسط من ٣–٥ ثوانٍ');
    return { ok: true, score: score, shots: durs.length, total: r1(total), avg: avg, long: long.length, flash: flash.length, maxD: maxD, cutsPer10: cutsPer10, notes: notes };
  };

  // 372) تكرار العبارات: نفس ثلاث كلمات بتتكرر بتخلي النص يبان مولّد وممل
  function normAr(w) {
    return digits(w).replace(/[\u064B-\u0652]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^\u0600-\u06FFa-zA-Z0-9]/g, '').toLowerCase();
  }
  L.phraseRepeat = function (text) {
    var words = String(text || '').split(/\s+/).map(normAr).filter(function (w) { return w.length >= 2; });
    if (words.length < 15) return { ok: false, notes: ['الصق نص أطول — الفحص بيدور على عبارات من ٣ كلمات بتتكرر (محتاج ١٥ كلمة على الأقل)'] };
    var counts = {};
    for (var i = 0; i + 2 < words.length; i++) {
      var g = words[i] + ' ' + words[i + 1] + ' ' + words[i + 2];
      counts[g] = (counts[g] || 0) + 1;
    }
    var repeats = Object.keys(counts).filter(function (g) { return counts[g] >= 3; })
      .sort(function (a, b) { return counts[b] - counts[a]; });
    var repeatHits = repeats.reduce(function (a, g) { return a + counts[g] - 1; }, 0);
    var density = r1(repeatHits / Math.max(1, words.length - 2) * 100);
    var score = clamp10(10 - Math.min(6, repeats.length * 2) - (density > 8 ? 2 : density > 4 ? 1 : 0));
    var notes = ['كلمات: ' + words.length + ' — عبارات مكررة ٣ مرات فأكتر: ' + repeats.length + ' — كثافة التكرار: ' + density + '%'];
    repeats.slice(0, 5).forEach(function (g) { notes.push('🔁 «' + g + '» ×' + counts[g] + ' — بدّل صياغتها أو احذف تكرارها'); });
    if (!repeats.length) notes.push('✅ مفيش عبارة بتتكرر ٣ مرات — النص بيتحرك لقدام من غير ما يلف حوالين نفسه');
    else if (density > 8) notes.push('❌ التكرار تقيل — النص هيبان مولّد؛ أعد صياغة المواضع المكررة بصور مختلفة لنفس المعنى');
    else notes.push('⚠️ تكرار خفيف — ممكن يكون مقصود كلازمة؛ لو مش مقصود، بدّل موضعين على الأقل');
    return { ok: true, score: score, words: words.length, repeats: repeats.length, density: density, top: repeats.slice(0, 5), notes: notes };
  };

  // 373) تسمية حية: زر أو رابط بلا اسم مقروء بيبقى لغز لقارئ الشاشة وللضغط الغلط
  L.nameAudit = function (samples) {
    if (!Array.isArray(samples) || !samples.length) return { ok: false, notes: ['مفيش عناصر اتقاست — شغّل الفحص من الصفحة نفسها'] };
    var unnamed = 0; var iconOnly = 0; var flagged = [];
    samples.forEach(function (s, i) {
      var name = (s.name || '').trim();
      var issues = [];
      if (!name) { unnamed++; issues.push('بلا اسم مقروء خالص'); }
      else if (name.replace(/[^\p{L}\p{N}]/gu, '').length < 2) { iconOnly++; issues.push('اسمه رمز بس («' + name.slice(0, 12) + '») — قارئ الشاشة هيقراه غلط'); }
      if (issues.length) flagged.push({ index: i + 1, kind: s.kind || 'عنصر', issues: issues });
    });
    var score = clamp10(10 - Math.min(6, unnamed * 2) - Math.min(3, iconOnly));
    var notes = ['عناصر تفاعلية اتفحصت: ' + samples.length + ' — بلا اسم: ' + unnamed + ' — اسمها رمز بس: ' + iconOnly];
    flagged.slice(0, 5).forEach(function (f) { notes.push('⚠️ ' + f.kind + ' ' + f.index + ': ' + f.issues.join('؛ ')); });
    if (!flagged.length) notes.push('✅ كل زر ورابط له اسم واضح — الصفحة بتتقرا صح بأي وسيلة');
    else notes.push('🔧 الإصلاح: نص ظاهر أو aria-label وصفي لكل عنصر — «إغلاق» و«إرسال» مش «✕» و«➤» لوحدهم');
    return { ok: true, score: score, total: samples.length, unnamed: unnamed, iconOnly: iconOnly, flagged: flagged.length, notes: notes };
  };

  // 374) أسماء الأعلام: نفس الاسم بصورتين في نفس النص بيبان غلطة وبيكسر البحث
  L.nameConsistency = function (text) {
    var raw = String(text || '');
    if (raw.trim().length < 40) return { ok: false, notes: ['الصق النص كامل — الفحص بيدور على نفس الاسم مكتوب بصور مختلفة (ة/ه، ي/ى، همزة)'] };
    var tokens = raw.split(/\s+/).map(function (w) { return w.replace(/[^\u0600-\u06FFa-zA-Z]/g, ''); }).filter(function (w) { return w.length >= 3; });
    var groups = {};
    tokens.forEach(function (w) {
      var key = normAr(w).replace(/^ال/, '');
      if (key.length < 3) return;
      var form = w.replace(/^ال/, ''); // definite article is grammar, not a spelling variant
      if (!groups[key]) groups[key] = {};
      groups[key][form] = (groups[key][form] || 0) + 1;
    });
    var variants = Object.keys(groups).filter(function (k) { return Object.keys(groups[k]).length >= 2; })
      .map(function (k) { return { key: k, forms: Object.keys(groups[k]).map(function (f) { return { form: f, n: groups[k][f] }; }).sort(function (a, b) { return b.n - a.n; }) }; })
      .sort(function (a, b) { return b.forms.length - a.forms.length; });
    var score = clamp10(10 - Math.min(8, variants.length * 3));
    var notes = ['كلمات اتفحصت: ' + tokens.length + ' — أسماء بصور متعددة: ' + variants.length];
    variants.slice(0, 6).forEach(function (v) {
      var main = v.forms[0];
      notes.push('⚠️ «' + v.forms.map(function (f) { return f.form + ' ×' + f.n; }).join('» و«') + '» — وحّد على «' + main.form + '» (الأكتر استعمالًا)');
    });
    if (!variants.length) notes.push('✅ كل اسم مكتوب بصورة واحدة ثابتة — النص نضيف والبحث عنه هيلاقيه');
    else notes.push('🔧 وحّد الصورة في النص كله — اختلاف ة/ه أو ي/ى في الاسم بيبان إهمال وبيضيّع أي بحث نصي');
    return { ok: true, score: score, variants: variants.length, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta78panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 368–374'); h.style.flex = '1';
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

  tool('368) مدقق مجاميع الجداول (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صف — الاسم | القيمة، وآخر سطر المجموع:\nيوتيوب | 1400\nفيسبوك | 247\nالمجموع | 2484'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'دقق المجموع'); var o = out(s);
    b.onclick = function () { scored(o, L.tableTotals(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('369) مخطط ضغط الصور (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل صورة — الاسم | الحجم KB | العرض px:\nhero.png | 900 | 3000\nthumb.jpg | 120 | 1200'; t.style.minHeight = '65px';
    var tg = el('input'); tg.placeholder = 'العرض المستهدف px (الافتراضي 780)'; tg.inputMode = 'numeric';
    var b = el('button', 'ta22btn primary', 'احسب توفير الضغط'); var o = out(s);
    b.onclick = function () { scored(o, L.imageCompress(t.value, tg.value)); };
    s.appendChild(t); s.appendChild(tg); s.appendChild(b);
  });

  tool('370) محلل باراميترات الرابط (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق رابط فيه باراميترات — التحليل بيفرز التتبع والجلسات عن المحتوى'; t.style.minHeight = '60px';
    var b = el('button', 'ta22btn primary', 'حلل الرابط'); var o = out(s);
    b.onclick = function () { var r = L.queryParams(t.value); scored(o, r); if (r.ok && (r.track || r.sess)) copy(r.clean, 'الرابط النضيف اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('371) مدقق إيقاع القص (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'مدد اللقطات بالثواني — رقم في كل سطر:\n4\n6\n3\n8\n4'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'دقق الإيقاع'); var o = out(s);
    b.onclick = function () { scored(o, L.cutRhythm(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('372) مدقق تكرار العبارات (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق السكريبت — الفحص بيمسك أي عبارة من ٣ كلمات بتتكرر ٣ مرات فأكتر'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'افحص التكرار'); var o = out(s);
    b.onclick = function () { scored(o, L.phraseRepeat(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('373) فحص تسمية الأزرار والروابط على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص التسميات دلوقتي'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('button, a[href], [role="button"], input[type="button"], input[type="submit"]');
      for (var i = 0; i < els.length && samples.length < 300; i++) {
        var e2 = els[i];
        if (wrap.contains(e2)) continue;
        var name = (e2.getAttribute('aria-label') || e2.textContent || e2.value || e2.getAttribute('title') || '').trim();
        samples.push({ kind: e2.tagName === 'A' ? 'رابط' : 'زر', name: name });
      }
      scored(o, L.nameAudit(samples));
    };
    s.appendChild(b);
  });

  tool('374) مدقق اتساق أسماء الأعلام (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص — الفحص بيمسك نفس الاسم بصورتين (نورة/نوره، عائشة/عائشه)'; t.style.minHeight = '75px';
    var b = el('button', 'ta22btn primary', 'دقق الأسماء'); var o = out(s);
    b.onclick = function () { scored(o, L.nameConsistency(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta78drawerSec')) return;
    var sec = el('div'); sec.id = 'ta78drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 368–374');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta78drawerSec')) clearInterval(iv); }, 500);
})();
