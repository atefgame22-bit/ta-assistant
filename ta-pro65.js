// ta-pro65-v1 — hourly 2026-12-16 22:26 Cairo: items 312-318
// 312 model reply-time estimator (speed: زمن الرد المتوقع),
// 313 link permanence checker (browsing: ثبات الرابط وقابلية الأرشفة),
// 314 instruction-following checker (quality: الالتزام بالقيود),
// 315 shot-reuse planner (production: إعادة استخدام اللقطات),
// 316 live scroll FPS meter (interface/speed: سلاسة التمرير على الجهاز),
// 317 citation-coverage checker (quality/browsing: تغطية الاستشهاد),
// 318 prompt token trimmer (speed/quality: تقليص البرومبت مع قياس التوفير).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro65-v1';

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
  function lines(s) {
    return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 312) مقدّر زمن الرد: توكنز الإدخال/الإخراج × سرعة الموديل + زمن أول
  // توكن. بيجاوب قبل الإرسال: الرد ده هياخد كام ثانية تقريبًا؟
  var MODELS = [
    { key: '120b', name: 'gpt-oss-120b (الأقوى)', tps: 55, ttft: 1.6 },
    { key: '20b', name: 'gpt-oss-20b (الأسرع)', tps: 120, ttft: 0.7 },
    { key: 'qwen', name: 'qwen3.8-27b', tps: 80, ttft: 1.1 },
    { key: 'gemini', name: 'Gemini (احتياطي)', tps: 70, ttft: 1.9 }
  ];
  L.replyTime = function (promptChars, outWords, modelKey) {
    var pc = num(promptChars), ow = num(outWords);
    if (pc == null && ow == null) return { ok: false, notes: ['اكتب حجم البرومبت بالحروف وطول الرد المتوقع بالكلمات'] };
    pc = pc || 0; ow = ow || 120;
    var inTok = Math.max(1, Math.round(pc / 3.2)); // Arabic ~3.2 chars/token rough
    var outTok = Math.max(1, Math.round(ow * 1.6));
    var m = MODELS.filter(function (x) { return x.key === String(modelKey || '120b'); })[0] || MODELS[0];
    var prefill = inTok / 4000; // prefill is much faster than decode
    var total = m.ttft + prefill + outTok / m.tps;
    var notes = ['الموديل: ' + m.name + ' — إدخال ≈' + inTok + ' توكن، إخراج ≈' + outTok + ' توكن'];
    notes.push('أول كلمة بعد ≈' + r1(m.ttft + prefill) + ' ثانية — الرد الكامل ≈' + r1(total) + ' ثانية');
    var fast = MODELS[1];
    var fastTotal = fast.ttft + prefill + outTok / fast.tps;
    if (m.key !== '20b' && total > 12) notes.push('⚠️ الرد طويل على الموديل ده — 20b يخلصه في ≈' + r1(fastTotal) + ' ثانية لو الجودة تسمح');
    else notes.push('الزمن في الحد المريح (≤12 ثانية) ✓');
    if (inTok > 6000) notes.push('⚠️ البرومبت كبير (' + inTok + ' توكن) — قلّصه بأداة 318 قبل الإرسال');
    return { ok: true, score: clamp10(total <= 6 ? 10 : total <= 12 ? 8 : total <= 25 ? 5 : 3), inTok: inTok, outTok: outTok, total: r1(total), model: m.name, notes: notes };
  };

  // 313) ثبات الرابط: رابط هيعيش ولا هيتكسر؟ درجة ديمومة من بنية الرابط
  // نفسه (نطاق رسمي، مسار ثابت، اعتماد على باراميترات جلسة، مختصر...).
  L.linkPermanence = function (url) {
    var u = String(url || '').trim();
    if (!/^https?:\/\//i.test(u)) return { ok: false, notes: ['الصق رابط كامل بيبدأ بـ https://'] };
    var host = ((u.match(/^https?:\/\/([^\/:?#]+)/i) || [])[1] || '').toLowerCase().replace(/^www\./, '');
    var path = u.replace(/^https?:\/\/[^\/]+/i, '');
    var score = 6; var notes = ['النطاق: ' + host];
    if (/^https:/i.test(u)) { score += 1; notes.push('https ✓'); } else { score -= 2; notes.push('⚠️ http من غير تشفير — النطاقات دي بتتقفل أو بتتحول'); }
    if (/\.(gov|edu|org)(\.|$)/.test(host)) { score += 2; notes.push('نطاق رسمي/منظمة — عمره أطول ✓'); }
    if (/(bit\.ly|tinyurl|t\.co|goo\.gl|rb\.gy|shorturl|is\.gd)/.test(host)) { score -= 4; notes.push('⚠️ رابط مختصر — لو خدمة الاختصار وقعت الرابط مات؛ احفظ الأصلي'); }
    if (/[?&](session|sid|token|auth|key|sig|expires)=/i.test(u)) { score -= 3; notes.push('⚠️ فيه باراميتر جلسة/توقيع — الرابط ده هينتهي صلاحيته'); }
    if (/\/\d{4}\/\d{1,2}\//.test(path) || /\/\d{4}-\d{2}-\d{2}/.test(path)) { score += 1; notes.push('مسار مؤرخ — غالبًا ثابت للأرشفة ✓'); }
    if (/\.(html?|php|aspx?)(\?|$)/i.test(path) && /[?&](id|p|post|page)=\d+/.test(u)) { score -= 1; notes.push('رابط معتمد على رقم في الباراميترات — هشّ لو الموقع غيّر بنيته'); }
    if (path === '' || path === '/') notes.push('ده رابط الصفحة الرئيسية — المحتوى نفسه هيتغير، أرشف الصفحة الداخلية');
    score = clamp10(score);
    notes.push(score >= 8 ? 'الرابط ثابت — ينفع مرجع طويل المدى ✓' : score >= 5 ? 'ثبات متوسط — احفظ نسخة (أرشفة/لقطة) لو هتبني عليه قرار' : '⚠️ رابط هشّ — أرشفه دلوقتي قبل ما يضيع');
    return { ok: true, score: score, host: host, notes: notes };
  };

  // 314) الالتزام بالقيود: سطر لكل قيد (أقصى كلمات / ممنوع: X / لازم: Y /
  // نقاط: N) ومسودة — بيتحقق قيد قيد وبيقول مين وقع بالظبط.
  L.instructionCheck = function (constraintsText, draft) {
    var cons = lines(constraintsText);
    var d = String(draft || '');
    if (!cons.length || !d.trim()) return { ok: false, notes: ['سطر لكل قيد، ومسودة تحتها — مثال: أقصى كلمات: 60 / ممنوع: اشتركوا / لازم: سؤال / نقاط: 3'] };
    var dNorm = ' ' + normAr(d) + ' ';
    var dWords = words(d).length;
    var bullets = lines(d).filter(function (l) { return /^[-•*▪]|\d+\s*[.)-]/.test(l); }).length;
    var results = [];
    cons.forEach(function (c) {
      var cn = normAr(c); var m;
      if ((m = cn.match(/(?:اقصي|حد اقصي|max)\s*(?:كلمات|words)?\s*:?\s*(\d+)/))) {
        var lim = +m[1];
        results.push({ c: c, pass: dWords <= lim, detail: 'كلمات المسودة ' + dWords + ' / الحد ' + lim });
      } else if ((m = cn.match(/(?:ادني|حد ادني|min)\s*(?:كلمات|words)?\s*:?\s*(\d+)/))) {
        var mn = +m[1];
        results.push({ c: c, pass: dWords >= mn, detail: 'كلمات المسودة ' + dWords + ' / الحد الأدنى ' + mn });
      } else if ((m = cn.match(/(?:ممنوع|بدون|من غير|forbidden)\s*:?\s*(.+)/))) {
        var bad = m[1].trim();
        results.push({ c: c, pass: dNorm.indexOf(' ' + bad + ' ') < 0 && dNorm.indexOf(bad) < 0, detail: '«' + bad + '» ' + (dNorm.indexOf(bad) >= 0 ? 'موجودة في المسودة ⚠️' : 'مش موجودة ✓') });
      } else if ((m = cn.match(/(?:لازم|يجب|required)\s*:?\s*(.+)/))) {
        var req = m[1].trim();
        var reqOk = req === 'سؤال' || req === 'سوال' ? /[؟?]/.test(d) : dNorm.indexOf(req) >= 0;
        results.push({ c: c, pass: reqOk, detail: '«' + req + '» ' + (reqOk ? 'موجود ✓' : 'مش موجود ⚠️') });
      } else if ((m = cn.match(/(?:نقاط|bullets)\s*:?\s*(\d+)/))) {
        var want = +m[1];
        results.push({ c: c, pass: bullets >= want, detail: 'نقاط المسودة ' + bullets + ' / المطلوب ' + want });
      } else {
        results.push({ c: c, pass: null, detail: 'قيد مش مفهوم آليًا — راجعه بنفسك' });
      }
    });
    var checked = results.filter(function (r) { return r.pass !== null; });
    var passed = checked.filter(function (r) { return r.pass; }).length;
    var notes = results.map(function (r) { return (r.pass === null ? '؟ ' : r.pass ? '✅ ' : '❌ ') + r.c + ' — ' + r.detail; });
    notes.push('النتيجة: ' + passed + '/' + checked.length + ' قيود آلية عدّت' + (passed === checked.length && checked.length ? ' — المسودة ملتزمة ✓' : ' — صلّح اللي وقع بس، ما تعيدش الكل'));
    return { ok: true, score: checked.length ? clamp10(passed / checked.length * 10) : 5, passed: passed, checked: checked.length, results: results, notes: notes };
  };

  // 315) إعادة استخدام اللقطات: سطر لكل لقطة (الاسم | الثواني | وسوم)
  // اللقطات اللي بتشارك وسم شخصية/مكان تنفع تتعاد — بيحسب التوفير.
  L.shotReuse = function (text) {
    var shots = [];
    lines(text).forEach(function (ln) {
      var parts = ln.split('|').map(function (x) { return x.trim(); });
      if (parts.length < 2) return;
      var sec = num(parts[1]);
      if (sec == null || sec <= 0) return;
      var tags = (parts[2] || '').split(/[،,]/).map(function (t) { return normAr(t); }).filter(Boolean);
      shots.push({ name: parts[0], sec: sec, tags: tags });
    });
    if (shots.length < 2) return { ok: false, notes: ['سطر لكل لقطة: الاسم | الثواني | وسوم — مثال: دخول سامي | 5 | سامي، شارع'] };
    var total = shots.reduce(function (a, s) { return a + s.sec; }, 0);
    var tagCount = {};
    shots.forEach(function (s) { s.tags.forEach(function (t) { tagCount[t] = (tagCount[t] || 0) + 1; }); });
    var shared = Object.keys(tagCount).filter(function (t) { return tagCount[t] >= 2; });
    var reusable = shots.filter(function (s) { return s.tags.some(function (t) { return shared.indexOf(t) >= 0; }); });
    var reusableSec = reusable.reduce(function (a, s) { return a + s.sec; }, 0);
    var uniqueSec = total - reusableSec;
    var savingPct = total ? Math.round(reusableSec / total * 100) : 0;
    var notes = ['لقطات: ' + shots.length + ' — إجمالي ' + r1(total) + ' ثانية'];
    notes.push('وسوم مشتركة: ' + (shared.length ? shared.join('، ') : 'مفيش — كل لقطة لوحدها'));
    notes.push('قابل لإعادة الاستخدام: ' + reusable.length + ' لقطة (' + r1(reusableSec) + ' ث، ' + savingPct + '%) — ولّد مرة واعد الاستخدام مع تغيير زاوية/قص');
    notes.push('لقطات فريدة لازم تتولد: ' + r1(uniqueSec) + ' ثانية بس');
    if (reusable.length) notes.push('ابدأ بالفريدة، وبعدين ركّب المشتركة من نفس المقاطع (patch-only)');
    return { ok: true, score: clamp10(4 + Math.min(6, savingPct / 10)), total: r1(total), reusableSec: r1(reusableSec), uniqueSec: r1(uniqueSec), savingPct: savingPct, shared: shared, notes: notes };
  };

  // 316) سلاسة التمرير: من قياسات فريمات حقيقية (ms بين كل فريم واختها)
  // بيحسب FPS فعلي وعدد الفريمات الطويلة — ده قياس الجهاز نفسه.
  L.fpsVerdict = function (frameMs) {
    var f = (frameMs || []).filter(function (x) { return typeof x === 'number' && x > 0 && x < 1000; });
    if (f.length < 10) return { ok: false, notes: ['القياس قصير — محتاج ثانيتين تمرير على الأقل'] };
    var avg = f.reduce(function (a, x) { return a + x; }, 0) / f.length;
    var fps = Math.round(1000 / avg);
    var longFrames = f.filter(function (x) { return x > 50; }).length;
    var worst = Math.round(Math.max.apply(null, f));
    var score = clamp10(fps >= 55 && longFrames <= 2 ? 10 : fps >= 45 ? 8 : fps >= 30 ? 6 : fps >= 20 ? 4 : 2);
    var notes = ['فريمات مقاسة: ' + f.length + ' — متوسط ' + r1(avg) + 'ms = ≈' + fps + ' FPS'];
    notes.push('فريمات طويلة (>50ms): ' + longFrames + ' — أسوأ فريم: ' + worst + 'ms');
    notes.push(score >= 8 ? 'التمرير ناعم على جهازك ✓' : score >= 5 ? 'فيه تقطيع ملحوظ — فعّل وضع Lite أو قلّل الرسائل الظاهرة' : '⚠️ تقطيع شديد — Lite + مسح الكاش هيفرقوا');
    return { ok: true, score: score, fps: fps, longFrames: longFrames, worst: worst, frames: f.length, notes: notes };
  };

  // 317) تغطية الاستشهاد: كل ادعاء رقمي/تاريخي في الرد محتاج مصدر جنبه
  // ([n] أو رابط أو «حسب»). بيقيس نسبة الادعاءات المستشهدة فعلًا.
  L.citationCoverage = function (text) {
    var t = String(text || '');
    if (words(t).length < 15) return { ok: false, notes: ['الصق نص الرد كامل — هقيس الادعاءات اللي ليها مصدر'] };
    var sents = t.split(/(?<=[.!؟?\n])\s+/).map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 8; });
    var claims = [], cited = 0;
    sents.forEach(function (s) {
      var sd = digits(s);
      var isClaim = /\d/.test(sd) || /(سنة|عام|يوم|شهر|نسبة|مليون|الف|جنيه|دولار|%|٪)/.test(normAr(s));
      if (!isClaim) return;
      var hasCite = /\[\d+\]|https?:\/\/|حسب|وفق|مصدر|دراسه|احصائيه/.test(normAr(s)) || /https?:\/\//.test(s);
      claims.push({ s: s.slice(0, 90), cited: hasCite });
      if (hasCite) cited++;
    });
    if (!claims.length) return { ok: true, score: 10, claims: 0, cited: 0, notes: ['مفيش ادعاءات رقمية/تاريخية في النص — مش محتاج استشهاد ✓'] };
    var pct = Math.round(cited / claims.length * 100);
    var notes = ['ادعاءات محتاجة مصدر: ' + claims.length + ' — مستشهد: ' + cited + ' (' + pct + '%)'];
    claims.filter(function (c) { return !c.cited; }).slice(0, 4).forEach(function (c) { notes.push('⚠️ من غير مصدر: «' + c.s + '…»'); });
    notes.push(pct >= 80 ? 'التغطية قوية ✓' : pct >= 50 ? 'نص الادعاءات من غير مصدر — أضف [n] أو رابط لكل رقم' : '⚠️ أغلب الأرقام بلا مصدر — الرد ده ما يتبنيش عليه قرار');
    return { ok: true, score: clamp10(pct / 10), claims: claims.length, cited: cited, pct: pct, notes: notes };
  };

  // 318) مقلّص البرومبت: بيشيل الأسطر المكررة والحشو الافتتاحي وبيقيس
  // التوفير بالتوكن — نفس التعليمات بزمن وكلفة أقل.
  var FILLER_START = ['من فضلك', 'لو سمحت', 'عايزك', 'ممكن', 'ياريت', 'please', 'kindly'];
  L.promptTrim = function (text) {
    var src = String(text || '');
    if (words(src).length < 8) return { ok: false, notes: ['الصق البرومبت — هشيل التكرار والحشو وأقيس التوفير'] };
    var seen = {}, out = [], removedDup = 0;
    lines(src).forEach(function (ln) {
      var trimmed = ln;
      FILLER_START.forEach(function (f) {
        var re = new RegExp('^' + f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[،,:\\s]*', 'i');
        trimmed = trimmed.replace(re, '');
      });
      trimmed = trimmed.replace(/\s+/g, ' ').trim();
      var key = normAr(trimmed);
      if (!key) return;
      if (seen[key]) { removedDup++; return; }
      seen[key] = 1;
      out.push(trimmed);
    });
    var trimmedText = out.join('\n');
    var beforeTok = Math.max(1, Math.round(src.length / 3.2));
    var afterTok = Math.max(1, Math.round(trimmedText.length / 3.2));
    var savingPct = Math.round((beforeTok - afterTok) / beforeTok * 100);
    var notes = ['توكن قبل: ≈' + beforeTok + ' — بعد: ≈' + afterTok + ' (توفير ' + savingPct + '%)'];
    notes.push('أسطر مكررة اتشالت: ' + removedDup + ' — أسطر باقية: ' + out.length);
    notes.push(savingPct >= 15 ? 'توفير يستاهل — استخدم النسخة المقلّصة ✓' : 'البرومبت أصلًا نضيف — التوفير هامشي');
    return { ok: true, score: clamp10(5 + Math.min(5, savingPct / 5)), beforeTok: beforeTok, afterTok: afterTok, savingPct: savingPct, removedDup: removedDup, trimmed: trimmedText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  // ---- UI ----
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) {
    if (navigator.clipboard) navigator.clipboard.writeText(txt);
    if (window.__taToast) window.__taToast(label || 'اتنسخ ✓');
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta65panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 312–318'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { closePanel(); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) closePanel(); });
  document.body.appendChild(wrap);

  var openerEl = null;
  function openPanel() {
    openerEl = document.activeElement || null;
    wrap.classList.add('open');
    var first = wrap.querySelector('textarea, input, button');
    if (first) setTimeout(function () { try { first.focus(); } catch (e) {} }, 60);
  }
  function closePanel() {
    wrap.classList.remove('open');
    if (openerEl && document.contains(openerEl)) { try { openerEl.focus(); } catch (e) {} }
    openerEl = null;
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !wrap.classList.contains('open')) return;
    var openPanels = document.querySelectorAll('.ta22panel.open');
    if (openPanels.length && openPanels[openPanels.length - 1] !== wrap) return;
    closePanel();
  });

  function tool(title, build) {
    var s = el('div'); s.style.cssText = 'border-top:1px solid var(--line,#2a3352);padding:12px 0';
    s.appendChild(el('h4', null, title));
    body.appendChild(s);
    build(s);
  }
  function out(s) {
    var o = el('div'); o.style.cssText = 'white-space:pre-wrap;font-size:13.5px;line-height:1.7;margin-top:8px';
    s.appendChild(o); return o;
  }
  function scored(o, r) {
    if (!r) return;
    var head2 = r.ok && r.score != null ? 'التقييم: ' + r.score + '/10\n' : '';
    o.textContent = head2 + (r.notes || []).map(function (n) { return '• ' + n; }).join('\n');
  }

  tool('312) زمن الرد المتوقع (سرعة)', function (s) {
    var pc = el('input'); pc.placeholder = 'حجم البرومبت بالحروف — مثال: 2000';
    var ow = el('input'); ow.placeholder = 'طول الرد المتوقع بالكلمات (افتراضي 120)';
    var sel = el('select');
    MODELS.forEach(function (m) { var o = el('option', null, m.name); o.value = m.key; sel.appendChild(o); });
    var b = el('button', 'ta22btn primary', 'قدّر الزمن'); var o2 = out(s);
    b.onclick = function () { scored(o2, L.replyTime(pc.value, ow.value, sel.value)); };
    s.appendChild(pc); s.appendChild(ow); s.appendChild(sel); s.appendChild(b);
  });

  tool('313) ثبات الرابط (تصفح)', function (s) {
    var t = el('input'); t.placeholder = 'الصق الرابط — هقيس ديمومته وقابلية أرشفته';
    var b = el('button', 'ta22btn primary', 'قيس الثبات'); var o = out(s);
    b.onclick = function () { scored(o, L.linkPermanence(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('314) الالتزام بالقيود (جودة)', function (s) {
    var c = el('textarea'); c.placeholder = 'سطر لكل قيد:\nأقصى كلمات: 60\nممنوع: اشتركوا\nلازم: سؤال\nنقاط: 3'; c.style.minHeight = '70px';
    var d = el('textarea'); d.placeholder = 'الصق المسودة هنا'; d.style.minHeight = '80px';
    var b = el('button', 'ta22btn primary', 'تحقق من القيود'); var o = out(s);
    b.onclick = function () { scored(o, L.instructionCheck(c.value, d.value)); };
    s.appendChild(c); s.appendChild(d); s.appendChild(b);
  });

  tool('315) إعادة استخدام اللقطات (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل لقطة: الاسم | الثواني | وسوم\nدخول سامي | 5 | سامي، شارع\nجلوس سامي | 4 | سامي، قهوة'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'خطط إعادة الاستخدام'); var o = out(s);
    b.onclick = function () { scored(o, L.shotReuse(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('316) سلاسة التمرير على جهازك (حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'قيس السلاسة دلوقتي (ثانيتين)'); var o = out(s);
    b.onclick = function () {
      var chat = document.getElementById('chat');
      if (!chat) { o.textContent = '• افتح الشات الأول'; return; }
      o.textContent = '• بقيس… الشات بيتمرر لوحده ثانيتين';
      var frames = [], last = null, start = performance.now(), dir = 1;
      function step(ts) {
        if (last != null) frames.push(ts - last);
        last = ts;
        chat.scrollTop += dir * 24;
        if (chat.scrollTop + chat.clientHeight >= chat.scrollHeight - 4) dir = -1;
        if (chat.scrollTop <= 4) dir = 1;
        if (ts - start < 2200) requestAnimationFrame(step);
        else {
          var r = L.fpsVerdict(frames);
          scored(o, r);
          if (r.ok) copy('سلاسة تمرير زيكو: ≈' + r.fps + ' FPS، فريمات طويلة ' + r.longFrames + ' (' + r.score + '/10)', 'النتيجة اتنسخت ✓');
        }
      }
      requestAnimationFrame(step);
    };
    s.appendChild(b);
  });

  tool('317) تغطية الاستشهاد (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص الرد — هعدّ الادعاءات الرقمية اللي ليها مصدر جنبها'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'قيس التغطية'); var o = out(s);
    b.onclick = function () { scored(o, L.citationCoverage(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('318) مقلّص البرومبت (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق البرومبت — هشيل التكرار والحشو وأنسخ النسخة المقلّصة'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'قلّص وانسخ'); var o = out(s);
    b.onclick = function () {
      var r = L.promptTrim(t.value);
      scored(o, r);
      if (r.ok) copy(r.trimmed, 'البرومبت المقلّص اتنسخ ✓ (توفير ' + r.savingPct + '%)');
    };
    s.appendChild(t); s.appendChild(b);
  });

  // Drawer entry.
  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta65drawerSec')) return;
    var sec = el('div'); sec.id = 'ta65drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 312–318');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta65drawerSec')) clearInterval(iv); }, 500);
})();
