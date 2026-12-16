// ta-pro70-v1 — hourly 2026-12-17 00:26 Cairo: items 326-332
// 326 internal-contradiction scan (quality: كاشف التناقض الداخلي),
// 327 answer-time budget planner (speed: ميزانية زمن الإجابة),
// 328 link-risk scan (browsing: فحص مخاطر الرابط),
// 329 per-clip LUFS gain balancer (production: موازنة صوت المقاطع),
// 330 scene-time retention allocator (production: توزيع زمن المشاهد بالاحتفاظ),
// 331 live contrast audit (interface: تباين الألوان على الجهاز),
// 332 semantic-repetition detector (quality: كاشف التكرار الدلالي).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro70-v1';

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

  // 326) تناقض داخلي: نفس الرقم بمعنيين؟ نعم ولا لنفس الشيء؟ أزمنة متضاربة؟
  L.contradictions = function (text) {
    var t = String(text || '');
    if (t.trim().length < 30) return { ok: false, notes: ['الصق نص الرد الأول (٣٠ حرف على الأقل)'] };
    var issues = [];
    // same number attached to two different units/contexts
    var numCtx = {};
    var re = /(\d[\d,.]*)\s*(%|مشاهدة|مشاهدات|ثانية|دقيقة|جنيه|دولار|مستخدم|متابع|يوم|ساعة|views?|seconds?|minutes?)?/g;
    var m;
    while ((m = re.exec(digits(t)))) {
      var v = m[1].replace(/,/g, ''); var u = (m[2] || '').trim();
      if (!u) continue;
      numCtx[v] = numCtx[v] || {};
      numCtx[v][u] = true;
    }
    Object.keys(numCtx).forEach(function (v) {
      var us = Object.keys(numCtx[v]);
      if (us.length > 1) issues.push('الرقم ' + v + ' اتذكر بوحدتين مختلفتين: ' + us.join(' / ') + ' — راجع أنهو الصح');
    });
    // yes/no flip on same normalized keyword
    var n = normAr(t);
    var yes = ['ينفع', 'ممكن', 'متاح', 'شغال'].filter(function (w) { return n.indexOf(normAr(w)) >= 0; }).length;
    var no = ['مينفعش', 'مش ممكن', 'غير متاح', 'مش شغال'].filter(function (w) { return n.indexOf(normAr(w)) >= 0; }).length;
    if (yes > 0 && no > 0) issues.push('الرد بيقول «ينفع/متاح» و«مينفعش/غير متاح» في نفس النص — وضّح أنهي حالة تنطبق على تيفا');
    // conflicting durations for same subject
    var durs = {};
    var dre = /(?:مدة|طول|في|خلال)\s*(\d+)\s*(ثانية|دقيقة)/g;
    while ((m = dre.exec(digits(t)))) {
      var sec = m[2] === 'دقيقة' ? parseInt(m[1], 10) * 60 : parseInt(m[1], 10);
      durs[sec] = true;
    }
    var dlist = Object.keys(durs);
    if (dlist.length > 2) issues.push('أزمنة كتير متضاربة في الرد (' + dlist.join('، ') + ' ثانية) — وحّد الرقم أو اشرح الفرق');
    var score = clamp10(10 - issues.length * 3);
    var notes = issues.length ? issues : ['✅ مفيش تناقض داخلي واضح — الأرقام والوحدات متسقة'];
    return { ok: true, score: score, issues: issues, notes: notes };
  };

  // 327) ميزانية زمن الإجابة: خطط قبل ما تبعت — بحث + قراءة + توليد
  L.timeBudget = function (q, links, targetSec) {
    var w = words(q).length;
    if (!w) return { ok: false, notes: ['اكتب السؤال الأول'] };
    var nLinks = Math.max(0, Math.min(5, parseInt(num(links) || 0, 10)));
    var target = num(targetSec) || 20;
    var search = w <= 6 ? 2 : (w <= 14 ? 3.5 : 5);
    var read = nLinks * 2.2;
    var gen = Math.min(18, 3 + w * 0.35);
    var total = r1(search + read + gen);
    var notes = ['بحث: ~' + r1(search) + ' ث — قراءة ' + nLinks + ' رابط: ~' + r1(read) + ' ث — توليد: ~' + r1(gen) + ' ث — الإجمالي المتوقع: ~' + total + ' ث (هدفك ' + target + ' ث)'];
    var score;
    if (total <= target) { score = 10; notes.push('✅ جوه الميزانية — ابعت زي ما هو'); }
    else if (total <= target * 1.5) { score = 7; notes.push('⚠️ فوق الميزانية بشوية — قصّر السؤال أو قلّل الروابط'); }
    else { score = 4; notes.push('❌ فوق الميزانية كتير — قسّم السؤال على رسالتين أو اقرأ الروابط الأول بأداة قراءة الروابط'); }
    if (nLinks > 2) notes.push('نصيحة سرعة: ' + nLinks + ' روابط بتتقرأ بالتوازي في زيكو، بس كل رابط فوق ٢ بيضيف ~٢ ثوانٍ');
    return { ok: true, score: score, total: total, search: r1(search), read: r1(read), gen: r1(gen), notes: notes };
  };

  // 328) فحص مخاطر الرابط قبل الفتح
  var SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'rb.gy', 'cutt.ly', 'shorturl.at', 'is.gd', 'ow.ly', 'buff.ly', 's.id', 'rebrand.ly'];
  var TRACKERS = ['utm_', 'fbclid', 'gclid', 'igshid', 'msclkid', 'mc_eid', 'ref=', 'si=', 'spm=', 'yclid'];
  L.linkRisk = function (url) {
    var u = String(url || '').trim();
    if (!u) return { ok: false, notes: ['الصق الرابط الأول'] };
    var risks = []; var score = 10;
    var host = '';
    var hm = u.match(/^[a-z]+:\/\/([^\/:?#]+)/i);
    if (hm) host = hm[1].toLowerCase(); else { return { ok: false, notes: ['ده مش رابط كامل — لازم يبدأ بـ https://'] }; }
    if (!/^https:\/\//i.test(u)) { risks.push('⚠️ مش HTTPS — الاتصال غير مشفّر'); score -= 3; }
    if (SHORTENERS.indexOf(host) >= 0) { risks.push('⚠️ رابط مختصر (' + host + ') — الوجهة الحقيقية مخفية، افتح بحذر أو فكّه الأول'); score -= 3; }
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) { risks.push('❌ النطاق عنوان IP مباشر — علامة خطر قوية'); score -= 4; }
    if (host.indexOf('xn--') === 0 || host.indexOf('.xn--') > 0) { risks.push('⚠️ نطاق Punycode (xn--) — ممكن يكون تقليد بصري لنطاق معروف'); score -= 2; }
    if (u.indexOf('@') > u.indexOf('://') && u.indexOf('@') < u.indexOf('/', u.indexOf('://') + 3)) { risks.push('❌ فيه @ قبل النطاق — الخدعة الكلاسيكية لإخفاء الوجهة'); score -= 4; }
    var trk = TRACKERS.filter(function (x) { return u.toLowerCase().indexOf(x) >= 0; }).length;
    if (trk) { risks.push('فيه ' + trk + ' باراميتر تتبع — مش خطر أمني، بس نضّفه قبل المشاركة'); score -= Math.min(2, trk); }
    if ((host.match(/\./g) || []).length >= 3) { risks.push('⚠️ نطاقات فرعية كتير (' + host + ') — اتأكد إن النطاق الأساسي هو اللي تقصده'); score -= 1; }
    score = clamp10(score);
    var notes = risks.length ? risks : ['✅ الرابط شكله نضيف — HTTPS ونطاق واضح من غير اختصار أو تتبع'];
    notes.push('النطاق: ' + host);
    return { ok: true, score: score, host: host, risks: risks, notes: notes };
  };

  // 329) موازنة LUFS لكل مقطع: سطر لكل مقطع «الاسم | LUFS الحالي» → gain للوصول −16
  L.lufsBalance = function (text, target) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مقطع — مثال: مشهد1 | -19.2'] };
    var tgt = num(target); if (tgt == null) tgt = -16;
    var rows = []; var cmds = []; var worst = 0;
    ls.forEach(function (ln, i) {
      var parts = ln.split('|').map(function (x) { return x.trim(); });
      var name = parts.length > 1 ? parts[0] : ('مقطع ' + (i + 1));
      var cur = num(parts.length > 1 ? parts[1] : parts[0]);
      if (cur == null) { rows.push(name + ': ⚠️ مفيش رقم LUFS'); return; }
      var gain = r1(tgt - cur);
      worst = Math.max(worst, Math.abs(gain));
      rows.push(name + ': ' + cur + ' ← gain ' + (gain >= 0 ? '+' : '') + gain + ' dB');
      cmds.push('ffmpeg -i ' + name.replace(/\s+/g, '_') + '.mp4 -af "volume=' + gain + 'dB" -c:v copy out_' + name.replace(/\s+/g, '_') + '.mp4');
    });
    var score = clamp10(10 - Math.round(worst / 2));
    var notes = rows.concat(['الهدف: ' + tgt + ' LUFS — أكبر تصليح مطلوب: ' + r1(worst) + ' dB (patch-only: عدّل المقاطع البعيدة بس، وبعدين قيس الملف النهائي كله)']);
    return { ok: true, score: score, worst: r1(worst), cmds: cmds, notes: notes, copyText: cmds.join('\n') };
  };

  // 330) توزيع زمن المشاهد بوزن الاحتفاظ: مشاهد أبكر وأقوى تاخد زمن أكتر
  L.sceneAllocate = function (text, totalSec) {
    var ls = lines(text);
    if (ls.length < 2) return { ok: false, notes: ['سطر لكل مشهد (نص المشهد) — على الأقل مشهدين'] };
    var total = num(totalSec) || 60;
    var weights = ls.map(function (ln, i) {
      var w = words(ln).length;
      var hookBoost = i === 0 ? 1.3 : (i === ls.length - 1 ? 1.15 : 1);
      return Math.max(1, w) * hookBoost;
    });
    var sum = weights.reduce(function (a, b) { return a + b; }, 0);
    var t = 0; var rows = []; var flags = 0;
    ls.forEach(function (ln, i) {
      var dur = r1(total * weights[i] / sum);
      var start = r1(t); t = r1(t + dur);
      var flag = '';
      if (dur > 8) { flag = ' ⚠️ أطول من ٨ ثوانٍ — خطر هبوط احتفاظ، قسّمه أو قصّره'; flags++; }
      if (dur < 1.8) { flag = ' ⚠️ قصير قوي — المشاهد مش هيلحق يفهم'; flags++; }
      rows.push('مشهد ' + (i + 1) + ': ' + start + '–' + t + ' ث (' + dur + ' ث)' + flag);
    });
    var score = clamp10(10 - flags * 2);
    var notes = rows.concat(['الإجمالي: ' + total + ' ث على ' + ls.length + ' مشهد — الهوك والنهاية واخدين وزن أعلى']);
    return { ok: true, score: score, rows: rows, flags: flags, notes: notes, copyText: rows.join('\n') };
  };

  // 331) تباين حي: نسبة WCAG من ألوان rgb
  function lum(r, g, b) {
    function f(c) { c = c / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }
  L.contrastRatio = function (fg, bg) {
    function parse(c) {
      var m = String(c || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      return m ? [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)] : null;
    }
    var a = parse(fg), b = parse(bg);
    if (!a || !b) return null;
    var l1 = lum(a[0], a[1], a[2]), l2 = lum(b[0], b[1], b[2]);
    var hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    return r1((hi + 0.05) / (lo + 0.05) * 10) / 10;
  };
  L.contrastVerdict = function (pairs) {
    if (!pairs || !pairs.length) return { ok: false, notes: ['مفيش عناصر مرئية اتقاست — افتح الشات الأول'] };
    var bad = pairs.filter(function (p) { return p.ratio != null && p.ratio < 4.5; });
    var score = clamp10(10 - Math.round(bad.length / Math.max(1, pairs.length) * 10));
    var notes = ['اتقاس ' + pairs.length + ' عنصر نصي — ضعيف التباين (<4.5:1): ' + bad.length];
    bad.slice(0, 5).forEach(function (p) { notes.push('⚠️ «' + String(p.label || '').slice(0, 30) + '» تباينه ' + p.ratio + ':1 — صعب يقرأ في الشمس'); });
    if (!bad.length) notes.push('✅ كل النصوص المرئية عدّت حد WCAG ‏4.5:1');
    return { ok: true, score: score, bad: bad.length, total: pairs.length, notes: notes };
  };

  // 332) تكرار دلالي: جمل شبه بعضها في المعنى جوه نفس الرد
  function jaccard(a, b) {
    // overlap coefficient (shared / smaller set) — catches Arabic paraphrases
    // that swap synonyms, where plain Jaccard under-counts.
    var sa = {}, sb = {};
    words(a).forEach(function (w) { sa[w] = true; });
    words(b).forEach(function (w) { sb[w] = true; });
    var inter = 0;
    Object.keys(sa).forEach(function (w) { if (sb[w]) inter++; });
    var minSet = Math.min(Object.keys(sa).length, Object.keys(sb).length);
    return minSet ? inter / minSet : 0;
  }
  L.semanticRepeat = function (text) {
    var sents = String(text || '').split(/[.!؟?\n]+/).map(function (x) { return x.trim(); }).filter(function (x) { return words(x).length >= 4; });
    if (sents.length < 3) return { ok: false, notes: ['الصق نص فيه ٣ جمل على الأقل'] };
    var dups = [];
    for (var i = 0; i < sents.length; i++) {
      for (var j = i + 1; j < sents.length; j++) {
        var sim = jaccard(sents[i], sents[j]);
        var shared = words(sents[i]).filter(function (w) { return words(sents[j]).indexOf(w) >= 0 && w.length > 2; }).length;
        if (sim >= 0.35 && shared >= 3) dups.push({ a: i + 1, b: j + 1, sim: Math.round(sim * 100) });
      }
    }
    var fillerPct = Math.round(dups.length / Math.max(1, sents.length) * 100);
    var score = clamp10(10 - dups.length * 2 - Math.floor(fillerPct / 25));
    var notes = ['جمل: ' + sents.length + ' — أزواج مكررة المعنى: ' + dups.length + ' — حشو تقريبي: ' + fillerPct + '%'];
    dups.slice(0, 4).forEach(function (d) { notes.push('⚠️ جملة ' + d.a + ' ≈ جملة ' + d.b + ' (تشابه ' + d.sim + '%) — احذف واحدة'); });
    if (!dups.length) notes.push('✅ مفيش تكرار دلالي — كل جملة بتضيف معنى جديد');
    return { ok: true, score: score, dups: dups, fillerPct: fillerPct, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta70panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 326–332'); h.style.flex = '1';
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

  tool('326) كاشف التناقض الداخلي (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص الرد — هدور على أرقام بوحدتين ونعم/لا متضاربة'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'افحص التناقض'); var o = out(s);
    b.onclick = function () { scored(o, L.contradictions(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('327) ميزانية زمن الإجابة (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'اكتب سؤالك قبل ما تبعته'; t.style.minHeight = '60px';
    var lk = el('input'); lk.placeholder = 'عدد الروابط في الرسالة (٠–٥)'; lk.inputMode = 'numeric';
    var b = el('button', 'ta22btn primary', 'احسب الميزانية'); var o = out(s);
    b.onclick = function () { scored(o, L.timeBudget(t.value, lk.value, 20)); };
    s.appendChild(t); s.appendChild(lk); s.appendChild(b);
  });

  tool('328) فحص مخاطر الرابط (تصفح)', function (s) {
    var t = el('input'); t.placeholder = 'الصق الرابط قبل ما تفتحه'; t.dir = 'ltr';
    var b = el('button', 'ta22btn primary', 'افحص الرابط'); var o = out(s);
    b.onclick = function () { scored(o, L.linkRisk(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('329) موازنة صوت المقاطع LUFS (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مقطع — مثال: مشهد1 | -19.2'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'احسب الـ gain'); var o = out(s);
    b.onclick = function () { var r = L.lufsBalance(t.value); scored(o, r); if (r.ok && r.copyText) copy(r.copyText, 'أوامر ffmpeg اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('330) توزيع زمن المشاهد بالاحتفاظ (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد (نص المشهد)'; t.style.minHeight = '90px';
    var tot = el('input'); tot.placeholder = 'الزمن الكلي بالثواني (الافتراضي ٦٠)'; tot.inputMode = 'numeric';
    var b = el('button', 'ta22btn primary', 'وزّع الزمن'); var o = out(s);
    b.onclick = function () { var r = L.sceneAllocate(t.value, tot.value); scored(o, r); if (r.ok && r.copyText) copy(r.copyText, 'خطة المشاهد اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(tot); s.appendChild(b);
  });

  tool('331) تباين الألوان على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'قيس تباين نصوص الصفحة دلوقتي'); var o = out(s);
    b.onclick = function () {
      var pairs = [];
      document.querySelectorAll('.msg, .chip, button, h1, h3, p').forEach(function (n) {
        if (n.offsetParent === null) return;
        var cs = getComputedStyle(n);
        var ratio = L.contrastRatio(cs.color, cs.backgroundColor);
        if (ratio != null && (n.textContent || '').trim()) pairs.push({ ratio: ratio, label: (n.textContent || '').trim() });
      });
      var r = L.contrastVerdict(pairs.slice(0, 60));
      scored(o, r);
      if (r.ok) copy('تباين زيكو: ' + r.bad + ' ضعيف من ' + r.total + ' (' + r.score + '/10)', 'النتيجة اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('332) كاشف التكرار الدلالي (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق نص الرد — هدور على جمل بتقول نفس المعنى مرتين'; t.style.minHeight = '90px';
    var b = el('button', 'ta22btn primary', 'افحص التكرار'); var o = out(s);
    b.onclick = function () { scored(o, L.semanticRepeat(t.value)); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta70drawerSec')) return;
    var sec = el('div'); sec.id = 'ta70drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 326–332');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta70drawerSec')) clearInterval(iv); }, 500);
})();
