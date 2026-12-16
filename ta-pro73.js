// ta-pro73-v1 — hourly 2026-12-17 01:26 Cairo: items 333-339
// 333 claim-to-evidence mapper (quality: ربط كل رقم بمصدره),
// 334 local FAQ answer cache (speed: كاش إجابات الأسئلة المتكررة),
// 335 two-source agreement check (browsing: اتفاق مصدرين),
// 336 Shorts caption/title safe-zone check (production: منطقة الأمان),
// 337 music ducking planner (production: خطة خفض الموسيقى تحت الصوت),
// 338 live viewport/keyboard occlusion check (interface: فحص حجب الكيبورد),
// 339 Arabic proof quick-check (quality: تدقيق عربي سريع).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro73-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function normAr(s) {
    return digits(String(s || '')).trim().replace(/\s+/g, ' ')
      .replace(/[ً-ٰٟ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[.,،!?؟:؛"«»()\-–—\[\]]/g, '').toLowerCase();
  }
  function words(s) { return normAr(s).split(' ').filter(Boolean); }
  function lines(s) { return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function extractNums(s) {
    var out = []; var re = /\d[\d,.]*%?/g; var m; var t = digits(s);
    while ((m = re.exec(t))) { var v = m[0].replace(/,/g, ''); if (v && v !== '%') out.push(v); }
    return out;
  }

  // 333) ربط الادعاءات بالمصادر: كل رقم في الرد لازم يلاقي نفس الرقم في سطر مصدر
  L.claimMap = function (reply, sources) {
    var claims = extractNums(reply);
    var srcLines = lines(sources);
    if (!claims.length) return { ok: false, notes: ['الرد مفيهوش أرقام — الصق رد فيه ادعاءات رقمية'] };
    if (!srcLines.length) return { ok: false, notes: ['الصق المصادر الأول — سطر لكل مصدر (نص أو رابط + الرقم اللي بيقوله)'] };
    var srcNums = srcLines.map(function (ln) { return extractNums(ln); });
    var mapped = []; var unmapped = [];
    claims.forEach(function (c) {
      var base = c.replace(/%$/, '');
      var hit = -1;
      for (var i = 0; i < srcNums.length; i++) {
        if (srcNums[i].some(function (x) { return x.replace(/%$/, '') === base; })) { hit = i; break; }
      }
      if (hit >= 0) mapped.push({ claim: c, src: hit + 1 }); else unmapped.push(c);
    });
    var score = clamp10(mapped.length / claims.length * 10);
    var notes = ['ادعاءات رقمية: ' + claims.length + ' — مربوطة بمصدر: ' + mapped.length + ' — من غير مصدر: ' + unmapped.length];
    mapped.slice(0, 5).forEach(function (x) { notes.push('✅ الرقم ' + x.claim + ' ← مصدر ' + x.src); });
    unmapped.slice(0, 5).forEach(function (x) { notes.push('❌ الرقم ' + x + ' مالوش مصدر في القائمة — احذفه أو هات مصدره قبل ما يطلع'); });
    if (!unmapped.length) notes.push('✅ كل رقم في الرد مربوط بسطر مصدر — جاهز يطلع');
    return { ok: true, score: score, mapped: mapped, unmapped: unmapped, notes: notes };
  };

  // 334) كاش الأسئلة المتكررة: نفس السؤال بصياغة قريبة يرجع فورًا من الجهاز
  L.normQ = function (q) {
    return normAr(q).replace(/^(لو سمحت|من فضلك|ممكن|عايز|عاوز|قولي|قول لي|ايه|إيه)\s+/, '').trim();
  };
  L.hashQ = function (q) {
    var s = L.normQ(q); var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return 'q' + h.toString(16);
  };
  L.faqPut = function (store, q, a, now) {
    store = store || {};
    if (!String(q || '').trim() || !String(a || '').trim()) return { ok: false, store: store, notes: ['السؤال والإجابة لازمين'] };
    store[L.hashQ(q)] = { q: String(q).trim(), a: String(a).trim(), ts: now || Date.now() };
    var keys = Object.keys(store);
    if (keys.length > 50) {
      keys.sort(function (x, y) { return (store[x].ts || 0) - (store[y].ts || 0); });
      while (Object.keys(store).length > 50) delete store[keys.shift()];
    }
    return { ok: true, store: store, size: Object.keys(store).length, notes: ['اتحفظت في كاش الجهاز — نفس السؤال بعد كده يرجع فورًا من غير انتظار مزوّد'] };
  };
  L.faqGet = function (store, q, now, maxAgeMin) {
    store = store || {};
    var hit = store[L.hashQ(q)];
    if (!hit) return { ok: true, hit: false, notes: ['مش في الكاش — ده سؤال جديد على الجهاز، ابعته عادي واحفظ إجابته بعدين'] };
    var ageMin = Math.round(((now || Date.now()) - (hit.ts || 0)) / 60000);
    var maxAge = num(maxAgeMin) || 1440;
    if (ageMin > maxAge) return { ok: true, hit: false, stale: true, ageMin: ageMin, notes: ['فيه إجابة محفوظة بس عمرها ' + ageMin + ' دقيقة (فوق حد ' + maxAge + ') — ابعت من جديد عشان المعلومة ما تبقاش قديمة'] };
    return { ok: true, hit: true, ageMin: ageMin, answer: hit.a, notes: ['⚡ من الكاش المحلي (عمرها ' + ageMin + ' دقيقة) — صفر انتظار وصفر استهلاك مزوّد'] };
  };

  // 335) اتفاق مصدرين: أرقام وتواريخ مشتركة ولا متضاربة؟
  L.twoSource = function (a, b) {
    if (String(a || '').trim().length < 20 || String(b || '').trim().length < 20) return { ok: false, notes: ['الصق نص المصدرين (٢٠ حرف على الأقل لكل واحد)'] };
    var na = extractNums(a), nb = extractNums(b);
    function setOf(arr) { var s = {}; arr.forEach(function (x) { s[x.replace(/%$/, '')] = true; }); return s; }
    var sa = setOf(na), sb = setOf(nb);
    var shared = Object.keys(sa).filter(function (x) { return sb[x]; });
    var onlyA = Object.keys(sa).filter(function (x) { return !sb[x]; });
    var onlyB = Object.keys(sb).filter(function (x) { return !sa[x]; });
    var total = Object.keys(sa).length + Object.keys(sb).length;
    var score = total ? clamp10(shared.length * 2 / total * 10) : 5;
    var notes = ['أرقام مصدر أ: ' + Object.keys(sa).length + ' — مصدر ب: ' + Object.keys(sb).length + ' — مشتركة: ' + shared.length];
    if (shared.length) notes.push('✅ متفقين على: ' + shared.slice(0, 6).join('، '));
    if (onlyA.length) notes.push('⚠️ في أ بس: ' + onlyA.slice(0, 6).join('، ') + ' — اتأكد قبل ما تعتمدها');
    if (onlyB.length) notes.push('⚠️ في ب بس: ' + onlyB.slice(0, 6).join('، ') + ' — اتأكد قبل ما تعتمدها');
    if (!shared.length && total) notes.push('❌ مفيش ولا رقم مشترك — المصدران بيقولوا حاجات مختلفة، ما تعتمدش ولا واحد قبل مصدر تالت');
    return { ok: true, score: score, shared: shared, onlyA: onlyA, onlyB: onlyB, notes: notes };
  };

  // 336) منطقة الأمان في الشورتس: الترجمة والعنوان بعيد عن واجهة المنصة؟
  // واجهة Shorts: أسفل ~١٨٪ (وصف وتعليقات)، شريط أيمن، وأعلى ~٨٪.
  L.safeZone = function (capY, capH, titleY) {
    var y = num(capY), h = num(capH) || 8, ty = num(titleY);
    if (y == null) return { ok: false, notes: ['ادخل موضع الترجمة ٪ من أعلى الشاشة (٠–١٠٠)'] };
    var issues = []; var score = 10;
    var bottom = y + h;
    if (bottom > 82) { issues.push('❌ الترجمة بتنتهي عند ' + r1(bottom) + '٪ — داخلة في منطقة الوصف والتعليقات (من ٨٢٪) وهتتغطى'); score -= 4; }
    if (y < 12) { issues.push('⚠️ الترجمة فوق خالص (' + r1(y) + '٪) — قريبة من شريط الحالة وعنوان المنصة'); score -= 2; }
    if (ty != null && ty < 8) { issues.push('⚠️ العنوان عند ' + r1(ty) + '٪ — فوق منطقة الأمان العلوية (٨٪)'); score -= 2; }
    if (ty != null && ty + 6 > y && ty < bottom) { issues.push('❌ العنوان والترجمة متداخلين — هيغطوا على بعض'); score -= 3; }
    if (h > 16) { issues.push('⚠️ كتلة الترجمة طويلة (' + r1(h) + '٪ من الشاشة) — قصّرها لسطرين بالكتير'); score -= 1; }
    score = clamp10(score);
    var notes = issues.length ? issues : ['✅ الترجمة والعنوان جوه منطقة الأمان — بعيد عن وصف المنصة وأزرارها'];
    notes.push('الموضع الآمن المقترح: ترجمة تبدأ ٦٠–٧٤٪ وتنتهي قبل ٨٢٪، عنوان ثابت ١٠–١٦٪');
    return { ok: true, score: score, issues: issues, notes: notes };
  };

  // 337) خطة خفض الموسيقى تحت الصوت (ducking)
  L.duckPlan = function (voiceLufs, musicLufs, duckDb) {
    var v = num(voiceLufs), m = num(musicLufs);
    if (v == null || m == null) return { ok: false, notes: ['ادخل LUFS الصوت وLUFS الموسيقى (أرقام سالبة، مثال: -16 و -14)'] };
    var duck = num(duckDb) || 13;
    var underTarget = r1(v - duck);
    var gainSpeech = r1(underTarget - m);
    var gapTarget = -24;
    var gainGap = r1(gapTarget - m);
    var gap = r1(v - m);
    var issues = []; var score = 10;
    if (gap < 6) { issues.push('❌ الموسيقى قريبة من الصوت (' + gap + ' dB بس) — هتغطي الكلام، لازم خفض ' + duck + ' dB تحت الصوت'); score -= 4; }
    else if (gap < duck) { issues.push('⚠️ فرق الصوت والموسيقى ' + gap + ' dB — أقل من هدف الخفض ' + duck + ' dB'); score -= 2; }
    else issues.push('✅ الموسيقى أهدى من الصوت بـ ' + gap + ' dB — في النطاق الآمن');
    if (gainSpeech < -20) { issues.push('⚠️ الخفض المطلوب كبير (' + gainSpeech + ' dB) — الموسيقى أصلًا صاخبة، اختار مقطع أهدى'); score -= 1; }
    score = clamp10(score);
    var cmd = 'ffmpeg -i voice.wav -i music.wav -filter_complex "[1:a]volume=' + gainSpeech + 'dB[mus];[mus][0:a]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=300[ducked];[0:a][ducked]amix=inputs=2:duration=first" -c:a aac -b:a 192k out.m4a';
    var notes = issues.concat([
      'أثناء الكلام: موسيقى عند ' + underTarget + ' LUFS (gain ' + gainSpeech + ' dB)',
      'في الفجوات: موسيقى عند ' + gapTarget + ' LUFS (gain ' + gainGap + ' dB) — ارفعها يدويًا في الفجوات بس',
      'بعد التجميع قيس الملف النهائي على بوابة −16±0.5 / TP ≤ −1.5 قبل أي رفع'
    ]);
    return { ok: true, score: score, gainSpeech: gainSpeech, gainGap: gainGap, underTarget: underTarget, cmd: cmd, notes: notes, copyText: cmd };
  };

  // 338) فحص حجب الكيبورد (حي على الجهاز): الكومبوزر باين ولا الكيبورد غطاه؟
  L.viewportCheck = function (mt) {
    mt = mt || {};
    var innerH = num(mt.innerH), visualH = num(mt.visualH), compBottom = num(mt.composerBottom);
    if (innerH == null || visualH == null) return { ok: false, notes: ['مفيش قياسات — شغّل الفحص من جهازك'] };
    var kbOpen = visualH < innerH * 0.85;
    var notes = ['ارتفاع النافذة: ' + Math.round(innerH) + 'px — المرئي فعليًا: ' + Math.round(visualH) + 'px'];
    var score = 10;
    if (kbOpen) notes.push('الكيبورد مفتوح (بياكل ' + Math.round(innerH - visualH) + 'px) — الفحص ده بيقيس الوضع الحقيقي أثناء الكتابة');
    else notes.push('الكيبورد مقفول — افتحه واكتب حرف وشغّل الفحص تاني عشان تقيس وضع الكتابة');
    if (compBottom != null) {
      if (compBottom <= visualH + 2) notes.push('✅ الكومبوزر باين كله فوق الكيبورد (أسفله عند ' + Math.round(compBottom) + 'px)');
      else { notes.push('❌ الكومبوزر محجوب: أسفله عند ' + Math.round(compBottom) + 'px والمرئي ' + Math.round(visualH) + 'px — جزء منه تحت الكيبورد'); score -= 5; }
    }
    if (num(mt.safeBottom) != null && num(mt.safeBottom) > 0) notes.push('هامش الأمان السفلي: ' + Math.round(num(mt.safeBottom)) + 'px (شريط الجهاز)');
    return { ok: true, score: clamp10(score), kbOpen: kbOpen, notes: notes };
  };

  // 339) تدقيق عربي سريع: أخطاء شائعة قابلة للإصلاح الآلي
  var FIXES = [
    [/انشاء الله/g, 'إن شاء الله', '«انشاء الله» ← «إن شاء الله»'],
    [/ماشاء الله/g, 'ما شاء الله', '«ماشاء الله» ← «ما شاء الله»'],
    [/لاكن/g, 'لكن', '«لاكن» ← «لكن»'],
    [/هاذا/g, 'هذا', '«هاذا» ← «هذا»'],
    [/هاذه/g, 'هذه', '«هاذه» ← «هذه»'],
    [/ذالك/g, 'ذلك', '«ذالك» ← «ذلك»'],
    [/اللذي/g, 'الذي', '«اللذي» ← «الذي»'],
    [/اللتي/g, 'التي', '«اللتي» ← «التي»'],
    [/مدرسه(?=\s|$)/g, 'مدرسة', '«مدرسه» ← «مدرسة» (ة مش ه)'],
    [/قصه(?=\s|$)/g, 'قصة', '«قصه» ← «قصة»'],
    [/نهايه(?=\s|$)/g, 'نهاية', '«نهايه» ← «نهاية»'],
    [/بدايه(?=\s|$)/g, 'بداية', '«بدايه» ← «بداية»']
  ];
  L.arProof = function (text) {
    var t = String(text || '');
    if (t.trim().length < 10) return { ok: false, notes: ['الصق نص عربي (١٠ حروف على الأقل)'] };
    var issues = []; var fixed = t;
    FIXES.forEach(function (f) {
      var n = (fixed.match(f[0]) || []).length;
      if (n) { issues.push(f[2] + (n > 1 ? ' ×' + n : '')); fixed = fixed.replace(f[0], f[1]); }
    });
    var dbl = (fixed.match(/  +/g) || []).length;
    if (dbl) { issues.push('مسافات مزدوجة ×' + dbl + ' — اتصلحت'); fixed = fixed.replace(/  +/g, ' '); }
    var sp = (fixed.match(/\s[،.؟!؛:]/g) || []).length;
    if (sp) { issues.push('مسافة قبل علامة ترقيم ×' + sp + ' — اتصلحت'); fixed = fixed.replace(/\s([،.؟!؛:])/g, '$1'); }
    var rep = fixed.match(/(^|\s)([\u0600-\u06FF]{3,})\s+\2(?=\s|$|[،.؟!])/g);
    if (rep) issues.push('⚠️ كلمة مكررة ورا بعضها: ' + rep.slice(0, 3).map(function (x) { return '«' + x.trim() + '»'; }).join('، ') + ' — راجعها بنفسك');
    var score = clamp10(10 - issues.length);
    var notes = issues.length ? issues : ['✅ النص نضيف — مفيش أخطاء شائعة اتمسكت'];
    return { ok: true, score: score, issues: issues, fixed: fixed, notes: notes, copyText: fixed };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta73panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 333–339'); h.style.flex = '1';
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

  tool('333) ربط كل رقم بمصدره (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص الرد اللي فيه أرقام'; t.style.minHeight = '70px';
    var src = el('textarea'); src.placeholder = 'المصادر — سطر لكل مصدر فيه الرقم اللي بيقوله'; src.style.minHeight = '70px';
    var b = el('button', 'ta22btn primary', 'اربط الأرقام بالمصادر'); var o = out(s);
    b.onclick = function () { scored(o, L.claimMap(t.value, src.value)); };
    s.appendChild(t); s.appendChild(src); s.appendChild(b);
  });

  tool('334) كاش الأسئلة المتكررة (سرعة)', function (s) {
    var q = el('textarea'); q.placeholder = 'اكتب سؤالك — هدور عليه في كاش الجهاز الأول'; q.style.minHeight = '55px';
    var a = el('textarea'); a.placeholder = 'الإجابة اللي عايز تحفظها للسؤال ده (اختياري)'; a.style.minHeight = '55px';
    var b = el('button', 'ta22btn primary', 'دور في الكاش'); var b2 = el('button', 'ta22btn', 'احفظ الإجابة'); var o = out(s);
    function load() { try { return JSON.parse(localStorage.getItem('zx_faq73') || '{}'); } catch (e) { return {}; } }
    function save(st) { try { localStorage.setItem('zx_faq73', JSON.stringify(st)); } catch (e) {} }
    b.onclick = function () { var r = L.faqGet(load(), q.value); scored(o, r); if (r.hit) o.textContent += '\n\n' + r.answer; };
    b2.onclick = function () { var r = L.faqPut(load(), q.value, a.value); if (r.ok) save(r.store); scored(o, r); };
    s.appendChild(q); s.appendChild(a); s.appendChild(b); s.appendChild(b2);
  });

  tool('335) اتفاق مصدرين (تصفح)', function (s) {
    var ta = el('textarea'); ta.placeholder = 'نص المصدر الأول'; ta.style.minHeight = '65px';
    var tb = el('textarea'); tb.placeholder = 'نص المصدر الثاني'; tb.style.minHeight = '65px';
    var b = el('button', 'ta22btn primary', 'قارن الأرقام'); var o = out(s);
    b.onclick = function () { scored(o, L.twoSource(ta.value, tb.value)); };
    s.appendChild(ta); s.appendChild(tb); s.appendChild(b);
  });

  tool('336) منطقة أمان الترجمة والعنوان (إنتاج)', function (s) {
    var y = el('input'); y.placeholder = 'بداية الترجمة ٪ من الأعلى (مثال 68)'; y.inputMode = 'decimal';
    var hh = el('input'); hh.placeholder = 'ارتفاع كتلة الترجمة ٪ (الافتراضي 8)'; hh.inputMode = 'decimal';
    var ty = el('input'); ty.placeholder = 'موضع العنوان ٪ من الأعلى (مثال 12)'; ty.inputMode = 'decimal';
    var b = el('button', 'ta22btn primary', 'افحص منطقة الأمان'); var o = out(s);
    b.onclick = function () { scored(o, L.safeZone(y.value, hh.value, ty.value)); };
    s.appendChild(y); s.appendChild(hh); s.appendChild(ty); s.appendChild(b);
  });

  tool('337) خطة خفض الموسيقى تحت الصوت (إنتاج)', function (s) {
    var v = el('input'); v.placeholder = 'LUFS الصوت (مثال -16)'; v.inputMode = 'decimal';
    var m = el('input'); m.placeholder = 'LUFS الموسيقى (مثال -14)'; m.inputMode = 'decimal';
    var b = el('button', 'ta22btn primary', 'احسب الخطة'); var o = out(s);
    b.onclick = function () { var r = L.duckPlan(v.value, m.value, 13); scored(o, r); if (r.ok) copy(r.copyText, 'أمر ffmpeg اتنسخ ✓'); };
    s.appendChild(v); s.appendChild(m); s.appendChild(b);
  });

  tool('338) فحص حجب الكيبورد على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'قيس دلوقتي'); var o = out(s);
    b.onclick = function () {
      var vv = window.visualViewport;
      var comp = document.getElementById('composer');
      var mt = { innerH: window.innerHeight, visualH: vv ? vv.height : window.innerHeight, composerBottom: comp ? comp.getBoundingClientRect().bottom : null };
      scored(o, L.viewportCheck(mt));
    };
    s.appendChild(b);
  });

  tool('339) تدقيق عربي سريع (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص العربي — هصلح الأخطاء الشائعة وأنسخ النسخة النضيفة'; t.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'دقق وصلح'); var o = out(s);
    b.onclick = function () { var r = L.arProof(t.value); scored(o, r); if (r.ok) copy(r.copyText, 'النص المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta73drawerSec')) return;
    var sec = el('div'); sec.id = 'ta73drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 333–339');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta73drawerSec')) clearInterval(iv); }, 500);
})();
