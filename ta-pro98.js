// ta-pro98-v1 — hourly 2026-12-18 04:49 Cairo: items 508-514
// 508 truncated sentence audit (quality: مدقق الجمل المبتورة),
// 509 preload priority planner (speed: مخطط أولوية التحميل المسبق),
// 510 redirect chain audit (browsing: مدقق سلاسل إعادة التوجيه),
// 511 dialogue breath balance (production: مدقق توازن أنفاس الحوار),
// 512 line-opening repetition audit (production: مدقق تكرار افتتاحيات السطور),
// 513 live link scan (interface: فحص الروابط حي),
// 514 CSS variables audit (tools: مدقق متغيرات CSS).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro98-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }

  // 508) الجمل المبتورة: قوس مفتوح أو جملة واقفة على «لكن» بتفضح النص المنسوخ ناقص
  var DANGLING = ['و', 'لكن', 'لأن', 'لان', 'ثم', 'أو', 'او', 'في', 'من', 'على', 'إلى', 'الى', 'أن', 'ان', 'ما', 'لا', 'مع', 'عند', 'بعد', 'قبل', 'and', 'but', 'the', 'of', 'to'];
  L.truncated = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['الصق النص — المدقق بيمسك الجمل المبتورة والأقواس المفتوحة'] };
    var unbalanced = 0, dangling = 0, noPunct = 0, bad = [], fixed = [];
    ls.forEach(function (ln) {
      var flags = [];
      var pairs = [['(', ')'], ['[', ']'], ['{', '}'], ['«', '»']];
      var closeFix = '';
      pairs.forEach(function (pr) {
        var open = ln.split(pr[0]).length - 1, close = ln.split(pr[1]).length - 1;
        if (open > close) { flags.push('قوس ' + pr[0] + ' مفتوح بلا إغلاق'); for (var i = 0; i < open - close; i++) closeFix += pr[1]; }
        if (close > open) flags.push('قوس ' + pr[1] + ' زائد بلا فتح');
      });
      var dq = (ln.match(/"/g) || []).length;
      if (dq % 2 === 1) { flags.push('علامة تنصيص مفتوحة'); closeFix += '"'; }
      if (flags.length) unbalanced++;
      var words = ln.replace(/[^\u0600-\u06FFa-zA-Z\s]/g, ' ').split(/\s+/).filter(Boolean);
      var last = words.length ? words[words.length - 1].toLowerCase() : '';
      var isDangling = DANGLING.indexOf(last) >= 0 || /[،,؛:]$/.test(ln);
      if (isDangling) { dangling++; flags.push('واقفة على «' + (last || 'فاصلة') + '» — الجملة ما كملتش'); }
      var hasPunct = /[.؟!…]$/.test(ln) || /[.؟!…]["»)]$/.test(ln);
      if (!hasPunct && words.length >= 4 && !isDangling) { noPunct++; flags.push('بلا علامة نهاية'); }
      if (flags.length) bad.push('«' + ln.slice(0, 45) + (ln.length > 45 ? '…' : '') + '»: ' + flags.join('، '));
      var fx = ln + closeFix;
      if (!/[.؟!…]$/.test(fx) && !isDangling) fx += '.';
      fixed.push(fx);
    });
    var score = clamp10(10 - unbalanced * 2 - dangling * 2 - noPunct);
    var notes = ['سطور: ' + ls.length + ' — أقواس/تنصيص مفتوحة: ' + unbalanced + ' — جمل مبتورة: ' + dangling + ' — بلا علامة نهاية: ' + noPunct];
    bad.slice(0, 5).forEach(function (b) { notes.push('🚨 ' + b); });
    if (dangling) notes.push('⚠️ الجملة الواقفة على أداة ربط معناها النسخ اتقطع في النص — راجع المصدر قبل النشر');
    if (score >= 9) notes.push('✅ الجمل مكتملة — مفيش نسخ مقطوع');
    notes.push('🔧 نسخة مقفولة الأقواس اتنسخت');
    return { ok: true, score: score, total: ls.length, unbalanced: unbalanced, dangling: dangling, noPunct: noPunct, fixedText: fixed.join('\n'), notes: notes };
  };

  // 509) التحميل المسبق: preload لكل حاجة = أولوية لولا حاجة
  L.preloadPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مورد — الاسم | النوع (صورة/خط/سكربت/ستايل) | KB | الموضع (فوق/تحت): صورة البطل | صورة | 180 | فوق'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var kb = num(p[2]);
      if (kb === null || kb < 0) { invalid++; return; }
      var type = /خط|font/i.test(p[1]) ? 'font' : /سكربت|script|js/i.test(p[1]) ? 'script' : /ستايل|css/i.test(p[1]) ? 'style' : 'image';
      var above = /فوق|above|hero/i.test(p[3] || '');
      rows.push({ name: p[0], type: type, kb: kb, above: above });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مورد مفهوم على الأقل — صورة البطل | صورة | 180 | فوق'] };
    var preloads = rows.filter(function (r) { return r.above && (r.type === 'image' || r.type === 'font' || r.type === 'style'); });
    var waste = rows.filter(function (r) { return !r.above; });
    var scriptPreload = rows.filter(function (r) { return r.type === 'script' && r.above; });
    var heavyHero = preloads.filter(function (r) { return r.kb > 300; });
    var tooMany = preloads.length > 3;
    var score = clamp10(10 - (tooMany ? 2 : 0) - scriptPreload.length - heavyHero.length);
    var notes = ['موارد: ' + rows.length + ' — تستاهل preload: ' + preloads.length + ' — تحت الطية (ما تتحملش مسبقًا): ' + waste.length];
    if (tooMany) notes.push('🚨 ' + preloads.length + ' موارد preload — فوق 3 الأولوية بتضيع، اختار الأهم بس');
    scriptPreload.forEach(function (r) { notes.push('⚠️ «' + r.name + '» سكربت — preload للسكربتات نادرًا ما يكسب، defer أنفع'); });
    heavyHero.forEach(function (r) { notes.push('🚨 «' + r.name + '» ' + r.kb + ' KB فوق الطية — preload بيوصّله بدري بس الحجم نفسه بيأخر الرسم، اضغطه'); });
    if (score >= 9) notes.push('✅ خطة preload مركزة — الأهم بس بيتحمل بدري');
    notes.push('🔧 وسوم preload اتنسخت');
    var asMap = { image: 'image', font: 'font', style: 'style', script: 'script' };
    var planText = preloads.slice(0, 3).map(function (r) {
      var extra = r.type === 'font' ? ' crossorigin' : (r.type === 'image' ? ' fetchpriority="high"' : '');
      return '<link rel="preload" as="' + asMap[r.type] + '" href="' + r.name + '"' + extra + '>';
    }).join('\n');
    return { ok: true, score: score, resources: rows.length, preloads: preloads.length, tooMany: tooMany, planText: planText, notes: notes };
  };

  // 510) سلاسل التوجيه: كل قفزة زيادة تأخير، وحلقة توجيه بتقفل الصفحة
  L.redirectChains = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل سلسلة — الروابط مفصولة بـ ->: https://a.com/x -> https://a.com/y -> https://a.com/z'] };
    var chains = [], invalid = 0;
    ls.forEach(function (ln) {
      var parts = ln.split(/->|→|←/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (parts.length < 2) { invalid++; return; }
      chains.push(parts);
    });
    if (!chains.length) return { ok: false, notes: ['محتاج سلسلة مفهومة على الأقل — a -> b'] };
    var long = 0, loops = 0, downgrades = 0, bad = [], fixed = [];
    chains.forEach(function (ch) {
      var hops = ch.length - 1;
      var flags = [];
      if (hops > 2) { long++; flags.push(hops + ' قفزات'); }
      var seen = {}, loop = false;
      ch.forEach(function (u) { if (seen[u]) loop = true; seen[u] = true; });
      if (loop) { loops++; flags.push('حلقة توجيه'); }
      for (var i = 1; i < ch.length; i++) {
        if (/^https:\/\//i.test(ch[i - 1]) && /^http:\/\//i.test(ch[i])) { downgrades++; flags.push('نزول https→http'); break; }
      }
      if (flags.length) bad.push(ch.join(' -> ').slice(0, 70) + ': ' + flags.join('، '));
      fixed.push(ch[0] + ' -> ' + ch[ch.length - 1]);
    });
    var score = clamp10(10 - long * 2 - loops * 3 - downgrades * 2);
    var notes = ['سلاسل: ' + chains.length + ' — طويلة فوق قفزتين: ' + long + ' — حلقات: ' + loops + ' — نزول لـ http: ' + downgrades];
    bad.slice(0, 5).forEach(function (b) { notes.push('🚨 ' + b); });
    if (loops) notes.push('⚠️ حلقة التوجيه بتخلي المتصفح يوقف الصفحة برسالة خطأ — الزائر ما بيوصلش أصلًا');
    if (long) notes.push('⚠️ كل قفزة ~100–300ms تأخير — اختصر السلسلة للوجهة النهائية على طول');
    if (score >= 9) notes.push('✅ السلاسل قصيرة وآمنة — قفزة واحدة للوجهة');
    notes.push('🔧 سلاسل مختصرة (أول → أخير) اتنسخت');
    return { ok: true, score: score, chains: chains.length, long: long, loops: loops, downgrades: downgrades, fixedText: fixed.join('\n'), notes: notes };
  };

  // 511) أنفاس الحوار: كلام 12 ثانية من غير نَفَس بيخنق النطق، وصمت فوق 40% هواء ميت
  L.breathBalance = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | كلام بالثواني | صمت بالثواني: F1 | 8 | 1.5'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var speech = num(p[1]), silence = num(p[2]);
      if (speech === null || silence === null || speech < 0 || silence < 0) { invalid++; return; }
      rows.push({ name: p[0], speech: speech, silence: silence });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — F1 | 8 | 1.5'] };
    var breathless = rows.filter(function (r) { return r.speech > 12; });
    var deadAir = rows.filter(function (r) { var t = r.speech + r.silence; return t > 0 && r.silence / t > 0.4; });
    var totalSpeech = rows.reduce(function (s, r) { return s + r.speech; }, 0);
    var totalSilence = rows.reduce(function (s, r) { return s + r.silence; }, 0);
    var score = clamp10(10 - breathless.length * 2 - deadAir.length);
    var notes = ['مشاهد: ' + rows.length + ' — كلام كلي: ' + r1(totalSpeech) + ' ث — صمت كلي: ' + r1(totalSilence) + ' ث — بلا نَفَس فوق 12 ث: ' + breathless.length + ' — هواء ميت صمت فوق 40%: ' + deadAir.length];
    breathless.slice(0, 4).forEach(function (r) { notes.push('🚨 ' + r.name + ': كلام ' + r.speech + ' ث متواصل — النطق هيتخنق، اقسمه بأنفاس 0.4 ث كل 8 ثوانٍ'); });
    deadAir.slice(0, 4).forEach(function (r) { notes.push('⚠️ ' + r.name + ': الصمت ' + Math.round(r.silence / (r.speech + r.silence) * 100) + '% من المشهد — هواء ميت بيطفّش إلا لو صمت ذروة مقصود'); });
    if (score >= 9) notes.push('✅ الأنفاس متوازنة — كلام بيتنفس وصمت في محله');
    notes.push('🔧 خطة الأنفاس اتنسخت');
    var planText = rows.map(function (r) {
      var chunks = Math.max(1, Math.ceil(r.speech / 8));
      var newSilence = r1(Math.min(r.silence, (r.speech / 3) || 0.4));
      return r.name + ' | كلام ' + r1(r.speech) + ' على ' + chunks + ' دفعة' + (chunks > 1 ? ' بأنفاس 0.4' : '') + ' | صمت ' + newSilence;
    }).join('\n');
    return { ok: true, score: score, scenes: rows.length, breathless: breathless.length, deadAir: deadAir.length, planText: planText, notes: notes };
  };

  // 512) افتتاحيات السطور: 3 سطور ورا بعض تبدأ بنفس الكلمة = إيقاع ممل بيتسمع
  function normWord(w) {
    return String(w || '').replace(/[^\u0600-\u06FFa-zA-Z]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').toLowerCase();
  }
  L.openingRepetition = function (text) {
    var ls = lines(text);
    if (ls.length < 3) return { ok: false, notes: ['الصق 3 سطور حوار على الأقل — سطر لكل سطر منطوق'] };
    var openings = ls.map(function (ln) {
      var w = ln.split(/\s+/).map(normWord).filter(Boolean);
      return w.length ? w[0] : '';
    });
    var maxRun = 1, run = 1;
    for (var i = 1; i < openings.length; i++) { run = openings[i] === openings[i - 1] ? run + 1 : 1; if (run > maxRun) maxRun = run; }
    var counts = {};
    openings.forEach(function (o) { counts[o] = (counts[o] || 0) + 1; });
    var topWord = '', topCount = 0;
    Object.keys(counts).forEach(function (k) { if (counts[k] > topCount) { topCount = counts[k]; topWord = k; } });
    var topShare = openings.length ? topCount / openings.length : 0;
    var seen = {}, dupLines = 0;
    ls.forEach(function (ln) { var k = ln.replace(/\s+/g, ' '); if (seen[k]) dupLines++; seen[k] = true; });
    var dominant = topShare > 0.3 && openings.length >= 5;
    var score = clamp10(10 - (maxRun >= 3 ? 2 : 0) - (dominant ? 2 : 0) - dupLines * 2);
    var notes = ['سطور: ' + ls.length + ' — أطول تتابع بنفس الافتتاحية: ' + maxRun + ' — أكثر افتتاحية «' + topWord + '» ×' + topCount + ' (' + Math.round(topShare * 100) + '%) — سطور مكررة حرفيًا: ' + dupLines];
    if (maxRun >= 3) notes.push('🚨 ' + maxRun + ' سطور ورا بعض بتبدأ بـ«' + topWord + '» — الأذن بتلقط الرتابة قبل العقل');
    if (dominant && maxRun < 3) notes.push('⚠️ افتتاحية واحدة مسيطرة على ' + Math.round(topShare * 100) + '% من السطور — نوّع مداخل الكلام');
    if (dupLines) notes.push('🚨 ' + dupLines + ' سطر مكرر حرفيًا — غالبًا لصق مزدوج، احذفه إلا لو تكرار مقصود للذروة');
    if (score >= 9) notes.push('✅ الافتتاحيات متنوعة — كل سطر بيفتح بابه بنفسه');
    notes.push('🔧 قائمة الافتتاحيات اتنسخت');
    var planText = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).map(function (k) { return k + ' ×' + counts[k]; }).join('\n');
    return { ok: true, score: score, total: ls.length, maxRun: maxRun, topWord: topWord, topShare: r2(topShare), dupLines: dupLines, planText: planText, notes: notes };
  };

  // 513) الروابط الحية: رابط بـ href="#" زر ميت، و_blank بلا noopener ثغرة تبويب
  L.liveLinks = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على روابط الصفحة الحية'] };
    var dead = 0, unsafe = 0, empty = 0, bad = [];
    samples.forEach(function (s) {
      var href = String(s.href || '').trim();
      var flags = [];
      if (!href || href === '#' || /^javascript:/i.test(href)) { dead++; flags.push('رابط ميت (' + (href || 'فارغ') + ')'); }
      if (s.target === '_blank' && !/noopener/i.test(s.rel || '')) { unsafe++; flags.push('_blank بلا noopener'); }
      if (!String(s.text || '').trim() && !s.aria) { empty++; flags.push('بلا نص ولا aria-label'); }
      if (flags.length) bad.push(s.name + ': ' + flags.join('، '));
    });
    var score = clamp10(10 - dead * 2 - unsafe - empty);
    var notes = ['روابط مفحوصة: ' + samples.length + ' — ميتة: ' + dead + ' — _blank غير آمنة: ' + unsafe + ' — بلا نص: ' + empty];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (dead) notes.push('⚠️ الرابط الميت بيبان شغال وبيعمل لا حاجة — الزائر بيحس الموقع مكسور');
    if (unsafe) notes.push('⚠️ _blank بلا noopener بيخلي الصفحة المفتوحة تتحكم في تبويبك (tabnabbing)');
    if (score >= 9) notes.push('✅ الروابط حية وآمنة — كل رابط بيودّي لمكان');
    return { ok: true, score: score, total: samples.length, dead: dead, unsafe: unsafe, empty: empty, notes: notes };
  };

  // 514) متغيرات CSS: var() لمتغير مش معرّف بيقع بصمت، والمعرّف مرتين آخره بيكسب
  L.cssVars = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق CSS — المدقق بيقارن تعريفات --vars باستخدامات var()'] };
    var defs = {}, defCount = {}, uses = {};
    var m;
    var defRe = /(--[A-Za-z0-9_-]+)\s*:\s*([^;{}]+);/g;
    while ((m = defRe.exec(src)) !== null) { defs[m[1]] = m[2].trim(); defCount[m[1]] = (defCount[m[1]] || 0) + 1; }
    var useRe = /var\(\s*(--[A-Za-z0-9_-]+)/g;
    while ((m = useRe.exec(src)) !== null) { uses[m[1]] = (uses[m[1]] || 0) + 1; }
    var defNames = Object.keys(defs), useNames = Object.keys(uses);
    if (!defNames.length && !useNames.length) return { ok: false, notes: ['محتاج CSS فيه متغيرات — --acc: #7c5cff; واستخدام var(--acc)'] };
    var undefinedVars = useNames.filter(function (n) { return !(n in defs); });
    var unused = defNames.filter(function (n) { return !(n in uses); });
    var dupDefs = defNames.filter(function (n) { return defCount[n] > 1; });
    var badNames = defNames.filter(function (n) { return !/^--[a-z][a-z0-9-]*$/.test(n); });
    var score = clamp10(10 - undefinedVars.length * 2 - dupDefs.length - unused.length - badNames.length);
    var notes = ['معرّفة: ' + defNames.length + ' — مستخدمة: ' + useNames.length + ' — غير معرّفة: ' + undefinedVars.length + ' — معرّفة ومش مستخدمة: ' + unused.length + ' — تعريفات مكررة: ' + dupDefs.length];
    undefinedVars.slice(0, 5).forEach(function (n) { notes.push('🚨 var(' + n + ') مستخدم ومش معرّف — القيمة هتقع بصمت للافتراضي'); });
    dupDefs.slice(0, 4).forEach(function (n) { notes.push('⚠️ ' + n + ' معرّف ' + defCount[n] + ' مرات — الأخير بيكسب والباقي ميت'); });
    if (unused.length) notes.push('⚠️ ' + unused.length + ' متغير معرّف ومش مستخدم — احذفه أو استخدمه');
    if (badNames.length) notes.push('⚠️ أسماء بره kebab-case: ' + badNames.slice(0, 3).join('، '));
    if (score >= 9) notes.push('✅ المتغيرات متسقة — كل var() ليها تعريف');
    notes.push('🔧 كتلة :root منظفة اتنسخت');
    var fixedText = ':root {\n' + defNames.map(function (n) { return '  ' + n + ': ' + defs[n] + ';'; }).join('\n') + '\n}';
    return { ok: true, score: score, defined: defNames.length, used: useNames.length, undefinedVars: undefinedVars.length, unused: unused.length, dupDefs: dupDefs.length, fixedText: fixedText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta98panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 508–514'); h.style.flex = '1';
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

  tool('508) مدقق الجمل المبتورة (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nالمشهد بدأ في الليل لكن'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الجمل المبتورة'); var o = out(s);
    b.onclick = function () { var r = L.truncated(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'النسخة المقفولة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('509) مخطط أولوية التحميل المسبق (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مورد — الاسم | النوع | KB | فوق/تحت:\nhero.jpg | صورة | 180 | فوق'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب خطة التحميل المسبق'); var o = out(s);
    b.onclick = function () { var r = L.preloadPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'وسوم preload اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('510) مدقق سلاسل إعادة التوجيه (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل سلسلة:\nhttps://a.com/x -> https://a.com/y'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق سلاسل التوجيه'); var o = out(s);
    b.onclick = function () { var r = L.redirectChains(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'السلاسل المختصرة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('511) مدقق توازن أنفاس الحوار (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | كلام ث | صمت ث:\nF1 | 14 | 1'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق توازن الأنفاس'); var o = out(s);
    b.onclick = function () { var r = L.breathBalance(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الأنفاس اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('512) مدقق تكرار افتتاحيات السطور (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل سطر منطوق:\nأنا خايف من اللي جاي\nأنا مش قادر أكمل'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق تكرار الافتتاحيات'); var o = out(s);
    b.onclick = function () { var r = L.openingRepetition(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة الافتتاحيات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('513) فحص الروابط على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الروابط'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var links = document.querySelectorAll('a');
      for (var i = 0; i < links.length && samples.length < 200; i++) {
        var a = links[i];
        if (wrap.contains(a)) continue;
        samples.push({
          name: 'a' + (a.id ? '#' + a.id : '') + (a.textContent && a.textContent.trim() ? ' «' + a.textContent.trim().slice(0, 20) + '»' : ''),
          href: a.getAttribute('href') || '',
          target: a.getAttribute('target') || '',
          rel: a.getAttribute('rel') || '',
          text: a.textContent || '',
          aria: !!(a.getAttribute('aria-label') || a.getAttribute('title'))
        });
      }
      scored(o, L.liveLinks(samples));
    };
    s.appendChild(b);
  });

  tool('514) مدقق متغيرات CSS (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = ':root{--acc:#7c5cff;} .x{color:var(--acc);}'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق متغيرات CSS'); var o = out(s);
    b.onclick = function () { var r = L.cssVars(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'كتلة :root اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta98drawerSec')) return;
    var sec = el('div'); sec.id = 'ta98drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 508–514');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta98drawerSec')) clearInterval(iv); }, 500);
})();
