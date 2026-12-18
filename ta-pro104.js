// ta-pro104-v1 — hourly 2026-12-18 15:21 Cairo: items 550-556
// 550 adjacent repeat audit (quality: مدقق التكرار المتجاور),
// 551 video bitrate plan (speed: مخطط معدل بت الفيديو),
// 552 ARIA audit (browsing: مدقق ARIA),
// 553 dialogue balance (production: موازن الحوار),
// 554 loop ending audit (production: مدقق نهاية اللوب),
// 555 live autoplay audit (interface: فحص التشغيل التلقائي حي),
// 556 money format audit (tools: مدقق تنسيق المبالغ).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro104-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function normWord(w) {
    return String(w || '').replace(/[^\u0600-\u06FFa-zA-Z0-9]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
  }
  function hasArabic(s) { return /[\u0600-\u06FF]/.test(String(s || '')); }

  // 550) التكرار المتجاور: كلمة مكررة ورا بعضها غلطة كتابة أو توليد، والقارئ بيلقطها فورًا
  L.adjacentRepeatAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق النص — المدقق بيدور على كلمات مكررة ورا بعضها'] };
    var tokens = [], m;
    var tRe = /\S+/g;
    while ((m = tRe.exec(src)) !== null) {
      var stripped = m[0].replace(/^[.،؟!؛:«»"()]+|[.،؟!؛:«»"()]+$/g, '');
      var sentence = (src.slice(0, m.index).match(/[.؟!…]/g) || []).length;
      tokens.push({ raw: m[0], word: stripped, norm: normWord(stripped), start: m.index, end: m.index + m[0].length, sentence: sentence });
    }
    var words = tokens.filter(function (t) { return t.norm; }).length;
    if (!words) return { ok: false, notes: ['محتاج كلمات فعلية في النص — علامات ترقيم لوحدها ما بتتدققش'] };
    var repeatList = [], tripleRepeats = 0, runLen = 0, prevNorm = '';
    var fixed = '', cursor = 0;
    tokens.forEach(function (t) {
      var isRepeat = !!t.norm && t.norm === prevNorm;
      if (isRepeat) {
        repeatList.push({ word: t.word, sentence: t.sentence });
        runLen++;
        cursor = t.end;
      } else {
        if (runLen >= 3) tripleRepeats++;
        runLen = t.norm ? 1 : 0;
        fixed += src.slice(cursor, t.end);
        cursor = t.end;
      }
      prevNorm = t.norm;
    });
    if (runLen >= 3) tripleRepeats++;
    fixed += src.slice(cursor);
    var repeats = repeatList.length;
    var score = clamp10(10 - Math.min(repeats, 5) - Math.min(tripleRepeats * 2, 3));
    var notes = ['كلمات: ' + words + ' — تكرارات متجاورة: ' + repeats + ' — تكرارات ثلاثية فأكتر: ' + tripleRepeats];
    repeatList.slice(0, 6).forEach(function (r) { notes.push('🚨 «' + r.word + '» مكررة ورا بعضها في جملة ' + (r.sentence + 1) + ' — احذف واحدة'); });
    if (tripleRepeats) notes.push('🚨 كلمة مكررة 3 مرات فأكتر ورا بعضها — دي علامة توليد علق، راجع السطر كله');
    if (score >= 9) notes.push('✅ مفيش تكرار متجاور — النص ماشي نضيف');
    notes.push('🔧 النص بعد حذف التكرارات اتنسخ');
    return { ok: true, score: score, words: words, repeats: repeats, tripleRepeats: tripleRepeats, repeatList: repeatList, planText: fixed, notes: notes };
  };

  // 551) معدل بت الفيديو: فوق 8 Mbps الملف تقيل على التحميل، و1080p بمعدل واطي صورتها مهروسة
  L.videoBitratePlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل فيديو — الفيديو | المدة ث | الحجم MB | العرض px: شورت | 60 | 37.5 | 1280'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var dur = num(p[1]), size = num(p[2]), width = p.length >= 4 ? num(p[3]) : null;
      if (dur === null || dur <= 0 || size === null || size < 0) { invalid++; return; }
      var bitrate = size * 8 / dur;
      rows.push({
        name: p[0], dur: dur, size: size, width: width, bitrate: bitrate,
        target: 5 * dur / 8,
        heavy: bitrate > 8, severe: bitrate > 15,
        mushy: width !== null && width >= 1920 && bitrate < 2
      });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج فيديو مفهوم على الأقل — شورت | 60 | 37.5 | 1280'] };
    var heavy = rows.filter(function (r) { return r.heavy; }).length;
    var severe = rows.filter(function (r) { return r.severe; }).length;
    var mushy = rows.filter(function (r) { return r.mushy; }).length;
    var maxBitrate = Math.max.apply(null, rows.map(function (r) { return r.bitrate; }));
    var score = clamp10(10 - Math.min(heavy, 3) - Math.min(severe, 2) - Math.min(mushy, 2));
    var notes = ['فيديوهات: ' + rows.length + ' — تقيلة فوق 8 Mbps: ' + heavy + ' — شديدة فوق 15 Mbps: ' + severe + ' — صورة مهروسة (1080p بمعدل واطي): ' + mushy + ' — أعلى معدل: ' + r2(maxBitrate) + ' Mbps'];
    rows.forEach(function (r) {
      if (r.severe) notes.push('🚨 «' + r.name + '» معدلها ' + r2(r.bitrate) + ' Mbps — ملف وحش، إعادة ترميز عند 5 Mbps هتنزله لـ ' + r1(r.target) + ' MB');
      else if (r.heavy) notes.push('⚠️ «' + r.name + '» معدلها ' + r2(r.bitrate) + ' Mbps فوق 8 — إعادة ترميز عند 5 Mbps هتوفر ' + r1(r.size - r.target) + ' MB');
      if (r.mushy) notes.push('⚠️ «' + r.name + '» عرض ' + r.width + 'px بمعدل ' + r2(r.bitrate) + ' Mbps بس — الصورة مهروسة، ارفع المعدل أو نزّل الدقة لـ 720p');
    });
    if (score >= 9) notes.push('✅ المعدلات في المنطقة الحلوة — جودة كويسة بحجم معقول');
    notes.push('🔧 خطة المعدلات والأحجام المستهدفة اتنسخت');
    var planText = rows.map(function (r) {
      var saving = r.size - r.target;
      var saveTxt = saving > 0 ? 'توفير ' + r1(saving) + ' MB' : 'أقل من الهدف بـ ' + r1(-saving) + ' MB';
      return r.name + ': حاليًا ' + r2(r.bitrate) + ' Mbps (' + r1(r.size) + ' MB) ← الهدف عند 5 Mbps: ' + r1(r.target) + ' MB (' + saveTxt + ')';
    }).join('\n');
    return { ok: true, score: score, videos: rows.length, heavy: heavy, severe: severe, mushy: mushy, maxBitrate: r2(maxBitrate), planText: planText, notes: notes };
  };

  // 552) ARIA: دور غلط أو عنصر مخفي قابل للتركيز بيكسر تجربة قارئ الشاشة بالكامل
  var ROLES = ['button', 'link', 'navigation', 'main', 'banner', 'contentinfo', 'complementary', 'search', 'form', 'dialog', 'alert', 'status', 'tab', 'tablist', 'tabpanel', 'menu', 'menuitem', 'list', 'listitem', 'img', 'presentation', 'none', 'heading', 'region', 'article', 'checkbox', 'radio', 'switch', 'slider', 'progressbar', 'textbox', 'combobox', 'listbox', 'option', 'grid', 'table', 'row', 'cell', 'columnheader', 'rowheader', 'toolbar', 'tooltip', 'separator', 'figure', 'group', 'document', 'application', 'tree', 'treeitem', 'spinbutton', 'marquee', 'timer', 'log', 'note', 'definition', 'term', 'directory', 'feed', 'math', 'scrollbar'];
  function getAttr(attrs, name) {
    var m = new RegExp(name + '\\s*=\\s*"([^"]*)"', 'i').exec(attrs) || new RegExp(name + "\\s*=\\s*'([^']*)'", 'i').exec(attrs);
    return m ? m[1] : null;
  }
  L.ariaAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق كود HTML — المدقق بيفحص الأدوار والتسميات والعناصر المخفية'] };
    var ids = {}, idm;
    var idRe = /id\s*=\s*"([^"]*)"/gi;
    while ((idm = idRe.exec(src)) !== null) ids[idm[1]] = true;
    var emptyAriaLabel = 0, badRole = 0, hiddenFocusable = 0, danglingLabelledby = 0, imgRoleNoLabel = 0;
    var issues = [], tags = 0, m;
    var tagRe = /<([a-zA-Z][\w-]*)([^>]*)>/g;
    while ((m = tagRe.exec(src)) !== null) {
      tags++;
      var tag = m[1].toLowerCase(), attrs = m[2] || '';
      var label = getAttr(attrs, 'aria-label');
      if (label !== null && !label.trim()) { emptyAriaLabel++; issues.push('<' + tag + '> aria-label فاضية — املأها بوصف حقيقي أو احذف السمة'); }
      var role = getAttr(attrs, 'role');
      var roleTokens = role ? role.toLowerCase().split(/\s+/).filter(Boolean) : [];
      var badTokens = roleTokens.filter(function (t) { return ROLES.indexOf(t) < 0; });
      if (badTokens.length) { badRole++; issues.push('<' + tag + '> الدور «' + badTokens[0] + '» مش دور ARIA معروف — استبدله بدور قياسي أو احذفه'); }
      var hidden = getAttr(attrs, 'aria-hidden');
      if (hidden !== null && hidden.trim().toLowerCase() === 'true') {
        var tab = getAttr(attrs, 'tabindex');
        var tabN = tab === null ? null : parseInt(tab, 10);
        var focusableTag = ['button', 'a', 'input', 'select', 'textarea'].indexOf(tag) >= 0;
        if (focusableTag || (tabN !== null && !isNaN(tabN) && tabN >= 0)) {
          hiddenFocusable++;
          issues.push('<' + tag + '> مخفي بـ aria-hidden وهو قابل للتركيز — قارئ الشاشة هيوصله ومش هيعرف يوصفه: شيل aria-hidden أو عطّل التركيز');
        }
      }
      var labelledby = getAttr(attrs, 'aria-labelledby');
      if (labelledby !== null) {
        labelledby.split(/\s+/).filter(Boolean).forEach(function (id) {
          if (!ids[id]) { danglingLabelledby++; issues.push('<' + tag + '> aria-labelledby بتشاور على «' + id + '» ومفيش عنصر بالـ id ده — صلح الـ id أو ضيف العنصر'); }
        });
      }
      if (roleTokens.indexOf('img') >= 0) {
        var hasLabel = (label !== null && !!label.trim()) || labelledby !== null;
        if (!hasLabel) { imgRoleNoLabel++; issues.push('<' + tag + '> role="img" بلا aria-label — قارئ الشاشة هيعديها صامتة: ضيف وصف أو role="presentation" لو زخرفية'); }
      }
    }
    if (!tags) return { ok: false, notes: ['محتاج وسوم HTML فعلية — <button aria-label="إغلاق">×</button>'] };
    var score = clamp10(10 - Math.min(emptyAriaLabel, 2) - Math.min(badRole, 2) - Math.min(hiddenFocusable * 2, 4) - Math.min(danglingLabelledby, 2) - Math.min(imgRoleNoLabel, 2));
    var notes = ['وسوم مفحوصة: ' + tags + ' — aria-label فاضية: ' + emptyAriaLabel + ' — أدوار غلط: ' + badRole + ' — مخفي قابل للتركيز: ' + hiddenFocusable + ' — عناوين معلقة: ' + danglingLabelledby + ' — صور بلا وصف: ' + imgRoleNoLabel];
    issues.slice(0, 6).forEach(function (i) { notes.push('🚨 ' + i); });
    if (score >= 9) notes.push('✅ ARIA سليمة — الأدوار والتسميات في مكانها');
    notes.push('🔧 قائمة المشاكل وحلولها اتنسخت');
    var planText = issues.length ? issues.map(function (i, idx) { return (idx + 1) + ') ' + i; }).join('\n') : 'لا مشاكل ARIA — الأدوار والتسميات سليمة';
    return { ok: true, score: score, tags: tags, emptyAriaLabel: emptyAriaLabel, badRole: badRole, hiddenFocusable: hiddenFocusable, danglingLabelledby: danglingLabelledby, imgRoleNoLabel: imgRoleNoLabel, planText: planText, notes: notes };
  };

  // 553) توازن الحوار: متحدث واخد فوق 70% من الكلام بيحوّل المشهد لمونولوج والباقيين ديكور
  L.dialogueBalance = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل متحدث — المتحدث | نص السطر أو عدد الكلمات: البطل | 50'] };
    var order = [], byWho = {};
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      var who = p[0];
      if (!who) return;
      var part = p.length >= 2 ? p.slice(1).join('|').trim() : '';
      var wc;
      if (/^\d+(\.\d+)?$/.test(digits(part))) wc = Math.round(parseFloat(digits(part)));
      else wc = part ? part.split(/\s+/).filter(function (w) { return normWord(w); }).length : 0;
      if (!(who in byWho)) { byWho[who] = 0; order.push(who); }
      byWho[who] += wc;
    });
    if (!order.length) return { ok: false, notes: ['محتاج متحدث واحد على الأقل — البطل | 50'] };
    var total = order.reduce(function (s, w) { return s + byWho[w]; }, 0);
    if (!total) return { ok: false, notes: ['محتاج كلمات فعلية — كل المتحدثين صامتين، مفيش حوار يتوازن'] };
    var shares = order.map(function (w) { return { who: w, words: byWho[w], share: byWho[w] / total * 100 }; });
    var dom = shares.slice().sort(function (a, b) { return b.words - a.words; })[0];
    var multi = order.length >= 2;
    var monologue = multi && dom.share > 70;
    var token = multi ? shares.filter(function (s) { return s.share < 10; }).length : 0;
    var silent = shares.filter(function (s) { return s.words === 0; }).length;
    var moveWords = dom.share > 60 ? Math.ceil(dom.words - 0.6 * total) : 0;
    var score = clamp10(10 - (monologue ? 3 : 0) - Math.min(token, 2) - Math.min(silent, 2));
    var notes = ['متحدثين: ' + order.length + ' — كلمات: ' + total + ' — أعلى حصة: ' + r1(dom.share) + '% (' + dom.who + ') — مونولوج: ' + (monologue ? 'أيوه' : 'لا') + ' — حصص رمزية تحت 10%: ' + token + ' — صامتين: ' + silent];
    if (monologue) notes.push('🚨 «' + dom.who + '» واخد ' + r1(dom.share) + '% من الكلام — المشهد مونولوج، انقل ' + moveWords + ' كلمة لغيره عشان حصته تنزل لـ 60%');
    else if (moveWords > 0) notes.push('⚠️ «' + dom.who + '» فوق 60% (' + r1(dom.share) + '%) — نقل ' + moveWords + ' كلمة هيوازن المشهد');
    shares.forEach(function (s) {
      if (s.words === 0) notes.push('🚨 «' + s.who + '» مذكور وصامت — اديله سطر أو احذفه من المشهد');
      else if (multi && s.share < 10) notes.push('⚠️ «' + s.who + '» حصته ' + r1(s.share) + '% بس — حضور رمزي، كبّر دوره أو ادمجه');
    });
    if (score >= 9) notes.push('✅ الحوار متوازن — كل متحدث واخد حقه');
    notes.push('🔧 جدول الحصص وخطة الموازنة اتنسخ');
    var planText = shares.map(function (s) { return s.who + ': ' + s.words + ' كلمة (' + r1(s.share) + '%)'; }).join('\n') +
      (moveWords > 0 ? '\nانقل ' + moveWords + ' كلمة من «' + dom.who + '» لغيره عشان أعلى حصة تنزل لـ 60%' : '\nأعلى حصة تحت 60% — مفيش نقل مطلوب');
    return { ok: true, score: score, speakers: order.length, totalWords: total, dominant: dom.who, dominantShare: r1(dom.share), monologue: monologue, token: token, silent: silent, moveWords: moveWords, planText: planText, notes: notes };
  };

  // 554) نهاية اللوب: آخر إطار لازم يطابق أول إطار عشان اللوب يلف بلا قفزة، والبطل أهم عنصر
  L.loopEndingAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل عنصر — العنصر | أول إطار | آخر إطار: البطل | واقف عند الباب | واقف عند الباب'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      rows.push({ name: p[0], first: p[1], last: p[2], match: normWord(p[1]) === normWord(p[2]) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج عنصر مفهوم على الأقل — البطل | واقف عند الباب | واقف عند الباب'] };
    var mismatches = rows.filter(function (r) { return !r.match; }).length;
    var subjectMismatch = !rows[0].match;
    var score = clamp10(10 - Math.min(mismatches * 2, 6) - (subjectMismatch ? 2 : 0));
    var notes = ['عناصر: ' + rows.length + ' — اختلافات أول/آخر إطار: ' + mismatches + ' — البطل الأساسي مختلف: ' + (subjectMismatch ? 'أيوه' : 'لا')];
    rows.forEach(function (r, i) {
      if (!r.match) notes.push('🚨 «' + r.name + '»: أول إطار «' + r.first + '» وآخر إطار «' + r.last + '» — اللوب هيقفز عند اللفة' + (i === 0 ? '، وده العنصر الأساسي فالقفزة هتبان فورًا' : ''));
    });
    if (score >= 9) notes.push('✅ النهاية مطابقة للبداية — اللوب هيلف بسلاسة');
    notes.push('🔧 المواصفة المصححة اتنسخت');
    var planText = rows.map(function (r) { return r.name + ' | ' + r.first + ' | ' + r.first; }).join('\n');
    return { ok: true, score: score, elements: rows.length, mismatches: mismatches, subjectMismatch: subjectMismatch, planText: planText, notes: notes };
  };

  // 555) التشغيل التلقائي حي: فيديو بيشتغل بصوت لوحده بيخض الزائر، وبلا playsinline بيفتح ملء شاشة على آيفون
  L.liveAutoplayAudit = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على فيديوهات الصفحة الحية'] };
    var loudAutoplay = 0, noInline = 0, loopLoud = 0, bad = [], fixes = [];
    samples.forEach(function (s) {
      var name = s.name || 'video';
      if (s.autoplay && !s.muted) {
        loudAutoplay++;
        if (s.loop) loopLoud++;
        bad.push(name + ': تشغيل تلقائي بصوت — بيخض الزائر والمتصفحات بتمنعه غالبًا');
        fixes.push(name + ': ضيف muted' + (s.playsInline ? '' : ' و playsinline'));
      } else if (s.autoplay && !s.playsInline) {
        fixes.push(name + ': ضيف playsinline');
      }
      if (s.autoplay && !s.playsInline) {
        noInline++;
        bad.push(name + ': تشغيل تلقائي بلا playsinline — على آيفون هيفتح ملء شاشة غصب عن الزائر');
      }
    });
    var score = clamp10(10 - Math.min(loudAutoplay * 3, 6) - Math.min(noInline, 3));
    var notes = ['فيديوهات مفحوصة: ' + samples.length + ' — تشغيل تلقائي بصوت: ' + loudAutoplay + ' — بلا playsinline: ' + noInline + ' — منها بيلف بصوت: ' + loopLoud];
    bad.slice(0, 6).forEach(function (b) { notes.push('🚨 ' + b); });
    if (!samples.length) notes.push('مفيش فيديوهات في الصفحة — مفيش حاجة تتفحص');
    if (score >= 9 && samples.length) notes.push('✅ التشغيل التلقائي مهذب — صامت وجوه الصفحة');
    if (fixes.length) notes.push('🔧 قائمة الإصلاح اتنسخت');
    var planText = fixes.length ? fixes.join('\n') : 'مفيش فيديوهات محتاجة إصلاح — التشغيل التلقائي سليم';
    return { ok: true, score: score, total: samples.length, loudAutoplay: loudAutoplay, noInline: noInline, loopLoud: loopLoud, planText: planText, notes: notes };
  };

  // 556) تنسيق المبالغ: خلط فواصل الآلاف والأرقام العربية والكسور بيخلي الأرقام تتقرأ غلط
  var CUR_RE = /(ج\.م|جنيه|\$|€|EGP|USD)/i;
  function parseAmount(line) {
    var orig = String(line || '');
    var hasArIndic = /[٠-٩۰-۹]/.test(orig);
    var hasLatin = /[0-9]/.test(orig);
    var cur = CUR_RE.exec(orig);
    var firstDigit = orig.search(/[0-9٠-٩۰-۹]/);
    var currency = cur ? cur[0] : '';
    var pos = cur ? (cur.index < firstDigit ? 'before' : 'after') : '';
    var stripped = digits(orig.replace(/(ج\.م|جنيه|\$|€|EGP|USD)/gi, ' '));
    var tm = /[0-9][0-9\s.,٬٫]*[0-9]|[0-9]/.exec(stripped);
    if (!tm) return null;
    var token = tm[0].trim();
    var intPart = token, fracPart = '', decimals = 0;
    if (token.indexOf('٫') >= 0) {
      var li = token.lastIndexOf('٫');
      intPart = token.slice(0, li);
      fracPart = token.slice(li + 1).replace(/[^0-9]/g, '');
      decimals = fracPart.length;
    } else {
      var lastSep = Math.max(token.lastIndexOf(','), token.lastIndexOf('.'));
      if (lastSep >= 0) {
        var sep = token.charAt(lastSep);
        var after = token.slice(lastSep + 1).replace(/[^0-9]/g, '');
        var before = token.slice(0, lastSep);
        var isThousands = false;
        if (after.length === 3) {
          var groups = before.split(sep).map(function (g) { return g.replace(/[^0-9]/g, ''); });
          isThousands = groups.length >= 1 && groups[0].length >= 1 && groups[0].length <= 3 && groups.slice(1).every(function (g) { return g.length === 3; }) && !/[0-9][\s.,٬][0-9]/.test(before.replace(new RegExp('\\' + sep, 'g'), ''));
        }
        if (after.length >= 1 && after.length <= 2) { intPart = before; fracPart = after; decimals = after.length; }
        else if (after.length === 3 && !isThousands) { intPart = before; fracPart = after; decimals = 3; }
        else if (after.length > 3) { intPart = before; fracPart = after; decimals = after.length; }
      }
    }
    var style = /[,\u066C]/.test(intPart) ? 'comma' : /\./.test(intPart) ? 'dot' : /[0-9]\s[0-9]/.test(intPart) ? 'space' : 'none';
    var intDigits = intPart.replace(/[^0-9]/g, '');
    var value = parseFloat(intDigits + (fracPart ? '.' + fracPart : ''));
    if (isNaN(value)) return null;
    return { value: value, style: style, decimals: decimals, hasArIndic: hasArIndic, hasLatin: hasLatin, currency: currency, pos: pos };
  }
  function formatAmount(v) {
    var v2 = Math.round(v * 100) / 100;
    var ip = Math.floor(v2);
    var fp = Math.round((v2 - ip) * 100);
    if (fp === 100) { ip++; fp = 0; }
    var s = String(ip), grouped = '';
    while (s.length > 3) { grouped = ',' + s.slice(-3) + grouped; s = s.slice(0, -3); }
    return s + grouped + '.' + (fp < 10 ? '0' : '') + fp;
  }
  L.moneyFormatAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مبلغ — مثال: 1,000.00 ج.م'] };
    var parsed = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = parseAmount(ln);
      if (!p) { invalid++; return; }
      parsed.push(p);
    });
    if (!parsed.length) return { ok: false, notes: ['محتاج مبلغ برقم واحد على الأقل — 1,000.00 ج.م'] };
    var styles = {}, decs = {}, poss = {};
    parsed.forEach(function (p) { styles[p.style] = true; decs[p.decimals] = true; if (p.pos) poss[p.pos] = true; });
    var mixedSeparators = Object.keys(styles).length > 1;
    var mixedDecimals = Object.keys(decs).length > 1;
    var mixedCurrencyPos = !!poss.before && !!poss.after;
    var anyAr = parsed.some(function (p) { return p.hasArIndic; });
    var anyLatinOnly = parsed.some(function (p) { return p.hasLatin && !p.hasArIndic; });
    var mixedDigits = anyAr && anyLatinOnly;
    var score = clamp10(10 - (mixedSeparators ? 2 : 0) - (mixedDigits ? 2 : 0) - (mixedDecimals ? 2 : 0) - (mixedCurrencyPos ? 1 : 0));
    var styleNames = { comma: 'فاصلة آلاف', dot: 'نقطة آلاف', space: 'مسافة آلاف', none: 'بلا فواصل' };
    var notes = ['مبالغ: ' + parsed.length + ' — فواصل مختلطة: ' + (mixedSeparators ? 'أيوه' : 'لا') + ' — أرقام عربية/لاتينية مختلطة: ' + (mixedDigits ? 'أيوه' : 'لا') + ' — كسور مختلطة: ' + (mixedDecimals ? 'أيوه' : 'لا') + ' — موضع عملة مختلط: ' + (mixedCurrencyPos ? 'أيوه' : 'لا')];
    if (mixedSeparators) notes.push('🚨 فواصل آلاف مختلطة (' + Object.keys(styles).map(function (s) { return styleNames[s]; }).join(' + ') + ') — الرقم الواحد بيتقرأ بصورتين');
    if (mixedDigits) notes.push('⚠️ أرقام عربية مشرقية ولاتينية في نفس القائمة — وحّدها لاتينية عشان النسخ والبحث');
    if (mixedDecimals) notes.push('⚠️ عدد خانات الكسر مختلف بين المبالغ (' + Object.keys(decs).sort().join(' و ') + ') — ثبّتها خانتين');
    if (mixedCurrencyPos) notes.push('⚠️ العملة مرة قبل الرقم ومرة بعده — وحّد موضعها بعد الرقم');
    if (score >= 9) notes.push('✅ التنسيق موحد — المبالغ بتتقرأ بلا لبس');
    notes.push('🔧 المبالغ الموحدة التنسيق اتنسخت');
    var planText = parsed.map(function (p) { return formatAmount(p.value) + (p.currency ? ' ' + p.currency : ''); }).join('\n');
    return { ok: true, score: score, amounts: parsed.length, mixedSeparators: mixedSeparators, mixedDigits: mixedDigits, mixedDecimals: mixedDecimals, mixedCurrencyPos: mixedCurrencyPos, planText: planText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta104panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 550–556'); h.style.flex = '1';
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

  tool('550) مدقق التكرار المتجاور (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nالبطل دخل البير. الصوت جاي من تحت؟'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التكرار المتجاور'); var o = out(s);
    b.onclick = function () { var r = L.adjacentRepeatAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'النص المنظف اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('551) مخطط معدل بت الفيديو (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل فيديو — الفيديو | المدة ث | الحجم MB | العرض px:\nشورت | 60 | 37.5 | 1280'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب معدل البت'); var o = out(s);
    b.onclick = function () { var r = L.videoBitratePlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة المعدلات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('552) مدقق ARIA (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق HTML:\n<button aria-label="إغلاق">×</button>'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق ARIA'); var o = out(s);
    b.onclick = function () { var r = L.ariaAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة المشاكل اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('553) موازن الحوار (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل متحدث — المتحدث | النص أو عدد الكلمات:\nالبطل | 50\nالبطلة | استنى شوية'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'وازن الحوار'); var o = out(s);
    b.onclick = function () { var r = L.dialogueBalance(t.value); scored(o, r); if (r.ok) copy(r.planText, 'جدول الحصص اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('554) مدقق نهاية اللوب (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل عنصر — العنصر | أول إطار | آخر إطار:\nالبطل | واقف عند الباب | واقف عند الباب'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق نهاية اللوب'); var o = out(s);
    b.onclick = function () { var r = L.loopEndingAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المواصفة المصححة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('555) فحص التشغيل التلقائي على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص التشغيل التلقائي'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var vids = document.querySelectorAll('video');
      for (var i = 0; i < vids.length; i++) {
        var v = vids[i];
        if (wrap.contains(v)) continue;
        samples.push({
          name: 'video' + (v.id ? '#' + v.id : ' ' + (i + 1)),
          autoplay: v.hasAttribute('autoplay') || v.autoplay === true,
          muted: v.hasAttribute('muted') || v.muted === true,
          loop: v.hasAttribute('loop') || v.loop === true,
          playsInline: v.hasAttribute('playsinline') || v.playsInline === true
        });
      }
      var r = L.liveAutoplayAudit(samples);
      scored(o, r);
      if (r.ok && r.planText) copy(r.planText, 'قائمة الإصلاح اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('556) مدقق تنسيق المبالغ (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مبلغ:\n1,000.00 ج.م'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق تنسيق المبالغ'); var o = out(s);
    b.onclick = function () { var r = L.moneyFormatAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المبالغ الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta104drawerSec')) return;
    var sec = el('div'); sec.id = 'ta104drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 550–556');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta104drawerSec')) clearInterval(iv); }, 500);
})();
