// ta-pro144-v1 — 2026-12-30 Cairo: items 830-836
// 830 abbreviation audit (quality: مدقق الاختصارات بلا شرح),
// 831 listener plan (speed: مخطط مستمعات الأحداث),
// 832 organization data audit (browsing: مدقق بيانات المؤسسة),
// 833 reverb audit (production: مدقق صدى الصوت),
// 834 face exposure audit (production: مدقق تعريض الوجوه),
// 835 live password form scan (interface: فحص نماذج كلمات المرور حي),
// 836 http status audit (tools: مدقق أكواد حالة HTTP).
(function () {
  'use strict';
  var L = {};
  L.MARK = 'ta-pro144-v1';

  function digits(s) {
    return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c); });
  }
  function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function clamp10(n) { return Math.max(0, Math.min(10, Math.round(n))); }
  function num(x) { var n = parseFloat(digits(String(x == null ? '' : x)).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
  function r1(n) { return Math.round(n * 10) / 10; }

  // 830) الاختصارات: اختصار لاتيني من غير توسعة عند أول ظهور بيحيّر القارئ
  L.abbreviationAudit = function (text) {
    var src = String(text || '');
    if (!src.trim()) return { ok: false, notes: ['الصق النص — المدقق بيدوّر على اختصارات لاتينية كبيرة (SEO/API) بلا توسعة بين قوسين عند أول ظهور'] };
    var re = /\b[A-Z]{2,6}\b/g;
    var seen = {}, order = [], occurrences = 0, m;
    while ((m = re.exec(src)) !== null) {
      occurrences++;
      var abbr = m[0];
      if (seen[abbr]) continue;
      var after = src.slice(m.index + abbr.length);
      var explained = /^\s*\([^)]{2,}\)/.test(after);
      seen[abbr] = { explained: explained };
      order.push(abbr);
    }
    var unexplainedList = order.filter(function (a) { return !seen[a].explained; });
    var unexplained = unexplainedList.length;
    var explainedCount = order.length - unexplained;
    var score = clamp10(10 - Math.min(unexplained * 2, 6));
    var notes = ['اختصارات مختلفة: ' + order.length + ' — ظهورات: ' + occurrences + ' — مشروحة عند أول ظهور: ' + explainedCount + ' — بلا شرح: ' + unexplained];
    unexplainedList.slice(0, 6).forEach(function (a) { notes.push('🚨 اختصار «' + a + '» ظهر أول مرة من غير توسعة بين قوسين — اشرحه عند أول ظهور'); });
    if (score >= 9) notes.push('✅ كل الاختصارات مشروحة عند أول ظهور');
    notes.push('🔧 قائمة الاختصارات المحتاجة شرح اتنسخت');
    var planText = unexplainedList.length
      ? unexplainedList.map(function (a) { return a + ' — ضيف توسعة بين قوسين عند أول ظهور: ' + a + ' (التوسعة الكاملة)'; }).join('\n')
      : 'كل الاختصارات مشروحة عند أول ظهور';
    return { ok: true, score: score, abbreviations: order.length, occurrences: occurrences, explained: explainedCount, unexplained: unexplained, planText: planText, notes: notes };
  };

  // 831) مستمعات الأحداث: مئات المستمعات على نفس النوع بتتقل الصفحة، والتفويض بيخليهم واحد
  L.listenerPlan = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل نوع — النوع | عدد المستمعات: click | 40'] };
    var counts = {}, order = [], rows = 0;
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var count = num(p[1]);
      if (count === null || count < 0) return;
      count = Math.floor(count);
      rows++;
      var key = p[0].toLowerCase();
      if (!counts[key]) { counts[key] = { label: p[0], count: 0 }; order.push(key); }
      counts[key].count += count;
    });
    if (!rows) return { ok: false, notes: ['محتاج نوع مفهوم على الأقل — click | 40'] };
    var total = 0;
    order.forEach(function (k) { total += counts[k].count; });
    var candidateList = order.filter(function (k) { return counts[k].count > 20; }).map(function (k) { return counts[k]; });
    var candidates = candidateList.length;
    var saved = 0;
    candidateList.forEach(function (c) { saved += c.count - 1; });
    var afterTotal = total - saved;
    var score = clamp10(10 - Math.min(candidates * 2, 6) - (total > 100 ? 2 : 0));
    var notes = ['أنواع: ' + order.length + ' — إجمالي المستمعات: ' + total + ' — مرشحة للتفويض (فوق 20): ' + candidates + ' — التوفير المقدر: ' + saved];
    candidateList.slice(0, 4).forEach(function (c) { notes.push('🚨 نوع «' + c.label + '» عليه ' + c.count + ' مستمع — فوّضه لمستمع واحد على العنصر الأب (delegation)'); });
    if (total > 100) notes.push('⚠️ الإجمالي ' + total + ' مستمع فوق 100 — عبء على الذاكرة وزمن التحميل');
    if (score >= 9) notes.push('✅ المستمعات خفيفة — مفيش نوع محتاج تفويض');
    notes.push('🔧 خطة التفويض اتنسخت');
    var planLines = candidateList.map(function (c) { return c.label + ': ' + c.count + ' مستمع ← مستمع واحد بالتفويض (توفير ' + (c.count - 1) + ')'; });
    if (candidateList.length) planLines.push('الإجمالي بعد التفويض: ' + afterTotal + ' بدل ' + total + ' (توفير ' + saved + ' مستمع)');
    else if (total > 100) planLines.push('الإجمالي ' + total + ' فوق 100 من غير نوع واحد فوق 20 — قلّل المستمعات أو اجمع الأنواع المتشابهة');
    var planText = planLines.length ? planLines.join('\n') : 'المستمعات خفيفة — مفيش نوع محتاج تفويض';
    return { ok: true, score: score, types: order.length, total: total, candidates: candidates, saved: saved, afterTotal: afterTotal, planText: planText, notes: notes };
  };

  // 832) بيانات المؤسسة: Organization ناقصة الاسم أو الرابط أو الشعار بتضعف ظهورها في البحث
  L.orgDataAudit = function (text) {
    var src = String(text || '').trim();
    if (!src) return { ok: false, notes: ['الصق JSON أو JSON-LD لبيانات المؤسسة — {"@type":"Organization","name":"...","url":"https://..."}'] };
    var scriptMatch = src.match(/<script[^>]*>([\s\S]*?)<\/script>/i);
    var jsonText = scriptMatch ? scriptMatch[1].trim() : src;
    var start = jsonText.search(/[\{\[]/);
    var end = Math.max(jsonText.lastIndexOf('}'), jsonText.lastIndexOf(']'));
    if (start < 0 || end <= start) return { ok: false, notes: ['مش لاقي JSON مفهوم — الصق كائن Organization كامل بين { }'] };
    var data;
    try { data = JSON.parse(jsonText.slice(start, end + 1)); } catch (e) { return { ok: false, notes: ['الـ JSON مش سليم — راجع الأقواس والفواصل والصقه تاني'] }; }
    var org = null;
    if (Array.isArray(data)) {
      org = data.filter(function (x) { return x && typeof x === 'object' && String(x['@type'] || '').toLowerCase() === 'organization'; })[0] || data.filter(function (x) { return x && typeof x === 'object'; })[0] || null;
    } else if (data && Array.isArray(data['@graph'])) {
      org = data['@graph'].filter(function (x) { return x && typeof x === 'object' && String(x['@type'] || '').toLowerCase() === 'organization'; })[0] || data;
    } else if (data && typeof data === 'object') {
      org = data;
    }
    if (!org) return { ok: false, notes: ['مش لاقي كائن بيانات مفهوم — الصق كائن Organization كامل'] };

    var name = typeof org.name === 'string' ? org.name.trim() : '';
    var url = typeof org.url === 'string' ? org.url.trim() : '';
    var logo = '';
    if (typeof org.logo === 'string') logo = org.logo.trim();
    else if (org.logo && typeof org.logo === 'object' && typeof org.logo.url === 'string') logo = org.logo.url.trim();
    var sameAsRaw = org.sameAs;
    var sameAsIsArray = Array.isArray(sameAsRaw);
    var sameAsList = sameAsIsArray ? sameAsRaw.filter(function (x) { return typeof x === 'string' && x.trim(); }).map(function (x) { return x.trim(); })
      : (typeof sameAsRaw === 'string' && sameAsRaw.trim() ? [sameAsRaw.trim()] : []);
    var sameAsValid = sameAsList.filter(function (x) { return /^https:\/\//i.test(x); });
    var sameAsInvalid = sameAsList.length - sameAsValid.length;

    var missing = [];
    if (!name) missing.push('name');
    if (!url) missing.push('url');
    if (!logo) missing.push('logo');
    if (!sameAsList.length) missing.push('sameAs');
    var urlHttps = /^https:\/\//i.test(url);
    var penalty = (name ? 0 : 3) + (url ? (urlHttps ? 0 : 2) : 3) + (logo ? 0 : 2) + (sameAsList.length ? 0 : 2)
      + (sameAsList.length && !sameAsIsArray ? 1 : 0) + Math.min(sameAsInvalid, 2);
    var score = clamp10(10 - penalty);
    var notes = ['حقول ناقصة: ' + (missing.length ? missing.join('، ') : 'مفيش') + ' — روابط sameAs: ' + sameAsList.length + ' — url بـ https: ' + (urlHttps ? 'أيوه' : 'لا')];
    if (!name) notes.push('🚨 مفيش name — اسم المؤسسة أساسي في بيانات Organization');
    if (!url) notes.push('🚨 مفيش url — رابط الموقع الرسمي ناقص');
    else if (!urlHttps) notes.push('⚠️ الـ url مش https: ' + url + ' — حوّله https');
    if (!logo) notes.push('⚠️ مفيش logo — ضيف رابط شعار المؤسسة');
    if (!sameAsList.length) notes.push('⚠️ مفيش sameAs — ضيف مصفوفة روابط حسابات المؤسسة الرسمية');
    else if (!sameAsIsArray) notes.push('⚠️ sameAs مش مصفوفة — خلّيها مصفوفة روابط [ ] حتى لو رابط واحد');
    if (sameAsInvalid) notes.push('⚠️ روابط sameAs غير سليمة أو مش https: ' + sameAsInvalid + ' — صحّحها أو احذفها');
    if (score >= 9) notes.push('✅ بيانات المؤسسة كاملة');
    notes.push('🔧 الهيكل المصحح اتنسخ');

    var fixedUrl = url ? url.replace(/^http:\/\//i, 'https://') : 'https://example.com';
    if (fixedUrl && !/^https:\/\//i.test(fixedUrl)) fixedUrl = 'https://' + fixedUrl.replace(/^\/+/, '');
    var corrected = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: name || 'اسم المؤسسة',
      url: fixedUrl,
      logo: logo || 'https://example.com/logo.png',
      sameAs: sameAsValid.length ? sameAsValid : ['https://example.com/social']
    };
    var planText = JSON.stringify(corrected, null, 2);
    return { ok: true, score: score, missing: missing.length, missingFields: missing, sameAsCount: sameAsList.length, urlHttps: urlHttps, planText: planText, notes: notes };
  };

  // 833) صدى الصوت: RT60 عالي بيخلي الكلام مبلول ومش مفهوم، والواطي أوي بيخليه جاف
  L.reverbAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مكان — المكان | RT60 بالثواني: الاستوديو | 0.4'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 2 || !p[0]) return;
      var rt = num(p[1]);
      if (rt === null || rt < 0) return;
      rows.push({ place: p[0], rt: rt });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مكان مفهوم على الأقل — الاستوديو | 0.4'] };
    var severeList = rows.filter(function (r) { return r.rt > 1.5; });
    var noticeableList = rows.filter(function (r) { return r.rt > 0.8 && r.rt <= 1.5; });
    var dryList = rows.filter(function (r) { return r.rt < 0.2; });
    var score = clamp10(10 - Math.min(severeList.length * 3, 6) - Math.min(noticeableList.length * 2, 4) - Math.min(dryList.length * 1, 2));
    var notes = ['أماكن: ' + rows.length + ' — صدى شديد (فوق 1.5): ' + severeList.length + ' — صدى ملحوظ (فوق 0.8): ' + noticeableList.length + ' — جاف (تحت 0.2): ' + dryList.length];
    severeList.slice(0, 3).forEach(function (r) { notes.push('🚨 «' + r.place + '» RT60 عند ' + r1(r.rt) + ' ث — صدى شديد للكلام، الكلام هيبقى مبلول ومش مفهوم'); });
    noticeableList.slice(0, 3).forEach(function (r) { notes.push('⚠️ «' + r.place + '» RT60 عند ' + r1(r.rt) + ' ث — صدى ملحوظ فوق 0.8'); });
    dryList.slice(0, 3).forEach(function (r) { notes.push('⚠️ «' + r.place + '» RT60 عند ' + r1(r.rt) + ' ث — تحت 0.2، الصوت جاف وميت'); });
    if (score >= 9) notes.push('✅ صدى الأماكن مناسب للكلام');
    notes.push('🔧 المعالجة المقترحة اتنسخت');
    var planLines = [];
    severeList.forEach(function (r) { planLines.push(r.place + ' (' + r1(r.rt) + ' ث): ستائر ثقيلة وسجاد وألواح امتصاص، وقرّب الميكروفون من المتكلم على قد ما تقدر'); });
    noticeableList.forEach(function (r) { planLines.push(r.place + ' (' + r1(r.rt) + ' ث): ستائر وسجاد على الأرض، وقرّب الميكروفون شوية من المتكلم'); });
    dryList.forEach(function (r) { planLines.push(r.place + ' (' + r1(r.rt) + ' ث): قلّل الامتصاص وابعد الميكروفون سنة عن المتكلم عشان الصوت يتنفس'); });
    var planText = planLines.length ? planLines.join('\n') : 'صدى الأماكن مناسب للكلام';
    return { ok: true, score: score, places: rows.length, severe: severeList.length, noticeable: noticeableList.length, dry: dryList.length, planText: planText, notes: notes };
  };

  // 834) تعريض الوجوه: وش مظلم أو محروق أو فرق كبير عن الخلفية بيبوّظ المشهد
  L.faceExposureAudit = function (text) {
    var ls = lines(text);
    if (!ls.length) return { ok: false, notes: ['سطر لكل مشهد — المشهد | سطوع الوجه % | سطوع الخلفية %: مشهد 1 | 55 | 60'] };
    var rows = [];
    ls.forEach(function (ln) {
      var p = ln.split('|').map(function (x) { return x.trim(); });
      if (p.length < 3 || !p[0]) return;
      var face = num(p[1]), bg = num(p[2]);
      if (face === null || bg === null || face < 0 || face > 100 || bg < 0 || bg > 100) return;
      rows.push({ scene: p[0], face: face, bg: bg, diff: Math.abs(face - bg) });
    });
    if (!rows.length) return { ok: false, notes: ['محتاج مشهد مفهوم على الأقل — مشهد 1 | 55 | 60'] };
    var darkList = rows.filter(function (r) { return r.face < 25; });
    var burntList = rows.filter(function (r) { return r.face > 85; });
    var contrastList = rows.filter(function (r) { return r.diff > 50; });
    var score = clamp10(10 - Math.min(darkList.length * 2, 6) - Math.min(burntList.length * 2, 6) - Math.min(contrastList.length * 2, 4));
    var notes = ['مشاهد: ' + rows.length + ' — وشوش مظلمة (تحت 25%): ' + darkList.length + ' — وشوش محروقة (فوق 85%): ' + burntList.length + ' — فرق وجه/خلفية فوق 50: ' + contrastList.length];
    darkList.slice(0, 3).forEach(function (r) { notes.push('🚨 «' + r.scene + '» الوجه عند ' + r1(r.face) + '% — مظلم، الملامح ضايعة'); });
    burntList.slice(0, 3).forEach(function (r) { notes.push('🚨 «' + r.scene + '» الوجه عند ' + r1(r.face) + '% — محروق، التفاصيل راحت'); });
    contrastList.slice(0, 3).forEach(function (r) { notes.push('⚠️ «' + r.scene + '» فرق الوجه والخلفية ' + r1(r.diff) + ' نقطة — تعريض صعب، حاجة منهم هتضيع'); });
    if (score >= 9) notes.push('✅ تعريض الوجوه متوازن');
    notes.push('🔧 الإضاءة المقترحة اتنسخت');
    var planLines = [];
    darkList.forEach(function (r) { planLines.push(r.scene + ': زوّد إضاءة رئيسية على الوجه أو قرّب مصدر النور لحد ما الوجه يبقى حوالين 50–65%'); });
    burntList.forEach(function (r) { planLines.push(r.scene + ': قلّل الإضاءة على الوجه أو انشرها بـ diffuser وابعد المصدر لحد ما الوجه ينزل تحت 85%'); });
    contrastList.forEach(function (r) { planLines.push(r.scene + ': وازن إضاءة الخلفية مع الوجه بإضاءة مالئة (fill) عشان الفرق يقل عن 50 نقطة'); });
    var planText = planLines.length ? planLines.join('\n') : 'تعريض الوجوه متوازن';
    return { ok: true, score: score, scenes: rows.length, dark: darkList.length, burnt: burntList.length, contrast: contrastList.length, planText: planText, notes: notes };
  };

  // 835) نماذج كلمات المرور: كلمة مرور في نموذج GET بتتسرب في الرابط، وحقل نصي باسم password مكشوف
  L.livePasswordFormScan = function (samples) {
    if (!Array.isArray(samples)) return { ok: false, notes: ['الفحص بيشتغل على حقول كلمة المرور في الصفحة الحية'] };
    if (!samples.length) return { ok: false, notes: ['مفيش حقول كلمة مرور في الصفحة دي'] };
    function isPasswordName(name) {
      var n = String(name || '').toLowerCase();
      return n === 'password' || n === 'pass' || n.indexOf('password') >= 0 || /(^|[_-])pass([_-]|$)/.test(n);
    }
    var getList = [], textList = [];
    samples.forEach(function (s) {
      var type = String((s && s.inputType) || 'text').toLowerCase();
      var method = String((s && s.formMethod) == null ? '' : s.formMethod).trim().toLowerCase();
      var id = (s && s.id) || 'حقل';
      if (type === 'password' && (method === 'get' || method === '')) getList.push(id);
      if (type === 'text' && isPasswordName(s && s.name)) textList.push(id);
    });
    var issues = getList.length + textList.length;
    var score = clamp10(10 - Math.min(getList.length * 4, 8) - Math.min(textList.length * 3, 6));
    var problems = getList.map(function (id) { return id + ': حقل كلمة مرور داخل نموذج GET — حوّل method النموذج لـ POST فورًا، كلمة المرور بتتسرب في الرابط'; })
      .concat(textList.map(function (id) { return id + ': حقل اسمه كلمة مرور ونوعه text — غيّر type لـ password عشان ما يبقاش مكشوف'; }));
    var notes = ['حقول مفحوصة: ' + samples.length + ' — كلمة مرور في GET: ' + getList.length + ' — حقل نصي باسم كلمة مرور: ' + textList.length];
    problems.slice(0, 6).forEach(function (p) { notes.push('🚨 ' + p); });
    if (score >= 9) notes.push('✅ نماذج كلمات المرور سليمة — POST وحقول مقنّعة');
    notes.push('🔧 قائمة الإصلاح اتنسخت');
    var planText = problems.length ? problems.join('\n') : 'نماذج كلمات المرور سليمة';
    return { ok: true, score: score, total: samples.length, getForms: getList.length, textPassword: textList.length, issues: issues, planText: planText, notes: notes };
  };

  // 836) أكواد حالة HTTP: كود غير معروف أو بره النطاق بيخفي سبب المشكلة الحقيقي
  L.httpStatusAudit = function (text) {
    var src = digits(String(text || ''));
    var tokens = src.split(/[\s,;]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!tokens.length) return { ok: false, notes: ['الصق أكواد حالة HTTP مفصولة بمسافات أو أسطر: 200 404 500'] };
    var known = {
      100: 'Continue', 101: 'Switching Protocols', 102: 'Processing', 103: 'Early Hints',
      200: 'OK', 201: 'Created', 202: 'Accepted', 203: 'Non-Authoritative Information', 204: 'No Content', 205: 'Reset Content', 206: 'Partial Content', 207: 'Multi-Status', 208: 'Already Reported', 226: 'IM Used',
      300: 'Multiple Choices', 301: 'Moved Permanently', 302: 'Found', 303: 'See Other', 304: 'Not Modified', 307: 'Temporary Redirect', 308: 'Permanent Redirect',
      400: 'Bad Request', 401: 'Unauthorized', 402: 'Payment Required', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 406: 'Not Acceptable', 407: 'Proxy Authentication Required', 408: 'Request Timeout', 409: 'Conflict', 410: 'Gone', 411: 'Length Required', 412: 'Precondition Failed', 413: 'Payload Too Large', 414: 'URI Too Long', 415: 'Unsupported Media Type', 416: 'Range Not Satisfiable', 417: 'Expectation Failed', 418: "I'm a Teapot", 421: 'Misdirected Request', 422: 'Unprocessable Content', 423: 'Locked', 424: 'Failed Dependency', 425: 'Too Early', 426: 'Upgrade Required', 428: 'Precondition Required', 429: 'Too Many Requests', 431: 'Request Header Fields Too Large', 451: 'Unavailable for Legal Reasons',
      500: 'Internal Server Error', 501: 'Not Implemented', 502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout', 505: 'HTTP Version Not Supported', 507: 'Insufficient Storage', 508: 'Loop Detected', 510: 'Not Extended', 511: 'Network Authentication Required'
    };
    var categories = { 1: '1xx معلوماتي', 2: '2xx نجاح', 3: '3xx إعادة توجيه', 4: '4xx خطأ عميل', 5: '5xx خطأ خادم' };
    var seen = {}, order = [], duplicates = 0, duplicateList = [], invalidList = [];
    tokens.forEach(function (tk) {
      if (!/^-?\d+$/.test(tk)) { invalidList.push(tk); return; }
      var code = parseInt(tk, 10);
      if (seen[code]) { duplicates++; if (duplicateList.indexOf(code) < 0) duplicateList.push(code); return; }
      seen[code] = true;
      order.push(code);
    });
    if (!order.length && !invalidList.length) return { ok: false, notes: ['محتاج كود حالة مفهوم على الأقل: 200 404 500'] };
    if (!order.length) return { ok: false, notes: ['مش لاقي أكواد رقمية مفهومة — الصق أكواد زي 200 404 500'] };
    var knownCount = 0, unknownList = [], outList = [];
    order.forEach(function (code) {
      if (code < 100 || code > 599) outList.push(code);
      else if (known[code]) knownCount++;
      else unknownList.push(code);
    });
    var score = clamp10(10 - Math.min(unknownList.length * 1, 4) - Math.min(outList.length * 2, 4) - Math.min(duplicates * 1, 2) - Math.min(invalidList.length * 1, 2));
    var notes = ['أكواد: ' + tokens.length + ' — مختلفة: ' + order.length + ' — معروفة: ' + knownCount + ' — غير معروفة: ' + unknownList.length + ' — بره 100–599: ' + outList.length + ' — مكررة: ' + duplicates];
    unknownList.slice(0, 4).forEach(function (code) { notes.push('⚠️ كود ' + code + ' غير معروف في ' + categories[Math.floor(code / 100)] + ' — راجع مصدره'); });
    outList.slice(0, 4).forEach(function (code) { notes.push('🚨 كود ' + code + ' بره نطاق HTTP (100–599) — ده مش كود حالة سليم'); });
    duplicateList.slice(0, 4).forEach(function (code) { notes.push('⚠️ كود ' + code + ' مكرر — اتحسب مرة واحدة في القائمة الموحدة'); });
    invalidList.slice(0, 4).forEach(function (tk) { notes.push('⚠️ «' + tk + '» مش كود رقمي — شيله من القائمة'); });
    if (score >= 9) notes.push('✅ أكواد الحالة معروفة وسليمة');
    notes.push('🔧 القائمة الموحدة اتنسخت');
    var planLines = order.map(function (code) {
      if (code < 100 || code > 599) return code + ' — خارج نطاق HTTP (100–599)';
      return code + ' — ' + categories[Math.floor(code / 100)] + ' — ' + (known[code] || 'غير معروف');
    });
    invalidList.forEach(function (tk) { planLines.push(tk + ' — مش كود رقمي'); });
    return { ok: true, score: score, total: tokens.length, unique: order.length, known: knownCount, unknown: unknownList.length, outOfRange: outList.length, duplicates: duplicates, invalid: invalidList.length, planText: planLines.join('\n'), notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function copy(txt, label) { if (navigator.clipboard) navigator.clipboard.writeText(txt); if (window.__taToast) window.__taToast(label || 'اتنسخ ✓'); }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta144panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🛠️ أدوات 830–836'); h.style.flex = '1';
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

  tool('830) مدقق الاختصارات بلا شرح (جودة)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق النص:\nبنستخدم SEO لتحسين الظهور، والـ API بيربط الخدمات.'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الاختصارات'); var o = out(s);
    b.onclick = function () { var r = L.abbreviationAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'قائمة الاختصارات اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('831) مخطط مستمعات الأحداث (سرعة)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل نوع — النوع | عدد المستمعات:\nclick | 40\nscroll | 5'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'خطط المستمعات'); var o = out(s);
    b.onclick = function () { var r = L.listenerPlan(t.value); scored(o, r); if (r.ok) copy(r.planText, 'خطة التفويض اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('832) مدقق بيانات المؤسسة Organization (تصفح)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق JSON أو JSON-LD:\n{"@type":"Organization","name":"بطاطس","url":"https://example.com"}'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق المؤسسة'); var o = out(s);
    b.onclick = function () { var r = L.orgDataAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الهيكل المصحح اتنسخ ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('833) مدقق صدى الصوت (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مكان — المكان | RT60 بالثواني:\nالاستوديو | 0.4\nالقاعة | 1.8'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق الصدى'); var o = out(s);
    b.onclick = function () { var r = L.reverbAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'المعالجة المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('834) مدقق تعريض الوجوه (إنتاج)', function (s) {
    var t = el('textarea'); t.placeholder = 'سطر لكل مشهد — المشهد | سطوع الوجه % | سطوع الخلفية %:\nمشهد 1 | 55 | 60'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق التعريض'); var o = out(s);
    b.onclick = function () { var r = L.faceExposureAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'الإضاءة المقترحة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  tool('835) فحص نماذج كلمات المرور على جهازك (واجهة، حي)', function (s) {
    var b = el('button', 'ta22btn primary', 'افحص نماذج كلمات المرور'); var o = out(s);
    b.onclick = function () {
      var samples = [];
      var drawerSec = document.getElementById('ta144drawerSec');
      function skip(e) { return wrap.contains(e) || (drawerSec && drawerSec.contains(e)); }
      function passwordName(name) {
        var n = String(name || '').toLowerCase();
        return n === 'password' || n === 'pass' || n.indexOf('password') >= 0 || /(^|[_-])pass([_-]|$)/.test(n);
      }
      var inputs = document.querySelectorAll('input');
      for (var i = 0; i < inputs.length && samples.length < 60; i++) {
        var inp = inputs[i];
        if (skip(inp)) continue;
        var type = String(inp.getAttribute('type') || 'text').toLowerCase();
        var name = inp.getAttribute('name') || '';
        if (type !== 'password' && !passwordName(name)) continue;
        var form = inp.form || null;
        samples.push({
          id: inp.id || name || ('input-' + (i + 1)),
          formMethod: form ? (form.getAttribute('method') || '') : 'none',
          inputType: type,
          name: name
        });
      }
      var r = L.livePasswordFormScan(samples);
      scored(o, r);
      if (r.ok) copy(r.planText, 'قائمة الإصلاح اتنسخت ✓');
    };
    s.appendChild(b);
  });

  tool('836) مدقق أكواد حالة HTTP (أدوات)', function (s) {
    var t = el('textarea'); t.placeholder = 'الصق أكواد حالة HTTP:\n200 301 404 500'; t.style.minHeight = '85px';
    var b = el('button', 'ta22btn primary', 'دقق أكواد الحالة'); var o = out(s);
    b.onclick = function () { var r = L.httpStatusAudit(t.value); scored(o, r); if (r.ok) copy(r.planText, 'القائمة الموحدة اتنسخت ✓'); };
    s.appendChild(t); s.appendChild(b);
  });

  function addDrawer() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta144drawerSec')) return;
    var sec = el('div'); sec.id = 'ta144drawerSec';
    var b = el('button', 'ta22btn', '🛠️ أدوات 830–836');
    b.onclick = function () { openPanel(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  addDrawer();
  var tries = 0;
  var iv = setInterval(function () { addDrawer(); if (++tries > 20 || document.getElementById('ta144drawerSec')) clearInterval(iv); }, 500);
})();
