// ta-pro95-v1 — hourly 2026-12-18 01:26 Cairo: items 487-493
// 487 character name spelling audit (quality: مدقق اتساق أسماء الشخصيات),
// 488 event handler cost planner (speed: مخطط كلفة معالجات الأحداث),
// 489 HTTP status audit (browsing: مدقق حالات روابط HTTP),
// 490 eyeline match audit (production: مدقق اتجاه النظر بين المشاهد),
// 491 vertical crop safe-zone audit (production: مدقق منطقة الأمان للقص العمودي),
// 492 live icon-only button scan (interface: فحص الأزرار الأيقونية بلا اسم),
// 493 Egyptian phone audit (tools: مدقق أرقام الهواتف المصرية).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro95-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }
  function normAr(s) {
    return digits(s).toLowerCase()
      .replace(/[ً-ٰٟـ]/g, '')
      .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[،؛؟]/g, ' ')
      .replace(/[^؀-ۿa-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function editDist(a, b) {
    var m = a.length, n = b.length, dp = [], i, j;
    for (i = 0; i <= m; i++) { dp[i] = [i]; }
    for (j = 0; j <= n; j++) { dp[0][j] = j; }
    for (i = 1; i <= m; i++) {
      for (j = 1; j <= n; j++) {
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return dp[m][n];
  }

  // 487) اتساق الأسماء: «محمود» و«محموود» في نفس السكريبت = شخصيتان عند المشاهد والترجمة
  L.nameSpelling = function (text) {
    var ls = lines(text);
    if (ls.length < 2) return { ok: false, notes: ['سطر لكل ظهور للاسم — اكتب الأسماء زي ما هي مكتوبة في السكريبت'] };
    var groups = {}, order = [];
    ls.forEach(function (ln) {
      var raw = ln.split('|')[0].trim();
      if (!raw) return;
      var key = normAr(raw).replace(/\s/g, '');
      if (!key) return;
      if (!groups[key]) { groups[key] = { key: key, forms: {}, total: 0 }; order.push(key); }
      groups[key].forms[raw] = (groups[key].forms[raw] || 0) + 1;
      groups[key].total++;
    });
    var keys = order;
    if (!keys.length) return { ok: false, notes: ['محتاج أسماء مفهومة — سطر لكل ظهور'] };
    var spellingGroups = keys.filter(function (k) { return Object.keys(groups[k].forms).length > 1; });
    var pairs = [];
    for (var i = 0; i < keys.length; i++) {
      for (var j = i + 1; j < keys.length; j++) {
        var a = keys[i], b = keys[j];
        var tol = Math.max(a.length, b.length) >= 6 ? 2 : 1;
        var d = editDist(a, b);
        if (d > 0 && d <= tol) pairs.push({ a: a, b: b, d: d });
      }
    }
    function canonical(g) {
      var best = null, bestN = -1;
      Object.keys(g.forms).forEach(function (f) { if (g.forms[f] > bestN) { bestN = g.forms[f]; best = f; } });
      return best;
    }
    var score = clamp10(10 - pairs.length * 2 - spellingGroups.length);
    var notes = ['ظهورات: ' + ls.length + ' — أسماء مميزة: ' + keys.length + ' — أزواج مشبوهة: ' + pairs.length + ' — صيغ إملائية مختلطة: ' + spellingGroups.length];
    pairs.slice(0, 5).forEach(function (p) { notes.push('🚨 «' + canonical(groups[p.a]) + '» و«' + canonical(groups[p.b]) + '» فرقهم ' + p.d + ' حرف — غالبًا نفس الشخصية مكتوبة غلط'); });
    spellingGroups.slice(0, 4).forEach(function (k) { notes.push('⚠️ «' + canonical(groups[k]) + '» مكتوب بصيغ مختلفة: ' + Object.keys(groups[k].forms).join(' / ') + ' — وحّد الصيغة'); });
    if (score >= 9) notes.push('✅ الأسماء متسقة — الترجمة والتعليق هيتعاملوا مع كل شخصية كواحدة');
    notes.push('🔧 قائمة الأسماء المعتمدة اتنسخت');
    var planText = keys.map(function (k) { return canonical(groups[k]); }).join('\n');
    return { ok: true, score: score, rows: ls.length, names: keys.length, pairs: pairs.length, spellingGroups: spellingGroups.length, planText: planText, notes: notes };
  };

  // 488) كلفة المعالجات: معالج تمرير 10ms × 60 مرة/ث = 600ms من كل ثانية تجميد
  L.handlerCost = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل معالج — الحدث | زمن المعالج ms | مرات بالثانية: تمرير | 10 | 30'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var ms = num(p[1]), rate = num(p[2]);
      if (ms === null || ms < 0 || rate === null || rate < 0) { invalid++; return; }
      rows.push({ name: p[0], ms: ms, rate: rate, cost: Math.round(ms * rate) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج معالج مفهوم على الأقل — تمرير | 10 | 30'] };
    var jank = rows.filter(function (r) { return r.ms > 50; });
    var heavy = rows.filter(function (r) { return r.cost > 200; });
    var totalCost = rows.reduce(function (s, r) { return s + r.cost; }, 0);
    var score = clamp10(10 - jank.length * 2 - heavy.length * 1.5 - invalid * 0.5);
    function advice(r) {
      var n = normAr(r.name);
      if (n.indexOf('تمرير') !== -1 || n.indexOf('scroll') !== -1 || n.indexOf('لمس') !== -1 || n.indexOf('touch') !== -1 || n.indexOf('wheel') !== -1) return 'passive + throttle بـ requestAnimationFrame';
      if (n.indexOf('ادخال') !== -1 || n.indexOf('input') !== -1 || n.indexOf('بحث') !== -1 || n.indexOf('resize') !== -1 || n.indexOf('تغيير حجم') !== -1) return 'debounce 150ms قبل التنفيذ';
      if (r.ms > 50) return 'قسّم الشغل على دفعات أو انقله لعامل خلفي';
      return 'خفيف — سيبه';
    }
    var notes = ['معالجات: ' + rows.length + ' — كلفة كلية: ' + totalCost + 'ms/ثانية — معالج بطيء فوق 50ms: ' + jank.length + ' — تقيل فوق 200ms/ث: ' + heavy.length];
    jank.slice(0, 4).forEach(function (r) { notes.push('🚨 «' + r.name + '» بياخد ' + r.ms + 'ms في المرة — فوق 50ms اللمس بيهنّج'); });
    heavy.slice(0, 4).forEach(function (r) { notes.push('⚠️ «' + r.name + '» بياكل ' + r.cost + 'ms من كل ثانية — ' + advice(r)); });
    if (score >= 9) notes.push('✅ المعالجات خفيفة — الواجهة هتفضل ناعمة تحت الإصبع');
    notes.push('🔧 خطة التخفيف اتنسخت');
    var planText = rows.slice().sort(function (a, b) { return b.cost - a.cost; }).map(function (r, i) {
      return (i + 1) + ') ' + r.name + ' — ' + r.cost + 'ms/ث: ' + advice(r);
    }).join('\n');
    return { ok: true, score: score, rows: rows.length, jank: jank.length, heavy: heavy.length, totalCost: totalCost, planText: planText, notes: notes };
  };

  // 489) حالات HTTP: رابط 404 في صفحة حية بيضرب الثقة والترتيب معًا
  L.httpStatus = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل رابط — الرابط | الحالة | وجهة التحويل: https://example.com/a | 200'] };
    var rows = [], invalid = 0, seen = {}, dups = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) { invalid++; return; }
      var st = num(p[1]);
      if (st === null || st < 100 || st > 599) { invalid++; return; }
      var url = p[0], loc = p[2] || '';
      if (seen[url]) dups++; else seen[url] = 1;
      rows.push({ url: url, status: Math.round(st), loc: loc });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج رابط بحالة مفهومة — https://example.com/a | 200'] };
    var ok2 = rows.filter(function (r) { return r.status >= 200 && r.status < 300; });
    var redirs = rows.filter(function (r) { return r.status >= 300 && r.status < 400; });
    var noLoc = redirs.filter(function (r) { return !r.loc; });
    var downgrade = redirs.filter(function (r) { return /^https:/i.test(r.url) && /^http:/i.test(r.loc); });
    var dead = rows.filter(function (r) { return r.status >= 400 && r.status < 500; });
    var server = rows.filter(function (r) { return r.status >= 500; });
    var score = clamp10(10 - dead.length * 2 - server.length * 2 - downgrade.length * 2 - noLoc.length - dups - invalid * 0.5);
    var notes = ['روابط: ' + rows.length + ' — سليمة 2xx: ' + ok2.length + ' — تحويلات: ' + redirs.length + ' — ميتة 4xx: ' + dead.length + ' — أخطاء خادم 5xx: ' + server.length];
    dead.slice(0, 5).forEach(function (r) { notes.push('🚨 «' + r.url + '» بيرد ' + r.status + ' — رابط ميت، صلّحه أو شيله'); });
    server.slice(0, 4).forEach(function (r) { notes.push('🚨 «' + r.url + '» بيرد ' + r.status + ' — الخادم بيقع على الرابط ده'); });
    downgrade.slice(0, 3).forEach(function (r) { notes.push('🚨 «' + r.url + '» بيحوّل من https لـ http — نزول أمان مكشوف'); });
    noLoc.slice(0, 3).forEach(function (r) { notes.push('⚠️ «' + r.url + '» تحويل ' + r.status + ' بلا وجهة مكتوبة — سجّل رايح فين'); });
    if (dups) notes.push('⚠️ ' + dups + ' رابط مكرر في القائمة — الفحص بيعدّيه مرتين');
    if (score >= 9) notes.push('✅ الروابط سليمة — مفيش ميت ولا نزول أمان');
    notes.push('🔧 قائمة الإصلاح اتنسخت');
    var fix = [];
    dead.forEach(function (r) { fix.push('☐ صلّح أو احذف: ' + r.url + ' (' + r.status + ')'); });
    server.forEach(function (r) { fix.push('☐ راجع الخادم: ' + r.url + ' (' + r.status + ')'); });
    downgrade.forEach(function (r) { fix.push('☐ ارفع التحويل لـ https: ' + r.url); });
    noLoc.forEach(function (r) { fix.push('☐ سجّل وجهة التحويل: ' + r.url); });
    var planText = fix.join('\n') || 'كل الروابط سليمة';
    return { ok: true, score: score, rows: rows.length, ok2xx: ok2.length, redirects: redirs.length, dead: dead.length, serverErrors: server.length, downgrades: downgrade.length, planText: planText, notes: notes };
  };

  // 490) اتجاه النظر: متحدثان بيبصوا نفس الاتجاه = الحوار بيبان مفكوكًا
  L.eyeline = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | المتحدث | النظر (يمين/يسار/كاميرا): F1 | محمود | يمين'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0] || !p[1]) { invalid++; return; }
      var g = normAr(p[2]);
      var gaze = null;
      if (g.indexOf('يمين') !== -1 || g.indexOf('right') !== -1) gaze = 'يمين';
      else if (g.indexOf('يسار') !== -1 || g.indexOf('شمال') !== -1 || g.indexOf('left') !== -1) gaze = 'يسار';
      else if (g.indexOf('كاميرا') !== -1 || g.indexOf('camera') !== -1) gaze = 'كاميرا';
      if (!gaze) { invalid++; return; }
      rows.push({ scene: p[0], speaker: p[1], gaze: gaze });
    });
    if (rows.length < 2) return { ok: false, notes: ['محتاج مشهدين مفهومين على الأقل — F1 | محمود | يمين'] };
    var broken = [], flips = [];
    var fixed = rows.map(function (r) { return { scene: r.scene, speaker: r.speaker, gaze: r.gaze }; });
    for (var i = 1; i < rows.length; i++) {
      var prev = rows[i - 1], cur = rows[i];
      if (prev.speaker !== cur.speaker && prev.gaze !== 'كاميرا' && cur.gaze !== 'كاميرا' && prev.gaze === cur.gaze) {
        broken.push({ a: prev, b: cur });
        fixed[i].gaze = cur.gaze === 'يمين' ? 'يسار' : 'يمين';
      } else if (prev.speaker === cur.speaker && prev.gaze !== 'كاميرا' && cur.gaze !== 'كاميرا' && prev.gaze !== cur.gaze) {
        flips.push({ a: prev, b: cur });
      }
    }
    var direct = rows.filter(function (r) { return r.gaze === 'كاميرا'; }).length;
    var directHeavy = direct > rows.length / 2;
    var score = clamp10(10 - broken.length * 2 - flips.length - (directHeavy ? 1 : 0) - invalid);
    var notes = ['مشاهد: ' + rows.length + ' — خط نظر مكسور: ' + broken.length + ' — قلبات نفس المتحدث: ' + flips.length + ' — نظر للكاميرا: ' + direct];
    broken.slice(0, 5).forEach(function (b) { notes.push('🚨 «' + b.a.speaker + '» و«' + b.b.speaker + '» بيبصوا ' + b.a.gaze + ' معًا في ' + b.a.scene + '/' + b.b.scene + ' — لازم يتعاكسوا عشان الحوار يبان متقابل'); });
    flips.slice(0, 3).forEach(function (f) { notes.push('⚠️ «' + f.b.speaker + '» قلب نظره من ' + f.a.gaze + ' لـ ' + f.b.gaze + ' بين ' + f.a.scene + ' و' + f.b.scene + ' — محتاج لقطة واسعة تفصل القلبة'); });
    if (directHeavy) notes.push('⚠️ أكتر من نص المشاهد نظر مباشر للكاميرا — الإحساس بيبقى خطبة مش حوار');
    if (score >= 9) notes.push('✅ خط النظر متماسك — المتحدثان متقابلان بصريًا');
    notes.push('🔧 خطة النظر المصححة اتنسخت');
    var planText = fixed.map(function (r) { return r.scene + ' | ' + r.speaker + ' | ' + r.gaze; }).join('\n');
    return { ok: true, score: score, rows: rows.length, broken: broken.length, flips: flips.length, direct: direct, planText: planText, notes: notes };
  };

  // 491) منطقة الأمان العمودية: قص 16:9 لـ 9:16 بيحتفظ بوسط 34–66% أفقيًا بس
  L.verticalSafe = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل لقطة — اللقطة | موضع العنصر أفقي % | رأسي %: F1 | 50 | 45'] };
    var rows = [], invalid = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) { invalid++; return; }
      var x = num(p[1]), y = num(p[2]);
      if (x === null || y === null || x < 0 || x > 100 || y < 0 || y > 100) { invalid++; return; }
      rows.push({ name: p[0], x: x, y: y });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج لقطة بموضع مفهوم — F1 | 50 | 45'] };
    var cut = rows.filter(function (r) { return r.x < 34 || r.x > 66; });
    var severe = rows.filter(function (r) { return r.x < 20 || r.x > 80; });
    var subConf = rows.filter(function (r) { return r.y > 78; });
    var titleConf = rows.filter(function (r) { return r.y < 12; });
    var score = clamp10(10 - cut.length * 2 - severe.length - subConf.length - titleConf.length - invalid * 0.5);
    var notes = ['لقطات: ' + rows.length + ' — بره منطقة القص الآمنة: ' + cut.length + ' — مقصوصة بشدة: ' + severe.length + ' — تعارض ترجمة: ' + subConf.length + ' — تعارض عنوان: ' + titleConf.length];
    cut.slice(0, 5).forEach(function (r) { notes.push('🚨 «' + r.name + '» العنصر عند ' + r.x + '% أفقيًا — القص العمودي هيقطعه، المنطقة الآمنة 34–66%'); });
    subConf.slice(0, 3).forEach(function (r) { notes.push('⚠️ «' + r.name + '» العنصر عند ' + r.y + '% رأسيًا — الترجمة المحروقة هتغطيه، ارفعه فوق 78%'); });
    titleConf.slice(0, 3).forEach(function (r) { notes.push('⚠️ «' + r.name + '» العنصر عند ' + r.y + '% رأسيًا — العنوان الذهبي الثابت هيزحمه'); });
    if (score >= 9) notes.push('✅ كل العناصر جوه المنطقة الآمنة — القص العمودي آمن');
    notes.push('🔧 خطة الإزاحة اتنسخت');
    var planText = rows.map(function (r) {
      var dx = Math.round(50 - r.x);
      var dy = r.y > 78 ? Math.round(70 - r.y) : (r.y < 12 ? Math.round(20 - r.y) : 0);
      var parts = [];
      if (dx) parts.push('أفقي ' + (dx > 0 ? '+' : '') + dx + '%');
      if (dy) parts.push('رأسي ' + (dy > 0 ? '+' : '') + dy + '%');
      return r.name + ': ' + (parts.length ? 'حرّك العنصر ' + parts.join(' و') : 'ثابت — آمن');
    }).join('\n');
    return { ok: true, score: score, rows: rows.length, cut: cut.length, severe: severe.length, subConflicts: subConf.length, titleConflicts: titleConf.length, planText: planText, notes: notes };
  };

  // 492) أزرار أيقونية بلا اسم: قارئ الشاشة بينطق «زر» وخلاص
  L.iconButtons = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص الحي بيشتغل على عناصر الصفحة مباشرة'] };
    var bad = samples.filter(function (s) { return s && !s.hasText && !s.hasLabel; });
    var score = clamp10(10 - bad.length * 2);
    var notes = ['عناصر تفاعلية مفحوصة: ' + samples.length + ' — أيقونية بلا اسم: ' + bad.length];
    bad.slice(0, 6).forEach(function (s) { notes.push('🚨 «' + s.name + '» زر/رابط أيقوني بلا نص ولا aria-label — قارئ الشاشة مش هيعرف ده إيه'); });
    if (score >= 9) notes.push('✅ كل العناصر التفاعلية ليها اسم مفهوم');
    return { ok: true, score: score, checked: samples.length, bad: bad.length, notes: notes };
  };

  // 493) أرقام مصرية: 013 مش بادئة محمول مصرية، و+20 بيتلخبط مع الصفر البادئ
  L.egPhones = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل رقم: 01012345678'] };
    var rows = [], seen = {}, dups = 0;
    ls.forEach(function (ln) {
      var raw = digits(ln.split('|').pop().trim());
      var s = raw.replace(/[\s\-()]/g, '');
      var national = null;
      if (/^\+20\d+$/.test(s)) national = '0' + s.slice(3);
      else if (/^0020\d+$/.test(s)) national = '0' + s.slice(4);
      else if (/^20\d{10}$/.test(s)) national = '0' + s.slice(2);
      else if (/^0\d+$/.test(s)) national = s;
      var kind = null, reason = '';
      if (!national) reason = 'صيغة غير مفهومة';
      else if (/^01[0125]\d{8}$/.test(national)) kind = 'محمول';
      else if (/^01\d{9}$/.test(national)) reason = 'بادئة محمول غير مصرية (' + national.slice(0, 3) + ')';
      else if (/^0[2-9]\d{8}$/.test(national) || /^0[2-9]\d{7}$/.test(national)) kind = 'أرضي';
      else if (national.length < 9) reason = 'قصير — ' + national.length + ' أرقام بس';
      else reason = 'طول أو بادئة غير صالحة';
      if (kind) { if (seen[national]) dups++; else seen[national] = 1; }
      rows.push({ raw: raw, national: national, kind: kind, reason: reason });
    });
    var mobiles = rows.filter(function (r) { return r.kind === 'محمول'; });
    var landlines = rows.filter(function (r) { return r.kind === 'أرضي'; });
    var invalidRows = rows.filter(function (r) { return !r.kind; });
    var score = clamp10(10 - invalidRows.length * 2 - dups);
    var notes = ['أرقام: ' + rows.length + ' — محمول صالح: ' + mobiles.length + ' — أرضي صالح: ' + landlines.length + ' — غير صالح: ' + invalidRows.length];
    invalidRows.slice(0, 5).forEach(function (r) { notes.push('🚨 «' + r.raw + '» غير صالح — ' + r.reason); });
    if (dups) notes.push('⚠️ ' + dups + ' رقم مكرر في القائمة');
    if (score >= 9) notes.push('✅ الأرقام صالحة — جاهزة للاتصال أو الواتساب');
    notes.push('🔧 النسخة الدولية +20 اتنسخت');
    var fixedText = rows.filter(function (r) { return r.kind; }).map(function (r) { return '+20' + r.national.slice(1); }).join('\n');
    return { ok: true, score: score, rows: rows.length, mobiles: mobiles.length, landlines: landlines.length, invalid: invalidRows.length, fixedText: fixedText, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta95panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 487–493'); h.style.flex = '1';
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

  tool('487) مدقق اتساق أسماء الشخصيات (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل ظهور للاسم زي ما هو مكتوب:\nمحمود\nسارة\nمحموود'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق اتساق الأسماء'); var o = out(s);
    b.onclick = function () { var r = L.nameSpelling(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الأسماء المعتمدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('488) مخطط كلفة معالجات الأحداث (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل معالج — الحدث | زمن ms | مرات بالثانية:\nتمرير | 10 | 30\nنقر | 20 | 2'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'احسب كلفة المعالجات'); var o = out(s);
    b.onclick = function () { var r = L.handlerCost(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التخفيف اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('489) مدقق حالات روابط HTTP (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رابط — الرابط | الحالة | وجهة التحويل:\nhttps://example.com/a | 200\nhttps://example.com/b | 301 | https://example.com/c'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق حالات الروابط'); var o = out(s);
    b.onclick = function () { var r = L.httpStatus(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة الإصلاح اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('490) مدقق اتجاه النظر بين المشاهد (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | المتحدث | النظر:\nF1 | محمود | يمين\nF2 | سارة | يسار'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق اتجاه النظر'); var o = out(s);
    b.onclick = function () { var r = L.eyeline(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة النظر اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('491) مدقق منطقة الأمان للقص العمودي (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل لقطة — اللقطة | موضع العنصر أفقي % | رأسي %:\nF1 | 50 | 45\nF2 | 15 | 85'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق منطقة الأمان'); var o = out(s);
    b.onclick = function () { var r = L.verticalSafe(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة الإزاحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('492) فحص الأزرار الأيقونية بلا اسم على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص الأزرار الأيقونية'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var els = document.querySelectorAll('button, a, [role="button"]');
      for (var i = 0; i < els.length && samples.length < 300; i++) {
        var e2 = els[i];
        if (wrap.contains(e2)) continue;
        var hasText = !!(e2.textContent && e2.textContent.trim());
        var hasLabel = !!(e2.getAttribute('aria-label') || e2.getAttribute('aria-labelledby') || e2.getAttribute('title'));
        var name = (e2.tagName || '').toLowerCase() + (e2.id ? '#' + e2.id : '') + (e2.className && typeof e2.className === 'string' ? '.' + e2.className.split(' ')[0] : '');
        samples.push({ name: name, hasText: hasText, hasLabel: hasLabel });
      }
      scored(o, L.iconButtons(samples));
    };
    s.appendChild(b);
  });

  tool('493) مدقق أرقام الهواتف المصرية (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل رقم:\n01012345678\n+20 111 234 5678'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الأرقام'); var o = out(s);
    b.onclick = function () { var r = L.egPhones(t.value); scored(o, r); if (r.ok) copy(r.fixedText, 'النسخة الدولية اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta95drawerSec')) return;
    var sec = el('div'); sec.id = 'ta95drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 487–493');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta95drawerSec')) clearInterval(iv); }, 500);
})();
